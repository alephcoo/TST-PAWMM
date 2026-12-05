# Isi katalog foods dari seed-foods.json (jalankan di STB atau laptop yang bisa akses PocketBase)
# Pakai: .\scripts\seed-foods.ps1 -Email admin@batasku.id -Password PasswordKuat123
param(
  [string]$Base = "http://localhost:8090",
  [Parameter(Mandatory=$true)][string]$Email,
  [Parameter(Mandatory=$true)][string]$Password
)

$auth = Invoke-RestMethod -Method Post -Uri "$Base/api/collections/_superusers/auth-with-password" `
  -ContentType "application/json" -Body (@{identity=$Email; password=$Password} | ConvertTo-Json)
$headers = @{ Authorization = $auth.token }

$foods = Get-Content "$PSScriptRoot\seed-foods.json" -Raw -Encoding UTF8 | ConvertFrom-Json
foreach ($f in $foods) {
  Invoke-RestMethod -Method Post -Uri "$Base/api/collections/foods/records" -Headers $headers `
    -ContentType "application/json; charset=utf-8" -Body ($f | ConvertTo-Json) | Out-Null
  Write-Host "OK: $($f.name)"
}
Write-Host "Selesai: $($foods.Count) makanan ditambahkan."
