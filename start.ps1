# Campus Marketplace - Developer Launcher & Orchestrator
[CmdletBinding()]
param(
    [ValidateSet('interactive', 'dev', 'web', 'android', 'ios', 'test', 'typecheck', 'lint', 'doctor')]
    [string]$Mode = 'interactive',

    [switch]$SkipCheck,
    [switch]$ClearCache
)

$ErrorActionPreference = 'Stop'
$ScriptDir = Split-Path -Parent $MyInvocation.MyCommand.Definition
Set-Location $ScriptDir

function Show-Header {
    Clear-Host
    Write-Host "==========================================================================" -ForegroundColor Cyan
    Write-Host "         * CAMPUS MARKETPLACE (UNITRADE MOBILE APPLICATION) *            " -ForegroundColor Yellow
    Write-Host "   College-Verified Peer-to-Peer Marketplace | Expo SDK 58 | React Native " -ForegroundColor White
    Write-Host "==========================================================================" -ForegroundColor Cyan
    Write-Host ""
}

function Test-Prerequisites {
    Write-Host "[1/3] Checking Developer Environment..." -ForegroundColor White
    
    # 1. Node.js Check
    try {
        $nodeVer = (node -v).Trim()
        Write-Host "  [OK] Node.js: $nodeVer" -ForegroundColor Green
    } catch {
        Write-Host "  [ERROR] Node.js is not installed or not in PATH!" -ForegroundColor Red
        exit 1
    }

    # 2. npm Check
    try {
        $npmVer = (npm -v).Trim()
        Write-Host "  [OK] npm: v$npmVer" -ForegroundColor Green
    } catch {
        Write-Host "  [ERROR] npm is not installed or not in PATH!" -ForegroundColor Red
        exit 1
    }

    # 3. Dependencies Check
    if (-not (Test-Path "$ScriptDir\node_modules")) {
        Write-Host "  [WARN] node_modules not found. Installing dependencies..." -ForegroundColor Yellow
        npm install --legacy-peer-deps
    } else {
        Write-Host "  [OK] Dependencies: node_modules present" -ForegroundColor Green
    }

    # 4. Supabase Backend Config
    Write-Host ""
    Write-Host "[2/3] Checking Backend Configuration..." -ForegroundColor White
    if (Test-Path "$ScriptDir\.env") {
        $envContent = Get-Content "$ScriptDir\.env" -Raw
        if ($envContent -match 'placeholder') {
            Write-Host "  [INFO] Supabase .env currently uses local placeholder credentials." -ForegroundColor Cyan
            Write-Host "         Operating in Clean Local Storage mode (zero demo data)." -ForegroundColor Gray
            Write-Host "         To connect live cloud DB, update EXPO_PUBLIC_SUPABASE_URL in .env." -ForegroundColor Gray
        } else {
            Write-Host "  [OK] Supabase: Live cloud backend configured" -ForegroundColor Green
        }
    } else {
        Write-Host "  [WARN] .env file not found. Copying .env.example..." -ForegroundColor Yellow
        Copy-Item "$ScriptDir\.env.example" "$ScriptDir\.env"
    }

    # 5. Pre-flight Health Validation
    if (-not $SkipCheck) {
        Write-Host ""
        Write-Host "[3/3] Running Quick Pre-flight Health Check..." -ForegroundColor White
        Write-Host "  -> Verifying TypeScript types..." -ForegroundColor Gray -NoNewline
        $null = & npm run typecheck 2>&1
        if ($LASTEXITCODE -eq 0) {
            Write-Host " [PASSED]" -ForegroundColor Green
        } else {
            Write-Host " [FAILED]" -ForegroundColor Red
            Write-Host "  Run 'npm run typecheck' to inspect errors." -ForegroundColor Yellow
        }
    }

    Write-Host ""
}

