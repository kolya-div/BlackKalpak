import asyncio
import logging
from contextlib import asynccontextmanager
from datetime import datetime
from typing import Optional

from fastapi import FastAPI, Depends, HTTPException, Query, Request, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse, JSONResponse
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from sqlalchemy.orm import Session
from jose import JWTError, jwt
import os

from backend.config import settings
from backend.database import get_db, init_db
from backend.schemas import BookingCreate, BookingUpdate, BookingResponse, StatsResponse
from backend import crud

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# ─── JWT Auth ────────────────────────────────────────────────────────────────
security = HTTPBearer(auto_error=False)


def create_admin_token() -> str:
    data = {"sub": "admin", "id": settings.ADMIN_ID}
    return jwt.encode(data, settings.SECRET_KEY, algorithm=settings.ALGORITHM)


def verify_admin_token(credentials: HTTPAuthorizationCredentials = Depends(security)):
    if credentials is None:
        raise HTTPException(status_code=401, detail="Token kerak")
    try:
        payload = jwt.decode(credentials.credentials, settings.SECRET_KEY, algorithms=[settings.ALGORITHM])
        if payload.get("sub") != "admin":
            raise HTTPException(status_code=403, detail="Ruxsat yo'q")
        return payload
    except JWTError:
        raise HTTPException(status_code=401, detail="Token noto'g'ri")


# ─── Bot notifier (optional) ─────────────────────────────────────────────────
async def notify_admin_new_booking(booking):
    """Send Telegram notification to admin when new booking is created."""
    try:
        import aiohttp
        text = (
            f"🔔 <b>Yangi Bron!</b>\n\n"
            f"👤 Ism: <b>{booking.name}</b>\n"
            f"📞 Tel: <b>{booking.phone}</b>\n"
            f"✂️ Xizmat: <b>{booking.service}</b>\n"
            f"💰 Narx: <b>{booking.service_price:,} so'm</b>\n"
            f"📅 Vaqt: <b>{booking.booking_time.strftime('%d.%m.%Y %H:%M')}</b>\n"
            f"📝 Izoh: {booking.notes or '—'}\n\n"
            f"🆔 Bron ID: #{booking.id}"
        )
        url = f"https://api.telegram.org/bot{settings.BOT_TOKEN}/sendMessage"
        async with aiohttp.ClientSession() as session:
            # Notify admin
            await session.post(url, json={
                "chat_id": settings.ADMIN_ID,
                "text": text,
                "parse_mode": "HTML"
            })
            # Post to channel if configured
            if settings.CHANNEL_ID and settings.CHANNEL_ID != "-100xxxxxxxxxx":
                channel_text = (
                    f"✂️ <b>BlackKalpak — Yangi Bron</b>\n\n"
                    f"Xizmat: <b>{booking.service}</b>\n"
                    f"Vaqt: <b>{booking.booking_time.strftime('%d.%m.%Y %H:%M')}</b>\n\n"
                    f"#bron #blackkalpak"
                )
                await session.post(url, json={
                    "chat_id": settings.CHANNEL_ID,
                    "text": channel_text,
                    "parse_mode": "HTML"
                })
    except Exception as e:
        logger.warning(f"Telegram notification failed: {e}")


async def notify_status_change(booking, old_status: str):
    """Send notification when booking status changes."""
    try:
        import aiohttp
        status_emojis = {"confirmed": "✅", "cancelled": "❌", "pending": "⏳"}
        status_texts = {"confirmed": "Tasdiqlandi", "cancelled": "Bekor qilindi", "pending": "Kutilmoqda"}
        emoji = status_emojis.get(booking.status, "📋")
        status_text = status_texts.get(booking.status, booking.status)

        text = (
            f"{emoji} <b>Bron #{booking.id} — {status_text}</b>\n\n"
            f"👤 {booking.name}\n"
            f"✂️ {booking.service}\n"
            f"📅 {booking.booking_time.strftime('%d.%m.%Y %H:%M')}"
        )
        url = f"https://api.telegram.org/bot{settings.BOT_TOKEN}/sendMessage"
        async with aiohttp.ClientSession() as session:
            await session.post(url, json={
                "chat_id": settings.ADMIN_ID,
                "text": text,
                "parse_mode": "HTML"
            })
    except Exception as e:
        logger.warning(f"Status notification failed: {e}")


# ─── App lifespan ─────────────────────────────────────────────────────────────
@asynccontextmanager
async def lifespan(app: FastAPI):
    logger.info("🚀 BlackKalpak backend starting...")
    init_db()
    logger.info("✅ Database initialized")
    yield
    logger.info("👋 BlackKalpak backend shutting down")


# ─── FastAPI App ──────────────────────────────────────────────────────────────
app = FastAPI(
    title="BlackKalpak Barbershop API",
    description="Premium barbershop booking system",
    version="1.0.0",
    lifespan=lifespan,
)

# CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ─── Static Files ─────────────────────────────────────────────────────────────
BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
frontend_dir = os.path.join(BASE_DIR, "frontend")
admin_dir = os.path.join(BASE_DIR, "admin")
static_dir = os.path.join(BASE_DIR, "static")

if os.path.exists(static_dir):
    app.mount("/static", StaticFiles(directory=static_dir), name="static")
if os.path.exists(frontend_dir):
    app.mount("/app", StaticFiles(directory=frontend_dir, html=True), name="frontend")
