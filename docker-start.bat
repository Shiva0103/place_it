@echo off
echo ========================================================
echo Starting PickIt with Docker Compose...
echo ========================================================
docker compose up -d --build
if %errorlevel% neq 0 (
    echo.
    echo [ERROR] Docker failed to start.
    echo Please ensure Docker Desktop is open and running on your computer.
    pause
    exit /b %errorlevel%
)
echo.
echo ========================================================
echo PickIt is now live in Docker!
echo ========================================================
echo Web App:   http://localhost:8080
echo Database:  localhost:5432 (PostgreSQL)
echo.
echo To view logs, run: docker compose logs -f
echo To stop, run: docker-stop.bat
echo ========================================================
pause

