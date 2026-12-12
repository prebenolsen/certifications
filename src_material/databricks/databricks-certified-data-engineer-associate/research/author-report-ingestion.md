# Author report — Module 2 `ingestion` (v2 rebuild)

Done 2026-12-12. `npm run typecheck` and `npm run validate` are clean, and eslint is clean on all 7 files. I did not touch `index.ts`, `glossary.ts`, or any docs. I did not run `npm run glossary`, because it writes `docs/GLOSSARY.md`; the lead should run it.

## 1. Per lesson

| Lesson | Cards | Status |
|---|---|---|
| `ingestion-patterns` | 18 (was 10) | revised; all ids kept |
| `reading-files` | 18 | new |
| `copy-into` | 17 (was 8) | revised; all ids kept |
| `streaming-basics` | 18 | new |
| `auto-loader` | 20 (was 11) | revised; all ids kept |
| `lakeflow-connect` | 22 (was 10) | revised; all ids kept |
| `jdbc-rest-ingestion` | 20 | new |

**No card ids were removed.** Every lesson has at least 2 MCQs and a truefalse, so the module quiz pool is 21 checks.

### `ingestion-patterns` (revised)
- New cards:
  - `concept-state`: incremental loading needs memory (file tracking, checkpoint, high-watermark), which makes it idempotent.
  - `concept-standard-managed` and `diagram-standard-managed`: the exam's standard-vs-managed framing, mapped to the docs' current "customizable SQL and Spark APIs" wording.
  - `concept-landing`: volumes vs external locations; DBFS root and mounts are legacy.
  - `mistake-credential` and `tf-credential`: a storage credential alone grants nothing; external locations cannot overlap; no access-key mounts.
  - `concept-local-files`: file upload UI creates a managed table (formats, 10 files, < 2 GB, SQL warehouse + CREATE TABLE), or upload to a volume (5 GB per file).
  - `mcq-local-upload`.
- `mcq-auditlogs` (sample Q3) is kept. Its question and options are now the verbatim sample wording, and its explanation was rewritten to stand alone.
- `concept-menu` now lists Structured Streaming. The `diagram-patterns` caption now covers bronze: replayable, with ingest metadata, and usually loaded by Auto Loader.

### `reading-files` (new)
- `spark.read` shape and CSV defaults: no header, all STRING; `inferSchema` costs an extra pass; explicit schema.
- File vs directory reads, and globs.
- Format prefixes with backticked paths, including `text` and `binaryFile` (unstructured data). The prefix syntax takes no options, so a CSV comes back as `_c0` columns.
- `read_files`: named options, typed inference by default, `_rescued_data`.
- The `_metadata` column.
- CTAS from `read_files` vs `CREATE TABLE … USING CSV … LOCATION`: the latter is a non-Delta external table, needs REFRESH TABLE, and the path must sit under an external location. Covered as a compare diagram.
- Parquet vs CSV compare diagram.
- JSON Lines vs `multiLine`.
- 2 MCQs: a code-reading CSV header question, and a Delta-guarantees question.

### `copy-into` (revised)
- Added:
  - `FORMAT_OPTIONS` vs `COPY_OPTIONS`.
  - `FILES` (up to 1000) vs `PATTERN`, which cannot be combined.
  - `force`, `VALIDATE`.
  - Schemaless placeholder table + `mergeSchema`.
  - `SELECT` transform with `_metadata`.
  - Source access (READ VOLUME / READ FILES) and target access (MODIFY); tracking is per target table.
  - `tf-force` and `mcq-mergeschema`.
- `concept-when` was rewritten. The docs no longer give "thousands vs millions of files". They now recommend Auto Loader for very large file counts and streaming tables for SQL users. The card still mentions the old exam framing as directionally right.

