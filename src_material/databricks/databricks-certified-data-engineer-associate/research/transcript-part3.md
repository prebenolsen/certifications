# Transcript notes — part 3 (lines 215–321)

## Topics covered (in order)
- Lab (end): syncing a notebook through a Git folder (formerly "Repos") — commit & push, pull, history
- Lecture: notebook magic commands (`%fs`, `%run`, `%sh`, `%sql`, `%python`, `%scala`, `%md`)
- Lab: magic commands — creating a Unity Catalog catalog/schema/table with default storage, generating SQL with the AI assistant, running SQL/Scala/shell/fs/run cells; Scala fails on serverless, works on classic compute
- Lecture: Git fundamentals and terminology (repository, commit, tree, remote, branch, main, clone, checkout, pull, push, fetch, reset, merge, staging, add)
- Lecture: Databricks Repos (Git folders) vs "native notebook versioning" — comparison table (instructor: an exam question appeared on this)
- Lab: native notebook Git experience shown in AWS SageMaker AI / JupyterLab (clone with a personal access token)
- Lecture: What is Delta Lake — ACID, schema enforcement, schema evolution, time travel, MERGE/DELETE/UPDATE, OPTIMIZE / Z-ORDER / VACUUM, medallion (bronze/silver/gold)
- Lab: running Delta Lake locally (Miniconda, JupyterLab, PySpark 4, Java 17, Delta 4.0.0 / Scala 2.13), write/read a Delta table, Spark UI
- Lecture: ACID transactions explained (bank-transfer example; BEGIN … COMMIT)
- Lab (start): preparing tables for a transactions demo — ALTER TABLE ADD COLUMN, new `projects` and `completions` tables, identity columns, DESCRIBE TABLE

## Knowledge inventory

### Git folders (formerly Databricks Repos) — syncing work
- "Git folders, also known as Repos, or only to be known as Git folders going forward" — Repos has been renamed to **Git folders**. In the workspace UI a Git folder appears as a folder (no longer listed under a separate "Repos" section).
- A notebook outside a Git folder has only **version history** (save/"Save now" creates versions) — that is *not* Git; it is not committed anywhere.
- To get a notebook under Git: put (move/drag) the notebook into the Git folder, then use the Git dialog (click the branch name, e.g. `main`) → the changed file shows up → write message → **Commit and push**. The same dialog offers **Pull** and **history**.
- There is no per-notebook "connect Git" tab in Databricks notebooks (unlike some other notebook tools); Git is attached at the folder level (Git folder), not per notebook.
- Instructor opinion: "not the nicest interface."

### Magic commands (notebooks)
- Magic commands change how a single cell is interpreted; mostly to switch language, but also other actions. Same concept as in Jupyter notebooks.
- List the instructor says you should know (unsure whether on exam, "definitely things you should know"):
  - `%fs` — interact with the file system. It is a **shortcut for `dbutils.fs`** (specifically the fs utilities, not all of dbutils).
  - `%run` — run another notebook (inline in the current notebook).
  - `%sh` — run shell commands on the driver (e.g. `ls`, `pwd`).
  - `%sql` — interpret cell as SQL.
  - `%python` — interpret cell as Python.
  - `%scala` — interpret cell as Scala.
  - `%md` — Markdown cell (documentation/comments); edit by double-clicking.
- Notebook default language in the demo: Python. Choosing a language from the cell's language dropdown automatically inserts/changes the magic command, and vice versa.
- `dbutils.fs` operations mentioned from the docs: `ls` (list contents), `cp` (copy), `mv` (move), `rm` (remove), `mount`, `unmount`, `mkdirs` (make directory — note plural), `head`.

```text
%sh
ls
pwd
```
```text
%fs ls
%fs mkdirs /Volumes/main/default/my_volume/my_data
```
```python
# equivalent Python form
dbutils.fs.mkdirs("/Volumes/main/default/my_volume/my_data")
```
```text
%run ./my_other_notebook
```
- `%run` takes a **relative path** to the notebook (autocomplete helps); the instructor's first attempts with a doubled name failed, the relative path worked.

