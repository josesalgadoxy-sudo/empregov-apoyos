@echo off
REM Arranca el bot y el túnel gratuito de Cloudflare.
cd /d %~dp0
start "Bot Apoyos" cmd /k node --no-warnings src\server.js
timeout /t 2 >nul
cloudflared tunnel --url http://localhost:3000
