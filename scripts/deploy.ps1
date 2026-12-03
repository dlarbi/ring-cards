<#
.SYNOPSIS
  Builds origin/main and puts it live on the Lightsail instance, in one command.

.DESCRIPTION
  Follows .cursor/rules/deploy-from-main.mdc, preserve-stripe-ga-live.mdc and
  smoke-request-limit.mdc:

    1. Resets the kept build checkout (a git worktree beside this repo) to origin/main.
       Packages are reinstalled only when package-lock.json has changed.
    2. Builds with the NEXT_PUBLIC_ values read from the server .env, held in memory and
       in the build's process environment only. Meanwhile the pre-smoke runs on production.
    3. Checks the bake, packages the build, then uploads it while the Stripe/GA and full
       SEO smokes run against the same build served locally.
    4. Swaps the build in: the server .env is carried over (mode 600) and the build that
       was live becomes the rollback copy.
    5. Post pass on production: Stripe/GA smoke, then the sampled SEO smoke, at most 75
       requests in all. If the Stripe/GA smoke fails, the rollback copy is put back at once.

  Nothing on the server changes unless steps 1 to 3 all pass. No key value is printed or
  written to disk; only pass or fail and counts.

  Exit codes: 0 live and checked; 1 stopped before the swap, production untouched;
  2 rolled back; 3 live, but the SEO smoke failed or was stopped.

.PARAMETER DryRun
  Runs steps 1 to 3 without the pre-smoke and the upload: no request to production and no
  change on the server. The server .env is still read over ssh, because the build needs it.

.EXAMPLE
  powershell -NoProfile -ExecutionPolicy Bypass -File scripts\deploy.ps1

.EXAMPLE
  powershell -NoProfile -ExecutionPolicy Bypass -File scripts\deploy.ps1 -DryRun
#>
[CmdletBinding()]
param(
  [switch]$DryRun,
  [string]$SiteUrl = 'https://muaythairingcards.com',
  [string]$SshTarget = $(if ($env:RING_CARDS_SSH_TARGET) { $env:RING_CARDS_SSH_TARGET } else { 'admin@54.204.231.135' }),
  [string]$SshKey = $(if ($env:RING_CARDS_SSH_KEY) { $env:RING_CARDS_SSH_KEY } else { Join-Path $env:USERPROFILE '.ssh\lightsail-default.pem' }),
  [string]$BuildDir = '',
  [string]$GaId = 'G-5VST6E1HEK'
)

Set-StrictMode -Version 2
$ErrorActionPreference = 'Stop'
$ProgressPreference = 'SilentlyContinue'

$PassRequestLimit = 75
$StripeGaRequestLimit = 35
$SeoRequestLimit = 40
$RemoteEnvFile = '/home/admin/ring-cards/.env'

# ---------------------------------------------------------------- helpers

function Format-Arg([string]$Value) {
  if ($Value -eq '') { return '""' }
  if ($Value -notmatch '[\s"]') { return $Value }
  $escaped = $Value -replace '(\\*)"', '$1$1\"'
  $escaped = $escaped -replace '(\\+)$', '$1$1'
  return '"' + $escaped + '"'
}

function Join-Args([string[]]$Arguments) {
  return (($Arguments | ForEach-Object { Format-Arg $_ }) -join ' ')
}

# Runs a tool to the end and returns its exit code and output, held in memory only.
function Invoke-Tool {
  param([string]$File, [string[]]$Arguments, [string]$WorkDir = '', [string]$StdinFile = '')
  $info = New-Object System.Diagnostics.ProcessStartInfo
  $info.FileName = $File
  $info.Arguments = Join-Args $Arguments
  $info.UseShellExecute = $false
  $info.CreateNoWindow = $true
  $info.RedirectStandardOutput = $true
  $info.RedirectStandardError = $true
  $info.StandardOutputEncoding = [System.Text.Encoding]::UTF8
  $info.StandardErrorEncoding = [System.Text.Encoding]::UTF8
  if ($WorkDir) { $info.WorkingDirectory = $WorkDir }
  if ($StdinFile) { $info.RedirectStandardInput = $true }
  $process = [System.Diagnostics.Process]::Start($info)
  $errorText = $process.StandardError.ReadToEndAsync()
  if ($StdinFile) {
    $bytes = [System.IO.File]::ReadAllBytes($StdinFile)
    $process.StandardInput.BaseStream.Write($bytes, 0, $bytes.Length)
    $process.StandardInput.Close()
  }
  $output = $process.StandardOutput.ReadToEnd()
  $process.WaitForExit()
  return New-Object psobject -Property @{ ExitCode = $process.ExitCode; Out = $output; Err = $errorText.Result }
}

