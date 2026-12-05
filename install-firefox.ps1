<#
.SYNOPSIS
  All-in-one NocturneFX installer for Firefox on Windows.
  Installs user.js, Obsidian Prism theme, Ctrl+T New Tab AutoConfig, and signed VPN extension (if present).
.EXAMPLE
  .\install-firefox.ps1          # Desktop PC (full animations, low-RAM/low-power tuning)
  .\install-firefox.ps1 -Eco     # Laptop battery mode (extra power-saving limits)
#>
param(
    [switch]$Eco,
    [switch]$NoElevate,
    [string]$ProfilePath = ""
)

$ErrorActionPreference = "Stop"
$RepoRoot = Split-Path -Parent $MyInvocation.MyCommand.Path

function Test-IsAdmin {
    $identity = [Security.Principal.WindowsIdentity]::GetCurrent()
    $principal = New-Object Security.Principal.WindowsPrincipal($identity)
    return $principal.IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)
}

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

# Re-launch elevated once so Program Files AutoConfig (Ctrl+T) & policies.json install seamlessly
if (-not (Test-IsAdmin) -and -not $NoElevate) {
    $argList = @("-NoProfile", "-ExecutionPolicy", "Bypass", "-File", "`"$PSCommandPath`"")
    if ($Eco) { $argList += "-Eco" }
    if ($ProfilePath) { $argList += @("-ProfilePath", "`"$ProfilePath`"") }
    $argList += "-NoElevate"
    try {
        Start-Process powershell -Verb RunAs -ArgumentList $argList -Wait
        exit 0
    } catch {
        Write-Host "[!] UAC отменён — устанавливаю только настройки профиля (без Ctrl+T AutoConfig)." -ForegroundColor Yellow
    }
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

# 3. Install AutoConfig for Ctrl+T New Tab override (+ signed VPN extension via policies.json if present)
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
        Write-Host "[+] AutoConfig установлен — каждая новая вкладка (Ctrl+T) теперь открывает NocturneFX + Eco!" -ForegroundColor Green

        # If a Mozilla-signed XPI is placed in the repo root, auto-install it permanently via policies.json
        $signedVpn = Join-Path $RepoRoot "happ-vpn-extension-signed.xpi"
        if (Test-Path $signedVpn) {
            $distDir = Join-Path $ffDir "distribution"
            $extDest = Join-Path $distDir "extensions"
            New-Item -ItemType Directory -Force -Path $extDest | Out-Null
            $copiedXpi = Join-Path $extDest "happ-bridge@nocturnefx.local.xpi"
            Copy-Item $signedVpn $copiedXpi -Force
            $xpiUri = "file:///" + ($copiedXpi -replace '\\', '/')
            $pol = @{
                policies = @{
                    ExtensionSettings = @{
                        "happ-bridge@nocturnefx.local" = @{
                            installation_mode = "normal_installed"
                            install_url = $xpiUri
                        }
                    }
                }
            } | ConvertTo-Json -Depth 5
            [System.IO.File]::WriteAllText((Join-Path $distDir "policies.json"), $pol, (New-Object System.Text.UTF8Encoding($false)))
            Write-Host "[+] Подписанный Happ Browser VPN установлен навсегда через policies.json!" -ForegroundColor Green
        }
    } catch {
        Write-Host "[!] Нет прав записи в $ffDir — AutoConfig пропущен." -ForegroundColor Yellow
    }
}

Write-Host ""
Write-Host "=== Готово! Полностью закройте и снова откройте Firefox ===" -ForegroundColor Cyan
if (-not (Test-Path (Join-Path $RepoRoot "happ-vpn-extension-signed.xpi"))) {
    Write-Host "[i] Чтобы Happ Browser VPN встал в обычный Firefox навсегда:" -ForegroundColor Yellow
    Write-Host "    1. Подпишите $RepoRoot\happ-vpn-extension.zip на https://addons.mozilla.org/developers/addon/submit/distribution (On your own)"
    Write-Host "    2. Сохраните скачанный .xpi как $RepoRoot\happ-vpn-extension-signed.xpi и запустите Install-Windows.cmd снова."
}
if (-not $NoElevate) {
    Read-Host "Нажмите Enter чтобы закрыть окно"
}
