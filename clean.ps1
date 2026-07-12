# =============================================================================
# clean.ps1 - Limpieza segura de node_modules y dist
# Ejecutar con: PowerShell -ExecutionPolicy Bypass -File clean.ps1
# O como Administrador para eliminar archivos bloqueados
# =============================================================================

$root = $PSScriptRoot

$targets = @(
    "$root\backend\node_modules",
    "$root\frontend\node_modules",
    "$root\backend\dist",
    "$root\frontend\.next"
)

Write-Host "`n🧹 Limpieza de artefactos de build" -ForegroundColor Cyan
Write-Host "=====================================" -ForegroundColor Cyan

$totalFreed = 0

foreach ($path in $targets) {
    if (Test-Path $path) {
        $sizeMB = [math]::Round((Get-ChildItem $path -Recurse -Force -ErrorAction SilentlyContinue | Measure-Object -Property Length -Sum).Sum / 1MB, 2)
        Write-Host "`n  Eliminando: $path ($sizeMB MB)..." -ForegroundColor Yellow
        
        # Intentar con cmd /c rmdir primero (más robusto con archivos nativos)
        $result = cmd /c "rmdir /s /q ""$path"" 2>&1"
        
        if (Test-Path $path) {
            # Si aún existe, intentar con Remove-Item
            Remove-Item -Path $path -Recurse -Force -ErrorAction SilentlyContinue
        }
        
        if (Test-Path $path) {
            Write-Host "  ⚠  Algunos archivos no pudieron eliminarse (bloqueados por otro proceso)." -ForegroundColor DarkYellow
            Write-Host "     Ejecuta este script como Administrador o cierra el IDE y reintenta." -ForegroundColor DarkYellow
        } else {
            Write-Host "  ✅ Eliminado correctamente ($sizeMB MB liberados)" -ForegroundColor Green
            $totalFreed += $sizeMB
        }
    } else {
        Write-Host "`n  ⏭  No encontrado (ya limpio): $path" -ForegroundColor DarkGray
    }
}

Write-Host "`n=====================================" -ForegroundColor Cyan
Write-Host "✅ Limpieza completada. Espacio aproximado liberado: $totalFreed MB" -ForegroundColor Green
Write-Host "`nPara reinstalar dependencias:" -ForegroundColor White
Write-Host "  cd backend  && npm install" -ForegroundColor White
Write-Host "  cd frontend && npm install`n" -ForegroundColor White
