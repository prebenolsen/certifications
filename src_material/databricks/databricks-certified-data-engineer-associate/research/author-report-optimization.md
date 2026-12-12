# Author report — Module 6 `optimization`

All six lessons `status: 'complete'`, end with a recap, `estimatedMinutes` = round(0.7 × cards). `npm run typecheck`, `npm run validate` and eslint on the six files: clean (0 warnings).

## 1. Per lesson

| Lesson | Cards | Changes | Removed ids |
|---|---|---|---|
| `spark-ui-bottlenecks` (R) | 21 | Added: where the Spark UI lives (compute tab, cell link, job task) + serverless has none; tab tour (Jobs, Stages, Storage, Environment, Executors, SQL/DataFrame, Structured Streaming); drill-down flow; Summary Metrics table (min/25th/median/75th/max, Databricks 1.5× 75th-percentile skew rule); worked metrics example (skew vs uniform overload); spill (memory) vs spill (disk) + mistake; query profile; `tf-uniform`, `tf-serverless`, `mcq-spill`, `flash-tabs`. `concept-shuffle` now builds on `how-spark-runs`. `mcq-skew` now quotes sample Q1 verbatim (incl. option D wording). | none |
| `spark-tuning-basics` (R) | 20 | Added: where configs are set (`spark.conf.set`/`SET` vs compute Spark config; memory only at compute level / via instance type) + example; `default.parallelism` split out (RDD, = cores); AQE concept, static-vs-adaptive compare, AQE features with Databricks numbers (64 MB advisory, 30 MB runtime broadcast, 5× / 256 MB skew); `tf-aqe-broadcast`; serverless config allow-list (`auto` default); Photon card; `mcq-serverless-conf`. Fixed: 200 default is classic-only; `auto` on serverless. | none |
| `caching` (N) | 19 | Disk cache vs Spark cache (analogy, compare); disk cache detail (formerly Delta/DBIO cache, auto, SSD, never stale); `CACHE SELECT` (ignored on SQL warehouses/DBR 14.2+); `cache()`/`persist()` lazy + storage levels + example; `CACHE [LAZY] TABLE … [AS query]` eager, MEMORY_AND_DISK; UNCACHE / CLEAR CACHE / REFRESH TABLE / REFRESH path / REFRESH FUNCTION + sequence example; `mcq-refresh` (transcript exam tip); when caching hurts + mistake; serverless/SQL warehouse limits; `mcq-which-cache`. | n/a |
| `monitoring-jobs` (R) | 20 | Added: matrix view (colours, hover), Jobs & Pipelines → Runs (60 days, filters, Top 5 error types), drill-down flow, run/task status list incl. Succeeded with failures (leaf tasks), Upstream failed vs Excluded; repair-run detail (current settings, param override, ≥2 tasks); Diagnose error (Genie Code / Databricks Assistant); `system.lakeflow.*` (395 days, + `system.billing.usage`) + failure-rate SQL; pipeline `event_log()` + Query History / `system.query.history`; `tf-succeeded-with-failures`, `mcq-repair`, `mcq-failure-rates`, `flash-where`. `mcq-monitoring` distractors made plausible. | none |
| `liquid-clustering` (R) | 21 | Added: data skipping (min/max/null stats, first 32 cols, properties, PO beyond 32) + compare diagram; partitioning guidance (<1 TB don't, ≥1 GB/partition, low cardinality); ZORDER (high cardinality, ≤~4, not incremental, incompatible with LC); cardinality mistake (fixes the instructor's garble); LC up to 4 keys, any cardinality, all new tables incl. ST/MV; legacy-vs-LC compare; OPTIMIZE incremental, `OPTIMIZE FULL`, cluster-on-write threshold, autotuned file size (256 MB–1 GB vs "~1 GB"); `CLUSTER BY NONE`; `CLUSTER BY AUTO` requirements; PO operations, managed-only, default on, ENABLE/DISABLE/INHERIT, serverless billing, history table; `tf-po-external`, `mcq-layout`, `flash-cardinality`. | none |
| `cluster-troubleshooting` (R) | 20 | Added: compute page tabs (event log, driver logs, metrics, libraries, Spark UI); termination codes by category; Azure vCPU-family quota scenario + `mcq-startup`; init scripts (every node, non-zero exit, logs path, storage, none on serverless); compute policies rejecting configs + pools/serverless for slow starts; library sources (PyPI, Maven, CRAN, workspace files, volumes; DBFS root deprecated DBR 15.1+); `%pip` + `restartPython()` example + `tf-restartpython` + `mcq-library`; import precedence; restart vs terminate (30-day deletion unless pinned). | none |

## 2. Glossary candidates

