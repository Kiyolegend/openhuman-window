@echo off
setlocal enabledelayedexpansion

echo ============================================
echo  OpenHuman - Starting services
echo ============================================
echo.

REM Load .env file if it exists
if exist .env (
    echo Loading environment from .env ...
    for /f "usebackq tokens=1,* delims==" %%A in (".env") do (
        set line=%%A
        if not "!line:~0,1!"=="#" (
            if not "%%A"=="" (
                set "%%A=%%B"
            )
        )
    )
)

REM Check required vars
if "%DATABASE_URL%"=="" (
    echo ERROR: DATABASE_URL is not set.
    echo Copy .env.example to .env and fill in your PostgreSQL connection string.
    pause
    exit /b 1
)

if "%SESSION_SECRET%"=="" (
    echo ERROR: SESSION_SECRET is not set.
    echo Generate one with: node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
    pause
    exit /b 1
)

REM Push DB schema
echo Pushing database schema...
call pnpm --filter @workspace/db run push
if errorlevel 1 (
    echo ERROR: Database push failed. Check your DATABASE_URL.
    pause
    exit /b 1
)

echo.
echo Starting API server on port 8080...
start "OpenHuman API" cmd /k "set PORT=8080 && pnpm --filter @workspace/api-server run dev"

echo Waiting for API server to start...
timeout /t 8 /nobreak >nul

echo Starting web server on port 3000...
start "OpenHuman Web" cmd /k "set PORT=3000 && pnpm --filter @workspace/web run dev"

echo.
echo ============================================
echo  OpenHuman is running!
echo  Open http://localhost:3000 in your browser
echo ============================================
echo.
pause
