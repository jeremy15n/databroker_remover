# Privacy Toolkit - start script for Windows.
# Easiest way to run: double-click "Setup-Windows.bat" in the project folder.
# Everything else (email account, your details) is set up in the browser.

# "Continue", not "Stop": Windows PowerShell 5.1 turns anything a program writes
# to stderr (docker prints warnings and build progress there) into an error, and
# "Stop" would abort the script on it. Failures are checked with $LASTEXITCODE.
$ErrorActionPreference = "Continue"

# Any unexpected error: show it and keep the window open instead of closing.
trap {
    Write-Host ""
    Write-Host "Something went wrong: $_" -ForegroundColor Red
    Write-Host ""
    Read-Host "Press Enter to close"
    exit 1
}
Set-Location (Split-Path -Parent $PSScriptRoot)

function Stop-WithError([string]$Message) {
    Write-Host ""
    Write-Host "ERROR: $Message" -ForegroundColor Red
    Write-Host ""
    Read-Host "Press Enter to close"
    exit 1
}

Write-Host "============================================" -ForegroundColor Cyan
Write-Host "  Privacy Toolkit"                            -ForegroundColor Cyan
Write-Host "============================================" -ForegroundColor Cyan
Write-Host ""

# --- 1. Docker installed? ---------------------------------------------------
if (-not (Get-Command docker -ErrorAction SilentlyContinue)) {
    Write-Host "Docker Desktop is required and is not installed." -ForegroundColor Red
    Write-Host "Opening the download page. Install it, restart if asked, then run this again."
    Start-Process "https://docs.docker.com/desktop/setup/install/windows-install/"
    Stop-WithError "Docker Desktop not installed."
}

# --- 2. Docker running? Start it if not -------------------------------------
docker info *> $null
if ($LASTEXITCODE -ne 0) {
    Write-Host "Starting Docker Desktop (this can take a minute)..." -ForegroundColor Yellow
    $dd = Join-Path $env:ProgramFiles "Docker\Docker\Docker Desktop.exe"
    if (Test-Path $dd) { Start-Process $dd }
    $deadline = (Get-Date).AddMinutes(3)
    do {
        Start-Sleep -Seconds 3
        docker info *> $null
    } while ($LASTEXITCODE -ne 0 -and (Get-Date) -lt $deadline)
    if ($LASTEXITCODE -ne 0) {
        Stop-WithError "Docker Desktop did not start. Open it manually, wait until it says 'running', then run this again."
    }
}
Write-Host "Docker is running." -ForegroundColor Green

# --- 3. Internal settings (.env) --------------------------------------------
# Only a random key for the internal scanner service. Everything you choose is
# entered in the browser and stored in the app's database.
$envPath = Join-Path (Get-Location) ".env"
$envText = if (Test-Path $envPath) { [IO.File]::ReadAllText($envPath) } else { "" }
if ($envText -notmatch "(?m)^ZAP_API_KEY=\S+") {
    $bytes = New-Object byte[] 24
    [Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($bytes)
    $key = -join ($bytes | ForEach-Object { $_.ToString("x2") })
    $prefix = if ($envText -and -not $envText.EndsWith("`n")) { "`n" } else { "" }
    $addition = "$prefix# Internal key for the website scanner (generated, keep private)`nZAP_API_KEY=$key`n"
    [IO.File]::WriteAllText($envPath, $envText + $addition, (New-Object Text.UTF8Encoding $false))
}

# --- 4. Build and start -----------------------------------------------------
Write-Host ""
Write-Host "Building and starting (the first time takes 5-10 minutes)..." -ForegroundColor Yellow
docker compose up --build -d
if ($LASTEXITCODE -ne 0) { Stop-WithError "Docker could not start the app. See the messages above." }

Write-Host "Waiting for the app..."
$ready = $false
$deadline = (Get-Date).AddMinutes(3)
while (-not $ready -and (Get-Date) -lt $deadline) {
    Start-Sleep -Seconds 2
    try {
        $null = Invoke-WebRequest -Uri "http://localhost:3000" -UseBasicParsing -TimeoutSec 3 -ErrorAction Stop
        $ready = $true
    } catch {}
}

Write-Host ""
if ($ready) {
    Write-Host "============================================" -ForegroundColor Green
    Write-Host "  Ready!  http://localhost:3000"              -ForegroundColor Green
    Write-Host "============================================" -ForegroundColor Green
    Start-Process "http://localhost:3000"
} else {
    Write-Host "The app is taking longer than expected. Check: docker compose logs app" -ForegroundColor Yellow
}
Write-Host ""
Write-Host "Finish setting up in the browser (your details, then Settings > Email)."
Write-Host "The app keeps running in the background and restarts with Docker."
Write-Host "To stop it: docker compose down    To start again: double-click Setup-Windows.bat"
Write-Host ""
Read-Host "Press Enter to close"