# Starts a tool and returns at once; its output goes to a log file. Only for tools that print no key.
function Start-Background {
  param([string]$File, [string[]]$Arguments, [string]$Log, [string]$WorkDir = '')
  $options = @{
    FilePath = $File
    ArgumentList = (Join-Args $Arguments)
    NoNewWindow = $true
    PassThru = $true
    RedirectStandardOutput = $Log
    RedirectStandardError = "$Log.err"
  }
  if ($WorkDir) { $options.WorkingDirectory = $WorkDir }
  $process = Start-Process @options
  $null = $process.Handle
  return $process
}

function Read-Log([string]$Path) {
  if (-not (Test-Path -LiteralPath $Path)) { return '' }
  return [System.IO.File]::ReadAllText($Path, [System.Text.Encoding]::UTF8)
}

function Get-Tail([string]$Text, [int]$Lines) {
  return ((($Text -split "`r?`n") | Where-Object { $_ -ne '' } | Select-Object -Last $Lines) -join "`n")
}

function Stop-Deploy([string]$Message) {
  throw "DEPLOY-STOP: $Message"
}

function Get-Field([string]$Text, [string]$Name) {
  $match = [regex]::Match($Text, '(?m)^' + [regex]::Escape($Name) + ': (.*?)\r?$')
  if ($match.Success) { return $match.Groups[1].Value.Trim() }
  return ''
}

function Get-RequestCount([string]$Text) {
  $match = [regex]::Match($Text, 'Requests sent: (\d+)')
  if ($match.Success) { return [int]$match.Groups[1].Value }
  return 0
}

function Get-CheckCounts([string]$Text) {
  $passed = ([regex]::Matches($Text, '(?m)^PASS ')).Count
  $failed = ([regex]::Matches($Text, '(?m)^FAIL ')).Count
  return "$passed passed, $failed failed"
}

function Write-Problems([string]$Text) {
  foreach ($line in ($Text -split "`r?`n")) {
    if ($line -match '^(FAIL|STOPPED)') { Write-Host "    $line" }
  }
}

function Add-Timing([string]$Step, [double]$Seconds, [string]$Note = '') {
  $suffix = ''
  if ($Note) { $suffix = "  $Note" }
  Write-Host ("  {0,-34} {1,6:N1} s{2}" -f $Step, $Seconds, $suffix)
}

function Invoke-Ssh {
  param([string]$Command, [string]$StdinFile = '')
  return Invoke-Tool -File $script:Ssh -Arguments ($script:SshOptions + @($SshTarget, $Command)) -StdinFile $StdinFile
}

function Invoke-StripeGaSmoke {
  param([string]$Url, [string[]]$Options = @())
  return Invoke-Tool -File $script:Node -Arguments (@((Join-Path $PSScriptRoot 'stripe-ga-smoke.mjs'), $Url) + $Options)
}

# ---------------------------------------------------------------- run

$script:ExitCode = 1

