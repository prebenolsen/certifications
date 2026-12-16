import type { Lesson } from '@/types/content'

const OBJ_TASKS =
  'Configure common tasks (notebook, SQL query, dashboard, and pipeline tasks) and their dependencies using Lakeflow Jobs and its DAG‑based task graph'
const OBJ_MONITOR =
  'Use the Lakeflow Jobs UI to monitor pipeline health by interpreting job statuses, viewing DAG‑based task graphs to spot upstream blockers, and tracking pipeline run times and failure rates.'

/**
 * Lesson: notifications, SQL alerts, and dashboards on a schedule.
 * Maps to exam Section 4 (dashboard and SQL tasks) and Section 6 (monitor
 * pipeline health).
 *
 * New in the v2 rebuild. Facts: research/verify-jobs-cicd-optimization.md §8
 * and the "Added by orchestration author" section (SQL alerts, dashboard
 * schedules, dashboard task).
 */
export const jobNotificationsLesson: Lesson = {
  id: 'job-notifications',
  title: 'Notifications, alerts & scheduled dashboards',
  summary:
    'Job and task notifications and their destinations, duration warnings vs timeouts, SQL alerts that watch the data, and refreshing dashboards on a schedule or at the end of a job.',
  status: 'complete',
  cards: [
    {
      id: 'hook',
      type: 'scenario',
      eyebrow: 'Why this matters',
      title: 'Three ways to find out too late',
      body: 'Saturday 02:10: the nightly job fails. Nobody knows until Monday, when a manager asks why the dashboard still shows Friday.\n\nAnother week, every run succeeds, but one run takes five hours instead of forty minutes and collides with the morning refresh.\n\nA third week, everything is green and on time, yet yesterday’s revenue loaded as zero because a source sent an empty file.\n\nThree blind spots: **did the job fail**, **did the job run long**, **is the data plausible**. Lakeflow Jobs notifications cover the first two blind spots; **SQL alerts** cover the third.',
      atWork:
        'A pipeline that only reports problems when a human opens a page is not monitored.',
    },
    {
      id: 'concept-notification-events',
      type: 'concept',
      title: 'What a job can notify about',
      body: 'Notifications are configured per job and per task, by event:\n\n• **Start**: a run began.\n• **Success**: the run finished successfully. *Succeeded with failures* counts as success.\n• **Failure**: the run failed.\n• **Duration warning**: the run passed its expected duration (the **Warning** threshold). This event requires the Warning threshold to be set.\n• **Streaming backlog**: a streaming task’s unprocessed backlog stays above a threshold, measured as a 10-minute average. The notification repeats every 30 minutes while the backlog persists. Not available for pipeline tasks.\n\nContinuous jobs can also notify when maintenance starts and completes. A job can **mute notifications for skipped and canceled runs**, so the channel carries only signal.',
      takeaways: [
        'Events: Start · Success · Failure · Duration warning · Streaming backlog.',
        'Succeeded with failures counts as **Success**.',
        'Duration warnings need a Warning threshold configured.',
      ],
    },
    {
      id: 'concept-job-vs-task-notifications',
      type: 'concept',
      title: 'Job-level vs task-level, and retries',
      body: '**Job-level** notifications describe the whole run: one message when the run fails, whichever task caused it. **Task-level** notifications sit on one task, useful when a step has its own owner (“the CRM ingest belongs to the CRM team”).\n\nRetries affect both levels. Job-level notifications are **not sent for task failures that are then retried**, so a retry that succeeds produces no failure alert. On a task, **Mute notifications until the last retry** does the same for task-level alerts: only the final, real failure is reported.\n\nEditing a job’s notifications requires **CAN MANAGE** or **IS OWNER**.',
      takeaways: [
        'Job-level = whole run; task-level = one step and its owner.',
        'Retried failures don’t trigger job-level failure notifications.',
        'Task option: mute notifications until the last retry.',
      ],
    },
    {
      id: 'concept-destinations',
      type: 'concept',
      title: 'Where notifications go',
      body: 'Two kinds of recipient:\n\n• **Email addresses**, entered directly on the job or task.\n• **System notification destinations**: **Slack**, **Microsoft Teams**, **PagerDuty** and generic **HTTP webhooks**. A **workspace admin** creates these destinations first, under notification destinations in the workspace settings, with a name and connection details such as a webhook URL. Job authors then pick a destination from a list.\n\nShared destinations keep secrets like webhook URLs in one admin-managed place instead of pasted into hundreds of jobs. A job or task can use at most **3 system destinations per event type**. SQL alerts and dashboard subscriptions reuse the same destinations.',
      takeaways: [
        'Email addresses: entered directly. Slack/Teams/PagerDuty/webhook: admin-configured destinations.',
        'Up to 3 system destinations per event type.',
        'System destinations are shared across jobs, alerts and dashboards.',
      ],
    },
    {
      id: 'diagram-notification-flow',
      type: 'diagram',
      title: 'From event to inbox',
      spec: {
        kind: 'flow',
        steps: [
          { label: 'Event', sublabel: 'start · success · failure · duration · backlog', tone: 'brand' },
          { label: 'Notification setting', sublabel: 'on the job or on a task', tone: 'accent' },
          { label: 'Recipient', sublabel: 'email, or an admin-made destination', tone: 'good' },
        ],
        arrows: ['matches', 'sends to'],
      },
      caption:
        'Slack, Teams, PagerDuty and webhooks appear in the recipient list only after an admin creates the destination.',
    },
    {
      id: 'mcq-notification',
      type: 'mcq',
      question:
        'A data engineer wants a nightly job to post to the team’s Slack channel when it fails. In the job’s notification settings only email recipients can be added; no Slack option appears. What is the cause?',
      options: [
        { id: 'a', text: 'Slack notifications require each task to send messages from code with the Slack API.' },
        { id: 'b', text: 'A workspace admin has not configured a Slack notification destination yet.' },
        { id: 'c', text: 'Slack is only available for job-level notifications on serverless compute.' },
        { id: 'd', text: 'The job must first be granted the Service Principal User role.' },
      ],
      correct: ['b'],
      optionFeedback: {
        a: 'Built-in notifications support Slack directly; no code is needed.',
        b: 'Slack, Teams, PagerDuty and webhooks are system notification destinations that an admin must create before they can be selected.',
        c: 'Notification destinations do not depend on the compute type.',
        d: 'The Service Principal User role controls who can set a service principal as Run as; the role has nothing to do with notifications.',
      },
      explanation:
        'Lakeflow Jobs sends notifications to **email** addresses or to **system notification destinations** (Slack, Microsoft Teams, PagerDuty, webhooks). A **workspace admin** must configure destinations first; then they can be chosen for start, success, failure, duration-warning and streaming-backlog events.',
      examObjective: OBJ_MONITOR,
    },
    {
      id: 'concept-duration-thresholds',
      type: 'concept',
      title: 'Duration warning vs timeout',
      body: 'The duration warning and the timeout both live under **Metric thresholds → Run duration**, on a task or the whole job, and they are easy to confuse.\n\nThe **Warning** threshold is an expected duration. Passing the Warning threshold changes nothing about the run; it only fires the **duration warning** event. Someone hears that a 40-minute job is at 90 minutes *while it is still running*.\n\nThe **Timeout** is a hard limit. Passing the Timeout stops the task and marks the task **Timed Out**, which counts as unsuccessful. With retries, the Timeout applies per attempt.\n\nA healthy setup often uses both: warning at twice the normal runtime, timeout well beyond that.',
      takeaways: [
        'Warning: notify, keep running.',
        'Timeout: stop, mark Timed Out.',
      ],
    },
    {
      id: 'diagram-warning-timeout',
      type: 'diagram',
      title: 'Two thresholds, two effects',
      spec: {
        kind: 'compare',
        left: {
          label: 'Warning (expected duration)',
          tone: 'warn',
          items: [
            'Fires a duration-warning notification',
            'Run continues normally',
            'Catches “slow but not broken”',
          ],
        },
        right: {
          label: 'Timeout (maximum duration)',
          tone: 'bad',
          items: [
            'Stops the task or run',
            'Status: Timed Out',
            'Catches hangs; with retries, per attempt',
          ],
        },
      },
      caption: 'Slow-run trends over weeks are a monitoring topic; the warning catches the one bad night.',
    },
    {
      id: 'mistake-notify-in-code',
      type: 'mistake',
      title: 'Sending failure alerts from the notebook',
      myth: '“We wrap the notebook in try/except and post to Slack in the except block. That covers failures.”',
      reality:
        'The except block covers only failures the code itself sees. If the cluster fails to start, a library fails to install, the task times out, or the run is canceled, the except block never runs. The orchestrator sends built-in job notifications, so they fire whatever happened inside the task. Keep error handling in code for *recovery*; use job notifications for *reporting*.',
    },
    {
      id: 'tf-retry-notify',
      type: 'truefalse',
      statement:
        'A task has 3 retries. Its first two attempts fail and the third succeeds. A job-level failure notification is sent for each of the two failed attempts.',
      answer: false,
      explanation:
        'Job-level notifications are **not sent for task failures that are retried**. Here the run succeeds, so no job-level failure notification goes out. For task-level notifications, **Mute notifications until the last retry** gives the same behavior.',
    },
    {
      id: 'concept-sql-alerts',
      type: 'concept',
      title: 'SQL alerts: watching the data, not the job',
      body: 'A job notification says whether the pipeline **ran**. A **SQL alert** says whether the **data** looks right. A SQL alert is an object in Databricks SQL, the platform’s SQL analytics area (SQL editor, warehouses, alerts, dashboards). An alert has:\n\n• a **query**, which in current alerts is owned by the alert (an existing saved query is not reused);\n• a **condition**: an aggregation over a result column (such as SUM or AVG), an operator, and a threshold;\n• a **schedule**, with optional Quartz cron, and a **SQL warehouse** to run the query;\n• **recipients**: users or notification destinations.\n\nEach evaluation ends in one of three states: **OK**, **TRIGGERED**, or **ERROR** (the query failed). A notification is sent when the alert triggers, and can **repeat until the alert returns to OK**. **Notify on OK** sends a “back to normal” message when the condition clears.',
      takeaways: [
        'Alert = query + condition + schedule + recipients.',
        'Alert states: OK · TRIGGERED · ERROR.',
        'Optional: repeat the notification until OK, and notify when the alert is back to OK.',
      ],
    },
    {
      id: 'example-sql-alert',
      type: 'example',
      title: 'An alert for “revenue loaded as zero”',
      intro: 'The alert’s query:',
      code: {
        language: 'sql',
        content:
          'SELECT sum(amount) AS revenue\nFROM main.gold.daily_revenue\nWHERE revenue_date = current_date() - INTERVAL 1 DAY;\n\n-- Condition:  value of revenue   <   1000\n-- Schedule:   every day at 07:30 (after the nightly load)\n-- Notify:     #data-quality Slack destination; Notify on OK enabled',
      },
      explanation:
        'The job can succeed and still load nonsense; this alert checks the outcome. If the job finishes at unpredictable times, run the alert as a task at the end of the job instead of on its own clock (next card).',
    },
    {
      id: 'concept-alert-in-job',
      type: 'concept',
      title: 'Alerts and dashboards as job tasks',
      body: 'A schedule on an alert or a dashboard guesses when the data is ready. A task in the job **knows**:\n\n• A **SQL task** with type **Alert** (or the newer **SQL Alert** task, in Preview) evaluates the alert right after the load finishes. Downstream tasks can branch on the alert’s result.\n• A **Dashboard task** refreshes a **published** dashboard as the last step, on a serverless or pro SQL warehouse (by default the dashboard’s own). The Dashboard task can email its own subscriber list, separate from the dashboard’s schedule subscribers.\n\nThe pattern: load → validate → alert → refresh dashboard, all in one DAG, so nothing reads half-loaded data.',
      takeaways: [
        'Alert as a task: evaluated exactly when the data is ready.',
        'Dashboard task: dashboard must be **published**; serverless or pro warehouse.',
      ],
    },
    {
      id: 'mcq-alert',
      type: 'mcq',
      question:
        'After the nightly load, the finance team wants an email if yesterday’s revenue in the gold table is below a threshold. The load finishes anywhere between 02:00 and 06:00, and the check must not run against half-loaded data. What should the engineer set up?',
      options: [
        { id: 'a', text: 'A failure notification on the job.' },
        { id: 'b', text: 'A SQL alert on the revenue query, evaluated by an Alert task placed after the load tasks in the job.' },
        { id: 'c', text: 'A SQL alert scheduled every day at 02:00.' },
        { id: 'd', text: 'A duration warning threshold on the load task.' },
      ],
      correct: ['b'],
      optionFeedback: {
        a: 'The job succeeds when revenue is low; failure notifications only cover failed runs.',
        b: 'The alert checks the data; running it as a task downstream of the load means the alert evaluates exactly when the load completes.',
        c: 'A 02:00 schedule usually runs before or during the load, checking stale or partial data.',
        d: 'A duration warning reports a slow run, not a wrong number.',
      },
      explanation:
        'A **SQL alert** evaluates a query against a condition and notifies recipients when the condition is met, so the alert watches the data, not the job. Running the alert as a **SQL task of type Alert** (or SQL Alert task) after the load tasks ties the check to the data being ready, unlike a fixed alert schedule.',
      examObjective: OBJ_TASKS,
    },
    {
      id: 'concept-visualizations',
      type: 'concept',
      title: 'Databricks SQL visualizations',
      body: 'In the **SQL editor**, a query’s result pane has a **+ / Visualization** option that turns the result into a chart: bar, line, area, pie, scatter, counter, table, map and more. Axes, series, colors and labels are configurable.\n\nThe visualization belongs to the query, so it **re-draws whenever the query runs again**. Such charts are the building blocks of dashboards. An **AI/BI dashboard** (Databricks’ dashboard product, formerly *Lakeview*) lays the charts out, each chart backed by a dataset query that runs on a SQL warehouse.',
      takeaways: [
        'SQL editor → results → add Visualization.',
        'Charts refresh with their query; dashboards assemble them.',
      ],
    },
    {
      id: 'concept-dashboard-schedule',
      type: 'concept',
      title: 'Scheduling a dashboard refresh',
      body: 'A published dashboard’s **Schedule** button opens the schedule dialog:\n\n• **frequency** and **start time** (e.g. every 4 hours from 06:00), **time zone**, optional **Quartz cron**;\n• advanced: a schedule name, filter values to apply, and the **SQL warehouse** (by default the dashboard’s own).\n\n**Subscribers** receive the result of each refresh. Email subscribers get a **PDF snapshot**, optionally with data attachments. Slack and Teams destinations get an image of the dashboard with a link. Editors can add anyone as a subscriber, viewers can subscribe themselves, and a list holds up to 100 subscribers. A schedule can also be refresh-only, with no messages. Schedules can be paused, resumed, deleted, or run immediately with **Run now**.',
      takeaways: [
        'Schedule = frequency, start time, time zone, warehouse.',
        'Subscribers get a PDF snapshot by email (or Slack/Teams).',
        'Data-dependent refresh → use a dashboard task in the job.',
      ],
    },
    {
      id: 'mcq-dashboard',
      type: 'mcq',
      question:
        'A dashboard is scheduled to refresh at 07:00. The nightly job that feeds it usually finishes at 06:30 but sometimes at 07:20, and on those days executives receive a snapshot with yesterday’s numbers. What is the most reliable fix?',
      options: [
        { id: 'a', text: 'Move the dashboard schedule to 09:00.' },
        { id: 'b', text: 'Add a dashboard task as the final task of the job, depending on the gold tasks, and send the snapshot to subscribers from there.' },
        { id: 'c', text: 'Add a second dashboard schedule at 07:30.' },
        { id: 'd', text: 'Configure a duration warning on the job.' },
      ],
      correct: ['b'],
      optionFeedback: {
        a: 'A 09:00 schedule reduces the risk but delays every report by two hours and still fails on a very late run.',
        b: 'A dashboard task runs exactly when its upstream tasks finish, so the refresh and snapshot always reflect the completed load.',
        c: 'Two schedules mean two snapshots, and the earlier one is still sometimes stale.',
        d: 'A duration warning would report the slow run but not prevent the stale snapshot.',
      },
      explanation:
        'A dashboard schedule fires on the clock, whether or not upstream data is ready. A **dashboard task** in Lakeflow Jobs refreshes a published dashboard as part of the DAG. The dashboard task runs only after the tasks it depends on succeed, and can email its own subscribers.',
      examObjective: OBJ_TASKS,
    },
    {
      id: 'flash-notify',
      type: 'flashcard',
      front: 'Job notification, SQL alert, duration warning: what does each watch?',
      back: '**Job notification**: the run’s state (start, success, failure). **Duration warning**: the run is taking longer than expected. **SQL alert**: a query’s result crossing a threshold, i.e. the data itself.',
    },
    {
      id: 'recap',
      type: 'recap',
      title: 'Your pipelines now speak up',
      points: [
        'Notification events: Start, Success, Failure, Duration warning, Streaming backlog; job-level or task-level.',
        'Email directly; Slack, Teams, PagerDuty and webhooks via admin-configured destinations (max 3 destinations per event type).',
        'Retried failures don’t trigger job-level alerts; tasks can mute notifications until the last retry.',
        'Warning threshold notifies; Timeout stops the task.',
        'SQL alerts check data: query + condition + schedule; OK / TRIGGERED / ERROR; notify on OK.',
        'Dashboards refresh on a schedule (PDF snapshots to subscribers) or, better when data-dependent, via a dashboard task.',
      ],
      closing:
        'Orchestration done. Next module: treating these jobs and pipelines as code, with Git folders, bundles and CI/CD. 🚀',
    },
  ],
}
