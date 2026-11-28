param(
    [Parameter(ValueFromRemainingArguments = $true)]
    [string[]]$TauriArgs
)

$ErrorActionPreference = "Stop"

$CargoBinPath = Join-Path $env:USERPROFILE ".cargo\bin"
if (-not (Get-Command cargo -ErrorAction SilentlyContinue)) {
    $CargoPath = Join-Path $CargoBinPath "cargo.exe"
    if (-not (Test-Path $CargoPath)) {
        throw "Rust/Cargo não foi encontrado. Instala o Rust através de https://rustup.rs/ e abre novamente o terminal."
    }

    $env:Path = "$CargoBinPath;$env:Path"
}

$CargoVersion = cargo --version
if ($LASTEXITCODE -ne 0) {
    throw "Cargo foi encontrado, mas não conseguiu arrancar. Executa 'rustup toolchain install stable' e tenta novamente."
}
Write-Host "Using $CargoVersion" -ForegroundColor DarkGray

$TauriPath = $PSScriptRoot
$RootPath = Split-Path -Parent $TauriPath
$AppPath = Join-Path $RootPath "App"

$env:TAURI_APP_PATH = $TauriPath
$env:TAURI_FRONTEND_PATH = $AppPath

Set-Location $AppPath

if ($null -eq $TauriArgs -or $TauriArgs.Count -eq 0) {
    npx tauri
} else {
    & npx tauri $TauriArgs
}
if ($LASTEXITCODE -ne 0) {
    throw "O comando do Tauri terminou com código $LASTEXITCODE."
}
