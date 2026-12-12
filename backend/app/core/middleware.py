"""Lightweight ASGI middleware enforcing bounded HTTP request bodies before parsing."""

from fastapi.responses import JSONResponse
from starlette.datastructures import Headers
from starlette.types import ASGIApp, Message, Receive, Scope, Send


class RequestBodyLimitMiddleware:
    """Reject HTTP requests whose Content-Length or streamed body exceeds max_body_bytes.

    Runs inside CORSMiddleware so 413 error responses still include CORS headers for
    allowed origins without buffering oversized payloads or invoking multipart parsers.
    """

    def __init__(self, app: ASGIApp, *, max_body_bytes: int) -> None:
        self.app = app
        self.max_body_bytes = max_body_bytes

    def _build_413_response(self) -> JSONResponse:
        return JSONResponse(
            status_code=413,
            content={
                "detail": (
                    f"Request body exceeds the {self.max_body_bytes} byte "
                    "maximum allowed size."
                )
            },
        )

    async def __call__(self, scope: Scope, receive: Receive, send: Send) -> None:
        if scope["type"] != "http":
            await self.app(scope, receive, send)
            return

        headers = Headers(scope=scope)
        raw_content_length = headers.get("content-length")
        if raw_content_length is not None:
            try:
                content_length = int(raw_content_length.strip())
            except ValueError:
                content_length = None
            if content_length is not None and content_length > self.max_body_bytes:
                response = self._build_413_response()
                await response(scope, receive, send)
                return

        received_bytes = 0
        limit_exceeded = False
        real_response_started = False

        async def guarded_receive() -> Message:
            nonlocal received_bytes, limit_exceeded
            if limit_exceeded:
                return {"type": "http.request", "body": b"", "more_body": False}

            message = await receive()
            if message.get("type") == "http.request":
                body = message.get("body", b"")
                received_bytes += len(body)
                if received_bytes > self.max_body_bytes:
                    # Stop reading and signal EOF immediately without buffering oversized data.
                    limit_exceeded = True
                    return {"type": "http.request", "body": b"", "more_body": False}
            return message

        async def guarded_send(message: Message) -> None:
            nonlocal real_response_started
            if limit_exceeded:
                return
            if message.get("type") == "http.response.start":
                real_response_started = True
            await send(message)

        try:
            await self.app(scope, guarded_receive, guarded_send)
        except Exception:
            if not limit_exceeded or real_response_started:
                raise

        if limit_exceeded and not real_response_started:
            response = self._build_413_response()
            await response(scope, receive, send)
