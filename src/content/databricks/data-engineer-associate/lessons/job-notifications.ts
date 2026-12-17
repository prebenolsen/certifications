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
      title: 'Three problems that nobody noticed in time',
      body: 'On Saturday at 02:10 the nightly job fails. Nobody knows until Monday, when a manager asks why the dashboard still shows Friday’s data.\n\nThe next week every run succeeds, but one run takes five hours instead of forty minutes and is still running when the morning reports refresh.\n\nThe week after, the job succeeds on time, but yesterday’s revenue is zero because a source system sent an empty file.\n\nEach problem needs a different check: **did the job fail**, **did the job run too long**, and **does the data look right**. Lakeflow Jobs notifications cover the first two checks. **SQL alerts** cover the third.',
      atWork:
        'If the team learns about problems only when someone opens a page, the pipeline is not monitored.',
    },
    {
      id: 'concept-notification-events',
      type: 'concept',
      title: 'What a job can notify about',
      body: 'Notifications are configured per job and per task, by event:\n\n• **Start**: a run began.\n• **Success**: the run finished successfully. *Succeeded with failures* counts as success.\n• **Failure**: the run failed.\n• **Duration warning**: the run passed its expected duration. This event requires a **Warning** threshold on the job or task.\n• **Streaming backlog** (Preview): the data a streaming task has not yet processed stays above a threshold, measured as a 10-minute average. The notification repeats every 30 minutes while the backlog stays high. Pipeline tasks do not support this event.\n\nA job can **mute notifications for skipped runs and for canceled runs**, so that people are not alerted about runs that need no action.',
      takeaways: [
        'The events are Start, Success, Failure, Duration warning and Streaming backlog.',
        'A run that *Succeeded with failures* counts as a **Success**, so it sends no failure notification.',
        'A duration warning requires a Warning threshold.',
      ],
    },
    {
      id: 'concept-job-vs-task-notifications',
      type: 'concept',
      title: 'Job-level and task-level notifications',
      body: '**Job-level** notifications describe the whole run: one message when the run fails, whichever task caused the failure. **Task-level** notifications belong to one task. They are useful when a step has its own owner, such as a CRM ingestion task that the CRM team maintains.\n\nThe two levels treat retries differently:\n\n• **Job level**: no notification is sent for a failed task attempt that is retried. If the retry succeeds, nobody gets a failure message.\n• **Task level**: failed attempts can each send a notification. Select **Mute notifications until the last retry** to be notified only about the final attempt.\n\nEditing a job’s notifications requires **CAN MANAGE** or **IS OWNER** on the job.',
      takeaways: [
        'Job-level notifications cover the whole run. Task-level notifications cover one task.',
        'Failed attempts that are retried send no job-level failure notification.',
        'On a task, select **Mute notifications until the last retry** to skip messages about earlier attempts.',
      ],
    },
    {
      id: 'concept-destinations',
      type: 'concept',
      title: 'Where notifications go',
      body: 'A notification can go to two kinds of recipient:\n\n• **Email addresses**, entered directly on the job or task.\n• **System notification destinations**, such as **Slack**, **Microsoft Teams**, **PagerDuty** and **HTTP webhooks**. A **workspace admin** first creates the destination in the workspace settings, with a name and connection details such as a webhook URL. Job authors then pick the destination from a list.\n\nWith shared destinations, connection details such as webhook URLs are stored in one place that admins manage, instead of being copied into every job. A job or task can use at most **3 system destinations per event type**. SQL alerts and dashboard subscriptions, covered later in this lesson, use the same destinations.',
      takeaways: [
        'Email addresses are entered directly on the job or task.',
        'Slack, Teams, PagerDuty and webhook destinations must first be created by a workspace admin.',
        'A job or task can use up to 3 system destinations per event type.',
      ],
    },
    {
      id: 'diagram-notification-flow',
      type: 'diagram',
      title: 'How an event reaches a recipient',
      spec: {
        kind: 'flow',
        steps: [
          { label: 'Event', sublabel: 'start · success · failure · duration · backlog', tone: 'brand' },
          { label: 'Notification setting', sublabel: 'on the job or on a task', tone: 'accent' },
          { label: 'Recipient', sublabel: 'email, or an admin-made destination', tone: 'good' },
        ],
        arrows: ['matches', 'sends'],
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
        d: 'The Service Principal User role controls who can choose a service principal as Run as. The role has nothing to do with notifications.',
      },
      explanation:
        'Lakeflow Jobs sends notifications to **email** addresses or to **system notification destinations** (Slack, Microsoft Teams, PagerDuty, webhooks). A **workspace admin** must create a system destination before it appears as an option in a job’s notification settings.',
      examObjective: OBJ_MONITOR,
    },
    {
      id: 'concept-duration-thresholds',
      type: 'concept',
      title: 'Duration warning vs timeout',
      body: 'The control-flow lesson introduced the two **Run duration** thresholds, Warning and Timeout. Only the **Warning** threshold triggers the **duration warning** event.\n\nThe Warning threshold is the expected duration. A run that passes the Warning threshold continues, and the duration warning can send a notification. The team then learns that a 40-minute job has been running for 90 minutes *while the job is still running*.\n\nThe **Timeout** is the maximum duration. A task or run that passes the Timeout is stopped and marked **Timed Out**, which counts as unsuccessful. The team can then be notified through the **Failure** event.\n\nA job can use both, for example a Warning at twice the normal duration and a Timeout well above that.',
      takeaways: [
        'Warning: send a notification and keep running.',
        'Timeout: stop the task or run and mark it Timed Out.',
      ],
    },
    {
      id: 'diagram-warning-timeout',
      type: 'diagram',
      title: 'Warning and timeout compared',
      spec: {
        kind: 'compare',
        left: {
          label: 'Warning (expected duration)',
          tone: 'warn',
          items: [
            'Can send a duration warning notification',
            'The run continues',
            'Catches runs that are slow but still working',
          ],
        },
        right: {
          label: 'Timeout (maximum duration)',
          tone: 'bad',
          items: [
            'Stops the task or run',
            'Status: Timed Out',
            'Catches tasks that hang; applies to each retry attempt',
          ],
        },
      },
      caption: 'Both thresholds look at one run. Comparing run times over weeks is covered in the monitoring lesson in Module 6.',
    },
    {
      id: 'mistake-notify-in-code',
      type: 'mistake',
      title: 'Sending failure notifications from notebook code',
      myth: '“We wrap the notebook in try/except and post to Slack in the except block. That covers failures.”',
      reality:
        'The except block runs only for errors raised inside the notebook’s own code. If the cluster fails to start, a library fails to install, or the task times out, the except block may never run. Lakeflow Jobs sends its notifications from outside the task, so they work however the task failed. Use error handling in code to *recover* from errors, and job notifications to *report* failures.',
    },
    {
      id: 'tf-retry-notify',
      type: 'truefalse',
      statement:
        'A task has 3 retries. Its first two attempts fail and the third succeeds. A job-level failure notification is sent for each of the two failed attempts.',
      answer: false,
      explanation:
        'Job-level notifications are **not sent for failed attempts that are retried**. The third attempt succeeds, so the run succeeds and no job-level failure notification is sent. For task-level notifications, **Mute notifications until the last retry** has a similar effect.',
    },
    {
      id: 'concept-sql-alerts',
      type: 'concept',
      title: 'SQL alerts: checking the data, not the job',
      body: 'A job notification reports how the **run** went. A **SQL alert** checks whether the **data** looks right. SQL alerts belong to Databricks SQL, the part of the platform for SQL queries, SQL warehouses and dashboards. An alert has:\n\n• a **query**, written in the alert itself (an existing saved query cannot be reused);\n• a **condition**: a value from a result column (the first value or an aggregation such as SUM), an operator and a threshold;\n• a **schedule**, and a **SQL warehouse** that runs the query;\n• **recipients**: users or notification destinations.\n\nEach evaluation ends in one of three states: **OK**, **TRIGGERED** (the condition is met) or **ERROR** (the evaluation failed). A triggered alert notifies the recipients and can repeat the notification until the state is OK again. **Notify on OK** also sends a message when the alert returns to OK.',
      takeaways: [
        'An alert combines a query, a condition, a schedule and recipients.',
        'The alert states are OK, TRIGGERED and ERROR.',
        'An alert can repeat its notification until the state is OK, and can notify when the state returns to OK.',
      ],
    },
    {
      id: 'example-sql-alert',
      type: 'example',
      title: 'An alert for missing or very low revenue',
      intro: 'This alert checks yesterday’s revenue. The comments show the settings chosen in the alert editor:',
      code: {
        language: 'sql',
        content:
          'SELECT coalesce(sum(amount), 0) AS revenue\nFROM main.gold.daily_revenue\nWHERE revenue_date = current_date() - INTERVAL 1 DAY;\n\n-- Condition:  first value of revenue  <  1000 (USD)\n-- Schedule:   every day at 07:30 (after the nightly load)\n-- Notify:     #data-quality Slack destination, with Notify on OK',
      },
      explanation:
        'A job can succeed and still load wrong data, so the alert checks the result. `coalesce` matters here: if an empty file leaves no rows for yesterday, `sum` returns NULL instead of a number. `coalesce` turns the NULL into 0, which is below 1,000, so the alert triggers.\n\nThe 07:30 schedule works only if the load always finishes before 07:30. The next card shows how to run the alert when the load finishes instead.',
    },
    {
      id: 'concept-alert-in-job',
      type: 'concept',
      title: 'Alerts and dashboards as job tasks',
      body: 'An alert or dashboard with its own schedule can run before the data is ready. A task in the job starts only after the tasks it depends on:\n\n• A **SQL task** of type **Alert** evaluates the alert right after the load finishes. The newer **SQL Alert** task (Preview) does the same, and downstream tasks can branch on the alert’s result.\n• A **Dashboard task** refreshes a **published** dashboard on a serverless or pro SQL warehouse (by default the dashboard’s own). The task can email its own list of subscribers, which is separate from the subscribers on the dashboard’s schedule.\n\nA common order is load, validate, evaluate the alert, then refresh the dashboard. With all four steps in one job, neither the alert nor the dashboard refresh reads half-loaded data.',
      takeaways: [
        'An alert task evaluates the alert as soon as the load tasks finish.',
        'A Dashboard task needs a **published** dashboard and a serverless or pro SQL warehouse.',
      ],
    },
    {
      id: 'mcq-alert',
      type: 'mcq',
      question:
        'After the nightly load, the finance team wants an email if yesterday’s revenue in the gold table is below a threshold. The load finishes anywhere between 02:00 and 06:00, and the check must not run against half-loaded data. What should the engineer set up?',
      options: [
        { id: 'a', text: 'A failure notification on the job.' },
        { id: 'b', text: 'A SQL alert, evaluated by an Alert task placed after the load tasks.' },
        { id: 'c', text: 'A SQL alert scheduled every day at 02:00.' },
        { id: 'd', text: 'A duration warning threshold on the load task.' },
      ],
      correct: ['b'],
      optionFeedback: {
        a: 'The job succeeds when revenue is low; failure notifications only cover failed runs.',
        b: 'The alert checks the data, and as a task after the load, the alert is evaluated only when the load is complete.',
        c: 'At 02:00 the load is usually unfinished, so the alert would check old or partial data.',
        d: 'A duration warning reports a slow run, not a wrong number.',
      },
      explanation:
        'A **SQL alert** runs a query, compares the result with a condition, and notifies recipients when the condition is met. An alert therefore checks the data, while job notifications report on the run. Running the alert as a **SQL task of type Alert** after the load tasks means the check always waits for complete data. A fixed alert schedule cannot guarantee that.',
      examObjective: OBJ_TASKS,
    },
    {
      id: 'concept-visualizations',
      type: 'concept',
      title: 'Charts from query results, and dashboards',
      body: 'In the **SQL editor**, click **+** above a query’s results and choose **Visualization** to turn the result into a chart. Chart types include bar, line, area, pie, scatter, counter and map. Axes, series, colors and labels are configurable.\n\nThe visualization belongs to the query, so **the chart updates whenever the query runs again**.\n\nAn **AI/BI dashboard** (Databricks’ dashboard product, formerly *Lakeview*) shows several charts together. The charts read from the dashboard’s datasets. Each dataset is defined by a query or a table, and a SQL warehouse runs the dataset queries.',
      takeaways: [
        'A visualization in the SQL editor belongs to a query and updates when the query runs.',
        'A dashboard shows several charts together, and a SQL warehouse runs the queries behind the charts.',
      ],
    },
    {
      id: 'concept-dashboard-schedule',
      type: 'concept',
      title: 'Scheduling a dashboard refresh',
      body: 'The **Schedule** button on a published dashboard sets when the dashboard refreshes:\n\n• the **frequency**, **start time** and **time zone** (for example every 4 hours from 06:00), or a **Quartz cron** expression;\n• advanced settings: a schedule name, filter values, and the **SQL warehouse** (by default the dashboard’s own).\n\n**Subscribers** receive a snapshot after each refresh. Email subscribers get a **PDF**. Slack and Teams channels get an image, a link and a PDF. Data files can be attached too.\n\nPeople with CAN EDIT on the dashboard can add subscribers, and people with CAN VIEW can subscribe themselves. A schedule holds up to 100 subscribers. A schedule can also refresh the data without sending messages. Schedules can be paused, resumed, deleted, or started immediately with **Run now**.',
      takeaways: [
        'A dashboard schedule sets the frequency, start time, time zone and SQL warehouse.',
        'Email subscribers receive a PDF snapshot after each refresh.',
        'If the refresh depends on a job’s data, use a Dashboard task in the job instead.',
      ],
    },
    {
      id: 'mcq-dashboard',
      type: 'mcq',
      question:
        'A dashboard is scheduled to refresh at 07:00. The nightly job that feeds it usually finishes at 06:30 but sometimes at 07:20, and on those days executives receive a snapshot with yesterday’s numbers. What is the most reliable fix?',
      options: [
        { id: 'a', text: 'Move the dashboard schedule from 07:00 to 09:00 every day.' },
        { id: 'b', text: 'Refresh the dashboard and email subscribers from a final task in the job.' },
        { id: 'c', text: 'Add a second dashboard schedule that refreshes at 07:30.' },
        { id: 'd', text: 'Configure a duration warning on the job that sends an email.' },
      ],
      correct: ['b'],
      optionFeedback: {
        a: 'Moving the schedule delays every report by two hours, and a very late run still produces a stale snapshot.',
        b: 'A Dashboard task starts after its upstream tasks succeed, so the snapshot always shows the completed load.',
        c: 'Executives would receive two snapshots, and the first one would still sometimes be stale.',
        d: 'A duration warning reports the slow run but does not stop the stale snapshot.',
      },
      explanation:
        'A dashboard schedule starts at a set time, whether or not the upstream data is ready. A **Dashboard task** in Lakeflow Jobs refreshes a published dashboard as part of the job. By default the task starts only after the tasks it depends on have succeeded, and the task can email its own subscribers.',
      examObjective: OBJ_TASKS,
    },
    {
      id: 'flash-notify',
      type: 'flashcard',
      front: 'What does each one watch: a job notification, a duration warning, and a SQL alert?',
      back: '**Job notification**: how the run went (start, success, failure). **Duration warning**: whether the run takes longer than expected. **SQL alert**: the data, by comparing a query result with a threshold.',
    },
    {
      id: 'recap',
      type: 'recap',
      title: 'You now know how to hear about problems in time',
      points: [
        'Notification events are Start, Success, Failure, Duration warning and Streaming backlog, set on the job or on a task.',
        'Email addresses are entered directly. Slack, Teams, PagerDuty and webhook destinations need an admin first, with at most 3 per event type.',
        'Failed attempts that are retried send no job-level notification, and tasks can mute notifications until the last retry.',
        'A Warning threshold sends a notification. A Timeout stops the task or run.',
        'A SQL alert checks data with a query, a condition and a schedule, and ends in OK, TRIGGERED or ERROR.',
        'A dashboard refreshes on its own schedule, or from a Dashboard task when the refresh must wait for a job’s data.',
      ],
      closing:
        'That completes orchestration. Next module: managing notebooks, jobs and pipelines as code, with Git folders, bundles and CI/CD. 🚀',
    },
  ],
}
