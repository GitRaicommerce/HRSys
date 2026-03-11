@echo off
setlocal enabledelayedexpansion

echo ================================================
echo    HR Sistema - Instalacia i Startirane
echo ================================================
echo.

REM Check for Python
python --version >nul 2>&1
if errorlevel 1 (
    echo [ERROR] Python 3 ne e nameren. Molia instalirajte Python 3.11+
    exit /b 1
)
echo [OK] Python 3 e nameren

REM Check for Node.js
node --version >nul 2>&1
if errorlevel 1 (
    echo [ERROR] Node.js ne e nameren. Molia instalirajte Node.js 18+
    exit /b 1
)
echo [OK] Node.js e nameren
echo.

REM Backend setup
echo Nastrojka na Backend...
cd backend

REM Create virtual environment
if not exist "venv" (
    echo Sazdavane na virtualna sreda...
    python -m venv venv
)

REM Activate virtual environment
call venv\Scripts\activate

REM Install dependencies
echo Instalirane na Python zavisimosti...
pip install -r requirements.txt --quiet

REM Copy .env
if not exist ".env" (
    echo Sazdavane na .env fajl...
    copy .env.example .env
)

REM Initialize database
if not exist "hrsys.db" (
    echo Inicializacia na baza danni...
    python init_db.py
)

echo [OK] Backend e nastroen
echo.

REM Frontend setup
cd ..\frontend
echo Nastrojka na Frontend...

REM Install dependencies
if not exist "node_modules" (
    echo Instalirane na npm zavisimosti...
    npm install --silent
)

echo [OK] Frontend e nastroen
echo.

REM Done
echo ================================================
echo    OK Instalaciiata e zavarsena uspeshno!
echo ================================================
echo.
echo Za da startirate sistemata:
echo.
echo 1. Backend (v terminal 1):
echo    cd backend
echo    venv\Scripts\activate
echo    python main.py
echo.
echo 2. Frontend (v terminal 2):
echo    cd frontend
echo    npm run dev
echo.
echo 3. Otvorete http://localhost:3000
echo.
echo Testovi potrebiteli:
echo    ChR: hr_admin / hr123
echo    Direktor: director_it / dir123
echo.

cd ..
pause
