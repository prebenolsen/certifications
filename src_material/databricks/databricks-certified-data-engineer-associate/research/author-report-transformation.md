# Author report — Module 3 `transformation` (v2 rebuild)

Date: 2026-12-12. 10 lessons, 193 cards, 33 interactive checks (21 MCQ + 12 T/F) in the module quiz pool.
Checks: my files pass `tsc` and `eslint --max-warnings 0`, and the full `npm run validate` passes with no warnings. I did not touch `index.ts`, the glossary, any docs, or other modules. I did not run `npm run glossary`, because it writes `docs/GLOSSARY.md`.

## 1. Per lesson

**No card ids were removed in any revised lesson.**

| Lesson | Kind | Cards | Changes |
|---|---|---|---|
| `bronze-to-silver` | R | 19 | Kept all 10 ids. **New:** `concept-layers` (detail per layer; all three are persisted; multi-hop), `concept-strings-dates` (trim/lower/regexp_replace/to_date/try_to_timestamp/when), `concept-profiling` + `example-profiling` + `tf-count-col` (count(*) vs count(col) vs count_if), `concept-constraints` + `example-constraints` + `mistake-pk` + `mcq-constraints` (NOT NULL/CHECK enforced, the whole write fails, ADD CONSTRAINT checks existing rows; PK/FK informational; PK needs NOT NULL; FK needs a declared PK). `concept-cleaning` gained coalesce, try_cast and ANSI-mode cast failure. |
| `sql-and-pyspark-together` | N | 19 | spark.sql/spark.table/createOrReplaceTempView/_sqldf; temp vs global temp (`global_temp`, same cluster, not on serverless) vs permanent view (a layers diagram); CTEs; DECLARE/SET VARIABLE vs bare SET (exam tip); widgets plus `:param` markers (`${}` legacy); CASE WHEN ≡ when/otherwise; SQL UDF in UC (EXECUTE, inlined); Python UDF cost, no Photon, pandas UDF. 2 MCQs, 1 T/F. |
| `joins-unions` | R | 17 | Kept all 11 ids. **New:** `concept-outer-cross`, `concept-semi-anti`, `mistake-ambiguous` (expression join gives duplicate key columns), `mcq-anti`, `concept-union-sql`, `tf-union-sql`. `concept-union` now covers positional vs by-name and `allowMissingColumns=True`. `example-joins` adds full, semi, anti and SQL. `concept-broadcast` adds the SQL hint and leaves the threshold to M6. |
| `reshaping-data` | R | 18 | Kept all 10 ids. **New:** `concept-select` (select/selectExpr/alias), `concept-dates`, `concept-strings` (regexp_extract returns `""` on no match; concat vs concat_ws with nulls), `concept-pivot` + `example-pivot` + `mcq-pivot`, `concept-unpivot` (UNPIVOT/unpivot/melt/stack), `flash-regexp`. Title is now "…columns, rows & pivots". Deeper explode material moved to nested-data. |
| `nested-data` | N | 21 | STRUCT/ARRAY/MAP plus an analogy; dot notation, `s.*`, `[0]` vs `element_at(…,1)` (T/F); JSON strings via `:` paths (results are strings) vs `from_json` + `schema_of_json`; VARIANT/`parse_json` (compare diagram); explode / explode_outer / posexplode / map explode; mistake that explode drops empty arrays; flatten, taught as a **built-in** (correcting the transcript), with an explode-vs-flatten diagram; array functions; higher-order functions (transform/filter/exists/aggregate); collect_list vs collect_set; a round-trip example. 2 MCQs. |
| `dedup-aggregation` | R | 17 | Kept all 9 ids. **New:** `concept-keep-latest` + `example-keep-latest` (row_number, QUALIFY, PySpark Window), `mistake-rank` (rank/dense_rank ties), `concept-count-family`, `concept-having` + `tf-having`, `concept-describe-summary`, `mcq-keep-latest`. `concept-approx` adds HyperLogLog, the 5% default and `rsd`. |
| `delta-writes-merge` | N | 23 | INSERT INTO; INSERT OVERWRITE (the 20→9 example, schema kept, history kept); CTAS vs CREATE OR REPLACE (history kept, better than DROP+CREATE) vs IF NOT EXISTS (silent no-op), with a compare diagram; DataFrame modes (default error) plus mergeSchema/overwriteSchema; REPLACE WHERE / replaceWhere (fails on rows outside the predicate), REPLACE USING, dynamic partition overwrite legacy; full MERGE syntax incl. NOT MATCHED BY SOURCE; a temp-view-source example; three MERGE patterns; the multiple-source-rows error; UPDATE/DELETE (DELETE without WHERE); enforcement vs evolution (`MERGE WITH SCHEMA EVOLUTION`, autoMerge legacy); identity (ALWAYS vs BY DEFAULT, gaps, no ALTER/CTAS); generated columns (always stored, value must match); defaults (table feature, ADD then SET DEFAULT); comments; INSERT OVERWRITE DIRECTORY mistake. 2 MCQs, 1 T/F. |
| `gold-layer` | R | 18 | Kept all 10 ids. Fixed `example-gold` (it used an `s3://` path and `CREATE STREAMING TABLE`): it now uses `CREATE OR REFRESH`, a `/Volumes` path, `SCHEDULE EVERY` and `TRIGGER ON UPDATE`. `concept-mv-st` gets the row-tracking requirement. **New:** `concept-facts-dims`, `concept-view-types` (standard/temp/dynamic/materialized/metric), `example-metric-view`, `concept-standalone` (managed serverless pipeline, billed as pipeline DBUs), `concept-refresh`, `concept-mv-vs-job`, `mcq-view-type`, `tf-billing`. |
| `lakeflow-pipelines` | R | 21 | Kept all 15 ids. **New:** `concept-names` (DLT → Lakeflow Declarative → Lakeflow Spark Declarative → Lakeflow pipelines; Apache Spark Declarative Pipelines), `concept-settings` (source files, default catalog/schema = old "target", serverless, triggered/continuous, configuration, channel), `concept-vocabulary` (flow/view/sink), `concept-stream-keyword`, `concept-legacy-syntax` (LIVE TABLE / STREAMING LIVE TABLE / LIVE VIEW / `LIVE.` prefix), `mcq-legacy`. `concept-pipeline` now says "source files + configuration; a run = an update" and mentions the Lakeflow Pipelines Editor. `concept-expectations` covers all three actions; FAIL rolls back. `concept-running` uses the Declarative Automation Bundles name. The recap closing now points to pipelines-in-practice; the name history moved into `concept-names`. |
| `pipelines-in-practice` | N | 20 | A medallion pipeline in SQL; the Python API (`dp`, `@dp.table` with a streaming read → ST, `@dp.materialized_view`, `@dp.temporary_view`, `import dlt` legacy); expectation decorators incl. expect_all* (Python only); SCD1 vs SCD2 (`__START_AT`/`__END_AT`) with a diagram; AUTO CDC clause by clause + SQL/Python example (formerly APPLY CHANGES); triggered vs continuous; the run-mode card mapping old dev/prod to "Run now" vs job/API runs, with `development` surviving in bundles; refresh vs full refresh + `pipelines.reset.allowed`; event log (event_log TVF, four event types, error diagnostics) + a query example. 3 MCQs, 1 T/F. The recap closes on Module 4 / Lakeflow Jobs. |

