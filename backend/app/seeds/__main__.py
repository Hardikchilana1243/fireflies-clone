"""CLI entrypoint for running ``python -m app.seeds``."""

from app.db.session import SessionLocal
from app.seeds.seed import run_seed


def main() -> None:
    """Execute idempotent database seeding and print actual row counts."""
    with SessionLocal() as session:
        report = run_seed(session)

    status = "APPLIED" if report.applied else "SKIPPED (already initialized)"
    print(f"Seed status: {status} [{report.seed_key} v{report.version}]")
    for table_name, count in report.counts.items():
        print(f"  {table_name}: {count}")


if __name__ == "__main__":
    main()
