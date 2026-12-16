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
      title: 'Three lines that look alike',
      body: 'An exam question shows three notebook cells:\n\n`%run ./setup`\n`%fs ls /Volumes/dev/raw/landing`\n`dbutils.notebook.run("./setup", 600)`\n\nThe question asks which line makes `setup`’s variables available to the next cell. The exam is practical: it shows real notebook code and expects you to know what each line does and where it runs.',
      atWork:
        'Half of notebook debugging is knowing which process, which language and which filesystem a cell is talking to.',
    },
    {
      id: 'concept-notebooks',
      type: 'concept',
      title: 'Notebooks: cells, a default language, attached compute',
      body: 'A Databricks **notebook** is a sequence of cells, each holding code or Markdown, with results (tables, charts) rendered under the cell. A notebook is Jupyter-like, but not Jupyter: it lives in the workspace and is shared, permissioned and versioned there.\n\nEvery notebook has a **default language** (**Python, SQL, Scala or R**) shown beside its name. A notebook runs nothing until it is **attached** to compute: serverless, an all-purpose cluster, or a SQL warehouse for SQL-only work. `Shift+Enter` runs a cell. `display(df)` renders a DataFrame as an interactive, sortable table with built-in charts.\n\nThe toolbar’s **Schedule** button turns the notebook into a Lakeflow job.',
      takeaways: [
        'Notebook = cells + default language + attached compute.',
        '`display()` = rich, limited-row rendering; prefer it over `collect()`.',
      ],
    },
    {
      id: 'concept-magic',
      type: 'concept',
      title: 'Magic commands: per-cell overrides',
      body: 'A **magic command** is a `%` keyword on the first line of a cell that changes how that one cell is run:\n\n• `%python`, `%sql`, `%scala`, `%r` — run this cell in another language.\n• `%md` — render the cell as Markdown documentation.\n• `%sh` — run shell commands **on the driver node only**, not the workers.\n• `%fs` — shorthand for `dbutils.fs` file commands, with shell-style arguments.\n• `%run` — run another notebook **inline**, in this notebook’s context.\n• `%pip` — install Python packages for this notebook’s session.\n\nChoosing a language from a cell’s dropdown writes the magic command for you.',
      takeaways: [
        '`%sh` runs on the driver only; use an init script to run something on every node.',
        '`%fs ls <path>` = `dbutils.fs.ls("<path>")`.',
      ],
    },
    {
      id: 'mistake-languages',
      type: 'mistake',
      title: '"Variables flow between %python and %sql cells"',
      myth: '"I set `threshold = 100` in a Python cell, so my next `%sql` cell can use `threshold`."',
      reality:
        'Each language runs in its **own interpreter**; variables do not cross between them. Languages share data through **Spark**. Register a temp view from Python (`df.createOrReplaceTempView("v")`) and query `v` in SQL, or use the table itself.\n\nOne convenience goes the other way: the result of the last `%sql` cell is available in Python as the DataFrame `_sqldf`.',
    },
    {
      id: 'concept-run',
      type: 'concept',
      title: '%run vs dbutils.notebook.run()',
      body: 'Two ways to call one notebook from another, with opposite behavior:\n\n• `%run ./setup` executes `setup` **inline, in the same context**. The functions and variables of `setup` become available in the caller, as if the cells of `setup` were pasted in. `%run` must be alone in its cell and cannot return a value. `%run` is the standard way to share helper code and configuration.\n• `dbutils.notebook.run("./setup", 600, {"env": "dev"})` starts the notebook as a **separate, ephemeral run** with its own state. The call takes string **arguments** (read via widgets) and a **timeout in seconds**. The call returns the single **string** the child notebook passes to `dbutils.notebook.exit(...)`; nothing else comes back.\n\nRule: share code → `%run`. Run a parameterized step and get a result → `dbutils.notebook.run`.',
      takeaways: [
        '`%run` = same context, shares variables, no return value.',
        '`dbutils.notebook.run` = new run, parameters in, one string out.',
      ],
    },
    {
      id: 'tf-run',
      type: 'truefalse',
      statement:
        'After `dbutils.notebook.run("./config", 60)` finishes, variables defined in `config` can be used in the calling notebook.',
      answer: false,
      explanation:
        '`dbutils.notebook.run()` executes the target as a **separate ephemeral run** with its own state. Only the string passed to `dbutils.notebook.exit()` comes back. To make another notebook’s variables and functions available, use `%run ./config`, which runs it inline in the caller’s context.',
    },
    {
      id: 'concept-dbutils',
      type: 'concept',
      title: 'dbutils: the notebook toolbox',
      body: '**`dbutils`** (Databricks Utilities) is an object pre-loaded in every notebook, like `spark`. The modules that matter:\n\n• `dbutils.fs` — files: `ls`, `cp`, `mv`, `rm`, `mkdirs`, `head`, `put`.\n• `dbutils.widgets` — notebook parameters: `text(...)` creates an input, `get("name")` reads it. Job parameters arrive through widgets.\n• `dbutils.secrets` — `get(scope, key)` fetches a password or token from a **secret scope**. Printing the value shows `[REDACTED]`.\n• `dbutils.notebook` — `run(...)` and `exit(...)`, above.\n• `dbutils.jobs.taskValues` — pass small values between tasks of a job (module 4).\n• `dbutils.library.restartPython()` — restart Python after a `%pip install` so new versions load.',
      takeaways: [
        'Credentials come from `dbutils.secrets.get`, never from literals in code.',
        '`dbutils.help()` lists every module.',
      ],
    },
    {
      id: 'example-fs',
      type: 'example',
      title: '%fs and dbutils.fs are the same call',
      intro: 'Shell-style arguments with `%fs`; Python call syntax with `dbutils.fs`:',
      code: {
        language: 'python',
        content:
          '# cell 1 (magic):\n# %fs mkdirs /Volumes/dev/raw/landing/orders\n\n# cell 2 (Python): the same operation\ndbutils.fs.mkdirs("/Volumes/dev/raw/landing/orders")\nfiles = dbutils.fs.ls("/Volumes/dev/raw/landing/orders")\n\npwd = dbutils.secrets.get(scope="erp", key="db-password")  # prints [REDACTED]',
      },
      explanation:
        '`%fs mkdirs(...)` with parentheses fails: `%fs` takes shell-style arguments only. Paths under `/Volumes/...` are governed by Unity Catalog; the DBFS root (`/`) is legacy and often not writable.',
    },
    {
      id: 'concept-files',
      type: 'concept',
      title: 'Two filesystems: workspace files vs volumes',
      body: 'A notebook can see two different file trees, and mixing them up is a classic first-week error:\n\n• **Workspace files** live at `/Workspace/...`, the tree in the Workspace browser: notebooks, `.py` modules, small config files, Git folders. `%sh pwd` in a notebook prints the notebook’s folder, e.g. `/Workspace/Users/ana@acme.com`. This tree is for **code**, not data.\n• **Volumes** live at `/Volumes/<catalog>/<schema>/<volume>/...`, governed by Unity Catalog. Volumes are for **data files**: landing zones, exports, images.\n\n`%fs` and `dbutils.fs` default to the DBFS/volume namespace, so a folder created with either one does not appear in the Workspace browser.',
      takeaways: [
        'Code → workspace files. Data files → volumes.',
        'Same word "file", two separate filesystems.',
      ],
    },
    {
      id: 'concept-versioning',
      type: 'concept',
      title: 'Notebook version history is not Git',
      body: 'Notebooks autosave, and **File → Version history** lets you view and restore earlier saves. Version history is useful, but it is **not** version control: no branches, no commits to a remote, no pull requests, no review.\n\nFor Git, put the notebook in a **Git folder** (formerly *Databricks Repos*): a workspace folder linked to a remote repository, where you commit, push, pull and switch branches. Module 5 covers Git folders.',
    },
    {
      id: 'concept-sql-editor',
      type: 'concept',
      title: 'The SQL editor',
      body: 'The **SQL editor** is the SQL-first alternative to notebooks: query tabs (saved once named), a schema browser, autocomplete, and visualizations on results. Three details matter:\n\n• The SQL editor runs **only on a SQL warehouse**, never on an all-purpose cluster.\n• The SQL editor adds an automatic **row limit** to displayed results. In a notebook, add your own `LIMIT` when exploring big tables.\n• The editor’s **catalog and schema dropdowns** set the current namespace. An unset catalog usually causes the "Hive metastore is disabled" error; pick a catalog or use three-level names.',
    },
    {
      id: 'concept-assistant',
      type: 'concept',
      title: 'Genie Code (formerly Databricks Assistant)',
      body: '**Genie Code**, renamed in 2026 from **Databricks Assistant**, is the AI pair-programmer built into notebooks, the SQL editor and the file editor. Genie Code knows your Unity Catalog tables, so it can write SQL against real column names.\n\n• **Generate** code from a plain-language request, or edit a selected block.\n• **Diagnose error** — when a cell fails, Genie Code reads the error and your code, explains the cause and proposes a fix. **Quick Fix** handles simple errors in one click.\n• Proposed changes appear as a **diff you accept or reject**; nothing is applied silently.\n\nFor the exam: when a question asks for the built-in way to debug a failing notebook or query, Genie Code is the answer. In real work Genie Code is often wrong, so review the diff.',
      takeaways: [
        'Diagnose error = explain + propose a fix for a failed cell.',
        'You accept or reject the changes Genie Code proposes.',
      ],
    },
    {
      id: 'concept-connect',
      type: 'concept',
      title: 'Databricks Connect: your IDE, Databricks’ compute',
      body: '**Databricks Connect** is a client library for code in a local IDE (VS Code, PyCharm, IntelliJ) or a custom application. The library runs the code’s Spark work on Databricks compute, including serverless. Databricks Connect is built on open-source **Spark Connect**: the client sends the *plan* of each DataFrame operation to the cluster, which executes the plan and returns results. Plain Python still runs on your laptop, so you can set breakpoints and debug.\n\nThe **Databricks extension for VS Code** uses Databricks Connect, and can also run a file or notebook as a job in the workspace. Python and Scala are the main languages.',
      takeaways: [
        'Local IDE + remote Spark execution, via Spark Connect.',
        'Same Unity Catalog permissions as in the workspace.',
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
        a: '`dbutils.notebook.run()` runs `common` as a separate run; its functions and variables do not come back, only a string from `dbutils.notebook.exit()`.',
        b: '`%run` executes the notebook inline in the caller’s context, so its definitions become available.',
        c: '`%sh` runs shell commands on the driver; it does not load a notebook’s definitions into your Python session.',
        d: '`%fs` copies files in the DBFS/volume namespace; it does not execute anything.',
      },
      explanation:
        '`%run <path>` runs another notebook **inline, in the same context**, so its functions and variables are defined in the caller. `%run` must be alone in its cell. `dbutils.notebook.run()` instead starts a separate run with its own state and returns only a string.',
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
        a: 'Correct: `%sh` executes on the driver only; workers’ disks are not visible to it.',
        b: '`%sh` is an ordinary shell on the driver; volume paths are only one of the paths it can reach.',
        c: 'Shell commands run on classic compute too, so the compute type is not the reason.',
        d: 'There is no sampling: `%sh` always runs on the driver.',
      },
      explanation:
        'The `%sh` magic command runs shell commands **only on the Spark driver**, not on the workers. To run a command on every node, use a cluster init script. `%fs` / `dbutils.fs` are the tools for files in volumes and cloud storage.',
      examObjective:
        'Understand the core components of the Databricks Data Intelligence Platform, such as its architecture, Delta Lake, and Unity Catalog.',
    },
    {
      id: 'flash-magic',
      type: 'flashcard',
      front: 'What do `%run`, `%fs`, `%sh` and `%pip` each do?',
      back: '`%run` — execute another notebook inline (shares variables). `%fs` — `dbutils.fs` file commands. `%sh` — shell on the **driver** only. `%pip` — install notebook-scoped Python packages.',
    },
    {
      id: 'recap',
      type: 'recap',
      title: 'You can now read any notebook cell',
      points: [
        'Notebooks: Python/SQL/Scala/R, a default language, nothing runs until the notebook is attached to compute.',
        'Magic commands: `%python %sql %scala %r %md %sh %fs %run %pip`; `%sh` is driver-only.',
        'Languages share data through Spark (temp views, tables), not variables.',
        '`%run` = inline, shares definitions. `dbutils.notebook.run` = separate run, string out.',
        '`dbutils`: fs, widgets, secrets, notebook, jobs.taskValues, library.',
        'Workspace files (`/Workspace/...`) hold code; volumes (`/Volumes/...`) hold data.',
        'Version history ≠ Git. SQL editor runs on SQL warehouses.',
        'Genie Code (formerly Databricks Assistant): generate, **Diagnose error**, accept/reject.',
        'Databricks Connect: local IDE code, Spark executed remotely via Spark Connect.',
      ],
      closing:
        'Module 1 complete: you know the platform. Module 2 starts moving data into the platform — ingestion patterns, files, streams and connectors. 📥',
    },
  ],
}
