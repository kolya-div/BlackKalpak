from sqlalchemy.orm import Session
from sqlalchemy import func, and_
from backend.models import Booking
from backend.schemas import BookingCreate, BookingUpdate
from datetime import datetime, date
from typing import Optional, List


def create_booking(db: Session, booking: BookingCreate) -> Booking:
    db_booking = Booking(
        user_id=booking.user_id,
        name=booking.name,
        phone=booking.phone,
        service=booking.service,
        service_price=booking.service_price,
        service_duration=booking.service_duration,
        booking_time=booking.booking_time,
        notes=booking.notes,
        status="pending",
        created_at=datetime.utcnow(),
        updated_at=datetime.utcnow(),
    )
    db.add(db_booking)
    db.commit()
    db.refresh(db_booking)
    return db_booking


def get_booking(db: Session, booking_id: int) -> Optional[Booking]:
    return db.query(Booking).filter(Booking.id == booking_id).first()


def get_bookings(
    db: Session,
    skip: int = 0,
    limit: int = 100,
    status: Optional[str] = None,
    since: Optional[datetime] = None,
    date_filter: Optional[str] = None,
) -> List[Booking]:
    query = db.query(Booking)

    if status:
        query = query.filter(Booking.status == status)

    if since:
        query = query.filter(Booking.updated_at >= since)

    if date_filter:
        try:
            filter_date = datetime.strptime(date_filter, "%Y-%m-%d").date()
            query = query.filter(func.date(Booking.booking_time) == filter_date)
        except ValueError:
            pass

    return query.order_by(Booking.created_at.desc()).offset(skip).limit(limit).all()


def update_booking(db: Session, booking_id: int, booking_update: BookingUpdate) -> Optional[Booking]:
    db_booking = db.query(Booking).filter(Booking.id == booking_id).first()
    if not db_booking:
        return None

    update_data = booking_update.model_dump(exclude_unset=True)
    for key, value in update_data.items():
        setattr(db_booking, key, value)

    db_booking.updated_at = datetime.utcnow()
    db.commit()
    db.refresh(db_booking)
    return db_booking


def delete_booking(db: Session, booking_id: int) -> bool:
    db_booking = db.query(Booking).filter(Booking.id == booking_id).first()
    if not db_booking:
        return False
    db.delete(db_booking)
    db.commit()
    return True


def get_stats(db: Session) -> dict:
    total = db.query(func.count(Booking.id)).scalar() or 0
    pending = db.query(func.count(Booking.id)).filter(Booking.status == "pending").scalar() or 0
    confirmed = db.query(func.count(Booking.id)).filter(Booking.status == "confirmed").scalar() or 0
    cancelled = db.query(func.count(Booking.id)).filter(Booking.status == "cancelled").scalar() or 0

    today = date.today()
    today_count = (
        db.query(func.count(Booking.id))
        .filter(func.date(Booking.booking_time) == today)
        .scalar() or 0
    )

    revenue = (
        db.query(func.sum(Booking.service_price))
        .filter(Booking.status == "confirmed")
        .scalar() or 0
    )

    return {
        "total": total,
        "pending": pending,
        "confirmed": confirmed,
        "cancelled": cancelled,
        "today": today_count,
        "revenue": revenue,
    }


def get_bookings_by_date_range(db: Session, start: datetime, end: datetime) -> List[Booking]:
    return (
        db.query(Booking)
        .filter(and_(Booking.booking_time >= start, Booking.booking_time <= end))
        .order_by(Booking.booking_time.asc())
        .all()
    )
