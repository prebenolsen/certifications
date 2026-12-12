# Verification: platform, compute and Unity Catalog governance

Verified against live docs on 2026-12-12 (exam guide version May 2026). AWS doc pages preferred.
Status: ✅ confirmed · ⚠️ changed vs common (2024-era) belief · ❓ could not verify

---

## Compute

### 1. Access modes (classic compute) ⚠️
- The current UI offers **Standard**, **Dedicated**, and **Auto**. **Auto is the default.** "Access mode selection is **Auto** by default." Auto resolves to Standard unless you pick an ML runtime, a GPU instance type, or a runtime below 14.3, in which case it uses Dedicated.
- **Standard** was formerly **Shared**. Multiple users share the compute and **Lakeguard** keeps them isolated. Databricks recommends it "unless your workload is dependent on one of the limitations."
  - Not supported: R, RDD APIs, `sc`/`sqlContext`/`spark.sparkContext` (Scala), Databricks Runtime ML, GPU, Hive UDFs, spark-submit tasks, and socket streaming sources. Cloud storage is reachable only through UC external locations. It runs Spark Connect.
- **Dedicated** was formerly **Single user**. It is assigned to one user **or one group** (group access is newer). Use it when Standard's limitations block you: ML runtime, RDDs, R, GPU.
- **No isolation shared** is legacy and not recommended. It appears as `NONE` in the API and system tables, and it is not Unity Catalog-capable. The workspace setting "Enforce User Isolation" blocks it.
- Credential passthrough is a legacy mode and "isn't supported on Databricks Runtime 20 and above."
- Sources: https://docs.databricks.com/aws/en/compute/configure · https://docs.databricks.com/aws/en/compute/access-mode-limitations · https://docs.databricks.com/aws/en/compute/simple-form · https://docs.databricks.com/aws/en/admin/workspace-settings/enforce-user-isolation · https://docs.databricks.com/aws/en/compute/group-access

### 2. Serverless compute ✅/⚠️
- **Workloads:** serverless compute covers **notebooks**, **Lakeflow Jobs**, and **Lakeflow pipelines**. **SQL warehouses** have their own serverless type, configured separately. "Serverless compute is available by default in most workspaces and does not require enablement" on UC-enabled workspaces.
- **It is versionless:** "Databricks automatically upgrades the serverless compute runtime." You choose an **environment version** (the client/library set, e.g. "Standard v5", `environment_version = "6"`) and a **base environment** (Standard / ML / AI / Custom). Jobs pin the version that was current when the job was created.
- **Limitations:**
  - **Languages:** no R. "Scala and R are not supported in notebooks." Scala JAR tasks do run in jobs. **Python and SQL only in notebooks.**
  - **APIs:** "Only Spark Connect APIs are supported. Spark RDD APIs are not supported."
  - **Spark configs:** "Most Apache Spark compute configurations" are unsupported; only a short allow-list works.
  - **Not supported:** compute-scoped init scripts and libraries (use environments or `%pip` instead), Maven coordinates, JARs in notebooks, compute policies, instance pools, and Databricks Container Services.
  - **Streaming triggers:** only `Trigger.AvailableNow()` and the deprecated `Trigger.Once()`.
  - **Caching:** `CACHE TABLE` and `df.checkpoint()` are unsupported. `df.cache()` works only on env v5+ with a preview enabled.
  - **Other:** no Spark UI, no global temp views, limited DBFS (use volumes). Maximum runtime is 7 days. ANSI mode is on by default, and the session time zone is UTC.
- **Performance modes (jobs/pipelines):**
  - **Performance optimized** is the default and starts in under about a minute.
  - **Standard** takes about 4–6 minutes to start and uses fewer DBUs at the same DBU price. It is set with `performance_target: STANDARD` and is meant for scheduled batch. It is not available for continuous pipelines, one-time runs/submit, or interactive notebooks.
- **Billing:** DBUs only. The VMs run in Databricks' account, and the infrastructure cost is bundled into the serverless DBU rate. Billing is per second with no idle charge. Usage appears in `system.billing.usage`, with a lag of up to 24 hours.
- Sources: https://docs.databricks.com/aws/en/compute/serverless/ · https://docs.databricks.com/aws/en/compute/serverless/limitations · https://docs.databricks.com/aws/en/compute/serverless/dependencies · https://docs.databricks.com/aws/en/compute/serverless/performance-modes · https://docs.databricks.com/aws/en/admin/system-tables/serverless-billing

