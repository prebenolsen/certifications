# Author report: Module 5, CI/CD (`cicd`)

All three lessons are `status: 'complete'`. Typecheck (isolated tsconfig), eslint, and the validator rules (scratch copy restricted to these 3 lessons) report 0 errors and 0 warnings. The full `npm run typecheck` / `npm run validate` currently abort on a syntax error in another author's `unity-catalog-objects.ts` (line 81), so these isolated runs stood in for them.

## 1. Per lesson

### `git-folders` (revised): 22 cards, 15 min
- Kept every id: `hook`, `concept-gitfolders`, `concept-workflow`, `diagram-gitflow`, `mistake-pr`, `mcq-gitfolders`, `tf-branch`, `recap`. Each was rewritten and corrected: the provider list now follows the verify file, and the PR card no longer claims "Databricks links you there".
- Added:
  - `concept-create`: HTTPS URL, provider, sparse checkout.
  - `concept-credentials`: per-user Linked accounts. GitHub App recommended; PAT otherwise; Bitbucket API token.
  - `scenario-org-app`: org repos need the GitHub App installed.
  - `concept-version-history`, `diagram-history-vs-git` and `tf-history`: notebook version history is not Git, and a pull drops outputs, comments and version history.
  - `concept-advanced-ops`: merge, rebase (force-push), conflicts, reset, and branch switching carrying changes over.
  - `concept-per-user`: per-developer folders; the production folder is updated only by automation.
  - `concept-vs-local` and `diagram-vs-local`: the exam comparison, taught accurately.
  - `mistake-provider-features`: fork, star, issues and PRs are provider features.
  - `concept-jobs-from-git`: remote Git for prod jobs; snapshot per run; branch, tag or commit.
  - `mcq-org-access`, `flash-ops`.
- Removed: none.

### `asset-bundles` (revised): 21 cards, 15 min
- Kept every id: `hook`, `analogy-container`, `concept-dab`, `concept-targets`, `example-bundle`, `concept-cli`, `diagram-promotion`, `mistake-code-only`, `mcq-dabs` (sample Q5; options kept, option d now uses the new name), `flash-cli` (same topic), `recap`.
- `concept-cli` is now a short lifecycle overview that points to `cli-and-cicd`.
- Added:
  - `concept-anatomy`: top-level keys; `bundle.name` required; `include`.
  - `concept-resources`: logical name vs display name; resource types.
  - `concept-variables`: declare and reference; no default means it must be supplied; lookup; complex.
  - `concept-substitutions`: `${bundle.target}` replaces `${bundle.environment}`, current_user, `${resources…id}`.
  - `concept-target-overrides` and `example-override`: merge semantics, matched on job_cluster_key / task_key.
  - `tf-merge`.
  - `mistake-runtime-vars`: variables resolve at deploy time; use job parameters for per-run values.
  - `mcq-target`: default target plus variable fallback, code-reading.
  - `flash-vars`.
- Removed: none.

### `cli-and-cicd` (new, replaces the `planned()` stub): 24 cards, 17 min
- What a CLI is; legacy pip CLI vs v0.218+; profiles in `.databrickscfg` and `--profile`; host matching.
- OAuth U2M / M2M / PAT; the service principal is defined and justified; `diagram-auth`.
- `tf-env-precedence`: environment variables beat `.databrickscfg`.
- `bundle init` templates; the VS Code extension uses the same templates; Databricks Connect gets a one-line pointer.
- Lifecycle commands: validate, plan, deploy, run `--only`, summary, open, destroy; `example-session`.
- `generate` and `deployment bind`/`unbind`.
- Development and production modes, presets precedence, `diagram-modes`, `mcq-modes`.
- Variable precedence (5 levels), `mcq-precedence`.
- CI shape with `diagram-ci`.
- `mistake-laptop-pat`, `mcq-ci-auth`.
- Other command groups: workspace, jobs, pipelines, clusters, fs, secrets, repos.
- `flash-precedence`.
- The recap points to Module 6 (Spark UI, tuning, troubleshooting).
- At 24 cards it is slightly over the 12–22 guide. Every card covers a bullet from the course-plan spec.

Module quiz pool: 11 checks.

## 2. Glossary candidates

