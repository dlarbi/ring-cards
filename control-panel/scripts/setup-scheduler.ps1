# Registers a Windows Task Scheduler job that runs the Ring Cards control-panel
# collector daily, even when the dashboard UI is closed and whether or not the
# user is logged in. It runs `node collect.mjs` in the control-panel folder.
#
# Cadence (approved):
#   - Measured engines run every day. They read the repo only and cost nothing.
#   - The model (expert) engines are OFF by default and are never enabled
#     silently. Pass -WithExperts to allow them; even then they run weekly, or
#     sooner only when the shop context changes, not every scheduled day.
#
# Run from an elevated PowerShell (Windows PowerShell 5.1 is fine):
#   powershell -NoProfile -ExecutionPolicy Bypass -File scripts\setup-scheduler.ps1
#
# Options:
#   -Time  "07:00"        local time to run (default 07:00)
#   -WithExperts          allow the billed model engines (gated to weekly/on-change)
#   -IntervalDays 7       days between unattended expert runs (default 7)
#   -NoModel              force measured-only (the default; kept for clarity)
#   -Remove               delete the task instead of creating it
param(
  [string]$Time = "07:00",
  [switch]$WithExperts,
  [int]$IntervalDays = 7,
  [switch]$NoModel,
  [switch]$Remove
)

$ErrorActionPreference = "Stop"
$TaskName = "RingCardsControlPanelCollect"
$PanelDir = Split-Path -Parent $PSScriptRoot

if ($Remove) {
  if (Get-ScheduledTask -TaskName $TaskName -ErrorAction SilentlyContinue) {
    Unregister-ScheduledTask -TaskName $TaskName -Confirm:$false
    Write-Host "Removed scheduled task '$TaskName'."
  } else {
    Write-Host "No scheduled task '$TaskName' found."
  }
  return
}

$node = (Get-Command node -ErrorAction SilentlyContinue).Source
if (-not $node) { throw "node was not found on PATH. Install Node 22.13+ (24.x verified) first." }

# Measured-only is the default. Experts require an explicit opt-in.
$enableExperts = $WithExperts -and -not $NoModel
if ($enableExperts) {
  $scriptArgs = "collect.mjs --with-experts"
} else {
  $scriptArgs = "collect.mjs --no-model"
}

$action = New-ScheduledTaskAction -Execute $node -Argument $scriptArgs -WorkingDirectory $PanelDir
$trigger = New-ScheduledTaskTrigger -Daily -At $Time
# Settings: run a missed start as soon as possible (covers a powered-down PC),
# allow start on battery, and do not stop the short run on idle/time limits.
$settings = New-ScheduledTaskSettingsSet `
  -StartWhenAvailable `
  -AllowStartIfOnBatteries `
  -DontStopIfGoingOnBatteries `
  -ExecutionTimeLimit (New-TimeSpan -Hours 1) `
  -MultipleInstances IgnoreNew

# The interval for unattended expert runs is read from the environment by the
# collector; set it on the task so -IntervalDays takes effect without a .env edit.
if ($enableExperts) {
  $envValue = "$IntervalDays"
  [Environment]::SetEnvironmentVariable("RECOMMENDER_EXPERT_INTERVAL_DAYS", $envValue, "User")
}

Register-ScheduledTask -TaskName $TaskName -Action $action -Trigger $trigger -Settings $settings -Force `
  -Description "Ring Cards control panel: daily sales-recommendation collection (runs with the UI closed)." | Out-Null

Write-Host "Registered '$TaskName' to run '$node $scriptArgs' daily at $Time."
if ($enableExperts) {
  Write-Host "Experts are ALLOWED and billed, but gated: they run only weekly (every $IntervalDays days) or when the shop changes."
} else {
  Write-Host "Measured-only: this task costs nothing. Re-run with -WithExperts to allow the billed model engines."
}
Write-Host "Catch-up (StartWhenAvailable) is on, so a missed run fires at next startup."
Write-Host "Remove it later with: scripts\setup-scheduler.ps1 -Remove"
