# Transcript notes — part 4 (lines 322–428)

## Topics covered (in order)
- Lab (cont.): inspecting schemas/tables with DESCRIBE / SHOW in the Databricks SQL editor (lines 322–326)
- Lab: attempting multi-statement transactions; adding PRIMARY KEY / FOREIGN KEY / NOT NULL constraints; column defaults; Databricks Assistant ("diagnose error") (326–357)
- Lecture: Delta Lake time travel — DESCRIBE HISTORY, VERSION AS OF / TIMESTAMP AS OF, RESTORE, retention (357–360)
- Lab: time travel on the to-dos tables; SQL session variables (DECLARE VARIABLE / SET VARIABLE) (360–385)
- Lecture: OPTIMIZE and ZORDER BY (385–387)
- Lecture: VACUUM (387–388)
- Lecture: write and load commands — CREATE OR REPLACE TABLE, INSERT OVERWRITE, MERGE INTO, COPY INTO (388–390)
- Lab: write and load commands — CREATE OR REPLACE, INSERT OVERWRITE (directory vs table), MERGE INTO with a temp view, COPY INTO (abandoned) (390–424)
- Lecture: Delta Lake statements reference — CACHE SELECT, CONVERT TO DELTA, DESCRIBE HISTORY, FSCK REPAIR TABLE, GENERATE, OPTIMIZE, REORG TABLE, RESTORE, VACUUM (424–428)
- Start of next lecture: "What is Apache Spark?" (428, only the opening sentences)

## Knowledge inventory

### Inspecting schemas and tables (DESCRIBE / SHOW)
- `DESCRIBE SCHEMA <schema>` describes the schema itself; it does **not** list the tables in it.
- `DESCRIBE TABLE <table>` shows columns/types; `DESCRIBE TABLE EXTENDED <table>` shows additional detailed table information (location, provider, properties, etc.).
- The Databricks SQL language reference has a large "DESCRIBE" section: `DESCRIBE CATALOG`, `DESCRIBE FUNCTION`, `DESCRIBE PROCEDURE`, `DESCRIBE SCHEMA`, `DESCRIBE TABLE` — plus a "SHOW statements" section.
- To list tables use `SHOW TABLES` (optionally `IN <schema>`).
- `SHOW TABLE EXTENDED LIKE 'employee*'` — shows information for all tables matching a pattern (regular-expression-like pattern).
```sql
DESCRIBE SCHEMA simple_todos;
SHOW TABLES IN simple_todos;
DESCRIBE TABLE simple_todos.completions;
DESCRIBE TABLE EXTENDED simple_todos.completions;
SHOW TABLE EXTENDED IN simple_todos LIKE 'comp*';
```
- SQL editor queries tabs: once you name a query tab it is saved (e.g., "transaction example").

### Transactions (attempted)
- Intended shape: `BEGIN TRANSACTION; ...statements...; COMMIT;` — if a statement fails (e.g., validation/constraint failure) the whole transaction rolls back.
- Result in this workspace: error **"Multi-statement transactions are not enabled for this workspace."** The Assistant said they are not supported by default and you would contact Databricks to enable them; execute statements individually instead. The instructor could not demo it.

