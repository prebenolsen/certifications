# Author report — Module 4 `orchestration` (Lakeflow Jobs)

Date: 2026-12-12. All five lessons are `complete`. `tsc`, `eslint` and `npm run validate` are clean for these files, with no warnings. Totals: 98 cards and 21 quiz checks (mcq + truefalse).

## 1. Per lesson

### `jobs-tasks-dag` (revised): 20 cards, 14 min
- Kept every id: `hook`, `analogy-recipe`, `concept-tasks`, `concept-dag`, `diagram-dag`, `mistake-onenotebook`, `mcq-dag`, `flash-dag`, `recap`.
- Added:
  - `concept-job`: what a job, job run and task run are; the old names (Workflows, Databricks Jobs); the Jobs & Pipelines UI; the notebook **Schedule** button.
  - `concept-task-catalog`: the full task-type list from the verify file.
  - `example-job-json`: `task_key`, `depends_on`, `job_cluster_key`, and a SQL task file.
  - `concept-compute`: serverless jobs compute as the default, classic jobs compute, all-purpose compute (not recommended), SQL warehouse, pipeline compute.
  - `concept-shared-cluster`, `diagram-compute`, `tf-shared-cluster`: a shared job cluster is scoped to one run.
  - `mcq-compute`.
  - `concept-run-as`: Owner vs Run as, service principal, the Service Principal User role, group Run as, job permission levels.
  - `mistake-run-as-person`, `tf-owner-runas`.
- Changed:
  - `concept-tasks` now covers the four exam task types precisely: SQL sub-types query/file/alert, serverless or pro warehouse, published dashboard, and a pipeline task only triggering an update.
  - `mcq-dag` now uses the **Upstream failed** status and points to repair.

### `job-parameters` (new): 19 cards, 13 min
- Job vs task parameters, with push-down, job-wins precedence, Run now with different parameters, and override on repair. Includes a compare diagram.
- How each task type reads parameters: widgets for notebooks, argv/argparse for Python scripts, kwargs for wheels, an explicit `{{job.parameters.x}}` for JSON-array tasks. Values arrive as strings.
- Widget example using `replaceWhere`.
- Dynamic value references, plus a mistake card mapping every deprecated `{{run_id}}`-style form to its replacement.
- Task values: `set`, `get`, `debugValue`, the 48 KiB limit, Python only, the reference form preferred. Includes a worked example feeding If/else.
- Sticky-note analogy: task value vs table. Mistake card: passing a DataFrame between tasks.
- `%run` vs `dbutils.notebook.run`, with a concept card and a compare diagram.
- Checks: 3 MCQs (reference choice, task values into If/else, a NameError code-reading question) and 1 true/false on precedence.

### `control-flow` (revised): 21 cards, 15 min
- Kept every id: `hook`, `concept-retries`, `concept-branching`, `concept-loops`, `diagram-controlflow`, `mistake-retry-everything`, `mcq-controlflow`, `tf-idempotent`, `recap`.
- Added:
  - `concept-timeout`: Warning vs Timeout; the timeout applies to each attempt; job-level timeouts.
  - `mcq-timeout`: 3 attempts × 30 min ≈ 90 min.
  - `concept-runif`: the six options.
  - `diagram-runif`: Upstream failed vs Excluded.
  - `concept-statuses`: leaf tasks decide the run outcome; Succeeded with failures; exclusion cascades.
  - `mcq-runif`: At least one failed.
  - `example-ifelse` and `tf-string-compare`: `==`/`!=` compare strings, the other operators compare numbers.
  - `example-foreach`: a task value list, concurrency 4, `{{input}}`.
  - `concept-run-job`: parameters, no cycles, at most 3 nesting levels.
  - `concept-repair`: brief, with a pointer to monitoring.
  - `flash-runif`.
- Changed:
  - Retries now state the exact defaults: no retries except on serverless, the interval in ms measured from the start of the failed attempt, and retry on timeout off by default.
  - Branching is now If/else only; Run if moved to its own card.
  - For each now covers inputs, `{{input}}`, default concurrency 1, and exactly one nested task.
  - `mcq-controlflow` now names Run if **All done** and gives a None-failed distractor.
- Removed the old claim that each For each iteration is "individually retryable". It is unverified, and the docs say iterations cannot be repaired individually.

