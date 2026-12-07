param(
    [Parameter(Mandatory = $true)][string]$Compiler,
    [Parameter(Mandatory = $true)][string]$Librarian,
    [Parameter(Mandatory = $true)][string]$DosLinker,
    [Parameter(Mandatory = $true)][string]$DosBoxDirectory,
    [Parameter(Mandatory = $true)][string]$IncludeDirectory,
    [Parameter(Mandatory = $true)][string]$SourceRoot,
    [Parameter(Mandatory = $true)][string]$RuntimeDirectory,
    [Parameter(Mandatory = $true)][string]$OutputDirectory,
    [Parameter(Mandatory = $true)][string]$RomPath,
    [string]$Python = 'python'
)
$ErrorActionPreference = 'Stop'
$output = [IO.Path]::GetFullPath($OutputDirectory)
$stage = Join-Path $output 'link365'
$runtime = Join-Path $RuntimeDirectory 'LLIBCE.LIB'
$stack = Join-Path $RuntimeDirectory 'LVARSTCK.OBJ'
if (!(Test-Path -LiteralPath $runtime) -or !(Test-Path -LiteralPath $stack)) {
    throw 'The DOS runtime is missing LLIBCE.LIB or LVARSTCK.OBJ.'
}
if (!(Test-Path -LiteralPath $DosLinker) -or !(Test-Path -LiteralPath (Join-Path $DosBoxDirectory 'DOSBox.exe'))) {
    throw 'The supplied DOS linker or DOSBox directory is unavailable.'
}
$primaryLinker = Join-Path (Split-Path -Parent $Compiler) 'link16.exe'
$cmake = (Get-Command cmake -ErrorAction Stop).Source
& $cmake "-DCompiler=$Compiler" "-DLinker=$primaryLinker" "-DIncludeDirectory=$IncludeDirectory" `
    "-DSourceRoot=$SourceRoot" "-DOutputDirectory=$output" "-DRuntimeDirectory=$RuntimeDirectory" `
    "-DRomPath=$RomPath" -DCompileOnly=ON -P (Join-Path $PSScriptRoot 'Build-OpenNt16Dos.cmake')
if ($LASTEXITCODE -ne 0) { throw 'OpenNT object compilation failed.' }
& $Python (Join-Path $PSScriptRoot 'PrepareDosLink365Omf.py') `
    --input $output --output $stage --stack 'mysmb-stack.obj' `
    --direct 'mysmb-startup.obj' --direct 'kvm_platform_dos16_main_dos16.c'
if ($LASTEXITCODE -ne 0) { throw 'OMF preparation failed.' }
$manifest = Get-Content -Raw (Join-Path $stage 'manifest.json') | ConvertFrom-Json
Push-Location $stage
try {
    foreach ($group in $manifest.groups) {
        $arguments = @('/NOLOGO', $group.library)
        $arguments += @($group.members | ForEach-Object { '+' + (Join-Path 'obj' $_) })
        $arguments += ';'
        & $Librarian @arguments
        if ($LASTEXITCODE -ne 0) { throw ('Library creation failed: ' + $group.library) }
    }
    Copy-Item -LiteralPath $DosLinker -Destination 'LINK.EXE' -Force
    Copy-Item -LiteralPath $runtime -Destination 'RT.LIB' -Force
    $response = @($manifest.direct | ForEach-Object { Join-Path 'obj' $_ })
    $response += @($manifest.stack)
    $response += @($manifest.groups | ForEach-Object { $_.library })
    (($response -join "+`r`n") + ",`r`nMYSMB.EXE,`r`nMYSMB.MAP,`r`nRT.LIB;") |
        Set-Content -Encoding Ascii 'LINK.RSP'
    @'
@echo off
LINK /NOE @LINK.RSP > LINK.LOG
if errorlevel 1 echo 1 > LINK.DON
if not errorlevel 1 echo 0 > LINK.DON
exit
'@ | Set-Content -Encoding Ascii 'LINK.BAT'
    @"
[sdl]
fullscreen=false
output=surface
waitonerror=false
mapperfile=mapper-link365.map
usescancodes=false
[dosbox]
machine=vgaonly
captures=.
memsize=16
[cpu]
core=auto
cycles=auto
[mixer]
nosound=true
[midi]
mpu401=none
mididevice=none
[autoexec]
mount c "$stage"
c:
LINK.BAT
exit
"@ | Set-Content -Encoding Ascii 'link365.conf'
    $savedVideo = $env:SDL_VIDEODRIVER
    $savedAudio = $env:SDL_AUDIODRIVER
    try {
        $env:SDL_VIDEODRIVER = 'dummy'
        $env:SDL_AUDIODRIVER = 'dummy'
        $process = Start-Process -FilePath (Join-Path $DosBoxDirectory 'DOSBox.exe') `
            -WorkingDirectory $stage -ArgumentList '-noconsole -conf link365.conf' `
            -WindowStyle Hidden -PassThru
        if (!$process.WaitForExit(60000)) {
            Stop-Process -Id $process.Id -Force
            throw 'DOS LINK route exceeded 60 seconds.'
        }
    }
    finally {
        $env:SDL_VIDEODRIVER = $savedVideo
        $env:SDL_AUDIODRIVER = $savedAudio
    }
    # DOSBox may restore the caller's working directory while the host waits.
    # Validate the staged artifacts by absolute path rather than relying on
    # the transient Push-Location above.
    $linkDone = Join-Path $stage 'LINK.DON'
    $linkedExe = Join-Path $stage 'MYSMB.EXE'
    $linkedMap = Join-Path $stage 'MYSMB.MAP'
    if (!(Test-Path -LiteralPath $linkDone) -or
        [IO.File]::ReadAllText($linkDone).Trim() -ne '0' -or
        !(Test-Path -LiteralPath $linkedExe)) {
        throw 'DOS LINK did not produce a successful executable.'
    }
    $header = [IO.File]::ReadAllBytes($linkedExe)[0..1]
    if ($header[0] -ne 0x4d -or $header[1] -ne 0x5a) { throw 'DOS LINK output is not MZ.' }
    Copy-Item -LiteralPath $linkedExe -Destination (Join-Path $output 'mysmb-dos16.exe') -Force
    Copy-Item -LiteralPath $linkedMap -Destination (Join-Path $output 'mysmb-dos16.map') -Force
}
finally {
    Pop-Location
}
