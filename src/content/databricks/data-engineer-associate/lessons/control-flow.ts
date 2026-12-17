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
      title: 'A 2am alert that a retry would have prevented',
      body: 'The nightly job failed at 2:07am. The cause was one timeout from a vendor’s API. The engineer on call woke up and reran the job, and the job succeeded.\n\nA retry policy on that task would have called the API again a minute later without waking anyone. **Control flow** is the set of job features that handle such situations without a person. A job can retry a failed task, stop a task that hangs, react to failures, branch on a value, and loop over a list of inputs.',
      atWork:
        'Look through the team’s recent failure alerts for tasks that succeeded when someone reran them unchanged. Those tasks are candidates for a retry policy.',
    },
    {
      id: 'concept-retries',
      type: 'concept',
      title: 'Retries: running a failed task again',
      body: 'A retry helps when a failure is temporary, such as a network error. **In most configurations, a failed task is not retried by default.** Serverless jobs are the exception: Databricks may retry their failed tasks automatically, unless you turn serverless auto-optimization off.\n\nA task’s **Retries** setting defines a retry policy:\n\n• **Number of retries** (`max_retries`).\n• **Retry interval** (`min_retry_interval_millis`): the minimum time from the **start of the failed attempt** to the start of the retry. By default a retry starts immediately.\n• **Retry on timeout** (`retry_on_timeout`): off by default, so an attempt that times out is not retried.\n\nWhile a task waits for its next attempt, its status is **Waiting for retry**. The task counts as failed, and blocks its downstream tasks, only after the last retry has failed.',
      takeaways: [
        'By default a failed task is **not retried**, except on serverless, where Databricks may retry it automatically.',
        'The retry interval is a minimum wait, measured from the start of the failed attempt.',
        'A timed-out attempt is retried only with **retry on timeout** enabled.',
      ],
    },
    {
      id: 'concept-timeout',
      type: 'concept',
      title: 'Timeouts: stopping a task that hangs',
      body: 'A retry helps only when a task *fails*. A task that waits forever on a hung connection never fails, so the task needs a **timeout**.\n\nThe task’s settings have two limits, under **Metric thresholds → Run duration**:\n\n• **Timeout** is the maximum duration. When a task exceeds the timeout, Databricks stops the task and marks the task **Timed Out**.\n• **Warning** is the expected duration. When a task exceeds the warning threshold, the task keeps running, and Databricks can send a notification.\n\n**If a task has both a timeout and retries, the timeout applies to each attempt**, not to all attempts together.\n\nA job has the same two settings, under **Duration and streaming backlog thresholds** in the job details. There, Timeout and Warning apply to the whole run.',
      takeaways: [
        'Exceeding the Timeout stops the task and marks it **Timed Out**. Exceeding the Warning only notifies; the task keeps running.',
        'With retries, the timeout is **per attempt**.',
        'A job-level timeout limits the whole run.',
      ],
    },
    {
      id: 'mistake-retry-everything',
      type: 'mistake',
      title: 'Adding retries to every task',
      myth: '“Set every task to 10 retries and the job will almost never fail.”',
      reality:
        'Retries help only when the next attempt can succeed. A wrong column name fails the same way on every attempt, so ten retries only delay the failure alert, possibly by hours. Retrying a task that is **not idempotent** can also write the same data twice.\n\nAdd retries to tasks that can fail for temporary reasons, such as calls to an external API. A task that only transforms tables usually fails because of its code or its data, so let that task fail at once and notify someone.',
    },
    {
      id: 'tf-idempotent',
      type: 'truefalse',
      statement:
        'If a task appends data and then fails halfway, an automatic retry could write some rows twice unless the task is designed to be idempotent.',
      answer: true,
      explanation:
        'A retry re-runs the whole task from the start. Idempotent writes make a re-run produce the same result: `MERGE` on keys, `COPY INTO` with its file tracking, or overwriting one slice of the table with `replaceWhere`. A plain append does not, because the rows written before the failure stay in the table and the retry appends them again.',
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
        d: 'The Retries setting limits the number of attempts. After the third attempt times out, the task is not retried again.',
      },
      explanation:
        'In Lakeflow Jobs, **the timeout applies to each attempt**, including each retry. Two retries mean three attempts, each allowed 30 minutes, so about 90 minutes in total. Without retry on timeout enabled, the task would end as Timed Out after the first 30 minutes.',
      examObjective: OBJ_CONTROL,
    },
    {
      id: 'concept-runif',
      type: 'concept',
      title: 'Run if: which upstream results let a task run',
      body: 'By default a task runs only if **all** its upstream tasks succeeded. The **Run if** setting changes that condition. Run if has six options:\n\n• **All succeeded** (default)\n• **At least one succeeded**\n• **None failed**: no upstream task failed, and at least one ran\n• **All done**: every upstream task has finished, whatever the result\n• **At least one failed**\n• **All failed**\n\nWith Run if, a job can react to its own failures. A cleanup task that must run after both success and failure uses **All done**. A task that opens an incident ticket only when something failed uses **At least one failed**.',
      takeaways: [
        'The default Run if option is **All succeeded**.',
        'For a task that runs after both success and failure, such as cleanup, use **All done**.',
        'For a task that runs only after a failure, use **At least one failed** or **All failed**.',
      ],
    },
    {
      id: 'diagram-runif',
      type: 'diagram',
      title: 'Skipped tasks: Upstream failed or Excluded',
      spec: {
        kind: 'compare',
        left: {
          label: 'Upstream failed',
          tone: 'bad',
          items: [
            'Run if was: All succeeded, At least one succeeded or None failed',
            'Means: the task should have run, but an upstream failure blocked it',
            'Counts as **failed** for downstream tasks',
          ],
        },
        right: {
          label: 'Excluded',
          tone: 'neutral',
          items: [
            'Run if was: At least one failed or All failed. Also used for the If/else branch not taken',
            'Means: the task was not needed this time',
            'Counts as **successful** for downstream tasks',
          ],
        },
      },
      caption:
        'The status of a task whose Run if condition was not met. A failure-handling task that is not needed is Excluded, so the run still counts as Succeeded.',
    },
    {
      id: 'concept-statuses',
      type: 'concept',
      title: 'How the run’s final status is decided',
      body: 'The result of a job run depends on its **leaf tasks**. A leaf task is a task that no other task depends on.\n\n• **Succeeded**: all tasks succeeded.\n• **Succeeded with failures**: some tasks failed, but every leaf task succeeded. This happens when a load fails and an *All done* cleanup task then succeeds as the only leaf.\n• **Failed**: at least one leaf task failed. A leaf task marked Upstream failed counts as failed.',
      takeaways: [
        'A run is **Failed** when at least one leaf task failed.',
        'A run is **Succeeded with failures** when some tasks failed but every leaf task succeeded.',
      ],
    },
    {
      id: 'concept-excluded-spreads',
      type: 'concept',
      title: 'Excluded spreads to the tasks downstream',
      body: 'If **all** of a task’s dependencies are Excluded, the task is Excluded too, whatever its Run if setting. Even an *All done* task is then skipped.\n\nTo make sure a final task always runs, give the final task at least one dependency that is never Excluded, such as the first task in the job.\n\nOther task statuses to recognize are **Timed Out**, **Canceled** and **Disabled** (the task was switched off in the job settings).',
      takeaways: [
        'If all of a task’s dependencies are Excluded, the task is Excluded too.',
        'An *All done* task still needs one dependency that was not Excluded.',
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
        b: 'The ticket task runs when any load fails. On a clean night its condition is not met and the task is marked **Excluded**, which does not count as a failure.',
        c: 'None failed is the opposite: it runs when nothing failed.',
        d: 'All failed runs only if all three loads failed, so a single failed load would not open a ticket.',
      },
      explanation:
        'Run if **At least one failed** runs a task when any upstream dependency failed. When the condition is not met, the task is **Excluded**, which does not count as a failure, so a run where all loads succeed still counts as successful. **All done** would run the task every time.',
      examObjective: OBJ_CONTROL,
    },
    {
      id: 'concept-branching',
      type: 'concept',
      title: 'If/else: branching on a value',
      body: 'An **If/else condition** task compares two values and sends the run down a **true** or a **false** branch. A downstream task picks its branch in **Depends on**. For an If/else task named `check`, the choices are `check (true)`, which is the default, and `check (false)`. Tasks on the branch not taken are marked **Excluded**.\n\nEach of the two values can be a literal, a job parameter (`{{job.parameters.mode}}`), a task value (`{{tasks.validate.values.bad}}`) or another dynamic value reference. A task value used in a condition must be a number, a string or a boolean. A boolean becomes the string `"true"` or `"false"`.\n\nThe operators are `==`, `!=`, `>`, `>=`, `<` and `<=`. `==` and `!=` compare the values **as strings**. The other four compare the values **as numbers**.',
      takeaways: [
        'An If/else condition task branches on a task value, a parameter or another reference.',
        'Each downstream task depends on either the `(true)` or the `(false)` result.',
        '`==`/`!=` are string comparisons; `>`, `>=`, `<`, `<=` are numeric.',
      ],
    },
    {
      id: 'example-ifelse',
      type: 'example',
      title: 'Why 12.0 == 12 is false in an If/else task',
      intro: 'Four conditions and how they evaluate. In this run, `bad_rows` is 3 and `full_refresh` is `true`:',
      code: {
        language: 'text',
        content:
          '{{tasks.validate.values.bad_rows}}  >   0        # numeric: 3 > 0 → true\n12.0                                  ==  12       # string:  "12.0" vs "12" → FALSE\n12.0                                  >=  12       # numeric: 12.0 >= 12 → true\n{{job.parameters.full_refresh}}       ==  true     # string:  "true" == "true" → true',
      },
      explanation:
        'The second condition is false because the strings `"12.0"` and `"12"` differ. To test whether two numbers are equal, make the upstream task set the value in one fixed format, for example as an integer with `int(value)`. The strings then match.',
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
      body: 'A **For each** task runs one **nested task** once per item of an input list. The nested task can be of any type except another For each.\n\n**Inputs** can be a JSON array typed into the task (`["sales","orders"]` or `[{"table":"sales"},{"table":"orders"}]`), a task value reference (`{{tasks.list_tables.values.tables}}`) or a job parameter. Inside the nested task, `{{input}}` is the current item and `{{input.table}}` is a field of that item.\n\n**Concurrency** sets how many iterations run at once; the default is **1** (sequential). Downstream tasks depend on the For each task, not the nested task. Each iteration has its own status and output.\n\nFor each replaces two weaker designs. With one copied task per item, every change must be made in every copy. With a Python loop inside one notebook, all items share one task status.',
      takeaways: [
        'The inputs are a JSON array, a task value or a job parameter. `{{input}}` is the current item.',
        'The default concurrency is **1**. Raise the concurrency to run iterations in parallel.',
        'A For each task has exactly one nested task, which cannot be another For each.',
      ],
    },
    {
      id: 'example-foreach',
      type: 'example',
      title: 'Looping over a list of tables built at run time',
      intro: 'Task `list_tables` lists the tables in the bronze schema. A For each task then loops over that list:',
      code: {
        language: 'python',
        content:
          '# Notebook of task list_tables\ntables = [r.tableName for r in spark.sql(\n    "SHOW TABLES IN main.bronze").collect()]\ndbutils.jobs.taskValues.set(key="tables", value=tables)\n\n# For each task settings (UI):\n#   Inputs:       {{tasks.list_tables.values.tables}}\n#   Concurrency:  4\n#   Nested task:  notebook /Workspace/etl/to_silver\n#                 parameter  table = {{input}}',
      },
      explanation:
        'Each run builds the list again, so a new bronze table is processed without any change to the job. With concurrency 4, up to four tables are processed at the same time. The notebook `to_silver` reads the current table name with `dbutils.widgets.get("table")`.',
    },
    {
      id: 'concept-run-job',
      type: 'concept',
      title: 'Run Job: starting another job from a task',
      body: 'A **Run Job** task triggers another job in the same workspace and waits for it. The Run Job task can pass job parameters that override the other job’s defaults.\n\nRun Job lets several jobs reuse one job. For example, one team owns a job that ingests CRM data, and three other jobs start that job instead of copying its tasks.\n\nDatabricks does not support circular chains, where job A runs job B and job B runs job A. Databricks also does not support nesting more than three Run Job tasks.',
      takeaways: [
        'A Run Job task runs a complete job as one step of another job.',
        'Run Job tasks can pass job parameters, cannot form a cycle, and can nest at most three deep.',
      ],
    },
    {
      id: 'concept-repair',
      type: 'concept',
      title: 'Repair run: rerun only what failed',
      body: 'When a run fails, a **repair run** reruns **only the unsuccessful tasks and the tasks that depend on them**: failed, canceled, timed-out and Upstream failed tasks. A task that succeeded is not rerun, unless it depends on one of those tasks.\n\nRepaired tasks use the job’s **current** settings, so first fix the code or the cluster configuration, and then repair the run. A repair can override job parameters.\n\nRepair has three limits:\n\n• The job must have **two or more tasks**. A failed single-task job is started again with **Run now**.\n• The task graph must be the same as in the original run.\n• A single iteration of a For each task cannot be repaired. The whole For each task reruns.\n\nEach repaired task starts from the beginning, so its writes must be idempotent to avoid duplicates.',
      takeaways: [
        'A repair run reruns the unsuccessful tasks and the tasks that depend on them. Other successful tasks are not rerun.',
        'A repair uses the job’s current settings: fix first, then repair.',
        'Module 6 shows how to find the failed task in the run views.',
      ],
    },
    {
      id: 'diagram-controlflow',
      type: 'diagram',
      title: 'A job that combines the control-flow features',
      spec: {
        kind: 'flow',
        steps: [
          { label: 'Ingest', sublabel: 'retries 3 · timeout 20 min', tone: 'brand' },
          { label: 'Rows > 0 ?', sublabel: 'If/else on a task value', tone: 'warn' },
          { label: 'For each region', sublabel: 'EU · US · APAC, concurrency 3', tone: 'accent' },
          { label: 'Clean up', sublabel: 'Run if: All done; depends on Ingest and For each', tone: 'neutral' },
        ],
        arrows: ['task value', 'true', null],
      },
      caption:
        'Clean up depends on both Ingest and For each. If zero rows arrive, For each is Excluded. With For each as its only dependency, Clean up would be excluded too. The dependency on Ingest makes Clean up run every time.',
    },
    {
      id: 'mcq-controlflow',
      type: 'mcq',
      question:
        'A job must process 12 country datasets with identical logic, continue to publishing only if a validation step finds no bad rows, and always run a summary task at the end, whether earlier tasks succeeded or failed. Which combination implements this?',
      options: [
        { id: 'a', text: 'Twelve copies of the processing task; a validation notebook that raises an exception to stop the job; a summary task with the default Run if.' },
        { id: 'b', text: 'A For each task over the 12 countries; an If/else condition task on the validation task value; a summary task with Run if = All done, depending on all earlier tasks.' },
        { id: 'c', text: 'One notebook with a Python for-loop, an if-statement, and try/finally around everything.' },
        { id: 'd', text: 'A For each task; an If/else condition; a summary task with Run if = None failed, depending on all earlier tasks.' },
      ],
      correct: ['b'],
      optionFeedback: {
        a: 'With the default Run if (All succeeded), the summary task is skipped when something failed. Twelve copied tasks also mean that every change must be made twelve times.',
        b: 'For each handles the repetition, If/else gates publishing on the task value, and All done runs the summary regardless of outcome.',
        c: 'One notebook is one task, so the countries have no separate status, Lakeflow Jobs cannot run them in parallel, and a failure means rerunning everything.',
        d: 'None failed skips the summary when an earlier task failed, but the summary must run in that case too.',
      },
      explanation:
        'Each requirement maps to a Lakeflow Jobs control-flow feature. A **For each** task repeats the same logic for 12 countries. An **If/else condition** task reads a task value and decides whether publishing runs. **Run if: All done** runs the summary after both success and failure.',
      examObjective: OBJ_CONTROL,
    },
    {
      id: 'flash-runif',
      type: 'flashcard',
      front: 'What are the six Run if options? Which two mark the task **Excluded**, not Upstream failed, when the condition is not met?',
      back: 'All succeeded (default), At least one succeeded, None failed, All done, At least one failed, All failed.\n\n**At least one failed** and **All failed** mark the task **Excluded** when the condition is not met.',
    },
    {
      id: 'recap',
      type: 'recap',
      title: 'You can now control how a job runs',
      points: [
        'A failed task is not retried by default, except on serverless. A timeout applies to **each attempt**.',
        'Run if has six options. When the condition is not met, At least one failed and All failed mark the task **Excluded**; All succeeded, At least one succeeded and None failed mark the task **Upstream failed**.',
        'Leaf tasks decide whether a run failed. If other tasks failed but every leaf task succeeded, the run is **Succeeded with failures**.',
        'In an If/else task, `==` and `!=` compare strings; `>`, `>=`, `<` and `<=` compare numbers.',
        'For each runs one nested task per input item. `{{input}}` is the current item, and the default concurrency is 1.',
        'Run Job starts another job as a task. A repair run reruns only the unsuccessful tasks and their downstream tasks, with the current settings.',
      ],
      closing: 'Next: deciding *when* a job runs, with schedules and data-driven triggers. ⏰',
    },
  ],
}
