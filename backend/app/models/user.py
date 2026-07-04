import uuid
from datetime import datetime
from sqlalchemy import String, Boolean, Integer, DateTime, func, Uuid
from sqlalchemy.orm import Mapped, mapped_column
from app.database import Base
import enum


class RoleTag(str, enum.Enum):
    STUDENT = "student"
    STAFF = "staff"
    ALUMNI = "alumni"


class User(Base):
    __tablename__ = "users"

    id: Mapped[uuid.UUID] = mapped_column(Uuid, primary_key=True, default=uuid.uuid4)
    email: Mapped[str] = mapped_column(String(255), unique=True, nullable=False, index=True)
    password_hash: Mapped[str] = mapped_column(String(255), nullable=False)
    nickname: Mapped[str] = mapped_column(String(100), nullable=False)
    avatar: Mapped[str | None] = mapped_column(String(500), nullable=True)
    school: Mapped[str] = mapped_column(String(100), nullable=False)
    role_tag: Mapped[str] = mapped_column(String(20), nullable=False, default="student")
    bio: Mapped[str | None] = mapped_column(String(500), nullable=True)
    contact: Mapped[str | None] = mapped_column(String(200), nullable=True)
    credit_score: Mapped[int] = mapped_column(Integer, default=100)
    email_verified: Mapped[bool] = mapped_column(Boolean, default=False)
    is_admin: Mapped[bool] = mapped_column(Boolean, default=False)
    is_frozen: Mapped[bool] = mapped_column(Boolean, default=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
