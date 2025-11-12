@echo off
REM === Script de subida automática del proyecto de puntos de lealtad ===
echo -----------------------------------------------
echo  SUBIENDO PROYECTO "Programa_de_puntos" A GITHUB
echo -----------------------------------------------

REM Cambiar al directorio actual donde se encuentra este script
cd /d %~dp0

echo Inicializando repositorio local...
git init

echo Configurando nombre y correo de usuario...
git config --global user.name "Edu841013"
git config --global user.email "tu_correo@ejemplo.com"

echo Agregando repositorio remoto...
git remote add origin https://github.com/Edu841013/Programa_de_puntos.git

echo Cambiando a rama principal...
git branch -M main

echo Agregando archivos...
git add .

echo Creando commit inicial...
git commit -m "Versión inicial del sistema de puntos de lealtad"

echo Subiendo al repositorio remoto...
git push -u origin main

echo.
echo -----------------------------------------------
echo ✅ PROYECTO SUBIDO CORRECTAMENTE
echo Si GitHub solicita autenticación, usa tu TOKEN personal.
echo -----------------------------------------------
pause
