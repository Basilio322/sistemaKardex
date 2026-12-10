# Script para previsualizar la versión estática de Kardex Cole
# Uso: .\preview.ps1

$currentPath = $PSScriptRoot

Write-Host "🎨 Kardex Cole - Versión Estática" -ForegroundColor Cyan
Write-Host "====================================`n" -ForegroundColor Cyan

# Verificar archivos esenciales
$requiredFiles = @(
    "index.html",
    "login.html",
    "guest.html",
    "pages\dashboard.html",
    "assets\css\style.css"
)

$missing = @()
foreach ($file in $requiredFiles) {
    if (-Not (Test-Path (Join-Path $currentPath $file))) {
        $missing += $file
    }
}

if ($missing.Count -gt 0) {
    Write-Host "❌ Faltan archivos esenciales:" -ForegroundColor Red
    $missing | ForEach-Object { Write-Host "   - $_" -ForegroundColor Yellow }
    exit 1
}

Write-Host "✅ Archivos verificados correctamente`n" -ForegroundColor Green
Write-Host "📋 Pantallas disponibles:" -ForegroundColor Cyan
Write-Host "   • index.html         - Pantalla de bienvenida" -ForegroundColor White
Write-Host "   • login.html         - Formulario de acceso" -ForegroundColor White
Write-Host "   • guest.html         - Vista de invitado" -ForegroundColor White
Write-Host "   • pages/dashboard.html - Panel de control`n" -ForegroundColor White

# Verificar si PHP está disponible
$phpPath = "C:\xampp\php\php.exe"
if (Test-Path $phpPath) {
    Write-Host "🌐 Iniciando servidor PHP en http://localhost:8000`n" -ForegroundColor Green
    Write-Host "   📌 Versión estática - sin funcionalidad backend" -ForegroundColor Yellow
    Write-Host "   ⚠️  Los formularios NO funcionan (esperado)" -ForegroundColor Yellow
    Write-Host "`n   Presiona Ctrl+C para detener el servidor`n" -ForegroundColor Gray
    
    # Abrir navegador automáticamente después de 2 segundos
    Start-Sleep -Seconds 2
    Start-Process "http://localhost:8000"
    
    # Iniciar servidor
    Set-Location $currentPath
    & $phpPath -S localhost:8000
} else {
    Write-Host "⚠️  PHP no encontrado en $phpPath" -ForegroundColor Yellow
    Write-Host "`n📝 Alternativas:" -ForegroundColor Cyan
    Write-Host "   1. Con Python 3:" -ForegroundColor White
    Write-Host "      cd `"$currentPath`"" -ForegroundColor Gray
    Write-Host "      python -m http.server 8000`n" -ForegroundColor Gray
    Write-Host "   2. Con Node.js:" -ForegroundColor White
    Write-Host "      npx http-server `"$currentPath`" -p 8000`n" -ForegroundColor Gray
    Write-Host "   3. Abrir directamente:" -ForegroundColor White
    Write-Host "      Abre index.html en tu navegador`n" -ForegroundColor Gray
    
    # Intentar abrir directamente el archivo
    $indexPath = Join-Path $currentPath "index.html"
    Write-Host "🌐 Abriendo en el navegador..." -ForegroundColor Green
    Start-Process $indexPath
}
