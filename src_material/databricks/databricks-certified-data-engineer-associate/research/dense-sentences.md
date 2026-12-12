# Dense sentences flagged for the plain-English pass

Heuristic: > 32 words, or 3+ asides (brackets, dashes, semicolons), or 2+ asides in a sentence over 24 words. Code strings excluded where detectable.


## access-control.ts

- (28w) It does **not** by itself let them read the data; someone with only `MANAGE` on a table must still be granted `SELECT` (they can grant it to themselves).
- (33w) Grant at the level that matches the requirement: “everything in this schema” → `SELECT` on the schema, which inherits to current and future tables, plus `USE CATALOG` and `USE SCHEMA` to reach it.

## asset-bundles.ts

- (28w) The target lists only the fields that change (for example `num_workers` on the job cluster with the matching `job_cluster_key`); everything it omits falls back to the top-level definition.
- (33w) A bundle declares `variables: { catalog: { default: dev_catalog } }`, a job named `ingest-${bundle.target}` whose task receives `${var.catalog}`, and targets `dev` (`default: true`, no variables) and `prod` (`variables: { catalog: main }`).
- (44w) The keywords (*deploy, version, orchestrate, CI/CD, repeatability across environments*) describe bundles: a `databricks.yml` declares jobs and pipelines next to their code in Git, targets describe each environment, and the Databricks CLI deploys the same bundle to dev, test and prod from an automated pipeline.

## auto-loader.ts

- (36w) The *classic* notification setup (`cloudFiles.useNotifications = true`) makes Auto Loader create a queue and subscription in your cloud account (SQS/SNS on AWS, Event Grid on Azure, Pub/Sub on GCP), which needs extra cloud permissions per stream.

## bronze-to-silver.ts

- (34w) What each medallion layer holds and why all three are stored, the cleanup toolkit for strings, dates, nulls and types, profiling bad data, and the constraints Delta enforces versus the ones it only records.
- (26w) Deliveries go to the **loading dock** as they arrive (bronze), get **washed, trimmed and portioned** in prep (silver), and are **plated into dishes** for service (gold).
- (20w) • **Nulls**: `dropna(subset=[...])` removes rows missing critical fields; `fillna({...})` defaults optional ones; `coalesce(a, b, \'unknown\')` returns the first non-null value.
- (15w) • `when(cond, value).otherwise(other)` (SQL: `CASE WHEN`) maps variants to one code: `"Norway"`, `"no"` → `"NO"`.
- (26w) So `count(*) - count(email)` and `count_if(email IS NULL)` both give the number of missing emails; `count_if` says it directly and handles any condition (`count_if(age < 0)`).
- (11w) `count(*)` returns 1,000 (all rows), and `count_if(email IS NULL)` returns 40.
- (42w) • **Pipeline expectations**: rules attached to a table in a Lakeflow pipeline (taught at the end of this module) that can keep, drop, or fail on violating rows and **count** violations on every run, so quality becomes a number you can watch.
- (19w) Bronze (raw + ingest metadata) → silver (clean, deduped, joined) → gold (aggregates, facts/dims); all three are stored tables.
- (9w) Profile first: `count(*)` rows, `count(col)` non-nulls, `count_if(cond)` conditional counts.

## caching.ts

- (40w) The **disk cache** (older docs call it the **Delta cache** or **DBIO cache**; it was renamed because it is not part of the Delta protocol) stores copies of remote Parquet files on the local SSDs of workers, on first read.
- (35w) `CACHE SELECT * FROM sales WHERE region = \'EU\'` loads the matching rows into the Spark cache in executor memory, and it is the recommended way to speed up repeated queries on current Databricks runtimes.
- (16w) `count()` touches every partition and fills it completely; `show()` or `display()` may compute only a few.
- (26w) The data is computed and stored the first time an **action** (such as `count()` or a write) runs, and only for the partitions that action computes.
- (28w) On **serverless compute**, `CACHE TABLE` and `df.checkpoint()` are **not supported**, and `df.cache()` / `persist()` work only on recent environment versions (5 and above) with a preview feature enabled.

## cli-and-cicd.ts

- (35w) A **service principal** is a non-human identity in the Databricks account: it can be granted permissions and given credentials like a user, but it belongs to no person and cannot sign in to the UI.
- (33w) Nothing here was clicked in the UI, so the same sequence runs unchanged in a CI pipeline, with OAuth M2M environment variables instead of `auth login` and `-t prod` instead of `-t dev`.
- (38w) Automated pipelines should authenticate as a **service principal** using **OAuth machine-to-machine (M2M)**: the client ID and secret come from the CI system’s secret store and are exposed as `DATABRICKS_HOST`, `DATABRICKS_CLIENT_ID` and `DATABRICKS_CLIENT_SECRET`, which take precedence over any `.databrickscfg`.
- (18w) The **Databricks CLI** (v0.218.0+ for bundles) wraps the REST API; profiles live in `.databrickscfg`; env vars override them.
- (19w) Humans use **OAuth U2M** (`auth login`); CI uses **OAuth M2M** as a **service principal**; PATs are the older fallback.

## cluster-configuration.ts

- (34w) **Databricks Runtime** (DBR) is the versioned set of software installed on every node: a specific Apache Spark version, Scala, Python, Java, Delta Lake, and a curated set of libraries, plus Databricks’ own performance work.

