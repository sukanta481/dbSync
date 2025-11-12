@echo off
REM 🚀 Build script for Windows

echo 🔨 Building Database Sync Tool...
echo.

REM Step 1: Install dependencies
echo 📦 Installing dependencies...
call npm install
if %ERRORLEVEL% neq 0 (
    echo ❌ Failed to install dependencies
    exit /b 1
)

REM Step 2: Run TypeScript check
echo 🔍 Checking TypeScript...
call npm run check
if %ERRORLEVEL% neq 0 (
    echo ⚠️  TypeScript warnings found, continuing...
)

REM Step 3: Build
echo 🏗️  Building application...
call npm run build
if %ERRORLEVEL% neq 0 (
    echo ❌ Build failed
    exit /b 1
)

REM Step 4: Create data directory
echo 📁 Creating data directory...
if not exist "server\data" mkdir server\data

echo.
echo ✅ Build complete!
echo.
echo 📦 Built files:
echo    - dist/public/     (Frontend)
echo    - dist/index.js    (Backend)
echo.
echo 🚀 To start production server:
echo    npm start
echo.
echo 🐳 To build Docker image:
echo    docker build -t dbsync-tool .
echo.
