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
$NodeDir = 'D:\Programs\NVM\v22.23.2'

if (-not (Test-Path "$NodeDir\node.exe")) {
    Write-Error "找不到 Node：$NodeDir\node.exe，请修改脚本里的 `$NodeDir"
}
$env:PATH = "$NodeDir;$env:PATH"
Set-Location $PSScriptRoot
Write-Host "Node $(node --version)，目录 $PSScriptRoot"

if ($Install -or -not (Test-Path 'node_modules')) {
    npm ci --no-audit --no-fund
}

if ($Build) {
    npx ng build --configuration development
} else {
    npx ng serve --open
}
