# Copies the AI-HQ agents and skills from this repo's .claude/ into the workspace root's .claude/,
# so they load when Claude Code is started in D:\Workspace\Repository\Priceback (or any parent you pass).
# Re-run after pulling changes to AI-HQ. Only overwrites files with the same name; never deletes others.
param(
  [string]$Workspace = (Resolve-Path (Join-Path $PSScriptRoot "..\..\..")).Path
)
$src = Resolve-Path (Join-Path $PSScriptRoot "..\..\.claude")
foreach ($kind in @("agents", "skills")) {
  $from = Join-Path $src $kind
  $to = Join-Path $Workspace ".claude\$kind"
  New-Item -ItemType Directory -Force $to | Out-Null
  Copy-Item -Path (Join-Path $from "*") -Destination $to -Recurse -Force
  Write-Output "Installed $kind -> $to"
}
