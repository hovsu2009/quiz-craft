@echo off
setlocal
cd /d "%~dp0"
py -3 -m pip install -r requirements-parser.txt
if errorlevel 1 (
  echo Khong cai duoc PyMuPDF. Hay kiem tra Python va ket noi Internet.
  pause
  exit /b 1
)
py -3 run_parser.py
pause
