$ErrorActionPreference = "Stop"

$RootPath = $PSScriptRoot
$FrontendPath = Join-Path $RootPath "Frontend"
$TauriScriptPath = Join-Path $RootPath "Tauri\run-tauri.ps1"
$CargoBinPath = Join-Path $env:USERPROFILE ".cargo\bin"

foreach ($commandName in @("dotnet", "node", "npm")) {
    if (-not (Get-Command $commandName -ErrorAction SilentlyContinue)) {
        throw "$commandName não foi encontrado no PATH. Instala-o e abre novamente o terminal."
    }
}

if (-not (Get-Command "cargo" -ErrorAction SilentlyContinue)) {
    $cargoExe = Join-Path $CargoBinPath "cargo.exe"
    if (Test-Path $cargoExe) {
        $env:Path = "$CargoBinPath;$env:Path"
    } else {
        throw "Rust/Cargo não foi encontrado. Instala o Rust através de https://rustup.rs/ e abre novamente o terminal."
    }
}

if (-not (Test-Path (Join-Path $FrontendPath "node_modules"))) {
    Write-Host "A instalar as dependências do frontend..." -ForegroundColor Cyan
    Push-Location $FrontendPath
    try {
        npm install
        if ($LASTEXITCODE -ne 0) {
            throw "npm install terminou com código $LASTEXITCODE."
        }
    } finally {
        Pop-Location
    }
}

Write-Host "A iniciar Digivice em modo de desenvolvimento..." -ForegroundColor Cyan
& $TauriScriptPath dev
if ($LASTEXITCODE -ne 0) {
    throw "O arranque do Tauri terminou com código $LASTEXITCODE."
}