if os.path.exists(admin_dir):
    app.mount("/admin-panel", StaticFiles(directory=admin_dir, html=True), name="admin")


# ─── Root Routes ──────────────────────────────────────────────────────────────
@app.get("/", tags=["Root"])
async def root():
    index_path = os.path.join(frontend_dir, "index.html")
    if os.path.exists(index_path):
        return FileResponse(index_path)
    return {"message": "BlackKalpak Barbershop API", "docs": "/docs", "version": "1.0.0"}


@app.get("/admin", tags=["Root"])
async def admin_page():
    admin_path = os.path.join(admin_dir, "admin.html")
    if os.path.exists(admin_path):
        return FileResponse(admin_path)
    return {"message": "Admin panel"}


# ─── Auth Routes ─────────────────────────────────────────────────────────────
@app.post("/api/admin/login", tags=["Auth"])
async def admin_login(request: Request):
    body = await request.json()
    password = body.get("password", "")
    # Simple password check — in production use proper hashing
    if password != os.getenv("ADMIN_PASSWORD", "blackkalpak2024"):
        raise HTTPException(status_code=401, detail="Parol noto'g'ri")
    token = create_admin_token()
    return {"access_token": token, "token_type": "bearer"}


# ─── Booking Routes ───────────────────────────────────────────────────────────
@app.post("/api/book", response_model=BookingResponse, tags=["Bookings"])
async def create_booking(booking: BookingCreate, db: Session = Depends(get_db)):
    """Create a new booking."""
    try:
        db_booking = crud.create_booking(db, booking)
        # Send async notification (non-blocking)
        asyncio.create_task(notify_admin_new_booking(db_booking))
        return db_booking
    except Exception as e:
        logger.error(f"Booking creation error: {e}")
        raise HTTPException(status_code=500, detail=f"Xatolik: {str(e)}")


@app.get("/api/bookings", tags=["Bookings"])
async def get_bookings(
    skip: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=500),
    status: Optional[str] = Query(None),
    since: Optional[str] = Query(None),
    date: Optional[str] = Query(None),
    db: Session = Depends(get_db),
    _: dict = Depends(verify_admin_token),
):
    """Get all bookings with optional filters (admin only)."""
    since_dt = None
    if since:
        try:
            since_dt = datetime.fromisoformat(since)
        except ValueError:
            pass

    bookings = crud.get_bookings(db, skip=skip, limit=limit, status=status, since=since_dt, date_filter=date)
    return [b.to_dict() for b in bookings]


@app.get("/api/bookings/public", tags=["Bookings"])
async def get_bookings_public(
    date: Optional[str] = Query(None),
    db: Session = Depends(get_db),
):
    """Get booked time slots for a date (public — no auth required)."""
    bookings = crud.get_bookings(db, limit=200, date_filter=date)
    # Only return time slots, not personal data
    return [
        {
            "booking_time": b.booking_time.isoformat(),
            "service_duration": b.service_duration,
        }
        for b in bookings
        if b.status != "cancelled"
    ]


@app.get("/api/bookings/{booking_id}", tags=["Bookings"])
async def get_booking(
    booking_id: int,
    db: Session = Depends(get_db),
    _: dict = Depends(verify_admin_token),
):
    """Get a specific booking (admin only)."""
    booking = crud.get_booking(db, booking_id)
    if not booking:
        raise HTTPException(status_code=404, detail="Bron topilmadi")
    return booking.to_dict()


@app.put("/api/update/{booking_id}", tags=["Bookings"])
async def update_booking(
    booking_id: int,
    booking_update: BookingUpdate,
    db: Session = Depends(get_db),
    _: dict = Depends(verify_admin_token),
):
    """Update a booking status (admin only)."""
    old_booking = crud.get_booking(db, booking_id)
    if not old_booking:
        raise HTTPException(status_code=404, detail="Bron topilmadi")
    old_status = old_booking.status

    updated = crud.update_booking(db, booking_id, booking_update)
    if not updated:
        raise HTTPException(status_code=404, detail="Bron topilmadi")

    if booking_update.status and booking_update.status != old_status:
        asyncio.create_task(notify_status_change(updated, old_status))

    return updated.to_dict()


@app.delete("/api/delete/{booking_id}", tags=["Bookings"])
async def delete_booking(
    booking_id: int,
    db: Session = Depends(get_db),
    _: dict = Depends(verify_admin_token),
):
    """Delete a booking (admin only)."""
    success = crud.delete_booking(db, booking_id)
    if not success:
        raise HTTPException(status_code=404, detail="Bron topilmadi")
    return {"message": f"Bron #{booking_id} o'chirildi", "success": True}


# ─── Stats Route ──────────────────────────────────────────────────────────────
@app.get("/api/stats", response_model=StatsResponse, tags=["Stats"])
async def get_stats(
    db: Session = Depends(get_db),
    _: dict = Depends(verify_admin_token),
):
    """Get booking statistics (admin only)."""
    return crud.get_stats(db)


# ─── Health Check ─────────────────────────────────────────────────────────────
@app.get("/api/health", tags=["System"])
async def health_check():
    return {
        "status": "ok",
        "service": "BlackKalpak Barbershop API",
        "timestamp": datetime.utcnow().isoformat(),
    }