### `streaming-basics` (new)
- The unbounded-table model and micro-batches, with an analogy (an accountant's bookmark).
- `readStream` / `writeStream` / `toTable`.
- Checkpoint = progress + state, giving exactly-once with a Delta sink.
- Triggers:
  - default and `processingTime`
  - `availableNow` (incremental batch)
  - serverless supports only `availableNow`
  - `once` is deprecated
  - the continuous trigger is unsupported; real-time mode replaces it
- Output modes: Delta sinks support append and complete but not update; use `foreachBatch` + MERGE instead.
- Watermark and window example.
- Triggered vs continuous pipelines (compare diagram).
- 2 MCQs (output mode, trigger choice), a truefalse, and a flashcard.

### `auto-loader` (revised)
- Added:
  - RocksDB state in the checkpoint.
  - Classic notifications vs **file events** (`cloudFiles.useManagedFileEvents`, recommended) as `concept-file-events`, plus a compare diagram.
  - Inference sampling (50 GB / 1000 files). JSON, CSV, and XML infer as all-STRING unless `cloudFiles.inferColumnTypes`.
  - `cloudFiles.schemaHints`.
  - `_rescued_data`: what it catches.
  - All 5 `schemaEvolutionMode`s.
  - Permissions.
  - `STREAM read_files` inside pipelines.
  - `tf-strings` and `mcq-detection`.
- **Fixed `mcq-schema`:** the old correct answer said the stream "updates the schema and continues". Per the docs, `addNewColumns` stops the stream with `UnknownFieldException`, and the stream resumes on restart. The question now includes a job with retries, and the options were rewritten.
- `mistake-vs-copyinto` was rewritten without the file-count rule of thumb.

### `lakeflow-connect` (revised)
- `concept-lakeflow-connect` was rewritten. The old text described standard connectors as "files and message buses where you configure a bit more"; they are now defined accurately as Auto Loader plus streaming sources, the customizable layer.
- Added:
  - `concept-managed-how`: serverless Lakeflow pipeline, writes streaming tables, snapshot then incremental, credentials in a UC connection.
  - `concept-categories`: databases, SaaS, SharePoint/Google Drive, message buses.
  - `concept-db-architecture` and `diagram-db-connector`: gateway, staging volume, pipeline.
  - `concept-scd` and `mcq-scd`: SCD1 is the default, SCD2 is opt-in.
  - `concept-configure`.
  - `concept-federation`, `diagram-federation-connect` and `mcq-federation`: Lakehouse Federation vs Lakeflow Connect.
  - `concept-partners`: partner tools and Partner Connect.
  - `flash-connect`.
- `concept-jdbc-rest` is kept as a short pointer to the new lesson.

### `jdbc-rest-ingestion` (new)
- JDBC source basics; ODBC in one line.
- Secrets: `dbutils.secrets.get`, SQL `secret()`, `[REDACTED]`.
- `dbtable` (table or subquery with alias) vs `query`; `query` cannot be combined with `partitionColumn`.
- Parallel reads use all 4 options together; the default is single-threaded; be cautious above ~50 partitions.
- Mistake card: the bounds do not filter rows.
- `fetchsize` (Oracle defaults to 10), with `batchsize` mentioned for writes.
- `USING JDBC` is a live pointer: CTAS from it to land a copy, or prefer Federation.
- REST:
  - `requests` on the driver, pagination, back-off.
  - Land raw JSON Lines in a volume, or write to Delta.
  - High-watermark + MERGE.
  - Example code.
- Orchestration with Lakeflow Jobs (service principal, retries, parameters).
- Preference order: managed connector, then Federation, then partner tool, then custom code.
- 2 MCQs (the bounds, `fetchsize`), a truefalse, and a flashcard.

## 2. Glossary candidates

Only vendor or platform terms. Set `introducedIn` honestly.

| Term | Aliases | Definition | introducedIn | Source |
|---|---|---|---|---|
| Structured Streaming | Spark Structured Streaming | Spark's streaming engine. It treats a stream as an ever-growing (unbounded) table and runs ordinary DataFrame/SQL queries on it incrementally, in micro-batches. | `streaming-basics` | https://docs.databricks.com/aws/en/structured-streaming/triggers |
| checkpoint location | checkpoint, checkpointLocation | Directory where a streaming query (including Auto Loader) records its progress and state after each micro-batch. Restarting resumes from it, and deleting it makes the query start over. | `streaming-basics` (also `auto-loader`) | — |
| watermark | withWatermark | In Structured Streaming, a limit on how late an event (by event time) may arrive and still be counted. Later events are dropped and old state is discarded. | `streaming-basics` | — |
| `availableNow` trigger | Trigger.AvailableNow, availableNow=True | Streaming trigger that processes all data available at start, then stops. It replaces the deprecated `Trigger.Once`. | `streaming-basics` | https://docs.databricks.com/aws/en/structured-streaming/triggers |
| read_files | read_files() | Databricks SQL table-valued function that reads files under a path into a table, with format options as named arguments and typed schema inference. `STREAM read_files` runs Auto Loader. | `reading-files` | https://docs.databricks.com/aws/en/sql/language-manual/functions/read_files |
| COPY INTO | — | Idempotent SQL command that loads files from cloud storage or a volume into a Delta table, skipping files already loaded into that table. | `copy-into` | https://docs.databricks.com/aws/en/sql/language-manual/delta-copy-into |
| rescued data column | `_rescued_data` | Column added by Auto Loader and `read_files` that keeps values that didn't fit the schema (type or case mismatches, unknown fields) as JSON, with the source file path. | `auto-loader` (first met in `reading-files`) | https://docs.databricks.com/aws/en/ingestion/cloud-object-storage/auto-loader/schema |
| file events | managed file events, `cloudFiles.useManagedFileEvents` | File notification set up once on a Unity Catalog external location, so Auto Loader streams find new files from storage events instead of listing directories. Recommended for most workloads. | `auto-loader` | https://docs.databricks.com/aws/en/ingestion/cloud-object-storage/auto-loader/file-notification-mode |
| managed connector | managed connectors, fully-managed connectors | A Lakeflow Connect connector that Databricks hosts. It runs a serverless Lakeflow pipeline that ingests a database or SaaS app (snapshot, then incremental changes) into streaming tables. | `lakeflow-connect` (also `ingestion-patterns`) | https://docs.databricks.com/aws/en/ingestion/lakeflow-connect/ |
| standard connector | standard connectors | Exam and older-docs name for the customizable Lakeflow Connect layer: Auto Loader for cloud storage, plus Structured Streaming sources such as Kafka and Kinesis, where you write the code. | `ingestion-patterns` (also `lakeflow-connect`) | https://docs.databricks.com/en/ingestion/index.html |
| ingestion gateway | — | The always-on component of a Lakeflow Connect database connector. It extracts snapshots and CDC changes to a staging volume for the ingestion pipeline to apply. | `lakeflow-connect` | https://docs.databricks.com/aws/en/ingestion/lakeflow-connect/sql-server-overview |
| Partner Connect | — | Workspace feature that creates a trial account with a Databricks technology partner (for example Fivetran) and connects it to the workspace. | `lakeflow-connect` | https://docs.databricks.com/aws/en/partner-connect/ |
| secret scope | `dbutils.secrets` | Named, access-controlled store of secrets in a workspace. It is read with `dbutils.secrets.get(scope, key)` or SQL `secret()`, and values are redacted in output. | Module 1 `workspace-notebooks` should own it; `jdbc-rest-ingestion` uses it | https://docs.databricks.com/aws/en/sql/language-manual/functions/secret |

Existing entries to update:
- `Lakehouse Federation`: add `lakeflow-connect` to `introducedIn`. Its `concept-federation` card properly teaches it; the DE cert currently has no introducing lesson.
- `Auto Loader`: add `auto-loader` if it is missing.

Also used here, but Module 1 owns them: volume, external location, storage credential (each re-glossed in one line in `ingestion-patterns` `concept-landing`).

## 3. Transcript items deliberately left out or changed
- **"Thousands of files → COPY INTO, millions → Auto Loader"** (part 4 suspect note): no longer in the docs. I teach the current recommendation and mention the old framing once as directionally right.
- **DBFS as an Auto Loader source** (part 5): DBFS root and mounts are legacy, so I teach volumes and external locations instead.
- **AWS IAM / CloudFormation lab steps** (parts 5 and 6): cloud-console mechanics, not exam material. I kept only the exam-relevant lessons: a credential alone is not enough, external locations cannot overlap, use volumes, no access-key mounts. The detailed object model belongs to Module 1 `unity-catalog-objects`.
- **`LOAD DATA` / Hive SerDe, `INSERT OVERWRITE DIRECTORY`**: legacy, or Module 3 (`delta-writes-merge`).
- **Structured Streaming "continuous processing" in the triggered vs continuous table** (part 5): I separated it. The continuous *trigger* is unsupported on Databricks (real-time mode replaces it), while *continuous pipelines* are a Lakeflow pipeline mode.
- **Auto Loader "integrates with DLT"**: taught with current names, as `STREAM read_files` in streaming tables in Lakeflow pipelines.
- **`trigger(once=True)`**: shown only as deprecated.

## 4. Facts verified, and how unverifiable ones were handled
Verified during authoring and appended to `verify-ingestion-delta-pipelines.md` under "Added by ingestion author":
- the "standard connectors" naming
- JDBC page specifics
- the SQL `secret()` function
- the `_metadata` fields, and their use with COPY INTO and `read_files`
- Auto Loader sampling (50 GB / 1000 files)

Not separately verified; stated from long-standing Spark/Databricks behaviour:
- **Prefix syntax and CSV:** the prefix syntax takes no options, so a CSV gets `_c0` columns. Standard Spark behaviour.
- **`USING CSV` tables and REFRESH TABLE:** may need REFRESH TABLE for new files (cached listing). Hedged with "may".
- **`batchsize` for JDBC writes:** a Spark option.
- **Serverless streaming triggers:** serverless supports only `availableNow`, per `verify-platform-governance.md` §2.
- **Lakeflow Connect credentials:** stored in a UC connection, with `CREATE CONNECTION` / `USE CONNECTION`. Consistent with the privileges list in `verify-platform-governance.md`, but the connector-specific setup pages were not re-fetched.
- **Partner Connect:** the wiring detail was softened to "connects it to your workspace's compute and credentials".
- **`CREATE TEMPORARY VIEW … USING JDBC` with `secret()`:** removed from the SQL example. The JDBC doc says SQL secret references there need a Spark config, so the example uses placeholders and recommends the Python form or Federation.

**examObjective strings:** the exam guide's PDF text has "Unity‑Catalog–governed" (U+2011) and "UnityCatalog–governed" (missing space). I used "Unity Catalog–governed", matching the existing lessons. Normalize course-wide if strict byte-matching is wanted.
