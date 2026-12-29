@echo off
title KINGS OF VICE - keep this window open
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo Node.js is missing on this PC. Get it from https://nodejs.org and try again.
  pause
  exit /b 1
)
set PORT=5180
if exist live\server.mjs (node live\server.mjs --open --online) else node server.mjs --open --online
pause
