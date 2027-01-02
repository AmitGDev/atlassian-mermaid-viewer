# Fetches the chunked Mermaid Max ESM build from npm into vendors/.
# vendors/ must hold only unmodified third-party files.

$ver = "13.0.0"
$tmp = Join-Path $env:TEMP "mermaid-max-pkg"
$out = Join-Path $PSScriptRoot "vendors"

Remove-Item $tmp -Recurse -Force -ErrorAction SilentlyContinue
New-Item -ItemType Directory $tmp | Out-Null

# --ignore-scripts: only the files are wanted, not install hooks.
npm install "@mermaid-js/mermaid-max@$ver" --prefix $tmp --ignore-scripts --no-audit --no-fund
if ($LASTEXITCODE -ne 0) { throw "npm install failed" }

$dist = Join-Path $tmp "node_modules\@mermaid-js\mermaid-max\dist"
$chunks = Join-Path $dist "chunks"
if (-not (Test-Path $chunks)) { throw "Chunk folder not found at $chunks" }

New-Item -ItemType Directory $out -Force | Out-Null
Remove-Item "$out\mermaid.min.js" -Force -ErrorAction SilentlyContinue
Remove-Item "$out\mermaid-loader.js" -Force -ErrorAction SilentlyContinue
Remove-Item "$out\mermaid.esm.min.mjs" -Force -ErrorAction SilentlyContinue
Remove-Item "$out\mermaid-max.esm.min.mjs" -Force -ErrorAction SilentlyContinue
Remove-Item "$out\chunks" -Recurse -Force -ErrorAction SilentlyContinue
New-Item -ItemType Directory "$out\chunks" -Force | Out-Null

Copy-Item (Join-Path $dist "mermaid-max.esm.min.mjs") $out

# Mermaid 13 imports chunks from ./chunks/<file>.mjs, so copy the contents
# directly into vendors\chunks. esm\ is skipped: it is the unminified build for
# an entry file that is not vendored, so shipping it only adds size and AMO findings.
Get-ChildItem -LiteralPath $chunks | Where-Object Name -ne 'esm' | Copy-Item -Destination "$out\chunks" -Recurse

Get-ChildItem $out -Recurse -Filter *.map | Remove-Item -Force

$files = Get-ChildItem $out -Recurse -File
"{0} files, total {1:N0} bytes, largest {2:N0} bytes" -f `
    $files.Count, `
    ($files | Measure-Object Length -Sum).Sum, `
    ($files | Measure-Object Length -Maximum).Maximum