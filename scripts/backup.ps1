$ErrorActionPreference = "Stop"
$timestamp = Get-Date -Format "yyyy-MM-dd_HH-mm-ss"
$root = Split-Path -Parent $PSScriptRoot
$dest = Join-Path $root "backups\$timestamp"

New-Item -ItemType Directory -Force -Path $dest | Out-Null

$dbPath = Join-Path $root "prisma\dev.db"
if (Test-Path $dbPath) {
  Copy-Item $dbPath (Join-Path $dest "dev.db") -Force
}

$uploadsPath = Join-Path $root "storage\uploads"
if (Test-Path $uploadsPath) {
  Copy-Item $uploadsPath (Join-Path $dest "uploads") -Recurse -Force
}

Write-Host "Backup completed at: $dest"
