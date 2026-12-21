# Builds a clean Chrome Web Store upload ZIP strictly from dist/ and writes a SHA-256 checksum.
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.IO.Compression
Add-Type -AssemblyName System.IO.Compression.FileSystem

$projectRoot = Split-Path -Parent $PSScriptRoot
$distDir = Join-Path $projectRoot 'dist'
$manifestPath = Join-Path $distDir 'manifest.json'
if (-not (Test-Path -LiteralPath $manifestPath)) {
  throw 'dist/manifest.json is missing. Run npm test before packaging.'
}

$manifest = Get-Content -LiteralPath $manifestPath -Raw | ConvertFrom-Json
$version = $manifest.version
$releaseDir = Join-Path $projectRoot 'release'
New-Item -ItemType Directory -Force -Path $releaseDir | Out-Null

$zipPath = Join-Path $releaseDir "tabflow-v$version.zip"
$shaPath = Join-Path $releaseDir "tabflow-v$version.sha256"
if (Test-Path -LiteralPath $zipPath) { Remove-Item -LiteralPath $zipPath -Force }
if (Test-Path -LiteralPath $shaPath) { Remove-Item -LiteralPath $shaPath -Force }

# Create ZIP with forward-slash paths inside the archive (required for cross-platform compatibility).
$zip = [System.IO.Compression.ZipFile]::Open($zipPath, [System.IO.Compression.ZipArchiveMode]::Create)
try {
  $files = Get-ChildItem -LiteralPath $distDir -Recurse -File | Sort-Object FullName
  foreach ($file in $files) {
    $relative = $file.FullName.Substring($distDir.Length).TrimStart('\', '/').Replace('\', '/')
    # Guard against accidental dev/source-map/junk files.
    if ($relative -match '(\.map$|^\.|ui-fixture|favicon\.svg$|icons\.svg$)') {
      throw "Unexpected file in dist/: $relative"
    }
    [System.IO.Compression.ZipFileExtensions]::CreateEntryFromFile($zip, $file.FullName, $relative, [System.IO.Compression.CompressionLevel]::Optimal) | Out-Null
  }
} finally {
  $zip.Dispose()
}

$hash = (Get-FileHash -LiteralPath $zipPath -Algorithm SHA256).Hash.ToLowerInvariant()
"$hash  tabflow-v$version.zip" | Set-Content -LiteralPath $shaPath -Encoding ASCII

$sizeKb = [Math]::Round((Get-Item -LiteralPath $zipPath).Length / 1KB, 1)
Write-Output "Created $zipPath ($sizeKb KB)"
Write-Output "SHA-256: $hash"
