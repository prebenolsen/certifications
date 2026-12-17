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
    'Job and task parameters, reading them with widgets, dynamic value references like {{job.start_time.iso_date}}, task values for small results, and %run vs dbutils.notebook.run.',
  status: 'complete',
  cards: [
    {
      id: 'hook',
      type: 'scenario',
      eyebrow: 'Why this matters',
      title: 'The notebook with a date typed into it',
      body: 'The daily load notebook starts with `run_date = "2026-03-14"`. Every morning someone edits the date and clicks Run. Reloading last week means seven edits. A second task should skip the gold rebuild when zero rows arrived, but that task has no way to know how many rows arrived.\n\nThese are two problems: getting values **into** a task (the date), and passing a small result **from** one task to the next (the row count). Lakeflow Jobs has a mechanism for each.',
      atWork:
        'A notebook that needs editing before each run is not yet a production task.',
    },
    {
      id: 'concept-job-vs-task-params',
      type: 'concept',
      title: 'Job parameters vs task parameters',
      body: '**Job parameters** are key–value pairs defined once on the job, each with a default value. Job parameters are **pushed down automatically** to every task that takes key–value parameters, such as notebook and SQL tasks. A value can be any JSON, including an array.\n\nA single run can override the defaults. The override can come from **Run now with different settings** (also called *Run now with different parameters*), the Jobs API, a Run Job task in another job, or a repair run.\n\n**Task parameters** are defined on one task and reach only that task.\n\nWhen a job parameter and a task parameter share a key, **the job parameter takes precedence**. So when a run overrides a job parameter, such as the date to reload, no task parameter with the same key can hide the new value.',
      takeaways: [
        'Job parameters are defined once, pushed down to all key–value tasks, and can be overridden per run.',
        'If both levels use the same key, the **job parameter takes precedence**.',
        'To override job parameters for one manual run, use **Run now with different settings**.',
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
            'Pushed down to every task that takes key–value parameters',
            'Can be overridden for a single run',
            'Takes precedence when both use the same key',
          ],
        },
        right: {
          label: 'Task parameter',
          tone: 'accent',
          items: [
            'Defined on one task',
            'Visible to that task only',
            'Can reference job parameters: `{{job.parameters.env}}`',
            'Ignored when a job parameter uses the same key',
          ],
        },
      },
      caption:
        'Use job parameters for values every task shares (run date, environment). Use task parameters for values only one task needs.',
    },
    {
      id: 'concept-reading-params',
      type: 'concept',
      title: 'How code reads its parameters',
      body: 'How a parameter arrives depends on the task type:\n\n• **Notebook**: as a **widget**, a notebook input field. Python code reads the widget with `dbutils.widgets.get("name")`. A SQL cell uses `:name`.\n• **SQL task**: as a named parameter, written `:name` in the SQL.\n• **Python script**: as command-line arguments, read with `sys.argv` or `argparse`.\n• **Python wheel**: as keyword arguments to the entry point.\n\nPython script, JAR and Spark Submit tasks take their parameters as a **JSON array**, not as key–value pairs. Job parameters are not pushed down to these tasks. Pass a job parameter by adding the reference `{{job.parameters.<name>}}` to the array.\n\nWidget values are **strings**, so cast them (`int(...)`, `to_date(...)`) before using them as numbers or dates.',
      takeaways: [
        'A notebook reads a parameter with `dbutils.widgets.get("name")`; SQL uses `:name`.',
        'A Python script reads its parameters with `sys.argv` or `argparse`, and needs an explicit reference to get a job parameter.',
        'Widget values are strings; cast them to numbers or dates.',
      ],
    },
    {
      id: 'example-widgets',
      type: 'example',
      title: 'A notebook that works both interactively and as a task',
      intro: 'The job defines a parameter `run_date`. The notebook reads the parameter and loads only that date:',
      code: {
        language: 'python',
        content:
          'dbutils.widgets.text("run_date", "2026-03-14")   # creates the widget; default for interactive use\nrun_date = dbutils.widgets.get("run_date")         # in a job run: the parameter value\n\n(spark.read.table("main.sales.orders_bronze")\n   .where(f"order_date = \'{run_date}\'")\n   .write.mode("overwrite")\n   .option("replaceWhere", f"order_date = \'{run_date}\'")\n   .saveAsTable("main.sales.orders_silver"))',
      },
      explanation:
        'When someone runs the notebook by hand, the widget holds the default. When the job runs the notebook, the job’s parameter value replaces the default. The same notebook therefore handles daily runs and **backfills** (reloading earlier dates). `replaceWhere` overwrites only the rows for that date, so running the same date twice does not create duplicates.',
    },
    {
      id: 'concept-dynamic-refs',
      type: 'concept',
      title: 'Dynamic value references: values the job fills in',
      body: 'A parameter value can contain a **dynamic value reference** in double curly braces. Lakeflow Jobs replaces the reference with the real value when the job or task runs.\n\nTo solve the opening date problem, give the job parameter `run_date` the default `{{job.start_time.iso_date}}`. Each daily run gets its own date, and a backfill run overrides the default.\n\nThe references to recognize:\n\n• **The job run**: `{{job.name}}`, `{{job.run_id}}`, and its start time in UTC, such as `{{job.start_time.iso_date}}` or `{{job.start_time.hour}}`\n• **A job parameter**: `{{job.parameters.<name>}}`\n• **What started the run**: `{{job.trigger.type}}`\n• **The current task**: `{{task.name}}`, `{{task.run_id}}`, `{{task.execution_count}}`\n• **An upstream task**: `{{tasks.<task>.values.<key>}}` for a task value, and `{{tasks.<task>.result_state}}` for its result',
      takeaways: [
        '`{{…}}` references are filled in at run time.',
        '`{{job.start_time.iso_date}}` is the date the job run started, in UTC, as `YYYY-MM-DD`.',
        '`{{job.run_id}}` identifies the job run; `{{task.run_id}}` identifies the task run.',
      ],
    },
    {
      id: 'mistake-deprecated-refs',
      type: 'mistake',
      title: 'Using the old reference names',
      myth: '“Older examples use `{{run_id}}`, `{{job_id}}` and `{{start_date}}`, so those are the references to use.”',
      reality:
        'Those references are **deprecated**. The current replacements are:\n• `{{job_id}}` → `{{job.id}}`\n• `{{run_id}}` → `{{task.run_id}}`\n• `{{parent_run_id}}` → `{{job.run_id}}`\n• `{{start_date}}` / `{{start_time}}` → `{{job.start_time.<arg>}}`\n• `{{task_retry_count}}` → `{{task.execution_count}}`\n• `{{task_key}}` → `{{task.name}}`\n\nTwo old names are misleading. `{{run_id}}` is the ID of the **task** run, not the job run. `{{start_date}}` is the date the **task** started, not the date the job run started.',
    },
    {
      id: 'tf-precedence',
      type: 'truefalse',
      statement:
        'A job parameter `env = prod` and a task parameter `env = dev` share the key `env`. The notebook for that task reads `dev`, because the more specific setting wins.',
      answer: false,
      explanation:
        'In Lakeflow Jobs, when a job parameter and a task parameter share a key, the **job parameter takes precedence**, so the notebook reads `prod`. A task parameter therefore cannot hide a value that was set for the whole job.',
    },
    {
      id: 'concept-task-values',
      type: 'concept',
      title: 'Task values: small results passed downstream',
      body: 'Parameters bring values **into** a run. To pass a result **from one task to a later one**, a task sets a **task value**:\n\n`dbutils.jobs.taskValues.set(key="row_count", value=n)`\n\nA downstream task reads the task value in one of two ways:\n• as a reference in its parameters or an If/else condition: `{{tasks.ingest.values.row_count}}` (the way Databricks recommends);\n• in code: `dbutils.jobs.taskValues.get(taskKey="ingest", key="row_count", debugValue=0)`.\n\nThe value must be valid JSON of at most **48 KiB**, which is enough for a count, a flag, a date or a list of table names. `set` and `get` work only in Python notebooks. When the notebook runs outside a job, there is no upstream task, so `get` returns `debugValue`.',
      takeaways: [
        'The upstream task calls `taskValues.set`. The downstream task reads `{{tasks.<task>.values.<key>}}`.',
        'A task value is small JSON, at most 48 KiB. Data belongs in a table.',
        '`debugValue` is what `get` returns when the notebook runs outside a job.',
      ],
    },
    {
      id: 'example-task-values',
      type: 'example',
      title: 'Ingest reports a count; the next task branches on it',
      intro: 'The notebook of task `ingest` has read `run_date` from its widget and loaded the rows for that date. The notebook then ends with:',
      code: {
        language: 'python',
        content:
          'new_rows = (spark.read.table("main.sales.orders_bronze")\n              .where(f"order_date = \'{run_date}\'")\n              .count())\n\ndbutils.jobs.taskValues.set(key="new_rows", value=new_rows)\n\n# Downstream, an If/else task with the condition:\n#   {{tasks.ingest.values.new_rows}}  >  0\n# runs the gold rebuild only on the true branch.',
      },
      explanation:
        'An **If/else** task compares two values and sends the run down a true or a false branch; the next lesson covers this task type. The If/else task reads the task value through the reference and needs no code. A downstream notebook can use the same task value: give the notebook task a parameter `rows` with the value `{{tasks.ingest.values.new_rows}}`, and read the parameter with `dbutils.widgets.get("rows")`.',
    },
    {
      id: 'analogy-handoff',
      type: 'analogy',
      title: 'A task value is a sticky note; a table is a shelf',
      body: 'On a warehouse floor, one shift leaves the next a **sticky note**: “14 pallets came in, bay 3 is full.” The pallets themselves stay **on the shelves**, where anyone can find them.\n\nA task value is the sticky note: a small fact for the next task. Tables are the shelves. To hand over a dataset, a task writes it to a table and passes the table’s name.',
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
      myth: '“Task 1 builds a cleaned DataFrame; task 1 can hand the DataFrame to task 2 as a task value, or task 2 can use the same variable.”',
      reality:
        'Tasks do not share memory. Each task runs in its own context, often on different compute, so a Python variable from task 1 does not exist in task 2. A task value cannot carry the DataFrame either, because a task value is JSON of at most 48 KiB.\n\nWrite the intermediate result to a **table**, for example in a schema reserved for intermediate data. If task 2 does not already know the table name, pass the name as a task value.',
    },
    {
      id: 'concept-run-vs-notebook-run',
      type: 'concept',
      title: '%run vs dbutils.notebook.run',
      body: 'Values can also pass between **notebooks** inside one task, in the two ways that Module 1 introduced.\n\n**`%run ./helpers`** runs `helpers` in the *same* session as the calling notebook. The two notebooks share every function and variable, so nothing needs to be passed or returned.\n\n**`dbutils.notebook.run("./child", 600, {"date": d})`** starts the child notebook as a **separate run**, so values must be passed in and out. The third argument fills the child’s widgets, and the child returns one **string** with `dbutils.notebook.exit(value)`. The second argument is a timeout in seconds. Because `dbutils.notebook.run` is a function call, the call can sit inside a loop or an `if` statement.',
      takeaways: [
        '`%run` runs in the same session, shares functions and variables, and returns no value.',
        '`dbutils.notebook.run` starts a separate run, passes arguments as widgets, and returns the string given to `dbutils.notebook.exit`.',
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
            'Fixed path, no return value',
            'Use for: shared helpers and config',
          ],
        },
        right: {
          label: 'dbutils.notebook.run(...)',
          tone: 'accent',
          items: [
            'Separate run with its own scope',
            'Arguments fill the child’s widgets; timeout in seconds',
            'Returns one string via `dbutils.notebook.exit`',
            'Use for: calling a notebook like a function',
          ],
        },
      },
      caption:
        'In a production job, separate steps are usually separate tasks; `%run` and `dbutils.notebook.run` combine notebooks inside one task.',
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
        a: 'The reference resolves to the run’s start date; a backfill run overrides the job parameter with an earlier date.',
        b: '`{{start_date}}` is deprecated, and it gives the date the **task** started. A task that starts after midnight would get the wrong date.',
        c: 'Lakeflow Jobs fills in `{{...}}` references, not `${...}`. Parameters also reach a notebook as widgets, not as Spark configuration.',
        d: 'A backfill cannot supply another date. Also, `current_date()` depends on when the query executes, not on when the run started.',
      },
      explanation:
        'Dynamic value references such as `{{job.start_time.iso_date}}` are filled in when each run starts. Put the reference in a **job parameter**’s default so every task gets the date and a backfill can override it. The notebook reads the parameter as a widget with `dbutils.widgets.get`. The older reference `{{start_date}}` is deprecated and gives the date the task started, not the date the run started.',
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
        'To pass a small result from one task to a later one, set a **task value** with `dbutils.jobs.taskValues.set`. A downstream If/else task (or any task parameter) reads the task value with `{{tasks.<task_name>.values.<key>}}`. The operator `>` compares the two sides as numbers.',
      examObjective: OBJ_CONTROL,
    },
    {
      id: 'mcq-run-vs-notebook-run',
      type: 'mcq',
      question:
        'Notebook `main` runs `dbutils.notebook.run("./helpers", 300)` in one cell and `df = clean_orders(raw)` in the next, where `clean_orders` is defined in `helpers`. The second cell fails with `NameError: name \'clean_orders\' is not defined`. Why?',
      options: [
        { id: 'a', text: 'The 300-second timeout expired before `helpers` finished.' },
        { id: 'b', text: '`dbutils.notebook.run` executes `helpers` as a separate run with its own scope.' },
        { id: 'c', text: 'Functions can only be shared between notebooks through task values.' },
        { id: 'd', text: '`helpers` must call `dbutils.notebook.exit(clean_orders)` to export the function.' },
      ],
      correct: ['b'],
      optionFeedback: {
        a: 'A timeout raises an error in the first cell, not a NameError in the second.',
        b: 'Nothing defined in a separate run is visible to `main`. `%run ./helpers` would execute `helpers` in the same session and make `clean_orders` available.',
        c: 'Task values pass small JSON values between job tasks; they cannot carry functions.',
        d: '`dbutils.notebook.exit` returns a single string, never a function.',
      },
      explanation:
        '`dbutils.notebook.run` executes the target notebook as a **separate run** with its own variables; only a string returned via `dbutils.notebook.exit` comes back. `%run` executes the target **inline in the same session**, so the functions and variables of the target notebook are available afterwards. Here, `%run ./helpers` fixes the error.',
      examObjective: OBJ_TASKS,
    },
    {
      id: 'flash-mechanisms',
      type: 'flashcard',
      front: 'Which mechanism passes a value into a run, a small result between tasks, and a whole dataset between tasks?',
      back: '**Into a run**: a job or task parameter, read in a notebook with `dbutils.widgets.get`.\n**A small result**: a task value (at most 48 KiB), set with `dbutils.jobs.taskValues.set` and read with `{{tasks.<task>.values.<key>}}`.\n**A dataset**: a table.',
    },
    {
      id: 'recap',
      type: 'recap',
      title: 'You can now pass data into and between tasks',
      points: [
        'Job parameters are pushed down to every task that takes key–value parameters, and take precedence over a task parameter with the same key.',
        'Notebooks read parameters with `dbutils.widgets.get`. Widget values are strings.',
        'Dynamic value references (`{{job.run_id}}`, `{{job.start_time.iso_date}}`, `{{tasks.<task>.values.<key>}}`) are filled in at run time. The older forms, such as `{{run_id}}`, are deprecated.',
        'Task values pass small JSON results to downstream tasks. Datasets go through tables.',
        '`%run` executes another notebook in the same session and shares its definitions. `dbutils.notebook.run` starts a separate run and returns a string.',
      ],
      closing:
        'A job can use these values to decide what to run. Next: retries, Run if conditions, If/else branches and For each loops. 🔀',
    },
  ],
}
