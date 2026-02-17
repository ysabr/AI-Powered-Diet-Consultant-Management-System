"""User-related Pydantic schemas."""

from datetime import datetime
from pydantic import BaseModel, EmailStr, Field
from app.models.user import UserRole


# ── Auth ──
class UserRegister(BaseModel):
    email: str = Field(..., min_length=5, max_length=255)
    username: str = Field(..., min_length=3, max_length=100)
    password: str = Field(..., min_length=8, max_length=128)
    full_name: str = Field(..., min_length=2, max_length=200)
    role: UserRole = UserRole.USER


class UserLogin(BaseModel):
    username: str
    password: str


class Token(BaseModel):
    access_token: str
    token_type: str = "bearer"


class TokenData(BaseModel):
    user_id: int | None = None
    role: UserRole | None = None


# ── User responses ──
class UserOut(BaseModel):
    id: int
    email: str
    username: str
    full_name: str
    role: UserRole
    created_at: datetime

    model_config = {"from_attributes": True}


class UserUpdate(BaseModel):
    full_name: str | None = None
    email: str | None = None
