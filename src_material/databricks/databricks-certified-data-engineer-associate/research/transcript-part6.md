# Transcript notes — part 6 (lines 536–639)

## Topics covered (in order)
- Lab (end): creating a Unity Catalog external location + storage credential for an S3 bucket for Auto Loader ingestion, manually and via the AWS CloudFormation quickstart. The lab never works; the video ends unresolved.
- Delta Live Tables (DLT) overview: what it is, benefits, use cases
- DLT notebook libraries and targets
- DLT syntax: `LIVE` and `STREAM`
- DLT expectations and violation handling (`ON VIOLATION FAIL UPDATE` / `DROP ROW`)
- Change data capture: `APPLY CHANGES INTO`
- Error diagnostics in DLT pipelines
- DLT event log
- Databricks Jobs: cron scheduling, features
- Multi-task jobs and task dependencies
- Monitoring jobs and failure alerts
- Retry policy
- Email or notification alerts on job events; SQL alerts
- Debugging failed tasks: matrix view, repair or rerun of failed tasks, AI assistant
- Databricks SQL visualizations
- Scheduled dashboard refreshes
- Unity Catalog overview: components, catalog types (standard and foreign), default catalog, workspace-catalog binding
- Three-level namespace: `catalog.schema.table`
- Data lineage
- Unity Catalog table types: managed, external, foreign; Delta tables; streaming tables; materialized views; Hive metastore tables
- Views: standard, metric, materialized, temporary, dynamic
- Volumes: managed and external; path format
- Access control scope: workspace ACLs, account RBAC, Unity Catalog privileges
- Unity Catalog RBAC hierarchy
- Fine-grained access control: `GRANT` / `REVOKE`, key privileges, who can grant
- Service principals and their roles
- Isolating business units with separate catalogs
- Unity Catalog best practices: catalogs, workspaces, and groups per environment or business unit
- Databricks Connect: overview, plus a lab with the VS Code extension
- Unity Catalog metastore
- Databricks pools
- Photon: overview, plus a lab showing where the checkbox is

## Knowledge inventory

### External locations and storage credentials (S3), from the lab narrative
- Unity Catalog → Catalog Explorer → **External data** has two tabs: **External locations** and **Credentials** (storage credentials).
- A storage credential authorizes reading from a cloud path. An external location pairs a cloud path (`s3://bucket/path`) with a storage credential.
- Databricks docs list three options for creating an S3 external location. The doc the instructor followed calls **option 1, the AWS CloudFormation template quickstart, the "recommended approach"**. This quickstart creates the storage credential for you, plus an IAM role (an "S3 data access role"), and can create the bucket. It needs a **personal access token** pasted into the CloudFormation stack parameters. (The instructor had already done the IAM and credential setup by hand before he discovered this.)
- SQL form, dictated with the optional parts in square brackets. The square-bracket parts are optional in the docs; pasting them literally causes a syntax error.
```sql
CREATE EXTERNAL LOCATION [IF NOT EXISTS] my_s3_bucket
  URL 's3://<bucket>/<path>'
  WITH (STORAGE CREDENTIAL <storage_credential_name>)
  [COMMENT 'access to our S3 bucket'];
```
- Error: **overlapping external locations are not allowed**. You cannot create a location whose URL overlaps an existing external location's path. He fixed it by deleting the earlier location.
- `LIST 'my_s3_bucket'` (unquoted) gave "operation not allowed: list with resource type". With quotes, `LIST` gave "Public DBFS root is disabled. Access denied on path". An AI suggestion to "mount your S3 bucket to DBFS" with access keys was dismissed as the wrong approach.
- External location **Permissions** tab: he granted "all account users" ALL PRIVILEGES and MANAGE. He also granted permissions on the storage credential.
- External location **Browse** shows the bucket's files and confirms the connection works. The location shows "All workspaces have access" and read/write/list/delete capability checks.
- **Add data → Create table from S3** (UI) was also tried. It listed the files but failed on preview with "cannot read files when the input path does not exist".
- **Audit logs** live in the system table `system.access.audit`. Example:
```sql
SELECT * FROM system.access.audit ORDER BY event_time DESC LIMIT 100;
```
  It shows actions such as token login, list credentials, list volumes, and list tables.
