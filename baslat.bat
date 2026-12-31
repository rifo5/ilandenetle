@echo off
setlocal
chcp 65001 >nul
cd /d "%~dp0"
title IlanDenetle

set "PY="
py -3 -c "import sys; sys.exit(sys.version_info < (3, 9))" >nul 2>nul && set "PY=py -3"
if not defined PY python -c "import sys; sys.exit(sys.version_info < (3, 9))" >nul 2>nul && set "PY=python"
if not defined PY (
  echo.
  echo  Python 3.9 ya da ustu bulunamadi. https://www.python.org/downloads/ adresinden kur,
  echo  kurulumda "Add python.exe to PATH" kutusunu isaretle ve bu dosyayi tekrar ac.
  echo.
  if not defined ILANDENETLE_SESSIZ pause
  exit /b 1
)

rem Kurulacak paket yok, dogrudan acilir
%PY% -X utf8 calistir.py %*
if errorlevel 1 (
  echo.
  echo  Acilamadi. Yukaridaki mesaja bak ve tekrar dene.
  echo.
  if not defined ILANDENETLE_SESSIZ pause
  exit /b 1
)
