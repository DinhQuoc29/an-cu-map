[CmdletBinding(SupportsShouldProcess = $true, ConfirmImpact = 'Medium', DefaultParameterSetName = 'Register')]
param(
    [Parameter(Mandatory = $true, ParameterSetName = 'Register')]
    [ValidateNotNullOrEmpty()]
    [string]$BackupDirectory,

    [Parameter(ParameterSetName = 'Register')]
    [ValidatePattern('^(?:[01]\d|2[0-3]):[0-5]\d$')]
    [string]$StartTime = '02:00',

    [Parameter(ParameterSetName = 'Register')]
    [ValidateRange(1, 10)]
    [int]$RetryCount = 3,

    [Parameter(ParameterSetName = 'Register')]
    [ValidateRange(1, 60)]
    [int]$RetryIntervalMinutes = 10,

    [Parameter(ParameterSetName = 'Register')]
    [switch]$ReplaceExisting,

    [Parameter(Mandatory = $true, ParameterSetName = 'Remove')]
    [switch]$Remove,

    [Parameter(ParameterSetName = 'Register')]
    [Parameter(ParameterSetName = 'Remove')]
    [ValidateNotNullOrEmpty()]
    [string]$TaskName = 'AnCuMap PostgreSQL daily backup'
)

Set-StrictMode -Version Latest
$ErrorActionPreference = 'Stop'

$existingTask = Get-ScheduledTask -TaskName $TaskName -ErrorAction SilentlyContinue
if ($Remove) {
    if (-not $existingTask) {
        Write-Output "Không tìm thấy task '$TaskName'; không có thay đổi."
        return
    }

    if ($PSCmdlet.ShouldProcess($TaskName, 'Gỡ lịch backup PostgreSQL')) {
        Unregister-ScheduledTask -TaskName $TaskName -Confirm:$false
        Write-Output "Đã gỡ task '$TaskName'. Archive backup hiện có được giữ nguyên."
    }
    return
}

if ($existingTask -and -not $ReplaceExisting) {
    throw "Task '$TaskName' đã tồn tại. Dùng -ReplaceExisting để cập nhật task đó."
}

$backupRoot = [System.IO.Path]::GetFullPath($BackupDirectory)
$repositoryRoot = [System.IO.Path]::GetFullPath((Join-Path $PSScriptRoot '..\..'))
$backupScript = Join-Path $PSScriptRoot 'postgres-backup.ps1'
$powershellExe = Join-Path $env:SystemRoot 'System32\WindowsPowerShell\v1.0\powershell.exe'

if (-not (Test-Path -LiteralPath (Join-Path $repositoryRoot 'docker-compose.yml') -PathType Leaf)) {
    throw "Không tìm thấy docker-compose.yml tại '$repositoryRoot'."
}
if (-not (Test-Path -LiteralPath $backupScript -PathType Leaf)) {
    throw "Không tìm thấy script backup '$backupScript'."
}
if (-not (Test-Path -LiteralPath $powershellExe -PathType Leaf)) {
    throw "Không tìm thấy Windows PowerShell tại '$powershellExe'."
}

$parsedStartTime = [System.TimeSpan]::ParseExact(
    $StartTime,
    'hh\:mm',
    [System.Globalization.CultureInfo]::InvariantCulture
)
$triggerTime = [DateTime]::Today.Add($parsedStartTime)
if ($triggerTime -le [DateTime]::Now) {
    $triggerTime = $triggerTime.AddDays(1)
}
$argumentString = '-NonInteractive -ExecutionPolicy Bypass -File "{0}" -BackupDirectory "{1}"' -f $backupScript, $backupRoot
$action = New-ScheduledTaskAction -Execute $powershellExe -Argument $argumentString -WorkingDirectory $repositoryRoot
$trigger = New-ScheduledTaskTrigger -Daily -At $triggerTime
$principal = New-ScheduledTaskPrincipal `
    -UserId ([System.Security.Principal.WindowsIdentity]::GetCurrent().Name) `
    -LogonType Interactive `
    -RunLevel Limited
$settings = New-ScheduledTaskSettingsSet `
    -StartWhenAvailable `
    -RestartCount $RetryCount `
    -RestartInterval (New-TimeSpan -Minutes $RetryIntervalMinutes) `
    -AllowStartIfOnBatteries `
    -DontStopIfGoingOnBatteries `
    -MultipleInstances IgnoreNew `
    -ExecutionTimeLimit (New-TimeSpan -Hours 2)

$operation = if ($existingTask) { 'Cập nhật lịch backup PostgreSQL' } else { 'Tạo lịch backup PostgreSQL' }
$description = 'Daily PostgreSQL custom archive for An Cu Map. Requires Docker Desktop and the Compose backend to be running.'
if ($PSCmdlet.ShouldProcess($TaskName, "$operation lúc $StartTime")) {
    Register-ScheduledTask `
        -TaskName $TaskName `
        -Action $action `
        -Trigger $trigger `
        -Principal $principal `
        -Settings $settings `
        -Description $description `
        -Force | Out-Null
    Write-Output "Đã đăng ký task '$TaskName' chạy hằng ngày lúc $StartTime; thư mục archive: $backupRoot."
}
