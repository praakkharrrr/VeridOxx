from collections.abc import Generator

from sqlalchemy import create_engine, event
from sqlalchemy.orm import DeclarativeBase, Session, sessionmaker

from .config import settings

connect_args = {}
if settings.database_url.startswith("sqlite"):
    connect_args = {"check_same_thread": False}

engine = create_engine(
    settings.database_url,
    connect_args=connect_args,
    pool_pre_ping=True,
    future=True,
)

if settings.database_url.startswith("sqlite"):
    @event.listens_for(engine, "connect")
    def _set_sqlite_pragma(dbapi_connection, _connection_record):
        cursor = dbapi_connection.cursor()
        cursor.execute("PRAGMA foreign_keys=ON")
        cursor.execute("PRAGMA journal_mode=WAL")
        cursor.close()


SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine, future=True)


class Base(DeclarativeBase):
    pass


def get_db() -> Generator[Session, None, None]:
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


def init_db() -> None:
    from . import models  # noqa: F401
    Base.metadata.create_all(bind=engine)
    # Lightweight column migrations for existing local SQLite databases
    if settings.database_url.startswith("sqlite"):
        with engine.begin() as conn:
            cols = {
                row[1]
                for row in conn.exec_driver_sql("PRAGMA table_info(organizations)").fetchall()
            }
            if "plan_tier" not in cols:
                conn.exec_driver_sql(
                    "ALTER TABLE organizations ADD COLUMN plan_tier VARCHAR(32) NOT NULL DEFAULT 'free'"
                )
            if "credits_balance" not in cols:
                conn.exec_driver_sql(
                    "ALTER TABLE organizations ADD COLUMN credits_balance INTEGER NOT NULL DEFAULT 5"
                )
            if "total_credits_purchased" not in cols:
                conn.exec_driver_sql(
                    "ALTER TABLE organizations ADD COLUMN total_credits_purchased INTEGER NOT NULL DEFAULT 0"
                )
