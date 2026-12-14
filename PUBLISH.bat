@echo off
chcp 65001 >nul
title Portfolio Geral - publicar no GitHub Pages
setlocal
cd /d "%~dp0"

rem ============================================================
rem  PUBLISH.bat - publicar/atualizar o Portfolio Geral
rem  no GitHub Pages: https://joaoimmianowsky.github.io
rem ------------------------------------------------------------
rem  Modelo Git (mesmo padrao dos PUBLISH.bat do NK TOOLS):
rem  o site vive na raiz deste repo (conta joaoimmianowsky,
rem  repositorio joaoimmianowsky.github.io) e cada push na
rem  branch main publica na hora.
rem
rem  Menu:
rem    1 - Publicar alteracoes (commit + push)
rem    2 - Primeira vez: criar/conectar o repo e enviar
rem    3 - Ver estado (git status + ultimos commits)
rem    0 - Sair
rem
rem  Linha de comando (opcional):
rem    PUBLISH.bat publicar              commit + push, sem menu
rem    PUBLISH.bat publicar "mensagem"   commit com essa mensagem
rem    PUBLISH.bat estado                so mostra estado/log
rem
rem  PRIMEIRA VEZ (ainda nao feito - ver PUBLICAR.md):
rem  a conta GitHub "joaoimmianowsky" precisa existir e estar
rem  logada no gh desta maquina (gh auth login). Depois rode
rem  a opcao [2] deste .bat uma unica vez.
rem  Precisa de Git e GitHub CLI (gh): https://cli.github.com
rem ============================================================

set "REPO=joaoimmianowsky/joaoimmianowsky.github.io"
set "URL=https://joaoimmianowsky.github.io"
set "CLI="

if /i "%~1"=="publicar" set "CLI=1" & call :publicar "%~2" & exit /b %ERRORLEVEL%
if /i "%~1"=="estado" set "CLI=1" & call :estado & exit /b 0

:menu
cls
echo.
echo   ==========================================================
echo    PORTFOLIO GERAL - GitHub Pages (repo: %REPO%)
echo   ==========================================================
echo.
echo    1 - Publicar alteracoes (commit + push)
echo    2 - Primeira vez: criar/conectar repo e enviar
echo    3 - Ver estado (status + log)
echo    0 - Sair
echo.
set "OP="
set /p "OP=  Escolha: "
if "%OP%"=="1" goto publicar_menu
if "%OP%"=="2" goto primeira_menu
if "%OP%"=="3" goto estado_menu
if "%OP%"=="0" exit /b 0
echo.
echo   Opcao invalida.
goto menu

:publicar_menu
call :publicar
pause
goto menu

:primeira_menu
call :primeira_vez
pause
goto menu

:estado_menu
call :estado
pause
goto menu

rem ============================================================
rem  Sub-rotinas
rem ============================================================

:detectar
where git >nul 2>nul
if errorlevel 1 goto erro_git
where gh >nul 2>nul
if errorlevel 1 goto erro_gh
goto :eof

:identidade
rem Garante nome/e-mail LOCAL do repo (nunca mexe no global).
git config user.name >nul 2>nul
if not errorlevel 1 goto id_ok
for /f "usebackq tokens=*" %%I in (`gh api user --jq .login 2^>nul`) do set "GHLOGIN=%%I"
for /f "usebackq tokens=*" %%I in (`gh api user --jq .id 2^>nul`) do set "GHID=%%I"
if defined GHLOGIN git config user.name "%GHLOGIN%"
if defined GHLOGIN if defined GHID git config user.email "%GHID%+%GHLOGIN%@users.noreply.github.com"
echo   Identidade local do repo ajustada (usuario do gh).
:id_ok
goto :eof

:publicar
call :detectar
if errorlevel 1 goto :eof
call :identidade
echo.
echo   == Publicando alteracoes em %REPO% ==
git rev-parse --is-inside-work-tree >nul 2>nul
if errorlevel 1 git init -b main >nul
git remote get-url origin >nul 2>nul
if errorlevel 1 goto sem_remote
git add -A
git diff --cached --quiet
if not errorlevel 1 goto so_push
set "MSG=%~1"
if not defined MSG set "MSG=publish %DATE% %TIME%"
echo   Commit: %MSG%
git commit -m "%MSG%"
if errorlevel 1 goto erro_commit
:so_push
echo   Enviando (push) para o GitHub...
git push origin main
if errorlevel 1 goto erro_push
echo.
echo   ==========================================================
echo    Publicado! O GitHub Pages atualiza em ~1 minuto:
echo    %URL%
echo   ==========================================================
goto :eof

