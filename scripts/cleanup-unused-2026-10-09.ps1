param([ValidateSet('Audit', 'Clean', 'Verify', 'Report')][string]$Mode = 'Audit')

# Task-specific, fixed allowlist. No dependency/source cleanup and no broad globs.
$ErrorActionPreference = 'Stop'
$cleanupRoot = [IO.Path]::GetFullPath((Join-Path $PSScriptRoot '..')).TrimEnd('\')
if ($cleanupRoot -cne 'C:\Users\HJK\Desktop\vibe coding作品\MUSE-LAB-local') { throw 'Wrong checkout.' }
$recordRoot = Join-Path $cleanupRoot 'assets\footprint-cleanup-2026-10-09\qa'
$recordPath = Join-Path $recordRoot 'cleanup.json'
$markerPath = Join-Path $cleanupRoot '备份\2026-10-02-精简前\cleanup-record.json'
$relativeTargets = @(
    '备份\2026-10-02-精简前\.venv-ai',
    '备份\2026-10-02-精简前\local-ai-models',
    'work\github-complete-2026-10-03\MUSE-LAB-complete.tar.gz.part001',
    'work\github-complete-2026-10-03\MUSE-LAB-complete.tar.gz.part002',
    'work\github-complete-2026-10-03\MUSE-LAB-complete.tar.gz.part003',
    'work\github-complete-2026-10-03\MUSE-LAB-complete.tar.gz.part004',
    'work\github-complete-2026-10-03\MUSE-LAB-complete.tar.gz.part005',
    'work\github-complete-2026-10-03\MUSE-LAB-complete.tar.gz.part006',
    'work\github-complete-2026-10-03\MUSE-LAB-complete.tar.gz.part007',
    'work\full-package-smoke',
    'work\github-full-verification-20261003'
)
function Safe-Target([string]$Relative) {
    if ($Relative -cnotin $relativeTargets) { throw 'Not on deletion allowlist.' }
    $absolute = [IO.Path]::GetFullPath((Join-Path $cleanupRoot $Relative))
    if (-not $absolute.StartsWith($cleanupRoot + '\', [StringComparison]::OrdinalIgnoreCase)) { throw 'Outside checkout.' }
    $cursor = $absolute
    while ($cursor -and $cursor -ne [IO.Path]::GetPathRoot($cursor)) {
        if ((Test-Path -LiteralPath $cursor) -and ((Get-Item -LiteralPath $cursor -Force).Attributes -band [IO.FileAttributes]::ReparsePoint)) { throw "Reparse point: $cursor" }
        $cursor = Split-Path -Path $cursor -Parent
    }
    if ((Test-Path -LiteralPath $absolute -PathType Container) -and @(Get-ChildItem -LiteralPath $absolute -Recurse -Force -Attributes ReparsePoint).Count) { throw 'Reparse point inside target.' }
    return $absolute
}
function Size-Of([string]$Path) {
    $item = Get-Item -LiteralPath $Path -Force
    $files = if ($item.PSIsContainer) { @(Get-ChildItem -LiteralPath $Path -Recurse -Force -File) } else { @($item) }
    return [pscustomobject]@{ Files = $files.Count; Bytes = [long](($files | Measure-Object Length -Sum).Sum) }
}
function Inventory {
    $items = @(Get-ChildItem -LiteralPath $cleanupRoot -Force | ForEach-Object {
        $size = Size-Of $_.FullName
        [pscustomobject]@{ Name = $_.Name; Files = $size.Files; Bytes = $size.Bytes }
    } | Sort-Object Bytes -Descending)
    return [pscustomobject]@{ At = [DateTime]::UtcNow.ToString('o'); Bytes = [long](($items | Measure-Object Bytes -Sum).Sum); Items = $items }
}
function Save-Record([string]$Path, $Value) {
    [IO.File]::WriteAllText($Path, ($Value | ConvertTo-Json -Depth 12), [Text.UTF8Encoding]::new($false))
}
if ($Mode -eq 'Audit') {
    [pscustomobject]@{ Current = Inventory; Targets = @($relativeTargets | ForEach-Object { $path = Safe-Target $_; [pscustomobject]@{ Relative = $_; Exists = (Test-Path -LiteralPath $path) } }) } | ConvertTo-Json -Depth 5
    exit 0
}
if ($Mode -in @('Verify', 'Report')) {
    $record = Get-Content -LiteralPath $recordPath -Raw | ConvertFrom-Json
    if ($record.Root -cne $cleanupRoot -or $record.State -ne 'removed') { throw 'No completed cleanup record.' }
    foreach ($target in $relativeTargets) { if (Test-Path -LiteralPath (Safe-Target $target)) { throw "Deleted target reappeared: $target" } }
    foreach ($file in $record.Protected) {
        $path = [IO.Path]::GetFullPath((Join-Path $cleanupRoot $file.Relative))
        if (-not $path.StartsWith($cleanupRoot + '\', [StringComparison]::OrdinalIgnoreCase)) { throw 'Invalid protected path.' }
        if ((Get-Item -LiteralPath $path).Length -ne $file.Bytes -or (Get-FileHash -LiteralPath $path -Algorithm SHA256).Hash -ne $file.Sha256) { throw "Protected file changed: $($file.Relative)" }
    }
    $current = Inventory
    Save-Record (Join-Path $recordRoot 'final-inventory.json') $current
    [pscustomobject]@{ Pass = $true; BeforeBytes = $record.Before.Bytes; CurrentBytes = $current.Bytes; RemovedBytes = $record.RemovedBytes; ProtectedFilesVerified = $record.Protected.Count; Current = $current } | ConvertTo-Json -Depth 5
    exit 0
}
if (Test-Path -LiteralPath $recordPath) { throw 'One-shot cleanup already recorded. Use Verify or inspect the prior record.' }
$targets = @($relativeTargets | ForEach-Object {
    $path = Safe-Target $_
    $size = Size-Of $path
    [pscustomobject]@{ Relative = $_; Absolute = $path; Files = $size.Files; Bytes = $size.Bytes; Removed = $false }
})
$active = @(Get-CimInstance Win32_Process | Where-Object {
    $_.ProcessId -ne $PID -and $_.Name -match '^(python|pythonw|node|uv|uvicorn)\.exe$' -and
    $_.CommandLine -match '(\.venv-ai|local-ai-models|local_ai[\\/.](service|download_model)|package-complete-snapshot|upload-complete-release)'
})
if ($active.Count) { throw "Legacy model or packaging process active: $($active.ProcessId -join ', ')" }
[void](New-Item -ItemType Directory -Path $recordRoot -Force)
# Existing helper's verify mode only performs authenticated GET requests; no login or writes.
$remoteLines = & node (Join-Path $cleanupRoot 'work\upload-complete-release.mjs') (Join-Path $cleanupRoot 'work\github-complete-2026-10-03') verify
if ($LASTEXITCODE -ne 0) { throw 'Remote recovery snapshot could not be verified. Nothing deleted.' }
$remote = @($remoteLines | ForEach-Object { $_ | ConvertFrom-Json }) | Where-Object phase -eq 'release-verified'
if (-not $remote.allAssetSha256Verified -or $remote.draft) { throw 'Recovery release incomplete.' }
$snapshot = Get-Content -LiteralPath (Join-Path $cleanupRoot 'work\github-complete-2026-10-03\manifest.json') -Raw | ConvertFrom-Json
$snapshotFiles = @{}
foreach ($file in $snapshot.files) { $snapshotFiles[$file.path] = $file }
$archivedFilesVerified = 0
foreach ($target in $targets | Select-Object -First 2) {
    foreach ($file in Get-ChildItem -LiteralPath $target.Absolute -Recurse -File -Force) {
        $relative = $file.FullName.Substring($cleanupRoot.Length + 1).Replace('\', '/')
        $expected = $snapshotFiles[$relative]
        if (-not $expected -or $expected.bytes -ne $file.Length -or $expected.sha256 -ne (Get-FileHash -LiteralPath $file.FullName -Algorithm SHA256).Hash) { throw "Historical snapshot mismatch: $relative. Nothing deleted." }
        $archivedFilesVerified++
    }
}
foreach ($part in $snapshot.parts) {
    $relative = 'work\github-complete-2026-10-03\' + $part.name
    $path = Safe-Target $relative
    if ((Get-Item -LiteralPath $path).Length -ne $part.bytes -or (Get-FileHash -LiteralPath $path -Algorithm SHA256).Hash -ne $part.sha256) { throw 'Local archive part differs from the verified remote snapshot.' }
}
Write-Output "Recovery verified: $archivedFilesVerified archived files and 7 local/remote archive-part digests."
$protected = @()
foreach ($dir in @('public', 'assets', 'app', 'components', 'hooks', 'lib', 'tests', 'build', 'vendor')) {
    $protected += @(Get-ChildItem -LiteralPath (Join-Path $cleanupRoot $dir) -File -Recurse -Force | Where-Object { -not $_.FullName.StartsWith((Join-Path $cleanupRoot 'assets\footprint-cleanup-2026-10-09') + '\', [StringComparison]::OrdinalIgnoreCase) })
}
$protected += @(Get-Item -LiteralPath (Join-Path $cleanupRoot 'package.json'), (Join-Path $cleanupRoot 'package-lock.json'))
$hashes = @($protected | ForEach-Object { [pscustomobject]@{ Relative = $_.FullName.Substring($cleanupRoot.Length + 1); Bytes = $_.Length; Sha256 = (Get-FileHash -LiteralPath $_.FullName -Algorithm SHA256).Hash } })
$record = [pscustomobject]@{ Root = $cleanupRoot; At = [DateTime]::UtcNow.ToString('o'); State = 'prepared'; Before = Inventory; Targets = $targets; Protected = $hashes; Recovery = $remote; ArchivedFilesVerified = $archivedFilesVerified; RemovedBytes = 0 }
Save-Record $recordPath $record
foreach ($target in $targets) {
    $absolute = Safe-Target $target.Relative
    $size = Size-Of $absolute
    if ($size.Bytes -ne $target.Bytes -or $size.Files -ne $target.Files) { throw 'Target changed since validation.' }
    Remove-Item -LiteralPath $absolute -Recurse -Force
    if (Test-Path -LiteralPath $absolute) { throw "Removal incomplete: $absolute" }
    $target.Removed = $true
    $record.RemovedBytes += $target.Bytes
    Save-Record $recordPath $record
    Write-Output "Removed $($target.Relative): $($target.Bytes) bytes"
}
$record.State = 'removed'
Save-Record $recordPath $record
Save-Record $markerPath ([pscustomobject]@{ State = 'legacy-binaries-removed'; At = [DateTime]::UtcNow.ToString('o'); Report = 'assets/footprint-cleanup-2026-10-09/README.md'; Recovery = $remote.url; LocalRestoreAvailable = $false })
Write-Output "Cleanup complete: $($record.RemovedBytes) bytes removed. Run -Mode Verify after acceptance checks."
