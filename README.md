# BlackKalpak Barbershop 💈

> **Premium Barbershop Telegram Mini App + Bot + Admin Panel**  
> FastAPI · aiogram · SQLite · HTML/CSS/JS

---

## 📋 Loyiha Haqida

BlackKalpak — Toshkentdagi premium sartaroshxona uchun to'liq raqamli tizim:

- 🤖 **Telegram Bot** — /start, /services, /admin buyruqlari
- 📱 **Mini App** — Online bron qilish
- 📊 **Admin Panel** — Real-time monitoring, statistika, bronlar boshqaruvi
- ⚡ **FastAPI Backend** — REST API, JWT auth, CORS
- 🗄️ **SQLite DB** — SQLAlchemy ORM

---

## 🗂️ Fayl Strukturasi

```
blackkalpak/
├── backend/
│   ├── main.py         # FastAPI app, barcha routes
│   ├── database.py     # SQLAlchemy sozlash
│   ├── models.py       # Booking ORM modeli
│   ├── crud.py         # Create/Read/Update/Delete
│   ├── schemas.py      # Pydantic validatsiya
│   └── config.py       # .env o'qish
├── frontend/
│   ├── index.html      # Mini App UI
│   ├── style.css       # Premium dark dizayn
│   └── app.js          # Telegram WebApp + form
├── admin/
│   ├── admin.html      # Admin panel UI
│   ├── admin.css       # Admin dizayn
│   └── admin.js        # Real-time polling, charts
├── bot/
│   └── bot.py          # aiogram bot handlers
├── static/
│   └── manifest.json   # PWA manifest
├── run.py              # Bot + Server birga ishlatish
├── requirements.txt    # Python packages
├── .env.example        # Environment template
├── Dockerfile          # Docker build
├── deploy.sh           # Deploy script
├── db_schema.sql       # Database schema
└── vercel.json         # Frontend hosting
```

---

## 🚀 Tez Boshlash (Local)

### 1. Talablar

- Python 3.11+
- pip
- Telegram Bot Token (@BotFather dan)

### 2. O'rnatish

```bash
# 1. Papkaga kiring
cd blackkalpak

# 2. Virtual environment (tavsiya etiladi)
python -m venv venv

# Windows:
venv\Scripts\activate
# Linux/Mac:
source venv/bin/activate

# 3. Dependencylarni o'rnatish
pip install -r requirements.txt

# 4. .env faylini sozlash
copy .env.example .env
# .env faylini oching va qiymatlarni to'ldiring
```

### 3. .env Sozlash

```env
BOT_TOKEN=7123456789:AAHxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
CHANNEL_ID=-1001234567890
ADMIN_ID=30224030
APP_URL=http://localhost:8000
DATABASE_URL=sqlite:///./blackkalpak.db
SECRET_KEY=sizning-maxfiy-kalitingiz
ADMIN_PASSWORD=blackkalpak2024
```

### 4. Ishga Tushirish

```bash
# Bot + Server birga (tavsiya etiladi)
python run.py

# Faqat Server
uvicorn backend.main:app --reload --port 8000

# Faqat Bot
python bot/bot.py
```

### 5. Tekshirish

| URL | Tavsif |
|-----|--------|
| http://localhost:8000 | Frontend Mini App |
| http://localhost:8000/docs | FastAPI Swagger UI |
| http://localhost:8000/admin | Admin Panel |
| http://localhost:8000/api/health | Health check |

---

## 🤖 Telegram Bot Sozlash

### BotFather orqali:

```
1. @BotFather ga yozing
2. /newbot → Nom bering: BlackKalpak
3. Username: blackkalpak_bot
4. Token oling → .env ga qo'shing

# Mini App sozlash:
5. /setmenubutton → botni tanlang
6. URL: https://sizning-url.com
7. Tugma matni: 💈 Bron qilish

# Rasmni o'rnatish:
8. /setuserpic → rasm yuklang
```

### Kanal ID olish:

```
1. Kanalingizga @userinfobot qo'shing
2. Xabar yuboring → ID ko'rinadi
3. Format: -100xxxxxxxxxx
```

---

## 📡 API Endpoints

