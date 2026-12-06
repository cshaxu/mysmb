param(
    [string]$Dos16Executable,
    [string]$Win16Executable,
    [string]$Dos86Executable,
    [string]$Win86Executable,
    [string]$Dos86IsaReceipt,
    [string]$Win86IsaReceipt,
    [string]$Win32Executable,
    [string]$Win64Executable,
    [string]$Win32BuildDirectory,
    [string]$Win64BuildDirectory,
    [string]$OutputDirectory = '',
    [string]$BuildRoot = ''
)

$ErrorActionPreference = 'Stop'

$repository = Split-Path -Parent $PSScriptRoot
if ($OutputDirectory -eq '') { $OutputDirectory = Join-Path $repository 'assets/mario' }
if ($BuildRoot -eq '') { $BuildRoot = Join-Path $repository 'build' }

function Require-File([string]$Path, [string]$Label) {
    if (!(Test-Path -LiteralPath $Path -PathType Leaf)) {
        throw "$Label does not exist: $Path"
    }
}

function Read-UInt16([byte[]]$Bytes, [int]$Offset) {
    return [BitConverter]::ToUInt16($Bytes, $Offset)
}

function Read-UInt32([byte[]]$Bytes, [int]$Offset) {
    return [BitConverter]::ToUInt32($Bytes, $Offset)
}

function Assert-DosMz([string]$Path) {
    $header = [System.IO.File]::ReadAllBytes($Path)
    if ($header.Length -lt 2 -or $header[0] -ne 0x4d -or $header[1] -ne 0x5a) {
        throw "DOS executable is not an MZ image: $Path"
    }
}

function Assert-PeMachine([string]$Path, [UInt16]$ExpectedMachine, [string]$Label) {
    $header = [System.IO.File]::ReadAllBytes($Path)
    if ($header.Length -lt 64 -or $header[0] -ne 0x4d -or $header[1] -ne 0x5a) {
        throw "$Label is not an MZ/PE image: $Path"
    }
    $peOffset = Read-UInt32 $header 60
    if ($peOffset -gt $header.Length - 6 -or
        $header[$peOffset] -ne 0x50 -or $header[$peOffset + 1] -ne 0x45 -or
        $header[$peOffset + 2] -ne 0 -or $header[$peOffset + 3] -ne 0) {
        throw "$Label does not contain a PE signature: $Path"
    }
    if ((Read-UInt16 $header ($peOffset + 4)) -ne $ExpectedMachine) {
        throw "$Label has an unexpected PE machine type: $Path"
    }
}

function Assert-16BitKind([string]$Path, [bool]$Hybrid) {
    Assert-DosMz $Path
    $header = [System.IO.File]::ReadAllBytes($Path)
    if ($header.Length -lt 64) { throw 'Truncated 16-bit executable header' }
    $offset = Read-UInt32 $header 60
    $signature = ''
    if ($offset -ge 64 -and $offset -le $header.Length - 2) {
        $signature = [Text.Encoding]::ASCII.GetString($header, $offset, 2)
    }
    if ($Hybrid) {
        if ($signature -ne 'NE' -or $offset -gt $header.Length - 64) {
            throw 'Win16 executable must contain a native NE header'
        }
    } elseif ($signature -in @('NE','PE','LE','LX')) {
        throw 'DOS executable must be a pure MZ, not a native hybrid'
    }
}

function Assert-LocalResourceBuild([string]$BuildDirectory, [string]$Label) {
    $cache = Join-Path $BuildDirectory 'CMakeCache.txt'
    $ninja = Join-Path $BuildDirectory 'build.ninja'
    Require-File $cache "$Label CMake cache"
    Require-File $ninja "$Label build manifest"
    $cacheText = [System.IO.File]::ReadAllText($cache)
    $ninjaText = [System.IO.File]::ReadAllText($ninja)
    if ($cacheText -notmatch '(?m)^MYSMB_ROM_PATH:FILEPATH=.+') {
        throw "$Label was not configured with owner-local ROM resources"
    }
    if ($ninjaText -notmatch 'MYSMB_LOCAL_TITLE=1') {
        throw "$Label does not bind owner-local title resources"
    }
}

function Assert-8086Receipt([string]$Path, [string]$Receipt, [string]$Format) {
    Require-File $Path '8086 executable'
    Require-File $Receipt '8086 ISA receipt'
    $record = Get-Content -Raw -LiteralPath $Receipt | ConvertFrom-Json
    $sha = [Security.Cryptography.SHA256]::Create()
    try { $hash = [BitConverter]::ToString($sha.ComputeHash([IO.File]::ReadAllBytes($Path))).Replace('-','') }
    finally { $sha.Dispose() }
    if ($record.binarySha256 -ne $hash -or $record.format -ne $Format -or
        $record.candidateCount -ne 0 -or $record.codeSegments -lt 1 -or $record.codeBytes -lt 1) {
        throw 'Missing, mismatched or unsuccessful8086 code/CRT inventory'
    }
}