Recap closings chain in module order: bronze-to-silver → sql-and-pyspark → joins → reshaping → nested → dedup → delta-writes → gold → lakeflow-pipelines → pipelines-in-practice → Module 4.

**Lead-author action:** `index.ts` module 3 title is "Transforming with PySpark". The course plan calls it "Transforming with PySpark & SQL", and its summary doesn't mention MERGE/CDC. Consider updating both, since I am not allowed to touch `index.ts`.

## 2. Glossary candidates

Only terms a learner meets here and that are platform-specific. The existing entries `streaming table`, `materialized view`, `pipeline expectation`, `AUTO CDC`, `dynamic view` and `Lakeflow Pipelines` could add the `introducedIn` entries noted below.

| Term | Aliases | Definition | introducedIn | Source |
|---|---|---|---|---|
| metric view | metric views | A Unity Catalog view that defines business **measures** and the dimensions (fields) they can be sliced by, once, in YAML (`WITH METRICS LANGUAGE YAML`). Queries call `measure(name)` and choose the grouping, so every consumer computes the metric identically. | `gold-layer` | https://docs.databricks.com/aws/en/metric-views/ |
| VARIANT | variant type | A column type for semi-structured data (e.g. JSON) stored in an efficient binary form without a fixed schema; created with `parse_json`, queried with `col:path::type`. Recommended over storing JSON as strings. DBR 15.4+. | `nested-data` | https://docs.databricks.com/aws/en/semi-structured/variant |
| global temporary view | global temp view, `global_temp` | A view visible to every Spark session on the same cluster, stored in the special `global_temp` schema and gone when the cluster restarts; not available on serverless. | `sql-and-pyspark-together` | verify-platform-governance.md (serverless limits) |
| session variable | `DECLARE VARIABLE`, `SET VARIABLE` | A typed SQL variable private to one session (`DECLARE VARIABLE` / `SET VARIABLE`); distinct from `SET key = value`, which sets Spark configuration. DBR 14.1+. | `sql-and-pyspark-together` | https://docs.databricks.com/aws/en/sql/language-manual/sql-ref-variables |
| identity column | `GENERATED ALWAYS AS IDENTITY` | A Delta BIGINT column whose unique, increasing (not necessarily contiguous) values Delta assigns on insert; `ALWAYS` rejects explicit values, `BY DEFAULT` allows them. | `delta-writes-merge` | https://docs.databricks.com/aws/en/delta/generated-columns |
| generated column | generated columns | A Delta column computed from other columns on write (`GENERATED ALWAYS AS (expr)`) and physically stored; a supplied value must match the expression. | `delta-writes-merge` | same |
| schema evolution | mergeSchema, `WITH SCHEMA EVOLUTION` | Explicitly letting a Delta write add or change columns (`mergeSchema` option, `MERGE WITH SCHEMA EVOLUTION`), as opposed to the default **schema enforcement** that rejects mismatched writes. | `delta-writes-merge` | https://docs.databricks.com/aws/en/delta/update-schema |
| informational constraint | — | (optional) A PRIMARY KEY / FOREIGN KEY constraint that Databricks records but does not enforce; only NOT NULL and CHECK are enforced. Could also live as a `note` on a "table constraint" entry. | `bronze-to-silver` | https://docs.databricks.com/aws/en/tables/constraints |
| pipeline event log | event log | The record every Lakeflow pipeline writes of its updates, dataset progress, expectation metrics, lineage and errors; queried with `event_log('<pipeline-id>')` or published to a table. | `pipelines-in-practice` | https://docs.databricks.com/aws/en/ldp/monitor-event-logs |
| full refresh | — | Reprocessing a pipeline dataset from scratch: for a streaming table it clears data and checkpoints and re-reads the whole source (data expired at the source is lost); blocked with `pipelines.reset.allowed = false`. | `pipelines-in-practice` | https://docs.databricks.com/aws/en/ldp/updates |
| Lakeflow Pipelines Editor | pipeline editor | The IDE under *Jobs & Pipelines* for developing a pipeline's source files (multi-file editor, assets browser, run insights). | `lakeflow-pipelines` | https://docs.databricks.com/aws/en/ldp/develop |
| Apache Spark Declarative Pipelines | Spark Declarative Pipelines, SDP | The open-source framework Lakeflow pipelines are built on. Could be an alias/note on `Lakeflow Pipelines` rather than its own entry. | `lakeflow-pipelines` | https://docs.databricks.com/aws/en/ldp/ |
| SCD type 2 | slowly changing dimension, SCD type 1 | Arguably assumed knowledge for a data engineer, but the platform gives it specific columns (`__START_AT`/`__END_AT`, null end = current) via AUTO CDC. I suggest a `note` on the `AUTO CDC` entry instead of a new term. | `pipelines-in-practice` | https://docs.databricks.com/aws/en/ldp/cdc |

