$ErrorActionPreference = 'Stop'
$root = Split-Path $PSScriptRoot -Parent
$mutex = New-Object System.Threading.Mutex($false, 'Local\SecureTrustLocalRunner')
if (-not $mutex.WaitOne(0)) { exit }
try {
    Set-Location $root
    $python = Join-Path $root '.venv/Scripts/python.exe'
    if (-not (Test-Path -LiteralPath $python)) { $python = (Get-Command python -ErrorAction Stop).Source }
    $node = (Get-Command node -ErrorAction Stop).Source
    # Use the existing local database and keys, independent of cloud configuration.
    foreach ($name in @('VERCEL','DATABASE_URL','REDIS_URL','SESSION_SECRET','MASTER_KEY','AUDIT_SIGNING_KEY','AUDIT_CHECKPOINT_REDIS_URL','HTTPS','PUBLIC_ORIGIN','AUDIT_NAMESPACE')) {
        [Environment]::SetEnvironmentVariable($name, $null, 'Process')
    }
    $localDependencies = Join-Path $root 'backend/.deps'
    if (Test-Path -LiteralPath $localDependencies) { $env:PYTHONPATH = $localDependencies }
    $env:SECURETRUST_INSTANCE_PATH = Join-Path $root 'backend/instance'
    $env:PORT = '5001'
    $env:FLASK_SKIP_DOTENV = '1'
    New-Item -ItemType Directory -Force (Join-Path $root 'work') | Out-Null
    $api = $null
    $web = $null
    while ($true) {
        if (-not $api -or $api.HasExited) {
            $api = Start-Process $python -ArgumentList 'app.py' -WorkingDirectory (Join-Path $root 'backend') -WindowStyle Hidden -PassThru -RedirectStandardOutput (Join-Path $root 'work/local-api.log') -RedirectStandardError (Join-Path $root 'work/local-api-errors.log')
        }
        if (-not $web -or $web.HasExited) {
            $web = Start-Process $node -ArgumentList 'node_modules/vite/bin/vite.js','--host','127.0.0.1','--port','5175','--strictPort' -WorkingDirectory (Join-Path $root 'frontend') -WindowStyle Hidden -PassThru -RedirectStandardOutput (Join-Path $root 'work/local-web.log') -RedirectStandardError (Join-Path $root 'work/local-web-errors.log')
        }
        Start-Sleep -Seconds 5
    }
} finally {
    foreach ($child in @($api,$web)) { if ($child -and -not $child.HasExited) { Stop-Process -Id $child.Id -ErrorAction SilentlyContinue } }
    $mutex.ReleaseMutex()
    $mutex.Dispose()
}
