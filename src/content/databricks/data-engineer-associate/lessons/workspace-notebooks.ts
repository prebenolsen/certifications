import type { Lesson } from '@/types/content'

/**
 * Lesson: working in the workspace — notebooks, magic commands, dbutils,
 * workspace files vs volumes, the SQL editor, Genie Code (formerly Databricks
 * Assistant), and Databricks Connect.
 * Maps to exam Section 1 (core components of the platform). Underpins every
 * hands-on question in later sections, which show notebook code.
 *
 * Added in the v2 rebuild. Facts checked against the notebook, notebook
 * workflow, Databricks Connect and Genie Code docs — see
 * research/author-report-platform.md.
 */
export const workspaceNotebooksLesson: Lesson = {
  id: 'workspace-notebooks',
  title: 'Working in the workspace: notebooks, magic commands & dbutils',
  summary:
    'Notebooks and their languages, magic commands, dbutils, workspace files vs volumes, the SQL editor, Genie Code (formerly Databricks Assistant), and Databricks Connect.',
  status: 'complete',
  cards: [
    {
      id: 'hook',
      type: 'scenario',
      eyebrow: 'Why this matters',
      title: 'Three similar cells, and only one shares variables',
      body: 'An exam question shows three notebook cells:\n\n`%run ./setup`\n`%fs ls /Volumes/dev/raw/landing`\n`dbutils.notebook.run("./setup", 600)`\n\nThe question asks which cell makes the variables from the `setup` notebook available to the next cell. The answer is `%run`. The second cell only lists files, and the third cell runs `setup` separately and does not share its variables.\n\nThe exam shows real notebook code like this, and expects you to know what each line does and where it runs.',
      atWork: 'Many notebook errors come from confusion about where a cell runs: in which language, on which machine, and against which file system.',
    },
    {
      id: 'concept-notebooks',
      type: 'concept',
      title: 'Notebooks: cells, a default language and attached compute',
      body: 'A Databricks **notebook** is a sequence of cells. Each cell holds code or Markdown text, and results such as tables and charts appear under the cell. A Databricks notebook works much like a Jupyter notebook, but is stored in the workspace, where you can share it and control who may open or edit it.\n\nEvery notebook has a **default language** (**Python, SQL, Scala or R**), shown beside its name. To run code, a notebook must be **attached** to compute: serverless compute, an all-purpose cluster, or a SQL warehouse if the notebook uses only SQL. `Shift+Enter` runs a cell.\n\n`display(df)` shows a DataFrame as a table that you can sort, filter and turn into a chart.\n\nThe **Schedule** button in the toolbar creates a Lakeflow job that runs the notebook.',
      takeaways: [
        'A notebook has a default language, and runs code only when attached to compute.',
        'Use `display()` to look at data: it shows at most 10,000 rows or 2 MB. `collect()` loads every row into the driver’s memory.',
      ],
    },
    {
      id: 'concept-magic',
      type: 'concept',
      title: 'Magic commands: change how one cell runs',
      body: 'A **magic command** is a `%` keyword on the first line of a cell that changes how that one cell runs:\n\n• `%python`, `%sql`, `%scala`, `%r` — run this cell in another language.\n• `%md` — render the cell as Markdown documentation.\n• `%sh` — run shell commands **on the driver node only**, not the workers.\n• `%fs` — run a file command, such as listing or copying files.\n• `%run` — run another notebook **inline**, as if its cells were part of this notebook.\n• `%pip` — install Python packages for this notebook’s session.\n\nWhen you choose a language in a cell’s dropdown, the notebook writes the magic command for you.',
      takeaways: [
        '`%sh` runs on the driver only. To run a shell command on every node, use an init script (a shell script that runs while the cluster starts).',
      ],
    },
    {
      id: 'mistake-languages',
      type: 'mistake',
      title: 'Python and SQL cells do not share variables',
      myth: '"I set `threshold = 100` in a Python cell, so my next `%sql` cell can use `threshold`."',
      reality: 'Each language runs in its **own interpreter**, so variables do not cross between languages. Languages share data through **Spark** instead. In Python, register a DataFrame as a temporary view with `df.createOrReplaceTempView("v")`. A SQL cell can then query `v`. Both languages can also read the same table.\n\nFrom SQL to Python there is a shortcut: the result of the last `%sql` cell is available in Python as a DataFrame named `_sqldf`.',
    },
    {
      id: 'concept-run',
      type: 'concept',
      title: '%run shares variables; dbutils.notebook.run() returns a string',
      body: 'There are two ways to call one notebook from another:\n\n• `%run ./setup` runs `setup` **inline, in the same context**. The functions and variables of `setup` become available in the calling notebook. `%run` must be alone in its cell, and cannot return a value.\n• `dbutils.notebook.run("./setup", 600, {"env": "dev"})` runs `setup` as a **separate, temporary job** with its own variables. The 600 is a **timeout in seconds**. The last argument passes **parameters**, which `setup` reads through widgets (covered in a later card). The call returns one **string**: the value that `setup` passes to `dbutils.notebook.exit(...)`.\n\nUse `%run` to share code. Use `dbutils.notebook.run()` to run a step with parameters and get a result back.',
      takeaways: [
        '`%run` uses the same context, shares variables and functions, and returns no value.',
        '`dbutils.notebook.run()` starts a separate run, accepts parameters, and returns one string.',
        'For larger projects, Databricks recommends keeping shared code in `.py` files and using Lakeflow Jobs to run notebooks in order.',
      ],
    },
    {
      id: 'tf-run',
      type: 'truefalse',
      statement:
        'After `dbutils.notebook.run("./config", 60)` finishes, variables defined in `config` can be used in the calling notebook.',
      answer: false,
      explanation:
        '`dbutils.notebook.run()` runs the other notebook as a **separate, temporary job** with its own variables. Only the string that the other notebook passes to `dbutils.notebook.exit()` comes back. To make another notebook’s variables and functions available, use `%run ./config`, which runs `config` inline, in the same context as the calling notebook.',
    },
    {
      id: 'concept-dbutils',
      type: 'concept',
      title: 'dbutils: utilities available in every notebook',
      body: '**`dbutils`** (Databricks Utilities) is an object that every notebook has ready to use, like `spark`. The main modules:\n\n• `dbutils.fs` works with files: `ls`, `cp`, `mv`, `rm`, `mkdirs`, `head`, `put`.\n• `dbutils.widgets` handles **widgets**, the input parameters of a notebook. `text(...)` creates a widget and `get("name")` reads its value. Job parameters also arrive through widgets.\n• `dbutils.secrets` reads passwords and tokens. `get(scope, key)` fetches one secret from a **secret scope**, a named group of secrets. If you print the secret, the notebook shows `[REDACTED]`.\n• `dbutils.notebook` has `run(...)` and `exit(...)`.\n• `dbutils.jobs.taskValues` passes small values between the tasks of a job. Module 4 covers task values.\n• `dbutils.library.restartPython()` restarts Python after `%pip install`, so that new library versions load.',
      takeaways: [
        'Read credentials with `dbutils.secrets.get`; never write a password in the code.',
        '`dbutils.help()` lists every module.',
      ],
    },
    {
      id: 'example-fs',
      type: 'example',
      title: 'The same file command with %fs and with dbutils.fs',
      intro: '`%fs` is a short form of `dbutils.fs`. Both cells create the same folder, and the second cell then lists the files in the folder:',
      code: {
        language: 'python',
        content:
          '# cell 1 (magic):\n# %fs mkdirs /Volumes/dev/raw/landing/orders\n\n# cell 2 (Python): the same operation\ndbutils.fs.mkdirs("/Volumes/dev/raw/landing/orders")\nfiles = dbutils.fs.ls("/Volumes/dev/raw/landing/orders")',
      },
      explanation: '`%fs` takes arguments separated by spaces, as in a shell. `%fs mkdirs(...)` with parentheses fails. `dbutils.fs` is a normal Python call, so its result can be stored in a variable such as `files`.',
    },
    {
      id: 'concept-files',
      type: 'concept',
      title: 'Workspace files hold code; volumes hold data',
      body: 'A notebook can reach two separate places for files:\n\n• **Workspace files** are under `/Workspace/...`, the folders you see in the Workspace browser: notebooks, `.py` files, small configuration files and Git folders. Workspace files are for **code**. `%sh pwd` in a notebook prints the notebook’s own folder, such as `/Workspace/Users/ana@acme.com`.\n• **Volumes** are under `/Volumes/<catalog>/<schema>/<volume>/...` and are governed by Unity Catalog. Volumes are for **data files**: newly arrived files, exports and images.\n\n`%fs` and `dbutils.fs` do not look in the workspace folders by default. To reach a workspace file with either command, start the path with `file:`, as in `file:/Workspace/Users/ana@acme.com/`. Volume paths need no prefix.',
      takeaways: [
        'Store code in workspace files and data files in volumes.',
        'With `dbutils.fs` and `%fs`, a volume path works as written, but a workspace path needs the prefix `file:`.',
      ],
    },
    {
      id: 'concept-versioning',
      type: 'concept',
      title: 'Notebook version history is not Git',
      body: 'Notebooks save automatically, and **File → Version history** lets you view and restore earlier versions. Version history does **not** replace Git: there are no branches, no remote repository and no pull requests.\n\nTo use Git, put the notebook in a **Git folder** (formerly *Databricks Repos*). A Git folder is a workspace folder linked to a remote repository, where you can commit, push, pull and switch branches. Module 5 covers Git folders.',
    },
    {
      id: 'concept-sql-editor',
      type: 'concept',
      title: 'The SQL editor: for work that is only SQL',
      body: 'The **SQL editor** is an alternative to notebooks for work that is only SQL. The SQL editor has query tabs, a browser for catalogs and schemas, autocomplete, and charts on the results. Three details matter:\n\n• The SQL editor runs **only on a SQL warehouse**, never on an all-purpose cluster.\n• By default, the SQL editor returns at most **1,000 rows**. Clear the *Limit 1000* option, or write your own `LIMIT`, to change the number.\n• The **catalog and schema dropdowns** set where Databricks looks for a table when the query gives only the table name. Selecting the right catalog here also prevents the Hive metastore error from the Unity Catalog lesson.',
    },
    {
      id: 'concept-assistant',
      type: 'concept',
      title: 'Genie Code (formerly Databricks Assistant)',
      body: '**Genie Code**, called **Databricks Assistant** until 2026, is the AI assistant built into notebooks, the SQL editor and the file editor. Genie Code knows the Unity Catalog tables you have access to, so it can write SQL with the real column names.\n\n• **Generate code** from a request in plain language, or edit code you have selected.\n• **Diagnose error** appears when a cell fails. Genie Code reads the error and the code, and proposes a fix that you **accept or reject**.\n• **Quick Fix** suggests one-line fixes for simple errors.\n\nGenie Code can also work as an agent: it plans a larger task, runs code and corrects errors by itself.\n\nWhen an exam question asks for the built-in way to debug a failing notebook or query, the answer is this assistant. Its suggestions can be wrong, so review a fix before you accept it.',
      takeaways: [
        '**Diagnose error** proposes a fix for a failed cell, and you accept or reject the fix.',
      ],
    },
    {
      id: 'concept-connect',
      type: 'concept',
      title: 'Databricks Connect: run Spark code from a local IDE',
      body: '**Databricks Connect** is a client library for code in a local IDE (VS Code, PyCharm, IntelliJ) or in your own application. The Spark code runs on Databricks compute, including serverless compute. All other code runs on your own machine, so you can set breakpoints and debug as usual.\n\nDatabricks Connect is built on **Spark Connect**. The client sends the *plan* of each DataFrame operation to Databricks, which runs the plan and returns the results. Unity Catalog permissions apply as they do in the workspace.\n\nDatabricks Connect supports Python, Scala and R. The **Databricks extension for VS Code** uses Databricks Connect for debugging, and can also run a file or notebook as a job in the workspace.',
      takeaways: [
        'With Databricks Connect, Spark code runs on Databricks compute and all other code runs on your machine.',
      ],
    },
    {
      id: 'mcq-run',
      type: 'mcq',
      question:
        'A notebook `etl_main` must reuse helper functions and a `config` dictionary defined in notebook `./common`, then call those functions directly. Which cell achieves this?',
      options: [
        { id: 'a', text: '`dbutils.notebook.run("./common", 300)`' },
        { id: 'b', text: '`%run ./common` alone in its own cell' },
        { id: 'c', text: '`%sh python ./common`' },
        { id: 'd', text: '`%fs cp ./common ./etl_main`' },
      ],
      correct: ['b'],
      optionFeedback: {
        a: '`dbutils.notebook.run()` runs `common` as a separate job. The functions and variables do not come back, only the string passed to `dbutils.notebook.exit()`.',
        b: '`%run` runs `common` inline, so its functions and variables become available in `etl_main`.',
        c: '`%sh` runs shell commands on the driver; it does not load a notebook’s definitions into your Python session.',
        d: '`%fs cp` only copies files; it does not run a notebook.',
      },
      explanation:
        '`%run <path>` runs another notebook **inline, in the same context**, so the other notebook’s functions and variables become available. `%run` must be alone in its cell. `dbutils.notebook.run()` starts a separate job with its own variables and returns only a string.',
      examObjective:
        'Understand the core components of the Databricks Data Intelligence Platform, such as its architecture, Delta Lake, and Unity Catalog.',
    },
    {
      id: 'mcq-magic',
      type: 'mcq',
      question:
        'An engineer runs `%sh ls /local_disk0/tmp` in a notebook attached to a 10-worker cluster and sees only a few files, although every executor writes temporary files there. Why?',
      options: [
        { id: 'a', text: '`%sh` runs only on the driver node, so it lists the driver’s local disk.' },
        { id: 'b', text: '`%sh` lists Unity Catalog volumes, not local disks.' },
        { id: 'c', text: 'Shell commands are only supported on serverless compute.' },
        { id: 'd', text: '`%sh` samples one random worker per execution.' },
      ],
      correct: ['a'],
      optionFeedback: {
        a: '`%sh` runs on the driver only and cannot see the workers’ disks.',
        b: '`%sh` runs an ordinary shell on the driver, so a local path such as `/local_disk0/tmp` lists the driver’s local disk.',
        c: 'Shell commands also work on classic compute. The command did run, but only on the driver.',
        d: '`%sh` never picks a worker; it always runs on the driver.',
      },
      explanation:
        'The `%sh` magic command runs shell commands **only on the driver node**, so the listing shows the driver’s local disk and not the files on the 10 workers. To run a shell command on every node, use an init script, which runs on each node while the cluster starts.',
      examObjective:
        'Understand the core components of the Databricks Data Intelligence Platform, such as its architecture, Delta Lake, and Unity Catalog.',
    },
    {
      id: 'flash-magic',
      type: 'flashcard',
      front: 'What do `%run`, `%fs`, `%sh` and `%pip` each do?',
      back: '`%run` runs another notebook inline and shares its variables.\n`%fs` runs `dbutils.fs` file commands.\n`%sh` runs shell commands on the **driver** only.\n`%pip` installs Python packages for this notebook’s session.',
    },
    {
      id: 'recap',
      type: 'recap',
      title: 'You can now read and run notebook code',
      points: [
        'A notebook has a default language (Python, SQL, Scala or R), and runs code only when attached to compute.',
        'A magic command such as `%sql`, `%md`, `%run` or `%pip` changes how one cell runs. `%sh` runs on the driver only.',
        'Languages do not share variables. They share data through Spark, with temporary views and tables.',
        '`%run` shares functions and variables. `dbutils.notebook.run()` starts a separate run and returns one string.',
        '`dbutils` works with files, widgets, secrets, other notebooks and task values.',
        'Workspace files (`/Workspace/...`) hold code; volumes (`/Volumes/...`) hold data files.',
        'A notebook’s version history does not replace Git.',
        'The SQL editor runs only on a SQL warehouse.',
        'Genie Code (formerly Databricks Assistant) generates code and proposes fixes with **Diagnose error**.',
        'Databricks Connect runs Spark code from a local IDE on Databricks compute.',
      ],
      closing: 'You have finished Module 1 and know the platform. Module 2 covers how to bring data into Databricks: ingestion patterns, files, streams and connectors. 📥',
    },
  ],
}
