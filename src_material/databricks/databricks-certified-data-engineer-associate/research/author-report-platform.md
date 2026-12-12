# Author report — Module 1 `platform`

Date: 2026-12-12. Checks run: `npm run typecheck` passes, and `npm run validate` reports "✓ Content is valid" (no warnings). ESLint is clean on all eight files. `how-spark-runs` was not touched.

**Side effect:** I ran `npm run glossary` to check term coverage, and it regenerated `docs/GLOSSARY.md`. There are no ⚠️ or ❌ entries for this certification. I tried to revert the regenerated file, but the permission system blocked it, so it is left modified for the lead author to keep or regenerate.

## 1. Per lesson

| Lesson | Cards | Status |
|---|---|---|
| `what-is-databricks` | 19 (was 13) | revised |
| `how-spark-runs` | — | untouched (reference) |
| `lakehouse-foundations` | 21 (was 11) | revised |
| `delta-history-maintenance` | 20 | new |
| `unity-catalog-objects` | 20 | new |
| `lakeflow-overview` | 14 (unchanged) | accuracy pass |
| `compute-choices` | 15 (was 10) | revised |
| `cluster-configuration` | 19 | new |
| `workspace-notebooks` | 17 | new |

**Removed card ids: none.**

### `what-is-databricks`
- **New cards:**
  - `concept-founders`: Spark, Delta Lake and MLflow, all open source
  - `concept-account-workspace` and `diagram-account`: account console, several workspaces, a metastore per region
  - `concept-ui-tour`: Workspace / Catalog / Jobs & Pipelines / Compute / SQL; the SQL editor needs a warehouse
  - `concept-budgets`: usage dashboard and `system.billing.usage`; budgets alert only
  - `tf-budget`
- **Rewritten:**
  - `concept-databricks` covers the three clouds and Azure Databricks as first-party.
  - `concept-dbu` covers rates by workload and classic vs serverless billing.
  - `concept-dip` notes the rename to "Data + AI Platform".
  - `mistake-database` and `diagram-shape` now acknowledge serverless and default storage.
- The closing line points to `how-spark-runs`.

### `lakehouse-foundations`
- **New cards:**
  - `diagram-lake-warehouse` (compare) and `concept-swamp`
  - `concept-acid`: the bank transfer and the four letters
  - `concept-transaction-scope` and `example-acid`: ACID per statement and per table by default; multi-statement `BEGIN ATOMIC` / `BEGIN TRANSACTION` on UC managed tables with catalog commits; the "not enabled for this workspace" error
  - `tf-acid`
  - `concept-open-formats`: Delta and Iceberg
  - `concept-planes`: control plane vs classic vs serverless compute plane
  - `concept-medallion`: a pointer to module 3
  - `mcq-planes`
- **Rewritten:**
  - `concept-delta` explains the commit mechanics.
  - `concept-timetravel` and `example-timetravel` are shortened to an intro, because depth moved to the next lesson.
  - `diagram-architecture` now shows both compute planes and mentions the old "data plane" term.
- Sample Q2 (`mcq-platform`) is kept.

### `delta-history-maintenance` (new)
- **History and time travel:**
  - Versions and removed files; a checkpoint mentioned without the interval number
  - `DESCRIBE HISTORY` (columns, `LIMIT`) and `DESCRIBE DETAIL`
  - Exactly two time-travel forms, plus `@v` and `versionAsOf`
  - RESTORE writes a new version and needs MODIFY
- **Retention and VACUUM:**
  - Retention of 30 days for the log vs 7 days for files, and DBR 18 / UC blocking beyond file retention
  - VACUUM: threshold, `DRY RUN`, `RETAIN n HOURS`, safety check, `LITE`, and predictive optimization
- **Layout and maintenance:**
  - The small-file problem; OPTIMIZE bin-packing with autotuned target size ("~1 GB" framed as older material)
  - ZORDER: data skipping, high cardinality, ≤ ~4 columns, not with liquid clustering
  - Deletion vectors
  - CONVERT TO DELTA, FSCK REPAIR TABLE, REORG … APPLY (PURGE), GENERATE
- **Checks:** 3 MCQs (RESTORE syntax, ZORDER choice, FSCK), one T/F (VACUUM vs time travel), one flashcard.

### `unity-catalog-objects` (new)
- **The hierarchy, top down:**
  - Metastore: one per region, `current_metastore()`
  - Catalog types: standard / foreign / shared
  - Schema = database
  - Tables: managed / external / foreign, plus ST/MV
  - Five view types
  - Volumes, with an example
  - Functions and models
- **Storage access:** storage credential vs external location (compare diagram, no overlap).
- **Name resolution:** default/workspace catalog, `USE`, `hive_metastore` and its error (the hook), workspace-catalog binding.
- **Finding things:** the DESCRIBE/SHOW family and `information_schema`.
- **Legacy:** a mistake card on DBFS mounts.
- **Checks:** 2 MCQs (DESCRIBE EXTERNAL LOCATION, which the instructor got on the exam; volume choice) and a T/F on CREATE DATABASE.

