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
    'Automatic lineage, audit logs and system tables, Delta Sharing (now OpenSharing), Lakehouse Federation, and how to lay out catalogs per environment.',
  status: 'complete',
  cards: [
    {
      id: 'hook',
      type: 'scenario',
      eyebrow: 'Why this matters',
      title: 'Three questions from three directions',
      body: 'In one week: an engineer wants to rename a column in `silver.orders` and asks **what breaks downstream**. The security team asks **who read the customer table last Tuesday**. A partner company asks for **daily access to your revenue data** without emailed CSV files.\n\nGranting privileges controls access. Running a platform also means seeing how data flows, proving who did what, and sharing data outside your workspace without losing control. Unity Catalog answers all three questions from the same metastore.',
      atWork:
        'These are the questions that turn up in incident reviews and compliance audits. The answer should be a query, not an investigation.',
    },
    {
      id: 'concept-lineage',
      type: 'concept',
      title: 'Lineage is captured automatically',
      body: '**Data lineage** is the record of which data was produced from which: this table was written by that job, reading those two tables. Unity Catalog captures it **automatically** for queries run on Databricks. Nobody annotates anything.\n\nLineage is captured:\n\n• at **table level** and **column level** (`gold.revenue.total` came from `silver.orders.amount`);\n• for **SQL, Python, Scala and R**, in notebooks, jobs, pipelines and dashboards;\n• across **all workspaces attached to the same metastore**.\n\nTwo gaps lose column-level detail: tables referenced by **file path** instead of by name, and logic hidden inside **UDFs**. One more reason to read and write tables by their three-level name.',
      takeaways: [
        'Automatic, table + column level, any language.',
        'Lineage is visible across every workspace on the metastore.',
        'Path-based access and UDFs weaken column lineage.',
      ],
    },
    {
      id: 'concept-lineage-where',
      type: 'concept',
      title: 'Where to see lineage',
      body: '• **Catalog Explorer**: a table’s **Lineage** tab shows upstream and downstream tables, notebooks, jobs and dashboards. In the lineage graph, click a column to trace it.\n• **System tables**: `system.access.table_lineage` and `system.access.column_lineage`, queryable with SQL.\n• **REST API**, for external catalog tools.\n\nTo see lineage, a user needs at least **`BROWSE`** on the parent catalog. Objects the user has no privilege on appear masked in the graph.\n\nRetention: the lineage system tables keep a rolling **395 days** (roughly a year). Catalog Explorer’s lineage view is kept indefinitely.',
      takeaways: [
        'UI: Catalog Explorer → table → Lineage.',
        'SQL: `system.access.table_lineage` / `column_lineage`.',
        'Minimum privilege to view: `BROWSE` on the catalog.',
      ],
    },
    {
      id: 'tf-lineage',
      type: 'truefalse',
      statement:
        'To get column-level lineage in Unity Catalog, engineers must register each transformation’s inputs and outputs in a lineage configuration.',
      answer: false,
      explanation:
        'Unity Catalog captures lineage **automatically**, down to the column level, for queries run on Databricks in any supported language. Lineage covers all workspaces attached to the metastore. Nothing is registered by hand. Column detail is lost only when tables are accessed by file path or logic is hidden in UDFs.',
    },
    {
      id: 'concept-system-tables',
      type: 'concept',
      title: 'System tables: the platform’s own data, in SQL',
      body: '**System tables** are read-only tables Databricks maintains in a catalog named **`system`**. System tables record what happens across the account and require Unity Catalog. The ones to recognize:\n\n• `system.access.audit`: every audited action.\n• `system.access.table_lineage`, `column_lineage`: lineage.\n• `system.billing.usage`: DBU consumption per workload; `system.billing.list_prices`: prices.\n• `system.lakeflow.jobs`, `job_run_timeline`, `pipelines`: job and pipeline history.\n• `system.compute.clusters`, `warehouses`: compute configuration.\n• `system.query.history`: queries on SQL warehouses and serverless.\n\nAccess is not automatic: an admin grants `USE CATALOG`, `USE SCHEMA` and `SELECT` on system tables like on any other table.',
      takeaways: [
        'System tables = Databricks-maintained, read-only, in the `system` catalog.',
        'Audit, lineage, billing, jobs, compute, query history.',
        'Readable only after explicit grants.',
      ],
    },
    {
      id: 'example-system-tables',
      type: 'example',
      title: 'Answering governance questions with SQL',
      code: {
        language: 'sql',
        content:
          "-- Who read the customer table in the last 7 days?\nSELECT event_time, user_identity.email, action_name\nFROM system.access.audit\nWHERE service_name = 'unityCatalog'\n  AND request_params.full_name_arg = 'crm.core.customers'\n  AND event_date >= current_date() - 7\nORDER BY event_time DESC;\n\n-- What depends on silver.orders?\nSELECT DISTINCT target_table_full_name, entity_type\nFROM system.access.table_lineage\nWHERE source_table_full_name = 'main.silver.orders';\n\n-- DBUs by product this month\nSELECT billing_origin_product, SUM(usage_quantity) AS dbus\nFROM system.billing.usage\nWHERE usage_date >= date_trunc('month', current_date())\nGROUP BY ALL;",
      },
      explanation:
        'Each governance question becomes an ordinary query to schedule, put on a dashboard or turn into an alert. `entity_type` says whether the downstream consumer is a notebook, job, pipeline or dashboard.',
    },
    {
      id: 'concept-audit-delivery',
      type: 'concept',
      title: 'Audit logs: two ways to get them',
      body: '**Audit logs** record who did what: logins, permission changes, table reads, job runs, cluster starts. Each event has the identity, time, service and parameters.\n\n• **`system.access.audit`** (recommended): query audit logs with SQL in Databricks, joined to anything else.\n• **Log delivery**: an account admin configures delivery of the same events as **JSON files** to a cloud storage bucket, for a SIEM or long-term archive. The first delivery can take up to an hour; after that, files typically land within about **15 minutes** of the event.\n\nAudit logs are account-wide: one place covers every workspace.',
      takeaways: [
        'Audit = who did what, when, through which service.',
        'Query: `system.access.audit`. Export: JSON delivery to storage (~15 min).',
      ],
    },
    {
      id: 'mcq-audit',
      type: 'mcq',
      question:
        'After a data leak, the security team must list every user who ran a query against `crm.core.customers` over the past month, across all workspaces. What is the most direct source?',
      options: [
        { id: 'a', text: 'Query `system.access.audit` for Unity Catalog events on that table.' },
        { id: 'b', text: 'Open the table’s **Lineage** tab in Catalog Explorer.' },
        { id: 'c', text: 'Run `DESCRIBE HISTORY crm.core.customers`.' },
        { id: 'd', text: 'Run `SHOW GRANTS ON TABLE crm.core.customers`.' },
      ],
      correct: ['a'],
      optionFeedback: {
        a: 'The audit log system table records each access with the user’s identity, time and parameters, account-wide.',
        b: 'Lineage shows how data flows between tables and workloads, not which users read a table.',
        c: '`DESCRIBE HISTORY` lists **writes** (new table versions), not reads.',
        d: '`SHOW GRANTS` shows who is **allowed** to read the table now, not who actually did.',
      },
      explanation:
        '**Audit logs** answer “who did what”. Databricks recommends querying them through the `system.access.audit` system table, which covers every workspace in the account. Lineage answers “what flows into what”, `DESCRIBE HISTORY` lists a Delta table’s writes, and `SHOW GRANTS` lists current permissions.',
      examObjective:
        'Understand the core components of the Databricks Data Intelligence Platform, such as its architecture, Delta Lake, and Unity Catalog.',
    },
    {
      id: 'concept-sharing',
      type: 'concept',
      title: 'Delta Sharing: give access, not copies',
      body: '**Delta Sharing** is an open protocol for sharing live data with another organization **without copying it**. The recipient reads the provider’s current table directly from the provider’s storage. No export job, no stale CSV, and revoking access takes effect immediately.\n\nIn 2026 Databricks renamed Delta Sharing to **OpenSharing**. Exam material and older docs still say Delta Sharing, and existing Delta Sharing clients keep working.\n\nThree Unity Catalog objects:\n\n• a **share**: a named, read-only collection of tables, views, volumes and other assets;\n• a **recipient**: who the share is granted to;\n• a **provider**: how a recipient’s metastore sees whoever is sharing with it.\n\nThe provider pays for storage; the recipient pays for the compute that reads the data.',
      takeaways: [
        'Delta Sharing (now OpenSharing) = live, read-only, no copy.',
        'Share = what; recipient = to whom; provider = from whom.',
      ],
    },
    {
      id: 'example-sharing',
      type: 'example',
      title: 'Sharing a table in SQL',
      code: {
        language: 'sql',
        content:
          "-- Provider side\nCREATE SHARE revenue_share;\nALTER SHARE revenue_share ADD TABLE main.gold.daily_revenue;\n\nCREATE RECIPIENT acme_corp USING ID 'aws:us-east-1:<acme-metastore-id>';  -- Databricks recipient\nGRANT SELECT ON SHARE revenue_share TO RECIPIENT acme_corp;\n\n-- Recipient side (in Acme's workspace)\nCREATE CATALOG revenue_from_us USING SHARE our_company.revenue_share;\nSELECT * FROM revenue_from_us.gold.daily_revenue;",
      },
      explanation:
        'On the recipient side the share appears as a **read-only catalog**, governed by the recipient’s own Unity Catalog grants. `DESCRIBE SHARE`, `DESCRIBE RECIPIENT` and `DESCRIBE PROVIDER` show each object’s metadata.',
    },
    {
      id: 'diagram-sharing-modes',
      type: 'diagram',
      title: 'Two ways to share',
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
            'Bearer token (credential file) or OIDC federation',
            'Read with pandas, Spark, Power BI and other clients',
            'Recipient needs no Databricks account',
            'Activation link sent to the recipient',
          ],
        },
      },
      caption:
        'Tables with row filters or column masks cannot be shared. Share a view that selects only the permitted rows and columns instead.',
    },
    {
      id: 'concept-federation',
      type: 'concept',
      title: 'Lakehouse Federation: querying data where it lives',
      body: 'Sharing is about data leaving your platform. **Lakehouse Federation** is the opposite direction: querying an **external database** (PostgreSQL, MySQL, SQL Server, Oracle, Snowflake, Redshift, BigQuery…) from Databricks **without copying it**.\n\nTwo objects set it up. A **connection** holds the host and credentials. A **foreign catalog** mirrors one external database inside Unity Catalog, so its tables appear as `foreign_catalog.schema.table` and are governed by normal grants. Queries are pushed down to the source over JDBC.\n\nForeign tables are **read-only**. Every query hits the source system live, at the source’s speed and adding to the source’s load.',
      takeaways: [
        'Connection (credentials) + foreign catalog (mirrored database).',
        'Read-only, queried live, governed by Unity Catalog grants.',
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
            'No copy; always current',
            'Read-only; load lands on the source database',
            'Ad hoc analysis, proofs of concept, migrations',
          ],
        },
        right: {
          label: 'Ingestion (Lakeflow Connect)',
          sublabel: 'data copied into Delta tables',
          tone: 'good',
          items: [
            'Incremental copy into Unity Catalog tables',
            'Fast at volume; full Delta features',
            'Production pipelines and heavy, repeated queries',
          ],
        },
      },
      caption: 'Databricks recommends ingestion when performance on large volumes and low latency matter.',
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
        b: 'Federation queries the source in place, read-only, through a foreign catalog governed by Unity Catalog: ideal for ad hoc and migration work.',
        c: 'Delta Sharing shares data out of a Databricks or Delta Sharing provider; a PostgreSQL database is neither.',
        d: 'A CSV export is a copy, immediately stale, and outside the source’s governance.',
      },
      explanation:
        '**Lakehouse Federation** leaves data in the external database and queries it live through a **connection** and a **foreign catalog**. Access is read-only and governed by Unity Catalog. It suits ad hoc analysis, proofs of concept and migrations. For repeated, high-volume or low-latency workloads, Databricks recommends ingesting with Lakeflow Connect instead.',
      examObjective:
        'Prioritize between Auto Loader, Lakeflow Connect (standard and managed connectors), partner connectors, and other ingestion methods based on technical requirements such as data volume, ingestion frequency, data types, and governance needs with Unity Catalog.',
    },
    {
      id: 'concept-layout',
      type: 'concept',
      title: 'Laying out catalogs: environments and business units',
      body: 'Catalogs are the natural boundary for both isolation and permissions. The recommended patterns:\n\n• **A catalog per environment**: `dev`, `staging`, `prod`. The same code runs against each environment by switching the catalog name. A bug in dev cannot overwrite production tables.\n• **A catalog per business unit**: `finance`, `marketing`, granted to that unit’s groups. Often combined with the environment: `prod_finance`.\n• **Groups, not users**: `finance_engineers`, `finance_analysts`, each granted on its catalogs.\n\nBy default every catalog is reachable from **every workspace attached to the metastore** (privileges still apply). **Workspace-catalog binding** restricts a catalog to named workspaces, optionally read-only. Then `prod` can only be written from the production workspace.',
      takeaways: [
        'Catalog per environment and/or business unit.',
        'Grant catalogs to groups.',
        'Workspace binding limits which workspaces can reach a catalog.',
      ],
    },
    {
      id: 'example-layout',
      type: 'example',
      title: 'One business unit, three environments',
      code: {
        language: 'sql',
        content:
          "CREATE CATALOG dev_finance;\nCREATE CATALOG prod_finance;\n\nGRANT USE CATALOG, CREATE SCHEMA, USE SCHEMA, SELECT, MODIFY\n  ON CATALOG dev_finance TO `finance_engineers`;\n\nGRANT USE CATALOG, USE SCHEMA, SELECT ON CATALOG prod_finance TO `finance_analysts`;\nGRANT USE CATALOG, USE SCHEMA, SELECT, MODIFY ON CATALOG prod_finance TO `finance-prod-sp`;\n-- only the production service principal writes to prod\n\n-- Then in Catalog Explorer → prod_finance → Workspaces:\n-- clear \"All workspaces have access\", assign the prod workspace",
      },
      explanation:
        'Engineers build freely in dev. In production, people read and only the deployment service principal writes. Binding hides the catalog from dev and staging workspaces, even from someone holding a grant. Binding is set in Catalog Explorer or with the Databricks CLI.',
    },
    {
      id: 'tf-binding',
      type: 'truefalse',
      statement:
        'A user with `SELECT` on a table in `prod_finance` can query it from any workspace, even after `prod_finance` has been bound to only the production workspace.',
      answer: false,
      explanation:
        'Workspace-catalog binding is checked in addition to privileges. Once a catalog is bound to specific workspaces, access from any other workspace is denied, even for users with explicit grants. Unbound catalogs are reachable from every workspace attached to the metastore.',
    },
    {
      id: 'flash-sharing',
      type: 'flashcard',
      front: 'Delta Sharing vs Lakehouse Federation — which direction does data go, and is it copied?',
      back: '**Delta Sharing** (now OpenSharing): your data **out** to another organization, live, no copy. **Lakehouse Federation**: an external database **in** to Databricks as a read-only foreign catalog, queried live, no copy.',
    },
    {
      id: 'recap',
      type: 'recap',
      title: 'You now govern data beyond access',
      points: [
        '**Lineage**: automatic, table + column level, all languages; Catalog Explorer or `system.access.*_lineage`; `BROWSE` to view.',
        '**System tables** in the `system` catalog: audit, lineage, billing, jobs, compute, queries. Access must be granted explicitly.',
        '**Audit logs**: query `system.access.audit`, or deliver JSON to storage (~15 min).',
        '**Delta Sharing / OpenSharing**: shares, recipients, providers; live and read-only; Databricks-to-Databricks or open.',
        '**Lakehouse Federation**: connection + foreign catalog; read-only; ingest instead for volume and speed.',
        'Catalog per environment / business unit, granted to groups, bound to the right workspaces.',
      ],
      closing:
        'That completes the course: platform → ingest → transform → orchestrate → ship → tune → govern. Before booking the exam, take each module quiz and work through your review list until you can explain every right answer. Then reread the official exam guide’s outline line by line: each line should name something you can explain. 🎓',
    },
  ],
}
