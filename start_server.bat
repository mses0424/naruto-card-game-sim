@echo off
title NARUTO CARD GAME Simulator Server
echo Starting local server on http://localhost:8765 ...
start "" "http://localhost:8765/"
powershell -ExecutionPolicy Bypass -File "%~dp0start_server.ps1" -Port 8765
pause
