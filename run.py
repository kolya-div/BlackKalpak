#!/usr/bin/env python3
"""
BlackKalpak — Main entry point
Runs both FastAPI server and Telegram bot concurrently
"""
import asyncio
import logging
import os
import sys

# Add project root to path
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from dotenv import load_dotenv
load_dotenv()

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s | %(levelname)-8s | %(name)s — %(message)s",
    datefmt="%Y-%m-%d %H:%M:%S",
)
logger = logging.getLogger("blackkalpak")


async def run_bot():
    """Run the Telegram bot."""
    try:
        from bot.bot import main as bot_main
        await bot_main()
    except Exception as e:
        logger.error(f"Bot error: {e}")


async def run_server():
    """Run the FastAPI server."""
    import uvicorn
    config = uvicorn.Config(
        "backend.main:app",
        host="0.0.0.0",
        port=int(os.getenv("PORT", 8000)),
        reload=os.getenv("ENVIRONMENT") == "development",
        log_level=os.getenv("LOG_LEVEL", "info").lower(),
    )
    server = uvicorn.Server(config)
    await server.serve()


async def main():
    """Run both bot and server concurrently."""
    logger.info("🚀 BlackKalpak starting...")
    
    bot_token = os.getenv("BOT_TOKEN", "")
    if not bot_token or bot_token == "your_bot_token_here":
        logger.warning("⚠️  BOT_TOKEN not set — running server only")
        await run_server()
    else:
        logger.info("▶  Starting FastAPI + Telegram Bot")
        await asyncio.gather(run_server(), run_bot())


if __name__ == "__main__":
    try:
        asyncio.run(main())
    except KeyboardInterrupt:
        logger.info("👋 Shutting down...")