- He checked whether the trial or Free Edition limits caused the failure. The trial forces serverless compute, and its documented limitation is that you **must use Unity Catalog to connect external data sources**. He found nothing linking the failure to serverless.
- Recommended ways to load files: a **Unity Catalog volume** (recommended) or a **Unity Catalog external location**.

### Delta Live Tables (DLT), presented under the old name
- Definition: a **declarative framework** in Databricks that simplifies building **batch and streaming ETL pipelines**, with built-in data quality, orchestration, and monitoring.
- Key benefits:
  - one pipeline model for both batch and streaming
  - declarative syntax: a few lines of SQL or Python
  - automated orchestration and error recovery
  - built-in data quality checks through **expectations**
  - incremental processing and **CDC** support
  - **serverless compute** for cost efficiency
  - visual monitoring and lineage tracking
- Use cases: declarative ETL, change data capture, real-time streaming and ingestion, SQL-based pipelines with automated scaling.
- The slide example used a `CREATE OR REFRESH LIVE TABLE ... AS SELECT ...` statement.

### Notebook libraries and targets
- A pipeline is defined by **notebook libraries**, which hold the transformation code, and a **target**, which is where the output data is stored.
- Notebook libraries define logic with DLT SQL or Python.
- The target specifies the **catalog and schema** where output tables are saved.
- DLT **manages execution order automatically from the dependencies** between datasets. You do not order the steps yourself.

### DLT syntax: LIVE and STREAM
- `LIVE` defines managed tables. It tells DLT to manage the table or view lifecycle, and it is also the prefix for referencing other datasets in the pipeline.
- `STREAM(...)` reads from streaming inputs. It "treats the source as streaming even if it is batch-capable".
```sql
CREATE OR REFRESH LIVE TABLE clean_orders AS
SELECT * FROM LIVE.raw_orders;

CREATE OR REFRESH STREAMING LIVE TABLE orders_stream AS
SELECT * FROM STREAM(LIVE.raw_orders);
```

### Expectations and violations
- **Expectations** are data constraints that validate incoming data. You control what happens to failing rows with the **`ON VIOLATION`** clause.
- `ON VIOLATION FAIL UPDATE` **stops the pipeline (the update)** if any row violates the expectation. Use it when bad data must halt processing, for example a missing required field.
- `ON VIOLATION DROP ROW` skips only the invalid rows, and the rest of the pipeline continues. Use it when it is acceptable to skip bad records.
- With no `ON VIOLATION` clause, the default is to keep the row and record the violation in metrics. The instructor did not state this; it is added from general knowledge.
```sql
CONSTRAINT valid_location EXPECT (location IS NOT NULL) ON VIOLATION FAIL UPDATE
```

### Change data capture: APPLY CHANGES INTO
- CDC tracks inserts, updates, and deletes in source data and reflects them in a target table **without reprocessing everything**. This avoids full refreshes, lowers cost and latency, and keeps warehouse and analytics tables current.
- Command: **`APPLY CHANGES INTO`**. Requirements:
  - the source must include a **change-type column**
  - the target is a Delta table, where the changes are applied
  - a **primary key** (`KEYS`) matches rows in the target
- Semantics:
  - an insert is added to the target
  - an update matches on the key and updates the row
  - a delete matches on the key and removes the row *if configured* (`APPLY AS DELETE WHEN ...`)
- Keeping a table of individual changes is useful in OLAP or analytical systems.
```sql
APPLY CHANGES INTO LIVE.target
FROM STREAM(LIVE.source)
KEYS (id)
APPLY AS DELETE WHEN operation = 'DELETE'
SEQUENCE BY sequence_num;
```
  (The slide showed `APPLY CHANGES INTO target FROM source stream`. The `KEYS`, `SEQUENCE BY`, and `APPLY AS DELETE` lines are reconstructed.)

### Error diagnostics in pipelines
- Built-in diagnostics. When a pipeline fails, it identifies:
  - which notebook or transformation failed
  - the specific error message
  - the failing line of code
  - the pipeline stage and table name
- This lets you debug broken ETL stages without manually tracing notebook dependencies.

### DLT event log
- Tracks pipeline progress, diagnoses failures, and supports reliability.
- Records **state changes**: initialization, updates, failures.
- Helps debug by identifying which notebook or table caused a failure.
- Contains metrics, **schema changes**, and job duration.
- Supports **auditing data lineage**, tracing dependencies across tables.
- In the UI, it is an event log tab with a filter.

