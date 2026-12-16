import type { Lesson } from '@/types/content'

const OBJ_TASKS =
  'Configure common tasks (notebook, SQL query, dashboard, and pipeline tasks) and their dependencies using Lakeflow Jobs and its DAG‑based task graph'
const OBJ_CONTROL =
  'Implement control flows (retries and conditional tasks such as branching and looping) using Lakeflow Jobs for pipeline orchestration'

/**
 * Lesson: passing data into and between tasks — job vs task parameters,
 * widgets, dynamic value references, task values, %run vs dbutils.notebook.run.
 * Maps to exam Section 4 (configure tasks and their dependencies; the values
 * that drive conditional tasks).
 *
 * New in the v2 rebuild. Facts: research/verify-jobs-cicd-optimization.md §6.
 */
export const jobParametersLesson: Lesson = {
  id: 'job-parameters',
  title: 'Passing data into and between tasks',
  summary:
    'Job and task parameters, reading them with widgets, dynamic value references like {{job.start_time.iso_date}}, task values for small results — and %run vs dbutils.notebook.run.',
  status: 'complete',
  cards: [
    {
      id: 'hook',
      type: 'scenario',
      eyebrow: 'Why this matters',
      title: 'The notebook with a date typed into it',
      body: 'The daily load notebook starts with `run_date = "2026-03-14"`. Every morning someone edits the date and clicks Run. Backfilling last week means seven edits. And the downstream task that should skip the gold rebuild when zero rows arrived cannot know how many rows arrived.\n\nTwo problems: getting values **into** a task (the date), and passing a small result **from** one task to the next (the row count). Lakeflow Jobs has a mechanism for each.',
      atWork:
        'A notebook that needs editing before each run is not yet a production task.',
    },
    {
      id: 'concept-job-vs-task-params',
      type: 'concept',
      title: 'Job parameters vs task parameters',
      body: '**Job parameters** are key–value pairs defined once on the job, each with a default. Job parameters are **pushed down automatically** to every task that takes key–value parameters, such as notebooks. A run can override the defaults via **Run now with different parameters**, the API, a Run Job task, or a repair. A value can be any JSON, including an array.\n\n**Task parameters** belong to one task only.\n\nWhen a job parameter and a task parameter share a **key, the job parameter wins**. This precedence is deliberate: a job-level override (say, a backfill date) must reach every task, not be shadowed by one task’s default.',
      takeaways: [
        'Job parameters: defined once, pushed to all tasks, overridable per run.',
        'Same key on both levels → the **job parameter takes precedence**.',
        'Override job parameters at run time: **Run now with different parameters**.',
      ],
    },
    {
      id: 'diagram-params',
      type: 'diagram',
      title: 'Two scopes of parameters',
      spec: {
        kind: 'compare',
        left: {
          label: 'Job parameter',
          tone: 'brand',
          items: [
            'Defined on the job, with a default',
            'Pushed down to every key–value task',
            'Overridden per run (Run now with different parameters)',
            'Wins on a key clash',
          ],
        },
        right: {
          label: 'Task parameter',
          tone: 'accent',
          items: [
            'Defined on one task',
            'Visible to that task only',
            'Can reference job parameters: `{{job.parameters.env}}`',
            'Loses on a key clash',
          ],
        },
      },
      caption:
        'Use job parameters for values every task shares (run date, environment); task parameters for values one task needs.',
    },
    {
      id: 'concept-reading-params',
      type: 'concept',
      title: 'How code reads its parameters',
      body: 'How a parameter arrives depends on the task type:\n\n• **Notebook**: as a **widget**, a notebook input field read with `dbutils.widgets.get("name")`. `dbutils` (Databricks Utilities) is pre-loaded in every notebook, like `spark`.\n• **Python script**: as command-line arguments, read with `sys.argv` or `argparse`.\n• **Python wheel**: as keyword arguments to the entry point.\n• **Tasks that take a JSON array** of parameters do not get job parameters pushed down; such tasks reference job parameters explicitly with `{{job.parameters.<name>}}`.\n\nWidget values arrive as **strings**, so cast them (`int(...)`, `to_date(...)`) before using them as numbers or dates.',
      takeaways: [
        'Notebook task → `dbutils.widgets.get("name")`.',
        'Python script → `sys.argv` / `argparse`.',
        'Parameters arrive as strings; cast them.',
      ],
    },
    {
      id: 'example-widgets',
      type: 'example',
      title: 'A notebook that works both interactively and as a task',
      intro: 'The job defines a parameter `run_date`. The notebook:',
      code: {
        language: 'python',
        content:
          'dbutils.widgets.text("run_date", "2026-03-14")   # creates the widget; default for interactive use\nrun_date = dbutils.widgets.get("run_date")         # in a job run: the parameter value\n\n(spark.read.table("main.sales.orders_bronze")\n   .where(f"order_date = \'{run_date}\'")\n   .write.mode("overwrite")\n   .option("replaceWhere", f"order_date = \'{run_date}\'")\n   .saveAsTable("main.sales.orders_silver"))',
      },
      explanation:
        'Run by hand, the widget shows the default. Run by the job, the parameter value replaces the default, so one notebook serves daily runs and backfills. Overwriting only the rows for that date (`replaceWhere`) makes reruns safe.',
    },
    {
      id: 'concept-dynamic-refs',
      type: 'concept',
      title: 'Dynamic value references: values the job fills in',
      body: 'A parameter value can contain a **dynamic value reference** in double curly braces. The job replaces the reference with a real value when the run starts:\n\n• `{{job.id}}`, `{{job.name}}`, `{{job.run_id}}`, `{{job.repair_count}}`\n• `{{job.start_time.iso_date}}` (also `.iso_datetime`, `.year`, `.month`, `.day`, `.hour`, `.is_weekday`, `.timestamp_ms` …)\n• `{{job.parameters.<name>}}`\n• `{{job.trigger.type}}`, `{{job.trigger.file_arrival.location}}`, `{{job.trigger.table_update.updated_tables}}`\n• `{{task.name}}`, `{{task.run_id}}`, `{{task.execution_count}}`\n• upstream tasks: `{{tasks.<task>.values.<key>}}`, `{{tasks.<task>.result_state}}`\n\nThe opening scenario’s fix: a job parameter `run_date` with the default `{{job.start_time.iso_date}}`. Each run gets its own date; a backfill overrides the default.',
      takeaways: [
        '`{{…}}` references are resolved at run time.',
        '`{{job.start_time.iso_date}}` = the run’s start date, `YYYY-MM-DD`.',
        '`{{job.run_id}}` identifies the job run; `{{task.run_id}}` the task run.',
      ],
    },
    {
      id: 'mistake-deprecated-refs',
      type: 'mistake',
      title: 'Using the old reference names',
      myth: '“`{{run_id}}`, `{{job_id}}` and `{{start_date}}` are the references to use; that is what most examples show.”',
      reality:
        'Those three references are the **deprecated** forms. Current replacements:\n• `{{job_id}}` → `{{job.id}}`\n• `{{run_id}}` → `{{task.run_id}}` (the **task** run, not the job run)\n• `{{parent_run_id}}` → `{{job.run_id}}`\n• `{{start_date}}` / `{{start_time}}` → `{{job.start_time.<arg>}}`\n• `{{task_retry_count}}` → `{{task.execution_count}}`\n• `{{task_key}}` → `{{task.name}}`\nThe trap is `{{run_id}}`: it always meant the task run, so code using it as a job-level identifier was already wrong.',
    },
    {
      id: 'tf-precedence',
      type: 'truefalse',
      statement:
        'A job parameter `env = prod` and a task parameter `env = dev` share the key `env`. The notebook for that task reads `dev`, because the more specific setting wins.',
      answer: false,
      explanation:
        'In Lakeflow Jobs, when a job parameter and a task parameter share a key, the **job parameter takes precedence**, so the notebook reads `prod`. A run-level override (a backfill date, an environment) is guaranteed to reach every task.',
    },
    {
      id: 'concept-task-values',
      type: 'concept',
      title: 'Task values: small results passed downstream',
      body: 'Parameters flow **into** a run. To pass a result **from one task to a later one**, a task sets a **task value**:\n\n`dbutils.jobs.taskValues.set(key="row_count", value=n)`\n\nA downstream task reads the task value in one of two ways:\n• as a reference in its parameters or an If/else condition: `{{tasks.ingest.values.row_count}}` (the documented preference);\n• in code: `dbutils.jobs.taskValues.get(taskKey="ingest", key="row_count", debugValue=0)`.\n\nThe value must be JSON-serializable and at most **48 KiB** as JSON: counts, flags, dates, a list of table names. Setting task values is Python only. Outside a job, `get` returns `debugValue`, so the notebook can be developed interactively.',
      takeaways: [
        '`taskValues.set` upstream; `{{tasks.<task>.values.<key>}}` downstream.',
        'Small JSON values only (≤ 48 KiB) — metadata, not data.',
        '`debugValue` covers interactive runs outside a job.',
      ],
    },
    {
      id: 'example-task-values',
      type: 'example',
      title: 'Ingest reports a count; the next task branches on it',
      intro: 'In the notebook of task `ingest`:',
      code: {
        language: 'python',
        content:
          'new_rows = (spark.read.table("main.sales.orders_bronze")\n              .where(f"order_date = \'{run_date}\'")\n              .count())\n\ndbutils.jobs.taskValues.set(key="new_rows", value=new_rows)\n\n# Downstream, an If/else task with the condition:\n#   {{tasks.ingest.values.new_rows}}  >  0\n# runs the gold rebuild only on the true branch.',
      },
      explanation:
        'The If/else task reads the value through a reference, with no code of its own. A downstream notebook task could also receive it as a parameter, e.g. `rows = {{tasks.ingest.values.new_rows}}`, and read it with `dbutils.widgets.get("rows")`.',
    },
    {
      id: 'analogy-handoff',
      type: 'analogy',
      title: 'Sticky notes and shelves',
      body: 'On a warehouse floor, one shift leaves the next a **sticky note**: “14 pallets came in, bay 3 is full.” The pallets themselves stay **on the shelves**, where anyone can find them.\n\nTask values are the sticky note: a small fact for the next task. Tables are the shelves. To hand over a dataset, a task writes it to a table and passes the table’s name.',
      mapping: [
        { from: 'Sticky note for the next shift', to: 'Task value (≤ 48 KiB)' },
        { from: 'Pallets on the shelves', to: 'Data in a Delta table' },
        { from: '“Bay 3”', to: 'The table name passed as a task value' },
      ],
    },
    {
      id: 'mistake-taskvalues-data',
      type: 'mistake',
      title: 'Passing a DataFrame between tasks',
      myth: '“Task 1 builds a cleaned DataFrame; it can hand the DataFrame to task 2 as a task value, or task 2 can just use the same variable.”',
      reality:
        'Tasks do not share memory. Each task runs in its own context, often on different compute, so a Python variable from task 1 does not exist in task 2. Task values are capped at 48 KiB of JSON. Write the intermediate result to a **table** (or a temporary table in a scratch schema) and pass its name, or a count or date, as the task value.',
    },
    {
      id: 'concept-run-vs-notebook-run',
      type: 'concept',
      title: '%run vs dbutils.notebook.run',
      body: 'A notebook can call another notebook in two ways, and they behave very differently.\n\n**`%run ./helpers`** is a magic command that **inlines** the other notebook. The inlined notebook executes in the *same* session, so every function and variable it defines is available afterwards. `%run` has no return value and a fixed path. Teams use `%run` to share helper functions and config.\n\n**`dbutils.notebook.run("./child", 600, {"date": d})`** starts the child as a **separate run** with its own scope. Arguments arrive as widgets; the second argument is a timeout in seconds. Nothing the child defines is visible to the caller. The child returns a single **string** with `dbutils.notebook.exit(value)`. `dbutils.notebook.run` is an ordinary function call, so it can sit in loops and `if` statements.',
      takeaways: [
        '`%run`: same session, shares definitions, no return value.',
        '`dbutils.notebook.run`: separate run, arguments as widgets, returns a string via `dbutils.notebook.exit`.',
      ],
    },
    {
      id: 'diagram-run-compare',
      type: 'diagram',
      title: 'Including a notebook vs calling one',
      spec: {
        kind: 'compare',
        left: {
          label: '%run ./helpers',
          tone: 'brand',
          items: [
            'Runs inline, in the caller’s session',
            'Functions and variables become available',
            'Static path, no arguments, no return value',
            'Use for: shared helpers and config',
          ],
        },
        right: {
          label: 'dbutils.notebook.run(...)',
          tone: 'accent',
          items: [
            'Separate run with its own scope',
            'Arguments → child’s widgets; timeout in seconds',
            'Returns one string via `dbutils.notebook.exit`',
            'Use for: calling a notebook like a function',
          ],
        },
      },
      caption:
        'In a production job, separate steps are usually separate tasks; both commands are for composing notebooks.',
    },
    {
      id: 'mcq-param-ref',
      type: 'mcq',
      question:
        'A daily job’s notebook must process data for the date the run started, and a backfill must be able to supply a different date. How should the job be configured?',
      options: [
        { id: 'a', text: 'A job parameter `run_date` with default `{{job.start_time.iso_date}}`, read in the notebook with `dbutils.widgets.get("run_date")`.' },
        { id: 'b', text: 'A job parameter `run_date` with default `{{start_date}}`, read with `dbutils.widgets.get("run_date")`.' },
        { id: 'c', text: 'A job parameter `run_date` with default `${job.start_time}`, read with `spark.conf.get("run_date")`.' },
        { id: 'd', text: 'No parameter; the notebook computes `current_date()`.' },
      ],
      correct: ['a'],
      optionFeedback: {
        a: 'The reference resolves to the run’s start date; a backfill overrides the job parameter with Run now with different parameters.',
        b: '`{{start_date}}` is a deprecated reference; the current form is `{{job.start_time.iso_date}}`.',
        c: '`${...}` is bundle variable syntax, resolved at deploy time, not run time; and parameters reach a notebook as widgets, not Spark confs.',
        d: 'Computing `current_date()` works for a normal daily run, but a backfill cannot supply another date, and the value depends on when the query executes, not when the run started.',
      },
      explanation:
        'Dynamic value references such as `{{job.start_time.iso_date}}` are filled in when each run starts. Put the reference in a **job parameter**’s default so every task gets the date and a backfill can override it. The notebook reads the parameter as a widget with `dbutils.widgets.get`. Older forms like `{{start_date}}` are deprecated.',
      examObjective: OBJ_TASKS,
    },
    {
      id: 'mcq-task-values',
      type: 'mcq',
      question:
        'Task `validate` counts invalid rows. An If/else condition task after it must send the run down a quarantine branch when the count is above zero. How does the count reach the condition?',
      options: [
        { id: 'a', text: '`validate` calls `dbutils.notebook.exit(str(bad))`; the condition reads the exit value.' },
        { id: 'b', text: '`validate` calls `dbutils.jobs.taskValues.set(key="bad", value=bad)`; the condition is `{{tasks.validate.values.bad}} > 0`.' },
        { id: 'c', text: '`validate` defines a Python variable `bad`; the condition task reads the variable.' },
        { id: 'd', text: '`validate` sets a widget `bad`; the condition reads `{{job.parameters.bad}}`.' },
      ],
      correct: ['b'],
      optionFeedback: {
        a: '`dbutils.notebook.exit` returns a string to a notebook that calls `validate` with `dbutils.notebook.run`; an exit value is not how tasks pass values in a job.',
        b: 'Task values are the mechanism for passing small results between tasks, and If/else conditions read them with a `{{tasks.<task>.values.<key>}}` reference.',
        c: 'Tasks do not share Python state; each task runs in its own context.',
        d: 'Job parameters are inputs to the run, fixed when the run starts. A task cannot change job parameters.',
      },
      explanation:
        'To pass a small result from one task to a later one, set a **task value** with `dbutils.jobs.taskValues.set`. A downstream If/else task (or any task parameter) reads the task value with `{{tasks.<task_name>.values.<key>}}`. The `>` operator compares numerically.',
      examObjective: OBJ_CONTROL,
    },
    {
      id: 'mcq-run-vs-notebook-run',
      type: 'mcq',
      question:
        'Notebook `main` runs `dbutils.notebook.run("./helpers", 300)` in one cell and `df = clean_orders(raw)` in the next, where `clean_orders` is defined in `helpers`. The second cell fails with `NameError: name \'clean_orders\' is not defined`. Why?',
      options: [
        { id: 'a', text: 'The 300-second timeout expired before `helpers` finished.' },
        { id: 'b', text: '`dbutils.notebook.run` runs `helpers` as a separate run with its own scope; `%run ./helpers` would make `clean_orders` available.' },
        { id: 'c', text: 'Functions can only be shared between notebooks through task values.' },
        { id: 'd', text: '`helpers` must call `dbutils.notebook.exit(clean_orders)` to export the function.' },
      ],
      correct: ['b'],
      optionFeedback: {
        a: 'A timeout raises an error in the first cell, not a NameError in the second.',
        b: '`%run` inlines the notebook in the same session, so the definitions in `helpers` become available; `dbutils.notebook.run` does not share scope.',
        c: 'Task values pass small JSON values between job tasks; they cannot carry functions.',
        d: '`dbutils.notebook.exit` returns a single string, never a function.',
      },
      explanation:
        '`dbutils.notebook.run` executes the target notebook as a **separate run** with its own variables; only a string returned via `dbutils.notebook.exit` comes back. `%run` executes the target **inline in the same session**, which is what makes its functions and variables usable afterwards.',
      examObjective: OBJ_TASKS,
    },
    {
      id: 'flash-mechanisms',
      type: 'flashcard',
      front: 'Into a run, between tasks, or a whole dataset: which mechanism for each?',
      back: '**Into a run**: job/task parameters (read with `dbutils.widgets.get`), often with `{{job.start_time.iso_date}}`-style references. **Between tasks**: task values (`taskValues.set` → `{{tasks.<t>.values.<k>}}`), ≤ 48 KiB. **A dataset**: write a table and pass its name.',
    },
    {
      id: 'recap',
      type: 'recap',
      title: 'Your tasks can now talk to each other',
      points: [
        'Job parameters are pushed down to every task and win over task parameters on the same key.',
        'Notebooks read parameters with `dbutils.widgets.get`; values are strings.',
        'Dynamic value references (`{{job.run_id}}`, `{{job.start_time.iso_date}}`, `{{tasks.<t>.values.<k>}}`) resolve at run time; `{{run_id}}`-style forms are deprecated.',
        'Task values pass small JSON results downstream; data goes through tables.',
        '`%run` inlines another notebook and shares its definitions; `dbutils.notebook.run` is a separate run returning a string.',
      ],
      closing:
        'With values flowing between tasks, the job can make decisions. Next: retries, Run if conditions, If/else branches and For each loops. 🔀',
    },
  ],
}
