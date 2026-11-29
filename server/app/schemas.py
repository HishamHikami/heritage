import re
import uuid
from datetime import datetime

from pydantic import BaseModel, ConfigDict, EmailStr, Field, field_validator, model_validator

PHONE_RE = re.compile(r"^\+?[0-9]{8,15}$")


def normalize_phone(v: str) -> str:
    v = re.sub(r"[\s\-()]", "", v)
    if v.startswith("05") and len(v) == 10:  # Saudi local mobile format -> E.164
        v = "+966" + v[1:]
    if not PHONE_RE.match(v):
        raise ValueError("invalid phone number")
    if not v.startswith("+"):
        v = "+" + v
    return v


class RegisterIn(BaseModel):
    email: EmailStr | None = None
    phone: str | None = None
    password: str = Field(min_length=8, max_length=128)
    display_name: str = Field(min_length=2, max_length=50)

    @field_validator("phone")
    @classmethod
    def _phone(cls, v: str | None) -> str | None:
        return normalize_phone(v) if v else None

    @field_validator("email")
    @classmethod
    def _email(cls, v: str | None) -> str | None:
        return v.lower() if v else None

    @model_validator(mode="after")
    def _one_identifier(self):
        if not self.email and not self.phone:
            raise ValueError("email or phone is required")
        return self


class LoginIn(BaseModel):
    identifier: str = Field(description="email or phone number")
    password: str


class TokenOut(BaseModel):
    access_token: str
    token_type: str = "bearer"


class UserOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    email: str | None
    phone: str | None
    display_name: str
    created_at: datetime
