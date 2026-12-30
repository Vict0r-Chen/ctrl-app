# 本地启动 Ctrl App 开发服务器（http://localhost:4200）。
# 只在本脚本进程内使用 Node 22，不改全局 nvm 版本。
# 用法：.\run-dev.ps1          启动开发服务器
#       .\run-dev.ps1 -Install 先重新安装依赖再启动
#       .\run-dev.ps1 -Build   只编译（development 配置）
param(
    [switch]$Install,
    [switch]$Build
)

$ErrorActionPreference = 'Stop'
$NodeCandidates = @(
    'D:\Programs\NVM\v22.23.2',
    "$env:LOCALAPPDATA\Programs\node-v22\node-v22.24.0-win-x64",
    'C:\Program Files\nodejs'
)

$NodeDir = $NodeCandidates | Where-Object { Test-Path "$_\node.exe" } | Select-Object -First 1
if (-not $NodeDir) {
    $cmd = Get-Command node -ErrorAction SilentlyContinue
    if ($cmd) { $NodeDir = Split-Path $cmd.Source -Parent }
}
if (-not $NodeDir -or -not (Test-Path "$NodeDir\node.exe")) {
    Write-Error "找不到 Node.js，请安装 Node 22 或修改脚本里的 `$NodeCandidates"
}

$env:PATH = "$NodeDir;$env:PATH"
Set-Location $PSScriptRoot
Write-Host "Node $(& "$NodeDir\node.exe" --version)，目录 $PSScriptRoot"

if ($Install -or -not (Test-Path 'node_modules')) {
    & "$NodeDir\npm.cmd" ci --no-audit --no-fund
}

if ($Build) {
    & "$NodeDir\npx.cmd" ng build --configuration development
} else {
    & "$NodeDir\npx.cmd" ng serve --open
}
