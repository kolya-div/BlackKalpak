@echo off
chcp 65001 >nul
title BlackKalpak Setup

echo.
echo  ╔══════════════════════════════════════╗
echo  ║   BlackKalpak Barbershop Setup       ║
echo  ║   Premium Barbershop Management      ║
echo  ╚══════════════════════════════════════╝
echo.

:: Check Python
where py >nul 2>&1
if %errorlevel% == 0 (
    set PYTHON=py
    goto :found_python
)
where python >nul 2>&1
if %errorlevel% == 0 (
    set PYTHON=python
    goto :found_python
)
where python3 >nul 2>&1
if %errorlevel% == 0 (
    set PYTHON=python3
    goto :found_python
)

echo [XATO] Python topilmadi!
echo Python yuklab oling: https://python.org/downloads
echo Python 3.11 yoki undan yuqori versiya kerak.
pause
exit /b 1

:found_python
echo [OK] Python topildi: %PYTHON%
%PYTHON% --version

echo.
echo [1/4] Virtual environment yaratilmoqda...
%PYTHON% -m venv venv
if %errorlevel% neq 0 (
    echo [XATO] venv yaratishda xatolik!
    pause
    exit /b 1
)
echo [OK] venv yaratildi

echo.
echo [2/4] Paketlar o'rnatilmoqda...
call venv\Scripts\activate.bat
pip install --upgrade pip -q
pip install -r requirements.txt
if %errorlevel% neq 0 (
    echo [XATO] Paketlar o'rnatishda xatolik!
    pause
    exit /b 1
)
echo [OK] Barcha paketlar o'rnatildi

echo.
echo [3/4] .env fayli tekshirilmoqda...
if not exist .env (
    copy .env.example .env
    echo [DIQQAT] .env fayli yaratildi!
    echo          .env faylini oching va BOT_TOKEN ni sozlang
) else (
    echo [OK] .env fayli mavjud
)

echo.
echo [4/4] Database yaratilmoqda...
python -c "from backend.database import init_db; init_db(); print('[OK] Database tayyor')"
if %errorlevel% neq 0 (
    echo [XATO] Database yaratishda xatolik!
    pause
    exit /b 1
)

echo.
echo ╔══════════════════════════════════════════════╗
echo ║  Setup muvaffaqiyatli tugadi!               ║
echo ║                                              ║
echo ║  Keyingi qadamlar:                          ║
echo ║  1. .env faylini oching va sozlang          ║
echo ║  2. run.bat ishga tushiring                 ║
echo ║                                              ║
echo ║  Muhim linklar:                             ║
echo ║  App:   http://localhost:8000               ║
echo ║  Admin: http://localhost:8000/admin         ║
echo ║  Docs:  http://localhost:8000/docs          ║
echo ╚══════════════════════════════════════════════╝
echo.
pause