### Unity Catalog objects created in the lab (catalog / schema / table)
- Hierarchy as stated: "the catalog will contain the stuff and then the schema will actually be the database" (catalog → schema/database → tables).
- Create catalog dialog options seen: catalog types **Standard**, **Foreign**, **Shared** ("standard / foreign / shared database"); Standard = data stored and managed by Databricks.
- **Use default storage** checkbox (shown as Preview): catalog uses Databricks-managed default storage "only accessible by this workspace"; alternative is selecting an **external location**. Workspace binding option ("only need it for this workspace"). Then permissions and tags steps.
- Creating a schema: storage location is optional (inherits default storage).
- Ways to create a table: upload a file (creates a managed table from file), sample table, or SQL in the SQL editor.
- The Databricks SQL dialect is "their own flavor … Apache Spark" SQL, not Postgres.
- `information_schema` exists in each catalog (e.g. `workspace.information_schema.schema_tags`) — queried but returned no rows.
- SQL editor automatically adds a row limit to queries; in a notebook you should add `LIMIT` yourself when querying big data.
- Fully qualified three-level name used: `simple.todos.tasks` (catalog.schema.table).

```sql
CREATE TABLE simple.todos.tasks (
  id BIGINT GENERATED ALWAYS AS IDENTITY,
  task_name STRING,
  task_timestamp TIMESTAMP
);

INSERT INTO simple.todos.tasks (task_name, task_timestamp) VALUES
  ('Deploy API gateway', current_timestamp()), ...;

SELECT * FROM simple.todos.tasks LIMIT 1000;
```
- Auto-increment in Databricks SQL = `GENERATED ALWAYS AS IDENTITY` (Delta identity column), not Postgres `SERIAL`.
- AI assistant ("Generate" with Databricks Assistant) in the SQL editor can write the CREATE/INSERT SQL; not available in every cell type (instructor couldn't find it in a notebook cell on that compute).

### Compute facts surfaced by the magic-command lab
- **Scala is not supported on serverless compute** ("not supported by serverless compute") — needed classic (all-purpose) compute to run `%scala`.
- Classic cluster created with: policy **Unrestricted** ("not the most secure"), runtime **16.4 LTS (includes Scala version)**, auto-termination **30 minutes**.
- Cluster-scoped library installs (e.g. `faker`) configured earlier under the compute's Libraries carry over.
- Notebook must be **attached** to the compute ("attach and run").
- **Terminate** keeps the cluster configuration so it can be restarted later without reconfiguring (vs delete).
- `%sh pwd` in a notebook showed `/Workspace/Users/<user>` (the notebook's workspace folder).

### Scala snippet (what worked)
```scala
val data = Seq(("Alice", 1), ("Bob", 2))
val df = spark.createDataFrame(data).toDF("name", "id")
df.show()
display(df)
```
- In a Databricks notebook you do NOT wrap code in `object Main { def main(...) }`; the `spark` session already exists.

### Git fundamentals
- Git = a **distributed version control system (DVCS)**, created by Linus Torvalds (also creator of the Linux kernel); now under the Linux Foundation.
- Each change is a **commit**; the history of commits = the **tree**. A commit can contain changes to multiple files, plus a message.
- Terms:
  - **Repository** — logical container holding the codebase (≈ "codebase").
  - **Commit** — a change of data in the local repository.
  - **Tree** — entire history of a repo (the commit graph).
  - **Remote** — version of the project hosted elsewhere, used to exchange commits (technically a reference/pointer to a remote repo).
  - **Branch** — divergent path of development allowing isolated changes.
  - **main** — default/base branch; formerly named **master**.
  - **Clone** — complete local copy of a repo including its history (and git config).
  - **Checkout** — switch between branches or commits.
  - **Pull** — download changes from a remote and merge them into your branch.
  - **Push** — upload local commits to a remote.
  - **Fetch** — download data from a remote **without integrating** it into your work.
  - **Reset** — undo local changes (unstage / move back commits).
  - **Merge** — combine multiple commit histories into one.
  - **Staging** — preparing/organizing changes for a commit; `add` puts files into staging.

### Databricks Repos (Git folders) vs native notebook versioning — EXAM TIP
- Instructor: "I definitely remember getting at least one exam question about this comparison."
- "Native notebook versioning" usually means Jupyter-style notebooks with Git tooling.
- Comparison table as presented:

| Aspect | Databricks Repos | Native notebook versioning |
|---|---|---|
| Interface | Web-based, in browser | Standalone desktop app |
| Accessibility | Anywhere with internet | Only on the installed computer |
| Repo management | Directly manages repos online | Manages local copies of repos |
| Basic Git ops | "fork, star, watch" (as stated) | Simplified commit, pull, push |
| Collaboration | Direct collaboration tools: issues, PRs (as stated) | Focus on local repo management |
| Advanced Git features | Supported via commands | Simplified experience, basic features |
| Integration | Integrates with online CI/CD tools | Limited to local Git tools |

- Instructor's advice: remember what Databricks Repos can do with Git; that's enough for the exam.
- Instructor's own observation after the demo: in practice Databricks Git folders felt *less* robust than described and similar to the Jupyter experience; the table reflects Databricks' marketing framing that the exam expects.
- Demo of native: AWS **SageMaker AI** (renamed from Amazon SageMaker) notebook instance → open in **JupyterLab** (newer than Jupyter Notebook) → Git sidebar → clone repo over HTTPS; private repos need username + **personal access token** (GitHub classic PAT generated under Settings → Developer settings → Personal access tokens). Azure ML studio notebooks were tried first but couldn't open in Jupyter.

### What is Delta Lake (features slide)
- Delta Lake brings **ACID transactions, schema control, and performance improvements to data lakes**.
  - ACID transactions → reliability and consistency.
  - **Schema enforcement** → blocks bad data from being written.
  - **Schema evolution** → allows structure changes without breaking pipelines.
  - **Time travel** → query old versions of data.
  - Supports DML commands **MERGE, DELETE, UPDATE**.
  - Optimization: **OPTIMIZE**, **Z-ORDER**, **VACUUM**.
- Slide also shows **medallion architecture** (bronze → silver → gold) — Delta Lake fits that pattern; "pay attention to that."
- Delta Lake is already integrated in Databricks; it is also an open-source project you can run locally on plain Apache Spark.

### Running Delta Lake locally (lab)
- Setup: Miniconda env with Python 3.10 → `conda activate` → install JupyterLab → `pip install pyspark` (got 4.0.1, ~0.5 GB) plus extras `pyspark[sql]`, `pyspark[connect]` (Spark Connect).
- Error: "class file version … this Java runtime recognizes only up to 52" → Java 8 too old; upgraded OpenJDK to **17** (`update-alternatives` to set default). Spark 4 requires Java 17+.
- **Version compatibility matters**: Delta Lake 4.x ↔ Apache Spark 4.x; package artifact suffix is the **Scala version** (`_2.12` vs `_2.13`); Spark 4 uses Scala 2.13. Old docs showed `delta-core_2.12:2.1.0` (too old). Working: Delta 4.0.0 on Scala 2.13 (the docs' quickstart command, artifact now `delta-spark`).
- Alternative: `pip install delta-spark` then configure the SparkSession in Python.

```bash
pyspark --packages io.delta:delta-spark_2.13:4.0.0 \
  --conf "spark.sql.extensions=io.delta.sql.DeltaSparkSessionExtension" \
  --conf "spark.sql.catalog.spark_catalog=org.apache.spark.sql.delta.catalog.DeltaCatalog"
```
- The `pyspark` shell is Python and pre-creates a **`spark`** SparkSession object (as in Databricks notebooks).
- The two configs (`DeltaSparkSessionExtension`, `DeltaCatalog`) are what enable Delta; checked via `spark.conf.get(...)`.
```python
data = spark.range(0, 5)
data.write.format("delta").save("/tmp/delta-table")
df = spark.read.format("delta").load("/tmp/delta-table")
df.show()

data = spark.range(5, 10)
data.write.format("delta").mode("overwrite").save("/tmp/delta-table")   # overwrite
# quickstart continues with conditional update without overwrite (DeltaTable.update/merge)
```
- The local Spark shell exposes a **Spark UI** (jobs, stages, storage, environment …) on port 4040 — the same Spark UI available from a Databricks cluster's compute page.

### ACID transactions
- Delta Lake relies on ACID transactions to maintain data integrity during concurrent operations or failures. ACID is a general database concept, not Delta-specific.
  - **Atomicity** — all operations succeed or none do.
  - **Consistency** — data remains valid after the transaction.
  - **Isolation** — transactions don't interfere with each other.
  - **Durability** — changes are permanent once committed.
- Example (bank transfer — the classic use case; avoid partially written dependent data):
```sql
BEGIN TRANSACTION;
UPDATE bank_account SET balance = balance - 100 WHERE id = 1;
UPDATE bank_account SET balance = balance + 100 WHERE id = 2;
COMMIT;
```
- Claim: same syntax as MySQL/Postgres, and Delta Lake tables with Databricks SQL can use transactions too (see suspect claims).

### Transactions lab setup (SQL)
```sql
ALTER TABLE simple.todos.tasks ADD COLUMN project_id BIGINT;

CREATE TABLE simple.todos.projects (
  id BIGINT GENERATED ALWAYS AS IDENTITY,
  name STRING,
  CONSTRAINT projects_pk PRIMARY KEY (id)
);

CREATE TABLE simple.todos.completions (
  id BIGINT GENERATED ALWAYS AS IDENTITY,
  task_id BIGINT,
  project_id BIGINT,
  completion_timestamp TIMESTAMP,
  CONSTRAINT completions_pk PRIMARY KEY (id)
);

DESCRIBE TABLE simple.todos.tasks;   -- shows columns: id, task_name, task_timestamp
```
- Integer types: `INT` or `BIGINT` (instructor used BIGINT). Catalog Explorer → table → Details/Columns shows column info (e.g. column masks).
- SQL editor supports multiple query tabs.

## Lab-derived facts
- Notebook saves outside a Git folder only create workspace version history, not Git commits.
- Selecting a cell language rewrites the cell's magic command automatically.
- `%fs mkdirs(...)` with parentheses fails ("boolean does not take a parameter"); `%fs` uses shell-style args (`%fs mkdirs <path>`), parentheses are for `dbutils.fs.mkdirs("<path>")`.
- `%fs mkdirs` at `/` failed (cannot write to root); paths under `/Volumes/<catalog>/<schema>/<volume>/…` are the intended location. A folder "created" relative to the workspace path did not appear in the Workspace browser — `%fs` (DBFS/volumes namespace) and the workspace file tree (`/Workspace/...` seen by `%sh pwd`) are different filesystems.
- `%scala` on serverless → error "not supported by serverless compute"; works on a classic cluster (DBR 16.4 LTS).
- Notebook can appear connected but need explicit "attach" before running on a cluster.
- `information_schema` tables exist but may be empty on a fresh catalog.
- AI assistant-generated SQL needed corrections (STRING → BIGINT IDs; adding `GENERATED ALWAYS AS IDENTITY`).
- Delta on open-source Spark: mismatched Delta/Spark/Scala/Java versions produce unresolved-dependency or class-version errors; match Delta major to Spark major and Scala suffix to Spark's Scala build.

## Suspect or possibly outdated claims
- **Repos vs native notebook versioning table**: "fork, star, watch" and "issues and PRs" are GitHub (Git provider) features, not features of Databricks Git folders, which support clone, branch create/switch, commit & push, pull, merge/rebase, resolve conflicts, reset. PRs are created on the Git provider. The instructor himself said the stack-up didn't match reality. Teach the actual Git folders capabilities; mention exam framing cautiously.
- **"Repos"** naming: now **Git folders** (current exam guide uses Git folders). Instructor confirms.
- **`%fs` / DBFS**: DBFS root and mounts (`mount`/`unmount`) are legacy/deprecated in Unity Catalog workspaces; Unity Catalog **volumes** (`/Volumes/...`) are the recommended file location. `dbutils.fs.mount` is not recommended.
- **Z-ORDER** listed as Delta optimization — still valid, but Databricks now recommends **Liquid Clustering** for new tables instead of partitioning + Z-ORDER.
- **"Scala is functional programming … a layer on top of SQL"** — wrong. Scala is a JVM language (object-functional); Spark is written in Scala. Not a layer on SQL.
- **"Delta Lake tables with Databricks SQL can use transactions (BEGIN…COMMIT)"** — historically Delta guaranteed ACID per single statement/single table; multi-statement, multi-table transactions (`BEGIN TRANSACTION … COMMIT`) are a newer Databricks feature (Preview as of 2025, catalog-managed tables). Verify current status before teaching; exam likely only expects per-operation ACID via the transaction log.
- **PRIMARY KEY constraints** in Unity Catalog are **informational (not enforced)**; instructor treats them like Postgres keys. Worth flagging.
- **Default storage** for catalogs shown as Preview at recording time — may be GA now; verify.
- Catalog type "shared database" — actual UI options are Standard / Foreign / Shared (Delta Sharing); instructor misspoke.
- `%run` described just as "run a notebook" — notably it runs the target **inline in the same context** (variables/functions become available), unlike `dbutils.notebook.run()` which runs a separate ephemeral job; not mentioned.
- Instructor uncertain whether magic commands are on the exam.
- Delta local setup used `delta-core` naming from old docs; artifact is `delta-spark` since Delta 3.0.