| Term | Aliases | Definition | introducedIn | Source |
|---|---|---|---|---|
| Databricks CLI | `databricks` CLI, Databricks command-line interface | The `databricks` command-line tool. It wraps the Databricks REST API in command groups (`databricks <group> <command>`), including `bundle` for deploying bundles. Bundles need v0.218.0+; the pip `databricks-cli` package is the legacy CLI. | `cli-and-cicd` | https://docs.databricks.com/aws/en/dev-tools/cli/bundle-commands |
| service principal | service principals | A non-human identity in the Databricks account that is used for automation. It gets permissions and credentials like a user but belongs to no person. Recommended for CI/CD deployment and as a production job's `run_as`. | `cli-and-cicd` (also mentioned, not taught, in `asset-bundles` and `concept-per-user`). Module 7 `access-control` may also claim it. | https://docs.databricks.com/aws/en/jobs/privileges |
| deployment mode | `mode: development`, `mode: production`, development mode | A bundle target setting. `development` prefixes names `[dev <user>]`, pauses schedules and triggers, allows concurrent runs and cluster overrides, and drops the deployment lock. `production` checks the Git branch, forbids cluster overrides and pushes toward a service principal `run_as`. | `cli-and-cicd` | https://docs.databricks.com/aws/en/dev-tools/bundles/deployment-modes |
| OAuth M2M | OAuth machine-to-machine | Databricks authentication for unattended automation: a service principal's client ID and secret (`DATABRICKS_CLIENT_ID` / `DATABRICKS_CLIENT_SECRET`). | `cli-and-cicd` | https://docs.databricks.com/aws/en/dev-tools/auth/oauth-m2m |
| OAuth U2M | OAuth user-to-machine | Databricks authentication for a person: `databricks auth login` signs in through a browser and saves a profile with short-lived, auto-refreshed tokens. | `cli-and-cicd` | (stable) |
| Databricks GitHub App | | The recommended way to link GitHub to Git folders: an OAuth app that reaches only the repositories it is installed on. An org owner or repo admin installs it for organization repositories. | `git-folders` | https://docs.databricks.com/aws/en/repos/get-access-tokens-from-git-provider |

Notes on existing entries:
- **`asset-bundle`**:
  - `introducedIn` lists `cicd-asset-bundles`, which looks like a stale or other-cert lesson id. Please check it.
  - Its `note` says "Being renamed"; per the verify file the rename has happened.
  - Consider making "Declarative Automation Bundle" the main `term` and moving the old name to `aliases`.
- **`git-folder`**: still accurate.

## 3. Transcript items left out deliberately
- **Git fundamentals** (DVCS, Linus Torvalds, commit/tree/remote/fetch/staging definitions): Git is assumed knowledge per CLAUDE.md.
- **"Fork, star, watch" and "issues, PRs" as Git folder features** (part 3 table): wrong. They are taught as a mistake card (`mistake-provider-features`), and the comparison is taught with what Git folders actually do.
- **SageMaker / JupyterLab demo** details: lab trivia. Only the local-Jupyter-with-Git side of the comparison is kept.
- **Databricks Connect internals** (Spark Connect, unresolved logical plans, IDE list): these belong to Module 1 `workspace-notebooks` per the course plan. Here they get a one-line mention in `concept-init`.
- **VS Code profile walkthrough** (host URL without trailing slash, project naming rules): UI trivia. Profiles, auth types and the `default-python` template are taught.
- **Git folder limits** (1 GB branch, 10 MB file view, 20k assets) and the **web-terminal Git CLI** (Public Preview): left out as edge-case trivia that is not exam-relevant.

## 4. Facts not in the verify files
- **Verified and appended** to `verify-jobs-cicd-optimization.md` under "## Added by cicd author":
  - Settings → Linked accounts.
  - GitHub App installation scope and who installs it.
  - "Databricks recommends OAuth instead of PATs".
  - What `databricks configure` does.
  - `DATABRICKS_TOKEN`.
- **Stated from knowledge (stable, low risk):**
  - `databricks auth login --host`, `databricks auth profiles`, `--profile`/`-p`.
  - Install via Homebrew/WinGet/script; legacy pip CLI ≤ 0.18.
  - `databricks/setup-cli` GitHub Action.
  - `bundle destroy` / `summary` / `open` behaviour; `deployment bind` keeping the object's ID and run history.
  - `workspace export-dir`, `fs cp` to `dbfs:/Volumes/...`, `repos` group.
  - Commit & push is a single dialog step.
  - The example `spark_version` string.
  - If any of these must be cited, they are the ones to verify.
- **The "deployment lock"** is described only as "stops two deployments to the same target at once". Its default state is not stated beyond "development mode disables it".
