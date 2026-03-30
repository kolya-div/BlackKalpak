import asyncio
import logging
import os
from datetime import datetime

from aiogram import Bot, Dispatcher, F
from aiogram.enums import ParseMode
from aiogram.filters import Command, CommandStart
from aiogram.types import (
    Message,
    InlineKeyboardMarkup,
    InlineKeyboardButton,
    CallbackQuery,
    WebAppInfo,
    KeyboardButton,
    ReplyKeyboardMarkup,
    ReplyKeyboardRemove,
)
from aiogram.utils.markdown import bold, italic
from dotenv import load_dotenv

load_dotenv()

logging.basicConfig(level=logging.INFO, format="%(asctime)s - %(name)s - %(levelname)s - %(message)s")
logger = logging.getLogger(__name__)

BOT_TOKEN = os.getenv("BOT_TOKEN", "")
ADMIN_ID = int(os.getenv("ADMIN_ID", "30224030"))
CHANNEL_ID = os.getenv("CHANNEL_ID", "")
APP_URL = os.getenv("APP_URL", "http://localhost:8000")
ADMIN_URL = os.getenv("APP_URL", "http://localhost:8000") + "/admin-panel/admin.html"

bot = Bot(token=BOT_TOKEN, parse_mode=ParseMode.HTML)
dp = Dispatcher()

SERVICES = {
    "haircut": {"name": "✂️ Soch kesish", "price": 100000, "duration": 45},
    "beard": {"name": "🪒 Saqol olish", "price": 70000, "duration": 30},
    "complex": {"name": "💈 Kompleks", "price": 150000, "duration": 60},
}

# ─── /start ──────────────────────────────────────────────────────────────────
@dp.message(CommandStart())
async def cmd_start(message: Message):
    user = message.from_user
    first_name = user.first_name or "Do'stim"

    webapp_btn = InlineKeyboardButton(
        text="💈 Bron qilish — Mini App",
        web_app=WebAppInfo(url=APP_URL),
    )
    services_btn = InlineKeyboardButton(text="📋 Xizmatlar", callback_data="services")
    contact_btn = InlineKeyboardButton(text="📞 Kontakt", callback_data="contact")
    help_btn = InlineKeyboardButton(text="❓ Yordam", callback_data="help")

    keyboard = InlineKeyboardMarkup(inline_keyboard=[
        [webapp_btn],
        [services_btn, contact_btn],
        [help_btn],
    ])

    welcome_text = (
        f"✂️ <b>BlackKalpak Barbershop</b>ga xush kelibsiz!\n\n"
        f"Salom, <b>{first_name}</b>! 👋\n\n"
        f"🏆 Toshkentdagi premium sartaroshxona\n"
        f"📍 Chilanzor XX ko'cha, 123\n"
        f"⏰ 09:00–21:00, Dushanba–Shanba\n\n"
        f"👇 <b>Mini App ochib bron qiling:</b>"
    )

    await message.answer(welcome_text, reply_markup=keyboard)


# ─── /help ───────────────────────────────────────────────────────────────────
@dp.message(Command("help"))
async def cmd_help(message: Message):
    text = (
        "❓ <b>BlackKalpak — Yordam</b>\n\n"
        "📌 <b>Buyruqlar:</b>\n"
        "▪️ /start — Bosh menyu\n"
        "▪️ /services — Xizmatlar va narxlar\n"
        "▪️ /contact — Manzil va telefon\n"
        "▪️ /help — Yordam\n\n"
        "📱 <b>Bron qilish:</b>\n"
        "Mini App orqali oson va tez bron qiling!\n\n"
        "📞 <b>Muammo bo'lsa:</b>\n"
        "Admin: @blackkalpak_admin\n"
        "Tel: +998 90 123 45 67"
    )
    keyboard = InlineKeyboardMarkup(inline_keyboard=[
        [InlineKeyboardButton(text="💈 Mini App", web_app=WebAppInfo(url=APP_URL))],
    ])
    await message.answer(text, reply_markup=keyboard)