### Databricks Jobs: scheduling
- Jobs automate and schedule workflows (notebooks, pipelines, scripts) using **cron expressions**.
- Cron is a time-based syntax for recurring tasks. Its fields are minute, hour, day of month, month, day of week.
- Example, daily at 2:30 AM: `30 2 * * *`.
  - Databricks actually uses **Quartz cron**, which adds a seconds field: `0 30 2 * * ?`. The instructor did not mention this.
- Job features:
  - schedule with cron
  - **chain tasks with dependencies**
  - **pass parameters into notebooks**
  - monitor job history and outputs
  - run tasks of many types: notebooks, DLT pipelines, JARs, scripts

### Multi-task jobs
- Each task can depend on the successful completion of predecessor tasks. Uses: ETL, ML training, staged workflows.
- **Dependent tasks do not run if a predecessor fails.**
- Tasks pass outputs using **task parameters** (task values).
- Example DAG: Task 1 has no dependencies and runs first. Tasks 2 and 3 wait for Task 1. Task 4 runs only after Tasks 2 and 3 both succeed (fan-out, fan-in).

### Monitoring jobs and failure alerts
- Built-in tools to track execution, diagnose issues, and alert on **failures or delays**.
- Includes a visual job status board, run history, failure alerts, filter and search, and multi-task tracking.
- The UI groups **Jobs and Pipelines** together in the left nav ("Workflows" in the screenshot). The recent-runs list sits on the right.

### Retry policy
- Automatically reruns failed tasks, with delays between attempts.
- **Default: for most configurations, a task is NOT retried on failure.** The default depends on job configuration.
- **Serverless jobs auto-optimize retries by default.**
- Configure a policy with **Retries**: how many times, and when.
- The **retry interval is in milliseconds**, measured between the start of the failed run and the start of the retry.
- **If you configure both timeouts and retries, the timeout applies to each retry attempt.**

### Job notifications and alerts
- Notifications can fire on **start, success, failure, or duration exceeding a threshold** ("took longer than expected").
- They go to **one or more email addresses or third-party destinations** (webhooks, Slack, and so on).
- A notification shows attempt count, state (for example Failed), and duration.
- **SQL alerts** (Databricks SQL): run a query against a metric, define a trigger condition, set a schedule, and send to email or webhooks. They can optionally **notify when the condition returns to normal**.

### Debugging failed tasks
- When a job fails, you can fix it and **rerun only the failed parts** instead of starting over. This is the **"Repair run"** feature, though the instructor did not name it.
- The job runs **matrix view** (a grid of runs by tasks) shows, on hover:
  - the error message
  - start and end time
  - cluster info
  - logs and output
- The Databricks AI assistant can help diagnose errors. The instructor said "they want you to know it for the exam" but that he never got a question on it.

### Databricks SQL visualizations
- Built-in charting in Databricks SQL: line, pie, scatter, and more. You can customize axes, colors, and series.
- Charts can be saved and reused in dashboards, and they **auto-update with new query results**.
- Flow: run a query in the SQL editor, then on the results pane add a **Visualization**, then configure it.

### Scheduled dashboard refreshes
- A schedule refreshes a dashboard automatically so viewers see the latest data.
- Settings:
  - update frequency (for example every 4 hours) and start time
  - time zone
  - filter behavior: default filters or saved filters
- **Any SQL warehouse** can run the refresh.
- Users can optionally **subscribe to receive snapshots by email**.
- The **Add schedule** dialog holds the schedule name, timing, time zone, filters, and warehouse.

### Unity Catalog overview
- Unity Catalog is a **unified governance layer** for centrally managing access, auditing, lineage, and organization of data and AI assets **across workspaces and clouds**.
- Hierarchy: **Metastore → Catalog → Schema → tables / views / volumes / functions (including ML models)**.
- Components:
  - **Catalog**: groups assets by business unit or domain.
  - **Schema**: contains tables and views; "think of it as the database".
  - **Tables and views**: core structured assets. Tables hold tabular data; views are saved query results.
  - **Volumes**: hold unstructured or non-tabular files.
  - **Functions and ML models**: reusable logic and AI components.
  - **Lineage and audit logs**: track usage, access, and transformations.
- Catalog types:
  - **Standard catalog**: the normal kind.
  - **Foreign catalog**: used only with **Lakehouse Federation**. It **mirrors a database in an external data system**, enabling **read-only** queries on that system from your Databricks workspace.
