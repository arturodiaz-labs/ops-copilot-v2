& {
  $ErrorActionPreference = 'Stop'
  $ref = if ($env:OPS_COPILOT_REF) { $env:OPS_COPILOT_REF } else { 'main' }

  function Test-Node {
    if (-not (Get-Command node -ErrorAction SilentlyContinue)) { return $false }
    return [version]((node --version).TrimStart('v')) -ge [version]'22.18.0'
  }

  if (-not (Test-Node)) {
    if (-not (Get-Command winget -ErrorAction SilentlyContinue)) { throw 'Falta Node 22.18 o superior. Descarga: https://nodejs.org' }
    if ((Read-Host 'Falta Node 22.18 o superior. Instalar con winget? [s/N]') -notmatch '^s') { return }
    winget install --exact --id OpenJS.NodeJS.LTS
    $env:Path = [Environment]::GetEnvironmentVariable('Path', 'Machine') + ';' + [Environment]::GetEnvironmentVariable('Path', 'User')
    if (-not (Test-Node)) { throw 'Esta terminal no ve Node. Abre otra y repite.' }
  }

  $folder = Join-Path ([IO.Path]::GetTempPath()) ([Guid]::NewGuid())
  New-Item -ItemType Directory -Path $folder | Out-Null
  $cli = Join-Path $folder 'cli.mjs'
  Invoke-WebRequest -UseBasicParsing -Uri "https://raw.githubusercontent.com/arturodiaz-labs/ops-copilot-v2/$ref/plugins/ops/bin/cli.mjs" -OutFile $cli
  node $cli install --ref $ref
}
