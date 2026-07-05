"""
SOUL AXIS — Database Configuration
File: backend/database.py

Supports both local SQLite (dev) and Postgres (production).
The DATABASE_URL environment variable controls which is used.
"""

import os
from sqlalchemy import create_engine
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.orm import sessionmaker

# ── Pick database based on environment ───────────────────────────────
# Local dev: falls back to SQLite if no env var is set
# Production (Render): DATABASE_URL will be set to Postgres connection string
DATABASE_URL = os.environ.get(
    "DATABASE_URL",
    "sqlite:///./soulaxis.db"
)

# Supabase and older Heroku-style Postgres URLs use "postgres://"
# but SQLAlchemy requires "postgresql://" — fix it automatically
if DATABASE_URL.startswith("postgres://"):
    DATABASE_URL = DATABASE_URL.replace("postgres://", "postgresql://", 1)

# ── Engine config ─────────────────────────────────────────────────────
# SQLite needs check_same_thread=False; Postgres does not need this arg
if DATABASE_URL.startswith("sqlite"):
    engine = create_engine(
        DATABASE_URL,
        connect_args={"check_same_thread": False}
    )
else:
    # Postgres: connection pooling is handled automatically
    engine = create_engine(DATABASE_URL)

SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()

def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()