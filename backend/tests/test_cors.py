"""Tests for FastAPI CORS middleware enforcement."""

from fastapi.testclient import TestClient


def test_allowed_cors_origin_receives_allow_origin_headers(client: TestClient) -> None:
    response = client.options(
        "/api/v1/health",
        headers={
            "Origin": "http://localhost:3000",
            "Access-Control-Request-Method": "GET",
            "Access-Control-Request-Headers": "Content-Type",
        },
    )

    assert response.status_code == 200
    assert response.headers.get("access-control-allow-origin") == "http://localhost:3000"
    assert response.headers.get("access-control-allow-credentials") is None
    allowed_methods = response.headers.get("access-control-allow-methods", "")
    for method in ("GET", "POST", "PATCH", "DELETE", "OPTIONS"):
        assert method in allowed_methods


def test_unapproved_cors_origin_does_not_receive_allow_origin_header(
    client: TestClient,
) -> None:
    preflight = client.options(
        "/api/v1/health",
        headers={
            "Origin": "https://untrusted.example.com",
            "Access-Control-Request-Method": "GET",
        },
    )
    assert preflight.headers.get("access-control-allow-origin") is None

    get_response = client.get(
        "/api/v1/health",
        headers={"Origin": "https://untrusted.example.com"},
    )
    assert get_response.status_code == 200
    assert get_response.headers.get("access-control-allow-origin") is None
