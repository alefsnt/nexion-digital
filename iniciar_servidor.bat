@echo off
title Servidor Local Nexion
color 0B
echo ===================================================
echo   INICIANDO SERVIDOR LOCAL DO JOGO (PYTHON)
echo ===================================================
echo.
echo Para acessar no Computador:
echo - Abra o navegador e digite: http://localhost:8000
echo.
echo Para acessar no Celular (conectado no mesmo Wi-Fi):
echo - Digite um dos seguintes enderecos IPv4 no navegador seguido de :8000
echo.
ipconfig | findstr /i "IPv4"
echo.
echo (Exemplo: http://192.168.0.15:8000)
echo.
echo Pressione CTRL+C nesta janela para desligar o servidor.
echo.
python -m http.server 8000
pause