## cluster-troubleshooting.ts

- (37w) A quota or capacity termination code in the compute **event log** (such as `AWS_RESOURCE_QUOTA_EXCEEDED`, or a regional vCPU-family quota on Azure) is resolved on the cloud side: a quota increase, a different instance family, or another region.
- (37w) Two legacy patterns to recognize as wrong today: storing library files in the **DBFS root** is deprecated and disabled by default from Databricks Runtime 15.1; and the old *workspace library* object is deprecated (workspace *files* are fine).
- (29w) • **Driver OOM**: the code pulled data *to* the driver: `collect()`, `toPandas()` on millions of rows, building a broadcast of a large table, or huge results sent to `display`.
- (36w) • **Executor OOM** (often “executor lost” or a container killed for exceeding memory): the distributed work doesn’t fit, because partitions are too large (too few), skew concentrates data in one task, or too much is cached.
- (36w) A driver OutOfMemoryError after one of them is fixed by keeping the data distributed (aggregating, filtering or sampling in Spark, or writing to a table) and converting only small results, not by renting a bigger driver.

## compute-choices.ts

- (30w) For scheduled jobs and pipelines there are two **performance modes**: *performance optimized* (default, starts fast) and *standard* (slower start of several minutes, fewer DBUs, for batch that is not time-critical).
- (24w) Development → **all-purpose** (or serverless notebook) · scheduled pipeline → **job compute** (or serverless job) · BI/SQL → **SQL warehouse** (serverless for instant startup).

## control-flow.ts

- (35w) This is how a job reacts to its own failures: a cleanup task that must always run uses **All done**; a task that files an incident only when something broke uses **At least one failed**.
- (16w) A downstream task chooses its branch in **Depends on**: `check (true)` (the default) or `check (false)`.
- (37w) A job must process 12 country datasets with identical logic, continue to publishing only if a validation step finds no bad rows, and always run a summary task at the end, whether earlier tasks succeeded or failed.
- (25w) Twelve copies of the processing task; a validation notebook that raises an exception to stop the job; a summary task with the default Run if.
- (26w) A For each task over the 12 countries; an If/else condition task on the validation task value; a summary task with Run if = All done.
- (30w) Each requirement maps to a Lakeflow Jobs control-flow feature: repetition → **For each**; a data-dependent gate → **If/else condition task** reading a task value; always-run → **Run if: All done**.
- (17w) No retries by default (serverless auto-optimizes); interval measured from the failed attempt’s start; timeout applies **per attempt**.
- (12w) If/else: `==`/`!=` compare strings, `<`/`>` compare numbers; dependents pick `(true)` or `(false)`.

## copy-into.ts

- (30w) Either it is a **volume** path (`/Volumes/…`) and you hold `READ VOLUME`, or it is a cloud URI (`s3://…`, `abfss://…`, `gs://…`) under an **external location** where you hold `READ FILES`.
- (44w) Current Databricks guidance: for **very large numbers of files**, use **Auto Loader**; for SQL users who want a more scalable, robust file ingest, use a **streaming table** (`CREATE OR REFRESH STREAMING TABLE … AS SELECT * FROM STREAM read_files(…)`), which runs Auto Loader underneath.

## dedup-aggregation.ts

- (27w) Choosing which duplicate survives (and why dropDuplicates can’t), keep-latest with window functions, the count family, approximate distinct counts, HAVING vs WHERE, and profiling with describe() and summary().
- (37w) Deduplication is a standard stop on the way to silver, and it has a subtler half: when two rows share a key but differ (an old and a new version of a customer), **which one** should survive?
- (26w) If two updates for one customer share the same `updated_at`, `rank()` and `dense_rank()` give **both** the value 1, so both survive and the duplicate is back.
- (11w) • `count_if(cond)` (SQL) / `F.count_if(...)`: rows where the condition is true.
- (28w) It answers "how many unique users?" with a bounded error, **5% by default**, adjustable with the `rsd` argument (`approx_count_distinct("user_id", 0.01)` for 1%), at a fraction of the cost.
- (29w) Both return a DataFrame (display it or `.show()`), and both run a full pass over the data, which is fine on a sample and costly on a giant table.
- (25w) `distinct()` removes rows identical in **all** columns; `dropDuplicates([cols])` keeps one row per **key**, dropping others even if they differ elsewhere, and the survivor is arbitrary.
- (16w) count(*) rows · count(col) non-nulls · count_if conditions · countDistinct exact · approx_count_distinct (5% default, `rsd`).

## delta-history-maintenance.ts

- (37w) Each successful write (an `INSERT`, `UPDATE`, `MERGE`, `DELETE`, overwrite, schema change, even `OPTIMIZE`) appends one numbered commit to `_delta_log`: version 0, 1, 2… A commit lists the Parquet files **added** and the files **removed** from the table.
- (34w) If the table was at version 15 and you restore to 12, the table is now at version 16, and versions 13–15 are still in the history, so the restore itself can be undone.
- (37w) The rows are only *logically* gone; the bytes are still in the original file until it is rewritten by `OPTIMIZE`, auto compaction, or `REORG TABLE … APPLY (PURGE)`, and the old file is then removed by `VACUUM`.
- (35w) • `CONVERT TO DELTA legacy.sales_parquet` — converts an existing **Parquet** table (by name, or by `parquet.` plus a back-quoted path) to Delta **in place**: it builds a `_delta_log` over the existing files without copying data.
- (27w) • `FSCK REPAIR TABLE t` — removes log entries pointing to data files that **no longer exist** (deleted outside Delta), so queries stop failing on missing files.
- (13w) CONVERT TO DELTA (Parquet in place), FSCK REPAIR TABLE (missing files), GENERATE (manifests).

