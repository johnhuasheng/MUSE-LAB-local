@echo off
setlocal
cd /d "%~dp0"

where.exe node.exe >nul 2>nul
if errorlevel 1 goto node_missing

if not exist "node_modules\vinext\package.json" (
  echo First-time setup: installing required files. Please wait...
  call npm.cmd install --workspaces=false --include=dev --include=optional --no-audit --no-fund
  if errorlevel 1 goto install_failed
)

set "MUSE_LAB_OPEN_BROWSER=1"
node.exe scripts\run-framework.mjs open-existing
if not errorlevel 1 goto already_running

echo Starting MUSE LAB...
echo The exact address will appear on the line beginning with: MUSE LAB URL:
echo Keep this window open while using the website.
call npm.cmd run dev
goto finished

:already_running
echo An existing MUSE LAB website was opened in your browser.
echo This extra launcher window will close automatically.
timeout /t 2 /nobreak >nul
exit /b 0

:node_missing
echo Node.js was not found. Install Node.js, then run this file again.
pause
exit /b 1

:install_failed
echo Setup failed. Check the internet connection, then run this file again.
pause
exit /b 1

:finished
echo The local website has stopped.
pause