### Constraints: PRIMARY KEY, FOREIGN KEY, NOT NULL, CHECK
- A table column defined as an identity column (`BIGINT GENERATED ALWAYS AS IDENTITY`) is **not** automatically a primary key; to make it one you must explicitly declare `PRIMARY KEY`.
- Adding a FOREIGN KEY failed until the referenced (parent) column had a PRIMARY KEY constraint: error "the referenced table does not have a primary key constraint on <column>".
- Adding a PRIMARY KEY to an existing column failed because the column was nullable: "cannot create because child column is nullable" — the PK column must be `NOT NULL` first. `ALTER TABLE ... ALTER COLUMN ... SET NOT NULL` must be a separate statement (could not combine into one command).
- `ALTER COLUMN` is not supported for identity columns ("ALTER COLUMN is not supported for identity columns") — so he dropped and recreated tables with constraints defined inline.
- Constraints (PRIMARY KEY, FOREIGN KEY ... REFERENCES, NOT NULL) can be declared directly in `CREATE TABLE`, not only added afterwards.
- **Key fact (lab):** After defining FOREIGN KEY references, inserting a `completions` row with non-existent `task_id`/`project_id` **succeeded**. Primary key and foreign key constraints in Databricks are **informational only — not enforced**. Enforced constraints are `NOT NULL` and `CHECK`. To enforce referential integrity you need additional logic (in the application/pipeline).
- `CHECK` constraints are added via `ALTER TABLE <t> ADD CONSTRAINT <name> CHECK (<condition>)` (found under ALTER TABLE in the docs).
- Naming convention used (Rails-style): each table's PK is `id`; FKs are `<singular>_id` (e.g., `task_id`, `project_id`).
```sql
CREATE TABLE simple_todos.projects (
  id BIGINT GENERATED ALWAYS AS IDENTITY NOT NULL,
  name STRING,
  CONSTRAINT projects_pk PRIMARY KEY (id)
);
CREATE TABLE simple_todos.tasks (
  id BIGINT GENERATED ALWAYS AS IDENTITY NOT NULL,
  project_id BIGINT,
  name STRING,
  CONSTRAINT tasks_pk PRIMARY KEY (id),
  CONSTRAINT tasks_project_fk FOREIGN KEY (project_id) REFERENCES simple_todos.projects (id)
);
CREATE TABLE simple_todos.completions (
  id BIGINT GENERATED ALWAYS AS IDENTITY NOT NULL,
  task_id BIGINT,
  project_id BIGINT,
  CONSTRAINT completions_pk PRIMARY KEY (id),
  CONSTRAINT completions_task_fk FOREIGN KEY (task_id) REFERENCES simple_todos.tasks (id),
  CONSTRAINT completions_project_fk FOREIGN KEY (project_id) REFERENCES simple_todos.projects (id)
);
ALTER TABLE simple_todos.completions ADD CONSTRAINT valid_ids CHECK (task_id > 0);
```

### Column defaults (Delta table feature)
- Assigning a column `DEFAULT` failed with: column default assigned "but the corresponding table feature is not enabled" — you must enable the Delta table feature first:
```sql
ALTER TABLE simple_todos.completions
  SET TBLPROPERTIES ('delta.feature.allowColumnDefaults' = 'supported');
```
- Default values are **not supported when adding a new column** to an existing Delta table: "add the column without a default value first, then ALTER TABLE ... ALTER COLUMN ... SET DEFAULT".
- Adding a `NOT NULL` column via `ALTER TABLE ... ADD COLUMNS` is not supported on Delta tables (error he hit).
- Working sequence:
```sql
ALTER TABLE simple_todos.completions ADD COLUMN created_at TIMESTAMP;
ALTER TABLE simple_todos.completions ALTER COLUMN created_at SET DEFAULT current_timestamp();
```
- DESCRIBE HISTORY on completions later showed the matching operations: CREATE TABLE, SET TBLPROPERTIES, CHANGE COLUMN, WRITE.

### DROP / CREATE idempotency
- `DROP TABLE IF EXISTS <t>` — no error if absent.
- `CREATE TABLE IF NOT EXISTS <t>` — no error if present (does nothing).
- `CREATE OR REPLACE TABLE <t> ...` — forces recreation, replacing the table and its data (see write/load commands).
- Statements that reference a table (e.g., ALTER on it) fail if run before the table exists — order matters in a script.

### Databricks Assistant (exam-relevant)
- **Exam tip:** "One thing that is on the exam is they want you to know that you can use this debug assistant." The Databricks Assistant in the SQL editor/notebook can generate SQL (e.g., ALTER statements), edit selected code, and **"Diagnose error"** to explain/fix a failing query. Results show as a diff you Accept/Reject; "Accept and run" also exists.
- Instructor caveat: the Assistant gave wrong/conflicting answers several times (claimed REFERENCES would enforce; claimed DECLARE VARIABLE unsupported) — verify against docs.

### Default catalog / Hive metastore error
- Error: "The operation attempted to use Hive metastore which is disabled due to legacy access being turned off in your account or workspace. Please double check the default catalog in the current session." Cause: the editor's current catalog/schema was not set; fix by selecting the catalog/schema in the editor dropdown (or `USE CATALOG ...; USE SCHEMA ...;`) or using fully qualified three-level names.