## delta-writes-merge.ts

- (33w) `INSERT OVERWRITE <table>` truncates and inserts in a single Delta commit: the row count becomes the query’s row count, the schema and properties stay, and the previous version remains available for time travel.
- (29w) Two options change the schema rules: `.option("mergeSchema", "true")` lets an append or overwrite **add** new columns; `.option("overwriteSchema", "true")` lets an overwrite **replace** the schema entirely (renamed or retyped columns).
- (33w) • **Full sync / CDC apply**: add `WHEN MATCHED AND op = \'DELETE\' THEN DELETE`, or `WHEN NOT MATCHED BY SOURCE THEN DELETE` to remove target rows that disappeared from a full snapshot.
- (26w) Id 2 matched → updated; id 4 only in source → inserted; ids 1 and 3 only in target → deleted by `NOT MATCHED BY SOURCE`.
- (40w) **`DELETE FROM t` with no `WHERE` deletes every row.** The table and its schema remain (it is not a `DROP`), and like every write it is a new version, so `RESTORE` can undo it until VACUUM removes the old files.
- (27w) To add the column on purpose, write with `.option("mergeSchema", "true")` (or `MERGE WITH SCHEMA EVOLUTION` for merges); the column is appended to the end of the schema.
- (38w) (Other databases distinguish "virtual" and "stored" generated columns; Delta has only the stored kind, with no `STORED` keyword.) Writes may omit the column; if they supply a value, it **must equal** the expression’s result or the write fails.
- (37w) **Comments** document tables and columns for everyone who finds them in Catalog Explorer: `amount DOUBLE COMMENT \'Gross, in EUR\'` in the DDL, `COMMENT ON TABLE t IS \'…\'`, or `ALTER TABLE t ALTER COLUMN c COMMENT \'…\'`.
- (14w) Identity (ALWAYS vs BY DEFAULT, gaps), generated (stored, must match), defaults (table feature), comments.

## fine-grained-security.ts

- (38w) Unity Catalog passes the column’s value in as the function’s **first argument** and returns whatever the function returns in its place: the real value for authorized readers, `NULL`, `\'***\'` or a partial value like `j***@acme.com` for everyone else.
- (17w) `current_user()` returns the user’s email and suits per-user rules; `is_member()` is the legacy check against workspace-local groups.
- (35w) “Centrally”, “thousands of tables” and “future tables” point to **ABAC**: a column-mask policy attached to a catalog or schema that matches columns by **governed tag**, with `EXCEPT` for the group that may see real values.
- (10w) Group rules use `is_account_group_member()`; per-user rules `current_user()`; `is_member()` is legacy.

## git-folders.ts

- (33w) Notebooks and files inside it open and run like any other workspace asset, but the folder carries Git state: a checked-out **branch**, uncommitted changes, and a remote to push to and pull from.
- (36w) • **GitHub**: the **Databricks GitHub App** (recommended; an OAuth login, no token to copy or rotate), or a classic or fine-grained **personal access token (PAT)**, a secret string generated in GitHub that acts as your password.
- (33w) Create a feature branch in their Git folder, fix and test the notebook, commit and push from the Git dialog, then open a pull request in the Git provider for review and merge.
- (43w) A feature **branch** isolates the change, a **pull request** gates it behind review, and the work divides cleanly: Databricks Git folders handle branching, committing and pushing; the **Git provider** (GitHub, GitLab, Azure DevOps) is where the pull request is opened, reviewed and merged.
- (35w) Manage your code development workflow within the Databricks workspace UI, including creating and switching between branches in Databricks Git Folders (formerly Databricks Repos), committing and pushing changes, and creating pull requests using Databricks Git integration.
- (34w) Linking a personal account covers personal repositories; a repository owned by a GitHub organization also needs the app installed on that organization or repository, which an org owner or repo admin does in GitHub.
- (35w) Manage your code development workflow within the Databricks workspace UI, including creating and switching between branches in Databricks Git Folders (formerly Databricks Repos), committing and pushing changes, and creating pull requests using Databricks Git integration.

## gold-layer.ts

- (28w) Refreshes are **incremental** where the engine can manage it: only what changed upstream is recomputed (this needs row tracking enabled on the Delta sources; otherwise it recomputes fully).
- (33w) **Delta table written by a job** (`CREATE OR REPLACE TABLE … AS`, `INSERT OVERWRITE`, or `MERGE`): you control every step, can run any logic (APIs, Python, complex upserts, SCD handling), on any compute.
- (14w) View kinds: standard, temporary, dynamic (who is asking), materialized (stored), metric (governed measures, `measure()`).

## how-spark-runs.ts

