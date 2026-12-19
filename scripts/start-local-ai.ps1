# Portable local-only Ollama. Downloads stay on the same drive as this repository.
param([ValidateSet('qwen3:1.7b')][string]$Model = 'qwen3:1.7b')
$ErrorActionPreference = 'Stop'
$workspace = Split-Path -Parent $PSScriptRoot
$runtime = Join-Path $workspace '.local\ollama'
$binary = Join-Path $runtime 'bin\ollama.exe'
$env:OLLAMA_MODELS = Join-Path $runtime 'models'
$env:OLLAMA_TMPDIR = Join-Path $runtime 'tmp'
$env:OLLAMA_HOST = '127.0.0.1:11434'
$env:OLLAMA_NO_CLOUD = '1'
$env:OLLAMA_NUM_PARALLEL = '1'
$env:OLLAMA_MAX_LOADED_MODELS = '1'
$env:OLLAMA_CONTEXT_LENGTH = '4096'
$env:OLLAMA_KEEP_ALIVE = '5m'
New-Item -ItemType Directory -Force -Path $runtime,$env:OLLAMA_MODELS,$env:OLLAMA_TMPDIR | Out-Null

if (!(Test-Path -LiteralPath $binary)) {
    $version = 'v0.40.23'
    $archive = Join-Path $runtime 'ollama-windows-amd64.zip'
    $expectedHash = 'c43626a8ce01eb4c7b87cc2feca472871ce4acf040c8a3ddccde176e02af8358'
    if (!(Test-Path -LiteralPath $archive) -or (Get-FileHash -Algorithm SHA256 -LiteralPath $archive).Hash.ToLowerInvariant() -ne $expectedHash) {
        Write-Output 'Downloading portable Ollama to .local/ollama (about 1.7 GB)...'
        & curl.exe --fail --location --continue-at - --retry 5 --retry-all-errors --output $archive "https://github.com/ollama/ollama/releases/download/$version/ollama-windows-amd64.zip"
        if ($LASTEXITCODE -ne 0) { throw 'Ollama download failed. Re-run after checking the connection.' }
    }
    if ((Get-FileHash -Algorithm SHA256 -LiteralPath $archive).Hash.ToLowerInvariant() -ne $expectedHash) {
        throw "Checksum mismatch. Remove only $archive and retry."
    }
    Write-Output 'Extracting portable Ollama...'
    Add-Type -AssemblyName System.IO.Compression.FileSystem
    [System.IO.Compression.ZipFile]::ExtractToDirectory($archive,(Join-Path $runtime 'bin'))
}

try {
    $null = Invoke-RestMethod -Uri 'http://127.0.0.1:11434/api/version' -TimeoutSec 2
} catch {
    $startOptions = @{
        FilePath = $binary
        ArgumentList = 'serve'
        WindowStyle = 'Hidden'
        RedirectStandardOutput = (Join-Path $runtime 'server.log')
        RedirectStandardError = (Join-Path $runtime 'server-error.log')
    }
    Start-Process @startOptions | Out-Null
    $ready = $false
    for ($attempt=0; $attempt -lt 30; $attempt++) {
        try {
            $null = Invoke-RestMethod -Uri 'http://127.0.0.1:11434/api/version' -TimeoutSec 1
            $ready = $true
            break
        } catch { Start-Sleep -Seconds 1 }
    }
    if (!$ready) { throw "Ollama failed to start. See $runtime/server-error.log" }
}
Write-Output "Preparing local model $Model..."
$pull = Invoke-RestMethod -Uri 'http://127.0.0.1:11434/api/pull' -Method Post -ContentType 'application/json' -Body (@{model=$Model;stream=$false} | ConvertTo-Json) -TimeoutSec 1800
if ($pull.status -ne 'success') { throw 'Model download failed.' }
Write-Output "Ollama ready at http://127.0.0.1:11434 with $Model. No API key is needed."
