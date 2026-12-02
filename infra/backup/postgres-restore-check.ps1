[CmdletBinding()]
param(
    [Parameter(Mandatory = $true)]
    [ValidateNotNullOrEmpty()]
    [string]$ArchivePath,

    [ValidateNotNullOrEmpty()]
    [string]$RestoreImage = 'postgis/postgis:18-3.7',

    [switch]$KeepDatabase
)

Set-StrictMode -Version Latest
$ErrorActionPreference = 'Stop'

if (-not (Get-Command docker -ErrorAction SilentlyContinue)) {
    throw 'Không tìm thấy Docker CLI.'
}

$archive = Get-Item -LiteralPath ([System.IO.Path]::GetFullPath($ArchivePath)) -ErrorAction Stop
if ($archive.PSIsContainer -or $archive.Length -eq 0) {
    throw 'Archive phải là một file không rỗng.'
}

$runId = [Guid]::NewGuid().ToString('N')
$containerName = "ancu-restore-$($runId.Substring(0, 12))"
$databaseName = "ancu_restore_$runId"
$archiveInContainer = "/tmp/$($archive.Name)"
$restoreSucceeded = $false
$hadPostgresPassword = Test-Path Env:POSTGRES_PASSWORD
$previousPostgresPassword = $env:POSTGRES_PASSWORD

try {
    $env:POSTGRES_PASSWORD = [Guid]::NewGuid().ToString('N') + [Guid]::NewGuid().ToString('N')
    $runArguments = @(
        'run', '--detach', '--network', 'none', '--name', $containerName,
        '--health-cmd', 'pg_isready -U restore -d restore',
        '--health-interval', '2s', '--health-timeout', '2s', '--health-retries', '30',
        '--env', 'POSTGRES_USER=restore', '--env', 'POSTGRES_DB=restore',
        '--env', 'POSTGRES_PASSWORD', $RestoreImage
    )
    $null = docker @runArguments
    if ($LASTEXITCODE -ne 0) {
        throw "Không khởi động được PostgreSQL tạm (exit $LASTEXITCODE)."
    }

    $initializationComplete = $false
    for ($attempt = 0; $attempt -lt 40; $attempt++) {
        $initializationLog = @(& $env:ComSpec /d /c "docker logs $containerName 2>&1")
        $hasCompletionMarker = @($initializationLog | Where-Object { $_ -match 'PostgreSQL init process complete; ready for start up\.' }).Count -gt 0
        if ($LASTEXITCODE -eq 0 -and $hasCompletionMarker) {
            $initializationComplete = $true
            break
        }

        $state = docker inspect --format '{{.State.Status}}' $containerName 2>$null
        if ($LASTEXITCODE -eq 0 -and ([string]$state).Trim() -eq 'exited') {
            throw 'PostgreSQL tạm dừng khi khởi động.'
        }
        Start-Sleep -Seconds 2
    }
    if (-not $initializationComplete) {
        throw 'PostgreSQL tạm không hoàn tất khởi tạo sau 80 giây.'
    }

    $healthy = $false
    for ($attempt = 0; $attempt -lt 40; $attempt++) {
        $health = docker inspect --format '{{.State.Health.Status}}' $containerName 2>$null
        if ($LASTEXITCODE -eq 0 -and ([string]$health).Trim() -eq 'healthy') {
            $healthy = $true
            break
        }

        $state = docker inspect --format '{{.State.Status}}' $containerName 2>$null
        if ($LASTEXITCODE -eq 0 -and ([string]$state).Trim() -eq 'exited') {
            throw 'PostgreSQL tạm dừng khi khởi động.'
        }
        Start-Sleep -Seconds 2
    }
    if (-not $healthy) {
        throw 'PostgreSQL tạm không sẵn sàng sau 80 giây.'
    }

    $containerArchivePath = '{0}:{1}' -f $containerName, $archiveInContainer
    docker cp $archive.FullName $containerArchivePath
    if ($LASTEXITCODE -ne 0) {
        throw "Không sao chép được archive vào PostgreSQL tạm (exit $LASTEXITCODE)."
    }

    $null = docker exec $containerName pg_restore --list $archiveInContainer 2>$null
    if ($LASTEXITCODE -ne 0) {
        throw 'Archive không đọc được bằng pg_restore.'
    }

    $null = docker exec $containerName createdb -U restore $databaseName
    if ($LASTEXITCODE -ne 0) {
        throw 'Không tạo được database khôi phục thử nghiệm.'
    }

    $null = docker exec $containerName pg_restore --exit-on-error --no-owner --no-acl -U restore -d $databaseName $archiveInContainer
    if ($LASTEXITCODE -ne 0) {
        throw 'Khôi phục archive vào database thử nghiệm thất bại.'
    }

    $verifySql = 'SELECT (SELECT max(version)::text FROM flyway_schema_history), (SELECT count(*) FROM flood_point WHERE is_demo = FALSE AND reviewed = TRUE);'
    $verification = docker exec $containerName psql -U restore -d $databaseName -AtF '|' -c $verifySql
    if ($LASTEXITCODE -ne 0) {
        throw 'Không đọc được schema và dữ liệu sau khôi phục.'
    }

    $parts = ([string]::Join('', @($verification))).Trim() -split '\|'
    if ($parts.Count -ne 2 -or [string]::IsNullOrWhiteSpace($parts[0]) -or $parts[1] -notmatch '^\d+$') {
        throw "Kết quả kiểm tra sau khôi phục không hợp lệ: $verification"
    }

    $restoreSucceeded = $true
    Write-Output "Khôi phục thành công trong PostgreSQL cô lập: database=$databaseName; flyway_version=$($parts[0]); reviewed_flood_points=$($parts[1])."
    if ($KeepDatabase) {
        Write-Output "Đã giữ container cô lập $containerName để kiểm tra thủ công; xóa bằng docker rm -f -v $containerName sau khi hoàn tất."
    }
}
finally {
    if (-not $KeepDatabase -or -not $restoreSucceeded) {
        $null = docker rm -f -v $containerName 2>$null
        if ($LASTEXITCODE -ne 0) {
            Write-Warning "Không xóa được container thử nghiệm $containerName; hãy xóa thủ công sau khi kiểm tra."
        }
    }

    if ($hadPostgresPassword) {
        $env:POSTGRES_PASSWORD = $previousPostgresPassword
    } else {
        Remove-Item Env:POSTGRES_PASSWORD -ErrorAction SilentlyContinue
    }
}
