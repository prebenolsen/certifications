import type { Lesson } from '@/types/content'

const OBJ_SCHEDULE =
  'Implement job schedules using Lakeflow Jobs with an understanding of trigger types (scheduled, file arrival, and table update)'
const OBJ_CHOOSE =
  'Choose between time‑based and data‑driven triggers based on data availability and pipeline dependencies.'

/**
 * Lesson: job triggers — manual, scheduled (Quartz cron), file arrival, table
 * update, continuous — plus pause/resume and concurrent runs/queueing.
 * Maps to exam Section 4 (implement job schedules with an understanding of
 * trigger types; choose between time-based and data-driven triggers).
 *
 * v2: Quartz cron, simple vs advanced schedules, time zones, file arrival and
 * table update settings and limits, continuous jobs, max concurrent runs and
 * queueing. Facts: research/verify-jobs-cicd-optimization.md §7 and the
 * "Added by orchestration author" section (multiple triggers Beta).
 */
export const triggersSchedulingLesson: Lesson = {
  id: 'triggers-scheduling',
  title: 'Triggers: when should the job run?',
  summary:
    'Cron schedules, file-arrival and table-update triggers, continuous jobs, overlapping runs, and how to choose between time-based and data-driven triggers.',
  status: 'complete',
  cards: [
    {
      id: 'hook',
      type: 'scenario',
      eyebrow: 'Why this matters',
      title: 'The job that runs on nothing',
      body: 'A partner delivers files “sometime during the night.” To be safe, the job runs hourly from midnight. Most runs find **nothing** and burn compute anyway. On the night the files land at 06:59, the 06:00 run misses them and the data is an hour stale.\n\nPolling on a clock for an event-shaped problem gives waste *and* staleness. The trigger is a design decision, not a detail.',
      atWork:
        'Check a job’s run history for runs that processed zero new records. Each such run hints that the trigger type is wrong.',
    },
    {
      id: 'concept-trigger-menu',
      type: 'concept',
      title: 'The trigger menu',
      body: 'A job’s **trigger** decides when runs start on their own:\n\n• **None (manual)**: runs start only from **Run now**, **Run now with different parameters**, the Jobs API (`run-now`), or another job’s Run Job task. These manual starts work whatever trigger is set.\n• **Scheduled**: on a clock.\n• **File arrival**: when new files land in a Unity Catalog location.\n• **Table update**: when Unity Catalog tables change.\n• **Continuous**: always running; a new run starts when the previous one ends.\n\nThe exam assumes the classic model: **one trigger per job**. A Beta now allows up to five triggers per job, but a **continuous** trigger never combines with others. Model update and job completion triggers also exist in Beta.',
      takeaways: [
        'Trigger types: scheduled, file arrival, table update, continuous; none = manual.',
        'Manual and API runs are always possible.',
        'Think “one trigger per job”; a continuous trigger never combines with others.',
      ],
    },
    {
      id: 'concept-pause',
      type: 'concept',
      title: 'Pausing a trigger',
      body: 'Every trigger is either **Active** or **Paused**. Pausing stops new triggered runs; a run in progress continues, and manual runs still work. Resuming re-arms the trigger. Pausing needs **CAN MANAGE** on the job.\n\nPause to stop a schedule during a migration or incident without deleting the job and its history. A bundle’s development mode pauses every schedule and trigger it deploys, so a developer’s copy of a production job never fires by itself.',
      takeaways: [
        'Paused = no new triggered runs; current run finishes; manual runs still allowed.',
        'Pause, don’t delete, to stop a job temporarily.',
      ],
    },
    {
      id: 'concept-scheduled',
      type: 'concept',
      title: 'Scheduled triggers: simple and advanced',
      body: 'A scheduled trigger has two modes.\n\n• **Simple**: an interval, such as every 15 minutes or every day. Easy, but you cannot choose the time of the first run.\n• **Advanced**: period, start time and **time zone**. **Show Cron Syntax** lets you write a **Quartz cron** expression for anything more specific (“06:00 on weekdays”).\n\nTwo rules: Databricks enforces a **minimum of 10 seconds** between runs, and the scheduler “is not intended for low-latency jobs.” For near-real-time work, use a continuous job or streaming.\n\nTime zones matter around daylight saving time: in a DST zone, hourly runs can be skipped or doubled at the switch. Use **UTC** when the requirement is a fixed interval, not a local wall-clock time.',
      takeaways: [
        'Simple = interval. Advanced = start time, time zone, Quartz cron.',
        'Minimum 10 seconds between runs; schedules are not for low latency.',
        'Fixed intervals → UTC; local deadlines → local time zone.',
      ],
    },
    {
      id: 'example-quartz',
      type: 'example',
      title: 'Reading Quartz cron',
      intro:
        'Quartz cron has **six** fields (plus an optional year), and the first one is **seconds**. Unix cron has five fields and starts with minutes:',
      code: {
        language: 'text',
        content:
          '# sec  min   hour  day-of-month  month  day-of-week\n  0    30    2     *             *      ?           # every day at 02:30:00\n  0    0/15  *     *             *      ?           # every 15 minutes\n  0    0     6     ?             *      MON-FRI     # 06:00 on weekdays\n  0    0     1     1             *      ?           # 01:00 on the 1st of each month\n\n# Unix cron (not accepted as-is):  30 2 * * *',
      },
      explanation:
        '`?` means “no specific value”. Quartz requires `?` in **either** day-of-month **or** day-of-week, since setting both fields could contradict. In the minutes field, `0/15` means “starting at minute 0, every 15 minutes”. Dashboard and SQL alert schedules use the same Quartz syntax.',
    },
    {
      id: 'tf-cron',
      type: 'truefalse',
      statement:
        'To run a Lakeflow job daily at 02:30, the cron expression `30 2 * * *` can be pasted into the schedule’s cron syntax field unchanged.',
      answer: false,
      explanation:
        'Lakeflow Jobs uses **Quartz** cron, which starts with a **seconds** field and needs `?` in either day-of-month or day-of-week. Daily at 02:30 is `0 30 2 * * ?`. `30 2 * * *` is five-field Unix cron.',
    },
    {
      id: 'concept-datadriven',
      type: 'concept',
      title: 'Data-driven triggers: run when data shows up',
      body: 'Two triggers fire on **data events** instead of the clock:\n\n• **File arrival** watches a storage location: new files → run. File arrival replaces polling a landing zone.\n• **Table update** watches Unity Catalog tables: a new commit → run. Table update chains pipelines **by data dependency**: “rebuild gold whenever silver changes,” whichever job or team changed silver.\n\nBoth triggers answer “when should this run?” with “when there is something to do”: no empty runs, and latency that follows the data.',
      takeaways: [
        'File arrival: files landing in a UC volume or external location.',
        'Table update: commits to UC tables.',
        'Data-driven triggers mean zero empty runs; freshness follows the source.',
      ],
    },
    {
      id: 'concept-file-arrival',
      type: 'concept',
      title: 'File arrival triggers: requirements and limits',
      body: 'The monitored path must be governed by **Unity Catalog**: a **volume**, an **external location**, or a subpath of one. Ungoverned cloud paths are not allowed. Setup requires **READ** on the location (`READ VOLUME` or `READ FILES`) and CAN MANAGE on the job.\n\nDatabricks checks for new files about **every minute** (best effort). Only **new** files count: overwriting a file with the same name does not trigger a run. The path cannot contain wildcards.\n\nWithout **file events** enabled on the external location, limits apply: at most **50 jobs per workspace** with file arrival triggers, and at most **10,000 files** in the monitored location. Enabling file events (recommended) removes the file limit.\n\nThe trigger says *that* files arrived, not *which* files. The task should use **Auto Loader** or `COPY INTO` to pick up exactly the new files.',
      takeaways: [
        'Location: UC **volume** or **external location**; no wildcards.',
        'New files only; overwrites do not trigger.',
        'Without file events: at most 50 jobs per workspace and 10,000 files per location.',
      ],
    },
    {
      id: 'concept-trigger-settings',
      type: 'concept',
      title: 'Cooldown and debounce',
      body: 'File arrival and table update triggers share two advanced settings:\n\n• **Minimum time between triggers (seconds)**: a **cooldown**. After a triggered run, no new run is triggered until this much time has passed. For table update, the cooldown counts from when the previous run completes.\n• **Wait after last change (seconds)**: a **debounce**. The trigger waits until no new file or table change has arrived for this long; each new change resets the timer.\n\nWhy the debounce matters: a partner uploading 300 files over ten minutes would otherwise start a run on the first file, and that run would see only part of the batch. Waiting a few minutes after the last change lets one run see the whole batch. If both settings are used, the minimum interval applies first, then the wait.',
      takeaways: [
        'Minimum time between triggers = cooldown, limits run frequency.',
        'Wait after last change = debounce, lets a batch finish landing.',
      ],
    },
    {
      id: 'concept-table-update',
      type: 'concept',
      title: 'Table update triggers',
      body: 'A table update trigger watches one or more Unity Catalog tables: managed Delta or Iceberg tables, external Delta tables, materialized views, streaming tables, and views built on them.\n\nWith several tables, a run starts when **any** of them is updated, or only when **all** have been. *All* fits a gold table built from three silver tables that must all be fresh.\n\nThe job’s Run as identity needs `SELECT` on the tables plus `USE CATALOG` and `USE SCHEMA`. One trigger watches up to **25 tables**; more than 10 tables requires file events. In the task, `{{job.trigger.table_update.updated_tables}}` says which tables changed.',
      takeaways: [
        '**Any** table updated vs **all** tables updated.',
        'Up to 25 tables; Run as needs SELECT + USE CATALOG + USE SCHEMA.',
        'Table update triggers chain jobs by data, not by clock.',
      ],
    },
    {
      id: 'diagram-triggers',
      type: 'diagram',
      title: 'Time-based vs data-driven',
      spec: {
        kind: 'compare',
        left: {
          label: 'Time-based (scheduled)',
          tone: 'brand',
          items: [
            'Fires on the clock, data or not',
            'Predictable timing and load',
            'Fits deadlines: “ready by 07:00”',
            'Risk: empty runs, or just-missed data',
          ],
        },
        right: {
          label: 'Data-driven (file arrival / table update)',
          tone: 'good',
          items: [
            'Fires when new data exists',
            'No wasted runs; fresh as the source',
            'Fits irregular arrival and upstream dependencies',
            'Risk: unpredictable timing and load',
          ],
        },
      },
      caption:
        'Deadline-shaped requirement → clock. Event-shaped requirement or dependency on another pipeline’s output → data trigger.',
    },
    {
      id: 'mistake-poll',
      type: 'mistake',
      title: 'Polling for events',
      myth: '“Files arrive irregularly, so we run every 10 minutes to check. That is basically event-driven.”',
      reality:
        'Running every 10 minutes is polling: 144 runs a day, most doing nothing, each paying start-up and compute, and still up to 10 minutes stale. A **file arrival trigger** is event-driven: no empty runs, and processing starts within about a minute of the data landing.',
    },
    {
      id: 'mcq-triggers',
      type: 'mcq',
      question:
        'Pick the trigger for each: (1) a report that must be on the CFO’s desk at 07:00 daily; (2) partner CSVs landing in a Unity Catalog volume at unpredictable times; (3) a gold table that must be rebuilt whenever its silver source table gets new data, which another team’s job writes.',
      options: [
        { id: 'a', text: '1 → scheduled · 2 → file arrival · 3 → table update' },
        { id: 'b', text: '1 → file arrival · 2 → scheduled every 5 minutes · 3 → continuous' },
        { id: 'c', text: '1 → table update · 2 → table update · 3 → scheduled' },
        { id: 'd', text: 'All three → scheduled, with generous margins' },
      ],
      correct: ['a'],
      optionFeedback: {
        a: 'Deadline → clock; files landing irregularly → file arrival; dependency on another pipeline’s table → table update.',
        b: 'The CFO deadline is time-shaped, and 5-minute polling is the empty-runs anti-pattern.',
        c: 'Reversed: the deadline case is the one that belongs on a clock, and files in a volume are not table commits.',
        d: 'Generous margins mean stale data and wasted runs, by design.',
      },
      explanation:
        'Read the shape of the requirement. A **time** (“by 07:00”) → scheduled trigger. Data arriving at **unpredictable** times → file arrival. A dependency on **another pipeline’s output table** → table update, which fires on the commit whoever wrote it.',
      examObjective: OBJ_CHOOSE,
    },
    {
      id: 'mcq-file-arrival',
      type: 'mcq',
      question:
        'A job with a file arrival trigger on a Unity Catalog volume starts several runs whenever a partner uploads a batch of about 300 files over 10 minutes, and the first run processes only part of the batch. What is the best fix?',
      options: [
        { id: 'a', text: 'Set **Wait after last change** to a few minutes so a run starts only once uploads have stopped.' },
        { id: 'b', text: 'Switch to a schedule that runs every 10 minutes.' },
        { id: 'c', text: 'Add a wildcard such as `*.csv` to the monitored path.' },
        { id: 'd', text: 'Set the task’s retries to 3.' },
      ],
      correct: ['a'],
      optionFeedback: {
        a: 'Wait after last change is a debounce: each new file resets the timer, so one run sees the whole batch.',
        b: 'Polling still splits a batch that straddles a tick, and adds empty runs.',
        c: 'File arrival paths do not support wildcards, and filtering by extension would not stop runs starting mid-batch.',
        d: 'Nothing failed; retries do not change when runs start.',
      },
      explanation:
        'File arrival and table update triggers have two advanced settings. **Wait after last change** delays the run until no new file has arrived for the given time, so a batch lands completely first. **Minimum time between triggers** is a cooldown between runs. Both settings reduce partial-batch and duplicate runs.',
      examObjective: OBJ_SCHEDULE,
    },
    {
      id: 'concept-continuous',
      type: 'concept',
      title: 'Continuous jobs',
      body: 'A **continuous** trigger keeps a job always running: exactly **one active run** at a time. When that run ends, in success or failure, the next run starts within about a minute. A continuous trigger suits a streaming workload that should never stop.\n\nA continuous trigger changes other job rules:\n• **No retry policies.** Failed tasks are retried with exponential backoff instead (up to 3 times for a single-task job); then the run is canceled and a new one starts.\n• **No task dependencies.** A continuous job is not a DAG.\n• Stop a continuous job by **pausing** it; use **Restart run** to pick up a configuration change.\n• On serverless, the streaming code must use a bounded trigger such as `availableNow`.',
      takeaways: [
        'Continuous = one run always active, restarted automatically.',
        'No retry policies (backoff instead), no task dependencies.',
        'Stop a continuous job with pause; a continuous trigger can’t be combined with other triggers.',
      ],
    },
    {
      id: 'concept-concurrency',
      type: 'concept',
      title: 'Overlapping runs and queueing',
      body: 'If a trigger fires while the previous run is still going, **maximum concurrent runs** (`max_concurrent_runs`) decides what happens. The limit is **1 run by default** for new jobs.\n\nWith **queueing** enabled, the extra run waits in the **Queued** state for up to 48 hours and starts when a slot frees up. Queueing is the default for jobs created in the UI since April 2024. Runs also queue when workspace-wide concurrency limits are reached. With queueing **off**, a run that would exceed the limit is **skipped**.\n\nRaise the limit only if runs are independent. Two runs of the same incremental load writing one table at once are a classic source of duplicates and conflicts.',
      takeaways: [
        'Max concurrent runs: default **1** run.',
        'Queueing on (default) → extra runs **Queued**; off → **Skipped**.',
        'Allow overlap only for runs that are truly independent.',
      ],
    },
    {
      id: 'mcq-continuous',
      type: 'mcq',
      question:
        'A Structured Streaming notebook must run around the clock and restart automatically if it stops. The engineer creates a job with a continuous trigger and tries to set Retries = 5 and a dependency on a setup task. What happens?',
      options: [
        { id: 'a', text: 'Both settings work as in any job.' },
        { id: 'b', text: 'Neither setting is available: continuous jobs do not support retry policies or task dependencies; failures are retried automatically with exponential backoff.' },
        { id: 'c', text: 'Retries work, but the setup task runs only once.' },
        { id: 'd', text: 'The job falls back to a schedule every minute.' },
      ],
      correct: ['b'],
      optionFeedback: {
        a: 'Continuous jobs exclude both retry policies and task dependencies.',
        b: 'Continuous mode replaces retry policies with automatic exponential backoff and starts a new run after a run ends; dependencies are not supported.',
        c: 'Retry policies are not available at all in a continuous job.',
        d: 'There is no such fallback; a continuous job keeps exactly one run active.',
      },
      explanation:
        'A **continuous** Lakeflow job keeps one run active and starts a new one when it ends. Restarting is built in, so retry policies cannot be configured; failed tasks are retried with exponential backoff instead. Task dependencies cannot be used. Setup work belongs in the notebook itself or in a separate job.',
      examObjective: OBJ_SCHEDULE,
    },
    {
      id: 'flash-triggers',
      type: 'flashcard',
      front: 'Name the Lakeflow Jobs trigger types and what starts a run for each.',
      back: '**Scheduled**: a time (simple interval or Quartz cron). **File arrival**: new files in a UC volume or external location. **Table update**: commits to UC tables (any or all). **Continuous**: the previous run ended. **None**: manual or API only.',
    },
    {
      id: 'recap',
      type: 'recap',
      title: 'Your jobs now start themselves, sensibly',
      points: [
        'Scheduled triggers: simple interval or advanced with time zone and **Quartz cron** (seconds first, `?`).',
        'File arrival: UC volume/external location, new files only, ~1-minute checks, job and file-count limits without file events.',
        'Table update: any/all of up to 25 UC tables; chains pipelines by data.',
        'Cooldown (minimum time between triggers) and debounce (wait after last change).',
        'Continuous: one active run, no retry policies, no dependencies.',
        'Max concurrent runs defaults to 1; extra runs queue (or are skipped without queueing). Pause instead of deleting.',
      ],
      closing: 'Jobs now run on time. Next: knowing when jobs fail, run long, or produce numbers someone should look at. 🔔',
    },
  ],
}