### 3. SQL warehouse types ✅ (+ one new type)

| Type | Photon | Predictive IO | IWM | Startup | Compute runs in |
|---|---|---|---|---|---|
| **Serverless** | ✓ | ✓ | ✓ | "typically between 2 and 6 seconds" | Databricks account |
| **Pro** | ✓ | ✓ | ✗ | "typically about 4 minutes" | customer cloud account |
| **Classic** | ✓ | ✗ | ✗ | ~4 min, "entry-level performance" | customer cloud account |

- **New:** **Lakehouse Real-Time (Beta)** is a serverless type for sub-second, high-concurrency reads.
- **Defaults:** the UI defaults to **serverless** where supported, and to pro otherwise. The API defaults to classic.
- **Not deprecated:** neither pro nor classic is marked deprecated.
- Source: https://docs.databricks.com/aws/en/compute/sql-warehouse/warehouse-types

### 4. Cluster configuration
- **Autoscaling ✅:**
  - **Optimized autoscaling (Premium+)** goes from min to max "in at most 2 scaling events." It scales down after 150 s of underuse on all-purpose compute and 40 s on job compute.
  - **Standard autoscaling** starts by adding 8 nodes, then grows exponentially.
  - Don't combine autoscaling with Spark dynamic allocation.
- **Auto termination ❓:**
  - The allowed range is **10–10,000 minutes**. The docs do not state a UI default; it was historically 120 min, which is unverified.
  - Job compute terminates when the job ends.
  - Terminated compute is "automatically and permanently deleted 30 days after termination" unless pinned. Admins can pin up to 100.
- **Photon ✅:**
  - A native C++ vectorized engine that replaces JVM Spark SQL execution for supported operators. It falls back to Spark for unsupported operators, and results stay correct.
  - **Speeds up:** SQL/DataFrame ETL, joins, aggregations, shuffles, and Delta/Parquet/Iceberg writes on large data.
  - **Does not speed up:** queries under about 2 s, UDFs, RDD/Dataset APIs, or stateful streaming.
  - **On by default:** on serverless, SQL warehouses, and serverless pipelines. It is also default-on for classic compute in the UI, but via the API you must set `runtime_engine: PHOTON`.
  - **Cost:** Photon consumes DBUs at a different (higher) rate.
  - Predictive I/O requires Photon.
- **Runtime ✅:**
  - "Databricks Runtime is the set of core components that run on your compute."
  - The **ML runtime** adds ML libraries and is selected with the "Machine learning" checkbox in the simple form.
  - **LTS** versions are long-term supported.
  - ML runtime is not supported on Standard access mode; Auto picks Dedicated for it.
- **Policies ✅:**
  - Policies restrict configuration options. Users without the *Unrestricted cluster creation* entitlement can only create from granted policies.
  - "By default, all users have access to the **Personal Compute** policy."
  - Policies are not supported on serverless.
- **Instance pools ✅:**
  - "a set of idle, ready-to-use instances. When cluster nodes are created using the idle instances, cluster start and auto-scaling times are reduced."
  - "Databricks does not charge DBUs while instances are idle in the pool. Instance provider billing does apply."
  - Not available for serverless.
- **Spot ✅:**
  - "Use spot instances" is a checkbox. "The driver node is always on-demand."
  - Don't use a spot pool for the driver.
- **Single node ✅:**
  - "intended for jobs that use small amounts of data or non-distributed workloads."
  - The driver does all the work, with no workers. It can't be converted to multi-node.
- **Other ⚠️:** the driver type default is now "**Auto** (formerly called **Same as worker**)", and compute is multi-node by default.
- Sources: https://docs.databricks.com/aws/en/compute/configure · https://docs.databricks.com/aws/en/compute/clusters-manage · https://docs.databricks.com/aws/en/compute/photon · https://docs.databricks.com/aws/en/compute/pool-index · https://docs.databricks.com/aws/en/compute/simple-form

### 5. Pricing ✅
- **DBU:** "a normalized unit of processing power on the Databricks Lakehouse Platform used for measurement and pricing purposes."
- **Rates differ by workload.** List "starting at" rates:
  - Data Engineering / **Lakeflow Jobs: $0.15/DBU**
  - Data Warehousing (SQL): $0.22/DBU
  - Interactive / all-purpose (data science): $0.40/DBU
  - So **jobs compute is cheaper than all-purpose** for the same work.
