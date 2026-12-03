@echo off
call npm install
if errorlevel 1 exit /b 1
call npm run build
if errorlevel 1 exit /b 1
echo Build complete. Deploy index.html and the minified assets.
