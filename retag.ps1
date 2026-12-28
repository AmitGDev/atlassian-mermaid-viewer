# Recreates release tags after rewriting Git history.
#
# Commit message convention:
#   Release commits: Must contain exactly one version in the subject:
#     (v1.2.3)       - Three-component version
#     (v1.2.3.4)     - Four-component version
#   All other commits: Must not contain a version in this format.
#
# Run from the repository root.
#
# .\retag.ps1               - Dry run
# .\retag.ps1 -Apply         - Update local tags
# .\retag.ps1 -Apply -Push   - Update local and remote tags

param(
    [switch]$Apply,
    [switch]$Push
)

$ErrorActionPreference = "Stop"

if ($Push -and -not $Apply) {
    throw "Use -Apply together with -Push."
}

# Ensure execution from inside a Git repository.
git rev-parse --is-inside-work-tree | Out-Null

if ($LASTEXITCODE -ne 0) {
    throw "Not inside a Git repository."
}

# Get the current branch history, oldest commit first.
$commits = @(git log --reverse --format="%H%x09%s")

if ($LASTEXITCODE -ne 0) {
    throw "Failed to retrieve commit history."
}

# Match (v1.2.3) or (v1.2.3.4).
$pattern = '\((v\d+\.\d+\.\d+(?:\.\d+)?)\)'

foreach ($line in $commits) {
    $commit, $subject = $line -split "`t", 2

    if ($subject -match $pattern) {
        $tag = $Matches[1]

        Write-Host "$tag -> $commit"

        if ($Apply) {
            git tag -f $tag $commit

            if ($LASTEXITCODE -ne 0) {
                throw "Failed to create/update tag $tag"
            }

            if ($Push) {
                git push --force origin "refs/tags/$tag"

                if ($LASTEXITCODE -ne 0) {
                    throw "Failed to push tag $tag"
                }

                Write-Host "Force-pushed $tag to origin."
            }
        }
    }
}

if (-not $Apply) {
    Write-Host "`nDry run. Use -Apply to create/update the tags."
}