- **Classic** = DBUs plus a separate cloud bill (EC2, disks, network).
- **Serverless** = DBUs only, at a higher DBU rate that includes the infrastructure.
- Sources: https://www.databricks.com/product/pricing · https://docs.databricks.com/aws/resources/pricing

---

## Platform architecture

### 6. Control plane vs compute plane ✅
- **Control plane:** "The control plane includes the backend services that Databricks manages in your Databricks account." It includes the web app.
- **Classic compute plane:** "In the classic compute plane, Databricks compute resources run in your AWS account."
- **Serverless compute plane:** "In the serverless compute plane, Databricks compute resources run in a compute layer within your Databricks account." It runs in the same region as the workspace, inside a per-workspace network boundary.
- **Workspace storage (new framing):**
  - It holds workspace files and system data such as notebooks, job results, and logs.
  - **Serverless workspaces** use fully managed default storage.
  - **Classic workspaces** use a customer **workspace storage bucket** (S3). That bucket also holds the default **workspace catalog** storage and the legacy DBFS root.
- Source: https://docs.databricks.com/aws/en/getting-started/high-level-architecture

### 7. Account vs workspace; identity federation ✅
- **Account:** the top-level container. It handles users, groups, service principals, SSO, workspace creation, UC metastores, and billing, and is managed in the **account console**.
- **Workspace:** where the work happens. "An account can contain multiple workspaces and metastores; a metastore can be attached to multiple workspaces in the same region."
- **Identity federation:** "Identity federation allows you to manage identities centrally at the account level and assign them to workspaces." "Databricks enables identity federation by default for all new workspaces, and you cannot disable it."
- **Legacy groups:** groups in non-federated workspaces are "legacy workspace-local groups."
- **UC principals:** UC privileges go to **account-level** principals, which "must be defined at the Databricks account level."
- Sources: https://docs.databricks.com/aws/en/getting-started/high-level-architecture · https://docs.databricks.com/aws/en/admin/users-groups/ · https://docs.databricks.com/aws/en/data-governance/unity-catalog/best-practices

---

## Unity Catalog

### 8. Object model ✅/⚠️
- **Metastore:** "You can have only one metastore per region." Managed storage is configurable at the metastore, catalog, or schema level, and **metastore-level storage is no longer required** (catalog-level is recommended).
- **Namespace:** `catalog.schema.object`. Objects include tables, views, materialized views, streaming tables, **volumes** (managed/external), **functions**, **models**, and now also **services** (model/MCP services), secrets, and features.
- **Under the metastore:**
  - **storage credential**
  - **external location** (a storage path plus a storage credential)
  - **connection**, used for Lakehouse Federation
  - **service credential**, for reaching external cloud services such as Kafka or Kinesis from Standard compute
  - **shares**, **recipients**, and **providers** (sharing)
- **`hive_metastore`:** the legacy catalog in which pre-UC objects appear. "The Hive metastore is deprecated, and all Databricks workspaces should migrate to Unity Catalog." It can also be exposed through **catalog federation** (Hive metastore federation).
- **Workspace catalog:** new workspaces get an auto-created **workspace catalog**, "typically" named after the workspace. On auto-enabled workspaces "the pre-provisioned workspace catalog is specified as the default catalog," and a workspace admin can change it.
- **Auto-enablement:** UC is enabled automatically for workspaces created after **Nov 8, 2023**.
- Sources: https://docs.databricks.com/aws/en/data-governance/unity-catalog/ · https://docs.databricks.com/aws/en/data-governance/unity-catalog/best-practices · https://docs.databricks.com/aws/en/data-governance/unity-catalog/create-catalogs

### 9. Managed vs external tables ⚠️
- **Managed:**
  - **Formats:** Delta **and Apache Iceberg**. "Unity Catalog managed tables are the default and recommended table type in Databricks for Delta Lake and Apache Iceberg." Omitting `USING iceberg` creates Delta.
  - **Maintenance:** predictive optimization is on by default.
- **DROP on a managed table:**
  - The table is recoverable with **`UNDROP TABLE` for 7 days by default**. After that, "an asynchronous purge process deletes the underlying data files."
  - The window is configurable per catalog or schema, **from 0 hours to 30 days**.
  - Syntax: `UNDROP { MATERIALIZED VIEW | TABLE } { name | WITH ID id }`. Use `SHOW TABLES DROPPED` to find IDs.
  - UNDROP works for managed and external tables, MVs, and streaming tables (MVs and STs only if the backing pipeline still exists, and not if they were created by DBSQL).
  - Privileges are restored with the table; PK/FK constraints are not.