- (8w) In a notebook you run `df = spark.read.table("sales").filter(...).groupBy("region").sum("amount")`.
- (39w) Questions about tuning, the Spark UI (Spark’s web page of jobs, stages and tasks), out-of-memory errors and skew all assume you know **when** Spark does work, **where** it does it, and **why some steps cost far more than others**.
- (26w) You describe the work with **DataFrames** (tables in memory, with named columns and types) or with **Spark SQL**; Spark decides how to split and run it.
- (12w) Results you ask for (`collect()`, `toPandas()`, `display()`) come back *to the driver*.
- (22w) **Actions** (`count()`, `show()`, `display()`, `collect()`, `write…`/`saveAsTable`) need an actual answer, so they trigger execution of the whole plan up to that point.
- (34w) Its query optimizer, **Catalyst**, rewrites the plan: it pushes filters down to the file scan so fewer rows are read, reads only the columns you use, reorders and picks join strategies, and merges steps.
- (29w) On Databricks the physical plan may then run on **Photon** (a faster native engine, covered with compute) and be adjusted mid-flight by **Adaptive Query Execution (AQE)**, covered with tuning.
- (22w) Look at data with `display()` or `show()` (which fetch a limited number of rows), or aggregate first and collect only small results.
- (35w) The RDD API is **not available on serverless compute** or on **standard access mode** (the compute setting that lets several users share one cluster safely), so for the exam, read RDD as "legacy, low-level, unoptimized".
- (23w) Narrow transformations (filter, withColumn) run together in one stage; a **wide** transformation (groupBy) needs a **shuffle**, and every shuffle is a stage boundary.
- (8w) `count()`, `show()`/`display()`, `collect()`, and any write (`saveAsTable`, `write.save`).

## ingestion-patterns.ts

- (34w) Monday morning you inherit three feeds: a **nightly full dump** from the ERP system, **clickstream events** arriving every second, and a partner who **drops a few CSV files** into cloud storage at random times.
- (30w) • An **external location** pairs a cloud path (`s3://…`, `abfss://…`, `gs://…`) with a **storage credential** (the cloud identity, such as an IAM role) and grants `READ FILES` on that path.
- (33w) Nothing can read a path until an **external location** links that path to the credential and someone is granted `READ FILES` on it, or until a volume is created on top of it.
- (40w) Two more facts from real setups: external locations **cannot overlap** (a second location on a parent or child path of an existing one is rejected), and the old fix of mounting the bucket with access keys bypasses Unity Catalog entirely.
- (37w) Upload CSV, TSV, JSON, Avro, Parquet, text or Excel files (up to 10 files, under 2 GB in total; no zip or tar archives) and it creates a **Unity Catalog managed table**, or overwrites an existing one.
- (37w) The file stays a file, up to 5 GB each through the UI, and you read it with `read_files` (a SQL function that reads files as rows), `COPY INTO`, or Auto Loader like any other landed file.
- (29w) Incremental loading remembers what it already ingested (COPY INTO tracks loaded files with the target table; Auto Loader and Structured Streaming keep a checkpoint) and processes **only new data**.

## jdbc-rest-ingestion.ts

- (8w) `dbutils.secrets.get("scope", "key")` in Python; `secret(\'scope\', \'key\')` in SQL.
- (45w) For an HTTP API, the notebook uses an ordinary Python client such as `requests`: call the endpoint with an auth header (token from a secret scope), handle **pagination** (keep requesting the next page until none is left), and **rate limits** (back off on HTTP 429).
- (38w) Each run: read the watermark (from a small Delta control table, or `SELECT max(updated_at)` on the target), request only newer records (`?updated_since=…` or `WHERE updated_at > …`), write them, then advance the watermark **only after the write succeeds**.

## job-notifications.ts

- (33w) Job and task notifications and where they can go, duration warnings vs timeouts, SQL alerts that watch the data itself, and refreshing dashboards on a schedule or at the end of a job.
- (33w) A notification is sent when the alert triggers; it can **repeat until the alert returns to OK**, and **Notify on OK** sends a message when the condition clears: the “back to normal” message.
- (38w) In the **SQL editor**, a query’s result pane has a **+ / Visualization** option that turns the result into a chart: bar, line, area, pie, scatter, counter, table, map and more, with axes, series, colors and labels configurable.
- (33w) Charts like this are the building blocks of dashboards: an **AI/BI dashboard** (Databricks’ dashboard product, formerly *Lakeview*) lays out such visualizations, each backed by a dataset query that runs on a SQL warehouse.
- (29w) **Subscribers** receive the result each time: email subscribers get a **PDF snapshot** (optionally with data attachments); Slack and Teams destinations get an image of the dashboard with a link.
- (33w) A **dashboard task** in Lakeflow Jobs refreshes a published dashboard as part of the DAG, so it runs only after the tasks it depends on succeed, and it can email its own subscribers.

## job-parameters.ts

- (26w) Two separate problems: getting values **into** a task (the date) and getting a small result **out of** one task and into the next (the row count).
- (11w) Cast them (`int(...)`, `to_date(...)`) before using them as numbers or dates.
- (9w) `validate` calls `dbutils.notebook.exit(str(bad))`; the condition reads the exit value.

## jobs-tasks-dag.ts

