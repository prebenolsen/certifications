# Verification: Delta Lake, ingestion, Lakeflow pipelines

Checked against live docs.databricks.com (AWS) on 2026-12-12 for the May 2026 exam version.
Flags: ✅ confirmed · ⚠️ changed vs common (2024-era) belief · ❓ could not verify.
Doc paths moved: many `/delta/...` pages now live under `/tables/...`. Old `/aws/en/delta/...` URLs mostly still resolve.

---

## Delta Lake

### 1. Transaction log, ACID, concurrency
- ✅ Delta = Parquet data files + file-based transaction log. "Delta Lake is the default format for all operations on Databricks." "Unless otherwise specified, all tables on Databricks are Delta Lake tables."
- ✅ Commit model: data files are written first, then "a new entry is committed to the transaction log that includes the paths to all files written during the transaction." "Each commit increments the table version." "Data files are not tracked unless the transaction log records a new version."
- ✅ Optimistic concurrency: "Delta Lake uses optimistic concurrency control"; on conflict "the write operation fails with a concurrent modification exception"; "there are no locks on reading or writing against a table, and deadlock is not a possibility."
- ✅ Isolation: writes default to **WriteSerializable**; reads use **snapshot isolation**.
- ⚠️ Checkpoint interval: the "every 10 commits" figure is the OSS protocol default; Databricks Runtime 11.1+ uses **every 100 commits** (property `delta.checkpointInterval`). Not stated on an official Databricks doc page I could find — sourced from Databricks community/employee posts. Safer for teaching: "periodically, a Parquet checkpoint summarizes the log so readers don't replay every JSON commit"; avoid a hard number.
- ✅ `_delta_log/` holds numbered JSON commits + Parquet checkpoints (Delta protocol). **Checkpoint V2** (`delta.checkpointPolicy = 'v2'`) is default for liquid-clustered tables created on DBR 14.1+.
- Sources: https://docs.databricks.com/aws/en/lakehouse/acid · https://docs.databricks.com/aws/en/delta/delta-intro · https://docs.databricks.com/aws/en/delta/checkpoint-v2 · https://github.com/delta-io/delta/blob/master/PROTOCOL.md

### 2. Schema enforcement vs evolution
- ✅ Without evolution, writes with columns missing from the target fail (enforcement).
- ✅ Per-write: `.option("mergeSchema", "true")`, which Databricks recommends. New columns are appended at the end of the schema.
- ⚠️ SQL: `MERGE WITH SCHEMA EVOLUTION INTO ...` (DBR 15.2+ syntax ref; 15.4 LTS in the schema guide). `INSERT WITH SCHEMA EVOLUTION` is new in **DBR 18.1+**.
- ⚠️ `spark.databricks.delta.schema.autoMerge.enabled` is now described as **legacy**: "Databricks doesn't recommend this approach for production." Per-write option or syntax takes precedence over it.
- ✅ `overwriteSchema=true` replaces the schema (and partitioning) on overwrite. "By default, overwriting the data in a table doesn't overwrite the schema." It can't be combined with dynamic partition overwrite. Type or name changes need `overwriteSchema` (or column mapping / type widening).
- ✅ "Updating a table schema terminates any streams reading from that table."
- Source: https://docs.databricks.com/aws/en/delta/update-schema

### 3. Write operations
- ✅ MERGE syntax:
  ```
  MERGE [WITH SCHEMA EVOLUTION] INTO target [alias] USING source [alias] ON cond
    WHEN MATCHED [AND c] THEN { DELETE | UPDATE SET * [EXCEPT (...)] | UPDATE SET col = expr }
    WHEN NOT MATCHED [BY TARGET] [AND c] THEN { INSERT * [EXCEPT (...)] | INSERT (cols) VALUES (...) }
    WHEN NOT MATCHED BY SOURCE [AND c] THEN { DELETE | UPDATE SET col = expr }
  ```
  - "Each WHEN MATCHED clause, except the last one, must have a matched_condition."
  - If more than one source row matches a target row, MERGE fails with `DELTA_MULTIPLE_SOURCE_ROW_MATCHING_TARGET_ROW_IN_MERGE`, so dedupe the source first. An unconditional DELETE is exempt.
- ✅ `INSERT INTO ... REPLACE WHERE <predicate> SELECT ...` (Python: `mode("overwrite").option("replaceWhere", ...)`). It "does not require the table to be partitioned on the columns in the predicate". It fails if source rows fall outside the predicate.
- ⚠️ New: `INSERT INTO t REPLACE USING (cols) SELECT ...` (SQL DBR 16.3+) and `REPLACE ON (cond)` (SQL DBR 17.1+). Docs: "For most use cases, Databricks recommends using `REPLACE USING` or `REPLACE WHERE`." Dynamic partition overwrite is now labelled **legacy**.
- ✅ INSERT INTO / INSERT OVERWRITE / CTAS (`CREATE OR REPLACE TABLE ... AS SELECT`) / UPDATE / DELETE: standard, unchanged.
- Sources: https://docs.databricks.com/aws/en/sql/language-manual/delta-merge-into · https://docs.databricks.com/aws/en/delta/selective-overwrite