- **External:**
  - DROP: "Unity Catalog does not delete the underlying data in cloud storage when you drop an external table."
  - **Formats:** DELTA, CSV, JSON, AVRO, PARQUET, ORC, TEXT.
  - **Requires** a UC external location plus `CREATE EXTERNAL TABLE` on it.
- **`ALTER TABLE ... SET MANAGED`:**
  - Converts an external (or HMS/Glue-federated foreign) **Delta** table to a managed table **in place**, keeping name, permissions, views, and history.
  - **Requires:** DBR **17.3 LTS+** or serverless, plus OWNER or MANAGE.
  - **Downtime:** a brief writer downtime at switchover (about 1–2 min; up to about 5 min for 10 TB).
  - **Rollback:** `ALTER TABLE ... UNSET MANAGED` (17.3 LTS+). "Databricks retains the data in your Unity Catalog external location for 14 days to allow rollback."
  - **Status:** the SQL command carries no preview label (treat as GA). Doing it through the Catalog Explorer UI is Beta.
- Sources: https://docs.databricks.com/aws/en/tables/managed · https://docs.databricks.com/aws/en/tables/external · https://docs.databricks.com/aws/en/sql/language-manual/sql-ref-syntax-ddl-undrop-table · https://docs.databricks.com/aws/en/tables/convert-external-managed

### 10. Privileges ⚠️ (list has grown)
- **Core:**
  - **Container access:** `USE CATALOG`, `USE SCHEMA`
  - **Data access:** `SELECT`, `MODIFY`, `READ VOLUME`, `WRITE VOLUME`, `EXECUTE`
  - **Create:** `CREATE SCHEMA`, `CREATE TABLE`, `CREATE VOLUME`, `CREATE FUNCTION`, `CREATE MATERIALIZED VIEW`, `CREATE MODEL`
  - **Discovery and admin:** `BROWSE`, `MANAGE`, `APPLY TAG`, `ALL PRIVILEGES`, `REFRESH`
- **Metastore:**
  - **Create:** `CREATE CATALOG`, `CREATE EXTERNAL LOCATION`, `CREATE STORAGE CREDENTIAL`, `CREATE SERVICE CREDENTIAL`, `CREATE CONNECTION`
  - **Sharing:** `CREATE SHARE`, `CREATE RECIPIENT`, `CREATE PROVIDER`, `USE SHARE`/`USE RECIPIENT`/`USE PROVIDER`, `SET SHARE PERMISSION`
  - **Other:** `CREATE CLEAN ROOM`, `READ METADATA`, and others
- **External location:** `READ FILES`, `WRITE FILES`, `CREATE EXTERNAL TABLE`, `CREATE EXTERNAL VOLUME`, `CREATE MANAGED STORAGE`, `EXTERNAL USE LOCATION`, `BROWSE`. **Connection:** `USE CONNECTION`, `CREATE FOREIGN CATALOG`. **Service credential:** `ACCESS`.
- **New or changed:**
  - **`INSERT`, `UPDATE`, `DELETE`** are granular table privileges, in **Beta**. `MODIFY` remains.
  - **`READ METADATA`** shows grants, filters, and masks without the data.
  - **`EXTERNAL USE SCHEMA`** lets external engines get credentials.
  - **`MANAGE ACCESS CONTROL`** is a child of MANAGE. It can be denied, but not granted.
- **`ALL PRIVILEGES`:** "does not include the EXTERNAL USE SCHEMA, EXTERNAL USE LOCATION, MANAGE, or READ METADATA privileges." It does include future privileges.
- **`MANAGE`:** "Manage privileges, transfer ownership, rename, and drop an object." "Users with `MANAGE` are not automatically granted all privileges on the object." MANAGE on a container gives MANAGE on its children.
- **`BROWSE`:** shows metadata without `USE CATALOG`/`USE SCHEMA`. For data objects it is granted at the catalog level. It is also the minimum privilege for viewing lineage.
- **Inheritance:**
  - A grant on a catalog or schema applies to all **current and future** children. For example, `SELECT` on a schema covers all of its tables and views.
  - Reading still needs `USE CATALOG` plus `USE SCHEMA` on the path. `USE CATALOG` "does not itself grant access to data."