- (23w) A job has tasks A (ingest), B and C (transforms, each depending only on A), and D (report, depending on B and C).

## joins-unions.ts

- (31w) Which rows survive each join type (including semi and anti joins), why broadcast joins skip the shuffle, the duplicate-column trap, and the UNION vs union() difference that silently changes row counts.
- (33w) Spark does this automatically when a side is below a size threshold (a setting covered in the tuning lesson), and you can force it with `F.broadcast(small_df)` or the SQL hint `/*+ BROADCAST(c) */`.
- (33w) Pick deliberately: stacking two non-overlapping months wants `UNION ALL` (cheaper, and nothing to remove); combining two feeds that may contain the same record wants deduplication, usually by key rather than by whole row.
- (14w) If you need deduplication, call `.distinct()` (or `dropDuplicates([...])` on a key) after the union.
- (18w) inner (default) = matches only; left/right = one side survives; full = both survive; cross = every combination.

## lakeflow-connect.ts

- (40w) The same configuration can be defined as code with the Databricks API, CLI or Declarative Automation Bundles (a project folder that defines Databricks resources as code; module 5), so it moves through dev, test and prod like any other pipeline.
- (26w) The usual pattern: land nested data raw in **bronze**, then flatten what analytics needs (dot paths like `payload.user.id`, `explode()` for arrays) on the way to silver.
- (34w) Prioritize between Auto Loader, Lakeflow Connect (standard and managed connectors), partner connectors, and other ingestion methods based on technical requirements such as data volume, ingestion frequency, data types, and governance needs with Unity Catalog.
- (42w) Match the tool to the job: (1) nightly sync of a SQL Server orders database, including deletes; (2) continuous ingestion of millions of small JSON events landing in S3; (3) weekly pull from a small vendor REST API with no connector available.
- (26w) COPY INTO reads files, not a database; a REST client is the wrong tool for millions of files in S3; Auto Loader cannot call an API.
- (34w) Prioritize between Auto Loader, Lakeflow Connect (standard and managed connectors), partner connectors, and other ingestion methods based on technical requirements such as data volume, ingestion frequency, data types, and governance needs with Unity Catalog.

## lakeflow-overview.ts

- (38w) **Standard connectors** (the exam guide’s term) are the customizable layer: Auto Loader, `COPY INTO` (a SQL command that loads files into a table) and Structured Streaming (Spark’s streaming engine) for files and streams, where you configure more yourself.
- (30w) A **job** is a graph of **tasks** — run a notebook, run a SQL query, refresh a dashboard, trigger a pipeline — with dependencies saying what must finish before what.
- (40w) A team ingests Salesforce data hourly with a managed connector, refines it into silver and gold tables with data-quality rules, and needs the whole thing to run at 6am, retry twice on failure, and alert on-call if it still fails.

## lakeflow-pipelines.ts

- (35w) Declaring what each table should contain and letting the engine work out the order, the incremental reads, the retries and the quality checks — plus pipeline settings, the STREAM keyword, and reading legacy DLT syntax.
- (35w) Writing a pipeline as ordered steps is like driving with turn-by-turn notes you wrote yourself: fine until a road closes, and useless the moment the route changes, because you have to rewrite the whole list.
- (36w) It defines a streaming table that incrementally reads `orders_raw`, a dataset defined in the same pipeline; today it would be written `CREATE OR REFRESH STREAMING TABLE orders_clean AS SELECT * FROM STREAM(orders_raw) WHERE amount > 0`.
- (21w) `STREAM()` controls how a source is read (incrementally), not whether the pipeline runs triggered or continuous; that is a pipeline setting.
- (25w) Three actions: no clause = **warn** (row kept, violation counted); **`DROP ROW`** (row discarded, counted); **`FAIL UPDATE`** (the update stops and its changes roll back).
- (28w) • **Declarative Automation Bundles** (formerly Databricks Asset Bundles) ship it: a `databricks.yml` project that declares the pipeline (and other resources) as code, promoted through dev, test and prod.

## lakehouse-foundations.ts

- (36w) **Delta Lake** is an **open table format**: data is stored as ordinary **Parquet** files in cloud storage, and next to them sits a folder called `_delta_log` holding the **transaction log**, an ordered list of numbered commits.
- (33w) Every table, view, volume (a governed folder of files), function and model gets a three-part name, `catalog.schema.object`, and **one central place** for permissions, lineage (which table was built from which) and audit logs.
- (26w) The data stays as Parquet files in cloud object storage (S3/ADLS/GCS); the `_delta_log` folder next to them is what makes them behave like a transactional table.
- (39w) Each requirement maps to a platform piece: rollbacks → Delta **time travel**, audit → the **transaction log** plus **Unity Catalog** audit and lineage, one source of truth for AI *and* BI → **one governed Delta table** instead of copies.

## lineage-audit-sharing.ts

- (34w) Prioritize between Auto Loader, Lakeflow Connect (standard and managed connectors), partner connectors, and other ingestion methods based on technical requirements such as data volume, ingestion frequency, data types, and governance needs with Unity Catalog.
- (43w) Before booking the exam, take each module quiz, work through every question in your review list until you can explain the right answer, and reread the official exam guide’s outline line by line — each line should now name something you can explain.

## liquid-clustering.ts

