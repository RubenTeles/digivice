param(
    [Parameter(ValueFromRemainingArguments = $true)]
    [string[]]$TauriArgs
)

$ErrorActionPreference = "Stop"

$TauriPath = $PSScriptRoot
$RootPath = Split-Path -Parent $TauriPath
$BackendPath = Join-Path $RootPath "Backend"
$FrontendPath = Join-Path $RootPath "Frontend"
$OutTempPath = Join-Path $RootPath "out_temp"
$TauriBinariesPath = Join-Path $TauriPath "binaries"
$TauriDebugPath = Join-Path $TauriPath "target\debug"

function Copy-SidecarRuntimeAssets {
    param(
        [string]$SourceDirectory,
        [string]$DestinationDirectory
    )

    New-Item -ItemType Directory -Force -Path $DestinationDirectory | Out-Null
    Copy-Item -Path (Join-Path $SourceDirectory "appsettings.json") -Destination $DestinationDirectory -Force

    $memoryDestination = Join-Path $DestinationDirectory "Memory"
    if (Test-Path $memoryDestination) {
        Remove-Item -Recurse -Force $memoryDestination
    }
    Copy-Item -Path (Join-Path $SourceDirectory "Memory") -Destination $memoryDestination -Recurse -Force
}

Write-Host "Preparing the backend sidecar..." -ForegroundColor Cyan
Set-Location $BackendPath
if (Test-Path $OutTempPath) { Remove-Item -Recurse -Force $OutTempPath }
dotnet publish -c Release -r win-x64 --self-contained true -p:PublishSingleFile=true -o $OutTempPath
if ($LASTEXITCODE -ne 0) {
    throw "A compilação do backend terminou com código $LASTEXITCODE."
}

$PublishedBackendPath = Join-Path $OutTempPath "Backend.exe"
if (-not (Test-Path $PublishedBackendPath)) {
    throw "O executável do backend não foi criado em $PublishedBackendPath."
}

New-Item -ItemType Directory -Force -Path $TauriBinariesPath | Out-Null
$SidecarFileName = "backend-x86_64-pc-windows-msvc.exe"
Copy-Item -Path $PublishedBackendPath -Destination (Join-Path $TauriBinariesPath $SidecarFileName) -Force
Copy-SidecarRuntimeAssets -SourceDirectory $OutTempPath -DestinationDirectory $TauriBinariesPath

New-Item -ItemType Directory -Force -Path $TauriDebugPath | Out-Null
Copy-Item -Path (Join-Path $TauriBinariesPath $SidecarFileName) -Destination (Join-Path $TauriDebugPath $SidecarFileName) -Force
Copy-Item -Path (Join-Path $TauriBinariesPath $SidecarFileName) -Destination (Join-Path $TauriDebugPath "backend.exe") -Force
Copy-SidecarRuntimeAssets -SourceDirectory $TauriBinariesPath -DestinationDirectory $TauriDebugPath
Remove-Item -Recurse -Force $OutTempPath

$env:TAURI_APP_PATH = $TauriPath
$env:TAURI_FRONTEND_PATH = $FrontendPath
Set-Location $FrontendPath

if ($null -eq $TauriArgs -or $TauriArgs.Count -eq 0) {
    npx tauri
} else {
    & npx tauri $TauriArgs
}
if ($LASTEXITCODE -ne 0) {
    throw "O comando do Tauri terminou com código $LASTEXITCODE."
}