- **Ownership:** owners have all privileges and can grant. MANAGE "is similar to object ownership, but there are some important differences."
- Source: https://docs.databricks.com/aws/en/data-governance/unity-catalog/manage-privileges/privileges

### 11. DENY in Unity Catalog ⚠️ CRITICAL
- **The SQL `DENY` statement is Hive-metastore-only.** The `DENY` reference page says "This function is not supported by Unity Catalog." It also says: "This statement applies only to the `hive_metastore` catalog and its objects."
- **What UC has instead:** "If you're looking for ABAC DENY policies in Unity Catalog, see ABAC DENY policies (Beta)." These are **ABAC DENY policies**, in **Beta** (Sept 2026 release notes), created with `CREATE POLICY ... DENY MANAGE ACCESS CONTROL` and requiring DBR 18 LTS+.
  - **Only one privilege can be denied:** "DENY policies support one privilege, `MANAGE_ACCESS_CONTROL`." "Other privileges, such as `SELECT` and `MODIFY`, are not supported by DENY policies."
  - A DENY policy overrides grants, including ownership.
  - DENY policies are not shown by `SHOW GRANTS`; use `SHOW EFFECTIVE POLICIES`.
  - Example:
    ```sql
    CREATE POLICY deny_mac ON CATALOG catalog_a
    TO `account users` EXCEPT `data_admins`
    DENY MANAGE ACCESS CONTROL FOR TABLES
    WHEN has_tag('sensitive');
    ```
- **Course implication:** there is no `DENY SELECT ON TABLE` in UC.
  - The UC privilege model is GRANT/REVOKE: allow-only, with no explicit deny.
  - To exclude people, use ABAC `EXCEPT` principals, row filters or column masks, or don't grant.
  - The exam guide's "GRANT, REVOKE, and DENY" most likely refers to the legacy HMS table ACL statement (deny overrides grant; undo it with REVOKE).
- Sources: https://docs.databricks.com/aws/en/sql/language-manual/security-deny · https://docs.databricks.com/aws/en/data-governance/unity-catalog/abac/deny-policies · https://docs.databricks.com/aws/en/release-notes/product/2026/september

### 12. Admin roles ✅
- **Account admin:** "privileges over the entire Databricks account." "Only account admins can create new workspaces." Creates metastores, manages identities, and delegates the account admin and workspace admin roles.
- **Workspace admin:** manages workspace identities, compute, entitlements, and the admin settings page. Is a member of the `admins` group. The account admin who creates a workspace automatically becomes its workspace admin.
- **Metastore admin** (optional, feature-specific): manages privileges and ownership of securables in the metastore, and is required for metastore-level ABAC policies.
- **Other roles:** Marketplace admin and Billing admin.
- Source: https://docs.databricks.com/aws/en/admin/admin-concepts

### 13. Row filters and column masks ✅
- **Row filter function:**
  ```sql
  CREATE FUNCTION us_filter(region STRING)
  RETURN IF(IS_ACCOUNT_GROUP_MEMBER('admin'), true, region='US');
  ```
- **Apply and remove a row filter:**
  - `ALTER TABLE sales SET ROW FILTER us_filter ON (region);`
  - `ALTER TABLE sales DROP ROW FILTER;`
  - Or apply at creation: `CREATE TABLE ... WITH ROW FILTER f ON (col)`.
- **Mask function:**
  ```sql
  CREATE FUNCTION ssn_mask(ssn STRING)
  RETURN CASE WHEN is_account_group_member('HumanResourceDept') THEN ssn ELSE '***-**-****' END;
  ```
- **Apply and remove a mask:**
  - `ALTER TABLE users ALTER COLUMN ssn SET MASK ssn_mask [USING COLUMNS (...)];`
  - `... ALTER COLUMN ssn DROP MASK;`
  - Or inline at creation: `ssn STRING MASK ssn_mask`.
- **Function rules:**
  - A filter is a scalar SQL UDF returning BOOLEAN. Rows where it returns FALSE or NULL are removed.
  - A mask's first parameter is the masked column.
- **Identity functions:**
  - `is_account_group_member()` checks **account-level** group membership, direct or nested.
  - `current_user()` / `session_user()` return the user.
  - `is_member()` is the legacy workspace-group check.
