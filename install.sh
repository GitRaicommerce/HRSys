#!/bin/bash

# Цветове за output
GREEN='\033[0;32m'
BLUE='\033[0;34m'
RED='\033[0;31m'
NC='\033[0m' # No Color

echo -e "${BLUE}================================================${NC}"
echo -e "${BLUE}   HR Система - Инсталация и Стартиране${NC}"
echo -e "${BLUE}================================================${NC}"
echo ""

# Проверка за Python
if ! command -v python3 &> /dev/null; then
    echo -e "${RED}❌ Python 3 не е намерен. Моля инсталирайте Python 3.11+${NC}"
    exit 1
fi

echo -e "${GREEN}✓ Python 3 е намерен${NC}"

# Проверка за Node.js
if ! command -v node &> /dev/null; then
    echo -e "${RED}❌ Node.js не е намерен. Моля инсталирайте Node.js 18+${NC}"
    exit 1
fi

echo -e "${GREEN}✓ Node.js е намерен${NC}"
echo ""

# Backend setup
echo -e "${BLUE}Настройка на Backend...${NC}"
cd backend

# Създаване на виртуална среда
if [ ! -d "venv" ]; then
    echo "Създаване на виртуална среда..."
    python3 -m venv venv
fi

# Активиране на виртуална среда
source venv/bin/activate

# Инсталиране на зависимости
echo "Инсталиране на Python зависимости..."
pip install -r requirements.txt --quiet

# Копиране на .env
if [ ! -f ".env" ]; then
    echo "Създаване на .env файл..."
    cp .env.example .env
fi

# Инициализация на база данни
if [ ! -f "hrsys.db" ]; then
    echo "Инициализация на база данни..."
    python init_db.py
fi

echo -e "${GREEN}✓ Backend е настроен${NC}"
echo ""

# Frontend setup
cd ../frontend
echo -e "${BLUE}Настройка на Frontend...${NC}"

# Инсталиране на зависимости
if [ ! -d "node_modules" ]; then
    echo "Инсталиране на npm зависимости..."
    npm install --silent
fi

echo -e "${GREEN}✓ Frontend е настроен${NC}"
echo ""

# Готово
echo -e "${GREEN}================================================${NC}"
echo -e "${GREEN}   ✓ Инсталацията е завършена успешно!${NC}"
echo -e "${GREEN}================================================${NC}"
echo ""
echo "За да стартирате системата:"
echo ""
echo "1. Backend (в терминал 1):"
echo "   cd backend"
echo "   source venv/bin/activate"
echo "   python main.py"
echo ""
echo "2. Frontend (в терминал 2):"
echo "   cd frontend"
echo "   npm run dev"
echo ""
echo "3. Отворете http://localhost:3000"
echo ""
echo "Тестови потребители:"
echo "   ЧР: hr_admin / hr123"
echo "   Директор: director_it / dir123"
echo ""

cd ..