- A **default catalog** is configured for each Unity Catalog-enabled workspace. Unqualified names resolve to it.
- To limit which workspaces can reach a catalog, use **workspace-catalog binding** ("workspace boundaries").

### Three-level namespace
- `catalog.schema.table`. For example, in `main.sales.customers`, `main` is the catalog (top-level container), `sales` is the schema (logical database), and `customers` is the table.
- **Each level supports its own permissions.** The naming follows standard SQL. Example: `SELECT * FROM main.sales.customers;`

### Data lineage
- Shows how data flows and transforms. It is **automatically captured for all queries** in Unity Catalog.
- Example graph: table → view → materialized view, possibly sourced from an external location.
- Captures **runtime lineage across all supported languages**.
- Supports **column-level lineage**.
- Visible across **all workspaces that share the same metastore**.
- View it in **Catalog Explorer**, or query it through **system tables** or the **REST API**.
- **Lineage data is retained for one year.**

### Table types in Unity Catalog
- There are three Databricks table types:
  - **Managed** (the default)
    - Created when you specify nothing else. Fully managed by Unity Catalog.
    - Always **Delta**, or Iceberg; managed Iceberg is newer and the instructor did not mention it.
    - Gets read/write support, **automatic performance optimization**, and **storage cost optimization**.
  - **External**, also called **unmanaged**
    - The data lives in your cloud storage (AWS, Azure, GCP) and is not managed by Databricks.
    - Supports several formats.
    - Read/write, but **no automatic performance or storage optimization**. You manage those yourself in the cloud.
  - **Foreign**
    - Data in external systems connected through **Lakehouse Federation**.
    - **Read-only.** No optimization is possible.
- Databricks supports **Delta Lake and Apache Iceberg** tables. Legacy **Hive tables** and "live tables" still exist for backwards compatibility. The instructor thinks they are unlikely on the exam.
- **Delta tables**: tables backed by Delta Lake.
  - They store data as a **directory of files in cloud object storage** and **register metadata in the metastore** within a catalog and schema.
  - **Delta is the default table format.** "Table" means Delta table unless stated otherwise.
  - **Databricks recommends fully qualified table names over file paths** when working with Delta tables.
  - Non-Delta tables **lack transactional guarantees and Delta's performance optimizations**.
- How the Delta backing differs by type:
  - **Managed** tables are always Delta-backed. This is the default and recommended choice.
  - **External** tables can be Delta-backed and support legacy patterns with external Delta Lake clients.
  - **Foreign** tables may be Delta-backed depending on the foreign catalog, but they have no Unity Catalog managed-table optimizations.
  - **Streaming tables** are Delta tables created by **Lakeflow Declarative Pipelines**. They include an **append or AUTO CDC INTO flow definition** for incremental processing.
  - **Materialized views** are Delta tables that **materialize a query's results** using managed flow logic. In the Lakeflow pipeline UI, a "dataset type" dropdown chooses between materialized view and streaming table.
  - **Hive metastore tables** are foreign tables in an external or federated Hive metastore, plus tables in the **legacy workspace Hive metastore**. Both managed and external HMS tables can be Delta-backed.

### Views
- A view is a **read-only object** holding the result of a query over one or more tables and views in the metastore.
- A view **stores only the query text**. Creating one processes or writes no data; only the query text is registered in the schema.
- Unlike **Spark DataFrames**, views can be queried from anywhere in Databricks, given permission.
- Types:
  - **Metric views**: reusable, centrally maintained business metrics available to all users in the workspace.
  - **Materialized views**: results are **incrementally calculated and updated**.
  - **Temporary views**: limited scope, **not persisted, and not registered** to a schema or catalog.
  - **Dynamic views**: provide **row- and column-level access control and data masking**.

### Volumes
- Volumes are logical storage in a cloud object storage location for **non-tabular datasets** (files).
- **Tables govern tabular data; volumes govern non-tabular data.**
- **Managed volume**: storage managed by Databricks/Unity Catalog. **External volume**: points at storage you manage in your cloud account.
- The path is the same from Spark, SQL, Python, and other languages: `/Volumes/<catalog>/<schema>/<volume>/<path>/<file>`
- Access via the `dbfs:` scheme is also supported, for example `dbfs:/Volumes/...`.

