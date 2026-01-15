#!/data/data/com.termux/files/usr/bin/bash

echo "Iniciando File Manager..."
echo "Instalando dependencias..."

pkg install -y nodejs

echo "Iniciando servidor..."
node server.js &

sleep 2

echo "Abrindo navegador..."
termux-open-url http://localhost:8080

echo "Servidor rodando em http://localhost:8080"
echo "Pressione Ctrl+C para parar"

wait