- **Who can apply:** table owner, or `MANAGE` + `SELECT`, plus `EXECUTE` on the function.
- **Limitations:**
  - "Each table can have only one row filter."
  - You can't apply filters or masks to views; use dynamic views for that.
  - Time travel and clones are unsupported on filtered tables.
  - Filtered tables can't be shared via OpenSharing.
  - DBR below 12.2 fails securely (returns no data).
  - Dedicated compute needs 15.4+ with serverless enabled. Fine-grained access control runs on serverless.
  - Drop the filter before dropping its function.
- **Dynamic views** are the older or alternative approach: a view over the base table that uses `is_account_group_member()` in `WHERE`/`CASE`. Best for sharing a curated subset.
- Sources: https://docs.databricks.com/aws/en/tables/row-and-column-filters · https://docs.databricks.com/aws/en/data-governance/unity-catalog/filters-and-masks/manually-apply · https://docs.databricks.com/aws/en/sql/language-manual/functions/is_account_group_member

### 14. ABAC ⚠️
- **Status:**
  - The ABAC overview no longer carries an overall Preview banner. Treat row filter, column mask, and GRANT policies as GA (ABAC on views is explicitly "generally available").
  - Still **Beta:** metastore-level policies, DENY policies, identity attributes, and AGENT SERVICE/SKILL targets.
- **Policy types:**
  - row filter
  - column mask
  - **GRANT policies** (dynamic privilege grants, DBR 18 LTS+)
  - DENY policies (Beta)
  - service policies (AI guardrails)
- **Syntax:**
  ```sql
  CREATE POLICY card_mask ON CATALOG finance
  COLUMN MASK mask_last4
  TO `account users` EXCEPT `fraud_admins`
  FOR TABLES
  [WHEN has_tag_value('sensitivity','high')]
  MATCH COLUMNS has_tag('credit_card') AS card
  ON COLUMN card
  USING COLUMNS (4);
  ```
  - A row filter policy uses `ROW FILTER fn TO ... FOR TABLES MATCH COLUMNS ... USING COLUMNS (...)`.
  - `ON` takes `METASTORE` (Beta), `CATALOG`, `SCHEMA`, or `TABLE`.
- **Tag functions:** `has_tag()` / `has_tag_value()` (snake_case) are current. "The older camelCase forms (`hasTag`, `hasTagValue`) continue to work."
- **Who can create:** "you must have `MANAGE` on the securable object where the policy is attached ... or own the securable object, and `EXECUTE` on the UDF." Metastore-level policies require a metastore admin.
- **Governed tags:** defined at the **account level**, with permissions controlling who can assign them. Policies match on governed tags. Higher-level admins define policies, so "table owners can't override them."
- **Compute:**
  - Serverless; Standard on DBR 16.4+; or Dedicated on 16.4+ with fine-grained access control filtering.
  - Earlier runtimes "can't access ABAC-secured tables."
  - Policies on views need DBR 19+.
- **Limits:**
  - Up to 6 `MATCH COLUMNS` per row filter policy and 3 per mask policy.
  - A policy's name and scope can't be edited after creation.
- Sources: https://docs.databricks.com/aws/en/data-governance/unity-catalog/abac/ · https://docs.databricks.com/aws/en/sql/language-manual/sql-ref-syntax-ddl-create-policy · https://docs.databricks.com/aws/en/data-governance/unity-catalog/abac/requirements · https://docs.databricks.com/aws/en/data-governance/unity-catalog/abac/policies · https://docs.databricks.com/aws/en/data-governance/unity-catalog/abac/common-patterns

### 15. Lineage, audit, system tables, sharing, federation
- **Lineage ✅:**
  - "Unity Catalog captures lineage automatically for queries run on Databricks, down to the column level." It works across all workspaces on the metastore.
  - It is captured for DataFrame and SQL work. Path-referenced tables and UDFs lose column lineage.
  - Catalog Explorer retains lineage indefinitely, and the system tables keep 395 days.
  - Viewing requires at least `BROWSE` on the parent catalog.
- **Audit logs ✅:**
  - Delivered as **JSON** to the customer's S3. The first delivery takes up to 1 h; after that, typically within about 15 min.
  - Databricks recommends querying **`system.access.audit`** instead.