### INSERT syntax
```sql
INSERT INTO students VALUES (...);                 -- positional, must know column order
INSERT INTO simple_todos.completions (task_id, project_id) VALUES (1, 2);  -- explicit column list (preferred)
```
- Inserting a value for an identity (`GENERATED ALWAYS AS IDENTITY`) column fails: "providing values for GENERATED ALWAYS AS IDENTITY column ... not supported" — omit the id column and let it autogenerate.
- Column-count mismatch error: "not enough data columns: target has 3 columns but inserted data has 2".
- Each separate INSERT statement creates a separate table version (he split one multi-row insert into 10 statements specifically to get many versions).

### SQL session variables (DECLARE / SET VARIABLE)
- **Exam tip:** "On the exam you will see code examples where they'll have SET project_id and things like that."
- Plain `SET project_id = ...` fails with "Configuration project_id is not available" — bare `SET` sets Spark configuration properties, not variables.
- Working syntax: declare, then `SET VARIABLE` (or `SET VAR`), then reference by name:
```sql
DECLARE VARIABLE var_project_id BIGINT;
SET VARIABLE var_project_id = (SELECT id FROM simple_todos.projects LIMIT 1);
INSERT INTO simple_todos.tasks (project_id, name) VALUES (var_project_id, 'Design schema');
```
- Variables can be set from a scalar subquery. Instructor prefixed with `var_` to avoid name clashes with columns. Worked in both notebook SQL cells and the SQL editor once `SET VARIABLE` was used.
- An alternative the Assistant suggested: subquery / `WITH` (CTE) instead of a variable.

### Delta Lake time travel (lecture)
- Lets you query previous table versions — useful for auditing, debugging, reverting changes.
- Uses: review history (past operations/versions); roll back by restoring a previous version; query old states for compliance or analysis.
- `DESCRIBE HISTORY <table>` → columns include version, timestamp, user, operation, operation parameters, notebook/cluster info, readVersion, operationMetrics.
- Query an old version — two forms (**exam: "definitely going to be on your exam"; know these are the only two options**):
```sql
SELECT * FROM my_table VERSION AS OF 3;
SELECT * FROM my_table TIMESTAMP AS OF '2025-01-01T00:00:00';
```
- Restore — same two forms (**exam: "100% a question… which of these are valid"**):
```sql
RESTORE TABLE my_table TO VERSION AS OF 3;
RESTORE TABLE my_table TO TIMESTAMP AS OF '2025-01-01T00:00:00';
RESTORE TABLE employee TO TIMESTAMP AS OF current_timestamp() - INTERVAL '1' HOUR;  -- state an hour ago
```
- Time travel relies on the Delta transaction log history. Stated default retention: **30 days** (history). Great for accidental deletes, updates, overwrites.
- Exam won't test exact timestamp formatting; know `VERSION AS OF` and `TIMESTAMP AS OF`.

