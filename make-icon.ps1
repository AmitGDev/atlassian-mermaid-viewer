$ErrorActionPreference = "Stop"

$asset    = "assets/icon.svg"
$outDir   = "icons"
# inkscape.com, unlike inkscape.exe, is the console build, so PowerShell
# waits for it and shows its errors.
$inkscape = "$env:ProgramFiles\Inkscape\bin\inkscape.com"

New-Item -ItemType Directory -Force -Path $outDir | Out-Null

function Export-Png([int]$Size, [string]$Dest) {
    # A leftover PNG from an earlier run must not pass for a fresh export.
    if (Test-Path $Dest) { Remove-Item $Dest }

    & $inkscape $asset --export-type=png --export-width=$Size `
        --export-height=$Size --export-background-opacity=0 `
        --export-filename=$Dest

    # The file check covers failures that still return exit code 0.
    if ($LASTEXITCODE -ne 0 -or -not (Test-Path $Dest)) {
        throw "Inkscape failed to export $Dest"
    }
}

foreach ($s in 16, 32, 48, 128) {
    Export-Png $s "$outDir/icon${s}.png"
}

# Chrome Web Store expects 96x96 artwork inside a 128x128 transparent canvas.
$padded = "$outDir/icon128-padded.png"
Export-Png 96 $padded
# Timestamps in the PNG would make git see a change on every run.
magick $padded -background none -gravity center -extent 128x128 `
    -strip -define png:exclude-chunks=date,time $padded
if ($LASTEXITCODE -ne 0) { throw "ImageMagick failed to pad $padded" }
