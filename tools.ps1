# Project-local optional tools. No changes to the machine PATH.
$ErrorActionPreference='Stop'
Set-Location -LiteralPath $PSScriptRoot
$tools=Join-Path $PSScriptRoot '.tools'
New-Item -ItemType Directory -Path $tools -Force | Out-Null
function Install-CampusArchive([string]$relative,[string]$digest,[string]$exe) {
  $target=Join-Path $tools $exe
  if(Test-Path -LiteralPath $target) { Write-Host "Present: $exe";return }
  $file=Join-Path $tools ([IO.Path]::GetFileName($relative))
  if(!(Test-Path -LiteralPath $file) -or (Get-FileHash -LiteralPath $file -Algorithm SHA512).Hash -ne $digest) {
    foreach($server in @('https://downloads.apache.org/','https://archive.apache.org/dist/')) {
      try {
        Invoke-WebRequest -UseBasicParsing -Uri ($server+$relative) -OutFile $file -TimeoutSec 120 -ErrorAction Stop
        break
      } catch { Write-Warning $_.Exception.Message }
    }
  }
  if(!(Test-Path -LiteralPath $file) -or (Get-FileHash -LiteralPath $file -Algorithm SHA512).Hash -ne $digest) {throw "Download unavailable or SHA512 mismatch for $relative"}
  Expand-Archive -LiteralPath $file -DestinationPath $tools
  if(!(Test-Path -LiteralPath $target)) {throw "Missing $target"}
  Write-Host "Installed $target"
}
$failed=0
try {Install-CampusArchive 'maven/maven-3/3.9.16/binaries/apache-maven-3.9.16-bin.zip' 'ed41650d42485cfc243fad22158caf9cbb5dc408ce7a09ddb94dd42a019de929ca43065bfa450612cf12bf78b5cafa3884b96c090de326ff590448c933454af3' 'apache-maven-3.9.16\bin\mvn.cmd'} catch {$failed++;Write-Warning $_.Exception.Message}
try {Install-CampusArchive 'jmeter/binaries/apache-jmeter-5.6.3.zip' '387fadca903ee0aa30e3f2115fdfedb3898b102e6b9fe7cc3942703094bd2e65b235df2b0c6d0d3248e74c9a7950a36e42625fd74425368342c12e40b0163076' 'apache-jmeter-5.6.3\bin\jmeter.bat'} catch {$failed++;Write-Warning $_.Exception.Message}
if($failed){exit 1}

