Write-Host "=== Limpieza y revision rapida del PC ===" -ForegroundColor Cyan

# 1. Limpiar temporales del usuario (%TEMP%)
Write-Host "`n[1/4] Limpiando carpeta temporal de usuario..." -ForegroundColor Yellow
Get-ChildItem -Path $env:TEMP -Force -ErrorAction SilentlyContinue | Remove-Item -Recurse -Force -ErrorAction SilentlyContinue

# 2. Limpiar temporales de Windows (solo los que no esten en uso)
Write-Host "[2/4] Limpiando temporales de Windows disponibles..." -ForegroundColor Yellow
Get-ChildItem -Path "C:\Windows\Temp" -Force -ErrorAction SilentlyContinue | Remove-Item -Recurse -Force -ErrorAction SilentlyContinue

# 3. Limpiar cache DNS
Write-Host "[3/4] Limpiando cache DNS..." -ForegroundColor Yellow
ipconfig /flushdns | Out-Null

# 4. Mostrar espacio libre en disco C: y los 5 procesos con mas consumo de RAM
Write-Host "[4/4] Revisando espacio en disco y memoria RAM..." -ForegroundColor Yellow
$disco = Get-PSDrive C
$libreGB = [math]::Round($disco.Free / 1GB, 2)
Write-Host "`nEspacio libre en disco C: $libreGB GB" -ForegroundColor Green

Write-Host "`nTop 5 procesos usando mas RAM ahora mismo:" -ForegroundColor Cyan
Get-Process | Sort-Object WorkingSet64 -Descending | Select-Object -First 5 Name, @{Name="RAM_MB";Expression={[math]::Round($_.WorkingSet64 / 1MB, 1)}} | Format-Table -AutoSize

Write-Host "Listo. Si ves navegadores o apps pesadas arriba que no necesites, cierralas antes de renderizar o jugar." -ForegroundColor Gray