@echo off
echo ========================================
echo Gospel Movies - Push to GitHub
echo ========================================
echo.

REM Change to project directory
cd /d "%~dp0"

echo Step 1: Running pre-push verification...
python verify_before_push.py
if errorlevel 1 (
    echo.
    echo WARNING: Some verification checks failed!
    echo Review the issues above before proceeding.
    echo.
    set /p continue="Do you want to continue anyway? (y/N): "
    if /i not "%continue%"=="y" (
        echo Push cancelled.
        pause
        exit /b 1
    )
)

echo.
echo ========================================
echo Step 2: Initializing Git repository...
echo ========================================
git init
if errorlevel 1 (
    echo ERROR: Failed to initialize git repository
    pause
    exit /b 1
)

echo.
echo ========================================
echo Step 3: Adding files...
echo ========================================
git add .
if errorlevel 1 (
    echo ERROR: Failed to add files
    pause
    exit /b 1
)

echo.
echo ========================================
echo Step 4: Creating initial commit...
echo ========================================
git commit -m "Initial commit: Gospel Movies streaming platform" -m "- Complete Netflix-style streaming platform" -m "- User authentication and social features" -m "- Reviews, ratings, and recommendations" -m "- Analytics dashboard" -m "- Mobile React Native app" -m "- Payment integration with Stripe" -m "- Docker deployment setup" -m "- Comprehensive documentation"
if errorlevel 1 (
    echo ERROR: Failed to create commit
    pause
    exit /b 1
)

echo.
echo ========================================
echo Step 5: Adding remote repository...
echo ========================================
git remote add origin https://github.com/lanretuase/Gospel_Movie_app.git
if errorlevel 1 (
    echo Note: Remote might already exist
    git remote set-url origin https://github.com/lanretuase/Gospel_Movie_app.git
)

echo.
echo ========================================
echo Step 6: Setting main branch...
echo ========================================
git branch -M main
if errorlevel 1 (
    echo ERROR: Failed to set main branch
    pause
    exit /b 1
)

echo.
echo ========================================
echo Step 7: Pushing to GitHub...
echo ========================================
echo This may take a few moments...
echo.
git push -u origin main
if errorlevel 1 (
    echo.
    echo ERROR: Failed to push to GitHub
    echo.
    echo Possible reasons:
    echo - Repository doesn't exist on GitHub
    echo - You don't have permission
    echo - Network connection issues
    echo - Authentication failed
    echo.
    echo Please check your GitHub credentials and repository access.
    pause
    exit /b 1
)

echo.
echo ========================================
echo SUCCESS! Project pushed to GitHub
echo ========================================
echo.
echo Your project is now available at:
echo https://github.com/lanretuase/Gospel_Movie_app
echo.
echo Next steps:
echo 1. Visit your repository on GitHub
echo 2. Verify all files are present
echo 3. Add repository description and topics
echo 4. Enable GitHub Actions (CI/CD)
echo 5. Create your first release
echo.
pause