# ─── /services ───────────────────────────────────────────────────────────────
@dp.message(Command("services"))
async def cmd_services(message: Message):
    text = (
        "✂️ <b>BlackKalpak — Xizmatlar</b>\n\n"
        "✂️ <b>Soch kesish</b>\n"
        "   💰 100,000 so'm | ⏱ 45 daqiqa\n\n"
        "🪒 <b>Saqol olish</b>\n"
        "   💰 70,000 so'm | ⏱ 30 daqiqa\n\n"
        "💈 <b>Kompleks (soch + saqol)</b>\n"
        "   💰 150,000 so'm | ⏱ 60 daqiqa\n\n"
        "🎁 Barcha xizmatlar yuqori sifatli mahsulotlar bilan!"
    )
    keyboard = InlineKeyboardMarkup(inline_keyboard=[
        [InlineKeyboardButton(text="📅 Bron qilish", web_app=WebAppInfo(url=APP_URL))],
    ])
    await message.answer(text, reply_markup=keyboard)


# ─── /contact ────────────────────────────────────────────────────────────────
@dp.message(Command("contact"))
async def cmd_contact(message: Message):
    text = (
        "📞 <b>BlackKalpak — Kontakt</b>\n\n"
        "📍 <b>Manzil:</b>\n"
        "Chilanzor tumani, XX ko'cha, 123\n"
        "Toshkent, O'zbekiston\n\n"
        "📱 <b>Telefon:</b>\n"
        "+998 90 123 45 67\n"
        "+998 30 224 03 00\n\n"
        "⏰ <b>Ish vaqti:</b>\n"
        "Dushanba–Juma: 09:00–21:00\n"
        "Shanba: 09:00–19:00\n"
        "Yakshanba: Dam olish kuni\n\n"
        "📸 Instagram: @blackkalpak_uz"
    )
    keyboard = InlineKeyboardMarkup(inline_keyboard=[
        [InlineKeyboardButton(text="🗺 Xaritada ko'rish", url="https://maps.google.com")],
        [InlineKeyboardButton(text="📅 Bron qilish", web_app=WebAppInfo(url=APP_URL))],
    ])
    await message.answer(text, reply_markup=keyboard)


# ─── /admin ──────────────────────────────────────────────────────────────────
@dp.message(Command("admin"))
async def cmd_admin(message: Message):
    if message.from_user.id != ADMIN_ID:
        await message.answer("❌ Siz admin emassiz!")
        return

    keyboard = InlineKeyboardMarkup(inline_keyboard=[
        [InlineKeyboardButton(text="📊 Admin Panel", web_app=WebAppInfo(url=ADMIN_URL))],
        [InlineKeyboardButton(text="📋 Bugungi bronlar", callback_data="today_bookings")],
        [InlineKeyboardButton(text="⏳ Kutayotganlar", callback_data="pending_bookings")],
    ])

    await message.answer(
        "🔐 <b>Admin Panel</b>\n\nXush kelibsiz, Admin!",
        reply_markup=keyboard
    )


# ─── Callbacks ───────────────────────────────────────────────────────────────
@dp.callback_query(F.data == "services")
async def cb_services(callback: CallbackQuery):
    await callback.answer()
    await cmd_services(callback.message)


@dp.callback_query(F.data == "contact")
async def cb_contact(callback: CallbackQuery):
    await callback.answer()
    await cmd_contact(callback.message)


@dp.callback_query(F.data == "help")
async def cb_help(callback: CallbackQuery):
    await callback.answer()
    await cmd_help(callback.message)


