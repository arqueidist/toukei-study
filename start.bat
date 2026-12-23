@echo off
cd /d "%~dp0"
if not exist node_modules\.bin\vite.cmd (
 call npm.cmd install
 if errorlevel 1 exit /b 1
)
call npm.cmd run dev -- --host localhost --port 5173 --strictPort --open
if errorlevel 1 pause