:sem_remote
echo.
echo   Este repo ainda nao tem remote "origin".
echo   Rode a opcao [2] Primeira vez (cria/conecta o repo).
goto :eof

:primeira_vez
call :detectar
if errorlevel 1 goto :eof
call :identidade
echo.
echo   == Primeira publicacao: %REPO% ==
for /f "usebackq tokens=*" %%I in (`gh api user --jq .login 2^>nul`) do set "GHLOGIN=%%I"
if not defined GHLOGIN goto erro_sem_login
if /i not "%GHLOGIN%"=="joaoimmianowsky" goto erro_conta_errada
echo   Conta logada no gh: %GHLOGIN% (correta)
git rev-parse --is-inside-work-tree >nul 2>nul
if errorlevel 1 git init -b main
gh repo view "%REPO%" >nul 2>nul
if not errorlevel 1 goto repo_existe
echo   Criando o repositorio publico %REPO% ...
gh repo create "%REPO%" --public --description "Portfolio geral de Joao Immianowsky (Nowsk) - Direcao Criativa"
if errorlevel 1 goto erro_criar
goto conectar
:repo_existe
echo   O repositorio %REPO% ja existe - conectando.
:conectar
git remote get-url origin >nul 2>nul
if errorlevel 1 git remote add origin "https://github.com/%REPO%.git"
git add -A
git diff --cached --quiet
if errorlevel 1 git commit -m "publish inicial %DATE% %TIME%"
echo   Enviando a branch main (primeiro push)...
git push -u origin main
if errorlevel 1 goto erro_push
echo   Ativando o Pages na branch main (se ja estiver ativo, ignora)...
gh api --method POST "repos/%REPO%/pages" -f "source[branch]=main" -f "source[path]=/" >nul 2>nul
echo.
echo   ==========================================================
echo    Pronto! Portfolio geral no ar (pode levar ~1 minuto):
echo    %URL%
echo    Se der 404 na primeira visita, espere e recarregue;
echo    persistindo, ative em GitHub -%REPO% - Settings - Pages.
echo   ==========================================================
goto :eof

:estado
echo.
echo   == Estado: Portfolio Geral (%REPO%) ==
git status --short --branch
echo.
git log --oneline -5
echo.
git remote -v
goto :eof

:erro_git
echo.
echo   [ERRO] Git nao encontrado. Instale em https://git-scm.com
echo   e rode de novo.
goto :eof

:erro_gh
echo.
echo   [ERRO] GitHub CLI (gh) nao encontrado.
echo   Instale em https://cli.github.com e rode: gh auth login
goto :eof

:erro_sem_login
echo.
echo   [ERRO] Ninguem logado no gh nesta maquina.
echo   Primeiro crie a conta "joaoimmianowsky" em
echo   https://github.com/signup (o nome estava livre em
echo   14/12/2026), depois rode: gh auth login
echo   e entre com essa conta. Ai volte aqui e use a opcao [2].
goto :eof

:erro_conta_errada
echo.
echo   [ERRO] A conta logada no gh e "%GHLOGIN%", mas este repo
echo   precisa da conta "joaoimmianowsky".
echo   Rode: gh auth login   (entre com joaoimmianowsky)
echo   ou:   gh auth switch  (se ela ja estiver conectada)
echo   Depois volte aqui e use a opcao [2].
goto :eof

:erro_criar
echo.
echo   [ERRO] Nao consegui criar o repo %REPO%.
echo   Confira se a conta logada e joaoimmianowsky e tente de novo.
goto :eof

:erro_commit
echo.
echo   [ERRO] O commit falhou (mensagem acima).
goto :eof

:erro_push
echo.
echo   [ERRO] O push falhou.
echo   Dicas: confirme login (gh auth status), internet e se a
echo   conta logada no gh e a "joaoimmianowsky".
goto :eof
