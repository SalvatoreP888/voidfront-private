@echo off
py -3 --version >nul 2>nul
if not errorlevel 1 (
  py -3 "%~dp0modular\launcher.py" %*
  goto :vf_done
)
python3 --version >nul 2>nul
if not errorlevel 1 (
  python3 "%~dp0modular\launcher.py" %*
  goto :vf_done
)
python --version >nul 2>nul
if not errorlevel 1 (
  python "%~dp0modular\launcher.py" %*
  goto :vf_done
)
goto :vf_failed
:vf_done
if errorlevel 1 goto :vf_failed
goto :eof
:vf_failed
echo.
echo Launcher failed. Install Python 3 from python.org, then double-click again.
pause