function Invoke-Deploy {
  $total = [System.Diagnostics.Stopwatch]::StartNew()
  $step = [System.Diagnostics.Stopwatch]::StartNew()
  $commit = ''
  $preSmoke = $null
  $upload = $null
  $pack = $null
  $localServer = $null
  $uploadedTo = ''
  $swapped = $false
  $liveAfterSeconds = 0
  $stashedEnv = @{}
  $preCount = 0
  $postCount = 0
  $temp = Join-Path $env:TEMP ("ring-cards-deploy-" + [System.Guid]::NewGuid().ToString('N').Substring(0, 8))

  try {
    $modeNote = ''
    if ($DryRun) { $modeNote = '  (dry run: no production requests, no server changes)' }
    Write-Host "Ring Cards deploy$modeNote"
    Write-Host ''
    New-Item -ItemType Directory -Path $temp | Out-Null

    # --- tools and main
    foreach ($tool in 'git.exe', 'node.exe', 'ssh.exe', 'scp.exe', 'tar.exe') {
      if (-not (Get-Command $tool -ErrorAction SilentlyContinue)) { Stop-Deploy "$tool is not on PATH." }
    }
    $script:Git = (Get-Command git.exe).Source
    $script:Node = (Get-Command node.exe).Source
    $script:Ssh = (Get-Command ssh.exe).Source
    $script:Scp = (Get-Command scp.exe).Source
    $script:Tar = (Get-Command tar.exe).Source
    if (-not (Test-Path -LiteralPath $SshKey)) { Stop-Deploy "SSH key not found at $SshKey." }
    $script:SshOptions = @('-i', $SshKey, '-o', 'BatchMode=yes', '-o', 'ConnectTimeout=20', '-o', 'ServerAliveInterval=10', '-o', 'ServerAliveCountMax=6')

    $repoRoot = (Invoke-Tool $script:Git @('-C', $PSScriptRoot, 'rev-parse', '--show-toplevel')).Out.Trim() -replace '/', '\'
    if (-not $repoRoot) { Stop-Deploy 'This script must run from inside the ring-cards repository.' }
    $buildRoot = $BuildDir
    if (-not $buildRoot) { $buildRoot = Join-Path (Split-Path $repoRoot -Parent) 'ring-cards-deploy' }
    $buildRoot = [System.IO.Path]::GetFullPath($buildRoot).TrimEnd('\')
    if ($buildRoot -ieq $repoRoot.TrimEnd('\')) {
      Stop-Deploy 'The build checkout must not be the everyday checkout, which may hold .env.local test keys.'
    }

    $fetch = Invoke-Tool $script:Git @('-C', $repoRoot, 'fetch', 'origin', 'main')
    if ($fetch.ExitCode -ne 0) { Stop-Deploy "git fetch origin main failed.`n$(Get-Tail $fetch.Err 5)" }
    $commit = (Invoke-Tool $script:Git @('-C', $repoRoot, 'rev-parse', 'origin/main')).Out.Trim()
    if ($commit -notmatch '^[0-9a-f]{40}$') { Stop-Deploy 'Could not read origin/main.' }
    $short = $commit.Substring(0, 7)

    $scriptsDiff = Invoke-Tool $script:Git @('-C', $repoRoot, 'diff', '--quiet', 'origin/main', '--', 'scripts')
    if ($scriptsDiff.ExitCode -ne 0) {
      if ($DryRun) { Write-Host '  Note: scripts/ here differs from origin/main (allowed in a dry run).' }
      else { Stop-Deploy 'scripts/ in this checkout differs from origin/main. Check out main and pull, then run again.' }
    }
    Add-Timing 'Check tools and main' $step.Elapsed.TotalSeconds "origin/main is $short"

    # --- pre-smoke on production, alongside the build
    $preLog = Join-Path $temp 'pre-smoke.log'
    if (-not $DryRun) {
      $preSmoke = Start-Background $script:Node @((Join-Path $PSScriptRoot 'stripe-ga-smoke.mjs'), $SiteUrl) $preLog
    }

    # --- kept build checkout
    $step.Restart()
    if (-not (Test-Path -LiteralPath $buildRoot)) {
      $add = Invoke-Tool $script:Git @('-C', $repoRoot, 'worktree', 'add', '--detach', $buildRoot, 'origin/main')
      if ($add.ExitCode -ne 0) { Stop-Deploy "Could not create the build checkout at $buildRoot.`n$(Get-Tail $add.Err 5)" }
    }
    $top = (Invoke-Tool $script:Git @('-C', $buildRoot, 'rev-parse', '--show-toplevel')).Out.Trim() -replace '/', '\'
    if ($top.TrimEnd('\') -ine $buildRoot) { Stop-Deploy "$buildRoot exists but is not a git checkout of this repository." }
    $checkout = Invoke-Tool $script:Git @('-C', $buildRoot, 'checkout', '--detach', '--force', 'origin/main')
    if ($checkout.ExitCode -ne 0) { Stop-Deploy "Could not check out origin/main in $buildRoot.`n$(Get-Tail $checkout.Err 5)" }
    # The local smoke server leaves route-cache paths longer than 260 characters behind.
    $clean = Invoke-Tool $script:Git @('-C', $buildRoot, '-c', 'core.longPaths=true', 'clean', '-fdx', '-e', 'node_modules')
    if ($clean.ExitCode -ne 0) { Stop-Deploy "git clean failed in $buildRoot.`n$(Get-Tail $clean.Err 5)" }
    $head = (Invoke-Tool $script:Git @('-C', $buildRoot, 'rev-parse', 'HEAD')).Out.Trim()
    $dirty = (Invoke-Tool $script:Git @('-C', $buildRoot, 'status', '--porcelain')).Out.Trim()
    if ($head -ne $commit) { Stop-Deploy "The build checkout is at $head, not origin/main $commit." }
    if ($dirty) { Stop-Deploy "The build checkout is not clean:`n$dirty" }
    $envFiles = @(Get-ChildItem -LiteralPath $buildRoot -Force -Filter '.env*' | Where-Object { $_.Name -ne '.env.local.example' })
    if ($envFiles.Count -gt 0) { Stop-Deploy "The build checkout holds an env file ($($envFiles[0].Name)); it must have none." }
    Add-Timing 'Update build checkout' $step.Elapsed.TotalSeconds $buildRoot

    # --- packages, only when the lockfile changed
    $step.Restart()
    $lockHash = (Get-FileHash -LiteralPath (Join-Path $buildRoot 'package-lock.json') -Algorithm SHA256).Hash
    $lockMarker = Join-Path $buildRoot 'node_modules\.package-lock.sha256'
    $installedHash = ''
    if (Test-Path -LiteralPath $lockMarker) { $installedHash = (Get-Content -LiteralPath $lockMarker -Raw).Trim() }
    if ($installedHash -eq $lockHash) {
      Add-Timing 'Install packages' $step.Elapsed.TotalSeconds 'skipped, lockfile unchanged'
    } else {
      $install = Invoke-Tool $env:ComSpec @('/d', '/c', 'npm', 'ci', '--no-audit', '--no-fund') -WorkDir $buildRoot
      if ($install.ExitCode -ne 0) { Stop-Deploy "npm ci failed.`n$(Get-Tail ($install.Out + $install.Err) 20)" }
      [System.IO.File]::WriteAllText($lockMarker, $lockHash)
      Add-Timing 'Install packages' $step.Elapsed.TotalSeconds 'npm ci'
    }

    # --- public values from the server .env, in memory only
    $step.Restart()
    $remoteEnv = Invoke-Ssh "grep -E '^NEXT_PUBLIC_[A-Z0-9_]+=' $RemoteEnvFile"
    if ($remoteEnv.ExitCode -ne 0) { Stop-Deploy "Could not read the NEXT_PUBLIC_ values from the server .env over ssh.`n$(Get-Tail $remoteEnv.Err 3)" }
    $publicEnv = @{}
    foreach ($line in ($remoteEnv.Out -split "`r?`n")) {
      $index = $line.IndexOf('=')
      if ($index -gt 0) {
        $publicEnv[$line.Substring(0, $index).Trim()] = $line.Substring($index + 1).Trim().Trim('"').Trim("'")
      }
    }
    $remoteEnv = $null
    if (-not $publicEnv.ContainsKey('NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY') -or -not $publicEnv['NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY'].StartsWith('pk_live_')) {
      Stop-Deploy 'The server .env has no live Stripe publishable key (NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY must start with pk_live_).'
    }
    if (-not $publicEnv.ContainsKey('NEXT_PUBLIC_GA_MEASUREMENT_ID') -or $publicEnv['NEXT_PUBLIC_GA_MEASUREMENT_ID'] -ne $GaId) {
      Stop-Deploy "The server .env does not set NEXT_PUBLIC_GA_MEASUREMENT_ID to $GaId."
    }
    Add-Timing 'Read public env from server' $step.Elapsed.TotalSeconds (($publicEnv.Keys | Sort-Object) -join ', ')

    # --- build: this process's own NEXT_PUBLIC_ and STRIPE_ variables are set aside so nothing local is baked
    $step.Restart()
    foreach ($item in @(Get-ChildItem Env: | Where-Object { $_.Name -like 'NEXT_PUBLIC_*' -or $_.Name -like 'STRIPE_*' })) {
      $stashedEnv[$item.Name] = $item.Value
      Remove-Item -LiteralPath "Env:$($item.Name)"
    }
    try {
      foreach ($name in $publicEnv.Keys) { Set-Item -LiteralPath "Env:$name" -Value $publicEnv[$name] }
      $build = Invoke-Tool $env:ComSpec @('/d', '/c', 'npm', 'run', 'build') -WorkDir $buildRoot
    } finally {
      foreach ($name in $publicEnv.Keys) { Remove-Item -LiteralPath "Env:$name" -ErrorAction SilentlyContinue }
      foreach ($name in @($stashedEnv.Keys)) { Set-Item -LiteralPath "Env:$name" -Value $stashedEnv[$name] }
      $stashedEnv = @{}
      $publicEnv = $null
    }
    if ($build.ExitCode -ne 0) { Stop-Deploy "next build failed.`n$(Get-Tail ($build.Out + $build.Err) 30)" }
    $standalone = Join-Path $buildRoot '.next\standalone'
    $staticDir = Join-Path $buildRoot '.next\static'
    if (-not (Test-Path -LiteralPath (Join-Path $standalone 'server.js'))) { Stop-Deploy 'The build produced no standalone server.' }
    $buildId = (Get-Content -LiteralPath (Join-Path $buildRoot '.next\BUILD_ID') -Raw).Trim()
    Add-Timing 'Build' $step.Elapsed.TotalSeconds "build $buildId"

    # --- package straight from the build output, with the bake check alongside; nothing is uploaded until it passes
    $step.Restart()
    $staticTarget = Join-Path $standalone '.next\static'
    $publicTarget = Join-Path $standalone 'public'
    if ((Test-Path -LiteralPath $staticTarget) -or (Test-Path -LiteralPath $publicTarget)) {
      Stop-Deploy 'The standalone output already holds static or public files; expected a fresh build.'
    }
    Copy-Item -LiteralPath $staticDir -Destination $staticTarget -Recurse
    Copy-Item -LiteralPath (Join-Path $buildRoot 'public') -Destination $publicTarget -Recurse
    [System.IO.File]::WriteAllText((Join-Path $standalone 'DEPLOYED_COMMIT'), $commit)
    $stray = @(Get-ChildItem -LiteralPath $standalone -Force -Filter '.env*') + @(Get-ChildItem -LiteralPath (Join-Path $standalone '.next') -Force -Recurse -Filter '.env*')
    if ($stray.Count -gt 0) { Stop-Deploy 'The package holds an env file; it must have none.' }
    if (-not (Test-Path -LiteralPath (Join-Path $publicTarget 'posters'))) { Stop-Deploy 'The package has no public/posters folder.' }
    $package = Join-Path $temp "ring-cards-$short.tgz"
    $pack = Start-Background $script:Tar @('-czf', $package, '-C', $standalone, '.') (Join-Path $temp 'package.log')

    $bake = Invoke-Tool $script:Node @((Join-Path $PSScriptRoot 'deploy\check-bake.mjs'), $buildRoot, $GaId)
    if ($bake.ExitCode -ne 0) {
      Write-Problems ($bake.Out + $bake.Err)
      Stop-Deploy 'The bake check failed; the build is not safe to ship.'
    }
    Add-Timing 'Check bake (alongside packaging)' $step.Elapsed.TotalSeconds (Get-CheckCounts $bake.Out)

    $pack.WaitForExit()
    if ($pack.ExitCode -ne 0) { Stop-Deploy "Packaging failed.`n$(Get-Tail (Read-Log (Join-Path $temp 'package.log.err')) 5)" }
    $packSeconds = ($pack.ExitTime - $pack.StartTime).TotalSeconds
    $pack = $null
    $packageHash = (Get-FileHash -LiteralPath $package -Algorithm SHA256).Hash.ToLower()
    $packageMb = [math]::Round((Get-Item -LiteralPath $package).Length / 1MB, 1)
    Add-Timing 'Package (alongside bake check)' $packSeconds "$packageMb MB; both done after $([math]::Round($step.Elapsed.TotalSeconds, 1)) s"

    # --- pre-smoke result
    if ($preSmoke) {
      $preSmoke.WaitForExit()
      $preText = Read-Log $preLog
      $preCount = Get-RequestCount $preText
      $preSeconds = ($preSmoke.ExitTime - $preSmoke.StartTime).TotalSeconds
      if ($preSmoke.ExitCode -ne 0) {
        Write-Problems $preText
        Stop-Deploy 'Production fails the Stripe/GA smoke before the deploy, or is slow to answer. Look into production first.'
      }
      Add-Timing 'Pre-smoke (alongside the build)' $preSeconds "$preCount requests, $(Get-CheckCounts $preText)"
    }

    # --- upload, alongside the local smokes
    $remotePackage = "/home/admin/ring-cards-release-$short.tgz"
    if (-not $DryRun) {
      $upload = Start-Background $script:Scp ($script:SshOptions + @((Split-Path $package -Leaf), "${SshTarget}:$remotePackage")) (Join-Path $temp 'upload.log') $temp
      $uploadedTo = $remotePackage
    }

    $step.Restart()
    $listener = New-Object System.Net.Sockets.TcpListener([System.Net.IPAddress]::Loopback, 0)
    $listener.Start()
    $port = $listener.LocalEndpoint.Port
    $listener.Stop()
    $localUrl = "http://127.0.0.1:$port"
    $oldPort = $env:PORT
    $oldHostname = $env:HOSTNAME
    $env:PORT = [string]$port
    $env:HOSTNAME = '127.0.0.1'
    try {
      $localServer = Start-Background $script:Node @('server.js') (Join-Path $temp 'local-server.log') $standalone
    } finally {
      $env:PORT = $oldPort
      $env:HOSTNAME = $oldHostname
    }
    $ready = $false
    foreach ($attempt in 1..60) {
      Start-Sleep -Milliseconds 500
      if ($localServer.HasExited) { break }
      try {
        $probe = Invoke-WebRequest -Uri "$localUrl/robots.txt" -UseBasicParsing -TimeoutSec 3
        if ($probe.StatusCode -eq 200) { $ready = $true; break }
      } catch { }
    }
    if (-not $ready) { Stop-Deploy "The build did not start locally.`n$(Get-Tail (Read-Log (Join-Path $temp 'local-server.log.err')) 10)" }

    $localStripeGa = Invoke-StripeGaSmoke $localUrl @('--skip-intent', "--static-dir=$staticDir")
    if ($localStripeGa.ExitCode -ne 0) {
      Write-Problems $localStripeGa.Out
      Stop-Deploy "The Stripe/GA smoke failed against the local build.`n$(Get-Tail $localStripeGa.Err 5)"
    }
    $localSeo = Invoke-Tool $script:Node @((Join-Path $PSScriptRoot 'seo-smoke.mjs'), $localUrl)
    if ($localSeo.ExitCode -ne 0) {
      Write-Problems $localSeo.Out
      Stop-Deploy "The full SEO smoke failed against the local build.`n$(Get-Tail $localSeo.Err 5)"
    }
    Stop-Process -Id $localServer.Id -Force -ErrorAction SilentlyContinue
    $localServer = $null
    Add-Timing 'Local smokes (alongside upload)' $step.Elapsed.TotalSeconds "Stripe/GA $(Get-CheckCounts $localStripeGa.Out); full SEO $(Get-CheckCounts $localSeo.Out)"

    if ($DryRun) {
      Write-Host ''
      Write-Host "DRY RUN PASSED in $([math]::Round($total.Elapsed.TotalSeconds)) s: origin/main $short builds, bakes and passes both local smokes."
      Write-Host 'Not done in a dry run: pre-smoke, upload, swap, post pass.'
      $script:ExitCode = 0
      return
    }

    $upload.WaitForExit()
    $uploadSeconds = ($upload.ExitTime - $upload.StartTime).TotalSeconds
    if ($upload.ExitCode -ne 0) { Stop-Deploy "The upload failed.`n$(Get-Tail (Read-Log (Join-Path $temp 'upload.log.err')) 5)" }
    Add-Timing 'Upload (alongside local smokes)' $uploadSeconds "$packageMb MB"

    # --- swap and restart
    $step.Restart()
    $swap = Invoke-Ssh "tr -d '\r' | bash -s -- $remotePackage $packageHash $commit" (Join-Path $PSScriptRoot 'deploy\remote-swap.sh')
    if ((Get-Field $swap.Out 'swap') -ne 'started') {
      Stop-Deploy "The swap did not start.`n$(Get-Tail ($swap.Out + $swap.Err) 8)"
    }
    $swapped = $true
    $uploadedTo = ''
    $liveAfterSeconds = $total.Elapsed.TotalSeconds
    $probes = 0
    if ((Get-Field $swap.Out 'probes') -match '^\d+$') { $probes = [int](Get-Field $swap.Out 'probes') }
    $postCount = $probes
    Add-Timing 'Swap and restart' $step.Elapsed.TotalSeconds "ready: $(Get-Field $swap.Out 'ready'), $probes readiness probe(s)"
    foreach ($name in 'live commit', 'rollback commit', 'env mode', 'memory before', 'memory after') {
      Write-Host ("    {0}: {1}" -f $name, (Get-Field $swap.Out $name))
    }

    # --- post pass: Stripe/GA first, roll back at once if it fails
    $stripeGaOk = $false
    $stripeGaText = ''
    if ($swap.ExitCode -eq 0) {
      $step.Restart()
      $stripeGaLimit = [math]::Min($StripeGaRequestLimit, $PassRequestLimit - $postCount)
      $stripeGa = Invoke-StripeGaSmoke $SiteUrl @("--static-dir=$staticDir", "--max-requests=$stripeGaLimit")
      $stripeGaText = $stripeGa.Out
      $postCount += Get-RequestCount $stripeGaText
      $stripeGaOk = ($stripeGa.ExitCode -eq 0)
      Add-Timing 'Post Stripe/GA smoke' $step.Elapsed.TotalSeconds "$(Get-RequestCount $stripeGaText) requests, $(Get-CheckCounts $stripeGaText)"
    }

    if (-not $stripeGaOk) {
      Write-Host ''
      if ($swap.ExitCode -ne 0) {
        Write-Host "The swap did not finish or the new build did not answer. Rolling back.`n$(Get-Tail $swap.Err 5)"
      } else {
        Write-Host 'The Stripe/GA smoke failed on the new build. Rolling back.'
        Write-Problems $stripeGaText
      }
      $step.Restart()
      $rollback = Invoke-Ssh "tr -d '\r' | bash -s" (Join-Path $PSScriptRoot 'deploy\remote-rollback.sh')
      Add-Timing 'Roll back' $step.Elapsed.TotalSeconds "ready: $(Get-Field $rollback.Out 'ready'), live commit: $(Get-Field $rollback.Out 'live commit')"
      if ((Get-Field $rollback.Out 'probes') -match '^\d+$') { $postCount += [int](Get-Field $rollback.Out 'probes') }
      if ($rollback.ExitCode -ne 0) {
        Write-Host "  The rollback did not finish cleanly; check production now.`n$(Get-Tail ($rollback.Out + $rollback.Err) 8)"
      } else {
        $step.Restart()
        $verify = Invoke-StripeGaSmoke $SiteUrl @("--max-requests=$([math]::Min($StripeGaRequestLimit, $PassRequestLimit - $postCount))")
        $postCount += Get-RequestCount $verify.Out
        Add-Timing 'Stripe/GA smoke after rollback' $step.Elapsed.TotalSeconds "$(Get-RequestCount $verify.Out) requests, $(Get-CheckCounts $verify.Out)"
        if ($verify.ExitCode -ne 0) { Write-Problems $verify.Out }
      }
      $script:ExitCode = 2
      return
    }

    # --- post pass: sampled SEO smoke within what is left of the 75
    $step.Restart()
    $seoLimit = [math]::Min($SeoRequestLimit, $PassRequestLimit - $postCount)
    $seo = Invoke-Tool $script:Node @((Join-Path $PSScriptRoot 'seo-smoke.mjs'), $SiteUrl, "--max-requests=$seoLimit")
    $postCount += Get-RequestCount $seo.Out
    Add-Timing 'Post SEO smoke (sampled)' $step.Elapsed.TotalSeconds "$(Get-RequestCount $seo.Out) requests, $(Get-CheckCounts $seo.Out)"
    if ($seo.ExitCode -ne 0) { Write-Problems $seo.Out }

    # --- server status
    $step.Restart()
    $status = Invoke-Ssh ('echo service: $(systemctl is-active ring-cards); echo caddy: $(systemctl is-active caddy-ring); ' +
      'echo service bytes: $(systemctl show ring-cards -p MemoryCurrent --value); ' +
      'echo memory: $(free -m | awk ''NR==2 {print $3, $7}''); echo swap: $(free -m | awk ''NR==3 {print $3, $2}'')')
    Add-Timing 'Server status' $step.Elapsed.TotalSeconds
    $serviceBytes = Get-Field $status.Out 'service bytes'
    $memory = (Get-Field $status.Out 'memory') -split ' '
    $swapUse = (Get-Field $status.Out 'swap') -split ' '
    Write-Host "    service: $(Get-Field $status.Out 'service'); caddy: $(Get-Field $status.Out 'caddy')"
    if ($serviceBytes -match '^\d+$') { Write-Host "    service memory: $([math]::Round([double]$serviceBytes / 1MB)) MB" }
    if ($memory.Count -eq 2) { Write-Host "    memory: used $($memory[0]) MB, available $($memory[1]) MB" }
    if ($swapUse.Count -eq 2) { Write-Host "    swap: used $($swapUse[0]) MB of $($swapUse[1]) MB" }

    if ($postCount -gt $PassRequestLimit) { Write-Host "  WARNING: the post pass sent $postCount requests, over the limit of $PassRequestLimit." }
    if ($seo.ExitCode -eq 0) { $script:ExitCode = 0 } else { $script:ExitCode = 3 }
  } catch {
    $message = $_.Exception.Message
    Write-Host ''
    if ($message.StartsWith('DEPLOY-STOP: ')) {
      Write-Host ('STOPPED: ' + $message.Substring(13))
    } else {
      Write-Host "STOPPED on an unexpected error: $message"
      Write-Host $_.ScriptStackTrace
    }
    if ($swapped) {
      Write-Host 'The new build is live and was NOT rolled back; check production now.'
      $script:ExitCode = 3
    } else {
      Write-Host 'Production was not changed.'
      $script:ExitCode = 1
    }
  } finally {
    foreach ($name in @($stashedEnv.Keys)) { Set-Item -LiteralPath "Env:$name" -Value $stashedEnv[$name] }
    foreach ($process in @($preSmoke, $pack, $upload, $localServer)) {
      if ($process -and -not $process.HasExited) { Stop-Process -Id $process.Id -Force -ErrorAction SilentlyContinue }
    }
    if ($uploadedTo) { $null = Invoke-Ssh "rm -f $uploadedTo" }
    if (Test-Path -LiteralPath $temp) { Remove-Item -LiteralPath $temp -Recurse -Force -ErrorAction SilentlyContinue }

    if (-not $DryRun) {
      Write-Host ''
      switch ($script:ExitCode) {
        0 { Write-Host "LIVE: origin/main $commit" }
        2 { Write-Host "ROLLED BACK: origin/main $commit is not live." }
        3 { Write-Host "LIVE WITH A PROBLEM: origin/main $commit is live; see above." }
        default { Write-Host 'NOT DEPLOYED.' }
      }
      if ($liveAfterSeconds -gt 0) {
        Write-Host "Live $([math]::Round($liveAfterSeconds)) s after the start; finished after $([math]::Round($total.Elapsed.TotalSeconds)) s."
      }
      Write-Host "Requests to production: pre pass $preCount, post pass $postCount (limit $PassRequestLimit each)."
    }
  }
}

Invoke-Deploy
exit $script:ExitCode