### `lakeflow-overview` (light)
- `concept-connect` now gives the managed connector behaviour (streaming tables, full then incremental load). It describes "standard connectors" as the exam guide's term for Auto Loader / COPY INTO / Structured Streaming.
- `mistake-names` now lists four names: DLT → Lakeflow Declarative Pipelines → Lakeflow Spark Declarative Pipelines → Lakeflow pipelines.
- `concept-jobs` adds the former name "Databricks Jobs".

### `compute-choices`
- **New cards:**
  - `diagram-menu` (layers)
  - `concept-serverless`: versionless runtime, environment version, performance modes
  - `concept-serverless-limits`: Python/SQL only, no RDD, configs, no pools/policies/init scripts, `availableNow` only, no Spark UI / CACHE TABLE / global temp views
  - `diagram-warehouse-types`: classic / pro / serverless
  - `mcq-serverless-limit`
- **Rewritten:**
  - `concept-warehouse`: SQL only, the SQL editor needs a warehouse, scales out by clusters
  - `concept-cost`: rates by workload; classic has two meters, serverless one
  - Former names: interactive cluster, automated cluster, SQL endpoint
- Sample Q4 (`mcq-compute`) is kept. The closing line points to `cluster-configuration`.

### `cluster-configuration` (new)
- **Topology:** driver and workers; single node.
- **Software:** DBR, LTS and ML runtime.
- **Access modes:** Standard / Dedicated / Auto / legacy no-isolation, with a compare diagram.
- **Guardrails:** compute policies (four defaults, Personal open to all, Unrestricted entitlement).
- **Sizing and cost:** autoscaling, auto-termination (10–10,000 min), Photon (higher DBU rate, no help for UDFs), pools (no DBUs while idle), spot (driver stays on-demand).
- **Lifecycle and access:** restart vs terminate vs delete (30-day auto-delete, pin), and cluster permissions (Can Attach To / Can Restart / Can Manage).
- **Checks:** 2 MCQs (access mode, policy), a T/F on pools, and a flashcard.

### `workspace-notebooks` (new)
- **Notebooks and magic commands:**
  - Notebooks: languages, attaching compute, `display()`, the Schedule button
  - All magic commands (`%sh` runs on the driver only)
  - Variables don't cross languages (`_sqldf`)
- **Running and utilities:**
  - `%run` vs `dbutils.notebook.run`, with a T/F
  - `dbutils` (fs / widgets / secrets / notebook / jobs.taskValues / library)
  - `%fs` vs `dbutils.fs`, with an example
- **Files, history and tools:**
  - Workspace files vs volumes
  - Version history ≠ Git
  - SQL editor (row limit, catalog dropdown)
  - Genie Code (formerly Databricks Assistant): Diagnose error, Quick Fix, accept/reject
  - Databricks Connect and the VS Code extension
- **Checks:** 2 MCQs (`%run`, `%sh` on the driver).
- The closing line points to Module 2.

## 2. Glossary candidates

