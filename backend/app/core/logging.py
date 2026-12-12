"""Lightweight logging configuration for the FastAPI application."""

import logging


def configure_logging(log_level: str) -> None:
    """Configure root and application loggers using the configured level."""
    numeric_level = getattr(logging, log_level.upper(), logging.INFO)
    root_logger = logging.getLogger()

    if not root_logger.handlers:
        logging.basicConfig(
            level=numeric_level,
            format="%(asctime)s | %(levelname)s | %(name)s | %(message)s",
        )
    else:
        root_logger.setLevel(numeric_level)

    logging.getLogger("app").setLevel(numeric_level)
