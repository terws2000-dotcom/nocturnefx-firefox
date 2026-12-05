<#
.SYNOPSIS
  Installs NocturneFX Obsidian Prism theme & Low-RAM / Low-Power tuning into Firefox on Windows.
.EXAMPLE
  .\install-firefox.ps1          # Desktop PC (full animations, low-RAM/low-power tuning)
  .\install-firefox.ps1 -Eco     # Laptop battery mode (extra power-saving limits)
#>
param(
    [switch]$Eco,
    [string]$ProfilePath = ""
)

$ErrorActionPreference = "Stop"
$RepoRoot = Split-Path -Parent $MyInvocation.MyCommand.Path

function Find-FirefoxProfile {
    $profilesRoot = Join-Path $env:APPDATA "Mozilla\Firefox\Profiles"
    if (-not (Test-Path $profilesRoot)) {
        return $null
    }
    $candidates = Get-ChildItem -Directory $profilesRoot | Sort-Object LastWriteTime -Descending
    $preferred = $candidates | Where-Object { $_.Name -like "*.default-release" } | Select-Object -First 1
    if ($preferred) { return $preferred.FullName }
    return ($candidates | Select-Object -First 1).FullName
}

if (-not $ProfilePath) {
    $ProfilePath = Find-FirefoxProfile
}

if (-not $ProfilePath -or -not (Test-Path $ProfilePath)) {
    Write-Host "[!] Профиль Firefox не найден в $env:APPDATA\Mozilla\Firefox\Profiles" -ForegroundColor Yellow
    exit 1
}

Write-Host "[*] Профиль Firefox: $ProfilePath" -ForegroundColor Cyan

$startpageUri = "file:///" + (($RepoRoot -replace '\\', '/') + "/nocturnefx-single.html")

# 1. Install user.js (with backup)
$targetUserJs = Join-Path $ProfilePath "user.js"
if (Test-Path $targetUserJs) {
    Copy-Item $targetUserJs "$targetUserJs.bak" -Force
}

$userJs = Get-Content (Join-Path $RepoRoot "user.js") -Raw -Encoding UTF8
$userJs += "`r`n// NocturneFX Startpage`r`nuser_pref(`"browser.startup.homepage`", `"$startpageUri`");`r`n"

if ($Eco) {
    $userJs += @"

// Laptop Eco Mode overrides
user_pref("dom.ipc.processCount", 4);
user_pref("media.av1.enabled", false);
user_pref("dom.min_background_timeout_value", 10000);
user_pref("dom.timeout.throttling_delay", 10000);
"@
    Write-Host "[+] Режим: ECO (экономия батареи ноутбука)" -ForegroundColor Green
} else {
    Write-Host "[+] Режим: STANDARD (полные анимации + оптимизация RAM и батареи)" -ForegroundColor Green
}

[System.IO.File]::WriteAllText($targetUserJs, $userJs, (New-Object System.Text.UTF8Encoding($false)))

# 2. Install Obsidian Prism chrome theme
$chromeDir = Join-Path $ProfilePath "chrome"
New-Item -ItemType Directory -Force -Path $chromeDir | Out-Null

foreach ($css in @("userChrome.css", "userContent.css")) {
    $dst = Join-Path $chromeDir $css
    if (Test-Path $dst) { Copy-Item $dst "$dst.bak" -Force }
    Copy-Item (Join-Path $RepoRoot "chrome\$css") $dst -Force
}
Write-Host "[+] Тема Obsidian Prism установлена в $chromeDir" -ForegroundColor Green

# 3. Try installing AutoConfig for Ctrl+T New Tab override (requires Admin if Firefox is in Program Files)
$ffDir = "$env:ProgramFiles\Mozilla Firefox"
if (Test-Path (Join-Path $ffDir "firefox.exe")) {
    try {
        $prefDir = Join-Path $ffDir "defaults\pref"
        New-Item -ItemType Directory -Force -Path $prefDir | Out-Null
        [System.IO.File]::WriteAllText(
            (Join-Path $prefDir "autoconfig.js"),
            "pref(`"general.config.filename`", `"firefox.cfg`");`npref(`"general.config.obscure_value`", 0);`npref(`"general.config.sandbox_enabled`", false);`n",
            (New-Object System.Text.UTF8Encoding($false))
        )
        $cfg = @"
// NocturneFX AutoConfig - override every new tab (Ctrl+T)
var newTabURL = "$startpageUri";
try {
  const { AboutNewTab } = ChromeUtils.importESModule("resource:///modules/AboutNewTab.sys.mjs");
  AboutNewTab.newTabURL = newTabURL;
} catch (e) {
  try {
    const { AboutNewTab } = ChromeUtils.import("resource:///modules/AboutNewTab.jsm");
    AboutNewTab.newTabURL = newTabURL;
  } catch (e2) {}
}
"@
        [System.IO.File]::WriteAllText((Join-Path $ffDir "firefox.cfg"), $cfg, (New-Object System.Text.UTF8Encoding($false)))
        Write-Host "[+] AutoConfig установлен — каждая новая вкладка (Ctrl+T) будет открывать NocturneFX!" -ForegroundColor Green
    } catch {
        Write-Host "[i] AutoConfig для Ctrl+T требует прав администратора — запустите PowerShell от админа, если хотите подменить Ctrl+T." -ForegroundColor Yellow
    }
}

Write-Host ""
Write-Host "=== Готово! Перезапустите Firefox ===" -ForegroundColor Cyan
Write-Host "Для Happ Browser VPN: about:debugging -> This Firefox -> Load Temporary Add-on -> $RepoRoot\happ-vpn-extension\manifest.json"
