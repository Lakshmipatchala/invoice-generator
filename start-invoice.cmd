@echo off
title Invoice Generator - close this window to stop
cd /d C:\Projects\invoice-generator
start "" cmd /c "timeout /t 6 >nul & start http://localhost:3000"
npm run dev