function Start-ExpoDev {
    param([string]$target)
    
    $cacheFlag = if ($ClearCache) { "-c" } else { "" }

    if ($target -eq "web") {
        Write-Host "Launching Campus Marketplace in Web Browser..." -ForegroundColor Cyan
        npx expo start --web $cacheFlag
    } elseif ($target -eq "android") {
        Write-Host "Launching Campus Marketplace on Android..." -ForegroundColor Cyan
        npx expo start --android $cacheFlag
    } elseif ($target -eq "ios") {
        Write-Host "Launching Campus Marketplace on iOS..." -ForegroundColor Cyan
        npx expo start --ios $cacheFlag
    } else {
        Write-Host "Launching Expo Interactive Dev Server..." -ForegroundColor Cyan
        Write-Host "Scan the QR code below using Expo Go on your phone!" -ForegroundColor Yellow
        npx expo start $cacheFlag
    }
}

function Run-Tests {
    Write-Host "Running Automated Integration Test Suite..." -ForegroundColor Cyan
    npm test
}

function Run-Typecheck {
    Write-Host "Running TypeScript Compilation Typecheck..." -ForegroundColor Cyan
    npm run typecheck
    if ($LASTEXITCODE -eq 0) {
        Write-Host "TypeScript check passed with 0 errors!" -ForegroundColor Green
    }
}

function Run-Linter {
    Write-Host "Running ESLint Quality Validation..." -ForegroundColor Cyan
    npm run lint
    if ($LASTEXITCODE -eq 0) {
        Write-Host "ESLint passed with 0 errors and warnings!" -ForegroundColor Green
    }
}

function Run-Doctor {
    Write-Host "Running Expo Doctor Dependency Diagnostics..." -ForegroundColor Cyan
    npx expo-doctor
}

# ----------------- MAIN EXECUTION -----------------

Show-Header
Test-Prerequisites

if ($Mode -ne 'interactive') {
    switch ($Mode) {
        'dev'       { Start-ExpoDev }
        'web'       { Start-ExpoDev "web" }
        'android'   { Start-ExpoDev "android" }
        'ios'       { Start-ExpoDev "ios" }
        'test'      { Run-Tests }
        'typecheck' { Run-Typecheck }
        'lint'      { Run-Linter }
        'doctor'    { Run-Doctor }
    }
    exit 0
}

# Interactive Menu Loop
while ($true) {
    Write-Host "Select an action to proceed:" -ForegroundColor White
    Write-Host "  [1] Start Expo Dev Server (Scan QR code with Expo Go)" -ForegroundColor Green
    Write-Host "  [2] Start in Web Browser (Instant Testing on Desktop)" -ForegroundColor Cyan
    Write-Host "  [3] Start on Android Emulator / Physical Device" -ForegroundColor White
    Write-Host "  [4] Start on iOS Simulator (macOS only)" -ForegroundColor White
    Write-Host "  [5] Run Full Automated Test Suite (32 Verification Tests)" -ForegroundColor Yellow
    Write-Host "  [6] Run TypeScript Typecheck (tsc --noEmit)" -ForegroundColor White
    Write-Host "  [7] Run ESLint (eslint src/**/*.{ts,tsx})" -ForegroundColor White
    Write-Host "  [8] Run Expo Doctor Health Check" -ForegroundColor White
    Write-Host "  [9] Clear Metro Cache & Start Dev Server" -ForegroundColor Magenta
    Write-Host "  [Q] Exit" -ForegroundColor Red
    Write-Host ""

    $choice = Read-Host "Enter option [1-9 or Q]"

    switch ($choice.ToUpper().Trim()) {
        "1" { Start-ExpoDev; exit 0 }
        "2" { Start-ExpoDev "web"; exit 0 }
        "3" { Start-ExpoDev "android"; exit 0 }
        "4" { Start-ExpoDev "ios"; exit 0 }
        "5" { Run-Tests; Write-Host ""; Read-Host "Press Enter to return to menu..."; Show-Header }
        "6" { Run-Typecheck; Write-Host ""; Read-Host "Press Enter to return to menu..."; Show-Header }
        "7" { Run-Linter; Write-Host ""; Read-Host "Press Enter to return to menu..."; Show-Header }
        "8" { Run-Doctor; Write-Host ""; Read-Host "Press Enter to return to menu..."; Show-Header }
        "9" { $ClearCache = $true; Start-ExpoDev; exit 0 }
        "Q" { Write-Host "Goodbye!" -ForegroundColor Gray; exit 0 }
        default { Write-Host "Invalid selection. Please choose a valid option." -ForegroundColor Red; Write-Host "" }
    }
}