### 4. Time travel, history, retention, VACUUM
- ✅ `SELECT * FROM t VERSION AS OF 123`, `TIMESTAMP AS OF '...'`, `t@v123`, `t@yyyyMMddHHmmssSSS`.
- ✅ `RESTORE TABLE t TO VERSION AS OF n` / `TO TIMESTAMP AS OF ts` (needs MODIFY). A table can't be restored to a version whose files VACUUM removed.
- ✅ `DESCRIBE HISTORY t [LIMIT n]` returns operations in reverse chronological order. `DESCRIBE DETAIL t` returns table metadata (location, numFiles, sizeInBytes, clusteringColumns…).
- ✅ `delta.logRetentionDuration` defaults to **30 days**, and `delta.deletedFileRetentionDuration` to **7 days**.
- ⚠️ **DBR 18.0+**: "`logRetentionDuration` must be greater than or equal to `deletedFileRetentionDuration`", and **time travel beyond `deletedFileRetentionDuration` is blocked**. For UC managed tables this applies from DBR 12.2 LTS. So the effective time-travel window is ~7 days by default, not 30.
- ✅ VACUUM: "The default threshold is 7 days." It deletes unreferenced data files older than the threshold plus files Delta doesn't manage, and skips `_`-prefixed dirs such as `_delta_log`. The result: you "lose the ability to time travel back to a version older than the specified data retention period."
- ✅ `VACUUM t DRY RUN` lists "up to 1000 files to be deleted". `VACUUM t RETAIN n HOURS` is long-standing syntax, but the page I fetched didn't render that clause.
- ⚠️ New modes: `VACUUM t LITE` (DBR 16.1+) uses the transaction log instead of a directory listing. `FULL` is the default.
- ✅ Safety check: `spark.databricks.delta.retentionDurationCheck.enabled = false` is required to go below 7 days. It is not recommended.
- Sources: https://docs.databricks.com/aws/en/delta/history · https://docs.databricks.com/aws/en/sql/language-manual/delta-vacuum

### 5. OPTIMIZE, ZORDER, deletion vectors, auto compaction
- ✅ OPTIMIZE uses bin-packing ("evenly-balanced data files with respect to their size") and is idempotent. Docs suggest starting with a daily run if done manually.
- ⚠️ Target file size: there is no fixed 1 GB. `delta.targetFileSize` defaults to None (autotuned): under 2.56 TB → 256 MB; 2.56–10 TB → linear 256 MB–1 GB; over 10 TB → 1 GB.
- ✅ ZORDER BY applies only to "tables without liquid clustering". "Clustering is not compatible with partitioning or `ZORDER`." "Databricks recommends using liquid clustering instead of partitions, `ZORDER`, or other data layout approaches."
- ✅ Optimized writes (`delta.autoOptimize.optimizeWrite`) and auto compaction (`delta.autoOptimize.autoCompact`, recommend value `auto`; `true` = fixed 128 MB). Both are "always enabled for `MERGE`, `UPDATE`, and `DELETE`" and can't be turned off. Optimized writes are also on for CTAS/INSERT on SQL warehouses.
- ⚠️ Deletion vectors: they speed up DELETE/UPDATE/MERGE by marking rows as removed "in metadata" instead of rewriting files, and are applied at read time. Default status for Delta: "you must explicitly enable deletion vectors" (`delta.enableDeletionVectors`), **but** a workspace setting can auto-enable them for new tables (SQL warehouse / DBR 14.3+). Defaults "vary by region". Iceberg v3 tables always have them. Files are physically rewritten by OPTIMIZE, `REORG TABLE ... APPLY (PURGE)`, or auto compaction. **Teach as "on by default in most workspaces via the auto-enable setting", not as universally on.**
- Sources: https://docs.databricks.com/aws/en/delta/optimize · https://docs.databricks.com/aws/en/delta/tune-file-size · https://docs.databricks.com/aws/en/delta/deletion-vectors

