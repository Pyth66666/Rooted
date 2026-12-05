@echo off
cd /d "%~dp0"
if not exist ".next\BUILD_ID" (
  echo Building ROOTED for your pitch...
  node node_modules\next\dist\bin\next build
  if errorlevel 1 exit /b 1
)
echo Open http://localhost:3000 in your browser. Keep this window open during the demo.
node node_modules\next\dist\bin\next start -p 3000
