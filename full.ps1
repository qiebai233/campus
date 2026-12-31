$ErrorActionPreference='Stop'
Set-Location -LiteralPath $PSScriptRoot
if(!(Get-Command docker -ErrorAction SilentlyContinue)){
 Write-Host 'Docker Desktop with Linux containers and Compose v2 is required. See https://docs.docker.com/desktop/setup/install/windows-install/'
 exit 1
}
$engine=docker info --format '{{.OSType}}'
if($LASTEXITCODE -ne 0 -or $engine -ne 'linux'){throw 'Please start Docker Desktop in Linux container mode.'}
docker compose version
if($LASTEXITCODE -ne 0){throw 'Docker Compose v2 is missing.'}
if(!(Test-Path -LiteralPath .env)){
 $values=foreach($name in @('DB_PASS','ROOT_PASS','MQ_PASS','DEMO_KEY','ADMIN_KEY')){ $name+'='+[guid]::NewGuid().ToString('N') }
 New-Item -ItemType File -Path .env -Value ($values -join [Environment]::NewLine) | Out-Null
}
docker compose config --quiet
if($LASTEXITCODE){throw 'Compose configuration failed'}
docker compose up -d mysql redis mq nacos es
if($LASTEXITCODE){throw 'Infrastructure startup failed'}
docker compose up -d --build
if($LASTEXITCODE){throw 'Application build or startup failed'}
for($i=0;$i -lt 60;$i++){
 try {
   $null=Invoke-RestMethod -Uri 'http://127.0.0.1:5174/api/goods/list' -TimeoutSec 3
   $null=Invoke-RestMethod -Uri 'http://127.0.0.1:5174/api/recommend/feed' -TimeoutSec 3
   node .\web-ready.cjs
   if($LASTEXITCODE){throw 'Login endpoint not ready'}
   Write-Host 'Web ready on 5174 and 5173. See START-HERE.txt for demo accounts.'
   Start-Process 'http://127.0.0.1:5174'
   exit 0
 } catch { Start-Sleep -Seconds 3 }
}
docker compose ps
throw 'Readiness check timed out. Inspect docker compose logs.'

