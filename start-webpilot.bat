@echo off
setlocal
cd /d "%~dp0"

where docker >nul 2>&1
if errorlevel 1 (
  echo [WebPilot AI] Docker is not installed or not on PATH.
  echo Install Docker Desktop from https://www.docker.com/products/docker-desktop/ and try again.
  pause
  exit /b 1
)

docker info >nul 2>&1
if errorlevel 1 (
  echo [WebPilot AI] Docker Desktop is not running. Please start Docker Desktop and try again.
  pause
  exit /b 1
)

echo Starting WebPilot AI containers...
docker compose up -d --build
if errorlevel 1 (
  echo [WebPilot AI] Failed to start Docker Compose stack.
  pause
  exit /b 1
)

echo Waiting for browser UI at http://localhost:3000 ...
timeout /t 4 /nobreak >nul
start "" "http://localhost:3000"

echo.
echo WebPilot AI is running!
echo   - Browser with WebPilot pre-loaded: http://localhost:3000 (or https://localhost:3001)
echo   - Demo pages directly:              http://localhost:5500/demo/
echo   - Press Alt+Shift+W inside the browser (or click the Extensions icon) to open the side panel.
echo   - To stop: docker compose down
pause
