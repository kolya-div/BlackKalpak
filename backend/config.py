import os
from dotenv import load_dotenv

load_dotenv()

class Settings:
    BOT_TOKEN: str = os.getenv("BOT_TOKEN", "YOUR_BOT_TOKEN_HERE")
    CHANNEL_ID: str = os.getenv("CHANNEL_ID", "-100xxxxxxxxxx")
    ADMIN_ID: int = int(os.getenv("ADMIN_ID", "30224030"))
    DATABASE_URL: str = os.getenv("DATABASE_URL", "sqlite:///./blackkalpak.db")
    SECRET_KEY: str = os.getenv("SECRET_KEY", "blackkalpak-super-secret-key-2024")
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60 * 24  # 24 hours
    APP_NAME: str = "BlackKalpak Barbershop"
    APP_URL: str = os.getenv("APP_URL", "http://localhost:8000")
    CORS_ORIGINS: list = [
        "http://localhost:3000",
        "http://localhost:8000",
        "https://web.telegram.org",
        "https://*.telegram.org",
        "*"
    ]
    RATE_LIMIT_PER_MINUTE: int = 30

settings = Settings()