| Method | URL | Tavsif | Auth |
|--------|-----|--------|------|
| `POST` | `/api/book` | Yangi bron yaratish | Yo'q |
| `GET` | `/api/bookings` | Barcha bronlar | Admin |
| `GET` | `/api/bookings/public?date=` | Band vaqtlar | Yo'q |
| `GET` | `/api/bookings/{id}` | Bron tafsiloti | Admin |
| `PUT` | `/api/update/{id}` | Status yangilash | Admin |
| `DELETE` | `/api/delete/{id}` | Bron o'chirish | Admin |
| `GET` | `/api/stats` | Statistika | Admin |
| `POST` | `/api/admin/login` | Token olish | Yo'q |
| `GET` | `/api/health` | Tizim holati | Yo'q |

### Misol — Bron yaratish:

```bash
curl -X POST http://localhost:8000/api/book \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Jasur Karimov",
    "phone": "+998901234567",
    "service": "Soch kesish",
    "service_price": 100000,
    "service_duration": 45,
    "booking_time": "2024-12-25T10:00:00"
  }'
```

### Misol — Admin login:

```bash
curl -X POST http://localhost:8000/api/admin/login \
  -H "Content-Type: application/json" \
  -d '{"password": "blackkalpak2024"}'
```

---

## ☁️ Deploy

### Railway (Backend)

```bash
# 1. railway.app ga kiring
# 2. New Project → Deploy from GitHub
# 3. Environment variables qo'shing:
#    BOT_TOKEN, CHANNEL_ID, ADMIN_ID, APP_URL, SECRET_KEY, ADMIN_PASSWORD
# 4. Start Command: python run.py
# 5. Deploy!

# Yoki CLI orqali:
npm install -g @railway/cli
railway login
railway up
```

### Render.com (Backend)

```
1. render.com → New Web Service
2. GitHub repo ulang
3. Build Command: pip install -r requirements.txt
4. Start Command: python run.py
5. ENV vars qo'shing
6. Free plan: 512 MB RAM
```

### Vercel (Frontend static)

```bash
# 1. vercel.com ga kiring
# 2. Import project → frontend/ papkasini deploy
# 3. Yoki CLI:
npm install -g vercel
vercel --prod

# frontend/app.js dagi API_BASE ni yangilang:
# const API_BASE = 'https://sizning-railway-url.com';
```

---

## 🗄️ Database

```bash
# Schema yaratish (avtomatik run.py da bo'ladi)
python -c "from backend.database import init_db; init_db()"

# SQLite tekshirish
sqlite3 blackkalpak.db ".tables"
sqlite3 blackkalpak.db "SELECT * FROM bookings LIMIT 5;"

# Sample data qo'shish
sqlite3 blackkalpak.db < db_schema.sql
```

---

## 🔐 Xavfsizlik

- **JWT Auth** — Admin panel uchun Bearer token
- **Pydantic** — Barcha input ma'lumotlar validatsiyasi
- **CORS** — Sozlangan origins
- **Rate Limiting** — API limitlar (sozlanadi)
- **Input Sanitization** — XSS himoya

---

## 🎨 Dizayn

| Element | Qiymat |
|---------|--------|
| Asosiy rang | `#000000` → `#333333` gradient |
| Aksent rang | `#ff6b35` (orange) |
| Shrift | Outfit (Google Fonts) |
| Stil | Glassmorphism, dark mode |
| Ilhom | cultbarbershop.uz |

---

## 📦 Tech Stack

| Layer | Tech |
|-------|------|
| Backend | FastAPI 0.115 + Python 3.12 |
| Bot | aiogram 3.13 |
| Database | SQLite + SQLAlchemy 2.0 |
| Auth | python-jose JWT |
| Frontend | Vanilla HTML/CSS/JS |
| Charts | Plotly.js |
| Deploy | Railway + Vercel |

---

## ❓ Muammolar

### Bot ishlamayapti?
```bash
# Token to'g'riligini tekshiring
python -c "
import os; from dotenv import load_dotenv; load_dotenv()
print('Token:', os.getenv('BOT_TOKEN', 'topilmadi'))
"
```

### DB xatosi?
```bash
# DB ni qayta yarating
rm blackkalpak.db
python -c "from backend.database import init_db; init_db()"
```

### Import xatosi?
```bash
# Loyiha ildizidan ishga tushiring
cd blackkalpak
python run.py
```

---

## 📞 Kontakt

- 📍 Chilanzor tumani, XX ko'cha, 123, Toshkent
- 📱 +998 90 123 45 67
- 🤖 Telegram: @blackkalpak_bot
- 📸 Instagram: @blackkalpak_uz

---

**© 2024 BlackKalpak Barbershop** — Premium tajriba, har bir kesishda ✂️
