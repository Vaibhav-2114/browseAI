param(
    [switch]$SkipPlaywright
)

$ErrorActionPreference = "Stop"

if (!(Test-Path ".env")) {
    Copy-Item ".env.example" ".env"
}

if (!(Test-Path ".venv")) {
    py -3.12 -m venv .venv
}

.\.venv\Scripts\python.exe -m pip install --upgrade pip
.\.venv\Scripts\python.exe -m pip install -r requirements.txt

if (!$SkipPlaywright) {
    .\.venv\Scripts\python.exe -m playwright install chromium
}

Push-Location frontend
npm install
Pop-Location

Write-Host "Setup complete. Run scripts/dev.ps1 to start backend and frontend."

