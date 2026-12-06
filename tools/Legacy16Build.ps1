# Historical cl16 uses fixed-size command and temporary filename buffers.
function Enter-Legacy16Environment([string]$Compiler,[string]$Repository) {
    $saved=@{Path=$env:PATH;Temp=$env:TEMP;Tmp=$env:TMP}
    $toolDirectory=Split-Path -Parent $Compiler
    $shortPath=$toolDirectory+';'+(Join-Path $env:SystemRoot 'System32')
    $scratch=Join-Path $Repository 'build/tmp16'
    New-Item -ItemType Directory -Force -Path $scratch -ErrorAction Stop | Out-Null
    if(!(Test-Path -LiteralPath $scratch -PathType Container)){throw "Invalid legacy compiler scratch: $scratch"}
    try {
        $env:PATH=$shortPath
        $env:TEMP=$scratch
        $env:TMP=$scratch
    } catch {
        Exit-Legacy16Environment $saved
        throw
    }
    return $saved
}

function Exit-Legacy16Environment($Saved) {
    $env:PATH=$Saved.Path
    $env:TEMP=$Saved.Temp
    $env:TMP=$Saved.Tmp
}

function Invoke-ShortCompiler([string]$Compiler) {
    $base=[Uri]((Get-Location).Path+'\')
    $short=@($args | ForEach-Object {
        if ($_ -match '^[A-Za-z]:[\\/]') {
            [Uri]::UnescapeDataString($base.MakeRelativeUri([Uri]$_).ToString()).Replace('/','\')
        } else { $_ }
    })
    & $Compiler @short
    $script:LASTEXITCODE=$LASTEXITCODE
}