Suggested `introducedIn` additions to existing entries:
- `AUTO CDC` += `pipelines-in-practice`. It currently lists only `apply-changes-cdc`, which is not in this cert.
- `pipeline expectation` += `pipelines-in-practice` (Python decorators).
- `streaming table` / `materialized view` already list `gold-layer` and `lakeflow-pipelines`.
- `dynamic view` += `gold-layer` (defined in one sentence there; properly taught in M7 `fine-grained-security`).
- `medallion architecture` += `bronze-to-silver`, if it's not already listed.

## 3. Transcript items deliberately left out or changed

- **`LOAD DATA` (Hive SerDe tables)**: legacy Hive metastore feature, not relevant to UC. Omitted.
- **"Virtual vs stored" generated columns**: wrong for Delta. I taught that Delta generated columns are always stored and that there is no `STORED` keyword.
- **"flatten isn't in standard Spark SQL"**: wrong; taught as a built-in. Flatten on structs is also wrong, so I said arrays of arrays only.
- **APPLY CHANGES "requires a change-type column"**: imprecise. I taught `SEQUENCE BY` (required) and `APPLY AS DELETE WHEN`.
- **DLT "notebook libraries + target"**: taught as source files + default catalog/schema, with "target" given as the old name.
- **Development vs production mode toggle**: taught as the current "Run now" vs job/API run behaviours, mapped to the old names. Not taught as a current toggle.
- **Multi-statement transactions (BEGIN…COMMIT)**: belongs to M1 (`lakehouse-foundations`). Not repeated here.
- **CACHE TABLE / REFRESH TABLE / CLEAR CACHE**: M6 `caching`. **Spark tuning params, AQE**: M6. **DESCRIBE family, time travel, VACUUM/OPTIMIZE**: M1. **COPY INTO, read_files, CSV `USING … LOCATION`, JDBC**: M2. Only referenced from here.
- **Databricks Assistant "Diagnose error"**: M1 `workspace-notebooks`. Pipeline error diagnostics are covered through the event log/UI card.
- **`INSERT OVERWRITE DIRECTORY`**: kept as one mistake card, because the transcript lab misread it.
- **Dynamic views (`is_account_group_member`)**: defined in one sentence in gold-layer, with a pointer to M7 for depth.
- **`DESCRIBE QUERY`, SQL Server-style PIVOT remarks, "Spark 100× Hadoop"**: trivia. Omitted.