### Access control scope (know which system governs what)
| Level | Objects | System |
|---|---|---|
| Workspace | notebooks, SQL warehouses (also clusters, jobs, folders) | **ACLs** |
| Account | users, groups, service principals | **Account RBAC** |
| Data | catalogs, schemas, tables, views, and so on | **Unity Catalog privileges** |
- Account roles apply across all workspaces. Unity Catalog manages fine-grained permissions on data and AI assets.

### Unity Catalog RBAC hierarchy
- Catalog is the top-level container. Schema is a logical division inside it. Tables and views are the data assets.
- The instructor's analogy is Postgres: a database containing schemas. He calls the schema "the database".
- Access is assigned per layer with privileges like `USE`, `SELECT`, `MODIFY`. Permissions are modular across teams and environments.

### Fine-grained access control
- **Privileges flow downward** (are inherited): catalog → schema → table/view.
- Managed with **`GRANT` and `REVOKE`** on catalogs, schemas, tables, views, volumes, and functions.
- Key privileges: `SELECT`, `INSERT` (actually `MODIFY` in Unity Catalog), `UPDATE`, `DELETE`, `USE CATALOG`, `MANAGE`.
- **Who can grant:** metastore admins, object owners, and users with `MANAGE` on the object.
- Set through SQL or the **Catalog Explorer** UI.
```sql
GRANT SELECT ON TABLE main.sales.customers TO `analysts`;
REVOKE SELECT ON TABLE main.sales.customers FROM `analysts`;
```

### Service principals
- A service principal is a secure, **API-only identity** for automation and programmatic access. It is the right identity for running jobs and scripts without personal user credentials. GCP and Azure have the same concept.
- Roles:
  - **Account admin**: full management across workspaces and roles.
  - **Workspace admin**: assigns service principals to workspaces and manages workspace-level access.
  - **Service Principal Manager**: manages roles on a service principal. The creator or the account admin holds it.
  - **Service Principal User**: can **run jobs as the service principal**. The role must be assigned.
- Service principals can be added to groups, granted Unity Catalog access, and made admins.

### Isolating business units
- Create **separate catalogs per business unit** (finance, marketing, engineering) for logical segmentation, fine-grained access, and simpler auditing and governance.
```sql
CREATE CATALOG finance;
GRANT ALL PRIVILEGES ON CATALOG finance TO `finance_admins`;
```
- Each catalog's schemas and tables are accessible only to authorized users.

### Unity Catalog best practices
- **Catalog per environment** (dev / staging / prod) **or per business unit**.
- **Workspaces map to environments or teams** (dev-ws, staging-ws, prod-ws). One catalog can be bound to one or several workspaces.
- **Groups control access**: developers, testers, analysts, or BU-developers and BU-testers. Grant to groups, not individuals.

### Databricks Connect
- A **client library for Databricks Runtime** that connects IDEs, notebook servers, and custom applications to **Databricks compute**.
- The code is written locally and executes on a Databricks cluster or serverless compute.
- Supported IDEs: **VS Code, PyCharm, RStudio Desktop, IntelliJ**, notebook servers, and custom apps.
- Languages: **Python, R, Scala**.
- Built on open-source **Spark Connect**, a **decoupled client-server architecture** for Apache Spark. It allows remote connectivity to Spark clusters using the **DataFrame API**, with **unresolved logical plans as the protocol**.
- The **Databricks extension for VS Code includes Databricks Connect**.

### Unity Catalog metastore
- The metastore is the **top-level container for metadata** in Unity Catalog. It registers metadata about data and AI assets and the **permissions** governing them.
- **A workspace must have a Unity Catalog metastore attached to use Unity Catalog.**
- A metastore **lives in a specific region**. It can have a storage location, an S3 bucket for managed storage, and it has permissions.
- The instructor said the default catalog usually comes with the metastore. That wording is loose; see the suspect claims.

### Databricks pools
- A pool is a **set of idle, ready-to-use instances**.
- **If the workload supports serverless, Databricks recommends serverless over pools.**
- How pools work:
  - Clusters that draw nodes from a pool get **faster cluster start and autoscaling**.
  - If the pool has no idle instances, it **expands by allocating a new instance from the cloud provider**.
  - A released instance **returns to the pool** for other clusters to use.
  - **Only clusters attached to the pool** can use its idle instances.