- **Spark UI** — Spark's web interface listing every job, stage and task with timings and data volumes; on Databricks available on classic compute only. Introduced in `spark-ui-bottlenecks`.
- **Query profile** — Databricks' per-query operator graph with time, rows, memory and pruning metrics; the diagnostic tool for SQL warehouses and serverless. `spark-ui-bottlenecks`. Source: https://docs.databricks.com/aws/en/sql/user/queries/query-profile
- **Adaptive Query Execution (AQE)** (alias AQE) — Spark's runtime re-optimizer that re-plans at shuffle boundaries using actual sizes (coalesce, runtime broadcast, skew split); on by default. `spark-tuning-basics` (also defined in passing in `spark-ui-bottlenecks`). Source: https://docs.databricks.com/aws/en/optimizations/aqe
- **Disk cache** (aliases: Delta cache, DBIO cache) — automatic copies of remote Parquet/Delta files on workers' local SSDs, invalidated when files change. `caching`. Source: https://docs.databricks.com/aws/en/optimizations/disk-cache
- **Spark cache** — explicit, lazily filled cache of DataFrame/query results (`cache()`, `persist()`, `CACHE TABLE`) in executor memory/disk; does not track source changes. `caching`.
- **Repair run** — rerun of only the unsuccessful tasks of a job run and their dependents, with current job settings. `monitoring-jobs`.
- **Matrix view** — Lakeflow Jobs run grid (runs × tasks coloured by status). `monitoring-jobs`.
- **System tables** — Databricks-managed read-only tables in the `system` catalog (e.g. `system.lakeflow.*`, `system.billing.usage`). Taught for jobs in `monitoring-jobs`; Module 7's `lineage-audit-sharing` may be the better `introducedIn`.
- **Genie Code** (alias Databricks Assistant) — Databricks' in-workspace AI assistant; "Diagnose error" on failed cells and job runs. Mentioned in `monitoring-jobs` (properly introduced in `workspace-notebooks` if that lesson defines it). Source: https://docs.databricks.com/aws/en/genie-code/
- **Data skipping** — Delta's use of per-file min/max/null statistics (first 32 columns by default) to avoid reading files. `liquid-clustering`. Source: https://docs.databricks.com/aws/en/delta/data-skipping
- **Liquid Clustering** (existing?) — `CLUSTER BY`, up to 4 keys; `liquid-clustering`. **Automatic liquid clustering** (`CLUSTER BY AUTO`) — keys chosen from query history; UC managed + PO. `liquid-clustering`.
- **Predictive optimization** — automatic OPTIMIZE/VACUUM/ANALYZE on UC managed tables, on by default. `liquid-clustering`. Source: https://docs.databricks.com/aws/en/optimizations/predictive-optimization
- **Z-ordering / ZORDER BY** — legacy multi-column co-location via OPTIMIZE; `liquid-clustering` (also `delta-history-maintenance` if it teaches it first).
- **Photon** — taught in `cluster-configuration`; recapped in `spark-tuning-basics` (don't set `introducedIn` here).
- **Init script** — shell script run on every node of classic compute at startup. `cluster-troubleshooting`.
- **Compute policy**, **instance pool** — recapped in `cluster-troubleshooting`; introduce in `cluster-configuration`.
- **Notebook-scoped library** / **compute-scoped library** — `cluster-troubleshooting`.

## 3. Transcript items deliberately left out / changed

- "OPTIMIZE targets ~1 GB" (part 4): taught as autotuned 256 MB–1 GB, with "~1 GB" named as the older figure.
- Instructor's cardinality explanation (part 4, garbled): replaced with the correct rule plus a mistake card.
- "Run OPTIMIZE on a separate job/cluster, compute-optimized instances, schedule daily/weekly" (part 4): replaced by predictive optimization; not taught as practice.
- ZORDER "max 4 columns": taught as guidance ("loses effect beyond about four"), not a hard limit.
- `CACHE TABLE` slide labelled "CREATE TABLE" (part 5): taught with the correct name.
- `REFRESH "dbfs:/path"` example: taught as `REFRESH 'path'` without DBFS (DBFS legacy).
- Photon details (part 6: "replaces sort-merge joins with hash joins", 9.1 LTS default): only the exam-relevant summary kept in `spark-tuning-basics`; full treatment belongs to `cluster-configuration`.
- Pools: recapped briefly (startup speed, no DBU while idle, serverless preferred); full treatment in `cluster-configuration`.
- Pipeline event-log internals (event types, expectations) kept to one card; full treatment in `pipelines-in-practice`.
- Cluster-library install lab ("never asked on the exam"): covered conceptually, not as a walkthrough.
- Specific lab costs ($/DBU): not exam facts, omitted.

## 4. Unverified facts and handling

- Spark UI Summary Metrics quantile column names (min/25th/median/75th/max) come from the standard Spark UI; the Databricks 75th-percentile skew rule is verified. Kept.
- "Databricks Assistant" → "Genie Code": docs use Genie Code but never say "formerly Databricks Assistant". Phrased as "documented today as Genie Code; older material and the exam call it the Databricks Assistant".
- `df.cache()` default storage level: not stated precisely (PySpark versions differ); described as "keeps what fits in memory and the rest on disk". `CACHE TABLE` default MEMORY_AND_DISK is verified.
- `spark.default.parallelism` = total cores (Apache docs, flagged ❓ in verify file): taught as the default.
- Static `spark.sql.autoBroadcastJoinThreshold` = 10 MB (OSS default, ❓ in verify file): kept; long-stable.
- Rough partition-size target ("a few hundred MB at most, at least as many partitions as cores") is a rule of thumb, stated as such.
- Executor/driver memory "derived from the instance type on Databricks": general knowledge, not re-fetched; phrased softly.
- Init script storage recommendation (workspace files / volumes) is from general docs knowledge, not re-fetched.
- New verified facts are appended to `verify-jobs-cicd-optimization.md` under "## Added by optimization author".
