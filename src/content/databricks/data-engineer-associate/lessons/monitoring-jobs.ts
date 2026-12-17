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
      title: 'The nightly job that grew from 40 minutes to 3 hours',
      body: 'A nightly ETL job never failed. Over six weeks, its duration grew from 40 minutes to 3 hours because the data grew. One morning the job was still running when the dashboards refreshed at 8:00, and the CFO saw yesterday’s numbers.\n\nA list of successful runs hides this kind of problem. The warning signs are in the **trends**: how long runs take, how often runs fail, and which task fails most. Lakeflow Jobs records all three. This lesson shows where to find each trend and how to read it.',
      atWork: 'A failure alert says nothing about a job that gets a little slower every night. A duration warning (Module 4) tells you when a run passes the limit you set. Checking run durations every week shows the growth before that.',
    },
    {
      id: 'concept-runhistory',
      type: 'concept',
      title: 'Run history: comparing runs with the baseline',
      body: 'Every job has a **Runs** tab with its **run history**: the status, start time and duration of each run. The tab draws each duration as a bar, so you can compare a run with the **historical baseline**, the duration this job normally has.\n\nThree patterns to recognize:\n\n• **Gradual growth**: each run takes a little longer than the one before, usually because the data is growing.\n• **Sudden jump**: runs become much slower from one day to the next. Check what was deployed or reconfigured that day.\n• **Intermittent failures**: some runs fail and others succeed with the same code, often because an external system is unreliable. Retries can hide these failures, because the run still succeeds in the end.\n\nDatabricks keeps run history for **60 days**. Export the results of any run you need for longer.',
      takeaways: [
        'Compare each run’s duration with the baseline. A successful run can still be far too slow.',
        'Gradual growth suggests growing data; a sudden jump suggests a change to the code or configuration.',
        'Run history in the UI goes back 60 days.',
      ],
    },
    {
      id: 'concept-matrix',
      type: 'concept',
      title: 'The matrix view: one column per run, one row per task',
      body: 'The Runs tab has two layouts. The **list view** has one row per run. The **matrix view** is a grid with one column per run and one row per task, plus a bar for each run that shows its total duration.\n\nThe color of a cell shows the task’s status:\n\n• **Green**: succeeded.\n• **Red**: unsuccessful.\n• **Pink**: skipped.\n• **Yellow**: waiting for retry.\n• **Gray**: pending, canceled or timed out.\n\nHovering over a cell shows the task’s start time, duration, compute and status.\n\nThe grid shows patterns that a single run cannot show: one task that fails every Monday, or one task that gets slower while the others stay the same.',
      takeaways: [
        'In the matrix view, runs are columns, tasks are rows, and the color shows the status.',
        'Use the matrix view to see which task fails or slows down, and how often.',
      ],
    },
    {
      id: 'concept-runs-page',
      type: 'concept',
      title: 'The workspace Runs page: all jobs and pipelines',
      body: 'A job’s own Runs tab covers only that job. To see everything that failed last night, open **Jobs & Pipelines** in the sidebar and select the **Runs** tab there. This page lists the runs of **every job and pipeline** in the workspace for the last 60 days.\n\nYou can filter the list by name, status, run ID, error code, time, and run-as identity (the user or service principal that the job runs as).\n\nA **Top 5 error types** table shows the most frequent errors. If one expired credential caused twenty runs to fail, the table shows that the twenty failures share one cause.',
      takeaways: [
        'The **Runs** tab under **Jobs & Pipelines** covers every job and pipeline for the last 60 days.',
        '**Top 5 error types** helps you see when many failures have the same cause.',
      ],
    },
    {
      id: 'diagram-drilldown',
      type: 'diagram',
      title: 'Finding a failure: from all jobs to one task',
      spec: {
        kind: 'flow',
        steps: [
          { label: 'Jobs & Pipelines → Runs', sublabel: 'all jobs, top error types', tone: 'brand' },
          { label: 'Job’s matrix view', sublabel: 'which task, how often', tone: 'accent' },
          { label: 'One run’s task graph', sublabel: 'the failed task furthest upstream', tone: 'warn' },
          { label: 'Task output & logs', sublabel: 'error message, Spark UI or query profile', tone: 'bad' },
        ],
        arrows: ['open job', 'open run', 'open task'],
      },
      caption: 'Each step narrows the search. Start with all jobs and stop when the cause is clear.',
    },
    {
      id: 'concept-statuses',
      type: 'concept',
      title: 'Run and task statuses',
      body: 'A **job run** has one of these statuses: Queued, Pending, Running, Skipped, Succeeded, **Succeeded with failures**, Failed, **Timed Out**, Canceling or Canceled.\n\nA **task** can also have one of these four:\n\n• **Upstream failed**: the task did not run because its *Run if* condition was not met. By default, the condition is that all dependencies succeeded.\n• **Excluded**: the task was not needed. Nothing failed and its condition waits for a failure, or it is on the If/else branch not taken.\n• **Disabled**: the task is switched off.\n• **Waiting for retry**: the task failed and will run again.\n\nThe outcome of a run depends on its **leaf tasks**, the tasks that no other task depends on. If an upstream task failed but every leaf task succeeded, the run is **Succeeded with failures**. This is typical when the last task is a cleanup task set to *Run if: All done*.',
      takeaways: [
        'Upstream failed: the task never ran, because a task before it failed.',
        'Succeeded with failures: every leaf task succeeded, but a task before them failed.',
        'Timed Out: the run or task took longer than its configured timeout.',
      ],
    },
    {
      id: 'tf-succeeded-with-failures',
      type: 'truefalse',
      statement:
        'A job run with the status “Succeeded with failures” means every task eventually succeeded after one or more retries.',
      answer: false,
      explanation: 'A run’s status is decided by its **leaf tasks**, the tasks that no other task depends on. “Succeeded with failures” means that every leaf task succeeded but **at least one upstream task failed**. This typically happens when a downstream task is set to run regardless, for example with *Run if: All done*. A task that succeeded after retries counts as succeeded.',
    },
    {
      id: 'concept-dagview',
      type: 'concept',
      title: 'Diagnosing a failed run: task graph and repair run',
      body: 'Open a run to see its task graph with the status of each task. When several tasks did not succeed, find the failed task that is **furthest upstream**. The tasks after the failed task have the status *Upstream failed*. They never ran, so they have no error of their own to debug.\n\nFix the failed task, then start a **repair run** (Module 4). A repair run reruns only the unsuccessful tasks and the tasks that depend on them, and keeps the results of the other tasks. The repair uses the job’s *current* settings, so the fix you made to the code or the compute takes effect.\n\nRepair requires a job with at least two tasks. For a single-task job, start a new run instead.',
      takeaways: [
        'Debug the failed task that is furthest upstream.',
        'A repair run reruns only the unsuccessful tasks and their dependents.',
        'A repair run uses the job’s current settings, so fix the problem first and then repair.',
      ],
    },
    {
      id: 'diagram-blocker',
      type: 'diagram',
      title: 'Reading a failed run',
      spec: {
        kind: 'flow',
        steps: [
          { label: 'Ingest ✗', sublabel: 'Failed: debug this task', tone: 'bad' },
          { label: 'Transform', sublabel: 'Upstream failed', tone: 'warn' },
          { label: 'Gold', sublabel: 'Upstream failed', tone: 'warn' },
          { label: 'Dashboard', sublabel: 'Upstream failed', tone: 'warn' },
        ],
        arrows: ['feeds', 'feeds', 'feeds'],
      },
      caption: 'No task succeeded, but only Ingest has an error to debug. Fix Ingest, then repair the run.',
    },
    {
      id: 'mistake-downstream',
      type: 'mistake',
      title: 'Debugging the task that shows the error',
      myth: '“The gold-layer task fails every night, so the gold notebook must have a bug.”',
      reality: 'The cause can be in a task *upstream* of the gold task. An upstream task can succeed and still deliver a table that is empty, incomplete or late. The gold task then fails with an error that looks like its own, such as “table not found” or an unexpected null.\n\nBefore you change the gold notebook, use the task graph to see which tasks ran before the gold task. Then check the tables those tasks wrote.',
    },
    {
      id: 'concept-diagnose',
      type: 'concept',
      title: 'Reading the error: task output and Diagnose error',
      body: 'Clicking a failed task opens its **output**: the error message, the stack trace, and the notebook with the failing cell highlighted. The page also links to the **driver logs**, which hold everything the code printed on the driver. For performance details, the page links to the **Spark UI** on classic compute or the query profile on serverless.\n\nFor a failed run, the Jobs UI also offers **Diagnose error**, the same action that failed notebook cells have. The AI assistant **Genie Code** (formerly **Databricks Assistant**, the name the exam may use) reads the error and suggests a cause and a fix.',
      takeaways: [
        'The output of a failed task shows the error and the failing cell, with links to the logs.',
        '**Diagnose error** asks the AI assistant to explain the failure and suggest a fix.',
      ],
    },
    {
      id: 'concept-system-tables',
      type: 'concept',
      title: 'System tables: history across every job',
      body: 'The Jobs UI covers one workspace and the last 60 days. For failure rates across hundreds of jobs, or trends over a year, query the **system tables**: read-only tables in the `system` catalog where Databricks records platform activity.\n\nJob records are in the schema **`system.lakeflow`** (formerly `system.workflow`):\n\n• `jobs` and `job_tasks`: how each job and task was defined, including earlier versions.\n• `job_run_timeline` and `job_task_run_timeline`: every job run and task run, with start time, end time and `result_state`.\n• `pipelines` and `pipeline_update_timeline`: the same information for pipelines.\n\nThe run tables keep **395 days** of history and cover all your workspaces in the same cloud region. Join them with **`system.billing.usage`** to see what each job costs. The cost per job is available for jobs that run on job compute or serverless compute.',
      takeaways: [
        'The `system.lakeflow` tables let you query 395 days of run history with SQL.',
        'Use the system tables for failure rates, long-term duration trends and cost per job.',
      ],
    },
    {
      id: 'example-failure-rate',
      type: 'example',
      title: 'Failure rate per job, last 30 days',
      intro: 'A run longer than one hour is stored as several rows, and only the last row has a `result_state`. The query therefore skips rows where `result_state` is `NULL`:',
      code: {
        language: 'sql',
        content:
          'SELECT workspace_id,\n       job_id,\n       count(*)                                   AS runs,\n       count_if(result_state = \'FAILED\')         AS failed,\n       round(100 * count_if(result_state = \'FAILED\') / count(*), 1) AS failure_pct\nFROM system.lakeflow.job_run_timeline\nWHERE period_start_time >= current_date() - INTERVAL 30 DAYS\n  AND result_state IS NOT NULL\nGROUP BY workspace_id, job_id\nORDER BY failure_pct DESC;',
      },
      explanation: 'The query groups by `workspace_id` as well as `job_id`, because a job ID is unique only within one workspace. The query counts only the state `FAILED`. Runs that timed out have the state `TIMED_OUT`.\n\nTo get the duration of a run from the same table, add up `period_end_time - period_start_time` over all rows of that run. A scheduled query like this one can feed a dashboard or a SQL alert.',
    },
    {
      id: 'concept-other-logs',
      type: 'concept',
      title: 'Where pipelines and SQL queries are recorded',
      body: 'A job can run a Lakeflow pipeline as one of its tasks. The job shows whether that task succeeded. What happened inside the pipeline is recorded in the pipeline’s **event log**: the progress, errors and lineage of each update. The event log also holds the **expectation results**, which show how many rows passed, failed or were dropped by each data-quality rule.\n\nQuery the event log with `SELECT * FROM event_log(\'<pipeline-id>\')`, or publish the event log to a Unity Catalog table in the pipeline settings.\n\nQueries that run on a SQL warehouse are recorded in **Query History**, with the status, duration, user and query profile of each query. The system table `system.query.history` holds query history for analysis with SQL.',
      takeaways: [
        'For a pipeline’s progress, errors and expectation results, query its event log with `event_log()`.',
        'For queries on SQL warehouses, use Query History or `system.query.history`.',
      ],
    },
    {
      id: 'mcq-monitoring',
      type: 'mcq',
      question:
        'A data engineer wants to know whether tonight’s run of a job is abnormally slow and, if so, when the slowdown started. Which approach answers both questions fastest?',
      options: [
        { id: 'a', text: 'Compare run durations in the job’s run history and find the run where they began to rise.' },
        { id: 'b', text: 'Open the driver logs of tonight’s run and look for the steps that took longest.' },
        { id: 'c', text: 'Rerun the job and time it.' },
        { id: 'd', text: 'Open the Spark UI of tonight’s run and inspect the stage metrics.' },
      ],
      correct: ['a'],
      optionFeedback: {
        a: 'The run history shows the duration of every run over time, so it gives both the baseline and the start of the slowdown.',
        b: 'Logs can explain *why* one run was slow, but they do not show what is normal or when the slowdown began.',
        c: 'A rerun adds one more duration and an extra compute bill. It does not show when the slowdown began.',
        d: 'The Spark UI helps you diagnose a slow stage in one run. It does not show earlier runs.',
      },
      explanation: 'Whether a run is abnormally slow can only be judged by comparing it with earlier runs. The Lakeflow Jobs **run history** shows the duration of each run over time. One view shows whether tonight’s run is an outlier and which earlier run started the slowdown. Logs, the Spark UI and a rerun each describe a single run.',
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
        { id: 'b', text: 'Repair the run, so that `enrich`, `aggregate` and `publish` run with the fixed code.' },
        { id: 'c', text: 'Debug `aggregate` and `publish` first, since they failed last.' },
        { id: 'd', text: 'Raise the retry count on `enrich` and wait for tomorrow’s run.' },
      ],
      correct: ['b'],
      optionFeedback: {
        a: 'Run now works, but it also reruns `ingest` and `clean`, which already succeeded.',
        b: 'A repair run reruns only the unsuccessful tasks and their dependents. It uses the job’s current settings, so `enrich` runs with the fix.',
        c: '`aggregate` and `publish` never ran, because `enrich` failed. They have no error of their own to debug.',
        d: 'A schema error fails the same way on every retry, and the data stays stale until tomorrow.',
      },
      explanation: 'In a job’s task graph, **Upstream failed** marks a task that did not run because a task before it failed. The failed task furthest upstream, `enrich`, is the one to fix. A **repair run** then reruns only the unsuccessful tasks and their dependents, with the current job settings. Tasks that already succeeded do not run again.',
      examObjective:
        'Use the Lakeflow Jobs UI to monitor pipeline health by interpreting job statuses, viewing DAG‑based task graphs to spot upstream blockers, and tracking pipeline run times and failure rates.',
    },
    {
      id: 'mcq-failure-rates',
      type: 'mcq',
      question: 'A platform team must report the monthly failure rate of every job in the workspace for the past nine months, and the compute cost of the jobs that fail most. Which approach fits?',
      options: [
        { id: 'a', text: 'Open each job’s matrix view and count the red cells.' },
        { id: 'b', text: 'Query `system.lakeflow.job_run_timeline` for run outcomes and join it with `system.billing.usage` for cost.' },
        { id: 'c', text: 'Filter the Jobs & Pipelines Runs page by status “Failed”.' },
        { id: 'd', text: 'Query the `event_log()` of each job.' },
      ],
      correct: ['b'],
      optionFeedback: {
        a: 'Counting cells by hand is slow, and the UI keeps only 60 days of runs.',
        b: 'System tables keep 395 days of run history for every job and join to billing usage for cost.',
        c: 'The Runs page is good for finding recent failures. It covers only 60 days and does not calculate failure rates or cost.',
        d: '`event_log()` returns the event log of a Lakeflow pipeline. Jobs do not have one.',
      },
      explanation: 'The Jobs UI keeps 60 days of run history, which is too short for a nine-month report. The **`system.lakeflow`** tables keep 395 days for every job and can be aggregated with SQL. `job_run_timeline` holds the `result_state` of each run, and a join with **`system.billing.usage`** adds the cost.',
      examObjective:
        'Use the Lakeflow Jobs UI to monitor pipeline health by interpreting job statuses, viewing DAG‑based task graphs to spot upstream blockers, and tracking pipeline run times and failure rates.',
    },
    {
      id: 'flash-repair',
      type: 'flashcard',
      front: 'A 4-hour job failed at the second-to-last task. How do you finish the job without rerunning the tasks that succeeded?',
      back: 'Fix the cause, then start a **repair run**. It reruns only the unsuccessful tasks and their dependents, with the job’s current settings.',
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
      title: 'You can now monitor jobs and find the cause of a failure',
      points: [
        'Run history (60 days) lets you compare each run’s duration with the baseline. Look for gradual growth, sudden jumps and intermittent failures.',
        'The matrix view shows one job’s runs and tasks, colored by status. The workspace Runs page covers all jobs and pipelines.',
        'Upstream failed means a task never ran. Succeeded with failures means the leaf tasks succeeded but an upstream task failed.',
        'Find the failed task furthest upstream, fix it, then start a **repair run**.',
        '**Diagnose error** asks the AI assistant to explain a failure.',
        'The `system.lakeflow` tables keep 395 days of runs. Join them with `system.billing.usage` for cost.',
        'Pipeline details are in the event log, read with `event_log()`. SQL warehouse queries are in Query History.',
      ],
      closing: 'Next: arranging the data itself so that queries read less of it, with **Liquid Clustering** and predictive optimization.',
    },
  ],
}
