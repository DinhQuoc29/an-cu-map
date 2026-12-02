tr[CmdletBinding()]
param(
    [Parameter(Mandatory = $true)]
    [ValidateNotNullOrEmpty()]
    [string]$BackupDirectory,

    [ValidateNotNullOrEmpty()]
    [string]$ClientImage = 'postgis/postgis:18-3.7'
)

Set-StrictMode -Version Latest
$ErrorActionPreference = 'Stop'

if (-not (Get-Command docker -ErrorAction SilentlyContinue)) {
    throw 'Không tìm thấy Docker CLI.'
}

$configJson = docker compose --profile app config --format json
if ($LASTEXITCODE -ne 0) {
    throw 'Không đọc được cấu hình Compose đã phân giải.'
}
$composeConfig = $configJson | ConvertFrom-Json
$database = $composeConfig.services.backend.environment
foreach ($name in @('DB_HOST', 'DB_PORT', 'DB_NAME', 'DB_USER', 'DB_PASSWORD')) {
    if ([string]::IsNullOrWhiteSpace([string]$database.$name)) {
        throw "Thiếu cấu hình backend.$name trong Compose."
    }
}

$backendContainers = @(docker compose --profile app ps -q backend | Where-Object { $_ })
if ($LASTEXITCODE -ne 0 -or $backendContainers.Count -eq 0) {
    throw 'Cần có container backend đang chạy để dùng đúng mạng và database mà ứng dụng đang kết nối.'
}
$backendContainerId = ([string]$backendContainers[0]).Trim()
$backendRunning = docker inspect --format '{{.State.Running}}' $backendContainerId
if ($LASTEXITCODE -ne 0 -or $backendRunning.Trim() -ne 'true') {
    throw 'Container backend không ở trạng thái chạy.'
}

$backupRoot = [System.IO.Path]::GetFullPath($BackupDirectory)
New-Item -ItemType Directory -Path $backupRoot -Force | Out-Null
$stamp = Get-Date -Format 'yyyyMMdd-HHmmss'
$suffix = [Guid]::NewGuid().ToString('N').Substring(0, 8)
$fileName = "ancu-$stamp-$suffix.dump"
$destination = Join-Path $backupRoot $fileName
$containerPath = "/backup/$fileName"
$dumpScript = 'set -eu; umask 077; pg_dump --format=custom --no-owner --no-acl --file="{0}"; pg_restore --list "{0}" >/dev/null' -f $containerPath

$hadPgPassword = Test-Path Env:PGPASSWORD
$previousPgPassword = $env:PGPASSWORD
try {
    $env:PGPASSWORD = [string]$database.DB_PASSWORD
    $dockerArguments = @(
        'run', '--rm', '--network', "container:$backendContainerId",
        '--mount', "type=bind,source=$backupRoot,target=/backup",
        '--env', "PGHOST=$($database.DB_HOST)",
        '--env', "PGPORT=$($database.DB_PORT)",
        '--env', "PGDATABASE=$($database.DB_NAME)",
        '--env', "PGUSER=$($database.DB_USER)",
        '--env', 'PGPASSWORD',
        $ClientImage, 'sh', '-ec', $dumpScript
    )
    & docker @dockerArguments
    if ($LASTEXITCODE -ne 0) {
        throw "pg_dump hoặc kiểm tra archive thất bại (exit $LASTEXITCODE)."
    }

    $archive = Get-Item -LiteralPath $destination -ErrorAction Stop
    if ($archive.Length -eq 0) {
        throw 'Archive sao lưu rỗng.'
    }

    Write-Output "Đã sao lưu database backend: $($archive.FullName) ($($archive.Length) bytes)."
}
catch {
    if (Test-Path -LiteralPath $destination) {
        Remove-Item -LiteralPath $destination -Force
    }
    throw
}
finally {
    if ($hadPgPassword) {
        $env:PGPASSWORD = $previousPgPassword
    } else {
        Remove-Item Env:PGPASSWORD -ErrorAction SilentlyContinue
    }
}
