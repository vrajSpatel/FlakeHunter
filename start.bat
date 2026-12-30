@echo off
rem Double-click to start FlakeHunter. Needs Docker Desktop and Node.js 22.9+.
cd /d "%~dp0"

docker info >nul 2>&1
if errorlevel 1 (
  echo Docker is not running. Start Docker Desktop, wait for the engine, then try again.
  pause
  exit /b 1
)

if not exist .env copy .env.example .env >nul
docker compose up -d --build --wait
if errorlevel 1 (
  echo The server did not start. See the message above.
  pause
  exit /b 1
)

if not exist node_modules call npm install
if not exist demo\node_modules call npm ci --prefix demo

echo.
echo Dashboard: http://localhost:4300
start http://localhost:4300
echo.
echo Next, the demo shop is tested 10 times. Refresh the dashboard to watch the flaky tests appear.
pause
call npm run measure -- 10 0
pause
