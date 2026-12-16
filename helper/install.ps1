<#
Registers the Skiff helper so the browser can start it (native messaging, Windows).

  powershell -ExecutionPolicy Bypass -File .\helper\install.ps1 -ExtensionId <id>
  powershell -ExecutionPolicy Bypass -File .\helper\install.ps1 -ExtensionId <id> -Browser brave
  powershell -ExecutionPolicy Bypass -File .\helper\install.ps1 -Remove

The extension id is shown in the Inspector tab of Skiff. It also builds the helper with cargo.
#>
param(
  [string]$ExtensionId,
  [ValidateSet('all', 'brave', 'chrome', 'edge')]
  [string]$Browser = 'all',
  [switch]$Remove
)

$ErrorActionPreference = 'Stop'

$HostName = 'com.skiffbrowser.helper'
$Keys = @{
  brave  = 'HKCU:\Software\BraveSoftware\Brave-Browser\NativeMessagingHosts'
  chrome = 'HKCU:\Software\Google\Chrome\NativeMessagingHosts'
  edge   = 'HKCU:\Software\Microsoft\Edge\NativeMessagingHosts'
}
$targets = if ($Browser -eq 'all') { @('brave', 'chrome', 'edge') } else { @($Browser) }

$dataDir = Join-Path $env:LOCALAPPDATA 'Skiff'
$manifestPath = Join-Path $dataDir "$HostName.json"

if ($Remove) {
  foreach ($name in $targets) {
    $key = "$($Keys[$name])\$HostName"
    if (Test-Path $key) {
      Remove-Item $key -Recurse
      Write-Host "OK  removed from $name"
    }
  }
  if (($Browser -eq 'all') -and (Test-Path $manifestPath)) {
    Remove-Item $manifestPath
    Write-Host "OK  removed $manifestPath"
  }
  return
}

if (-not $ExtensionId) {
  throw 'Missing -ExtensionId. You can see it in the Inspector tab of Skiff.'
}
if ($ExtensionId -notmatch '^[a-p]{32}$') {
  throw "That does not look like an extension id (32 letters from a to p): $ExtensionId"
}
if (-not (Get-Command cargo -ErrorAction SilentlyContinue)) {
  throw 'Rust is not installed. Get it from https://rustup.rs and open a new terminal.'
}

# 1. Build the helper
Write-Host 'Building the helper...'
Push-Location $PSScriptRoot
try {
  # cargo writes its progress to stderr, which PowerShell would treat as an error
  $ErrorActionPreference = 'Continue'
  cargo build --release
  $code = $LASTEXITCODE
  $ErrorActionPreference = 'Stop'
  if ($code -ne 0) { throw "cargo build failed (exit code $code)" }
}
finally {
  Pop-Location
}

$exe = Join-Path $PSScriptRoot 'target\release\skiff-helper.exe'
if (-not (Test-Path $exe)) { throw "Not found: $exe" }
Write-Host "OK  built $exe"

# 2. The manifest that tells the browser where the helper is and which extension may use it
New-Item -ItemType Directory -Path $dataDir -Force | Out-Null
$manifest = [ordered]@{
  name            = $HostName
  description     = 'Skiff helper'
  path            = $exe
  type            = 'stdio'
  allowed_origins = @("chrome-extension://$ExtensionId/")
}
$json = $manifest | ConvertTo-Json
[System.IO.File]::WriteAllText($manifestPath, $json, (New-Object System.Text.UTF8Encoding($false)))
Write-Host "OK  wrote $manifestPath"

# 3. One registry entry per browser, pointing at the manifest
foreach ($name in $targets) {
  New-Item -Path "$($Keys[$name])\$HostName" -Value $manifestPath -Force | Out-Null
  Write-Host "OK  registered for $name"
}

Write-Host ''
Write-Host 'Done. Go back to the Inspector tab of Skiff and press "Check again".'