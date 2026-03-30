from pydantic import BaseModel, field_validator, model_validator
from datetime import datetime
from typing import Optional
import re


class BookingCreate(BaseModel):
    user_id: Optional[str] = None
    name: str
    phone: str
    service: str
    service_price: int
    service_duration: int
    booking_time: datetime
    notes: Optional[str] = None

    @field_validator("name")
    @classmethod
    def name_must_be_valid(cls, v):
        v = v.strip()
        if len(v) < 2:
            raise ValueError("Ism kamida 2 ta belgi bo'lishi kerak")
        if len(v) > 100:
            raise ValueError("Ism 100 ta belgidan oshmasligi kerak")
        return v

    @field_validator("phone")
    @classmethod
    def phone_must_be_valid(cls, v):
        v = v.strip().replace(" ", "").replace("-", "")
        pattern = r"^(\+998|998|0)?[0-9]{9}$"
        if not re.match(pattern, v):
            raise ValueError("Telefon raqam noto'g'ri formatda (masalan: +998901234567)")
        if not v.startswith("+998"):
            if v.startswith("998"):
                v = "+" + v
            elif v.startswith("0"):
                v = "+998" + v[1:]
            else:
                v = "+998" + v
        return v

    @field_validator("service")
    @classmethod
    def service_must_be_valid(cls, v):
        allowed = ["Soch kesish", "Saqol olish", "Kompleks"]
        if v not in allowed:
            raise ValueError(f"Xizmat noto'g'ri. Ruxsat etilganlar: {', '.join(allowed)}")
        return v

    @field_validator("booking_time")
    @classmethod
    def booking_time_must_be_future(cls, v):
        if v < datetime.utcnow():
            raise ValueError("Bron vaqti o'tgan bo'lmasligi kerak")
        return v


class BookingUpdate(BaseModel):
    status: Optional[str] = None
    notes: Optional[str] = None
    booking_time: Optional[datetime] = None

    @field_validator("status")
    @classmethod
    def status_must_be_valid(cls, v):
        if v is not None:
            allowed = ["pending", "confirmed", "cancelled"]
            if v not in allowed:
                raise ValueError(f"Status noto'g'ri. Ruxsat etilganlar: {', '.join(allowed)}")
        return v


class BookingResponse(BaseModel):
    id: int
    user_id: Optional[str]
    name: str
    phone: str
    service: str
    service_price: int
    service_duration: int
    booking_time: datetime
    status: str
    notes: Optional[str]
    created_at: datetime
    updated_at: Optional[datetime]

    class Config:
        from_attributes = True


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"


class AdminLogin(BaseModel):
    password: str


class StatsResponse(BaseModel):
    total: int
    pending: int
    confirmed: int
    cancelled: int
    today: int
    revenue: int
