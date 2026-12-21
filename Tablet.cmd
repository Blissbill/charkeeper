@echo off
cd /d "%~dp0"
echo Open http://PC-IP:4174/ on your tablet. Press Ctrl+C to stop.
ipconfig
python -m http.server 4174 --bind 0.0.0.0 --directory dist
pause
