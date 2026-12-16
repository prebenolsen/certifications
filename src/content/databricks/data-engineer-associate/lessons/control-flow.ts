import type { Lesson } from '@/types/content'

const OBJ_CONTROL =
  'Implement control flows (retries and conditional tasks such as branching and looping) using Lakeflow Jobs for pipeline orchestration'

/**
 * Lesson: control flow in Lakeflow Jobs — retries and timeouts, Run if
 * conditions, If/else, For each, Run Job, and repair runs.
 * Maps to exam Section 4 (implement control flows: retries and conditional
 * tasks such as branching and looping).
 *
 * v2: exact retry semantics (default none, interval, timeout per attempt,
 * retry on timeout), the six Run if options and Upstream failed vs Excluded,
 * If/else string vs numeric comparison, For each inputs/concurrency, Run Job,
 * repair run. Facts: research/verify-jobs-cicd-optimization.md §3–5, §10.
 */
export const controlFlowLesson: Lesson = {
  id: 'control-flow',
  title: 'Control flow: retries, conditions, branches & loops',
  summary:
    'Retries and timeouts for flaky steps, Run if conditions that react to failure, If/else branches on data, For each loops, jobs that call jobs, and repairing a failed run.',
  status: 'complete',
  cards: [
    {
      id: 'hook',
      type: 'scenario',
      eyebrow: 'Why this matters',
      title: 'The 2am page that shouldn’t exist',
      body: 'The nightly job failed at 2:07am. Cause: one timeout from the vendor API. When someone wakes up and clicks “rerun”, the job works fine. It always does.\n\nA retry policy on that task would have handled the timeout in a minute without waking anyone. Control flow lets a job handle the real world on its own: retry what is flaky, stop what hangs, react to failures, branch on the data, loop over inputs.',
      atWork:
        'Count how many of the team’s failure alerts end with “reran it, worked fine.” Each such alert is a missing retry policy.',
    },
    {
      id: 'concept-retries',
      type: 'concept',
      title: 'Retries: absorbing transient failure',
      body: '**For most configurations, a task is not retried by default**: one failure and the task is failed. Serverless jobs are the exception: they auto-optimize retries by default. A task’s **Retries** setting adds a policy:\n\n• **number of retries** (`max_retries`);\n• **retry interval**: the minimum wait, in milliseconds in the API (`min_retry_interval_millis`). The interval runs from the **start of the failed attempt** to the start of the retry. By default a retry starts immediately;\n• **retry on timeout** (`retry_on_timeout`): off by default, so a timed-out attempt is not retried unless you enable it.\n\nOnly when the retries are spent does the task count as failed and block its downstream. While waiting, the task shows **Waiting for retry**.',
      takeaways: [
        'Default: **no retries** (except serverless, which auto-optimizes them).',
        'Retry interval: minimum wait, measured from the start of the failed attempt.',
        'A timed-out attempt is retried only with **retry on timeout** enabled.',
      ],
    },
    {
      id: 'concept-timeout',
      type: 'concept',
      title: 'Timeouts: stopping a task that hangs',
      body: 'A retry only helps a task that *fails*. A task stuck on a lock or a hung connection never fails; it just runs. A **timeout** stops the stuck task.\n\nTimeouts live under the task’s **Metric thresholds → Run duration**. **Timeout** is the maximum duration: past it, Databricks stops the task and marks it **Timed Out**. **Warning** is an expected duration: past it, the task keeps running and a duration-warning event fires for notifications.\n\nThe rule the exam checks: **if both Timeout and Retries are set, the timeout applies to each attempt**, not the task as a whole. The job details also take a job-level Timeout and Warning, meaning the same for the whole run.',
      takeaways: [
        'Timeout = stop and mark **Timed Out**. Warning = notify, keep running.',
        'With retries, the timeout is **per attempt**.',
        'Job-level timeouts exist too.',
      ],
    },
    {
      id: 'mistake-retry-everything',
      type: 'mistake',
      title: 'Retries as a cure-all',
      myth: '“Set every task to 10 retries and the job will basically never fail.”',
      reality:
        'A deterministic bug (bad column name, a null where none is allowed) fails ten times identically, adding hours before anyone is told. Worse, retrying a task that is **not idempotent** can write data twice. Match retries to the failure mode: external calls and cloud hiccups get retries; pure transformations should usually fail fast and notify someone.',
    },
    {
      id: 'tf-idempotent',
      type: 'truefalse',
      statement:
        'If a task appends data and then fails halfway, an automatic retry could write some rows twice unless the task is designed to be idempotent.',
      answer: true,
      explanation:
        'A retry re-runs the whole task from the start. Idempotent writes make a re-run produce the same result: `MERGE` on keys, `COPY INTO` with its file tracking, overwriting one partition with `replaceWhere`. That is why retries and idempotency go together. Repair runs need idempotent tasks for the same reason.',
    },
    {
      id: 'mcq-timeout',
      type: 'mcq',
      question:
        'A task has Timeout = 30 minutes, Retries = 2, retry interval = 1 minute, and retry on timeout enabled. On a bad night the task hangs on every attempt. Roughly how long until the task is finally marked unsuccessful?',
      options: [
        { id: 'a', text: 'About 30 minutes: the timeout covers the task including its retries.' },
        { id: 'b', text: 'About 90 minutes: each of the three attempts runs up to the 30-minute timeout.' },
        { id: 'c', text: 'About 32 minutes: two quick retries after the first timeout.' },
        { id: 'd', text: 'Never: retries keep restarting the task while it hangs.' },
      ],
      correct: ['b'],
      optionFeedback: {
        a: 'When both are configured, the timeout applies to **each** attempt, not to the task as a whole.',
        b: 'One original attempt plus two retries, each stopped at 30 minutes. The 1-minute interval is measured from each attempt’s start, so the interval has already passed when the timeout fires.',
        c: 'Each retry is a full attempt with its own 30-minute timeout.',
        d: 'Retries are bounded by the configured number; after the third attempt the task is final.',
      },
      explanation:
        'In Lakeflow Jobs, **the timeout applies to each retry attempt**. Two retries mean three attempts, each allowed 30 minutes, so about 90 minutes in total. Without retry on timeout enabled, the task would stop after the first 30 minutes as Timed Out.',
      examObjective: OBJ_CONTROL,
    },
    {
      id: 'concept-runif',
      type: 'concept',
      title: 'Run if: when a task fires after its upstreams',
      body: 'By default a task runs only if **all** its upstream tasks succeeded. The **Run if** setting changes that condition. Six options:\n\n• **All succeeded** (default)\n• **At least one succeeded**\n• **None failed**: none failed *and* at least one ran\n• **All done**: runs once every upstream finished, whatever the outcome\n• **At least one failed**\n• **All failed**\n\nRun if is how a job reacts to its own failures. A cleanup task that must always run uses **All done**. A task that files an incident only when something broke uses **At least one failed**.',
      takeaways: [
        'Default Run if: All succeeded.',
        'Always run (cleanup, summary) → **All done**.',
        'Run only on failure → **At least one failed** / **All failed**.',
      ],
    },
    {
      id: 'diagram-runif',
      type: 'diagram',
      title: 'Two ways a task can be skipped',
      spec: {
        kind: 'compare',
        left: {
          label: 'Upstream failed',
          tone: 'bad',
          items: [
            'Condition not met for: All succeeded, At least one succeeded, None failed',
            'Means: something upstream went wrong',
            'Counts as **failed** for tasks further down',
          ],
        },
        right: {
          label: 'Excluded',
          tone: 'neutral',
          items: [
            'Condition not met for: At least one failed, All failed (and the If/else branch not taken)',
            'Means: the task was not needed this time',
            'Counts as **successful** for tasks further down',
          ],
        },
      },
      caption:
        'A failure-handler that is not needed is Excluded, not failed, so a clean run stays clean. **All done** has no unmet state.',
    },
    {
      id: 'concept-statuses',
      type: 'concept',
      title: 'How the run’s final status is decided',
      body: 'A job run’s outcome is decided by its **leaf tasks**, the tasks nothing else depends on.\n\n• If a leaf task failed, the run is **Failed**.\n• If tasks upstream failed but every leaf succeeded (say, an *All done* cleanup task ran fine at the end), the run is **Succeeded with failures**.\n• If everything succeeded, the run is **Succeeded**.\n\nExclusion cascades: when all of a task’s dependencies are excluded, that task is excluded too. Other task statuses to recognize: **Waiting for retry**, **Timed Out**, **Canceled**, **Disabled**.',
      takeaways: [
        'Leaf tasks decide the run outcome.',
        'Upstream failure + successful leaves = **Succeeded with failures**.',
        'Excluded propagates down a chain.',
      ],
    },
    {
      id: 'mcq-runif',
      type: 'mcq',
      question:
        'A job loads three tables in parallel. A fourth task should open an incident ticket **only if one or more of the loads failed**, and should not make a clean run look unsuccessful. Which Run if setting should the fourth task use?',
      options: [
        { id: 'a', text: 'All done' },
        { id: 'b', text: 'At least one failed' },
        { id: 'c', text: 'None failed' },
        { id: 'd', text: 'All failed' },
      ],
      correct: ['b'],
      optionFeedback: {
        a: 'All done runs after every load regardless of outcome, so it would open a ticket every night.',
        b: 'The ticket task fires when any load fails. On a clean night its condition is not met and the task is marked **Excluded**, which does not count as a failure.',
        c: 'None failed is the opposite: it runs when nothing failed.',
        d: 'All failed fires only if all three loads failed, missing the common case of a single failure.',
      },
      explanation:
        'Run if **At least one failed** runs a task when any upstream dependency failed. When the condition is not met, the task is **Excluded**, which counts as successful downstream, so a clean run is not marked failed. **All done** would run every time.',
      examObjective: OBJ_CONTROL,
    },
    {
      id: 'concept-branching',
      type: 'concept',
      title: 'If/else: branching on a value',
      body: 'An **If/else condition** task evaluates one comparison, `left operator right`, and sends the run down a **true** or **false** branch. A downstream task picks its branch in **Depends on**: `check (true)` (default) or `check (false)`. Tasks on the branch not taken are marked excluded.\n\nOperands can be literals, job parameters (`{{job.parameters.mode}}`), task parameters, task values (`{{tasks.validate.values.bad}}`) or other dynamic value references. Task values used in a condition must be numbers, strings or booleans. A boolean becomes the string `"true"` or `"false"`.\n\nOperators: `==`, `!=`, `>`, `>=`, `<`, `<=`. The detail the exam can test: **`==` and `!=` compare as strings; the other four compare as numbers.**',
      takeaways: [
        'Branch on data or parameters with an If/else condition task.',
        'Dependents pick `(true)` or `(false)`.',
        '`==`/`!=` are string comparisons; `>`, `>=`, `<`, `<=` are numeric.',
      ],
    },
    {
      id: 'example-ifelse',
      type: 'example',
      title: 'Why `12.0 == 12` is false',
      intro: 'Three conditions and how they evaluate:',
      code: {
        language: 'text',
        content:
          '{{tasks.validate.values.bad_rows}}  >   0        # numeric: 3 > 0 → true\n12.0                                  ==  12       # string:  "12.0" vs "12" → FALSE\n12.0                                  >=  12       # numeric: 12.0 >= 12 → true\n{{job.parameters.full_refresh}}       ==  true     # string:  "true" == "true" → true',
      },
      explanation:
        'For a numeric equality test where the value may arrive as `12.0`, use `>=` and `<=`, or make the upstream task emit a normalized string. Boolean task values compare as the strings `"true"`/`"false"`.',
    },
    {
      id: 'tf-string-compare',
      type: 'truefalse',
      statement:
        'In an If/else condition task, `{{job.parameters.threshold}} == 10` evaluates to true when the job parameter `threshold` is `10.0`.',
      answer: false,
      explanation:
        'In Lakeflow Jobs If/else conditions, `==` and `!=` compare their operands **as strings**, and `"10.0"` is not the string `"10"`. The operators `>`, `>=`, `<` and `<=` compare numerically, so `>= 10` would be true.',
    },
    {
      id: 'concept-loops',
      type: 'concept',
      title: 'For each: one task definition, many inputs',
      body: 'A **For each** task runs one **nested task** once per item of an input list. There is exactly one nested task, of any type except another For each.\n\n**Inputs** can be a JSON array typed into the task (`["sales","orders"]` or `[{"table":"sales"},{"table":"orders"}]`), a task value reference (`{{tasks.list_tables.values.tables}}`) or a job parameter. Inside the nested task, `{{input}}` is the current item and `{{input.table}}` is a field of that item.\n\n**Concurrency** sets how many iterations run at once; the default is **1** (sequential). Downstream tasks depend on the For each task, not the nested task. Each iteration has its own status and output.\n\nThe alternatives to For each are worse: cloned tasks drift apart, and a Python loop inside one notebook is one opaque task.',
      takeaways: [
        'Inputs: JSON array, task value, or job parameter; item = `{{input}}`.',
        'Concurrency default: **1** iteration at a time; raise it to run iterations in parallel.',
        'Exactly one nested task; no For each inside For each.',
      ],
    },
    {
      id: 'example-foreach',
      type: 'example',
      title: 'A dynamic list of tables',
      intro: 'Task `list_tables` decides what to process; a For each task loops over it:',
      code: {
        language: 'python',
        content:
          '# Notebook of task list_tables\ntables = [r.table_name for r in spark.sql(\n    "SHOW TABLES IN main.bronze").collect()]\ndbutils.jobs.taskValues.set(key="tables", value=tables)\n\n# For each task settings (UI):\n#   Inputs:       {{tasks.list_tables.values.tables}}\n#   Concurrency:  4\n#   Nested task:  notebook /Workspace/etl/to_silver\n#                 parameter  table = {{input}}',
      },
      explanation:
        'Adding a bronze table now needs no job change: the list is computed each run. With concurrency 4, four tables are processed at a time.',
    },
    {
      id: 'concept-run-job',
      type: 'concept',
      title: 'Run Job: a job that calls a job',
      body: 'A **Run Job** task triggers another job in the same workspace and waits for it. The Run Job task can pass job parameters that override the child’s defaults.\n\nRun Job reuses a whole workflow: one “ingest CRM” job, owned by one team, started by several parent jobs instead of copied into each. Circular chains (A runs B runs A) are not supported, and nesting is limited to three levels of Run Job tasks.',
      takeaways: [
        'Run Job = reuse a complete job as one step of another.',
        'Pass parameters to the child; no cycles; max three levels deep.',
      ],
    },
    {
      id: 'concept-repair',
      type: 'concept',
      title: 'Repair run: rerun only what failed',
      body: 'When a run fails, a **repair run** reruns **only the unsuccessful tasks and the tasks that depend on them**: failed, canceled, timed-out and Upstream failed tasks. Succeeded tasks keep their results.\n\nRepaired tasks use the job’s **current** settings, so the usual sequence is: fix the code or cluster config, then repair. Job parameters can be overridden for the repair; the task graph cannot change.\n\nLimits: repair needs a job with **two or more tasks** (a single-task job is simply run again). A For each task reruns as a whole, not per iteration. Each repaired task starts from the beginning: one more reason for idempotent writes.',
      takeaways: [
        'Repair = failed tasks + their downstream; successes are kept.',
        'A repair uses the job’s current settings: fix first, then repair.',
        'Monitoring failed and repaired runs from the run views is covered in the monitoring lesson.',
      ],
    },
    {
      id: 'diagram-controlflow',
      type: 'diagram',
      title: 'A resilient job shape',
      spec: {
        kind: 'flow',
        steps: [
          { label: 'Ingest', sublabel: 'retries 3 · timeout 20 min', tone: 'brand' },
          { label: 'Rows > 0 ?', sublabel: 'If/else on a task value', tone: 'warn' },
          { label: 'For each region', sublabel: 'EU · US · APAC, concurrency 3', tone: 'accent' },
          { label: 'Notify / clean up', sublabel: 'Run if: All done', tone: 'neutral' },
        ],
        arrows: ['task value', 'true', null],
      },
      caption:
        'Retry the flaky edge, stop what hangs, branch on the data, loop over the inputs, and always finish with a summary.',
    },
    {
      id: 'mcq-controlflow',
      type: 'mcq',
      question:
        'A job must process 12 country datasets with identical logic, continue to publishing only if a validation step finds no bad rows, and always run a summary task at the end, whether earlier tasks succeeded or failed. Which combination implements this?',
      options: [
        { id: 'a', text: 'Twelve copies of the processing task; a validation notebook that raises an exception to stop the job; a summary task with the default Run if.' },
        { id: 'b', text: 'A For each task over the 12 countries; an If/else condition task on the validation task value; a summary task with Run if = All done.' },
        { id: 'c', text: 'One notebook with a Python for-loop, an if-statement, and try/finally around everything.' },
        { id: 'd', text: 'A For each task; an If/else condition; a summary task with Run if = None failed.' },
      ],
      correct: ['b'],
      optionFeedback: {
        a: 'Cloned tasks drift apart, and the default (All succeeded) means the summary is skipped exactly when something failed.',
        b: 'For each handles the repetition, If/else gates publishing on the task value, and All done runs the summary regardless of outcome.',
        c: 'One notebook works, but as one opaque task: no per-country status, no orchestrator parallelism, and a failure reruns everything.',
        d: 'None failed skips the summary whenever anything failed, which is the case the requirement cares about.',
      },
      explanation:
        'Each requirement maps to a Lakeflow Jobs control-flow feature. Repetition → **For each**. A data-dependent gate → **If/else condition task** reading a task value. Always-run → **Run if: All done**. Copying tasks or looping inside a notebook loses per-item visibility, parallelism and repair.',
      examObjective: OBJ_CONTROL,
    },
    {
      id: 'flash-runif',
      type: 'flashcard',
      front: 'Name the six Run if options, and which two mark an unmet task **Excluded** instead of Upstream failed.',
      back: 'All succeeded (default) · At least one succeeded · None failed · All done · At least one failed · All failed. The two failure-conditions (**At least one failed**, **All failed**) mark the task **Excluded** when not met; All done always runs.',
    },
    {
      id: 'recap',
      type: 'recap',
      title: 'Your jobs can now handle the real world',
      points: [
        'No retries by default (serverless auto-optimizes); retry interval measured from the failed attempt’s start; timeout applies **per attempt**.',
        'Run if has six options; unmet failure-conditions leave tasks **Excluded**, other unmet conditions **Upstream failed**.',
        'Leaf tasks decide the run outcome; upstream failure with good leaves = Succeeded with failures.',
        'If/else: `==`/`!=` compare strings, `<`/`>` compare numbers; dependents pick `(true)` or `(false)`.',
        'For each: inputs from JSON, task values or job parameters; `{{input}}`; concurrency default 1 iteration at a time.',
        'Run Job reuses a whole job; repair run reruns only what failed, with current settings.',
      ],
      closing: 'The job can now run itself well. Next: deciding *when* it runs, with schedules and data-driven triggers. ⏰',
    },
  ],
}