- (26w) Databricks’ guidance: **don’t partition tables under 1 TB**; make sure **each partition holds at least 1 GB**; use only **low- or known-cardinality** columns (few distinct values).
- (24w) Delta tables need housekeeping: **`OPTIMIZE`** (compaction and clustering), **`VACUUM`** (deleting data files no longer referenced, older than the retention period), and **`ANALYZE`** (refreshing statistics).
- (16w) `PARTITIONED BY (order_date)` plus a nightly `OPTIMIZE … ZORDER BY (customer_id)`, combined with `CLUSTER BY (customer_id)`.

## managed-external-tables.ts

- (32w) A `LOCATION \'<path>\'` clause (inside an external location) · DROP keeps the files · `ALTER TABLE … SET MANAGED` converts it in place (Delta only; rollback with `UNSET MANAGED` within 14 days).

## monitoring-jobs.ts

- (33w) But over six weeks the nightly ETL crept from 40 minutes to 3 hours as data grew, until one morning it collided with the 8am dashboard refresh and the CFO saw yesterday’s numbers.
- (37w) The Runs tab has two layouts: a **list view** (one row per run) and a **matrix view**, a grid with one column per run and one row per task, plus a bar per run showing its duration.
- (44w) It filters by job name, run status, run ID, error code, run-as identity and time window, and shows a **Top 5 error types** table, so a wave of identical failures (an expired credential, a dropped table) is recognized as one problem rather than twenty.
- (38w) A **task** can additionally be **Upstream failed** (its *Run if* condition, by default “all dependencies succeeded”, was not met), **Excluded** (a *Run if* condition such as “at least one failed” was not met), **Disabled**, or **Waiting for retry**.
- (37w) Clicking a failed task opens its **output**: the error and stack trace, the notebook with the failing cell highlighted, and links to the **driver logs** and, on classic compute, the **Spark UI** (on serverless, the query profile).
- (34w) A pipeline task in a job is a Lakeflow Spark Declarative Pipeline, and its detail lives in the pipeline’s **event log**: every update’s progress, errors, **data-quality expectation results** (rows passed, dropped, failed), and lineage.
- (28w) For long-range, cross-job questions, the **`system.lakeflow`** tables (such as `job_run_timeline`, with each run’s `result_state`) retain 395 days and can be aggregated with SQL; joining with **`system.billing.usage`** adds cost.
- (27w) Where do you look for (1) one job’s trend, (2) failures across all jobs this week, (3) a year of failure rates, (4) a pipeline’s expectation results?
- (25w) (1) The job’s **run history / matrix view** · (2) **Jobs & Pipelines → Runs** · (3) **`system.lakeflow.job_run_timeline`** · (4) the pipeline **event log** (`event_log()`).

## nested-data.ts

- (33w) Structs, arrays and maps; reaching inside them with dots and indexes; parsing JSON strings or storing them as VARIANT; explode vs explode_outer vs flatten; and the array functions that avoid exploding at all.
- (15w) `element_at(items, 1)` is **1-based**, and negative positions count from the end (`element_at(items, -1)` = last).
- (17w) The schema is a DDL string (`\'id BIGINT, items ARRAY<STRING>\'`); `schema_of_json(\'<sample json>\')` derives one from an example.
- (18w) • **`posexplode(arr)`**: also returns each element’s **position** (0-based) as a `pos` column; useful when order matters (line numbers).
- (7w) `flatten(array(array(1, 2), array(3)))` → `[1, 2, 3]`
- (10w) • `sort_array(arr)` (ascending; `asc=False` / `false` for descending) and `array_distinct(arr)`.
- (9w) `groupBy("order_id").agg(F.collect_list("sku"))` rebuilds the items array that `explode` took apart.

## pipelines-in-practice.ts

- (38w) Writing a pipeline in SQL and Python, applying change data with AUTO CDC as SCD type 1 or 2, triggered vs continuous runs, what replaced development mode, why a full refresh is dangerous, and reading the event log.
- (39w) That is how you rebuild after a logic change, but it carries a real risk: if the source no longer holds old data (a Kafka topic with 7-day retention, files already archived), that history is **lost** from the table.
- (19w) Python: `from pyspark import pipelines as dp`; `@dp.table` (streaming read) → ST, `@dp.materialized_view` → MV; `import dlt` is legacy.
- (19w) AUTO CDC (formerly APPLY CHANGES): KEYS, SEQUENCE BY, APPLY AS DELETE WHEN, SCD TYPE 1 (overwrite) or 2 (history).

## reading-files.ts

- (9w) In PySpark, reading files has one shape: **`spark.read.format(<format>).option(<key>, <value>).load(<path>)`**.
- (9w) Shortcuts exist for each format: `spark.read.csv(path, header=True)`, `spark.read.json(path)`, `spark.read.parquet(path)`.
- (27w) For CSV the two that matter most are `header` (default **false**: the first line is treated as data) and `inferSchema` (default **false**: every column is a STRING).
- (35w) **CTAS** (`CREATE TABLE … AS SELECT`) over `read_files` **copies** the rows into a **Delta** table, by default a Unity Catalog managed table, which gives ACID writes, `MERGE`, and time travel independent of the source files.

## reshaping-data.ts