- Billing: **the cloud provider's instance billing applies to idle instances, but Databricks DBU charges do NOT apply while instances sit idle in the pool.**

### Photon
- Photon is a high-performance, **Databricks-native vectorized query engine**. It runs SQL workloads and DataFrame API calls faster and **reduces total cost per workload**.
- Features:
  - SQL and DataFrame operations
  - accelerated queries, especially faster performance when data is repeatedly accessed
  - robust scan operations
  - **faster Delta and Parquet writes**
  - **replaces sort-merge joins with hash joins**
  - helps Spark SQL, DataFrames, feature engineering, GraphFrames, and XGBoost
- Defaults:
  - **Photon runs by default on SQL warehouses and on serverless compute for notebooks and workflows.**
  - **It is enabled by default on compute running Databricks Runtime 9.1 LTS and above.**
  - For classic clusters it is a checkbox in the create-compute form.
- Photon has limitations, but the instructor said they are not needed for the exam.

## Lab-derived facts
- **External location setup:**
  - The **AWS CloudFormation quickstart** is the recommended path. It creates the IAM role and storage credential automatically and needs a personal access token.
  - Doing it by hand and then running the quickstart leaves **two storage credentials**.
  - **Overlapping external location URLs are rejected.** Delete the conflicting location first.
  - Deleting an external location in Databricks does **not** tear down the AWS-side resources (IAM role, CloudFormation stack). Those need separate cleanup.
- **Doc syntax:** square brackets in the docs' SQL syntax mark optional clauses. Do not type them.
- **Error messages seen:**
  - `LIST` on a location name without quotes gave "operation not allowed".
  - `LIST` on a path gave "Public DBFS root is disabled. Access denied on path". The public DBFS root is disabled on newer and serverless workspaces.
- **Diagnostics that work:**
  - External location **Browse** proves connectivity and permissions independently of a SQL `LIST`.
  - **`system.access.audit`** is the audit log system table and can be queried with ordinary SQL.
- **Region:** the instructor's AWS console kept defaulting to Tokyo. He suspected a region mismatch between the bucket, the credential stack, and the workspace (us-west-2), but aligning them did **not** fix the issue.
- **Unresolved:** the lab was never fixed. He suspected serverless or Free Edition limits and pointed to **Unity Catalog volumes** as the likely intended route. A learner should take away "use a volume or an external location with Auto Loader", not this troubleshooting sequence.
- **Free or trial edition limits:**
  - serverless only
  - you must use Unity Catalog for external data
  - compute quota was at its maximum, so no additional compute could be created
- **Databricks Connect in VS Code:**
  1. Install the **Databricks extension**.
  2. Create a configuration with the **workspace URL as host**, without the trailing slash.
  3. Authenticate with **OAuth** (failed for him in the demo) or a **personal access token** (worked).
  4. Name the profile (for example `dev`).
  5. Create a project from a template ("default-python", which is a **Databricks Asset Bundle** template; the instructor did not name it). The project name allows only letters, numbers, and underscores. Options: include stub notebook, include stub Python package, use serverless.
  6. Select a cluster or **serverless** as the target.
- The **Run on Databricks** button runs the code remotely. The sample did `spark.read.table(...)` on the NYC taxi sample data and `.show(5)`, taking about 1m23s on serverless.
- **Running a file or notebook as a job** through the extension shows up in **Job Runs** in the workspace. Running a notebook this way executes each cell as a workflow run.
- **Photon checkbox:** in **Compute → Create compute**, "Photon acceleration" has a tooltip "Accelerates Apache Spark workloads, reducing your total cost per workload".

## Suspect or possibly outdated claims
- **"Delta Live Tables" and "DLT"** are old names. As of 2025–2026 the product is **Lakeflow Spark Declarative Pipelines** (Lakeflow Declarative Pipelines), part of Lakeflow. The instructor himself uses "Lakeflow declarative pipeline" in the table-types section, so the course mixes names.
- **`LIVE` keyword and `CREATE LIVE TABLE` / `STREAMING LIVE TABLE`** are legacy syntax.
  - Current SQL is `CREATE OR REFRESH MATERIALIZED VIEW` and `CREATE OR REFRESH STREAMING TABLE`, reading with `STREAM(table)` or `STREAM read_files(...)`.
  - The `LIVE.` schema prefix is no longer required under the default publishing mode.
  - Python moved from `import dlt` to `from pyspark import pipelines as dp`.