@dp.callback_query(F.data == "today_bookings")
async def cb_today_bookings(callback: CallbackQuery):
    if callback.from_user.id != ADMIN_ID:
        await callback.answer("❌ Ruxsat yo'q!", show_alert=True)
        return
    await callback.answer()
    try:
        import aiohttp
        today = datetime.now().strftime("%Y-%m-%d")
        token_url = f"{APP_URL}/api/admin/login"
        admin_pass = os.getenv("ADMIN_PASSWORD", "blackkalpak2024")

        async with aiohttp.ClientSession() as session:
            token_resp = await session.post(token_url, json={"password": admin_pass})
            token_data = await token_resp.json()
            token = token_data.get("access_token", "")

            resp = await session.get(
                f"{APP_URL}/api/bookings?date={today}&limit=20",
                headers={"Authorization": f"Bearer {token}"}
            )
            bookings = await resp.json()

        if not bookings:
            await callback.message.answer("📋 Bugun bron yo'q")
            return

        text = f"📋 <b>Bugungi bronlar ({len(bookings)} ta)</b>\n\n"
        for b in bookings[:10]:
            status_emoji = {"pending": "⏳", "confirmed": "✅", "cancelled": "❌"}.get(b["status"], "📋")
            text += (
                f"{status_emoji} #{b['id']} — {b['name']}\n"
                f"   ✂️ {b['service']} | 📅 {b['booking_time'][:16].replace('T', ' ')}\n\n"
            )
        await callback.message.answer(text)
    except Exception as e:
        await callback.message.answer(f"❌ Xatolik: {e}")


@dp.callback_query(F.data == "pending_bookings")
async def cb_pending_bookings(callback: CallbackQuery):
    if callback.from_user.id != ADMIN_ID:
        await callback.answer("❌ Ruxsat yo'q!", show_alert=True)
        return
    await callback.answer()
    try:
        import aiohttp
        admin_pass = os.getenv("ADMIN_PASSWORD", "blackkalpak2024")
        async with aiohttp.ClientSession() as session:
            token_resp = await session.post(f"{APP_URL}/api/admin/login", json={"password": admin_pass})
            token_data = await token_resp.json()
            token = token_data.get("access_token", "")

            resp = await session.get(
                f"{APP_URL}/api/bookings?status=pending&limit=10",
                headers={"Authorization": f"Bearer {token}"}
            )
            bookings = await resp.json()

        if not bookings:
            await callback.message.answer("✅ Barcha bronlar ko'rib chiqilgan!")
            return

        text = f"⏳ <b>Kutayotgan bronlar ({len(bookings)} ta)</b>\n\n"
        for b in bookings[:10]:
            text += (
                f"⏳ #{b['id']} — <b>{b['name']}</b>\n"
                f"   📞 {b['phone']}\n"
                f"   ✂️ {b['service']} | 📅 {b['booking_time'][:16].replace('T', ' ')}\n\n"
            )
        await callback.message.answer(text)
    except Exception as e:
        await callback.message.answer(f"❌ Xatolik: {e}")


# ─── Unknown messages ─────────────────────────────────────────────────────────
@dp.message()
async def unknown_message(message: Message):
    keyboard = InlineKeyboardMarkup(inline_keyboard=[
        [InlineKeyboardButton(text="💈 Bron qilish", web_app=WebAppInfo(url=APP_URL))],
        [InlineKeyboardButton(text="📋 Xizmatlar", callback_data="services")],
    ])
    await message.answer(
        "❓ Buyruq tushunilmadi.\n\n/start — Boshlash\n/help — Yordam",
        reply_markup=keyboard
    )


# ─── Main ─────────────────────────────────────────────────────────────────────
async def main():
    if not BOT_TOKEN or BOT_TOKEN == "YOUR_BOT_TOKEN_HERE":
        logger.error("❌ BOT_TOKEN .env faylida sozlanmagan!")
        return

    logger.info("🤖 BlackKalpak Bot ishga tushmoqda...")
    await bot.delete_webhook(drop_pending_updates=True)

    try:
        await bot.set_my_commands([
            {"command": "start", "description": "Bosh menyu"},
            {"command": "services", "description": "Xizmatlar va narxlar"},
            {"command": "contact", "description": "Manzil va kontakt"},
            {"command": "help", "description": "Yordam"},
            {"command": "admin", "description": "Admin panel"},
        ])
    except Exception as e:
        logger.warning(f"Commands set failed: {e}")

    await dp.start_polling(bot)


if __name__ == "__main__":
    asyncio.run(main())