- (29w) The everyday moves — select, add, rename, drop, split, filter — the date and string functions every job uses, explode() for arrays, and pivoting between long and wide shapes.
- (13w) • **Split**: `F.split("full_name", " ")` returns an **array**; take parts with `.getItem(0)` (0-based).
- (3w) `df.select("order_id", F.col("amount").alias("amount_eur"), F.year("order_ts").alias("yr"))`
- (7w) `df.filter((F.col("amount") > 100) & (F.col("country") == "NO"))`
- (9w) Null tests are `F.col("x").isNull()` / `.isNotNull()`, never `== None`.
- (10w) • **Parts**: `year(ts)`, `month(ts)`, `dayofmonth(ts)`, `dayofweek(ts)` (1 = Sunday), `hour(ts)`.
- (9w) • **Arithmetic**: `date_add(d, 7)`, `datediff(end, start)` (days), `current_date()`, `current_timestamp()`.
- (18w) • **`regexp_extract(col, pattern, idx)`** returns capture group `idx` of the first match: `regexp_extract(email, \'@(.*)$\', 1)` gives the domain.
- (5w) PySpark: `df.groupBy("product").pivot("month", ["Jan", "Feb", "Mar"]).agg(F.sum("sales"))`
- (18w) `SELECT * FROM (SELECT region, quarter, amount FROM sales) PIVOT (SUM(amount) FOR quarter IN (\'Q1\', \'Q2\', \'Q3\', \'Q4\'))`
- (18w) The non-pivoted column `region` becomes the grouping (5 rows); each listed quarter value becomes a column holding SUM(amount).

## spark-tuning-basics.ts

- (26w) shuffle.partitions, default.parallelism, executor/driver memory and the broadcast threshold; how Adaptive Query Execution adjusts them at runtime; where configs are set; and what serverless lets you change.
- (27w) It becomes the bottleneck only when data is pulled *to* the driver: `collect()`, a big `toPandas()`, or building a broadcast of a table that is too large.
- (41w) When the planner estimates that one side of a join is **smaller than this threshold** (default **10 MB**), it **broadcasts** that side: a full copy goes to every executor, so the large side is joined where it sits and never shuffles.
- (36w) **Adaptive Query Execution (AQE)** re-plans it *while* it runs: at every shuffle boundary, once the previous stage has finished, it looks at the **actual** sizes of the shuffle output and adjusts the rest of the plan.
- (33w) On Databricks, a join against a dimension table whose actual size at runtime is 20 MB can be executed as a broadcast join even though `spark.sql.autoBroadcastJoinThreshold` is left at its 10 MB default.
- (34w) **Adaptive Query Execution**, on by default, re-checks at runtime with actual sizes and switches a sort-merge join to a broadcast hash join when a side is under its own threshold, **30 MB** on Databricks.
- (38w) Compare the same things before and after: total runtime (the job’s run history), and the stage metrics that pointed at the knob (shuffle size, spill, task-time spread in the Spark UI, or operator times in the query profile).
- (34w) `sql.shuffle.partitions`: partitions after a DataFrame/SQL shuffle (200; `auto` on serverless) · `default.parallelism`: partitions for RDD operations (= cores) · `executor/driver.memory`: memory per process · `autoBroadcastJoinThreshold`: max size to auto-broadcast in a join (10 MB).

## spark-ui-bottlenecks.ts

- (42w) On Databricks classic compute you reach it three ways: the **Spark UI** tab on the compute’s page; the **Spark Jobs** link under a notebook cell that triggered work; and the **Spark UI** link on a job task run that used classic compute.
- (42w) A stage’s detail page summarizes all its tasks as **Min / 25th percentile / Median / 75th percentile / Max** for each metric: **duration**, **GC time**, **shuffle read** and **shuffle write** (size and records), **spill (memory)**, **spill (disk)** and **peak execution memory**.
- (27w) “Spill (memory) is 8 GB but Spill (disk) is only 1 GB, so most of the data was kept in RAM and the stage is mostly fine.”
- (47w) On **serverless compute** and **SQL warehouses** the diagnostic tool is the **query profile**: a graph of the query’s operators (scan, filter, join, aggregate, exchange) with each one’s **time spent, rows in and out, peak memory**, and for scans the **bytes read and the share of files pruned**.
- (18w) In stage metrics, what do (1) max ≫ median, (2) huge shuffle read/write, (3) spill bytes each indicate?
- (23w) (1) **Data skew** · (2) an expensive **shuffle**: too much data moving between stages · (3) **memory pressure**: partitions too big, or skewed.
- (19w) Which Spark UI tab shows (1) the config values in effect, (2) cached data, (3) per-stage spill and shuffle?
- (15w) (1) **Environment** · (2) **Storage** · (3) **Stages** (and the stage detail page’s Summary Metrics).

## sql-and-pyspark-together.ts

