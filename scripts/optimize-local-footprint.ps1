param(
    [ValidateSet('Audit', 'Archive', 'Verify', 'Restore')]
    [string]$Mode = 'Audit'
)

# Default is read-only. Mutation uses a fixed, reviewed allowlist and same-volume
# backup; never delete a model, follow a reparse point, or overwrite a target.
$ErrorActionPreference = 'Stop'
$projectRoot = [IO.Path]::GetFullPath((Join-Path $PSScriptRoot '..')).TrimEnd('\')
$expectedRoot = 'C:\Users\HJK\Desktop\vibe coding作品\MUSE-LAB-local'
$backupRoot = Join-Path $projectRoot '备份\2026-10-02-精简前'
$manifestPath = Join-Path $backupRoot 'archive-manifest.json'
$cleanupRecordPath = Join-Path $backupRoot 'cleanup-record.json'
$cleanupReportPath = Join-Path $projectRoot 'assets\footprint-cleanup-2026-10-09\README.md'
$restoreGuidePath = Join-Path $projectRoot 'docs\完整版本下载与恢复.md'
$legacyNames = @('.venv-ai', 'local-ai-models', 'local_ai', 'requirements-ai.txt', '安装本地AI模型.bat')
if ($projectRoot -cne $expectedRoot) { throw 'This reviewed maintenance script only operates on the original MUSE LAB checkout.' }
if (-not $backupRoot.StartsWith($projectRoot + '\备份\', [StringComparison]::OrdinalIgnoreCase)) { throw 'The backup must stay inside the reviewed inactive archive directory.' }
if ([IO.Path]::GetPathRoot($projectRoot) -ne [IO.Path]::GetPathRoot($backupRoot)) { throw 'The backup must be on the same volume.' }

function Assert-SafePath([string]$Path, [string]$Parent) {
    $absolute = [IO.Path]::GetFullPath($Path)
    if (-not $absolute.StartsWith($Parent.TrimEnd('\') + '\', [StringComparison]::OrdinalIgnoreCase)) { throw "Outside reviewed directory: $absolute" }
    $current = $absolute
    while ($current -and $current -ne [IO.Path]::GetPathRoot($current)) {
        if (Test-Path -LiteralPath $current) {
            if ((Get-Item -LiteralPath $current -Force).Attributes -band [IO.FileAttributes]::ReparsePoint) { throw "Reparse point is not allowed: $current" }
        }
        $current = Split-Path -Path $current -Parent
    }
    return $absolute
}

function Measure-Target([string]$Path) {
    $item = Get-Item -LiteralPath $Path -Force
    $files = if ($item.PSIsContainer) { @(Get-ChildItem -LiteralPath $Path -Recurse -File -Force) } else { @($item) }
    $sum = ($files | Measure-Object -Property Length -Sum).Sum
    return [pscustomobject]@{ Files = $files.Count; Bytes = [long]$sum }
}

function Measure-Project {
    $items = @(Get-ChildItem -LiteralPath $projectRoot -Force | ForEach-Object {
        $size = Measure-Target $_.FullName
        [pscustomobject]@{ Name = $_.Name; Files = $size.Files; Bytes = $size.Bytes }
    } | Sort-Object Bytes -Descending)
    return [pscustomobject]@{ At = [DateTime]::UtcNow.ToString('o'); Root = $projectRoot; Bytes = [long](($items | Measure-Object Bytes -Sum).Sum); Items = $items }
}

function Save-Json([string]$Path, $Value) {
    [IO.File]::WriteAllText($Path, ($Value | ConvertTo-Json -Depth 12), [Text.UTF8Encoding]::new($false))
}

function Assert-LegacyInactive {
    $pathExpressions = @($legacyNames | ForEach-Object { [regex]::Escape((Join-Path $projectRoot $_)) })
    $pathExpressions += 'local_ai[\\/.](?:service|download_model)'
    $running = @(Get-CimInstance Win32_Process | Where-Object {
        $_.ProcessId -ne $PID -and $_.Name -match '^(python|pythonw|uv|uvicorn|node)\.exe$' -and $_.CommandLine -match ($pathExpressions -join '|')
    })
    if ($running.Count) { throw "An archived component is still running: $($running.ProcessId -join ', ')" }
    foreach ($listener in @(Get-NetTCPConnection -State Listen -LocalPort 8765 -ErrorAction SilentlyContinue)) {
        $owner = Get-CimInstance Win32_Process -Filter "ProcessId = $($listener.OwningProcess)"
        if (-not $owner.CommandLine -or $owner.CommandLine -match ($pathExpressions -join '|')) { throw 'The owner of port 8765 may be the legacy AI; inspect it before moving anything.' }
        # An unrelated application can legitimately use 8765. Never stop it or
        # claim that the MUSE service is running from a port number alone.
    }
}

if ($Mode -eq 'Audit') {
    Measure-Project | ConvertTo-Json -Depth 5
    exit 0
}

if ($Mode -in @('Verify', 'Restore') -and (Test-Path -LiteralPath $cleanupRecordPath)) {
    [void](Assert-SafePath $cleanupRecordPath $backupRoot)
    $cleanupRecord = Get-Content -LiteralPath $cleanupRecordPath -Raw | ConvertFrom-Json
    if ($cleanupRecord.State -ne 'legacy-binaries-removed') { throw 'Unrecognized cleanup record; inspect it before verifying or restoring the legacy archive.' }
    if ($Mode -eq 'Restore') {
        throw "旧备份的 Python 环境与模型权重已清理，无法在本地还原；未移动任何旧组件。如需历史完整快照，请按历史 Release 恢复指南下载并校验分片，恢复到新的空目录：$restoreGuidePath。清理记录：$cleanupReportPath"
    }
    [pscustomobject]@{
        Pass = $false
        State = $cleanupRecord.State
        LocalRestoreAvailable = $false
        Message = '旧备份的大型运行环境与模型权重已清理，原完整性校验不再适用；本次没有验证当前网页素材，也不能从本地旧备份还原。'
        CleanupRecord = $cleanupRecordPath
        CleanupReport = $cleanupReportPath
        RecoveryGuide = $restoreGuidePath
    } | ConvertTo-Json -Depth 3
    exit 1
}

if ($Mode -eq 'Archive') {
    Assert-LegacyInactive
    $targets = @($legacyNames | ForEach-Object {
        $source = Assert-SafePath (Join-Path $projectRoot $_) $projectRoot
        $destination = Assert-SafePath (Join-Path $backupRoot $_) $backupRoot
        if (-not (Test-Path -LiteralPath $source)) { throw "Missing source: $source" }
        if (Test-Path -LiteralPath $destination) { throw "Refusing to overwrite backup: $destination" }
        if ((Get-Item -LiteralPath $source).PSIsContainer -and @(Get-ChildItem -LiteralPath $source -Recurse -Force -Attributes ReparsePoint).Count) { throw "Archive contains a reparse point: $source" }
        $size = Measure-Target $source
        [pscustomobject]@{ Name = $_; Source = $source; Destination = $destination; Files = $size.Files; Bytes = $size.Bytes; Moved = $false }
    })
    if (Test-Path -LiteralPath $manifestPath) { throw 'This archive already has a manifest. Use Verify, not Archive again.' }
    # Record protected originals, public references, and local browser models.
    $protected = @(Get-ChildItem -LiteralPath (Join-Path $projectRoot 'public') -File -Recurse -Force)
    $protected += @(Get-ChildItem -LiteralPath (Join-Path $projectRoot 'assets') -File -Recurse -Force | Where-Object {
        $_.FullName -notmatch '\\qa\\' -and $_.FullName -notmatch '\\project-footprint-optimization\\' -and $_.Extension -match '^\.(png|jpe?g|webp|json)$'
    })
    $protectedHashes = @($protected | ForEach-Object {
        [pscustomobject]@{ Relative = $_.FullName.Substring($projectRoot.Length + 1); Bytes = $_.Length; Sha256 = (Get-FileHash -LiteralPath $_.FullName -Algorithm SHA256).Hash }
    })
    $modelHashes = @(Get-ChildItem -LiteralPath (Join-Path $projectRoot 'local-ai-models') -File -Recurse -Filter '*.safetensors' | ForEach-Object {
        [pscustomobject]@{ Relative = $_.FullName.Substring($projectRoot.Length + 1); Bytes = $_.Length; Sha256 = (Get-FileHash -LiteralPath $_.FullName -Algorithm SHA256).Hash }
    })
    $manifest = [pscustomobject]@{
        Version = 1; CreatedAt = [DateTime]::UtcNow.ToString('o'); Root = $projectRoot; Backup = $backupRoot
        Before = Measure-Project; Targets = $targets; Protected = $protectedHashes; ArchivedModelHashes = $modelHashes; State = 'prepared'
    }
    [void](New-Item -Path $backupRoot -ItemType Directory -Force)
    Save-Json $manifestPath $manifest
    foreach ($target in $targets) {
        # Validate the resolved endpoints again immediately before each move.
        [void](Assert-SafePath $target.Source $projectRoot)
        [void](Assert-SafePath $target.Destination $backupRoot)
        Move-Item -LiteralPath $target.Source -Destination $target.Destination
        $target.Moved = $true
        Save-Json $manifestPath $manifest
    }
    $manifest.State = 'archived'
    Save-Json $manifestPath $manifest
    [pscustomobject]@{ State = $manifest.State; Backup = $backupRoot; ArchivedBytes = [long](($targets | Measure-Object Bytes -Sum).Sum); Targets = $targets } | ConvertTo-Json -Depth 5
    exit 0
}

$manifest = Get-Content -LiteralPath $manifestPath -Raw | ConvertFrom-Json
if ($manifest.Root -cne $projectRoot -or $manifest.Backup -cne $backupRoot -or $manifest.State -ne 'archived') { throw 'Archive manifest is not a completed archive of this project.' }
if (($manifest.Targets.Name -join '|') -cne ($legacyNames -join '|')) { throw 'Archive allowlist does not match the reviewed manifest.' }
foreach ($target in $manifest.Targets) {
    $archived = Assert-SafePath (Join-Path $backupRoot $target.Name) $backupRoot
    $original = Assert-SafePath (Join-Path $projectRoot $target.Name) $projectRoot
    if (Test-Path -LiteralPath $original) { throw "Legacy component has reappeared; refusing to overwrite: $original" }
    $size = Measure-Target $archived
    if ($size.Files -ne $target.Files -or $size.Bytes -ne $target.Bytes) { throw "Backup inventory mismatch: $($target.Name)" }
}
foreach ($sample in $manifest.ArchivedModelHashes) {
    $path = Assert-SafePath (Join-Path $backupRoot $sample.Relative) $backupRoot
    if ((Get-FileHash -LiteralPath $path -Algorithm SHA256).Hash -ne $sample.Sha256) { throw "Archived model hash mismatch: $($sample.Relative)" }
}
if ($Mode -eq 'Verify') {
    foreach ($file in $manifest.Protected) {
        $path = Assert-SafePath (Join-Path $projectRoot $file.Relative) $projectRoot
        if ((Get-Item -LiteralPath $path).Length -ne $file.Bytes -or (Get-FileHash -LiteralPath $path -Algorithm SHA256).Hash -ne $file.Sha256) { throw "Protected asset changed: $($file.Relative)" }
    }
    [pscustomobject]@{ Pass = $true; ProtectedFiles = $manifest.Protected.Count; ArchivedModelHashes = $manifest.ArchivedModelHashes.Count; ArchivedBytes = [long](($manifest.Targets | Measure-Object Bytes -Sum).Sum); Current = Measure-Project } | ConvertTo-Json -Depth 5
    exit 0
}

# Restore is explicit; still refuses every collision. It does not install,
# execute, or enable the legacy AI. The original absolute location is required
# because Windows venv entrypoints are not relocatable.
Assert-LegacyInactive
foreach ($target in $manifest.Targets) {
    $from = Assert-SafePath (Join-Path $backupRoot $target.Name) $backupRoot
    $to = Assert-SafePath (Join-Path $projectRoot $target.Name) $projectRoot
    Move-Item -LiteralPath $from -Destination $to
}
$manifest.State = 'restored'
$manifest | Add-Member -NotePropertyName RestoredAt -NotePropertyValue ([DateTime]::UtcNow.ToString('o'))
Save-Json $manifestPath $manifest
[pscustomobject]@{ State = 'restored'; GenerationEnabled = $false; Root = $projectRoot } | ConvertTo-Json
