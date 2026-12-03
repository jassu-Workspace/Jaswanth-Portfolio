#Requires -Version 5.1
<#
.SYNOPSIS
  Starts the full portfolio dev server (Next.js on port 3000) and opens the browser.

.DESCRIPTION
  - Verifies Node.js + npm are installed.
  - Runs `npm install` only if dependencies are missing.
  - Starts `npm run dev -- --port 3000` in the foreground.
  - Waits for port 3000 to respond, then opens http://localhost:3000.
  - Press Ctrl+C (or close this window) to stop the server.

.NOTES
  If PowerShell blocks this script, run once in an elevated PowerShell:
      Set-ExecutionPolicy -Scope CurrentUser RemoteSigned
  Then run: .\start.ps1
  (Use -ExecutionPolicy Bypass -File .\start.ps1 to run without changing policy.)
#>

$ErrorActionPreference = "Stop"
$Port = 3000
$Url  = "http://localhost:$Port"
$Root = $PSScriptRoot
if ([string]::IsNullOrWhiteSpace($Root)) { $Root = (Get-Location).Path }

function Write-Step($msg) { Write-Host ""; Write-Host $msg -ForegroundColor Cyan }
function Write-Ok($msg)    { Write-Host "  OK   - $msg" -ForegroundColor Green }
function Write-Warn2($msg) { Write-Host "  WARN - $msg" -ForegroundColor Yellow }

try {
    # --- 1. Check Node.js and npm ---
    Write-Step "Checking Node.js and npm..."
    $nodeCmd = Get-Command node -ErrorAction SilentlyContinue
    $npmCmd  = Get-Command npm  -ErrorAction SilentlyContinue

    if (-not $nodeCmd) {
        Write-Host "  ERROR - Node.js not found. Install it from https://nodejs.org/ (Node 20+ recommended), then re-run .\start.ps1" -ForegroundColor Red
        exit 1
    }
    if (-not $npmCmd) {
        Write-Host "  ERROR - npm not found. Reinstall Node.js from https://nodejs.org/ to restore npm, then re-run .\start.ps1" -ForegroundColor Red
        exit 1
    }
    $nodeVer = (& node --version) 2>$null
    $npmVer  = (& npm --version) 2>$null
    Write-Ok "Node $nodeVer  |  npm $npmVer"

    # --- 2. Install dependencies if missing ---
    $nextBin = Join-Path $Root "node_modules\.bin\next.cmd"
    $nmDir   = Join-Path $Root "node_modules"
    if (-not (Test-Path $nmDir) -or -not (Test-Path $nextBin)) {
        Write-Step "Dependencies not installed. Running npm install (this can take a few minutes)..."
        Push-Location $Root
        try { & npm install } finally { Pop-Location }
        Write-Ok "npm install complete."
    } else {
        Write-Ok "Dependencies already installed."
    }

    # --- 3. Detect an already-running server on port 3000 ---
    Write-Step "Checking whether port $Port is already in use..."
    $portInUse = $false
    try {
        $probe = New-Object System.Net.Sockets.TcpClient
        $probe.Connect("127.0.0.1", $Port)
        $probe.Close()
        $portInUse = $true
    } catch {
        $portInUse = $false
    }

    if ($portInUse) {
        Write-Warn2 "Port $Port is already listening - a dev server may already be running."
        Write-Host "  Opening $Url in your browser instead of starting another server."
        Start-Process $Url
        Write-Host "  If the page does not load, stop the old server (Ctrl+C in its window) and re-run .\start.ps1"
        exit 0
    }
    Write-Ok "Port $Port is free."

    # --- 4. Start the dev server in the foreground ---
    Write-Step "Starting dev server (npm run dev -- --port $Port). Press Ctrl+C to stop."
    Write-Host "  Once the server is ready your browser will open automatically."
    Write-Host "  (Do not close this window while developing - it IS the server.)"

    $proc = Start-Process -FilePath "npm" -ArgumentList "run", "dev", "--", "--port", "$Port" `
        -WorkingDirectory $Root -PassThru -NoNewWindow

    try {
        # --- 5. Wait for the server, then open the browser ---
        $waitingSecs = 0
        $maxWaitSecs  = 90
        Write-Host "  Waiting for $Url ..."
        while ($waitingSecs -lt $maxWaitSecs) {
            if ($proc.HasExited) {
                Write-Host "  ERROR - dev server exited early (code $($proc.ExitCode)). See output above." -ForegroundColor Red
                exit 1
            }
            try {
                $probe = New-Object System.Net.Sockets.TcpClient
                $probe.Connect("127.0.0.1", $Port)
                $probe.Close()
                if ($waitingSecs -ge 3) {
                    # Port accepts connections; also probe HTTP when possible.
                    try {
                        $resp = Invoke-WebRequest -Uri $Url -UseBasicParsing -TimeoutSec 5
                        Write-Ok "Server responded (HTTP $($resp.StatusCode))."
                    } catch {
                        Write-Ok "Port $Port is accepting connections - server is up."
                    }
                    break
                }
                # Got an instant connection before Next finished booting; keep waiting briefly.
            } catch {
                # Not up yet.
            }
            Start-Sleep -Seconds 2
            $waitingSecs += 2
        }

        if ($waitingSecs -ge $maxWaitSecs) {
            Write-Warn2 "No response on port $Port after ${maxWaitSecs}s. Opening the browser anyway - give it a few more seconds and refresh."
        }

        Write-Host "  Opening $Url in your default browser..."
        Start-Process $Url
        Write-Ok "Browser opened. Development is ready."

        # --- 6. Keep the server in the foreground until Ctrl+C ---
        $proc.WaitForExit()
        Write-Host "Dev server stopped (exit code $($proc.ExitCode))."
    } finally {
        # Ensure no orphaned next/npm processes survive Ctrl+C.
        if ($proc -and -not $proc.HasExited) {
            try { & taskkill /PID $proc.Id /T /F 2>$null | Out-Null } catch { }
        }
    }
} catch {
    Write-Host "  ERROR - $_" -ForegroundColor Red
    exit 1
}
