# GitHub Actions (CI/CD)

**Status:** Partly tested. The workflow's commands were run locally on 24 December 2026 (Windows 11, Node.js 20, Python 3.14,
DuckDB 2.0.1) and pass. The workflow has **not run on GitHub**: that needs a push to a repository where it is switched on.
**Used for:** CI/CD (capability module M2): checks on every pull request, and the gate before production.
**Official documentation:** https://docs.github.com/en/actions (pages used: "Workflow syntax for GitHub Actions",
"Using secrets in GitHub Actions"; and in the repositories docs, "About protected branches"). The vendor's pages win.

## Account and cost

Free for public repositories. Private repositories on the Free plan get a monthly allowance of minutes (check the current
figure on GitHub's billing page). The worked example's workflow takes a few minutes per run. No credit card for the Free plan.

## Install

Nothing to install. A workflow is a YAML file in `.github/workflows/` of the repository. The kit's example is
`examples/data-engineer-demo/build/ci/kit-checks.yml`; copy it to `.github/workflows/kit-checks.yml` in the student's own
repository and change the two paths to point at `my-kit/`.

Optional: the GitHub CLI (`gh`) to watch runs from the terminal: `gh run list`, `gh run watch`.

## Connect the AI assistant

No MCP server is needed. The assistant uses the GitHub CLI, signed in by the student with `gh auth login` (browser sign-in;
never paste a token into the chat). Read-only commands: `gh run list`, `gh run view <id> --log-failed`.

## Read-only connection test

```
gh auth status
gh run list --limit 5
```

Expected: signed in to github.com; a list of recent runs (empty is fine for a new repository).

## Load the practice data

The workflow does this itself: `node tools/export-kit.js <kit>/preview` writes the CSV files inside the runner. Nothing is
uploaded from the student's computer, and generated data is never committed.

## Build steps for the reference build

1. **Run the commands locally first**, one by one, exactly as the workflow lists them. CI is only as good as the commands.
2. Copy the workflow to `.github/workflows/`, commit it on a branch and open a pull request. The run appears on the pull
   request under "Checks".
3. **Make the check required:** Settings → Branches (or Rules) → protect `main` → require the `build-and-check` status check
   to pass before merging. Without this, a red check does not stop a merge.
4. **Prove it blocks a bad change:** push a branch that breaks the answer key (the worked example's `--change PR-47` shows
   what that looks like) and confirm the pull request cannot be merged.
5. **Promotion:** keep it a separate, deliberate step (`promote.py`, or a workflow with `workflow_dispatch` and a protected
   `production` environment that needs a reviewer's approval).

For a cloud warehouse, the workflow needs credentials: store them as repository or environment **secrets** and read them as
environment variables. Prefer keyless sign-in where the platform offers it (workload identity federation for Google Cloud,
OIDC for Azure and AWS). Never write a key in the workflow file.

## Known problems

| Problem | Fix |
|---|---|
| The check runs but a failing pull request can still be merged | Branch protection is not set, or the required check name does not match the job name |
| Works locally, fails on the runner with "file not found" | Paths are case-sensitive on Linux runners; generated files are not in the repository, so export them in the workflow |
| `node` or `python` version differs from the student's computer | Pin versions in `actions/setup-node` and `actions/setup-python` |
| A secret appears in a log | Rotate it at once. GitHub masks registered secrets, but not values built from them |

## Clean up

Delete or disable the workflow (Actions tab → the workflow → "Disable workflow"). Remove repository secrets that are no
longer used. Download any run artifacts you want to keep; GitHub deletes them after the retention period.