### OPTIMIZE and ZORDER BY (lecture)
- `OPTIMIZE` compacts small files into larger files (~1 GB target).
- `ZORDER BY (cols)` physically co-locates data by selected columns to improve data skipping/query performance; used together with OPTIMIZE.
```sql
OPTIMIZE my_table ZORDER BY (customer_id);
```
- Guidance: use high-cardinality columns (e.g., customer_id) for Z-ordering; low-cardinality columns (instructor's example: a date) suit partition columns.
- Limit ZORDER BY to 4 columns or fewer.
- Run OPTIMIZE on a separate job/cluster; use compute-optimized instance types; schedule regularly (daily/weekly).

### VACUUM (lecture)
- Permanently deletes old, unreferenced data files and reclaims storage (Postgres has a similarly named command).
- Default retention threshold: **7 days** (protects against accidental data loss / concurrent readers).
```sql
VACUUM my_table RETAIN 168 HOURS;
```
- Avoid retention under 7 days unless time travel isn't needed (vacuumed versions can no longer be time-traveled to).
- Use after heavy DELETE/UPDATE/MERGE; run regularly to control storage cost and maintain performance.

### Write and load commands (lecture) — exam-relevant use cases
- `CREATE OR REPLACE TABLE` — replaces the table (definition) and all its data.
- `INSERT OVERWRITE` — replaces the data but keeps the table and its schema.
- `MERGE INTO` — upsert or deduplicate using a matching key (conditional insert/update/delete).
- `COPY INTO` — efficient incremental file ingestion; idempotent — won't re-load files already loaded; loading from external sources without overwriting.
- "When to use what": MERGE for upserting/deduping; COPY INTO for loading from external sources without overwriting.

### Write and load commands (lab details)
- `CREATE OR REPLACE TABLE` syntax is literally `CREATE OR REPLACE TABLE name (...)` (he errored by writing `CREATE TABLE ... OR REPLACE`). It replaces the need for a separate `DROP TABLE IF EXISTS`.
- CREATE TABLE doc examples noted: `USING ICEBERG` to create a managed Iceberg table; CTAS from another table; table from a CSV location; partitioned table; generated columns; `CREATE TABLE LIKE`; `CREATE TABLE CLONE`; `CREATE TABLE USING` (data source / external location).
- `INSERT OVERWRITE DIRECTORY '<path>' USING JSON|PARQUET|CSV|TEXT SELECT ...` writes query results **out to files in a directory**, not into a table (instructor initially misread it as loading).
- `INSERT OVERWRITE <table> VALUES ... / SELECT ...` **truncates the table (or partitions) and replaces all rows** — verified: table had 20 rows, overwrite with 9 rows → 9 rows remained (not 29).
- MERGE syntax:
```sql
MERGE INTO simple_todos.tasks AS target
USING temp_tasks AS source
ON target.name = source.name AND target.project_id = source.project_id
WHEN MATCHED THEN UPDATE SET target.project_id = source.project_id
WHEN NOT MATCHED THEN INSERT (project_id, name) VALUES (source.project_id, source.name);
-- also: WHEN NOT MATCHED BY SOURCE THEN ...
```
- MERGE conditions are conditional clauses: WHEN MATCHED, WHEN NOT MATCHED, WHEN NOT MATCHED BY SOURCE.
- Lab error with an inline `VALUES` source with aliases; resolved by creating a **temporary view** as the source — MERGE works with views as the source.
```sql
CREATE OR REPLACE TEMP VIEW temp_tasks AS
SELECT * FROM VALUES (1, 'Task A'), (1, 'Task B') AS t(project_id, name);
```
- Temp view = temporary, session-scoped "table" that disappears later.
- COPY INTO syntax shape: `COPY INTO target_table FROM source FILEFORMAT = JSON [VALIDATE ...] [FORMAT_OPTIONS(...)] [COPY_OPTIONS(...)]`. Typical source is cloud object storage (e.g., S3). Demo abandoned (no external storage configured; workspace file paths under `/Workspace/Users/...` not a clean source). Docs note: for large directories / many producers, Auto Loader is the easier way.
```sql
COPY INTO simple_todos.tasks
FROM 's3://bucket/path/tasks/'
FILEFORMAT = JSON;
```
- JSON Lines (one JSON object per line) noted as an efficient common format for warehouse ingestion.

### Delta Lake statements (lecture) — **exam: GENERATE, OPTIMIZE, RESTORE, VACUUM "absolutely will show up"**
- `CACHE SELECT` — caches the data from a select (a range/subset) on local disk (disk cache).
- `CONVERT TO DELTA` — converts an existing Apache Parquet table to a Delta table **in place**.
```sql
CONVERT TO DELTA parquet.`/path/to/table`;
```
- `DESCRIBE HISTORY` — returns provenance information (operation, user, etc.) for each write; table history retained **30 days**.
- `FSCK REPAIR TABLE` — removes file entries from the Delta transaction log that can no longer be found in the underlying file system (cleanup after files deleted manually).
- `GENERATE` — generates a given mode; e.g., generate a manifest file for a Delta table:
```sql
GENERATE symlink_format_manifest FOR TABLE my_table;
```
- `OPTIMIZE` — optimizes layout of a Delta table; optionally a subset of data (`WHERE`) or colocate by column (ZORDER). With liquid clustering, OPTIMIZE performs clustering ("bin-packing" without colocation).
- `REORG TABLE` — rewrites files to purge soft-deleted data, e.g., column data dropped by `ALTER TABLE DROP COLUMN`.
```sql
REORG TABLE my_table APPLY (PURGE);
```
- `RESTORE` — restores to an earlier version; remember `TIMESTAMP AS OF` and `VERSION AS OF` (see time travel). Examples: restore employee to a timestamp; `VERSION AS OF 1`; an hour ago via `current_timestamp() - INTERVAL '1' HOUR`.
- `VACUUM` — removes unused files from a table directory.

### Apache Spark (opening only)
- Apache Spark: open-source unified analytics engine for big data and machine learning; marketing claim "100x faster than Hadoop in memory, 10x faster on disk"; "lightning fast" because of a collection of libraries forming an ecosystem, starting with Spark Core (continues in part 5).

## Lab-derived facts
- Multi-statement transactions were not enabled in the workspace ("Multi-statement transactions are not enabled for this workspace").
- PK/FK constraints did not stop an insert of orphan foreign keys → informational, not enforced. Only NOT NULL and CHECK are enforced.
- A PK requires the column to be NOT NULL; FK requires the referenced column to be a declared PK.
- Identity columns: cannot ALTER COLUMN them; cannot insert explicit values into `GENERATED ALWAYS AS IDENTITY`.
- Column defaults need `delta.feature.allowColumnDefaults = 'supported'`; defaults can't be set in the same ADD COLUMN on an existing table — add column, then `ALTER COLUMN ... SET DEFAULT`.
- Hive metastore disabled error appears when no Unity Catalog catalog is selected in the session; set catalog/schema or use three-level names.
- `SET x = ...` without `VARIABLE` treats x as a Spark conf → "Configuration x is not available".
- Each INSERT statement = new Delta version; DESCRIBE HISTORY showed CREATE TABLE, SET TBLPROPERTIES, CHANGE COLUMN, WRITE operations; `SELECT ... VERSION AS OF n` returned fewer rows for earlier versions.
- INSERT OVERWRITE on a table truncates first (20 → 9 rows).
- INSERT OVERWRITE DIRECTORY writes files out, it does not load into tables.
- MERGE INTO worked using a temp view as the source.
- Workspace files have a copyable full path (`/Workspace/Users/<user>/...`) via "Copy URL/path".
- Databricks Assistant: generate, edit selection, Diagnose error, Accept/Reject diff; frequently wrong — verify.

## Suspect or possibly outdated claims
- **Multi-statement transactions "need to contact Databricks":** As of 2025–2026 Databricks has introduced multi-statement/multi-table transactions (`BEGIN TRANSACTION ... COMMIT`) for Unity Catalog managed tables (Preview, rolling out). Status in the workspace was "not enabled"; verify current GA/Preview status before teaching. Historically Delta guaranteed ACID only per single-table statement — that's the safer exam framing.
- **"Default retention is 30 days" for time travel:** 30 days is the default `delta.logRetentionDuration` (transaction-log history). But time travel to a version also needs the data files, which VACUUM removes after 7 days by default (`delta.deletedFileRetentionDuration`). So practical time travel after VACUUM is ~7 days by default. The lecture conflates these.
- **OPTIMIZE ~1 GB file target:** historically 1 GB default for bin-packing; newer runtimes auto-tune file size by table size. Fine as an exam approximation.
- **Cardinality explanation is garbled:** he says high cardinality is "good because you'll see it repeated again and again" and calls dates low cardinality — wrong/confused. Correct: high cardinality = many distinct values (customer_id) → good for Z-order; low cardinality (e.g., country, date at coarse grain) → suitable for partitioning. Also Databricks now recommends **liquid clustering** over partitioning + Z-ordering for new tables; Z-order is legacy-ish.
- **ZORDER max 4 columns:** a guidance, not a hard limit (effectiveness drops with more columns).
- **VACUUM is not unique to Delta (Postgres)** — irrelevant trivia; the Delta VACUUM semantics differ (file removal).
- **"With liquid clustering, pin backing…"** = transcription of "bin-packing"; the doc text says when liquid clustering is enabled, OPTIMIZE does clustering; ZORDER is not compatible with liquid clustering.
- **CACHE SELECT** refers to the Databricks disk cache; it's rarely emphasized for the current exam. **GENERATE symlink manifest** is a legacy interop feature (Presto/Athena); low priority.
- **"Spark SQL vs Databricks SQL" confusion** and the Assistant's claims that DECLARE VARIABLE is unsupported were wrong — session variables (DECLARE VARIABLE / SET VARIABLE) are supported in Databricks SQL and DBR 14.1+.
- **COPY INTO from S3 vs Auto Loader:** fine; current guidance: COPY INTO for thousands of files/simple idempotent loads, Auto Loader for millions of files/streaming; Unity Catalog volumes (`/Volumes/...`) are now the normal non-cloud-bucket source for file ingestion, which he didn't use.
- **Hive metastore:** legacy; the error message confirms UC-first workspaces with legacy access disabled.
- **"Spark 100x faster than Hadoop"** — old marketing claim; not exam-relevant.
