
@echo off
chcp 65001 >nul
setlocal EnableDelayedExpansion

title React Automatic GitHub Pages Deployment

echo.
echo ==================================================
echo          REACT GITHUB PAGES DEPLOYER
echo ==================================================
echo.

:: ==========================================
:: 1. ЗАПРОС ДАННЫХ GITHUB
:: ==========================================

set /p GH_USER=Enter GitHub username: 
set /p GH_REPO=Enter repository name: 

if "%GH_USER%"=="" goto error_input
if "%GH_REPO%"=="" goto error_input

set "SITE_URL=https://%GH_USER%.github.io/%GH_REPO%/"
set "GIT_URL=https://github.com/%GH_USER%/%GH_REPO%.git"

echo.
echo GitHub user: %GH_USER%
echo Repository: %GH_REPO%
echo Website: %SITE_URL%
echo.

:: ==========================================
:: 2. ПРОВЕРКА ИНСТРУМЕНТОВ
:: ==========================================

echo [1/8] Checking environment...

where node >nul 2>nul
if errorlevel 1 (
    echo [ERROR] Node.js is not installed!
    goto error
)

where npm >nul 2>nul
if errorlevel 1 (
    echo [ERROR] npm is not installed!
    goto error
)

where git >nul 2>nul
if errorlevel 1 (
    echo [ERROR] Git is not installed!
    goto error
)

:: Проверка package.json
if not exist package.json (
    echo [ERROR] package.json not found!
    echo Run this script from React project root.
    goto error
)

:: ==========================================
:: 3. ОПРЕДЕЛЕНИЕ REACT СБОРКИ
:: ==========================================

echo.
echo [2/8] Detecting project type...

node -e "const p=require('./package.json'); const d={...p.dependencies,...p.devDependencies}; if(d.vite) process.exit(0); if(d['react-scripts']) process.exit(1); process.exit(2)"

if errorlevel 2 (
    echo [ERROR] Unsupported build system!
    echo Supported: Vite and Create React App.
    goto error
)

if errorlevel 1 (
    set "BUILD_DIR=build"
    set "PROJECT_TYPE=CRA"
) else (
    set "BUILD_DIR=dist"
    set "PROJECT_TYPE=VITE"
)

echo Detected: !PROJECT_TYPE!
echo Build directory: !BUILD_DIR!

:: ==========================================
:: 4. УСТАНОВКА ЗАВИСИМОСТЕЙ
:: ==========================================

echo.
echo [3/8] Installing dependencies...

call npm install
if errorlevel 1 goto error

echo.
echo Installing gh-pages...

call npm install --save-dev gh-pages
if errorlevel 1 goto error

:: ==========================================
:: 5. АВТОМАТИЧЕСКАЯ НАСТРОЙКА
:: ==========================================

echo.
echo [4/8] Configuring GitHub Pages...

call npm pkg set "homepage=%SITE_URL%"
if errorlevel 1 goto error

:: ==========================================
:: 6. СБОРКА ПРОЕКТА
:: ==========================================

echo.
echo [5/8] Building React project...

if "!PROJECT_TYPE!"=="VITE" (
    call npm run build -- --base="/%GH_REPO%/"
) else (
    call npm run build
)

if errorlevel 1 goto error

if not exist "!BUILD_DIR!\index.html" (
    echo [ERROR] Build output not found!
    goto error
)

:: ==========================================
:: 7. ПУБЛИКАЦИЯ НА GITHUB PAGES
:: ==========================================

echo.
echo [6/8] Publishing to GitHub Pages...

call npx gh-pages -d "!BUILD_DIR!" -r "%GIT_URL%"

if errorlevel 1 (
    echo [ERROR] GitHub deployment failed!
    echo Check repository access and GitHub credentials.
    goto error
)

:: ==========================================
:: 8. ПРОВЕРКА GITHUB PAGES
:: ==========================================

echo.
echo [7/8] Checking GitHub Pages availability...
echo.
echo Website: %SITE_URL%
echo.

set /a ATTEMPT=0
set "MAX_ATTEMPTS=30"

:check_site

set /a ATTEMPT+=1
set "HTTP_STATUS="

echo Checking %ATTEMPT%/%MAX_ATTEMPTS%...

for /f %%H in ('curl -L -s -o NUL -w "%%{http_code}" "%SITE_URL%"') do (
    set "HTTP_STATUS=%%H"
)

if "!HTTP_STATUS!"=="200" goto success

if !ATTEMPT! GEQ %MAX_ATTEMPTS% goto timeout

echo Website is not ready yet.
echo Waiting 10 seconds...

timeout /t 10 /nobreak >nul

goto check_site

:: ==========================================
:: УСПЕШНАЯ ПУБЛИКАЦИЯ
:: ==========================================

:success

echo.
echo ==================================================
echo              DEPLOY SUCCESSFUL!
echo ==================================================
echo.
echo GitHub username: %GH_USER%
echo Repository: %GH_REPO%
echo HTTP Status: 200
echo.
echo Your website is ONLINE:
echo %SITE_URL%
echo.
echo ==================================================

start "" "%SITE_URL%"

pause
exit /b 0

:: ==========================================
:: ТАЙМАУТ ПРОВЕРКИ
:: ==========================================

:timeout

echo.
echo ==================================================
echo          DEPLOYMENT COMPLETED
echo ==================================================
echo.
echo [WARNING] Website did not return HTTP 200.
echo GitHub may still be publishing your website.
echo.
echo Check GitHub Pages settings:
echo https://github.com/%GH_USER%/%GH_REPO%/settings/pages
echo.
echo Website: %SITE_URL%
echo.
pause
exit /b 0

:: ==========================================
:: ОШИБКИ
:: ==========================================

:error_input

echo.
echo [ERROR] GitHub username and repository are required!
pause
exit /b 1

:error

echo.
echo ==================================================
echo                DEPLOY FAILED!
echo ==================================================
echo.
echo Check the errors above.
echo.
pause
exit /b 1
