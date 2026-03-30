@echo off
chcp 65001 >nul
title BlackKalpak — Running

echo.
echo  ✂  BlackKalpak Barbershop ishga tushmoqda...
echo.

:: Activate venv if exists
if exist venv\Scripts\activate.bat (
    call venv\Scripts\activate.bat
) else (
    echo [DIQQAT] venv topilmadi. setup.bat ni ishga tushiring!
    pause
    exit /b 1
)

:: Check .env
if not exist .env (
    echo [XATO] .env fayli topilmadi!
    echo setup.bat ni ishga tushiring.
    pause
    exit /b 1
)

echo [OK] Server ishga tushmoqda...
echo.
echo  App:    http://localhost:8000
echo  Admin:  http://localhost:8000/admin
echo  API:    http://localhost:8000/docs
echo.
echo  To'xtatish uchun: Ctrl+C
echo  ─────────────────────────────────────
echo.

python run.py
if %errorlevel% neq 0 (
    echo.
    echo [XATO] Server xatolik bilan to'xtadi!
    pause
)