### `triggers-scheduling` (revised): 19 cards, 13 min
- Kept every id: `hook`, `concept-scheduled`, `concept-datadriven`, `diagram-triggers`, `mistake-poll`, `mcq-triggers`, `flash-triggers`, `recap`.
- Added:
  - `concept-trigger-menu`: manual/API, the trigger types, one trigger per job (with the Beta caveat), model update and job completion triggers (Beta).
  - `concept-pause`: Active vs Paused, CAN MANAGE, and the link to bundle dev mode.
  - `example-quartz` and `tf-cron`: Quartz vs Unix cron.
  - `concept-file-arrival`: UC volume or external location, READ, roughly 1-minute checks, new files only, no wildcards, the 50-job and 10,000-file limits without file events, and pairing with Auto Loader.
  - `concept-trigger-settings`: cooldown vs debounce.
  - `concept-table-update`: any/all, 25 tables, more than 10 needs file events, the privileges required, `updated_tables`.
  - `concept-continuous`: no retry policies, backoff instead, no dependencies, pause to stop, Restart run, bounded triggers on serverless.
  - `concept-concurrency`: max concurrent runs defaults to 1; queueing (48 h) vs skipped.
  - `mcq-file-arrival`: debounce.
  - `mcq-continuous`.
- Changed:
  - `concept-scheduled` now covers simple vs advanced, the 10-second minimum, not for low latency, and DST/UTC.
  - `mcq-triggers` now uses the Section 4 "Choose between time‑based and data‑driven…" objective.
  - The recap now points to `job-notifications` instead of Module 5.

### `job-notifications` (new): 19 cards, 13 min
- Notification events, including that Succeeded with failures counts as Success, plus streaming backlog behaviour and muting skipped or canceled runs.
- Job-level vs task-level notifications; retried failures are not notified; mute until last retry; CAN MANAGE needed to edit.
- Destinations: email vs admin-configured Slack, Teams, PagerDuty and webhook; at most 3 per event. Includes a flow diagram.
- Warning vs Timeout, as a concept card and a compare diagram.
- Mistake card: sending alerts from try/except in code.
- SQL alerts: query + condition + schedule + warehouse + recipients; OK, TRIGGERED and ERROR states; repeat until OK; Notify on OK. Includes an example.
- Alert task and dashboard task inside the job.
- Databricks SQL visualizations; AI/BI dashboards (formerly Lakeview).
- Dashboard schedule: frequency, start time, time zone, cron, warehouse, PDF snapshot subscribers, the 100-subscriber limit, refresh-only schedules, Run now.
- Checks: 3 MCQs (Slack destination, alert as a task, dashboard task vs schedule), 1 true/false on retried notifications, and 1 flashcard.
- The recap points ahead to Module 5: Git folders, bundles and CI/CD.

### Objectives used (verbatim, keeping the guide's U+2011 hyphens via `‑`)
- Section 4: all four bullets. The fourth, "Choose between time‑based and data‑driven triggers based on data availability and pipeline dependencies.", keeps its trailing period.
- Section 6, "Use the Lakeflow Jobs UI to monitor pipeline health …", is used for `job-notifications/mcq-notification`.
- The old `jobs-tasks-dag` and `control-flow` objectives had a trailing period and an ASCII hyphen that are not in the guide. Both are fixed.

## 2. Glossary candidates