- (33w) Passing data between SQL and Python, the three scopes of a view, CTEs, session variables versus Spark settings, notebook parameters, and why a Python UDF is the slowest way to write a transformation.
- (27w) • **Temporary view** (`CREATE TEMP VIEW`, `createOrReplaceTempView`): visible only in the **current Spark session**, which in Databricks means this notebook (and notebooks it pulls in with `%run`).
- (29w) To share across notebooks on the same cluster, use a **global** temp view (`global_temp.name`); to share beyond that cluster, create a permanent view or a table in Unity Catalog.
- (10w) `CREATE FUNCTION main.util.mask_email(email STRING) RETURNS STRING RETURN concat(left(email, 2), \'***\');`
- (39w) The order of preference, from Databricks’ own guidance: **built-in functions** and **SQL UDFs** first; then **pandas UDFs** (vectorized with Apache Arrow, up to 100× faster than row-at-a-time Python UDFs); plain Python UDFs last, for logic nothing else can express.
- (12w) `spark.sql()` → DataFrame; `createOrReplaceTempView` → name for SQL; same engine either way.
- (17w) Temp view (session) · global temp view (`global_temp`, same cluster, not serverless) · permanent view (Unity Catalog).

## streaming-basics.ts

- (29w) **`trigger(availableNow=True)`** turns a streaming query into an **incremental batch**: it processes all data available at start (in as many micro-batches as needed), commits progress to the checkpoint, and stops.
- (10w) Output modes: append (default), complete (aggregations), update (not into Delta).

## triggers-scheduling.ts

- (26w) • **None (manual)**: runs start only from **Run now**, **Run now with different parameters**, the Jobs API (`run-now`), or a Run Job task in another job.
- (25w) The monitored path must be governed by **Unity Catalog**: a **volume** or an **external location** (or a subpath); an ungoverned cloud path cannot be used.
- (51w) Pick the trigger for each: (1) a report that must be on the CFO’s desk at 07:00 daily; (2) partner CSVs landing in a Unity Catalog volume at unpredictable times; (3) a gold table that must be rebuilt whenever its silver source table gets new data, which another team’s job writes.
- (38w) A job with a file arrival trigger on a Unity Catalog volume starts several runs whenever a partner uploads a batch of about 300 files over 10 minutes, and the first run processes only part of the batch.
- (34w) With **queueing** enabled (the default for jobs created in the UI since April 2024), the extra run waits in the **Queued** state, for up to 48 hours, and starts when a slot frees up.

## unity-catalog-objects.ts

- (25w) A **catalog** is the first level of the name and the usual unit of isolation: one per environment (`dev`, `prod`) or per business unit (`finance`).
- (26w) • **Shared** — created from a share someone sent you via **Delta Sharing**, Databricks’ open protocol for sharing live tables across organizations (renamed **OpenSharing** in 2026).
- (18w) • **Managed** (the default) — Unity Catalog chooses the storage location and manages the files; Delta or Iceberg.
- (27w) Like tables, volumes are **managed** (storage chosen by Unity Catalog; files deleted on drop) or **external** (registered on a path in your storage; files kept on drop).
- (20w) • **Functions** — user-defined functions created with `CREATE FUNCTION`, called by three-level name (`main.util.hash_email(email)`), and governed with the `EXECUTE` privilege.
- (15w) Tables: managed (UC owns files), external (you do), foreign (read-only); plus streaming tables and MVs.

## what-is-databricks.ts

- (26w) The product is the same on all three clouds; what differs is the storage and machines underneath (S3, ADLS or GCS; EC2, Azure or GCE VMs).
- (39w) It is the top-level container, managed in the **account console**: users, groups and service principals (non-human identities used by automation), single sign-on, billing, creating workspaces, and creating **Unity Catalog metastores** (the governance layer’s top container, taught two lessons on).
- (41w) • **Cluster** (the UI now says **compute**) — as expected, in two flavours: **all-purpose** (created by a person, shared for interactive work, runs until stopped) and **job** (created for one scheduled run, deleted at the end, billed at a cheaper rate).
- (16w) • **Jobs & Pipelines** — **Lakeflow Jobs** (orchestration) and **Lakeflow pipelines** (declarative transformation) in one list.
- (14w) Workspace = files; Catalog = data; Jobs & Pipelines = automation; Compute = machines.
- (27w) • The **usage dashboard** — an AI/BI dashboard (Databricks’ built-in BI dashboard tool) that Databricks sets up for you over billing data, by workspace, product and tag.
- (34w) • **Budgets** (account console → Usage → Budgets) — a monthly USD threshold, scoped to all or some workspaces and optionally to custom **tags**, that **emails** a list of recipients when spend crosses it.
- (38w) It makes a claim: that data engineering, analytics and AI should live on **one** platform over **one** copy of the data, with AI features (code generation, natural-language queries) built on top of the platform’s knowledge of your data.
- (27w) The alternative to one platform — a warehouse for analysts, a lake for data scientists, pipelines copying between them — is what the lakehouse lesson is about.

## workspace-notebooks.ts

- (21w) `dbutils.notebook.run()` executes the target as a **separate ephemeral run** with its own state; only the string passed to `dbutils.notebook.exit()` comes back.
- (12w) • `dbutils.widgets` — notebook parameters: `text(...)` creates an input, `get("name")` reads it.
- (22w) • `dbutils.secrets` — `get(scope, key)` fetches a password or token from a **secret scope**; the value is shown as `[REDACTED]` if printed.
- (7w) • `dbutils.notebook` — `run(...)` and `exit(...)`, above.
- (9w) Workspace files (`/Workspace/...`) hold code; volumes (`/Volumes/...`) hold data.