## 4. Facts I could not fully verify, and how I handled them

- **`delta.feature.allowColumnDefaults`**: not restated on the ALTER TABLE page I fetched. It comes from the transcript lab's real error message and matches long-standing Delta docs, so I taught it as is. Noted in the verify file.
- **VARIANT and metric views GA status**: no GA/Preview label on the pages. I teach both without a status claim.
- **Metric view YAML keys**: the verified v1.1 example uses `fields:` + `measures:`, which I followed. The concept text says dimensions are "called *fields* in the definition".
- **`measure()`**: verified on the function reference page.
- **`SCHEDULE EVERY 1 HOUR`, `TRIGGER ON UPDATE AT MOST EVERY INTERVAL 5 MINUTES`**: from the verify file's grammar summary. The exact interval literal form for `AT MOST EVERY` was not seen in a rendered example. I removed an `ALTER MATERIALIZED VIEW … ADD SCHEDULE` sentence because I could not verify it.
- **ANSI mode default on SQL warehouses**: the verify file confirms it for serverless; the SQL-warehouse default is from memory (long-standing Databricks SQL behaviour). Phrased as "serverless compute and SQL warehouses".
- **"Run now" keeps compute about two hours**: from the verify file (`pipelines.clusterShutdown.delay`), phrased as "about two hours".
- **`_sqldf`** (a SQL cell result exposed to Python): from memory, a long-standing notebook feature. One sentence; low exam weight.
- **Event log query**: the `origin.flow_name` / `details:flow_progress.data_quality…` paths follow the documented pattern. Not re-fetched.
