$cliArgs = $args
$env:PYTHONUTF8 = '1'
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8
$choices = @($env:MATH_EXAM_PYTHON, "$HOME\.math-exam-analysis\venv\Scripts\python.exe")
if ($env:VIRTUAL_ENV) { $choices += "$env:VIRTUAL_ENV\Scripts\python.exe" }
$choices += "$HOME\.cache\codex-runtimes\codex-primary-runtime\dependencies\python\python.exe"
foreach ($name in 'python.exe','python3.exe','py.exe') {
    $choices += @(Get-Command $name -All -CommandType Application -ErrorAction SilentlyContinue | Where-Object {$_.Source -notlike '*\Microsoft\WindowsApps\*'} | ForEach-Object {$_.Source})
}
$choices += @(Get-ChildItem "$env:LOCALAPPDATA\Programs\Python\Python*\python.exe","$env:ProgramFiles\Python*\python.exe" -ErrorAction SilentlyContinue | Sort-Object FullName -Descending | ForEach-Object {$_.FullName})
$fallback = $null
foreach ($candidate in ($choices | Select-Object -Unique)) {
    if (!$candidate -or !(Test-Path -LiteralPath $candidate -PathType Leaf)) { continue }
    & $candidate -B "$PSScriptRoot\runtime_env.py" @cliArgs 2>$null
    if ($LASTEXITCODE -eq 0) { $fallback = $candidate; break }
    if ($LASTEXITCODE -eq 2 -and !$fallback) { $fallback = $candidate }
}
if (!$fallback) { Write-Error 'Python 3.11+ required. See README.md or set MATH_EXAM_PYTHON.'; exit 1 }
& $fallback -B "$PSScriptRoot\exam.py" @cliArgs
exit $LASTEXITCODE