# This table owns publication order, default build inputs, and the checks
# associated with each destination. Explicit paths also support staged builds.
$products = [ordered]@{
    'mysmb16c.exe' = @{ Kind='MZ'; Source=$Dos16Executable; Tree='16c'; Artifact='mysmb-dos16.exe' }
    'mysmb16w.exe' = @{ Kind='NE'; Source=$Win16Executable; Tree='16w'; Artifact='mysmb16.exe'; Stub='mysmb16c.exe' }
    'mysmb32.exe' = @{ Kind='PE'; Source=$Win32Executable; Tree='ninja-ccache-x86-release'; Artifact='src/app-mario/mysmb-win32-x86.exe'; Machine=0x014c; ResourceBuild=$Win32BuildDirectory }
    'mysmb64.exe' = @{ Kind='PE'; Source=$Win64Executable; Tree='ninja-ccache-x64-release'; Artifact='src/app-mario/mysmb-win32-x64.exe'; Machine=0x8664; ResourceBuild=$Win64BuildDirectory }
    'mysmb86c.exe' = @{ Kind='MZ'; Source=$Dos86Executable; Tree='86c'; Artifact='mysmb-dos16.exe'; Audit8086=$true; Receipt=$Dos86IsaReceipt }
    'mysmb86w.exe' = @{ Kind='NE'; Source=$Win86Executable; Tree='86w'; Artifact='mysmb16.exe'; Stub='mysmb86c.exe'; Audit8086=$true; Receipt=$Win86IsaReceipt }
}
foreach ($profile in $products.Values) {
    $tree = Join-Path $BuildRoot $profile.Tree
    if (!$profile.Source) { $profile.Source = Join-Path $tree $profile.Artifact }
    if ($profile.Audit8086 -and !$profile.Receipt) { $profile.Receipt = Join-Path $tree 'isa.json' }
    if ($profile.Kind -eq 'PE' -and !$profile.ResourceBuild) { $profile.ResourceBuild = $tree }
}

$output = [IO.Path]::GetFullPath($OutputDirectory)
$work = Join-Path (Split-Path -Parent $PSScriptRoot) 'build/mario-publication'
if ([IO.Path]::GetPathRoot($output) -ne [IO.Path]::GetPathRoot($work)) {
    throw 'Publication requires an output directory on the build volume.'
}
[IO.Directory]::CreateDirectory($work) | Out-Null
$lock = [IO.File]::Open((Join-Path $work 'lock'), 'OpenOrCreate', 'ReadWrite', 'None')
$transaction = Join-Path $work 'pending'
$cleanup = $false
try {
    if ([IO.Directory]::Exists($transaction)) {
        throw "Prior publication requires inspection before retry: $transaction"
    }
    [IO.Directory]::CreateDirectory($transaction) | Out-Null
    $cleanup = $true
    $staged = @{}
    foreach ($name in $products.Keys) {
        $source = $products[$name].Source
        Require-File $source $name
        $staged[$name] = Join-Path $transaction $name
        [IO.File]::Copy([IO.Path]::GetFullPath($source), $staged[$name])
    }

    foreach ($name in $products.Keys) {
        $profile = $products[$name]
        $image = $staged[$name]
        if ($profile.Kind -eq 'PE') {
            Assert-PeMachine $image $profile.Machine $name
            Assert-LocalResourceBuild $profile.ResourceBuild $name
        } else {
            Assert-16BitKind $image ($profile.Kind -eq 'NE')
        }
        if ($profile.Audit8086) { Assert-8086Receipt $image $profile.Receipt $profile.Kind }
        if ($profile.Stub) {
            & python -B (Join-Path $PSScriptRoot 'bind_win16_mz.py') --stub $staged[$profile.Stub] --hybrid $image
            if ($LASTEXITCODE -ne 0) { throw "$name hybrid does not preserve its DOS program" }
        }
    }

    [IO.Directory]::CreateDirectory($output) | Out-Null
    $legacy = 'mysmb16.exe'
    $names = @($products.Keys) + @($legacy)
    $existing = @{}
    foreach ($name in $names) {
        $destination = Join-Path $output $name
        if ([IO.Directory]::Exists($destination)) { throw "Product destination is a directory: $destination" }
        $existing[$name] = [IO.File]::Exists($destination)
    }
    ConvertTo-Json -InputObject @{ output = $output; existing = $existing } |
        Set-Content -LiteralPath (Join-Path $transaction 'recovery.json')
    $attempted = [Collections.Generic.List[string]]::new()
    try {
        foreach ($name in $names) {
            $destination = Join-Path $output $name
            $backup = Join-Path $transaction "$name.old"
            if ($name -eq $legacy -and !$existing[$name]) { continue }
            $attempted.Add($name)
            if ($name -eq $legacy) {
                [IO.File]::Move($destination, $backup)
            } elseif ($existing[$name]) {
                [IO.File]::Replace($staged[$name], $destination, $backup)
            } else {
                [IO.File]::Move($staged[$name], $destination)
            }
        }
    } catch {
        $failure = $_
        $rollbackFailures = @()
        for ($i = $attempted.Count - 1; $i -ge 0; --$i) {
            $name = $attempted[$i]
            $destination = Join-Path $output $name
            $backup = Join-Path $transaction "$name.old"
            try {
                if ([IO.File]::Exists($backup)) {
                    if ([IO.File]::Exists($destination)) {
                        [IO.File]::Replace($backup, $destination, (Join-Path $transaction "$name.failed"))
                    } else {
                        [IO.File]::Move($backup, $destination)
                    }
                } elseif (!$existing[$name] -and ![IO.File]::Exists($staged[$name])) {
                    [IO.File]::Delete($destination)
                } elseif ($existing[$name] -and ![IO.File]::Exists($destination)) {
                    throw 'The previous file and its backup are both missing.'
                }
            } catch {
                $rollbackFailures += "$name ($_)"
            }
        }
        if ($rollbackFailures.Count) {
            $cleanup = $false
            throw "Publication failed ($failure). Recovery retained at $transaction. Restore failed: $rollbackFailures"
        }
        throw $failure
    }
} finally {
    try {
        if ($cleanup) {
            Get-ChildItem -LiteralPath $transaction -File | Remove-Item -Force
            [IO.Directory]::Delete($transaction)
        }
    } finally {
        $lock.Dispose()
    }
}
