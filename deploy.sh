#!/bin/bash
# ══════════════════════════════════════════════════════
#  BlackKalpak — Deploy Script (Railway / Render)
# ══════════════════════════════════════════════════════
set -e

echo "🚀 BlackKalpak Deploy Script"
echo "=============================="

# Colors
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

check_env() {
  if [ ! -f ".env" ]; then
    echo -e "${YELLOW}⚠️  .env fayl topilmadi. .env.example dan nusxa olinmoqda...${NC}"
    cp .env.example .env
    echo -e "${RED}❗ .env faylini to'ldiring va qayta ishga tushiring!${NC}"
    exit 1
  fi
}

install_deps() {
  echo -e "${BLUE}📦 Dependencylar o'rnatilmoqda...${NC}"
  pip install -r requirements.txt
  echo -e "${GREEN}✅ O'rnatildi${NC}"
}

run_migrations() {
  echo -e "${BLUE}🗄️  Database migrate qilinmoqda...${NC}"
  python -c "from backend.database import init_db; init_db(); print('✅ DB initialized')"
}

start_dev() {
  echo -e "${GREEN}🔥 Development server ishga tushirilmoqda...${NC}"
  echo -e "${BLUE}   API:    http://localhost:8000${NC}"
  echo -e "${BLUE}   Docs:   http://localhost:8000/docs${NC}"
  echo -e "${BLUE}   Admin:  http://localhost:8000/admin${NC}"
  python run.py
}

start_prod() {
  echo -e "${GREEN}🚀 Production server ishga tushirilmoqda...${NC}"
  uvicorn backend.main:app --host 0.0.0.0 --port ${PORT:-8000} --workers 2
}

deploy_railway() {
  echo -e "${BLUE}🚂 Railway deploy...${NC}"
  if ! command -v railway &> /dev/null; then
    echo "Railway CLI o'rnatilmoqda..."
    npm install -g @railway/cli
  fi
  railway login
  railway up
  echo -e "${GREEN}✅ Railway ga deploy qilindi!${NC}"
}

deploy_render() {
  echo -e "${BLUE}🟣 Render.com deploy...${NC}"
  echo "render.yaml fayli orqali deploy qiling:"
  echo "1. https://render.com ga kiring"
  echo "2. New → Web Service → GitHub repo tanlang"
  echo "3. Build Command: pip install -r requirements.txt"
  echo "4. Start Command: python run.py"
  echo "5. Environment Variables qo'shing (.env dan)"
}

# ── Main ──────────────────────────────────────────────
case "${1:-dev}" in
  "install")
    check_env
    install_deps
    ;;
  "migrate")
    run_migrations
    ;;
  "dev"|"start")
    check_env
    install_deps
    run_migrations
    start_dev
    ;;
  "prod")
    run_migrations
    start_prod
    ;;
  "railway")
    deploy_railway
    ;;
  "render")
    deploy_render
    ;;
  "setup")
    echo -e "${BLUE}🔧 To'liq setup...${NC}"
    check_env
    install_deps
    run_migrations
    echo -e "${GREEN}✅ Setup tugadi! 'bash deploy.sh dev' buyrug'ini ishga tushiring${NC}"
    ;;
  *)
    echo "Foydalanish: bash deploy.sh [install|migrate|dev|prod|railway|render|setup]"
    echo ""
    echo "  install  — Dependencylarni o'rnatish"
    echo "  migrate  — Database migrate qilish"
    echo "  dev      — Development server (default)"
    echo "  prod     — Production server"
    echo "  railway  — Railway.app ga deploy"
    echo "  render   — Render.com deploy ko'rsatmalari"
    echo "  setup    — To'liq birinchi sozlash"
    ;;
esac