| Term | Aliases | Definition | introducedIn | Source |
|---|---|---|---|---|
| service principal | SP | A non-human identity for automation (jobs, CI/CD). It holds permissions like a user but belongs to no person. Recommended as a production job's Run as. | `jobs-tasks-dag` (Module 7 `access-control` also covers it) | https://docs.databricks.com/aws/en/jobs/privileges |
| Run as | run-as identity | The identity whose permissions a job's tasks use. It is a separate setting from the job owner. | `jobs-tasks-dag` | same |
| job cluster | classic jobs compute, shared job cluster | Classic compute defined in a job and created and terminated with the run. Tasks share one through `job_cluster_key`, scoped to a single run. | `jobs-tasks-dag` | https://docs.databricks.com/aws/en/jobs/compute |
| serverless jobs compute | — | Databricks-managed compute for job tasks. It is the default for supported tasks in UC and serverless-enabled workspaces. | `jobs-tasks-dag` | same |
| task values | `dbutils.jobs.taskValues` | Small JSON values (≤ 48 KiB) that a task sets for downstream tasks, read as `{{tasks.<task>.values.<key>}}`. | `job-parameters` | https://docs.databricks.com/aws/en/jobs/task-values |
| dynamic value reference | `{{job.run_id}}` etc. | `{{…}}` placeholders in job or task settings, resolved at run time, e.g. `{{job.start_time.iso_date}}`. | `job-parameters` | https://docs.databricks.com/aws/en/jobs/dynamic-value-references |
| job parameter | — | A job-level key/value pushed down to all tasks. It overrides a task parameter with the same key and can be overridden per run. | `job-parameters` | https://docs.databricks.com/aws/en/jobs/job-parameters |
| dbutils | Databricks Utilities | Object pre-loaded in notebooks for files, widgets, secrets, notebook calls and task values. | **Not here.** `job-parameters` only glosses it. `workspace-notebooks` should own it. | — |
| widget | `dbutils.widgets` | A notebook input field. Job parameters arrive in notebooks as widgets. | `job-parameters` (or `workspace-notebooks` if it teaches widgets) | — |
| Run if | run-if dependency | A task setting that decides which upstream outcomes let the task run. It has six options; unmet failure-conditions mark the task Excluded. | `control-flow` | https://docs.databricks.com/aws/en/jobs/run-if |
| If/else condition task | condition task | A task that compares two operands and routes the run down a true or false branch. | `control-flow` | https://docs.databricks.com/aws/en/jobs/if-else |
| For each task | for-each | A task that runs one nested task once per input item, with configurable concurrency. | `control-flow` | https://docs.databricks.com/aws/en/jobs/for-each |
| Run Job task | — | A task that triggers another job in the workspace. | `control-flow` | https://docs.databricks.com/aws/en/jobs/run-job |
| repair run | — | Reruns only the unsuccessful tasks of a job run and their dependents, using current settings. | `control-flow` (also `monitoring-jobs`) | https://docs.databricks.com/aws/en/jobs/repair-job-failures |
| file arrival trigger | — | Starts a job when new files land in a UC volume or external location. | `triggers-scheduling` | https://docs.databricks.com/aws/en/jobs/file-arrival-triggers |
| table update trigger | — | Starts a job when any or all of up to 25 watched UC tables are updated. | `triggers-scheduling` | https://docs.databricks.com/aws/en/jobs/trigger-table-update |
| continuous job | continuous trigger | A job that keeps exactly one run active and restarts it automatically. It allows no retry policies or dependencies. | `triggers-scheduling` | https://docs.databricks.com/aws/en/jobs/continuous |
| Quartz cron | — | The cron dialect used by job, alert and dashboard schedules. It has six or seven fields, starting with seconds, and uses `?`. | `triggers-scheduling` | https://docs.databricks.com/aws/en/jobs/scheduled |
| notification destination | system destination | An admin-configured Slack, Teams, PagerDuty or webhook target that jobs, alerts and dashboards can notify. | `job-notifications` | https://docs.databricks.com/aws/en/jobs/notifications |
| SQL alert | Databricks SQL alert | A scheduled query plus a condition that notifies recipients when it is met. States are OK, TRIGGERED and ERROR. | `job-notifications` | https://docs.databricks.com/aws/en/sql/user/alerts/ |
| AI/BI dashboard | Lakeview (former) | Already in the glossary. `job-notifications` glosses it; add it to `introducedIn` only if no earlier DE lesson teaches it. | — | — |

## 3. Transcript items deliberately left out or relocated
- Part 2, "only one trigger per job": taught as the classic and exam model, with the current Beta (up to 5 triggers, continuous never combined) stated in the same card.
- Part 2, "file arrival is for file archival": this was the instructor's misreading and was not repeated.
- Part 6, 5-field Unix cron `30 2 * * *`: corrected to Quartz cron, and used as the true/false trap.
- Part 6, monitoring:
  - The matrix view, the run-history UI and the Assistant's "Diagnose error" belong to Module 6's `monitoring-jobs`.
  - Repair run is taught here only as a control-flow and rerun mechanism, with a pointer to monitoring.
- Part 6, "tasks pass outputs using task parameters (task values)": the conflation is untangled. Parameters are inputs; task values are outputs.
- Part 2, "Metric thresholds (instructor didn't explain)": now explained, covering Warning vs Timeout and streaming backlog.
- Lab-only details, such as a serverless job taking 6–7 minutes in his test: omitted as not exam facts.

## 4. Unverified facts and how they were handled
- **Status of tasks on the If/else branch not taken.** The docs do not name it. The lessons say "excluded", which is consistent with the Run if exclusion rules and the status list. This is noted in the verify file with ❓.
- **Queueing off → run "Skipped".** The verify file marks this ❓ (common knowledge, consistent with the Skipped run status). It is stated in `concept-concurrency`.
- **For each concurrency maximum and iteration-level retries.** Not stated in the docs, so no maximum is given and the "individually retryable" claim was removed.
- **SQL task parameter syntax** (`:param` vs `{{param}}`). Not verified, so it is omitted.
- **Power BI task semantics.** Not verified; the task is listed by name only.
- **Visualization chart types** (bar, line, area, pie, scatter, counter, table, map) and **"formerly Lakeview"**. These are stable product knowledge and were not re-fetched.
- **New verified facts** were added to `verify-jobs-cicd-optimization.md` under "## Added by orchestration author", with URLs. They cover:
  - multiple triggers (Beta)
  - Run if exclusion rules
  - If/else true/false dependencies
  - the Run Job task
  - SQL task sub-types and warehouse types
  - the dashboard task
  - SQL alerts (states, Notify on OK, repeat until OK)
  - dashboard schedules and subscriptions
