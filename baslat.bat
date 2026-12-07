@echo off
chcp 65001 >nul
cd /d "%~dp0"

where node >nul 2>nul
if errorlevel 1 (
  echo Node.js bulunamadi. https://nodejs.org adresinden kurup tekrar deneyin.
  pause
  exit /b 1
)

echo Eski acik kalan sunucu islemleri temizleniyor...
taskkill /F /IM node.exe >nul 2>nul

if not exist node_modules (
  echo Bagimliliklar kuruluyor, bu islem ilk seferde biraz surebilir...
  call npm install
)

if not exist data\db.json (
  echo Demo veri olusturuluyor...
  call npm run seed
)

echo Sunucu baslatiliyor ve 2 saniye icinde tarayici aciliyor...
start /b cmd /c "timeout /t 2 /nobreak >nul & start http://localhost:3000/?v=%RANDOM%"
call npm start
pause