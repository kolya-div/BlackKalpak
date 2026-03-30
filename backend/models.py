from sqlalchemy import Column, Integer, String, DateTime, func
from backend.database import Base
from datetime import datetime


class Booking(Base):
    __tablename__ = "bookings"

    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    user_id = Column(String, nullable=True, index=True)
    name = Column(String, nullable=False)
    phone = Column(String, nullable=False)
    service = Column(String, nullable=False)
    service_price = Column(Integer, nullable=False, default=0)
    service_duration = Column(Integer, nullable=False, default=0)
    booking_time = Column(DateTime, nullable=False)
    status = Column(String, default="pending")  # pending / confirmed / cancelled
    notes = Column(String, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow, server_default=func.now())
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    def to_dict(self):
        return {
            "id": self.id,
            "user_id": self.user_id,
            "name": self.name,
            "phone": self.phone,
            "service": self.service,
            "service_price": self.service_price,
            "service_duration": self.service_duration,
            "booking_time": self.booking_time.isoformat() if self.booking_time else None,
            "status": self.status,
            "notes": self.notes,
            "created_at": self.created_at.isoformat() if self.created_at else None,
            "updated_at": self.updated_at.isoformat() if self.updated_at else None,
        }
