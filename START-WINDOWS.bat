@echo off
cd /d "%~dp0"
where node >nul 2>nul || (echo Install Node.js 22 LTS first. & pause & exit /b 1)
if not exist .env.local copy .env.example .env.local >nul
call npm ci --no-audit --no-fund
if errorlevel 1 (pause & exit /b 1)
call npm run dev
pause
