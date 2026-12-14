@echo off
setlocal
cd /d "%~dp0"
title NK Portfolio - Servidor local

where py >nul 2>nul
if errorlevel 1 goto trypython
py -3 -c "import sys" >nul 2>nul
if errorlevel 1 goto trypython
set "PY=py -3"
goto serve

:trypython
where python >nul 2>nul
if errorlevel 1 goto trypython3
python -c "import sys" >nul 2>nul
if errorlevel 1 goto trypython3
set "PY=python"
goto serve

:trypython3
where python3 >nul 2>nul
if errorlevel 1 goto trypowershell
python3 -c "import sys" >nul 2>nul
if errorlevel 1 goto trypowershell
set "PY=python3"
goto serve

:serve
echo.
echo  NK Portfolio - servidor local
echo  http://localhost:8080
echo  Feche esta janela para encerrar.
echo.
start "" "http://localhost:8080"
%PY% -m http.server 8080
echo.
echo  O servidor foi encerrado.
pause
exit /b

:trypowershell
where powershell >nul 2>nul
if errorlevel 1 goto nopy
echo.
echo  Python nao encontrado. Usando o servidor do Windows...
echo.
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0servidor.ps1"
pause
exit /b

:nopy
echo.
echo  Nao foi possivel iniciar o servidor local.
echo  Abrindo o site diretamente. A fonte pode nao carregar.
echo.
start "" "%~dp0index.html"
pause
exit /b