| Term | Aliases | Definition | Introduced in | Source (if volatile) |
|---|---|---|---|---|
| Unity Catalog metastore | metastore | UC's top-level, account-level container for metadata and permissions; one per region; workspaces attach to it. | unity-catalog-objects | https://docs.databricks.com/aws/en/data-governance/unity-catalog/ |
| volume | Unity Catalog volume | UC object governing non-tabular files at `/Volumes/catalog/schema/volume/…`; managed or external. | unity-catalog-objects | https://docs.databricks.com/aws/en/volumes/ |
| storage credential | — | UC object wrapping a cloud identity (IAM role, managed identity) allowed to access storage. | unity-catalog-objects | |
| external location | — | UC object pairing a cloud storage path with a storage credential; privileges such as READ FILES are granted on it; paths can't overlap. | unity-catalog-objects | |
| account console | — | The account-level admin UI: identities, billing, budgets, workspaces, metastores. | what-is-databricks | |
| Databricks Runtime | DBR, LTS | The versioned software set (Spark, libraries, Databricks optimizations) on classic compute; LTS = long-term support. | cluster-configuration | |
| access mode | Standard (formerly Shared), Dedicated (formerly Single user) | Cluster setting deciding who can share compute and which APIs are allowed. | cluster-configuration | verify-platform-governance §1 |
| compute policy | cluster policy | Admin-defined rules that fix or limit fields on the create-compute form; Personal Compute is available to all by default. | cluster-configuration | https://docs.databricks.com/aws/en/admin/clusters/policy-families |
| instance pool | pool | Idle, ready-to-use cloud instances that speed cluster start; no DBUs while idle. | cluster-configuration | |
| Lakeguard | — | Databricks' user-isolation layer that lets Standard access mode safely share compute. | cluster-configuration | |
| serverless compute | — | Compute run in Databricks' account for notebooks, jobs and pipelines; versionless, no configuration, DBUs only. | compute-choices | |
| control plane / compute plane | data plane (old), classic compute plane, serverless compute plane | Management services vs where data is processed (customer account for classic, Databricks' account for serverless). | lakehouse-foundations | |
| time travel | VERSION AS OF, TIMESTAMP AS OF | Reading or restoring an earlier Delta table version. | delta-history-maintenance | |
| VACUUM | — | Deletes unreferenced Delta data files older than the retention threshold (default 7 days); limits time travel. | delta-history-maintenance | |
| deletion vectors | — | Delta feature marking rows deleted in a side file instead of rewriting data files. | delta-history-maintenance | verify-ingestion §5 |
| magic command | `%run`, `%sh`, `%fs` | `%` keyword on a notebook cell's first line changing how that cell runs. | workspace-notebooks | |
| dbutils | Databricks Utilities | Pre-loaded notebook object for files, widgets, secrets, notebook runs, task values. | workspace-notebooks | |
| Databricks Connect | — | Client library built on Spark Connect that runs Spark code from a local IDE on Databricks compute. | workspace-notebooks | https://docs.databricks.com/aws/en/dev-tools/databricks-connect/ |
| Genie Code | **Databricks Assistant** (former name) | Built-in AI coding assistant: generate, Diagnose error, Quick Fix. **The existing glossary term "Databricks Assistant" should get "Genie Code" as current name / alias.** | workspace-notebooks | https://docs.databricks.com/aws/en/resources/product-name-changes |
| workspace catalog | default catalog | Auto-created catalog (named after the workspace) that is the default on new workspaces. | unity-catalog-objects | verify-platform-governance §8 |
| hive_metastore | Hive metastore | Legacy per-workspace catalog for pre-UC tables; deprecated. | unity-catalog-objects | |

**Notes for existing glossary terms:**
- **Delta Sharing:** renamed **OpenSharing**. The lesson says "Delta Sharing (renamed OpenSharing in 2026)".
- **Data Intelligence Platform:** the docs' current name is **Data + AI Platform**.
- **Photon:** former name Delta Engine.

## 3. Transcript items deliberately left out
- **Not exam content:**
  - The generic data-fundamentals section (Azure-derived)
  - Exam logistics
  - Signup and marketplace labs, Azure workspace tiers
  - Community/Free Edition
- **Unverified or wrong:**
  - DSUs (not a documented billing unit)
  - "12 DBU/h starter warehouse" and "$1/DBU" (lab-specific numbers)
  - "No case where you wouldn't want Photon" (wrong; the course teaches the higher DBU rate and UDF limits)
  - "Views are stored in memory" (wrong)
- **Not a fixed default:** a fixed "1 GB" OPTIMIZE target. It is taught as autotuned, approaching 1 GB.
- **Corrected rather than taught as stated:**
  - Instructor's garbled cardinality explanation: taught correctly instead.
  - The "Personal = single node / Shared = multi-node" framing: taught as compute policies.
- **Deferred to the module that owns them:**
  - Cluster libraries from PyPI/Maven: `cluster-troubleshooting`, module 6.
  - Init scripts: only mentioned (`%sh` vs init scripts, serverless limits).
  - `CACHE SELECT`: the caching lesson.
  - Repos vs native versioning table: `git-folders`.
  - Constraints, identity and column defaults: `delta-writes-merge` / `bronze-to-silver`.
  - Session variables (`DECLARE`/`SET VARIABLE`): `sql-and-pyspark-together`.
- **Not exam-relevant:** `DESCRIBE PROCEDURE`, `QUERY`, `CONNECTION`, `PROVIDER`, `RECIPIENT`, `SHARE`. `DESCRIBE CREDENTIAL` appears only in a diagram item.
- **Outdated:** the "two environments (workspace vs SQL Analytics)" framing.
- **Kept out of lessons, reported here only:** Azure Databricks retiring its Standard tier.

## 4. Facts verified or not
- **Added to the verify files** under "Added by platform author", with URLs:
  - `verify-ingestion-delta-pipelines.md`: CONVERT TO DELTA, FSCK, REORG, GENERATE, multi-statement transactions
  - `verify-platform-governance.md`: product renames, budgets, default policies, magic commands, `%run` vs `dbutils.notebook.run`, Databricks Connect, Genie Code, DESCRIBE EXTERNAL LOCATION, volumes
- **Multi-statement transactions:** GA vs Preview is not stated in the docs. The lesson avoids a status label and frames them as "newer, opt-in, UC managed tables with catalog commits".
- **Auto-termination default** is unverified (historically 120 min). The lesson gives only the 10–10,000 range.
- **Checkpoint interval** is not stated as a number.
- **Deletion vectors** are taught as "most workspaces enable for new tables automatically", per the verify guidance.
- **Not separately verified (stated from general knowledge, low volatility):**
  - Cluster permission names (Can Attach To / Can Restart / Can Manage)
  - SQL warehouse T-shirt sizes (2X-Small … 4X-Large)
  - `dbutils.secrets` output shown as `[REDACTED]`
  - Spot behaviour (task re-run on reclaimed workers)
  - Founders created Spark at UC Berkeley
- **`DESCRIBE VOLUME` output** ("type and storage location") comes from the transcript and was not doc-checked.
- **Workspaces auto-enabled for UC "since late 2023"** paraphrases the verify file's Nov 8, 2023.
