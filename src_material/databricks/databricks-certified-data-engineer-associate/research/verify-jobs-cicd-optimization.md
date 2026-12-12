# Verification: Lakeflow Jobs, CI/CD, Optimization

Checked against live docs.databricks.com (AWS) on 2026-12-12. Flags: ✅ confirmed · ⚠️ changed vs common (2024-era) belief · ❓ could not verify on official docs.

---

## Lakeflow Jobs

### 1. Task types ⚠️
Current UI list (https://docs.databricks.com/aws/en/jobs/configure-task):
- Notebook, Visual data prep, Lakeflow Integrations (Beta), Clean Room notebook
- Python script, Python wheel, SQL, JAR, Spark Submit
- Pipeline, Database Table Sync pipeline, Ingestion pipeline
- SQL Alert (Public Preview), Dashboard, Power BI
- dbt, dbt platform (Public Preview)
- Run Job, Genie Code, AI Function tasks (Beta)
- If/else, For each
- Notes: **Power BI is a task type now.** SQL alerts are a separate "SQL Alert" task. Spark Submit still exists but runs **only on classic jobs compute** (https://docs.databricks.com/aws/en/jobs/compute).

### 2. Compute for tasks ✅ (with naming change ⚠️)
Source: https://docs.databricks.com/aws/en/jobs/compute
- **Serverless jobs compute.** Docs call it "the default for supported tasks when the workspace uses Unity Catalog and serverless compute for jobs." Recommended for notebook, Python script, wheel, JAR and dbt CLI tasks.
- **Classic jobs compute** (the old "job cluster"). It is defined in the job and uses the same settings as all-purpose compute.
- **Shared job compute.** One job compute resource is used by several tasks; in the API, tasks share it through `job_cluster_key`. "A shared job cluster is scoped to a single job run and cannot be used by other jobs or runs of the same job." It starts with the first task that uses it and terminates after the last one. Libraries cannot be declared in a shared job cluster configuration.
- **Classic all-purpose compute** is allowed: "Databricks does not recommend this configuration for production jobs."
- **SQL warehouses** (serverless recommended, pro supported) run SQL tasks and dbt tasks.
- **Pipeline tasks** use serverless or classic pipeline compute.
- Serverless + continuous mode works only with bounded streaming triggers ("supported only with bounded Structured Streaming triggers such as Trigger.AvailableNow").

### 3. Retries, timeouts, Run if ✅
- **Retries.** Set in the task's **Retries** setting. "For most configurations, the default setting does not retry any tasks on task failure." Serverless jobs auto-optimize retries by default. The retry interval is measured "between the start of the failed run and the subsequent retry run." (https://docs.databricks.com/aws/en/jobs/configure-task)
  - API fields: `max_retries`, `min_retry_interval_millis` and `retry_on_timeout`. By default retries start immediately. Airflow docs say `max_retries: -1` means retry indefinitely. ❓ That -1 behaviour was not confirmed on the Databricks API page. (https://docs.databricks.com/aws/en/reference/jobs-2.0-api)
  - Continuous jobs: "You cannot use retry policies in a continuous job". They use exponential backoff instead (see Q7).
- **Task timeout** sits under *Metric thresholds* → Run duration → **Timeout**. "If the task does not complete in this time, Databricks sets its status to 'Timed Out'." "If you configure both Timeout and Retries, the timeout applies to each retry."
- **Duration warning:** the **Warning** field sets an "expected completion time". Going past it fires an event that notifications can use.
- **Job-level timeout and Warning** are set in Job details, with the same "Timed Out" semantics. (https://docs.databricks.com/aws/en/jobs/advanced)
- **Run if** options (https://docs.databricks.com/aws/en/jobs/run-if):
  1. **All succeeded** (default). If the condition is not met, the task is marked `Upstream failed`.
  2. **At least one succeeded** → `Upstream failed`.
  3. **None failed**: "None of the dependencies failed, and at least one dependency was run" → `Upstream failed`.
  4. **All done**: runs "regardless of the status of the dependent runs".
  5. **At least one failed** → if not met, `Excluded`.
  6. **All failed** → if not met, `Excluded`.

### 4. If/else condition ✅
Source: https://docs.databricks.com/aws/en/jobs/if-else
- Operators: `==`, `!=`, `>`, `>=`, `<`, `<=`.
- **`==` and `!=` compare strings; the others compare numbers.** So `12.0 == 12` is false, while `12.0 >= 12` is true. A boolean task value becomes `"true"` or `"false"`.
- Operands can be literals, job parameters (`{{job.parameters.<name>}}`), task parameters, task values (`{{tasks.<task>.values.<key>}}`) or other dynamic value references.
- Task values used here must be numeric, string or boolean.

### 5. For each ✅ / ❓
Source: https://docs.databricks.com/aws/en/jobs/for-each
- **Inputs** accept three things:
  - a JSON array, e.g. `[{"table":"sales"},{"table":"orders"}]`
  - a task value reference, `{{tasks.<t>.values.<v>}}`
  - a job parameter, `{{job.parameters.<name>}}`
- The **Inputs** text box is limited to 5,000 characters. Values passed in through task values can be up to 48 KB.
- Inside the nested task, the current item is `{{input}}` or `{{input.<key>}}`.
- **Concurrency** defaults to 1. ❓ The docs state no maximum. A 2024 Databricks blog says up to 100 (https://www.databricks.com/blog/streamlining-repetitive-tasks-databricks-workflows). ❓ The docs also state no maximum number of iterations.
- **Exactly one nested task**, of any type except another For each.
- Downstream tasks depend on the For each task, not on the nested task. Individual iterations cannot be repaired.
- Workspace limit: 750 parent tasks (Run Job plus For each) running at the same time, and 2,000 tasks running at the same time. Max 1,000 tasks per job; more than 100 tasks needs API 2.2. (https://docs.databricks.com/aws/en/resources/limits, https://docs.databricks.com/aws/en/jobs/large-jobs)

### 6. Parameters, dynamic value references, task values ✅
- **Job parameters vs task parameters** (https://docs.databricks.com/aws/en/jobs/job-parameters):
  - Job parameters are job-level key-value pairs. Keys may contain only `_ - .` and alphanumerics. A value can be any JSON, including arrays.
  - They are pushed down automatically to tasks that take key-value parameters. "If a job parameter and a task parameter share a key, the job parameter takes precedence."
  - Tasks that take JSON-array parameters must reference them explicitly with `{{job.parameters.<name>}}`.
  - Job parameters can be overridden at **Run now with different parameters** and when you repair a run.
- **Reading parameters in code** (https://docs.databricks.com/aws/en/jobs/parameter-use):
  - Notebook: `dbutils.widgets.get("name")`.
  - Python script: positional arguments or `argparse`.
  - Wheel: keyword arguments (positional if a JSON array is used).
- **Dynamic value references** (https://docs.databricks.com/aws/en/jobs/dynamic-value-references):
  - Job: `{{job.id}}`, `{{job.name}}`, `{{job.run_id}}`, `{{job.repair_count}}`, `{{job.start_time.<arg>}}`, `{{job.parameters.<name>}}`
  - Trigger: `{{job.trigger.type}}`, `{{job.trigger.file_arrival.location}}`, `{{job.trigger.table_update.updated_tables}}`, `{{job.trigger.time.<arg>}}`
  - Current task: `{{task.name}}`, `{{task.run_id}}`, `{{task.execution_count}}`, `{{task.notebook_path}}`
  - Upstream task: `{{tasks.<task>.run_id}}`, `.result_state`, `.error_code`, `.execution_count`, `.values.<key>`
  - SQL task output: `{{tasks.<task>.output.rows}}`, `.output.first_row.<col>`
  - Workspace: `{{workspace.id}}`, `{{workspace.url}}`
  - Backfill: `{{backfill.iso_date}}` and related
  - Time arguments: `iso_weekday`, `is_weekday`, `iso_date`, `iso_datetime`, `year`, `month`, `day`, `hour`, `minute`, `second`, `timestamp_ms`. Example: `{{job.start_time.iso_date}}`.
  - **Deprecated** syntax and its replacement:
    - `{{job_id}}` → `{{job.id}}`
    - `{{run_id}}` → `{{task.run_id}}`
    - `{{parent_run_id}}` → `{{job.run_id}}`
    - `{{start_date}}` / `{{start_time}}` → `{{job.start_time.<arg>}}`
    - `{{task_retry_count}}` → `{{task.execution_count}}`
    - `{{task_key}}` → `{{task.name}}`
- **Task values** (https://docs.databricks.com/aws/en/jobs/task-values):
  - Set: `dbutils.jobs.taskValues.set(key="k", value=v)`. The value must be JSON-serializable, and its JSON form is limited to 48 KiB.
  - Get: `dbutils.jobs.taskValues.get(taskKey="t", key="k", default=..., debugValue=...)`.
    - `debugValue` is what you get when the notebook runs outside a job.
    - "Databricks does not recommend setting default values."
  - Python only.
  - The docs prefer the `{{tasks.<task>.values.<key>}}` reference over calling `get()`.

### 7. Triggers ✅ / ⚠️
- **Scheduled** (https://docs.databricks.com/aws/en/jobs/scheduled):
  - Two kinds. **Simple** is an interval, and you cannot set the time of the first run. **Advanced** sets period, start time and time zone, with optional "Show Cron Syntax" (**Quartz cron**).
  - Time zone: a DST zone can skip or delay hourly runs, so use UTC for absolute intervals.
  - "Databricks enforces a minimum interval of 10 seconds between subsequent runs."
  - "The job scheduler is not intended for low-latency jobs."
  - A trigger can be paused or resumed (needs CAN MANAGE, https://docs.databricks.com/aws/en/jobs/privileges).
- **File arrival** (https://docs.databricks.com/aws/en/jobs/file-arrival-triggers):
  - Requires Unity Catalog. The location must be a **UC volume or external location**.
  - Needs `READ` on the location and CAN MANAGE on the job. Enabling **file events** on the external location is recommended.
  - Makes a "best effort to check for new files every minute".
  - Without file events: at most **50 jobs per workspace** with such triggers, and at most **10,000 files** in the monitored location (or subpath). With file events: no file limit.
  - Only *new* files trigger a run; overwriting a file of the same name does not. No wildcards in the path.
  - Advanced settings (either or both):
    - **Minimum time between triggers in seconds** is a cooldown.
    - **Wait after last change in seconds** is a debounce; each new file resets the timer.
- **Table update** (https://docs.databricks.com/aws/en/jobs/trigger-table-update):
  - Watches UC Delta and Iceberg managed tables, Delta-backed external tables, MVs, streaming tables, and views or metric views built on those.
  - With several tables, start a run when **any** table updates or only when **all** have.
  - Run as principal needs `SELECT`, `USE CATALOG` and `USE SCHEMA`.
  - Watches up to **25 tables**; "File events are required for a trigger to monitor more than 10 tables."
  - Same two advanced settings. **Minimum time between triggers** is measured "after a previous run completes". If both are set, the minimum interval applies first, then the wait.
- **Continuous** (https://docs.databricks.com/aws/en/jobs/continuous):
  - "There can be only one running instance of a continuous job." The next run starts in under 60 s.
  - **No retry policies.** Instead, failed tasks retry with exponential backoff, up to 3 times for a single-task job. The run is then cancelled and a new run starts. Job-level backoff has no retry limit.
  - "You cannot use task dependencies with a continuous job."
  - Stop it with Pause/Resume. Use **Restart run** to pick up a new config.
- **Manual / API:** Run now, Run now with different parameters, the `jobs run-now` API, or a Run Job task.
- **Overlapping runs** (https://docs.databricks.com/aws/en/jobs/advanced):
  - "By default, the maximum concurrent runs for all new jobs is 1."
  - **Queueing** is enabled by default for jobs created in the UI after 15 Apr 2024. Queued runs wait up to **48 hours**.
  - A run queues when any of these limits is hit: the workspace limit on concurrent active runs, the workspace limit on concurrent Run Job tasks, or the job's `max_concurrent_runs`.
  - ❓ With queueing **off**, the extra run is skipped. This is common knowledge, but the page does not state it.

### 8. Notifications ✅
Source: https://docs.databricks.com/aws/en/jobs/notifications
- Notifications go to email or **system destinations**: Slack, Microsoft Teams, PagerDuty and HTTP webhooks. An admin must configure system destinations first.
- Events: **Start**, **Success**, **Failure**, **Duration warning** (needs an expected-duration threshold), **Streaming backlog** (not for pipeline tasks), and maintenance start/complete for continuous jobs.
- "Succeeded with failures" counts as Success.
- They can be set at job or task level. Job-level notifications are not sent for retried task failures. A task can use "Mute notifications until the last retry". A job can mute skipped or canceled runs.
- Max **3 system destinations per event type** per job or task.
- Streaming backlog alerts fire on the 10-minute average backlog and repeat every 30 minutes.
- Editing notifications requires CAN MANAGE or IS OWNER.

### 9. Run as / owner ✅ (⚠️ group run-as)
Source: https://docs.databricks.com/aws/en/jobs/privileges
- By default the job's creator is both owner and Run as. "Databricks recommends changing the Run as user to a service principal."
- You can set Run as to yourself, or to a service principal you hold the **Service Principal User** role on. ⚠️ It can now also be an **account group** assigned to the workspace, but not `admins`, `users` or `account users`.
- Changing Run as needs CAN MANAGE or IS OWNER.
- "Exactly one job owner must be assigned." The owner can be a user or a service principal, **not a group**. Only workspace admins can change the owner.
- Permission levels:
  - **CAN VIEW**
  - **CAN MANAGE RUN**
  - **CAN EDIT** (Beta). It cannot change Run as, delete the job or manage permissions.
  - **CAN MANAGE**
  - **IS OWNER**

### 10. Monitoring, repair, system tables ✅
- **Runs tab** (https://docs.databricks.com/aws/en/jobs/monitor):
  - Each job's Runs tab has a **matrix view** and a **list view**.
  - Matrix colours: green = success, red = unsuccessful, pink = skipped, yellow = waiting for retry, grey = pending/canceled/timed out.
  - **Jobs & Pipelines → Runs** tab: runs across all jobs and pipelines for the last **60 days**. Filters: name, run status, run ID, error code, run as, time. It also shows a "Top 5 error types" table.
  - Run history is retained for 60 days, so export what you need to keep (notebook runs: "Export to HTML").
- **Run statuses:**
  - Runs: Queued, Pending, Running, Skipped, Succeeded, **Succeeded with failures**, Failed, Timed Out, Canceling, Canceled.
  - Tasks can also be: Upstream failed, Excluded (from run-if), Disabled, Waiting for retry.
  - The run outcome is decided by its **leaf tasks**: if upstream tasks failed but the leaves succeeded, the run is "Succeeded with failures".
- **Repair run** (https://docs.databricks.com/aws/en/jobs/repair-job-failures):
  - Reruns "only unsuccessful tasks and their dependent tasks". That covers failed, canceled, and skipped/upstream-failed tasks.
  - You can override parameters. Tasks rerun with the *current* settings, so you can fix the code or cluster config first. The task graph cannot change.
  - Only for jobs with **2 or more tasks**; for a single task, use Run now.
  - Individual For-each iterations cannot be repaired. Each task reruns from the start, so make writes idempotent.
- **System tables** live in schema `system.lakeflow` (formerly `system.workflow`):
  - `system.lakeflow.jobs` and `job_tasks`: SCD2 definitions.
  - `job_run_timeline` (hourly slices) and `job_task_run_timeline`.
  - `pipelines` and `pipeline_update_timeline`.
  - Retention is 395 days; tables are regional. Join with `system.billing.usage` to get cost.
  - Source: https://docs.databricks.com/aws/en/admin/system-tables/jobs

---

## CI/CD

### 11. Bundles: name, top-level keys, resources ⚠️
- **The product is now named "Declarative Automation Bundles"**, "formerly known as Databricks Asset Bundles". The docs shorten it to "bundles". (https://docs.databricks.com/aws/en/dev-tools/bundles/) The rename date is not stated. Exam material and the CLI (`databricks bundle`) may still say DABs, so teach both names.
- **Top-level keys** (https://docs.databricks.com/aws/en/dev-tools/bundles/reference):
  - `artifacts`, `bundle` (required; `bundle.name` required), `experimental`, `include`, `permissions`, `presets`, `python`, `resources`, `run_as`, `scripts`, `sync`, `targets`, `variables`, `workspace`.
- **Resource types**: the list has grown large. Core ones for a DE learner:
  - `jobs`, `pipelines`, `dashboards`, `schemas`, `volumes`, `catalogs`, `clusters`, `sql_warehouses`, `apps`, `alerts`
  - `model_serving_endpoints`, `registered_models`, `experiments`, `quality_monitors`, `secret_scopes`, `external_locations`
  - Also Lakebase/postgres_*, vector_search_* and genie_spaces.
  - Source: https://docs.databricks.com/aws/en/dev-tools/bundles/resources

### 12. Deployment modes ✅
Source: https://docs.databricks.com/aws/en/dev-tools/bundles/deployment-modes
- **`mode: development`** does the following:
  - Prefixes resource names with `[dev ${workspace.current_user.short_name}]` and adds a `dev` tag.
  - Sets pipelines to `development: true`.
  - **Pauses all schedules and triggers**. A job can be unpaused with `pause_status: UNPAUSED`.
  - **Enables concurrent runs** on all jobs.
  - Allows a `--cluster-id` or `cluster_id` override.
  - **Disables the deployment lock**.
- **`mode: production`** does the following:
  - Requires pipelines to be `development: false`.
  - Checks that the current Git branch matches the target's `git.branch`; `--force` bypasses this.
  - Forbids cluster overrides.
  - If `run_as` is not a service principal, validates two things: that `artifact_path`, `file_path`, `root_path` and `state_path` are not overridden to a specific user, and that `run_as` and `permissions` are specified.
  - Databricks recommends a service principal as `run_as`.
- **Presets** (`targets.<t>.presets`):
  - Keys: `name_prefix`, `pipelines_development`, `trigger_pause_status`, `jobs_max_concurrent_runs`, `tags`, `artifacts_dynamic_version`, and `source_linked_deployment` (deprecated).
  - Order of precedence: resource settings override presets, and presets override mode defaults.

### 13. Variables ✅
Source: https://docs.databricks.com/aws/en/dev-tools/bundles/variables
- **Declaring:** `variables: <name>: {description, default, type: complex, lookup}`.
  - `complex` is the only valid `type`.
  - A variable with no default must be supplied at deploy time.
- **Referencing:** `${var.<name>}`.
- **Precedence, exactly as documented** (first source with a value wins):
  1. `--var="<key>=<value>"` on the bundle command
  2. environment variables starting with `BUNDLE_VAR_` (e.g. `BUNDLE_VAR_my_var`)
  3. `.databricks/bundle/<target>/variable-overrides.json`
  4. `variables` mappings under `targets`
  5. the top-level `default`
- **Lookup types:** `alert`, `cluster_policy`, `cluster`, `dashboard`, `instance_pool`, `job`, `metastore`, `notification_destination`, `pipeline`, `query`, `service_principal`, `warehouse`. A lookup fails on zero matches or on more than one.
- **Substitutions:**
  - `${bundle.name}`, `${bundle.target}` (replaces `${bundle.environment}`)
  - `${workspace.host}`, `${workspace.current_user.userName}`, `${workspace.current_user.short_name}`, `${workspace.file_path}`, `${workspace.root_path}`
  - `${resources.jobs.<name>.id}`
- Bundle variables "are resolved at deployment time, not run time". Use job parameters for values that change per run.

### 14. Target overrides ✅
Source: https://docs.databricks.com/aws/en/dev-tools/bundles/settings and https://docs.databricks.com/aws/en/dev-tools/bundles/reference
- Top-level `bundle`, `artifacts`, `workspace`, `permissions` and `resources` are defaults that a target can override. Settings are merged, and anything the target does not override falls back to the top level. This is how a target changes something like a cluster size.
- Keys allowed under a target: `artifacts`, `bundle`, `cluster_id`, `compute_id` (deprecated), `default`, `git`, `mode`, `permissions`, `presets`, `resources`, `run_as`, `sync`, `variables`, `workspace`.
- `default: true`: "One and only one of these targets can be set". Without `-t`, commands use the default target.
- `workspace.host` makes the CLI find a matching profile in `.databrickscfg`. If several profiles match, pass `--profile`.
- The default `workspace.root_path` is `/Workspace/Users/${workspace.current_user.userName}/.bundle/${bundle.name}/${bundle.target}`.

### 15. CLI ✅ / ⚠️
- **`bundle init` templates** (https://docs.databricks.com/aws/en/dev-tools/bundles/templates):
  - `default-minimal`
  - `default-python` (a job plus an ETL pipeline; needs `uv`)
  - `default-scala`
  - `default-sql`
  - `dbt-sql`
  - `mlops-stacks`
  - `pydabs` (bundle config written in Python)
  - ❓ No `lakeflow-pipelines` template is listed.
- **`databricks bundle` subcommands** (https://docs.databricks.com/aws/en/dev-tools/cli/bundle-commands):
  - `init`, `validate`, `plan` (new: preview without deploying), `deploy -t <target>`, `run`, `destroy`, `summary`, `open`, `sync`, `schema`
  - `run` takes `--only <task_keys>`; a `+` prefix also runs upstream tasks and a `+` suffix runs downstream tasks.
  - `generate` (app, dashboard, Genie space, job, pipeline). For example, `bundle generate job --existing-job-id <id>`: "only jobs with notebook tasks are supported".
  - `deployment bind`, `unbind`, `migrate`
  - `bundle-deployments` (Beta)
  - Bundles need CLI v0.218.0 or later.
- **CI authentication** (https://docs.databricks.com/aws/en/dev-tools/auth/oauth-m2m):
  - OAuth M2M with a service principal: `DATABRICKS_HOST`, `DATABRICKS_CLIENT_ID`, `DATABRICKS_CLIENT_SECRET`.
  - The equivalent `~/.databrickscfg` profile has `host`, `client_id` and `client_secret`.
  - "Environment variables always take precedence over values in your .databrickscfg file."
  - Access tokens last 1 hour and are refreshed automatically.
- **Other command groups:** `databricks workspace`, `jobs`, `clusters`, `fs`, `secrets`, `repos`, `pipelines`. ❓ Not re-fetched; these are stable.

### 16. Git folders ✅ / ⚠️
- **Providers** (https://docs.databricks.com/aws/en/repos/git-folders-concepts):
  - GitHub (incl. Enterprise Cloud), Bitbucket Cloud, GitLab, Azure DevOps and AWS CodeCommit.
  - On-prem: GitHub Enterprise Server, Bitbucket Server/Data Center, GitLab Self-Managed and Azure DevOps Server.
- **UI operations** (https://docs.databricks.com/aws/en/repos/git-operations-with-repos):
  - Clone, pull, commit & push, create branch, switch branch.
  - **Merge**, **rebase** (force-pushes) and **resolve conflicts** (keep current/incoming, or abort).
  - **Reset**, equivalent to "hard reset plus a force push".
  - **Pull requests are not created in Databricks**; you create and merge them in the Git provider.
  - A Git CLI from the web terminal is in Public Preview.
- **Branch switch:** "Uncommitted changes on the current branch carry over" if they don't conflict. Assets missing from the new branch are removed and get new IDs and URLs when they come back.
- **Limits** (https://docs.databricks.com/aws/en/repos/limits):
  - No limit on repository size.
  - Working branch: **1 GB**.
  - Files over **10 MB** cannot be viewed in the UI.
  - Each Git operation gets 2 GB of memory and 4 GB of disk writes.
  - Keep total assets under 20,000.
  - Pull loses notebook state: outputs, comments, version history and widgets.
- **Credentials** (https://docs.databricks.com/aws/en/repos/get-access-tokens-from-git-provider):
  - GitHub: **Databricks GitHub App (recommended, OAuth 2.0)**, or a classic or fine-grained PAT.
  - GitLab and Azure DevOps: PAT.
  - Bitbucket Cloud: API token. App passwords are deprecated and "no longer work".
- **Recommendations** (https://docs.databricks.com/aws/en/repos/ci-cd-techniques-with-repos):
  - "each developer work on their own branch", with user-level folders as local checkouts.
  - Production Git folders "should be updated only by automation when PRs are merged", with run-only access for most users.
  - "Databricks recommends Declarative Automation Bundles to package and deploy CI/CD workflows."
- **Jobs from Git** (https://docs.databricks.com/aws/en/jobs/git):
  - Supported for notebook, Python script, SQL file and dbt tasks. Set exactly one of branch, tag or commit.
  - "Databricks takes a snapshot of the specified branch or commit, so that all tasks in that run use the same version of the code."
  - These tasks cannot write to workspace files.
  - "For staging and production jobs, configure tasks to reference a remote Git repository" rather than a Git folder.

---

## Optimization / Spark UI

### 17. Spark UI and query profile ✅ / ⚠️
- **Tabs** (Apache, https://spark.apache.org/docs/latest/web-ui.html): Jobs, Stages, Storage, Environment, Executors, SQL / DataFrame, and Structured Streaming (only when streaming runs). Also JDBC/ODBC Server.
- **Stage page:**
  - The **Summary Metrics** table shows Min / 25th percentile / Median / 75th percentile / Max per task metric: duration, GC time, shuffle read/write, spill, peak execution memory. ❓ These quantile column names are from the standard Spark UI and were not quoted on the fetched pages.
  - The Databricks skew rule: "If the Max duration exceeds the 75th percentile by 50% or more, the stage might have skew." (https://docs.databricks.com/aws/en/optimizations/spark-ui-guide/long-spark-stage-page)
- **Spill:** "Spill happens when Spark runs low on execution memory, which Spark uses for shuffles, joins, sorts, and aggregations."
  - **Spill (memory)** is "the size of the deserialized form of the shuffled data in memory".
  - **Spill (disk)** is "the size of the serialized form of the data on disk" (Apache).
  - Memory is normally larger than disk for the same spill.
- **Serverless:** "The Spark UI is not available." Use the **query profile** instead. (https://docs.databricks.com/aws/en/compute/serverless/limitations)
- **Query profile** (https://docs.databricks.com/aws/en/sql/user/queries/query-profile):
  - Shows an operator DAG with metrics: time, rows, memory peak, % pruned, IO.
  - Available for SQL warehouses (Query History → See query profile), notebooks on SQL warehouses or serverless ("See performance"), pipelines and jobs.
  - Not available for queries served from the query cache.

### 18. AQE and shuffle configs ✅ / ⚠️
Source: https://docs.databricks.com/aws/en/optimizations/aqe
- AQE "is enabled by default". The Databricks switch is `spark.databricks.optimizer.adaptive.enabled` (true); OSS Spark uses `spark.sql.adaptive.enabled`.
- **Four features:**
  1. Switch sort-merge join to broadcast hash join at runtime.
  2. Coalesce small post-shuffle partitions.
  3. Split skewed partitions in sort-merge and shuffle-hash joins.
  4. Detect and propagate empty relations.
- **Defaults:**

  | Config | Default |
  |---|---|
  | `spark.sql.adaptive.coalescePartitions.enabled` | true |
  | `spark.sql.adaptive.advisoryPartitionSizeInBytes` | 64MB |
  | `spark.sql.adaptive.coalescePartitions.minPartitionSize` | 1MB |
  | **`spark.databricks.adaptive.autoBroadcastJoinThreshold`** (runtime broadcast) | **30MB** |
  | `spark.sql.adaptive.skewJoin.enabled` | true |
  | `skewedPartitionFactor` | 5 |
  | `skewedPartitionThresholdInBytes` | 256MB |
  | **`spark.sql.shuffle.partitions`** on classic compute | **200** |

- Set `spark.sql.shuffle.partitions` to `auto` to enable auto-optimized shuffle.
- `spark.sql.autoBroadcastJoinThreshold`: the static, plan-time threshold, which is 10MB in OSS Spark. ❓ Not on the AQE page.
- `spark.default.parallelism`: the default partition count for RDD operations, equal to the total cores. ❓ Apache config docs, not fetched.
- **Serverless allows only these Spark configs** (https://docs.databricks.com/aws/en/spark/conf):
  - `spark.sql.shuffle.partitions` (default **`auto`**)
  - `spark.sql.session.timeZone`
  - `spark.sql.ansi.enabled` (default **true**)
  - `spark.sql.legacy.timeParserPolicy`
  - `spark.sql.files.maxPartitionBytes` (128 MB)
  - `spark.databricks.execution.timeout` (notebooks)

### 19. Disk cache vs Spark cache ✅
Source: https://docs.databricks.com/aws/en/optimizations/disk-cache
- **Disk cache** was "formerly referred to as the Delta cache and the DBIO cache". It was renamed because it is not part of the Delta protocol.
  - It automatically stores copies of remote **Parquet** files (which includes Delta tables) on workers' local SSDs, on first read.
  - It is on by default for supported instance types and uses at most half the SSD. It is toggled with `spark.databricks.io.cache.enabled`.
  - It automatically detects changed files and invalidates them, so data is never stale.
  - In SQL warehouses and DBR 14.2+, `CACHE SELECT` is ignored.
- **Spark cache** (`df.cache()` / `persist()`) is explicit and works on any DataFrame or RDD.
  - It stores in memory or on disk depending on storage level. It is evicted by LRU or `unpersist()`.
  - It does not track source changes.
  - Serverless: `cache()`/`persist()` work only on environment version 5+ with a Public Preview enabled. `CACHE TABLE` and `checkpoint()` are unsupported. (https://docs.databricks.com/aws/en/compute/serverless/limitations)

### 20. Cluster troubleshooting and libraries ✅ / ⚠️
- **Termination codes** appear in the compute **event log** as "Reason: CODE (TYPE)" (https://docs.databricks.com/aws/en/compute/troubleshooting/cluster-error-codes):
  - Capacity and quota: `CLOUD_PROVIDER_LAUNCH_FAILURE`, `AWS_INSUFFICIENT_INSTANCE_CAPACITY_FAILURE`, `AWS_RESOURCE_QUOTA_EXCEEDED`, `AWS_INSUFFICIENT_FREE_ADDRESSES_IN_SUBNET_FAILURE`, `SPOT_INSTANCE_TERMINATION`
  - Init scripts: `INIT_SCRIPT_FAILURE` (a cluster-scoped script "exited non-zero on any node") and `GLOBAL_INIT_SCRIPT_FAILURE`
  - Network: `INSTANCE_UNREACHABLE`, `NETWORK_CONFIGURATION_FAILURE`, `BOOTSTRAP_TIMEOUT_DUE_TO_MISCONFIG` (bootstrap over 700 s)
  - Spark: `SPARK_STARTUP_FAILURE` (driver not up within about 200 s, often from bad Spark conf or init scripts)
  - Runtime: `EOS_SPARK_IMAGE` (DBR version past end of support)
- **Init script logs** (https://docs.databricks.com/aws/en/init-scripts/logs):
  - With log delivery: `<log-path>/<cluster-id>/init_scripts`. Otherwise: `/databricks/init_scripts` on the node.
  - The event log shows `INIT_SCRIPTS_STARTED` and `INIT_SCRIPTS_FINISHED`.
  - Driver logs are on the compute's Driver logs tab.
- **Libraries** (https://docs.databricks.com/aws/en/libraries/):
  - **Compute-scoped** libraries apply to every notebook and job on the compute. Sources: PyPI, Maven, CRAN, workspace files, **UC volumes**, cloud object storage.
  - **Notebook-scoped** `%pip` is per session and "do[es] not persist". JARs cannot be notebook-scoped.
  - `requirements.txt` is supported on DBR 15.0+ (e.g. `%pip install -r /Workspace/.../requirements.txt`).
  - **DBFS:** "storing library files in the DBFS root is deprecated and disabled by default in Databricks Runtime 15.1 and above". Workspace *libraries* (the old library object) are deprecated, but workspace *files* are fine.
  - Recommendation: upload libraries to workspace files or UC volumes, or use package repositories. Use **standard access mode** (formerly "shared").
  - Serverless: no compute-scoped libraries and no init scripts. Use notebook-scoped libraries or a base environment.
  - "%pip commands do not automatically restart the Python process." Call `dbutils.library.restartPython()` to make updated packages visible. (https://docs.databricks.com/aws/en/libraries/notebooks-python-libraries)
  - Import precedence: Git-folder current directory > notebook-scoped > compute-scoped > DBR built-ins.

---

## Added by orchestration author

Checked 2026-12-12 against docs.databricks.com (AWS).

- **Number of triggers per job** ⚠️ (https://docs.databricks.com/aws/en/jobs/triggers): trigger types listed are scheduled, table update, file arrival, model update (Beta), job completion (Beta), continuous, and none (manual). "During the Multiple Triggers Beta, a job can have up to five triggers." "A continuous trigger cannot be combined with any other trigger." "Each trigger can be paused and resumed independently. Any currently active runs continue, but the trigger no longer starts new runs." The transcript's "one trigger per job" is the GA/classic behaviour; the lessons teach one trigger as the norm and name the Beta.
- **Run if notes** (https://docs.databricks.com/aws/en/jobs/run-if): "Excluded" upstream tasks count as successful when evaluating Run if conditions; Upstream failed / upstream canceled count as failed. If all of a task's dependencies are excluded, the task is excluded too (cascades down a chain).
- **If/else** (https://docs.databricks.com/aws/en/jobs/if-else): a dependent's *Depends on* defaults to `<task> (true)`; choose `<task> (false)` for the other branch. Example expression `{{tasks.process_records.values.bad_records}} > 0`. ❓ The page does not name the status of not-taken-branch tasks; the lessons call them "excluded" (consistent with the Run if exclusion rules and the run statuses list in §10).
- **Run Job task** (https://docs.databricks.com/aws/en/jobs/run-job): triggers another job in the same workspace; job parameters can be passed/overridden (pushed down like "Run now with different parameters"). Circular Run Job dependencies are unsupported; nesting more than three Run Job tasks is unsupported.
- **SQL task** (https://docs.databricks.com/aws/en/jobs/sql): sub-types **Query**, **Alert**, **File** (a `.sql` file, multiple statements separated by semicolons; source Workspace or Git provider). "The SQL task requires Databricks SQL and a serverless or pro SQL warehouse."
- **Dashboard task** (https://docs.databricks.com/aws/en/jobs/dashboard): refreshes a **published** dashboard; warehouse optional (defaults to the dashboard's); "You must use a serverless or pro SQL warehouse for dashboard tasks." Subscribers chosen on the task receive email updates; "This list is separate from any subscribers configured through the Dashboards UI or API." Configuring user needs at least CAN VIEW on the dashboard.
- **SQL alerts** (https://docs.databricks.com/aws/en/sql/user/alerts/, .../alerts/create): "run queries on a schedule and notify you when a condition that you define is met against the query result." In the current alerts, each alert owns its query (an existing saved query cannot be reused). Condition = aggregation over a column (e.g. SUM, AVERAGE) + operator + threshold (static value). Schedule with optional Quartz cron. A SQL warehouse runs the alert query. States: **OK, TRIGGERED, ERROR** (legacy UNKNOWN no longer supported). Notify users or notification destinations; optionally repeat notifications until the alert returns to OK; **Notify on OK** (advanced) sends a notification when the alert returns to OK. Alerts can run as a task in Lakeflow Jobs so "downstream tasks can branch on the result." Legacy and new alerts can be used side by side.
- **Dashboard schedules & subscriptions** (https://docs.databricks.com/aws/en/dashboards/share/schedule-subscribe): **Schedule** button; frequency, start time, time zone, optional Quartz cron; advanced: a different SQL warehouse (default = the dashboard's warehouse), schedule name, email subject, filters, attachments. Schedules can be paused/resumed, deleted, or **Run now**. "Email subscribers receive a PDF snapshot"; Slack/Teams destinations get a PNG snapshot (admin-configured destinations). CAN EDIT users add/remove anyone; CAN VIEW users subscribe themselves. Up to 100 subscribers per subscription list (a destination counts as one). Refresh-only schedules are possible.

---

## Added by cicd author

Checked 2026-12-12.

- **Linking Git credentials** (https://docs.databricks.com/aws/en/repos/get-access-tokens-from-git-provider):
  - Path: user icon → **Settings** → **Linked accounts** → **Add Git credential**. Credentials belong to each user.
  - GitHub App: "Install the Databricks GitHub app on repositories that you want to access from Git folders". It can be scoped to **Only select repositories**.
  - Installing it requires an organization owner, or a repository admin for the repositories involved. On a personal account, the account owner installs it.
- **PATs vs OAuth** (https://docs.databricks.com/aws/en/dev-tools/auth/pat):
  - "Databricks recommends using OAuth instead of PATs for user account authentication."
  - `databricks configure` prompts for host and token and writes a PAT profile (`DEFAULT` unless another name is given).
  - The PAT environment variable is `DATABRICKS_TOKEN`, used together with `DATABRICKS_HOST`.

---

## Added by optimization author

Checked against docs.databricks.com on 2026-12-12 while authoring Module 6.

- **Data skipping** (https://docs.databricks.com/aws/en/delta/data-skipping): stats are per-file min/max, null counts and record counts, "collected on the first 32 columns defined in your table schema by default". Tuned with `delta.dataSkippingNumIndexedCols` and `delta.dataSkippingStatsColumns` (the latter supersedes the former). For UC managed tables, predictive optimization can collect stats on frequently filtered columns beyond the first 32 (via `ANALYZE`). Don't `ZORDER BY` columns without stats.
- **Partitioning guidance** (https://docs.databricks.com/aws/en/tables/partitions): "With less than 1 TB of data, don't partition." 1–100 TB: use liquid clustering instead. "verify that each partition contains at least 1 GB of data." "Partitioning works well only for low or known cardinality fields." "Liquid clustering works for both low and high cardinality columns."
- **CACHE TABLE** (https://docs.databricks.com/aws/en/sql/language-manual/sql-ref-syntax-aux-cache-cache-table): `CACHE [ LAZY ] TABLE table_name [ OPTIONS ( 'storageLevel' [ = ] value ) ] [ [ AS ] query ]`. Eager by default; `LAZY` = "Only cache the table when it is first used". Default storage level `MEMORY_AND_DISK`. Applies to: Databricks Runtime only. "Databricks recommends against using `CACHE TABLE` as it is not compatible with Databricks serverless compute architecture." Related: CLEAR CACHE, UNCACHE TABLE, REFRESH TABLE, REFRESH CACHE (`REFRESH <path>`), REFRESH FUNCTION.
- **REFRESH TABLE** (https://docs.databricks.com/aws/en/sql/language-manual/sql-ref-syntax-aux-cache-refresh-table): invalidates cached data and metadata of a table/view; cache is "populated in lazy manner when the cached table or the query associated with it is executed again." Applies to Databricks Runtime.
- **Diagnose error / Genie Code** (https://docs.databricks.com/aws/en/jobs/repair-job-failures, https://docs.databricks.com/aws/en/genie-code/): the jobs docs say "Genie Code helps diagnose errors in jobs" — select **Diagnose Error** in the Jobs UI. Genie Code is "the AI coding and data assistant ... in the Databricks workspace". The docs do not state "formerly Databricks Assistant"; taught as "documented today as Genie Code, long known as the Databricks Assistant".
- **`system.lakeflow.job_run_timeline` columns** (https://docs.databricks.com/aws/en/admin/system-tables/jobs): includes `job_id`, `run_id`, `period_start_time`, `period_end_time` (UTC), `trigger_type`, `result_state`, `termination_code`, `run_duration_seconds`, etc. `result_state` ∈ SUCCEEDED, FAILED, SKIPPED, CANCELLED, TIMED_OUT, ERROR, BLOCKED, NULL; NULL = intermediate hourly slice; runs > 1 h span several rows.
- **Predictive optimization** (https://docs.databricks.com/aws/en/optimizations/predictive-optimization): runs `OPTIMIZE`, `VACUUM`, `ANALYZE`, `REFRESH INDEX`; UC managed tables only; "enabled by default"; `ALTER CATALOG|SCHEMA|TABLE … { ENABLE | DISABLE | INHERIT } PREDICTIVE OPTIMIZATION`; runs on serverless jobs compute, billed under a serverless jobs SKU; history in `system.storage.predictive_optimization_operations_history`.
