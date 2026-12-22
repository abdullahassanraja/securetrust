$ErrorActionPreference = 'Stop'
$root = $PSScriptRoot
$python = Join-Path $root '.venv/Scripts/python.exe'
if (-not (Test-Path -LiteralPath $python)) {
    python -m venv (Join-Path $root '.venv')
    & $python -m pip install -r (Join-Path $root 'backend/requirements.txt')
    if ($LASTEXITCODE -ne 0) { throw 'Python dependency installation failed.' }
}
Push-Location (Join-Path $root 'backend')
try { & $python -m flask --app app seed } finally { Pop-Location }
Push-Location (Join-Path $root 'frontend')
try {
    if (-not (Test-Path -LiteralPath 'node_modules')) { npm ci }
    if ($LASTEXITCODE -ne 0) { throw 'Frontend dependency installation failed.' }
} finally { Pop-Location }
New-Item -ItemType Directory -Force (Join-Path $root 'work') | Out-Null
Start-Process -FilePath $python -ArgumentList 'app.py' -WorkingDirectory (Join-Path $root 'backend') -WindowStyle Hidden -RedirectStandardOutput (Join-Path $root 'work/backend.log') -RedirectStandardError (Join-Path $root 'work/backend-errors.log')
Write-Host 'Backend started. Open the Vite URL printed below. Press Ctrl+C to stop the frontend.'
Set-Location (Join-Path $root 'frontend')
npm run dev