### 6. Liquid clustering and predictive optimization
- ✅ `CREATE TABLE ... CLUSTER BY (c1, c2)`; `ALTER TABLE t CLUSTER BY (...)` on an existing unpartitioned table; `ALTER TABLE t CLUSTER BY NONE` (doesn't rewrite data).
- ✅ "You can specify up to four clustering keys."
- ✅ "Databricks recommends liquid clustering for all new tables, including streaming tables and materialized views."
- ✅ Applying clustering:
  - `OPTIMIZE` is incremental: it "only rewrites data as necessary".
  - `OPTIMIZE t FULL` "reclusters all existing data". Use it after first enabling or changing keys.
  - Clustering also happens on write (INSERT INTO, CTAS/RTAS, COPY INTO from Parquet, append), but "only triggers when data in the transaction meets a size threshold."
- ✅ `CLUSTER BY AUTO` (automatic liquid clustering) requires Unity Catalog **managed** tables (Delta: DBR 15.4 LTS+; Iceberg v3: DBR 18 LTS+) and **predictive optimization enabled**. Keys are chosen from the "historical query workload" and are only changed when that is cost-beneficial. It also works on MVs and streaming tables. It is not the default; it is opted into explicitly. `ALTER TABLE t REPLACE PARTITIONED BY WITH CLUSTER BY AUTO` (DBR 18.1+) converts partitioned tables.
- ⚠️ Beta: `OPTIMIZE t EXTENDED` selects keys and clusters the table (admin-enabled preview).
- ✅ Predictive optimization "automatically runs `OPTIMIZE`, `VACUUM`, and `ANALYZE` on Unity Catalog managed tables (Delta Lake and Iceberg)" (also REFRESH INDEX). "Predictive optimization supports only Unity Catalog managed tables" (not external).
- ⚠️ "Predictive optimization is enabled by default." The docs no longer cite an account-creation cutoff date.
- Sources: https://docs.databricks.com/aws/en/delta/clustering (now /aws/en/tables/clustering) · https://docs.databricks.com/aws/en/tables/automatic-liquid-clustering · https://docs.databricks.com/aws/en/optimizations/predictive-optimization

### 7. Change Data Feed and CLONE
- ✅ CDF (legacy method): `delta.enableChangeDataFeed = true`. Read with `SELECT * FROM table_changes('t', startVersion[, endVersion])` (or timestamps), or `.option("readChangeFeed","true").option("startingVersion",0)`. `_change_type` is one of `insert`, `update_preimage`, `update_postimage`, `delete`, alongside `_commit_version` and `_commit_timestamp`. It is not permanent: VACUUM/log retention removes it.
- ⚠️ New: **automatic CDF** without the table property on DBR 19+ for UC tables with row tracking (or managed Iceberg v3). Legacy property and automatic CDF can't be combined.
- ✅ Deep clone: "Copies both the data and metadata". Re-running it is incremental. Shallow clone: "Copies only the metadata" and references source files, so VACUUM on the source breaks it (`FileNotFoundException`) for HMS/path tables; UC tables behave differently. Syntax: `CREATE TABLE t [SHALLOW | DEEP] CLONE src` (default is DEEP).
- Sources: https://docs.databricks.com/aws/en/delta/delta-change-data-feed · https://docs.databricks.com/aws/en/delta/clone

---

## Ingestion

### 8. COPY INTO
- ✅ Syntax:
  ```
  COPY INTO target [BY POSITION | (cols)]
    FROM { source | (SELECT expr_list FROM source) }
    FILEFORMAT = CSV|JSON|AVRO|ORC|PARQUET|TEXT|BINARYFILE
    [VALIDATE [ALL | n ROWS]]
    [FILES = ('f1', ...) | PATTERN = 'glob']
    [FORMAT_OPTIONS ('header'='true', 'inferSchema'='true', ...)]
    [COPY_OPTIONS ('mergeSchema'='true', 'force'='false')]
  ```
- ✅ `FILES` takes a "limit of 1000 files" and can't be combined with `PATTERN`. `VALIDATE` checks data without writing it.
- ✅ Idempotent: "Files in the source location that have already been loaded are skipped." `force` (default false): "If set to `true`, idempotency is disabled and files are loaded regardless of whether they've been loaded before." `mergeSchema` (default false) evolves the schema.
- ✅ Schemaless placeholder: `CREATE TABLE IF NOT EXISTS t;` then `COPY INTO ... COPY_OPTIONS ('mergeSchema'='true')` (DBR 11.3 LTS+). The empty table "is not usable outside `COPY INTO`"; INSERT/MERGE into it is not supported.
- ⚠️ Recommendation: "For a more scalable and robust file ingestion experience, Databricks recommends that SQL users use streaming tables." "When ingesting directories with a very large number of files, Databricks recommends using Auto Loader when possible." The old "thousands of files → COPY INTO, millions → Auto Loader" rule of thumb is **no longer in the docs**.
- Sources: https://docs.databricks.com/aws/en/sql/language-manual/delta-copy-into · https://docs.databricks.com/aws/en/ingestion/copy-into/

### 9. read_files
- ✅ This table-valued function reads files under a path and returns a table. It "can detect the file format automatically and infer a unified schema across all files." Formats: JSON, CSV, XML, TEXT, BINARYFILE, PARQUET, AVRO, ORC. Requires DBR 13.3 LTS+ / DBSQL.
- ✅ Options use named args: `format => 'json'`, `schema`, `schemaHints`, `inferColumnTypes` (**default true**, unlike Auto Loader), `partitionColumns`, `useStrictGlobber`, plus all Auto Loader/format options. A `_rescued_data` column is added by default. `schemaEvolutionMode` defaults to `addNewColumns` without a schema and `none` with one.
- ✅ Streaming: `CREATE OR REFRESH STREAMING TABLE t AS SELECT * FROM STREAM read_files('/Volumes/...', format => 'json')`. "You must use the `STREAM` keyword". Inside a streaming table it runs Auto Loader. Defaults: `maxFilesPerTrigger` 1000, `includeExistingFiles` true.
- Source: https://docs.databricks.com/aws/en/sql/language-manual/functions/read_files

### 10. Auto Loader
- ✅ `spark.readStream.format("cloudFiles").option("cloudFiles.format","json").option("cloudFiles.schemaLocation", path)`. Schema location stores the inferred schema across runs.
- ✅ Default inferred types: JSON/CSV/XML → **all strings** ("Auto Loader infers all columns as strings (including nested fields in JSON files)"). Avro/Parquet use the embedded schema. `cloudFiles.inferColumnTypes = true` (default false) infers real types.
- ✅ `cloudFiles.schemaHints` (e.g. `"date DATE, user_info.dob DATE"`) is used "only if you _do not_ provide a schema".
- ✅/⚠️ `cloudFiles.schemaEvolutionMode` has **5 modes**:
  - `addNewColumns`: **default when no schema is provided**. "Stream fails with an `UnknownFieldException` after Auto Loader adds the new columns to the schema." "Restarting the stream resumes processing with the updated schema." Docs recommend running under Lakeflow Jobs to auto-restart.
  - `addNewColumnsWithTypeWidening`: **new**; like addNewColumns but also widens types (int→long).
  - `rescue`: never evolves; the stream doesn't fail; new columns go to the rescued data column.
  - `failOnNewColumns`: the stream fails and won't restart until the schema is updated or the file removed.
  - `none`: **default when a schema is provided**; new columns are ignored and not rescued unless `rescuedDataColumn` is set.
- ✅ `_rescued_data` holds a JSON blob of unparsed fields + source file path. It catches missing columns, type mismatches, and case mismatches.
- ⚠️ File detection: there are two modes, directory listing (**default**) and file notification. "Databricks recommends file notification mode using file events instead of directory listing mode for most workloads."
  - **File events** (`cloudFiles.useManagedFileEvents = true`): DBR 14.3 LTS+, UC, file events enabled on the **external location**, no extra cloud permissions.
  - Classic notifications (`cloudFiles.useNotifications = true`) create cloud queue resources. They are described as "the classic approach", not formally deprecated.
- ✅ Exactly-once comes from checkpoint state (RocksDB key-value store of ingested files in the checkpoint location). Long-standing; not re-quoted.
- Sources: https://docs.databricks.com/aws/en/ingestion/cloud-object-storage/auto-loader/schema · https://docs.databricks.com/aws/en/ingestion/cloud-object-storage/auto-loader/file-detection-modes · https://docs.databricks.com/aws/en/ingestion/cloud-object-storage/auto-loader/file-notification-mode

### 11. Structured Streaming basics
- ✅ `readStream` / `writeStream.option("checkpointLocation", p).toTable("t")`.
- ✅ Triggers:
  - Default (unset) = `processingTime` 0 ms, so micro-batches run back to back.
  - `processingTime='10 seconds'`.
  - `availableNow=True` processes everything available, then stops.
- ⚠️ "In Databricks Runtime 11.3 LTS and above, `Trigger.Once` is deprecated." "Use `Trigger.AvailableNow` for all incremental batch processing workloads."
- ⚠️ **Continuous trigger: "Not supported by Databricks"**; use **real-time mode** (sub-second, as low as ~5 ms).
- ✅ Output modes:
  - append: **default**.
  - update.
  - complete: aggregations only.
  - "Delta Lake ... supports append and complete modes but not update mode"; use `foreachBatch` + MERGE for upserts.
- Sources: https://docs.databricks.com/aws/en/structured-streaming/triggers · https://docs.databricks.com/aws/en/structured-streaming/output-mode

### 12. Uploading local files
- ✅ "Create or modify a table using file upload" (New → Add or upload data): CSV, TSV, JSON, Avro, Parquet, text, and **⚠️ now Excel (.xls/.xlsx)**, one Excel file at a time. Up to **10 files, total < 2 GB**. Compressed files (zip/tar) are not supported. Creates a UC **managed** table and needs a running SQL warehouse + CREATE TABLE on the schema. Options: create new or overwrite an existing table, and override column names/types.
- ✅ Upload to a **UC volume** via UI: **5 GB per-file limit** (larger via SDK/Files API). Then "Create table" from the volume files.
- Note: the 2 GB/10-file figures came from search snippets of the AWS/Azure create-or-modify-table page. The fetched volume page confirmed 5 GB.
- Sources: https://docs.databricks.com/aws/en/ingestion/create-or-modify-table · https://docs.databricks.com/aws/en/ingestion/file-upload/upload-data

### 13. JDBC
- ✅ `spark.read.format("jdbc").option("url", ...).option("dbtable", "schema.tbl" or "(subquery) alias").option("user", dbutils.secrets.get(scope, key)).option("password", ...)`. "Databricks recommends using secrets to store your database credentials." The Spark `query` option also exists (Spark docs; it can't be combined with `partitionColumn`).
- ✅ Parallel reads: `partitionColumn`, `lowerBound`, `upperBound`, `numPartitions` (all together; bounds set stride, not filter). Without them a single thread reads. "Be wary of setting this value above 50." Prefer an indexed column.
- ✅ `fetchsize` = rows fetched per round trip. Too low means many round trips (latency); too high risks OOM. "Oracle's default `fetchSize` is 10." Raising it to 100 cuts queries 10×; thousands is often optimal.
- ✅ "If Lakehouse Federation supports your source database, Databricks recommends using that instead." That page doesn't mention Lakeflow Connect; the ingestion overview positions managed DB connectors (MySQL, PostgreSQL, Oracle, SQL Server) for CDC ingestion.
- Source: https://docs.databricks.com/aws/en/connect/external-systems/jdbc

### 14. Lakeflow Connect
- ⚠️ Terminology: the current ingestion overview uses **"managed / fully-managed connectors"** plus "customizable SQL and Spark APIs" (Auto Loader, COPY INTO, read_files, Structured Streaming). The **"standard connectors"** label appears in slightly older pages and search snippets (/en/ingestion/index.html: standard connectors "offer higher levels of ingestion pipeline customization compared to the managed connectors"). The fetched AWS overview no longer shows it. Guidance: "start with the most managed layer… drop down to the next layer" if unsupported.
- ✅ Managed connector definition: "Fully-managed connectors build on Lakeflow pipelines, offering even more automation for the most popular data sources". They add source-specific auth, CDC, retries, and schema evolution. They run on serverless Lakeflow pipelines, are governed by UC, and **write to streaming tables**. The first run is a full load; later runs are incremental.
- ⚠️ Managed connector categories (current):
  - **Database (CDC):** MySQL, PostgreSQL, Oracle, SQL Server.
  - **SaaS (79 listed):** includes Salesforce, Workday HCM/Reports, ServiceNow, Google Analytics, Dynamics 365, NetSuite, HubSpot, Jira, Confluence, Zendesk, Meta/Google/TikTok Ads, etc.
  - **File:** Google Drive, SharePoint.
  - **Streaming (new):** **Apache Kafka, RabbitMQ**.
  - **Query-based** (direct DB queries without CDC).
  - Community/custom connectors.
- ✅ DB architecture: an **ingestion gateway** ("runs in its own job as a continuous task", extracts changes to **staging storage** = a UC volume) plus an **ingestion pipeline** (scheduled, applies changes to streaming tables). Query-based connectors have no gateway. ⚠️ New for SQL Server: an "integrated CDC" variant with a single pipeline whose extraction is embedded in each update.
- ✅ SCD: "By default, history tracking is off (SCD type 1)". Set `scd_type: SCD_TYPE_2` in `table_configuration` (or the UI History tracking dropdown). Not all connectors support SCD type 2.
- ⚠️ Kinesis, Pub/Sub, Pulsar: "sources without a managed connector… stream directly with Structured Streaming or Lakeflow pipelines". Event Hubs is not listed as managed (Kafka-compatible endpoint). SFTP is listed under SQL/Spark APIs ("Ingest files from SFTP servers"), i.e. Auto Loader-based, not managed.
- ✅ Cloud object storage ingestion = Auto Loader ("the built-in cloud object storage connector").
- ✅ Partner Connect: "Partner Connect lets you create trial accounts with select Databricks technology partners" (e.g. Fivetran) and wires them to the workspace. It is not part of Lakeflow Connect; the page was last updated Jan 2025.
- Sources: https://docs.databricks.com/aws/en/ingestion/lakeflow-connect/ · https://docs.databricks.com/aws/en/ingestion/overview · https://docs.databricks.com/aws/en/ingestion/ · https://docs.databricks.com/aws/en/ingestion/lakeflow-connect/saas-overview · https://docs.databricks.com/aws/en/ingestion/lakeflow-connect/streaming-overview · https://docs.databricks.com/aws/en/ingestion/lakeflow-connect/sql-server-overview · https://docs.databricks.com/aws/en/ingestion/lakeflow-connect/scd · https://docs.databricks.com/aws/en/partner-connect/

---

## Lakeflow pipelines (formerly DLT)

### 15. Name and Python API
- ⚠️ Name history (from release-note titles): **DLT** (2025.16) → **Lakeflow Declarative Pipelines** (2025.29) → **Spark Declarative Pipelines on Lakeflow / Lakeflow Spark Declarative Pipelines** (2025.36). The current docs mostly say **"Lakeflow pipelines"**: "Lakeflow pipelines provide a declarative framework for building batch and streaming data pipelines in SQL and Python", built on open-source **Apache Spark Declarative Pipelines (SDP)**. Docs path is `/ldp/`. Teach "Lakeflow pipelines (formerly DLT / Lakeflow Declarative Pipelines)".
- ✅ `from pyspark import pipelines as dp`.
  - "Use `@dp.table` to create a streaming table from the results of a streaming read."
  - "Use `@dp.materialized_view` to create a materialized view from the results of a batch read."
  - `@dp.table` on a batch query still works for MVs, but `@dp.materialized_view` is recommended (the old `@dlt.table` did both).
- ✅ Other API: `@dp.temporary_view`, `dp.create_streaming_table()`, `create_table`, `@dp.append_flow`, `update_flow`, `replace_flow`, `dp.create_auto_cdc_flow()`, `dp.create_auto_cdc_from_snapshot_flow()`, `create_auto_router`, `dp.create_sink()`, `foreach_sink`, `foreach_batch_sink`.
- ✅ Expectations:
  - Python decorators: `@dp.expect`, `@dp.expect_or_drop`, `@dp.expect_or_fail`, `@dp.expect_all`, `@dp.expect_all_or_drop`, `@dp.expect_all_or_fail`. Grouped forms are Python-only.
  - SQL: `CONSTRAINT name EXPECT (cond) [ON VIOLATION DROP ROW | ON VIOLATION FAIL UPDATE]`.
  - Default = warn: rows are kept and metrics recorded. FAIL rolls back the update.
- ✅ `import dlt`: "You may still use `dlt`, but Databricks recommends using `pipelines`."
- ✅ Concepts: pipeline, flow (append/update/batch, AUTO CDC, MV flows), streaming table (UC managed, exactly-once over append-only sources), materialized view (UC managed, recomputed/incremental), sink (Delta, Kafka, Event Hubs, custom Python), view (not persisted).
- Sources: https://docs.databricks.com/aws/en/ldp/ · https://docs.databricks.com/aws/en/ldp/concepts · https://docs.databricks.com/aws/en/ldp/developer/python-ref · https://docs.databricks.com/aws/en/ldp/developer/python-dev · https://docs.databricks.com/aws/en/ldp/expectations · https://docs.databricks.com/aws/en/release-notes/dlt

### 16. AUTO CDC
- ✅ AUTO CDC "replace[s] the `APPLY CHANGES` APIs and have the same syntax". APPLY CHANGES still works.
- ✅ SQL:
  ```
  CREATE OR REFRESH STREAMING TABLE target;
  CREATE FLOW f AS AUTO CDC INTO target
    FROM stream(source)
    KEYS (id)
    APPLY AS DELETE WHEN operation = "DELETE"
    [APPLY AS TRUNCATE WHEN ...]          -- SCD1 only
    SEQUENCE BY seq
    COLUMNS * EXCEPT (operation, seq)
    STORED AS SCD TYPE 1 | SCD TYPE 2
    [TRACK HISTORY ON * EXCEPT (city)];
  ```
- ✅ Python: `dp.create_auto_cdc_flow(target=, source=, keys=, sequence_by=, apply_as_deletes=, except_column_list=, stored_as_scd_type=1|"2", track_history_except_column_list=)`.
- ✅ SCD2 adds `__START_AT` / `__END_AT`; a null `__END_AT` marks the current row.
- ⚠️ AUTO CDC FROM SNAPSHOT "is supported in both the pipeline SQL and Python interfaces" (formerly Python-only). AUTO CDC exists only in Lakeflow pipelines, not OSS SDP. New "bitemporal targets" are mentioned.
- Source: https://docs.databricks.com/aws/en/ldp/cdc

### 17. Pipeline settings and operations
- ✅ Pipeline mode: "**Triggered** is the default". Continuous keeps compute running.
- ⚠️ Serverless is the default for new pipelines and requires the Advanced edition. Editions: Core (no CDC/expectations), Pro (+CDC), Advanced (+expectations). Channel: Current (default) / Preview.
- ✅ "Data is published to Unity Catalog by default". The default catalog + schema (set under the pipeline name) apply to unqualified dataset names. This is the "default publishing mode"; legacy `LIVE.` schema publishing is legacy.
- ⚠️ **Development vs production mode**: the current pipeline docs don't use these terms. They describe two run behaviours instead:
  - "Run now (fast-start, debugging-focused)" for UI/ad-hoc runs: cluster reused for 2 h (`pipelines.clusterShutdown.delay`), retries disabled.
  - "Automatic retry and restart" for Jobs, API, and all continuous runs: retries and restarts, cluster shut down after the run.
  - Older docs had a Development toggle (default on for new pipelines). The `development: true/false` flag survives in Declarative Automation Bundles (formerly Databricks Asset Bundles) deployment modes. Exam questions may still say "development mode", so teach the mapping.
- ✅ Refresh vs full refresh:
  - Streaming table full refresh "clears table data and flow checkpoints" and reprocesses everything. Data expired at the source (e.g. Kafka) is lost. Block it with `pipelines.reset.allowed = false`.
  - MV refresh may be incremental when cheaper.
  - Selective refresh and "refresh failed tables" are also available.
- ✅ Event log: `SELECT * FROM event_log('<pipeline-id>')`, or publish it to a named UC table via the `event_log` setting. Key event types: `flow_progress` (holds `data_quality.expectations` passed/failed and `dropped_records`), `flow_definition` (lineage), `update_progress`, `user_action`. ⚠️ New `pipeline_events` system table (Beta) is recommended for cross-pipeline queries.
- ✅ **Lakeflow Pipelines Editor**: "an IDE built for pipeline development". It has a multi-file editor for Python/SQL, an assets browser (files/folders), and execution insights/issues pane. A pipeline "is a collection of source code files and a configuration". The UI lives under **Jobs & Pipelines**.
- Sources: https://docs.databricks.com/aws/en/ldp/configure-pipeline · https://docs.databricks.com/aws/en/ldp/updates · https://docs.databricks.com/aws/en/ldp/monitor-event-logs · https://docs.databricks.com/aws/en/ldp/develop · https://docs.databricks.com/aws/en/dev-tools/bundles/deployment-modes

### 18. Streaming tables / MVs in Databricks SQL (outside a pipeline)
- ✅ Yes, both can be created standalone on a SQL warehouse with UC. "Streaming tables are only supported in Lakeflow pipelines and on Databricks SQL with Unity Catalog". On other compute the DDL "only parses the syntax".
- ✅ Syntax: `CREATE OR REFRESH STREAMING TABLE t [SCHEDULE ...] AS SELECT * FROM STREAM read_files(...)`, or `CREATE STREAMING TABLE [IF NOT EXISTS]`. `IF NOT EXISTS` and `OR REFRESH` are mutually exclusive, and OR REFRESH is "fully declarative". MV: `CREATE OR REPLACE MATERIALIZED VIEW mv [SCHEDULE ...] AS SELECT ...`, which is synchronous.
- ✅ Refresh:
  - Manual: `REFRESH STREAMING TABLE t [FULL]`, `REFRESH MATERIALIZED VIEW mv [ASYNC]`.
  - `SCHEDULE [REFRESH] EVERY n HOURS|DAYS|WEEKS` (1–72 h / 1–31 d / 1–8 w).
  - `SCHEDULE CRON '<6-field quartz>' [AT TIME ZONE ...]`.
  - ⚠️ New: `TRIGGER ON UPDATE [AT MOST EVERY interval]`: refresh when upstream changes, minimum 1 min, ≤10 upstream sources. Recommended for unpredictable upstream timing.
- ⚠️ Compute: "A dedicated serverless pipeline is automatically created and managed by the system for each streaming table". MVs work the same way and are billed as serverless Lakeflow pipelines DBUs, not warehouse compute. The warehouse only coordinates and monitors.
- ✅ MV incremental refresh needs Delta sources with row tracking (`delta.enableRowTracking = true`). Deletion vectors are recommended. `EXPLAIN CREATE MATERIALIZED VIEW` checks incrementality. "Standalone materialized views run only in triggered mode."
- Sources: https://docs.databricks.com/aws/en/ldp/dbsql/streaming · https://docs.databricks.com/aws/en/ldp/dbsql/materialized · https://docs.databricks.com/aws/en/sql/language-manual/sql-ref-syntax-ddl-create-streaming-table

---

## Added by ingestion author (Module 2), 2026-12-12

- ✅ "Standard connectors" (exam-guide wording) = the older docs' name for the customizable layer of Lakeflow Connect: "Standard connectors in Lakeflow Connect … offer higher levels of ingestion pipeline customization compared to the managed connectors." Its table lists cloud object storage via Auto Loader (Structured Streaming / Lakeflow pipelines / Databricks SQL), SFTP, Apache Kafka, Amazon Kinesis, Google Pub/Sub, Apache Pulsar via Structured Streaming / pipelines / DBSQL. The current overview calls this layer the "customizable SQL and Spark APIs". A managed Kafka connector also exists (Beta, admin-enabled on the Previews page). Sources: https://docs.databricks.com/en/ingestion/index.html · https://docs.databricks.com/aws/en/ingestion/ · https://docs.databricks.com/aws/en/ingestion/lakeflow-connect/kafka
- ✅ JDBC page: SQL forms `CREATE TEMPORARY VIEW … USING JDBC` and `CREATE TABLE … USING JDBC … AS SELECT` are shown; "By default, the JDBC driver queries the source database with only a single thread"; partition column should have "a uniformly distributed range of values" and preferably an index; for small clusters set numPartitions to executor core count; "You can push down an entire query to the database and return just the result." Source: https://docs.databricks.com/aws/en/connect/external-systems/jdbc
- ✅ SQL `secret(scope, key)` function: "Extracts a secret value with the given scope and key from Databricks secret service." DBSQL and DBR 11.3 LTS+; "best-effort attempt to redact secrets from raw output." Source: https://docs.databricks.com/aws/en/sql/language-manual/functions/secret
- ✅ `_metadata` file metadata column: hidden STRUCT (`file_path`, `file_name`, `file_size`, `file_modification_time`, `file_block_start`, `file_block_length`); "must explicitly select it". Used in COPY INTO (`FROM (SELECT *, _metadata FROM 's3://…')`) and read_files (`CREATE TABLE … AS SELECT *, _metadata.file_path FROM read_files(...)`). Sources: https://docs.databricks.com/aws/en/ingestion/file-metadata-column · https://docs.databricks.com/aws/en/sql/language-manual/functions/read_files

## Added by platform author

Checked 2026-12-12 for `delta-history-maintenance` and `lakehouse-foundations`.

- ✅ **CONVERT TO DELTA**: `CONVERT TO DELTA table_name [NO STATISTICS] [PARTITIONED BY clause]`. It "converts an existing Apache Parquet table to a Delta table in-place": it lists the files, writes a transaction log, and infers the schema from the Parquet footers. It also works on Parquet-based Iceberg tables, by path only. Paths need `PARTITIONED BY`, while for named tables it is optional. Files written to the directory outside Delta afterwards are invisible to the table and can be removed by VACUUM. Source: https://docs.databricks.com/aws/en/sql/language-manual/delta-convert-to-delta
- ✅ **FSCK REPAIR TABLE**: `FSCK REPAIR TABLE t [METADATA ONLY | VERIFY ALL FILES | VERIFY FILES MODIFIED BETWEEN …] [DRY RUN]`. The modes require DBR 18.0+. The default mode repairs the log for the latest snapshot and removes references to data files that no longer exist. `DRY RUN` reports without changing anything (first 1,000 files). Source: https://docs.databricks.com/aws/en/sql/language-manual/delta-fsck
- ✅ **REORG TABLE**: `REORG TABLE t APPLY (PURGE)` rewrites files to purge soft-deleted data, for example columns dropped with `ALTER TABLE DROP COLUMN` (and, per the deletion-vectors page in §5, rows behind deletion vectors). The old files stay until VACUUM. Other variants: `APPLY (UPGRADE UNIFORM (ICEBERG_COMPAT_VERSION = n))`, `APPLY (CHECKPOINT)`, `APPLY (SET PARQUET (FORMAT_VERSION = n))`. Source: https://docs.databricks.com/aws/en/sql/language-manual/delta-reorg-table
- ✅ **GENERATE**: `GENERATE symlink_format_manifest FOR TABLE t` is the only mode. It writes manifest files so external engines (the docs name Presto and Athena) can read the table. The docs do not label it deprecated; the course teaches it as legacy interop. Source: https://docs.databricks.com/aws/en/sql/language-manual/delta-generate
- ⚠️ **Multi-statement transactions** exist. `BEGIN ATOMIC … END;` commits automatically on success and rolls back on error. `BEGIN TRANSACTION; … COMMIT; / ROLLBACK;` is the interactive form and runs on SQL warehouses only. Write targets must be UC **managed** Delta or Iceberg tables with **catalog commits** (`catalogManaged` feature). The non-interactive form runs on SQL warehouses, serverless, or DBR 18.0+. GA vs Preview is not stated on the page. The course teaches "ACID per statement by default; multi-statement transactions are a newer opt-in on UC managed tables". Source: https://docs.databricks.com/aws/en/transactions/
- ✅ Auto Loader schema inference samples "the first 50 GB or 1000 files that it discovers", whichever limit is reached first. "When Auto Loader infers the schema, Auto Loader automatically adds a rescued data column to your schema as `_rescued_data`." Source: https://docs.databricks.com/aws/en/ingestion/cloud-object-storage/auto-loader/schema

---

## Added by transformation (Module 3) author

Checked against live docs.databricks.com on 2026-12-12.

- ✅ **Session variables**: `DECLARE [OR REPLACE] VARIABLE v TYPE [DEFAULT expr]`; `SET VAR | SET VARIABLE v = expr` (can take a scalar subquery); "private to a session", live in `system.session`, dropped at session end. DBR 14.1+. Bare `SET key = value` is Spark config (behaviour seen in transcript lab: "Configuration x is not available"). https://docs.databricks.com/aws/en/sql/language-manual/sql-ref-variables
- ✅ **Widget parameter markers**: "Spark SQL and SQL Warehouse access widget values using parameter markers" (`SELECT :state`), DBR 15.2+; older runtimes use the legacy syntax (`${}`), documented on a separate legacy-widgets page. https://docs.databricks.com/aws/en/notebooks/widgets
- ✅ **Generated columns**: `GENERATED ALWAYS AS (expr)`, "physically stored in the table's underlying data files"; a supplied value must satisfy `(<value> <=> <expr>) IS TRUE` or the write fails. **Identity**: `GENERATED ALWAYS | BY DEFAULT AS IDENTITY [(START WITH … INCREMENT BY …)]`, BIGINT only; ALWAYS rejects explicit values; values unique but "not guaranteed to be contiguous"; can't ADD/REPLACE/CHANGE an identity column with ALTER TABLE; CTAS can't define one; identity columns disable concurrent transactions by default. https://docs.databricks.com/aws/en/delta/generated-columns
- ✅ **Column defaults**: on an existing Delta table you "cannot define a DEFAULT value" in ADD COLUMN — add, then `ALTER COLUMN … SET DEFAULT`; applies to new rows only. The `delta.feature.allowColumnDefaults = 'supported'` requirement is from the transcript lab's error message (not restated on the ALTER TABLE page fetched). https://docs.databricks.com/aws/en/sql/language-manual/sql-ref-syntax-ddl-alter-table-manage-column
- ✅ **Constraints**: only NOT NULL and CHECK are enforced; PK/FK/unique are informational. A violation fails the transaction. `ADD CONSTRAINT` verifies all existing rows first. https://docs.databricks.com/aws/en/tables/constraints
- ✅ **JSON strings**: `col:path` extraction; "The returned results are strings"; array indices 0-based; `::` casts. https://docs.databricks.com/aws/en/semi-structured/json
- ✅ **VARIANT**: created with `parse_json`; same `:` / `::` syntax; DBR 15.4+; "Databricks recommends using VARIANT over JSON strings for semi-structured data." GA label not shown on the page. https://docs.databricks.com/aws/en/semi-structured/variant
- ✅ **Metric views**: `CREATE OR REPLACE VIEW v WITH METRICS LANGUAGE YAML AS $$ version: 1.1 … source … fields … measures … $$` (DBR 16.4+); measures queried with `measure(name)` and `GROUP BY`. No overall GA/Preview label on the overview page. https://docs.databricks.com/aws/en/metric-views/create/sql · https://docs.databricks.com/aws/en/sql/language-manual/functions/measure
- ✅ **UDF performance**: "Built-in functions and SQL UDFs are the most efficient options"; Python/pandas UDFs serialize data out of the JVM; pandas UDFs "up to 100x faster than Python UDFs". Photon not accelerating UDFs is from verify-platform-governance.md §Photon. https://docs.databricks.com/aws/en/udf/

## Added during plain-English pass (lead review)

- **ANSI mode default:** `spark.sql.ansi.enabled` defaults to true on Databricks Runtime 17.0+ (Apache Spark 4.0), not only on serverless and SQL warehouses. Lesson `bronze-to-silver` corrected. Source: https://docs.databricks.com/aws/en/sql/language-manual/sql-ref-ansi-compliance
- **Confirmed:** Run Job nesting beyond three levels unsupported (https://docs.databricks.com/aws/en/jobs/tasks/run-job); table update triggers up to 25 tables, >10 needs file events (https://docs.databricks.com/aws/en/jobs/trigger-table-update); editor-run pipelines keep compute ~2 hours (`pipelines.clusterShutdown.delay`) (https://docs.databricks.com/aws/en/ldp/configure-compute).
