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
      title: 'An hourly schedule for files that arrive once a night',
      body: 'A partner delivers files “sometime during the night.” To be safe, the job runs every hour from midnight to 07:00. Most runs find **no new files** and still cost compute. One night the files land at 06:05, just after the 06:00 run, and wait 55 minutes for the next run.\n\nA clock fits this job poorly, because the job depends on an event: the files arriving. A trigger that reacts to new files avoids both the empty runs and the wait.',
      atWork:
        'Check a job’s run history for runs that processed zero new records. Many such runs suggest that the job needs a trigger that reacts to data instead of a schedule.',
    },
    {
      id: 'concept-trigger-menu',
      type: 'concept',
      title: 'The trigger types',
      body: 'A job’s **trigger** decides when runs start on their own:\n\n• **None (manual)**: runs start only from **Run now**, **Run now with different settings**, the Jobs API (`run-now`), or another job’s Run Job task. These manual starts also work when a trigger is set.\n• **Scheduled**: runs start at set times.\n• **File arrival**: a run starts when new files land in a Unity Catalog location.\n• **Table update**: a run starts when Unity Catalog tables change.\n• **Continuous**: the job is always running; a new run starts when the previous run ends.\n\nA job normally has **one trigger**. A preview feature, Multiple Triggers, allows up to five triggers per job. A **continuous** trigger can never be combined with another trigger. Two more trigger types are in Beta: model update and job completion (a run starts when another job completes).',
      takeaways: [
        'Trigger types: scheduled, file arrival, table update and continuous.',
        'A job without a trigger runs only when someone or something starts the job manually or through the API.',
        'A continuous trigger cannot be combined with another trigger.',
      ],
    },
    {
      id: 'concept-pause',
      type: 'concept',
      title: 'Pausing a trigger',
      body: 'Every trigger is either **Active** or **Paused**. Pausing a trigger stops new triggered runs. A run in progress continues, and manual runs still work. Pausing and resuming a trigger need the **CAN MANAGE** permission on the job.\n\nPause the trigger to stop a job during a migration or an incident without deleting the job and its run history.\n\nA **bundle** is a project folder that defines jobs and other Databricks resources as code; Module 5 teaches bundles. Deploying a bundle in development mode pauses every schedule and trigger in the bundle, so a developer’s copy of a production job does not start on its own.',
      takeaways: [
        'A paused trigger starts no new runs. The current run finishes, and manual runs still work.',
        'To stop a job temporarily, pause the trigger instead of deleting the job.',
      ],
    },
    {
      id: 'concept-scheduled',
      type: 'concept',
      title: 'Scheduled triggers: simple and advanced',
      body: 'A scheduled trigger has two modes.\n\n• **Simple**: an interval, such as every 15 minutes or every day. You cannot choose the time of the first run.\n• **Advanced**: a period, a start time and a **time zone**. **Show Cron Syntax** lets you write a **Quartz cron** expression for anything more specific, such as “06:00 on weekdays”.\n\nDatabricks enforces a **minimum of 10 seconds** between scheduled runs. A scheduled run can also start several minutes late, so schedules do not suit low-latency work. Use a continuous job for near-real-time processing.\n\nThe time zone matters when daylight saving time begins or ends: in a time zone with daylight saving time, an hourly run can be skipped or appear an hour or two late. Use **UTC** when the interval must stay fixed. Use the local time zone when the job must run at a local clock time.',
      takeaways: [
        'Simple mode sets an interval. Advanced mode sets the start time, the time zone and Quartz cron.',
        'Scheduled runs are at least 10 seconds apart, and schedules are not for low-latency work.',
        'Use UTC for fixed intervals and the local time zone for local deadlines.',
      ],
    },
    {
      id: 'example-quartz',
      type: 'example',
      title: 'Reading Quartz cron',
      intro:
        'Quartz cron has **six** required fields (plus an optional year), and the first field is **seconds**. Unix cron has five fields and starts with minutes:',
      code: {
        language: 'text',
        content:
          '# sec  min   hour  day-of-month  month  day-of-week\n  0    30    2     *             *      ?           # every day at 02:30:00\n  0    0/15  *     *             *      ?           # every 15 minutes\n  0    0     6     ?             *      MON-FRI     # 06:00 on weekdays\n  0    0     1     1             *      ?           # 01:00 on the 1st of each month\n\n# Unix cron (not accepted as-is):  30 2 * * *',
      },
      explanation:
        '`?` means “no specific value”. Quartz requires `?` in **either** day-of-month **or** day-of-week, because values in both fields could contradict each other. In the minutes field, `0/15` means “starting at minute 0, every 15 minutes”. Dashboard and SQL alert schedules, covered in the next lesson, use the same Quartz syntax.',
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
      title: 'Data-driven triggers: run when data arrives',
      body: 'Two triggers start runs on **data events** instead of at set times:\n\n• **File arrival** watches a storage location and starts a run when new files land. The trigger replaces a schedule that repeatedly checks a landing zone.\n• **Table update** watches Unity Catalog tables and starts a run when their data changes. The trigger links pipelines **by data dependency**: a gold table can be rebuilt whenever its silver table changes, whichever job or team changed the silver table.\n\nWith both triggers, a run starts only when there is new data. No compute is spent on empty runs, and the result is updated soon after the source.',
      takeaways: [
        'File arrival reacts to new files in a Unity Catalog volume or external location.',
        'Table update reacts to data changes in Unity Catalog tables.',
        'Data-driven triggers avoid empty runs, and freshness follows the source.',
      ],
    },
    {
      id: 'concept-file-arrival',
      type: 'concept',
      title: 'File arrival triggers: requirements and limits',
      body: 'The monitored path must be a Unity Catalog **volume**, an **external location**, or a subpath of one. The trigger also checks all subfolders. Creating the trigger requires read access to the location (`READ VOLUME` or `READ FILES`) and CAN MANAGE on the job.\n\nDatabricks tries to check for new files **every minute**. Only **new** files count: overwriting a file with the same name normally does not start a run. The path cannot contain wildcards.\n\nTwo limits apply when **file events** (storage notifications, from the Auto Loader lesson) are not enabled on the external location: at most **50 jobs per workspace** with a file arrival trigger, and at most **10,000 files** in the monitored path. Databricks recommends enabling file events, which removes both limits.\n\nThe trigger only starts the run. The task should use **Auto Loader** or `COPY INTO` to load only the new files.',
      takeaways: [
        'The path must be in a Unity Catalog **volume** or **external location**, without wildcards.',
        'New files start a run; overwritten files normally do not.',
        'Without file events, the limits are 50 jobs per workspace and 10,000 files per monitored path.',
      ],
    },
    {
      id: 'concept-trigger-settings',
      type: 'concept',
      title: 'Cooldown and debounce',
      body: 'File arrival and table update triggers share two advanced settings, both in seconds:\n\n• **Minimum time between triggers** is a **cooldown**. After a run completes, the trigger starts no new run until this much time has passed.\n• **Wait after last change** is a **debounce**. The trigger waits until no new file or table change has arrived for this long. Each new change resets the timer.\n\nSuppose a partner uploads 300 files over ten minutes. Without a debounce, the first file starts a run, and that run sees only part of the batch. With a wait of a few minutes after the last change, one run processes the whole batch.\n\nIf both settings are used, the cooldown applies first, then the wait.',
      takeaways: [
        'Minimum time between triggers is a cooldown that limits how often runs start.',
        'Wait after last change is a debounce that lets a batch finish landing.',
      ],
    },
    {
      id: 'concept-table-update',
      type: 'concept',
      title: 'Table update triggers',
      body: 'A table update trigger watches one or more Unity Catalog objects: managed Delta or Iceberg tables, external Delta tables, materialized views, streaming tables, and views built on them.\n\nWith several tables, a run starts either when **any** of the tables is updated or only when **all** of them have been updated. Choose *all* for a gold table built from three silver tables that must all be fresh.\n\nThe job’s Run as identity needs `SELECT` on the tables plus `USE CATALOG` and `USE SCHEMA`. One trigger watches up to **25 tables**, and watching more than 10 tables requires file events. A task can read which tables changed from `{{job.trigger.table_update.updated_tables}}`.',
      takeaways: [
        'A run starts when **any** watched table is updated, or only when **all** are.',
        'One trigger watches up to 25 tables.',
        'The Run as identity needs `SELECT`, `USE CATALOG` and `USE SCHEMA`.',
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
            'Starts at set times, with or without new data',
            'Predictable timing and load',
            'Fits deadlines: “ready by 07:00”',
            'Risk: empty runs, or data that arrives just after a run',
          ],
        },
        right: {
          label: 'Data-driven (file arrival / table update)',
          tone: 'good',
          items: [
            'Starts when new data arrives',
            'No empty runs; freshness follows the source',
            'Fits irregular arrival and upstream dependencies',
            'Risk: unpredictable timing and load',
          ],
        },
      },
      caption:
        'Use a schedule when the requirement is a time. Use a data-driven trigger when data arrives irregularly or comes from another pipeline.',
    },
    {
      id: 'mistake-poll',
      type: 'mistake',
      title: 'Frequent polling is not event-driven',
      myth: '“Files arrive irregularly, so we run every 10 minutes to check. That is basically event-driven.”',
      reality:
        'Running every 10 minutes is polling. The job starts 144 times a day, most runs find nothing, and every run costs compute. New files can still wait up to 10 minutes. A **file arrival trigger** is event-driven: a run starts only when files have landed, usually within about a minute.',
    },
    {
      id: 'mcq-triggers',
      type: 'mcq',
      question:
        'Pick the trigger for each job: (1) a report that must be generated at 07:00 every day; (2) a load of partner CSV files that land in a Unity Catalog volume at unpredictable times; (3) a gold table that must be rebuilt whenever another team’s job updates its silver source table.',
      options: [
        { id: 'a', text: '(1) scheduled, (2) file arrival, (3) table update' },
        { id: 'b', text: '(1) file arrival, (2) scheduled every 5 minutes, (3) continuous' },
        { id: 'c', text: '(1) table update, (2) table update, (3) scheduled' },
        { id: 'd', text: 'All three scheduled, with generous time margins' },
      ],
      correct: ['a'],
      optionFeedback: {
        a: 'A fixed time needs a schedule, irregular files need file arrival, and a dependency on another team’s table needs table update.',
        b: 'The 07:00 report needs a schedule, checking for files every 5 minutes causes empty runs, and a continuous job would run even when the silver table has not changed.',
        c: 'The 07:00 report needs a schedule, files landing in a volume are not table updates, and the gold table should follow changes to the silver table.',
        d: 'A schedule suits only the report. For the other two jobs, time margins add delay and still allow empty runs.',
      },
      explanation:
        'The requirement points to the trigger. A fixed **time** needs a scheduled trigger. Files that arrive at **unpredictable** times need a file arrival trigger. A dependency on **another pipeline’s output table** needs a table update trigger, which starts a run when the table changes, whichever job changed the table.',
      examObjective: OBJ_CHOOSE,
    },
    {
      id: 'mcq-file-arrival',
      type: 'mcq',
      question:
        'A job with a file arrival trigger on a Unity Catalog volume starts several runs whenever a partner uploads a batch of about 300 files over 10 minutes, and the first run processes only part of the batch. What is the best fix?',
      options: [
        { id: 'a', text: 'Set **Wait after last change** on the trigger to a few minutes.' },
        { id: 'b', text: 'Replace the trigger with a schedule that runs every 10 minutes.' },
        { id: 'c', text: 'Add a wildcard such as `*.csv` to the monitored path.' },
        { id: 'd', text: 'Set **Retries** on the task to 3.' },
      ],
      correct: ['a'],
      optionFeedback: {
        a: 'Each new file resets the timer, so a run starts only after the uploads have stopped.',
        b: 'A scheduled run can also start in the middle of an upload, and a schedule adds empty runs.',
        c: 'File arrival paths do not support wildcards, and filtering by extension would not stop runs from starting mid-batch.',
        d: 'No run failed, and retries do not change when runs start.',
      },
      explanation:
        'File arrival and table update triggers have two advanced settings. **Wait after last change** delays the run until no new file has arrived for the given time, so one run processes the complete batch. **Minimum time between triggers** is a cooldown that limits how often runs start, but the cooldown does not check whether a batch is complete.',
      examObjective: OBJ_SCHEDULE,
    },
    {
      id: 'concept-continuous',
      type: 'concept',
      title: 'Continuous jobs',
      body: 'A **continuous** trigger keeps **one run active** at all times. When that run succeeds or fails, the next run starts within about a minute. Databricks recommends continuous jobs for streaming workloads that should always be on.\n\nA continuous job follows different rules from other jobs:\n\n• **No retry policies.** Failed tasks are retried with exponential backoff (longer and longer waits), up to 3 times for a single-task job. After the last retry, the run is canceled and a new run starts.\n• **No task dependencies.** One task cannot wait for another.\n• **Pausing** stops the job. **Restart run** applies a changed configuration.\n• On serverless compute, the streaming code must use a trigger that ends, such as `availableNow`. The job then starts the next run.',
      takeaways: [
        'A continuous job always has one active run, and a new run starts when the previous run ends.',
        'A continuous job has no retry policies (failures are retried with backoff) and no task dependencies.',
        'To stop a continuous job, pause the job.',
      ],
    },
    {
      id: 'concept-concurrency',
      type: 'concept',
      title: 'Overlapping runs and queueing',
      body: 'A trigger can fire while the previous run is still in progress. **Maximum concurrent runs** (`max_concurrent_runs`) sets how many runs of the job may be active at once. The default is **1 run**.\n\nThe **queueing** setting decides what happens to a run above the limit:\n\n• **Queueing on**: the extra run waits in the **Queued** state for up to 48 hours and starts when capacity is available. Queueing is on by default for jobs created in the UI since April 2024. Runs also queue when the workspace reaches its own limit on active runs.\n• **Queueing off**: the extra run is **skipped**.\n\nRaise the maximum only if the runs are independent. Two runs of the same incremental load that write to one table at the same time can cause duplicates and write conflicts.',
      takeaways: [
        'Maximum concurrent runs is **1** by default.',
        'With queueing on, extra runs are **Queued**. With queueing off, extra runs are **Skipped**.',
        'Allow overlapping runs only when the runs are independent.',
      ],
    },
    {
      id: 'mcq-continuous',
      type: 'mcq',
      question:
        'A Structured Streaming notebook must run around the clock and restart automatically if it stops. The engineer creates a job with a continuous trigger and tries to set Retries = 5 and a dependency on a setup task. What happens?',
      options: [
        { id: 'a', text: 'Both settings work as they do in any other job.' },
        { id: 'b', text: 'Neither setting is available, and failures are retried automatically.' },
        { id: 'c', text: 'The retries work, but the setup task runs only once.' },
        { id: 'd', text: 'Both settings are accepted, but the job switches to a schedule.' },
      ],
      correct: ['b'],
      optionFeedback: {
        a: 'Continuous jobs exclude both retry policies and task dependencies.',
        b: 'Continuous jobs retry failures with exponential backoff instead of a retry policy, and they do not support task dependencies.',
        c: 'Retry policies are not available at all in a continuous job.',
        d: 'A continuous job never switches to a schedule; the job keeps one run active.',
      },
      explanation:
        'A **continuous** job keeps one run active and starts a new run when the previous run ends. Retry policies cannot be configured, because failures are retried automatically with exponential backoff. Task dependencies are not supported either, so the setup work belongs in the notebook itself or in a separate job.',
      examObjective: OBJ_SCHEDULE,
    },
    {
      id: 'flash-triggers',
      type: 'flashcard',
      front: 'Name the Lakeflow Jobs trigger types and what starts a run for each.',
      back: '**Scheduled**: a set time (simple interval or Quartz cron). **File arrival**: new files in a Unity Catalog volume or external location. **Table update**: changes to any or all of the watched Unity Catalog tables. **Continuous**: the end of the previous run. **None**: a manual or API start.',
    },
    {
      id: 'recap',
      type: 'recap',
      title: 'You now know how to choose a job’s trigger',
      points: [
        'A scheduled trigger uses a simple interval, or an advanced schedule with a time zone and **Quartz cron** (seconds first, `?` in one day field).',
        'A file arrival trigger watches a Unity Catalog volume or external location for new files, about once a minute.',
        'A table update trigger watches up to 25 Unity Catalog tables and reacts when any or all of them change.',
        '**Minimum time between triggers** limits how often runs start; **Wait after last change** lets a batch finish landing.',
        'A continuous job keeps one run active, without retry policies or task dependencies.',
        'Maximum concurrent runs is 1 by default; extra runs are queued, or skipped when queueing is off.',
        'Pausing a trigger stops new runs without deleting the job.',
      ],
      closing: 'Jobs now start at the right moment. Next: how to find out when a job fails, runs long, or loads data that looks wrong. 🔔',
    },
  ],
}