- **`APPLY CHANGES INTO`** has been superseded by **`AUTO CDC INTO`** (Python `create_auto_cdc_flow`). The instructor's own table-types section says "AUTO CDC INTO". The slide also omitted `SEQUENCE BY`, which is required for ordering.
- **"Source must include a change type column"** is imprecise. You need a sequencing column for `SEQUENCE BY` and, for deletes, a column checked by `APPLY AS DELETE WHEN`. There is no mandatory column named "change type".
- **`ON VIOLATION` options:** only `FAIL UPDATE` and `DROP ROW` were covered. The default (no clause) keeps the row and records it in metrics; this is exam-relevant and was not stated.
- **"Notebook libraries"** is outdated. Current pipelines use source files or folders (the Lakeflow Pipelines Editor) as well as notebooks. "Target" is now the default catalog and schema in pipeline settings.
- **"DLT event log tab"**: the event log still exists and can be queried with the `event_log()` table-valued function or published to a table. The UI naming has changed.
- **"Workflows"** in the left nav is the old name. The current name is **Lakeflow Jobs**, under "Jobs & Pipelines".
- **Cron:** the instructor described standard 5-field Unix cron. Databricks jobs use **Quartz cron syntax** (seconds first, `?` for day-of-week or day-of-month).
- **Rerunning failed tasks:** "Rerun only the failed parts" corresponds to **Repair run**, which the instructor did not name and which is exam-relevant.
- **Retry policy wording** is garbled ("service jobs" means serverless jobs). The retry interval is a minimum interval in milliseconds; his description of what it measures should be treated loosely.
- **"Privileges INSERT, UPDATE, DELETE"**: Unity Catalog has no separate INSERT, UPDATE, or DELETE privileges. Writes are covered by **`MODIFY`**. The real privileges include `SELECT`, `MODIFY`, `USE CATALOG`, `USE SCHEMA`, `CREATE TABLE`, `READ VOLUME`, `WRITE VOLUME`, `EXECUTE`, `MANAGE`, and `ALL PRIVILEGES`. Also, `USE CATALOG` and `USE SCHEMA` are both needed to reach a table, which the instructor did not emphasize.
- **"Schema contains tables or views; think of it as the database"**, then "catalog is like a database". The instructor contradicts himself. Use: a catalog is the top-level grouping (often environment or business unit), and a schema (also called a database) is inside it.
- **Metastore wording:** "Default catalog came with a metastore… almost always created when you create a catalog" is backwards and loose. One metastore per region is created first, usually automatically for new accounts. Catalogs are created inside it, and workspaces are attached to it.
- **Volumes and DBFS:** "You can also use DBFS" is loosely phrased. Volumes are reachable with `dbfs:/Volumes/...`, but **DBFS root and mounts are deprecated** in favour of volumes. The lab's AI suggestion to mount S3 to DBFS with access keys is legacy and not recommended.
- **Photon "replaces sort merge joins and hash joins"** is garbled. Photon prefers or replaces **sort-merge joins with hash joins**.
- **"XLG boost"** is transcript noise for **XGBoost**.
- **Photon default on 9.1 LTS+:** this is the docs wording. Photon is default-on for SQL warehouses and serverless, but on classic all-purpose and job compute it is a checkbox, often on by default in the UI.
- **Managed tables "always Delta"** is now slightly outdated. Unity Catalog also supports **managed Apache Iceberg tables**.
- **Hive metastore tables and "live tables"** are legacy, and the instructor says they are probably not on the exam. The exam does still test managed vs external and `DROP` behaviour (dropping a managed table deletes the data; dropping an external table keeps the files), which was **not** stated in this part.
- **Lineage retention of one year:** this matches the docs for lineage system tables, but it is version-specific and should be verified.
- **CloudFormation quickstart "recommended approach":** it was the recommended approach in the doc page he followed. Verify the current recommendation.
- **Databricks Connect R support:** current Databricks Connect is Python and Scala. R uses sparklyr with Databricks Connect. Treat "Python, R, Scala" with caution.
- **Lab failure:** the lab's failure is not explained. The instructor's guesses (serverless, Free Edition, region) are unverified. Likely causes are that `LIST` needs a path rather than a location name, and that the public DBFS root is disabled on serverless. Do not teach any of his guesses as fact.