- **System tables:**
  - They live in the `system` catalog, are read-only, and are delivered via OpenSharing. They require UC.
  - Account admins who are also metastore admins have access by default. Others need `USE CATALOG`/`USE SCHEMA`/`SELECT`.
  - The first 395 days of retention are free, and the retention period is configurable from 30 to 3,650 days.
  - Key tables:
    - `system.access.audit` (still labeled **Public Preview**)
    - `system.access.table_lineage` and `column_lineage`
    - `system.billing.usage` and `system.billing.list_prices`
    - `system.lakeflow.jobs`, `job_tasks`, `job_run_timeline`, `job_task_run_timeline`, `pipelines`, and `pipeline_update_timeline`
    - `system.compute.clusters`, `warehouses`, and `node_timeline`
    - `system.query.history`
- **Delta Sharing → OpenSharing ⚠️:**
  - The docs now call it **OpenSharing**: "OpenSharing is the secure data sharing platform in Databricks." It is an open protocol, announced June 10, 2026 with the Linux Foundation as "the next evolution of Delta Sharing," and existing Delta Sharing clients stay compatible.
  - **Two modes:**
    - **Databricks-to-Databricks**, between UC metastores. It needs no token, and it can also share notebooks, volumes, models, and more.
    - **Open sharing**, to any platform via bearer token or OIDC federation.
  - **Objects:** share, recipient, provider.
  - **Shareable:** Delta and managed Iceberg tables, streaming tables, and views (including dynamic views). Tables with row filters or column masks can't be shared.
- **Lakehouse Federation ✅:** "governed, read-only access to external data through Unity Catalog foreign catalogs."
  - **Query federation** pushes queries down over JDBC to MySQL, PostgreSQL, SQL Server, Oracle, Snowflake, Redshift, BigQuery, Teradata, and others.
  - **Catalog federation** reads the foreign catalog's files directly on Databricks compute. Sources include HMS, Glue, Snowflake (Iceberg), and others.
  - **Objects:** a **connection** plus a **foreign catalog**, plus a storage credential and external location for catalog federation.
  - **Versus Lakeflow Connect:** federation leaves the data in place and queries it live. It is read-only and suited to ad hoc work, proof-of-concepts, and migration. Lakeflow Connect ingests (copies) the data into Delta tables. "Databricks recommends Lakeflow Connect if performance on higher data volumes and lower latency are priorities."
- Sources: https://docs.databricks.com/aws/en/data-governance/unity-catalog/data-lineage · https://docs.databricks.com/aws/en/admin/account-settings/audit-log-delivery · https://docs.databricks.com/aws/en/admin/system-tables/ · https://docs.databricks.com/aws/en/delta-sharing/ · https://www.databricks.com/blog/introducing-opensharing-next-evolution-delta-sharing-agentic-era · https://docs.databricks.com/aws/en/query-federation/

---

## Added by governance author

Verified 2026-12-12 for Module 7 (`governance`).

### Service principal roles ✅
- Service principals give "API-only access to Databricks resources" for automated tools, scripts and CI/CD.
- **Service Principal Manager:** "Manage roles on a service principal" and assign the manager role to others. The creator gets it automatically, account admins hold it on all service principals, and workspace admins hold it on the ones they create. Managers "do not inherit the service principal user role."
- **Service Principal User:** "Run jobs as the service principal, using its identity instead of the job owner's identity."
- Source: https://docs.databricks.com/aws/en/admin/users-groups/service-principals

### Workspace-catalog binding ✅
- Default: "all catalogs are accessible by default from any workspace attached to the same metastore."
- Once a catalog is bound, access from an unbound workspace is denied, even for users with explicit grants.
- A binding can be read-only, which blocks all writes from that workspace.
- **Who:** metastore admin, catalog owner, or `MANAGE` on the catalog.
- **How:** in Catalog Explorer, open the catalog's **Workspaces** tab, clear **All workspaces have access**, then **Assign to workspaces**. With the CLI, run `databricks catalogs update <cat> --isolation-mode ISOLATED`, then `databricks workspace-bindings update-bindings catalog <cat>` with `BINDING_TYPE_READ_WRITE` or `BINDING_TYPE_READ_ONLY`.
- The docs show no SQL form.
- Source: https://docs.databricks.com/aws/en/catalogs/binding

### Legacy DENY semantics ✅
- Syntax: `DENY privilege_types ON securable_object TO principal`.
- "Denying a privilege takes precedent over any explicit or implicit grant."
- A deny on a schema or catalog applies to the objects inside it.
- "To undo a DENY you REVOKE the same privilege from the principal."
- Applies only to `hive_metastore` ("not supported by Unity Catalog").
- Source: https://docs.databricks.com/aws/en/sql/language-manual/security-deny

