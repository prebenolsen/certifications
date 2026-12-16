import type { Lesson } from '@/types/content'

/**
 * Lesson: monitoring Lakeflow Jobs — run history, matrix view, the
 * cross-job Runs page, statuses, DAG blockers, repair runs, Diagnose error,
 * system tables, pipeline event log, query history.
 * Maps to exam Section 6 (identify trends using the run history view; monitor
 * pipeline health via job statuses, DAG task graphs, run times, failure rates).
 */
export const monitoringJobsLesson: Lesson = {
  id: 'monitoring-jobs',
  title: 'Monitoring jobs: catching problems before users do',
  summary:
    'The run history and matrix view for trends, run and task statuses, the DAG for upstream blockers, repair runs, and the system tables and event logs that answer questions across many jobs.',
  status: 'complete',
  cards: [
    {
      id: 'hook',
      type: 'scenario',
      eyebrow: 'Why this matters',
      title: 'The job that failed slowly',
      body: 'Nothing ever *failed*. But over six weeks the nightly ETL crept from 40 minutes to 3 hours as data grew. One morning the ETL collided with the 8am dashboard refresh, and the CFO saw yesterday’s numbers.\n\nGreen checkmarks are not health. **Trends** are health: durations, failure rates, which task keeps breaking. Lakeflow Jobs records all of these trends; this lesson shows where to look and how to read it.',
      atWork:
        'Good data engineers look at run *durations* weekly, not just at failure alerts.',
    },
    {
      id: 'concept-runhistory',
      type: 'concept',
      title: 'The run history: your baseline',
      body: 'Every job’s **Runs** tab keeps its **run history**: each run’s status, start time and duration, charted to compare current runs **against the historical baseline**. The run history covers the last **60 days**; export anything you need longer.\n\nThree shapes to recognize:\n\n• **Creep**: durations growing run over run, as data growth outpaces the design.\n• **Step**: a sudden jump after a deploy or config change — a regression that shipped.\n• **Flapping**: intermittent failures, often hidden by retries, from a flaky dependency.',
      takeaways: [
        'Compare runs against the baseline, not against “did it finish”.',
        'Creep, steps and flapping are the trend shapes to know.',
        'UI run history goes back 60 days.',
      ],
    },
    {
      id: 'concept-matrix',
      type: 'concept',
      title: 'The matrix view: runs × tasks',
      body: 'The Runs tab has two layouts. The **list view** has one row per run. The **matrix view** is a grid with one column per run and one row per task, plus a bar per run showing its duration.\n\nEach cell is colored by the task’s outcome: **green** succeeded, **red** unsuccessful, **pink** skipped, **yellow** waiting for retry, **grey** pending, canceled or timed out. Hovering a cell shows the task’s start and end time, duration, error message and compute, with a link to its output and logs.\n\nThe grid shows patterns a single run hides: one task red every Monday, or one task’s duration growing while the others stay flat.',
      takeaways: [
        'Matrix view = runs as columns, tasks as rows, colored by status.',
        'Spot which task fails or slows, and how often.',
      ],
    },
    {
      id: 'concept-runs-page',
      type: 'concept',
      title: 'All jobs at once: Jobs & Pipelines → Runs',
      body: 'A job’s Runs tab answers questions about that job. For “what failed overnight anywhere?”, the workspace-level **Runs** tab under **Jobs & Pipelines** lists runs of **every job and pipeline** for the last 60 days.\n\nThe page filters by job name, status, run ID, error code, run-as identity and time window. A **Top 5 error types** table groups identical failures, so twenty runs that failed on one expired credential show up as one problem.',
      takeaways: [
        'Workspace-wide view of job and pipeline runs, 60 days.',
        'Filters plus “Top 5 error types” for spotting shared causes.',
      ],
    },
    {
      id: 'diagram-drilldown',
      type: 'diagram',
      title: 'From “something failed” to the line that failed',
      spec: {
        kind: 'flow',
        steps: [
          { label: 'Jobs & Pipelines → Runs', sublabel: 'all jobs, top error types', tone: 'brand' },
          { label: 'Job’s matrix view', sublabel: 'which task, how often', tone: 'accent' },
          { label: 'One run’s DAG', sublabel: 'furthest-upstream failure', tone: 'warn' },
          { label: 'Task output & logs', sublabel: 'error, Spark UI / query profile', tone: 'bad' },
        ],
        arrows: ['filter', 'open run', 'open task'],
      },
      caption: 'Each level answers a narrower question. Start wide; stop when the cause is clear.',
    },
    {
      id: 'concept-statuses',
      type: 'concept',
      title: 'Run and task statuses',
      body: 'A **run** is one of: Queued, Pending, Running, Skipped, Succeeded, **Succeeded with failures**, Failed, **Timed Out**, Canceling, Canceled.\n\nA **task** has four more statuses:\n\n• **Upstream failed**: the task’s *Run if* condition (by default “all dependencies succeeded”) was not met.\n• **Excluded**: a different *Run if* condition, such as “at least one failed”, was not met.\n• **Disabled**.\n• **Waiting for retry**.\n\nA run’s outcome comes from its **leaf tasks**, the ones nothing depends on. If an upstream task failed but every leaf succeeded, the run is **Succeeded with failures**. A typical case is a cleanup task set to run if “all done”.',
      takeaways: [
        'Upstream failed = the task never ran because a dependency failed.',
        'Succeeded with failures = leaves succeeded, something upstream did not.',
        'Timed Out = exceeded the configured timeout.',
      ],
    },
    {
      id: 'tf-succeeded-with-failures',
      type: 'truefalse',
      statement:
        'A job run with the status “Succeeded with failures” means every task eventually succeeded after one or more retries.',
      answer: false,
      explanation:
        'A run’s status is decided by its **leaf tasks**. “Succeeded with failures” means the leaves succeeded but **some upstream task failed**, typically when a downstream task is set to run regardless (for example *Run if: All done*). A task that succeeded after retries counts as succeeded.',
    },
    {
      id: 'concept-dagview',
      type: 'concept',
      title: 'Diagnosing a run: the DAG and repair',
      body: 'Inside one run, the task graph shows each task’s status. When several tasks are red or grey, find the **furthest-upstream failure**. Every task downstream of that failure is *Upstream failed* because of it, not broken on its own.\n\nFix the cause, then **repair the run**. A **repair run** re-executes only the unsuccessful tasks (failed, canceled, upstream failed) and their dependents, keeping the successful work. Repaired tasks use the job’s *current* settings, so you can fix code or compute first and override parameters. Repair needs at least two tasks; a single-task job is just run again.',
      takeaways: [
        'Trace red tasks upstream: fix causes, not casualties.',
        'Repair run = rerun unsuccessful tasks and their dependents only.',
        'A repair run uses the job’s current settings, so fix first, then repair.',
      ],
    },
    {
      id: 'diagram-blocker',
      type: 'diagram',
      title: 'Reading a failed run',
      spec: {
        kind: 'flow',
        steps: [
          { label: 'Ingest ✗', sublabel: 'Failed: the actual problem', tone: 'bad' },
          { label: 'Transform', sublabel: 'Upstream failed', tone: 'warn' },
          { label: 'Gold', sublabel: 'Upstream failed', tone: 'warn' },
          { label: 'Dashboard', sublabel: 'Upstream failed', tone: 'neutral' },
        ],
        arrows: ['depends on', 'depends on', 'depends on'],
      },
      caption:
        'Four tasks not green, one real problem. Debug the furthest-upstream failure, then repair the run.',
    },
    {
      id: 'mistake-downstream',
      type: 'mistake',
      title: 'Debugging the casualty',
      myth: '“The gold-layer task fails every night, so something is wrong with the gold notebook.”',
      reality:
        'Check the gold task’s *upstreams* first. A task whose input table is empty or late fails with errors that look local (“table not found”, nulls everywhere). The cause is an upstream task that misbehaved without failing. The DAG view answers “what ran before this, and how did it go?” at a glance.',
    },
    {
      id: 'concept-diagnose',
      type: 'concept',
      title: 'Reading the failure, with help',
      body: 'Clicking a failed task opens its **output**: the error and stack trace, and the notebook with the failing cell highlighted. The output page also links to the **driver logs** and to the **Spark UI** on classic compute, or the query profile on serverless.\n\nFor a failed run, the Jobs UI also offers **Diagnose error**: Databricks’ in-workspace AI assistant reads the error and context and proposes a cause and fix. The docs now call this assistant **Genie Code**; older material and the exam call it the **Databricks Assistant**. The same Diagnose error action exists on failed notebook cells.',
      takeaways: [
        'Task output → error, failing cell, logs, Spark UI.',
        '**Diagnose error** = AI explanation and fix proposal for a failure.',
      ],
    },
    {
      id: 'concept-system-tables',
      type: 'concept',
      title: 'System tables: history across every job',
      body: 'The UI covers one workspace and 60 days. For failure rates across hundreds of jobs, or trends over a year, query the **system tables**: Databricks-managed, read-only tables in the `system` catalog that record platform activity.\n\nJob records live in **`system.lakeflow`** (formerly `system.workflow`):\n\n• `jobs`, `job_tasks`: definitions, with history of changes.\n• `job_run_timeline`, `job_task_run_timeline`: every run and task run, with start/end time and `result_state`.\n• `pipelines`, `pipeline_update_timeline`: the same for pipelines.\n\nThese tables keep **395 days** of history. Join them with **`system.billing.usage`** to put a cost on each job.',
      takeaways: [
        '`system.lakeflow.*` = run history as SQL, 395 days.',
        'Failure rates, duration percentiles, cost per job.',
      ],
    },
    {
      id: 'example-failure-rate',
      type: 'example',
      title: 'Failure rate per job, last 30 days',
      intro: 'Runs longer than an hour span several rows; the final state is on the last row, so filter out `NULL` states:',
      code: {
        language: 'sql',
        content:
          'SELECT job_id,\n       count(*)                                   AS runs,\n       count_if(result_state = \'FAILED\')         AS failed,\n       round(100 * count_if(result_state = \'FAILED\') / count(*), 1) AS failure_pct\nFROM system.lakeflow.job_run_timeline\nWHERE period_start_time >= current_date() - INTERVAL 30 DAYS\n  AND result_state IS NOT NULL\nGROUP BY job_id\nORDER BY failure_pct DESC;',
      },
      explanation:
        'The same table answers duration questions (`period_end_time - period_start_time`), and a scheduled query like this can feed a dashboard or a SQL alert.',
    },
    {
      id: 'concept-other-logs',
      type: 'concept',
      title: 'Pipelines and SQL have their own records',
      body: 'A pipeline task in a job is a Lakeflow Spark Declarative Pipeline. The detail of a pipeline task lives in the pipeline’s **event log**: every update’s progress, errors, **data-quality expectation results** (rows passed, dropped, failed), and lineage. Query the event log with `SELECT * FROM event_log(\'<pipeline-id>\')`, or publish it to a Unity Catalog table in the pipeline settings.\n\nSQL on SQL warehouses is recorded in **Query History**: each query’s status, duration, user and query profile. Query History is also queryable as the `system.query.history` table.',
      takeaways: [
        'Pipeline health → event log (`event_log()`): progress, errors, expectations.',
        'SQL warehouse queries → Query History / `system.query.history`.',
      ],
    },
    {
      id: 'mcq-monitoring',
      type: 'mcq',
      question:
        'A data engineer wants to know whether tonight’s run of a job is abnormally slow and, if so, when the slowdown started. Which approach answers both questions fastest?',
      options: [
        { id: 'a', text: 'Open the job’s run history, compare tonight’s duration against the historical baseline, and find the run where durations began rising.' },
        { id: 'b', text: 'Open the driver logs of tonight’s run and read them line by line.' },
        { id: 'c', text: 'Rerun the job and time it.' },
        { id: 'd', text: 'Open the Spark UI of tonight’s run and inspect the stage metrics.' },
      ],
      correct: ['a'],
      optionFeedback: {
        a: 'The run history charts duration per run over time, which is exactly the baseline comparison and the start of the trend.',
        b: 'Logs can explain *why* one run behaved as it did, but say nothing about the baseline or when the trend began.',
        c: 'A rerun gives one more data point, no baseline, and an extra compute bill.',
        d: 'The Spark UI is useful for diagnosing a slow stage once you know there is a problem, but it covers one run, not the trend.',
      },
      explanation:
        '“Abnormal” only has meaning against a baseline. The Lakeflow Jobs **run history** shows each run’s duration over time, so one view tells whether tonight is an outlier and which earlier run started the change. Logs, the Spark UI and reruns describe single runs.',
      examObjective:
        'Identify trends in job performance using the Lakeflow Jobs run history view to compare current execution times against historical baselines.',
    },
    {
      id: 'mcq-repair',
      type: 'mcq',
      question:
        'A five-task job ran overnight. `ingest` and `clean` succeeded, `enrich` failed with a schema error, and `aggregate` and `publish` show **Upstream failed**. The engineer has fixed the `enrich` notebook. What is the most efficient next step?',
      options: [
        { id: 'a', text: 'Click Run now to run all five tasks again.' },
        { id: 'b', text: 'Repair the run, which reruns `enrich`, `aggregate` and `publish` with the fixed code and keeps the successful upstream work.' },
        { id: 'c', text: 'Debug `aggregate` and `publish` first, since they failed last.' },
        { id: 'd', text: 'Raise the retry count on `enrich` and wait for tomorrow’s run.' },
      ],
      correct: ['b'],
      optionFeedback: {
        a: 'Run now works, but reruns `ingest` and `clean` for nothing.',
        b: 'Repair run re-executes only unsuccessful tasks and their dependents, using the job’s current settings, so the fix is picked up.',
        c: '“Upstream failed” tasks never ran; they are casualties of `enrich`, not separate problems.',
        d: 'A schema error fails the same way on every retry, and the data stays stale until tomorrow.',
      },
      explanation:
        'In a job’s task graph, **Upstream failed** marks tasks that did not run because a dependency failed. The furthest-upstream failure (`enrich`) is the one to fix. A **repair run** then re-executes only the unsuccessful tasks and their dependents with the current job settings, skipping work that already succeeded.',
      examObjective:
        'Use the Lakeflow Jobs UI to monitor pipeline health by interpreting job statuses, viewing DAG‑based task graphs to spot upstream blockers, and tracking pipeline run times and failure rates.',
    },
    {
      id: 'mcq-failure-rates',
      type: 'mcq',
      question:
        'A platform team must report the monthly failure rate of every job in the workspace for the past nine months, and the compute cost of the worst offenders. Which approach fits?',
      options: [
        { id: 'a', text: 'Open each job’s matrix view and count the red cells.' },
        { id: 'b', text: 'Query `system.lakeflow.job_run_timeline` for run outcomes and join it with `system.billing.usage` for cost.' },
        { id: 'c', text: 'Filter the Jobs & Pipelines Runs page by status “Failed”.' },
        { id: 'd', text: 'Query the `event_log()` of each job.' },
      ],
      correct: ['b'],
      optionFeedback: {
        a: 'Manual, per job, and the UI only keeps 60 days of runs.',
        b: 'System tables keep 395 days of run history for every job and join to billing usage for cost.',
        c: 'The Runs page is good for recent failures, but limited to 60 days and not built for computing rates or cost.',
        d: '`event_log()` is for Lakeflow Spark Declarative Pipelines, not job runs.',
      },
      explanation:
        'The Jobs UI keeps 60 days of run history. For long-range, cross-job questions, the **`system.lakeflow`** tables retain 395 days and can be aggregated with SQL. `job_run_timeline` holds each run’s `result_state`; joining with **`system.billing.usage`** adds cost.',
      examObjective:
        'Use the Lakeflow Jobs UI to monitor pipeline health by interpreting job statuses, viewing DAG‑based task graphs to spot upstream blockers, and tracking pipeline run times and failure rates.',
    },
    {
      id: 'flash-repair',
      type: 'flashcard',
      front: 'A 4-hour job failed at the second-to-last task. What re-executes only what’s needed?',
      back: 'A **repair run**: it reruns the unsuccessful tasks and their dependents, with the job’s current settings; succeeded upstream work is kept.',
    },
    {
      id: 'flash-where',
      type: 'flashcard',
      front: 'Where do you look for (1) one job’s trend, (2) failures across all jobs this week, (3) a year of failure rates, (4) a pipeline’s expectation results?',
      back: '(1) The job’s **run history / matrix view** · (2) **Jobs & Pipelines → Runs** · (3) **`system.lakeflow.job_run_timeline`** · (4) the pipeline **event log** (`event_log()`).',
    },
    {
      id: 'recap',
      type: 'recap',
      title: 'You now monitor like an operator',
      points: [
        'Run history (60 days) = durations vs baseline; watch for creep, steps, flapping.',
        'Matrix view = runs × tasks colored by status; the Runs page covers all jobs.',
        'Upstream failed = casualty; Succeeded with failures = leaf tasks OK, an upstream task failed.',
        'Trace to the furthest-upstream failure, fix it, then **repair run**.',
        '**Diagnose error** asks the AI assistant to explain a failure.',
        '`system.lakeflow.*` (395 days) + `system.billing.usage` for rates, trends and cost.',
        'Pipelines → `event_log()`; SQL warehouses → Query History.',
      ],
      closing: 'Jobs observed. Next: making the data itself faster to read, with **Liquid Clustering** and predictive optimization.',
    },
  ],
}
