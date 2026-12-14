[CmdletBinding()]
param(
    [Parameter(Position = 0)]
    [string]$Repository,
    [string]$Message = 'Publish source files'
)

$ErrorActionPreference = 'Stop'
$mainRef = 'refs/heads/main'

function Invoke-Git {
    & git @args
    if ($LASTEXITCODE -ne 0) {
        throw "Git $($args[0]) failed with exit code $LASTEXITCODE."
    }
}

$projectRoot = Split-Path -Parent $PSScriptRoot
Push-Location -LiteralPath $projectRoot
try {
    $branch = Invoke-Git branch --show-current
    if (-not $branch -or $branch -eq 'gh-pages') {
        throw 'Check out your source branch before publishing.'
    }

    foreach ($operation in 'MERGE_HEAD', 'CHERRY_PICK_HEAD', 'REVERT_HEAD', 'rebase-merge', 'rebase-apply', 'sequencer') {
        $operationPath = Invoke-Git rev-parse --git-path $operation
        if (Test-Path -LiteralPath $operationPath) {
            throw 'Finish the Git operation in progress before publishing.'
        }
    }

    $generatedFiles = @(Invoke-Git ls-files -- dist build node_modules coverage editor.html)
    if ($generatedFiles.Count) {
        throw "Remove generated files from the Git index before publishing: $($generatedFiles -join ', ')."
    }
    if ([string]::IsNullOrWhiteSpace($Message)) {
        throw 'The commit message must contain text.'
    }

    if (-not $Repository -and (Invoke-Git remote) -contains 'origin') {
        $target = Invoke-Git remote get-url --push origin
    } else {
        if (-not $Repository) {
            $Repository = Read-Host 'GitHub repository URL (the same repository as gh-push.bat)'
        }
        $target = $Repository.Trim()
        if ($target -notmatch '^(https://github\.com/|git@github\.com:|ssh://git@github\.com/)[a-zA-Z0-9._-]+/[a-zA-Z0-9._-]+/?$') {
            throw 'Enter a GitHub HTTPS or SSH repository URL.'
        }
    }

    & git ls-remote --exit-code -- $target $mainRef | Out-Null
    switch ($LASTEXITCODE) {
        0 {
            Invoke-Git fetch --no-tags --no-recurse-submodules -- $target $mainRef
            & git merge-base --is-ancestor FETCH_HEAD HEAD
            if ($LASTEXITCODE -ne 0) {
                throw 'Remote main contains commits outside the current branch. Integrate them locally, then rerun the script.'
            }
        }
        2 { } # Remote main will be created on the first push.
        default { throw 'Could not check the remote repository. Check the URL, access and Git credentials.' }
    }

    Invoke-Git add -A -- .
    & git diff --cached --quiet
    switch ($LASTEXITCODE) {
        0 { Write-Host 'No new source changes to commit.' }
        1 { Invoke-Git commit -m $Message }
        default { throw 'Could not inspect staged changes.' }
    }

    Invoke-Git push -- $target "HEAD:${mainRef}"
    Write-Host 'Published source files to main.'
} catch {
    [Console]::Error.WriteLine($_.Exception.Message)
    exit 1
} finally {
    Pop-Location
}