---

## Added by platform author

Checked 2026-12-12 for Module 1 (`platform`).

- ⚠️ **Product renames** (docs "Product name changes" page, last updated Dec 3 2026), current ← former:
  - **Data + AI Platform** ← Data Intelligence Platform / Lakehouse Platform. The exam guide still says Data Intelligence Platform, and the course teaches that name with the new one noted once.
  - **Genie Code** ← **Databricks Assistant** (renamed March 2026)
  - **OpenSharing** ← Delta Sharing
  - **All-purpose compute** ← Interactive cluster
  - **Job compute** ← Automated cluster
  - **Lakeflow pipeline** ← Delta Live Tables / DLT / Lakeflow Declarative Pipelines
  - **Photon** ← Delta Engine
  - **SQL warehouse** ← SQL endpoint
  - **Standard / Dedicated access mode** ← Shared / Single user
  - **Serverless usage policy** ← Serverless budget policy
  - **Disk cache** ← Delta cache
  - **Declarative Automation Bundles** ← Databricks Asset Bundles
  - **Unity Gateway** ← AI Gateway

  Source: https://docs.databricks.com/aws/en/resources/product-name-changes
- ✅ **Budgets:**
  - Created in the account console under Usage → Budgets. They track spend in USD at list price.
  - Scope is the whole account or selected workspaces, optionally filtered by custom tags.
  - They send **email** alerts to a comma-separated list. Recipients need not be Databricks users.
  - Standard budgets **do not stop spending**. The only blocking option is for Unity Gateway budgets.
  - `system.billing.usage` is the source of truth.

  Source: https://docs.databricks.com/aws/en/admin/account-settings/budgets
- ✅ **Default compute policies:**
  - **Personal Compute** creates a dedicated single-node resource, and all users have it by default.
  - **Shared Compute** is multi-node with standard access mode.
  - **Power User Compute** is multi-node with the ML runtime.
  - **Job Compute** is for jobs.
  - Shared, Power User and Job Compute are admin-only until granted.

  Source: https://docs.databricks.com/aws/en/admin/clusters/policy-families
- ✅ **Magic commands:**
  - `%python %sql %scala %r %md %sh %fs %run %pip`
  - `%sh` "runs only on the Apache Spark driver, and not the workers"
  - `%run` imports the other notebook's functions and variables and must be alone in its cell
  - Variables do not cross language REPLs; SQL cell results are exposed as `_sqldf`

  Source: https://docs.databricks.com/aws/en/notebooks/notebooks-code
- ✅ **`%run` vs `dbutils.notebook.run(path, timeout_seconds, arguments)`:**
  - `dbutils.notebook.run` starts a separate ephemeral job and returns the string from `dbutils.notebook.exit()`.
  - Its arguments set the child's widgets.
  - A timeout of 0 means no timeout.

  Source: https://docs.databricks.com/aws/en/notebooks/notebook-workflows
- ✅ **Databricks Connect:**
  - A client library built on open-source Spark Connect, covering Python, R and Scala.
  - Works from VS Code, PyCharm, IntelliJ, notebooks and custom apps.
  - Supports serverless.
  - The VS Code extension uses it for debugging.

  Source: https://docs.databricks.com/aws/en/dev-tools/databricks-connect/
- ✅ **Genie Code** (formerly Databricks Assistant):
  - **Diagnose Error** analyzes complex errors, including environment errors, and attempts fixes.
  - **Quick Fix** handles basic errors.
  - It generates, explains and fixes code in notebooks, the SQL editor, jobs, dashboards and the file editor.

  Source: https://docs.databricks.com/aws/en/notebooks/use-databricks-assistant
- ✅ **`DESCRIBE EXTERNAL LOCATION name`** returns name, url, credential_name, owner, created_by, created_at and comment. Source: https://docs.databricks.com/aws/en/sql/language-manual/sql-ref-syntax-aux-describe-location
- ✅ **Volumes:**
  - They govern non-tabular files at `/Volumes/<catalog>/<schema>/<volume>/<path>` (`dbfs:/Volumes/...` also accepted).
  - Managed volumes have a 7-day recovery after drop. Dropping an external volume leaves the data.
  - "You can't register files in volumes as tables."
  - They need DBR 13.3 LTS+ or a SQL warehouse.

  Source: https://docs.databricks.com/aws/en/volumes/
