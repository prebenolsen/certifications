import type { Lesson } from '@/types/content'

/**
 * Lesson: seeing and sharing governed data — lineage, audit logs, system
 * tables, Delta Sharing (OpenSharing), Lakehouse Federation, and laying out
 * catalogs per environment / business unit.
 * Maps to exam Section 7 (governance) and Section 1 (Unity Catalog as a core
 * component); the federation check maps to Section 2 (prioritizing ingestion
 * methods).
 *
 * Added in the v2 rebuild. The last lesson of the course.
 * Facts: research/verify-platform-governance.md §7, §8, §15, plus the
 * "Added by governance author" note on workspace-catalog binding.
 */
export const lineageAuditSharingLesson: Lesson = {
  id: 'lineage-audit-sharing',
  title: 'Lineage, audit logs & sharing governed data',
  summary:
    'How to trace where data came from, see who accessed it, share it with other organizations, query external databases in place, and divide catalogs by environment.',
  status: 'complete',
  cards: [
    {
      id: 'hook',
      type: 'scenario',
      eyebrow: 'Why this matters',
      title: 'Who uses this data, who read it, and how can we share it?',
      body: 'In one week: an engineer wants to rename a column in `silver.orders` and asks **what breaks downstream**. The security team asks **who read the customer table last Tuesday**. A partner company asks for **daily access to your revenue data** without emailed CSV files.\n\nPrivileges control who can access data, but they answer none of these requests. Unity Catalog has a feature for each: **lineage** shows what depends on a table, **audit logs** record who did what, and **Delta Sharing** gives another organization access to live data.',
      atWork:
        'Incident reviews and compliance audits ask these questions. With lineage and audit logs in system tables, a SQL query can answer them.',
    },
    {
      id: 'concept-lineage',
      type: 'concept',
      title: 'Lineage is captured automatically',
      body: '**Data lineage** is the record of which data was produced from which: this table was written by that job, reading those two tables. Unity Catalog captures lineage **automatically** for queries run on Databricks, with nothing to configure.\n\nLineage is captured:\n\n• at **table level** and **column level** (`gold.revenue.total` came from `silver.orders.amount`);\n• for **SQL, Python, Scala and R**, in notebooks, jobs, pipelines and dashboards;\n• across **all workspaces attached to the same metastore**.\n\nThree limitations to know:\n\n• Catalog Explorer shows no column lineage for a table referenced by **file path**. Use the three-level name instead.\n• Column lineage is not captured through **UDFs**.\n• **Renaming** a catalog, schema, table, view or column loses its earlier lineage. Check what depends on a column before renaming the column.',
      takeaways: [
        'Lineage is captured automatically, at table and column level.',
        'Lineage is visible across every workspace on the metastore.',
        'File paths and UDFs limit column lineage; renaming an object loses its lineage.',
      ],
    },
    {
      id: 'concept-lineage-where',
      type: 'concept',
      title: 'Where to see lineage',
      body: '• **Catalog Explorer**: a table’s **Lineage** tab shows upstream and downstream tables, notebooks, jobs and dashboards. In the lineage graph, click a column to see where its values come from and where they go.\n• **System tables**: `system.access.table_lineage` and `system.access.column_lineage`, queryable with SQL.\n• **REST API**, for external catalog tools.\n\nTo see lineage, a user needs at least **`BROWSE`** on the parent catalog. Tables the user has no privilege on appear in the graph with their details hidden.\n\nThe lineage system tables keep the last **395 days** by default. Catalog Explorer keeps lineage indefinitely.',
      takeaways: [
        'In the UI, open the table in Catalog Explorer and select the **Lineage** tab.',
        'In SQL, query `system.access.table_lineage` or `system.access.column_lineage`.',
        'Viewing lineage needs at least `BROWSE` on the catalog.',
      ],
    },
    {
      id: 'tf-lineage',
      type: 'truefalse',
      statement:
        'To get column-level lineage in Unity Catalog, engineers must register each transformation’s inputs and outputs in a lineage configuration.',
      answer: false,
      explanation:
        'Unity Catalog captures lineage **automatically**, down to the column level, for queries run on Databricks in any supported language. Engineers do not register inputs or outputs. Lineage covers all workspaces attached to the metastore. Column lineage is missing in a few cases, such as logic inside UDFs.',
    },
    {
      id: 'concept-system-tables',
      type: 'concept',
      title: 'System tables: usage and activity records you query with SQL',
      body: '**System tables** are read-only tables Databricks maintains in a catalog named **`system`**. System tables record activity in your account. The ones to recognize:\n\n• `system.access.audit`: every audited action.\n• `system.access.table_lineage` and `column_lineage`: lineage.\n• `system.billing.usage`: DBU consumption per workload; `system.billing.list_prices`: prices.\n• `system.lakeflow.jobs`, `job_run_timeline` and `pipelines`: jobs, job runs and pipelines.\n• `system.compute.clusters` and `warehouses`: compute configuration.\n• `system.query.history`: queries run on SQL warehouses and serverless compute.\n\nBilling data covers the whole account. Most other system tables are **regional**: they cover the workspaces in the same cloud region as yours.\n\nAccount admins can read system tables by default. Other users need `USE CATALOG`, `USE SCHEMA` and `SELECT`, as for any table.',
      takeaways: [
        'System tables are read-only, maintained by Databricks, and stored in the `system` catalog.',
        'They cover audit, lineage, billing, jobs, compute and query history.',
        'Everyone except account admins needs an explicit grant to read them.',
      ],
    },
    {
      id: 'example-system-tables',
      type: 'example',
      title: 'Answering governance questions with SQL',
      code: {
        language: 'sql',
        content:
          "-- Who accessed the customer table in the last 7 days?\nSELECT event_time, user_identity.email, action_name\nFROM system.access.audit\nWHERE service_name = 'unityCatalog'\n  AND (request_params.full_name_arg = 'crm.core.customers'\n    OR request_params.table_full_name = 'crm.core.customers')\n  AND event_date >= current_date() - 7\nORDER BY event_time DESC;\n\n-- What depends on silver.orders?\nSELECT DISTINCT target_table_full_name, entity_type\nFROM system.access.table_lineage\nWHERE source_table_full_name = 'main.silver.orders';\n\n-- DBUs by product this month\nSELECT billing_origin_product, SUM(usage_quantity) AS dbus\nFROM system.billing.usage\nWHERE usage_date >= date_trunc('month', current_date())\n  AND usage_unit = 'DBU'\nGROUP BY ALL;",
      },
      explanation:
        'The audit query checks two parameters because different events store the table name under different keys. `action_name` says what happened: `getTable` means someone requested the table’s details, and `generateTemporaryTableCredential` means someone was given access to the table’s files.\n\nIn the lineage query, `entity_type` says whether a notebook, job, pipeline or dashboard used the table. `target_table_full_name` is NULL when the table was only read, for example by a dashboard.\n\nQueries like these can be scheduled, shown on a dashboard or turned into alerts.',
    },
    {
      id: 'concept-audit-delivery',
      type: 'concept',
      title: 'Audit logs: two ways to get them',
      body: '**Audit logs** record who did what: logins, permission changes, table access, job runs, cluster starts. Each event has the user’s identity, the time, the service and the request parameters.\n\n• **`system.access.audit`** (recommended): query the events with SQL in Databricks and join them with other tables.\n• **Log delivery**: an account admin configures delivery of the same events as **JSON files** to a cloud storage bucket, for a long-term archive or a security monitoring tool (a SIEM system). The first delivery can take up to an hour. After that, events typically arrive within about **15 minutes**.\n\nThe two ways cover different scopes. The system table holds account-level events plus the events of workspaces in the same region. Log delivery can be set up for every workspace in the account at once.',
      takeaways: [
        'An audit log records who did what, when, and through which service.',
        'Query audit logs in `system.access.audit`, or have them delivered to cloud storage as JSON within about 15 minutes.',
      ],
    },
    {
      id: 'mcq-audit',
      type: 'mcq',
      question:
        'After a data leak, the security team must list every user who ran a query against `crm.core.customers` over the past month, across all workspaces in the region. What is the most direct source?',
      options: [
        { id: 'a', text: 'Query `system.access.audit` for Unity Catalog events on that table.' },
        { id: 'b', text: 'Open the table’s **Lineage** tab in Catalog Explorer.' },
        { id: 'c', text: 'Run `DESCRIBE HISTORY crm.core.customers`.' },
        { id: 'd', text: 'Run `SHOW GRANTS ON TABLE crm.core.customers`.' },
      ],
      correct: ['a'],
      optionFeedback: {
        a: 'The audit log system table records each access with the user’s identity, time and parameters, for every workspace in the region.',
        b: 'Lineage shows how data flows between tables and workloads, not which users read a table.',
        c: '`DESCRIBE HISTORY` lists **writes** (new table versions), not reads.',
        d: '`SHOW GRANTS` shows who is **allowed** to read the table now, not who has read the table.',
      },
      explanation:
        '**Audit logs** answer “who did what”. Databricks recommends querying them through the `system.access.audit` system table, which covers every workspace in the same region. Lineage answers “what flows into what”, `DESCRIBE HISTORY` lists a Delta table’s writes, and `SHOW GRANTS` lists current permissions.',
      examObjective:
        'Understand the core components of the Databricks Data Intelligence Platform, such as its architecture, Delta Lake, and Unity Catalog.',
    },
    {
      id: 'concept-sharing',
      type: 'concept',
      title: 'Delta Sharing: give another organization live, read-only access',
      body: '**Delta Sharing** is an open protocol for sharing live data with another organization **without copying it**. The recipient reads the provider’s current table directly from the provider’s storage, so there is no export job and the data is never out of date. The provider can revoke access at any time.\n\nIn 2026 Databricks renamed Delta Sharing to **OpenSharing**. Exam material and older docs still say Delta Sharing, and existing Delta Sharing clients keep working.\n\nDelta Sharing uses three Unity Catalog objects:\n\n• a **share**: a named, read-only collection of tables, views, volumes and other assets;\n• a **recipient**: the organization or person the share is granted to;\n• a **provider**: the organization that shares the data, as it appears in the recipient’s metastore.\n\nThe provider pays for storing the data. The recipient normally pays for the compute that reads the data.',
      takeaways: [
        'Delta Sharing (now OpenSharing) gives live, read-only access without a copy.',
        'A share is what is shared, a recipient is who receives it, and a provider is who shares it.',
      ],
    },
    {
      id: 'example-sharing',
      type: 'example',
      title: 'Sharing a table in SQL',
      code: {
        language: 'sql',
        content:
          "-- Provider side (your company)\nCREATE SHARE revenue_share;\nALTER SHARE revenue_share ADD TABLE main.gold.daily_revenue;\n\nCREATE RECIPIENT acme_corp USING ID 'aws:us-east-1:<acme-metastore-id>';  -- Databricks recipient\nGRANT SELECT ON SHARE revenue_share TO RECIPIENT acme_corp;\n\n-- Recipient side (in Acme's workspace; our_company is the provider object)\nCREATE CATALOG revenue_from_us USING SHARE our_company.revenue_share;\nSELECT * FROM revenue_from_us.gold.daily_revenue;",
      },
      explanation:
        '`USING ID` takes the ID of Acme’s metastore, which Acme finds by running `SELECT current_metastore()`.\n\nOn Acme’s side, the share becomes a **read-only catalog**. Acme then controls access to the catalog with its own Unity Catalog grants. `DESCRIBE SHARE`, `DESCRIBE RECIPIENT` and `DESCRIBE PROVIDER` show each object’s metadata.',
    },
    {
      id: 'diagram-sharing-modes',
      type: 'diagram',
      title: 'Sharing with Databricks users vs sharing with any platform',
      spec: {
        kind: 'compare',
        left: {
          label: 'Databricks-to-Databricks',
          sublabel: 'recipient has Unity Catalog',
          tone: 'brand',
          items: [
            'Recipient identified by its metastore ID',
            'No token to manage',
            'Shares tables, views, volumes, notebooks, models',
            'Appears to the recipient as a catalog',
          ],
        },
        right: {
          label: 'Open sharing',
          sublabel: 'recipient on any platform',
          tone: 'accent',
          items: [
            'Access by token (in a credential file), or by OIDC federation: sign-in through the recipient’s own identity provider',
            'Read with pandas, Spark, Power BI and other clients',
            'Recipient needs no Databricks account',
            'For token access, the recipient downloads the credential file from an activation link',
          ],
        },
      },
      caption:
        '“Open sharing” here is one of the two modes; “OpenSharing” is the new name of the whole feature. In both modes, a table with its own row filter or column mask cannot be shared. Instead, share a view that selects only the permitted rows and columns from a table without a filter or mask.',
    },
    {
      id: 'concept-federation',
      type: 'concept',
      title: 'Lakehouse Federation: querying data where it lives',
      body: 'Delta Sharing gives others access to your data. **Lakehouse Federation**, introduced in Module 2, works in the opposite direction: Databricks queries an **external database**, such as PostgreSQL, SQL Server, Oracle or Snowflake, **without copying the data**.\n\nTwo Unity Catalog objects set up the access. A **connection** holds the host and credentials. A **foreign catalog** mirrors one external database inside Unity Catalog, so its tables appear as `foreign_catalog.schema.table` and are governed by normal grants. Users need privileges on the foreign catalog, but never see the database password.\n\nForeign tables from an external database are **read-only**. Every query runs against the live database, which does as much of the filtering and aggregating as it can (**pushdown**). A query is therefore only as fast as that database and adds to its load.',
      takeaways: [
        'A connection holds the credentials; a foreign catalog mirrors the external database.',
        'Foreign tables from an external database are read-only, queried live, and governed by Unity Catalog grants.',
      ],
    },
    {
      id: 'diagram-federation',
      type: 'diagram',
      title: 'Query in place, or ingest?',
      spec: {
        kind: 'compare',
        left: {
          label: 'Lakehouse Federation',
          sublabel: 'data stays in the source',
          tone: 'accent',
          items: [
            'No copy; results are always current',
            'Read-only; every query adds load to the source database',
            'Ad hoc analysis, proofs of concept, migrations',
          ],
        },
        right: {
          label: 'Ingestion (Lakeflow Connect)',
          sublabel: 'data copied into Delta tables',
          tone: 'good',
          items: [
            'Incremental copy into Unity Catalog tables',
            'Fast on large volumes; full Delta features',
            'Production pipelines and heavy, repeated queries',
          ],
        },
      },
      caption: 'Databricks recommends ingestion when large volumes must be queried fast and with low latency.',
    },
    {
      id: 'mcq-federation',
      type: 'mcq',
      question:
        'An analyst needs to join a PostgreSQL `customers` table with a Delta table a few times this week to validate a migration plan. The PostgreSQL data must not be copied, and the work must respect Unity Catalog permissions. What fits best?',
      options: [
        { id: 'a', text: 'Create a Lakeflow Connect ingestion pipeline that lands PostgreSQL into Delta tables.' },
        { id: 'b', text: 'Create a Unity Catalog connection to PostgreSQL and a foreign catalog, then query the `customers` table directly (Lakehouse Federation).' },
        { id: 'c', text: 'Ask the PostgreSQL team to set up Delta Sharing from their database.' },
        { id: 'd', text: 'Export the table to CSV and upload it to a volume.' },
      ],
      correct: ['b'],
      optionFeedback: {
        a: 'Ingestion copies the data, which the requirement rules out, and is heavy for a few ad hoc queries.',
        b: 'Federation queries the source in place, read-only, through a foreign catalog governed by Unity Catalog. Federation suits ad hoc and migration work.',
        c: 'PostgreSQL has no Delta Sharing support. A provider shares data through Databricks or another Delta Sharing server.',
        d: 'A CSV export is a copy, immediately stale, and outside the source’s governance.',
      },
      explanation:
        '**Lakehouse Federation** leaves data in the external database and queries it live through a **connection** and a **foreign catalog**. Access is read-only and governed by Unity Catalog. Lakehouse Federation suits ad hoc analysis, proofs of concept and migrations. For repeated, high-volume or low-latency workloads, Databricks recommends ingesting with Lakeflow Connect instead.',
      examObjective:
        'Prioritize between Auto Loader, Lakeflow Connect (standard and managed connectors), partner connectors, and other ingestion methods based on technical requirements such as data volume, ingestion frequency, data types, and governance needs with Unity Catalog.',
    },
    {
      id: 'concept-layout',
      type: 'concept',
      title: 'Separate catalogs for environments and business units',
      body: 'A catalog is the main unit for separating data and permissions. The recommended patterns:\n\n• **A catalog per environment**: `dev`, `staging`, `prod`. The same code runs against each environment by switching the catalog name. Developers get write access in `dev` only, so a bug in development code cannot overwrite production tables.\n• **A catalog per business unit**: `finance`, `marketing`. Often combined with the environment: `prod_finance`.\n• **Grants to groups, not users**: `finance_engineers` and `finance_analysts` each get access to the catalogs they need.\n\nBy default every catalog is reachable from **every workspace attached to the metastore** (privileges still apply). **Workspace-catalog binding** restricts a catalog to named workspaces, optionally read-only. For example, binding `prod` to the production workspace means no other workspace can reach it.',
      takeaways: [
        'Create a catalog per environment, per business unit, or per combination of the two.',
        'Grant access to groups, not individual users.',
        'Workspace-catalog binding limits which workspaces can reach a catalog.',
      ],
    },
    {
      id: 'example-layout',
      type: 'example',
      title: 'One business unit, three environments',
      code: {
        language: 'sql',
        content:
          "CREATE CATALOG dev_finance;\nCREATE CATALOG staging_finance;\nCREATE CATALOG prod_finance;\n\n-- Dev: engineers create and change anything they need\nGRANT USE CATALOG, USE SCHEMA, CREATE SCHEMA, CREATE TABLE, SELECT, MODIFY\n  ON CATALOG dev_finance TO `finance_engineers`;\n\n-- Staging: only the staging service principal writes\nGRANT USE CATALOG, USE SCHEMA, CREATE SCHEMA, CREATE TABLE, SELECT, MODIFY\n  ON CATALOG staging_finance TO `<staging-sp-application-id>`;\n\n-- Prod: analysts read, only the production service principal writes\nGRANT USE CATALOG, USE SCHEMA, SELECT\n  ON CATALOG prod_finance TO `finance_analysts`;\nGRANT USE CATALOG, USE SCHEMA, CREATE SCHEMA, CREATE TABLE, SELECT, MODIFY\n  ON CATALOG prod_finance TO `<prod-sp-application-id>`;",
      },
      explanation:
        'In SQL, a service principal is named by its **application ID**.\n\nThe last step is to bind `prod_finance` to the production workspace. In Catalog Explorer, open the catalog’s **Workspaces** tab, clear **All workspaces have access**, and assign the production workspace. The Databricks CLI can also set the binding. After that, nobody can reach `prod_finance` from the dev or staging workspace, even with a grant.',
    },
    {
      id: 'tf-binding',
      type: 'truefalse',
      statement:
        'A user with `SELECT` on a table in `prod_finance` can query it from any workspace, even after `prod_finance` has been bound to only the production workspace.',
      answer: false,
      explanation:
        'Databricks checks workspace-catalog binding in addition to privileges. Once a catalog is bound to specific workspaces, access from any other workspace is denied, even for users with explicit grants. Unbound catalogs are reachable from every workspace attached to the metastore.',
    },
    {
      id: 'flash-sharing',
      type: 'flashcard',
      front: 'Delta Sharing vs Lakehouse Federation — who reads whose data, and is the data copied?',
      back: '**Delta Sharing** (now OpenSharing): another organization reads **your** data live, without a copy.\n\n**Lakehouse Federation**: you read an **external database** live from Databricks, through a read-only foreign catalog, without a copy.',
    },
    {
      id: 'recap',
      type: 'recap',
      title: 'You can now trace, audit and share governed data',
      points: [
        '**Lineage** is captured automatically at table and column level. View it in Catalog Explorer or the lineage system tables, with at least `BROWSE` on the catalog.',
        '**System tables** in the `system` catalog hold audit, lineage, billing, job, compute and query records. Users other than account admins need explicit grants.',
        '**Audit logs** record who did what. Query `system.access.audit`, or have JSON files delivered to cloud storage within about 15 minutes.',
        '**Delta Sharing** (now OpenSharing) gives recipients live, read-only access to a share, on Databricks or on any other platform.',
        '**Lakehouse Federation** queries an external database in place through a connection and a foreign catalog. Ingest instead for large volumes and fast, repeated queries.',
        'Create catalogs per environment and business unit, grant access to groups, and bind each catalog to the workspaces that need it.',
      ],
      closing:
        'That completes the course, from the platform itself through ingestion, transformation, orchestration, CI/CD and tuning to governance. Before booking the exam, take each module quiz and work through your review list until you can explain every right answer. Then reread the official exam guide’s outline line by line: each line should name something you can explain. 🎓',
    },
  ],
}
