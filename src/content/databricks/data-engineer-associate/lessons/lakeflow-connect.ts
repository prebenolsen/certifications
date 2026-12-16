import type { Lesson } from '@/types/content'

/**
 * Lesson: Lakeflow Connect (managed vs standard connectors), how database
 * connectors work, history tracking (SCD 1/2), Lakehouse Federation as the
 * query-in-place alternative, partner connectors, and choosing an ingestion
 * method.
 * Maps to exam Section 2 (configure Lakeflow Connect; prioritize between
 * ingestion methods; ingest semi-structured data via managed connectors).
 *
 * v2: JDBC/REST moved to its own lesson (jdbc-rest-ingestion); the old
 * concept-jdbc-rest card stays as a short pointer. "Standard connectors" is
 * now described accurately (Auto Loader and streaming sources, not "files and
 * message buses you configure a bit more").
 */
export const lakeflowConnectLesson: Lesson = {
  id: 'lakeflow-connect',
  title: 'Lakeflow Connect & choosing your ingestion method',
  summary:
    'Managed connectors for databases and SaaS apps, how they capture changes and keep history, when to federate instead of ingest, and a decision guide for every ingestion option.',
  status: 'complete',
  cards: [
    {
      id: 'hook',
      type: 'scenario',
      eyebrow: 'Why this matters',
      title: 'The data is not in files',
      body: 'The CRM data lives in **Salesforce**. Orders sit in **SQL Server**. HR runs on **Workday**. None of this data arrives as files in cloud storage, so COPY INTO and Auto Loader can’t reach it.\n\nYou could build exports, schedule and parse them, and track changes yourself. Or use a connector that already does all of that work.',
      atWork:
        'In most companies the highest-value data (CRM, ERP, finance, HR) lives behind databases and SaaS APIs, not in file drops.',
    },
    {
      id: 'concept-lakeflow-connect',
      type: 'concept',
      title: 'Lakeflow Connect: managed and standard connectors',
      body: '**Lakeflow Connect** is the ingestion part of Lakeflow. It offers two levels of automation.\n\n**Managed connectors** are fully hosted. You choose a source, supply its credentials, pick the tables or objects, and set a schedule. Databricks handles authentication, **incremental change capture**, retries and schema changes, with no pipeline code.\n\n**Standard connectors** are the customizable layer: Auto Loader for cloud storage, and Structured Streaming sources for Kafka, Kinesis, Pub/Sub and similar. You write and own the code. Current docs call these the *customizable SQL and Spark APIs*.\n\nDatabricks’ advice: use the most managed option that supports your source, and drop down a layer only when it doesn’t.',
      takeaways: [
        'Managed connectors: databases and SaaS apps, hosted, no code.',
        'Standard connectors: files and message buses, your code.',
        'Both kinds of connector land data in Unity Catalog–governed tables.',
      ],
    },
    {
      id: 'concept-managed-how',
      type: 'concept',
      title: 'What a managed connector actually runs',
      body: 'A managed connector is built on **Lakeflow pipelines** and runs on **serverless** compute, so there are no clusters to size. The connector writes to **streaming tables** in the catalog and schema you choose, governed by Unity Catalog from the first row.\n\nThe **first run is a full load** of each selected table (the *snapshot*). Every later run is **incremental**: only rows inserted, updated or deleted since the previous run. Credentials sit in a Unity Catalog **connection** object, governed and never in code.',
      takeaways: [
        'A managed connector is a serverless Lakeflow pipeline under the hood.',
        'Destination = streaming tables in Unity Catalog.',
        'Full snapshot first, incremental changes after.',
      ],
    },
    {
      id: 'concept-categories',
      type: 'concept',
      title: 'Which sources have managed connectors',
      body: 'The list of managed connectors grows every few months; the categories are stable:\n\n• **Databases**, with change data capture (CDC): **SQL Server, MySQL, PostgreSQL, Oracle**.\n• **SaaS applications**: **Salesforce, Workday, ServiceNow, Google Analytics, Dynamics 365, NetSuite, HubSpot, Jira, Zendesk**, ad platforms and dozens more.\n• **File sources** outside cloud storage: **SharePoint, Google Drive**.\n• **Message buses**: Kafka and others, newer and partly in preview.\n\nIf a source isn’t on the list, the answer is a standard connector, a partner tool, or your own code.',
      takeaways: [
        'Databases (CDC), SaaS apps, SharePoint/Google Drive, message buses.',
        'Cloud object storage has no managed connector; Auto Loader reads it.',
      ],
    },
    {
      id: 'concept-db-architecture',
      type: 'concept',
      title: 'Database connectors: gateway + pipeline',
      body: 'Database connectors read the database’s **change log**. This is CDC (change data capture): the database’s own record of every insert, update and delete. The connector’s work is split in two.\n\nThe **ingestion gateway** runs continuously as its own job, close to the database. The gateway extracts snapshots and changes and writes them to **staging storage**, a Unity Catalog volume.\n\nThe **ingestion pipeline** runs on a schedule. The pipeline reads the staged changes and applies them to the destination **streaming tables**.\n\nThe split captures changes continuously, before the database purges its log. The more expensive apply step runs only as often as the business needs. SaaS connectors need no gateway: the pipeline calls the app’s API directly.',
      takeaways: [
        'Gateway = continuous extraction to a staging volume.',
        'Pipeline = scheduled apply into streaming tables.',
        'SaaS connectors: pipeline only, no gateway.',
      ],
    },
    {
      id: 'diagram-db-connector',
      type: 'diagram',
      title: 'A managed database connector',
      spec: {
        kind: 'flow',
        steps: [
          { label: 'SQL Server', sublabel: 'change log enabled', tone: 'neutral' },
          { label: 'Ingestion gateway', sublabel: 'always on', tone: 'accent' },
          { label: 'Staging volume', sublabel: 'Unity Catalog', tone: 'neutral' },
          { label: 'Ingestion pipeline', sublabel: 'scheduled, serverless', tone: 'brand' },
          { label: 'Streaming tables', sublabel: 'one per source table', tone: 'good' },
        ],
        arrows: ['CDC', 'stage changes', 'read', 'apply'],
      },
      caption: 'Capture continuously, apply on a schedule.',
    },
    {
      id: 'concept-scd',
      type: 'concept',
      title: 'History tracking: SCD type 1 or type 2',
      body: 'When a source row changes, the destination can overwrite the old version or keep both versions. Managed connectors call this choice **history tracking**.\n\n**SCD type 1** (the **default**): the destination holds only the **current** version of each row. An update overwrites, a delete removes.\n\n**SCD type 2** (opt-in): every change adds a new version, and older versions are closed off with `__START_AT` / `__END_AT` columns. The row with an empty `__END_AT` is current. Use type 2 when someone needs to ask “what was this customer’s tier last March?”\n\nSet the SCD type per table in the UI (*History tracking*) or with `scd_type: SCD_TYPE_2` in the pipeline’s table configuration. Not every connector supports type 2.',
      takeaways: [
        'Default = SCD type 1 (latest only).',
        'SCD type 2 = full history, opt-in per table.',
      ],
    },
    {
      id: 'mcq-scd',
      type: 'mcq',
      question:
        'A Salesforce managed connector ingests the Account object. Auditors now need to see every past value of each account’s `Tier` field, not just the current one. What should the engineer configure?',
      options: [
        { id: 'a', text: 'Turn on history tracking (SCD type 2) for the Account table in the connector’s configuration.' },
        { id: 'b', text: 'Nothing: managed connectors keep every version of every row by default.' },
        { id: 'c', text: 'Use Delta time travel on the streaming table indefinitely instead.' },
        { id: 'd', text: 'Switch the ingestion pipeline to continuous mode.' },
      ],
      correct: ['a'],
      optionFeedback: {
        a: 'Correct: SCD type 2 keeps every version of each row with `__START_AT` / `__END_AT` validity columns.',
        b: 'The default is SCD type 1: only the latest version is kept, and updates overwrite.',
        c: 'Time travel is limited by retention (about 7 days of data files by default) and is not a history model.',
        d: 'Continuous mode changes how often changes are applied, not whether history is kept.',
      },
      explanation:
        'Lakeflow Connect managed connectors default to **SCD type 1**: the destination streaming table holds only the current version of each row. Enabling **history tracking (SCD type 2)** for a table keeps every version, with `__START_AT` and `__END_AT` marking when each was valid. Not every connector supports type 2.',
      examObjective:
        'Configure Lakeflow Connect to reliably ingest data from diverse enterprise sources into Unity Catalog–governed tables.',
    },
    {
      id: 'concept-configure',
      type: 'concept',
      title: 'Configuring a managed connector',
      body: 'The flow is the same for every source (UI: *Add data* → pick the connector):\n\n1. **Connection**: create or pick a Unity Catalog connection holding the source credentials (needs `CREATE CONNECTION`, or `USE CONNECTION` on an existing connection).\n2. **Source**: select the tables, objects or reports to ingest. For databases, also the gateway and its staging location.\n3. **Destination**: catalog and schema for the streaming tables (`USE CATALOG`, `USE SCHEMA`, `CREATE TABLE`).\n4. **Settings**: history tracking per table, and a schedule.\n\nThe same configuration can be defined as code with the Databricks API, CLI or Declarative Automation Bundles (a project folder that defines Databricks resources as code; module 5). The connector configuration then moves through dev, test and prod like any other pipeline.',
      takeaways: [
        'Connection → source objects → destination schema → schedule.',
        'Credentials live in a Unity Catalog connection, never in code.',
      ],
    },
    {
      id: 'concept-semistructured',
      type: 'concept',
      title: 'Semi-structured data is welcome',
      body: 'JSON with nested objects and arrays needs no flattening before ingest. Delta tables store **structs, arrays and maps** natively, and connectors and Auto Loader ingest these nested types as they are. A SaaS API payload lands with its nesting intact.\n\nThe usual pattern: land nested data raw in **bronze**. Then, on the way to silver, flatten what analytics needs with dot paths like `payload.user.id` and `explode()` for arrays. Module 3 does exactly that flattening.',
      takeaways: [
        'Ingest nested JSON as-is into bronze Delta tables.',
        'Flatten later, deliberately, on the way to silver.',
      ],
    },
    {
      id: 'concept-federation',
      type: 'concept',
      title: 'Lakehouse Federation: query data where it lives',
      body: 'Sometimes nobody needs a copy. **Lakehouse Federation** lets Databricks **query an external database in place**. You create a Unity Catalog **connection** to, say, PostgreSQL or Snowflake, then a **foreign catalog** that mirrors the database’s schemas and tables. Queries are pushed down to the source over JDBC, and results come back live.\n\nFederation is **read-only**, copies nothing, and every query puts load on the source system. Databricks positions federation for ad hoc queries, proofs of concept and migrations. When volume, performance or latency matter, or the source can’t take the extra load, **ingest** with Lakeflow Connect instead.',
      takeaways: [
        'Federation = query in place via a foreign catalog; read-only; no copy.',
        'Lakeflow Connect = copy into Delta streaming tables; incremental.',
        'Federation and Lakeflow Connect are both governed by Unity Catalog.',
      ],
    },
    {
      id: 'diagram-federation-connect',
      type: 'diagram',
      title: 'Federate or ingest?',
      spec: {
        kind: 'compare',
        left: {
          label: 'Lakehouse Federation',
          sublabel: 'query in place',
          tone: 'accent',
          items: [
            'Connection + foreign catalog',
            'Data stays in the source; read-only',
            'Every query hits the source system',
            'Ad hoc, POCs, migration, occasional joins',
          ],
        },
        right: {
          label: 'Lakeflow Connect',
          sublabel: 'ingest a copy',
          tone: 'brand',
          items: [
            'Connection + ingestion pipeline',
            'Copied into Delta streaming tables',
            'Queries never touch the source',
            'High volume, performance, history (SCD 2)',
          ],
        },
      },
      caption: 'Databricks recommends Lakeflow Connect when performance on higher data volumes and lower latency are priorities.',
    },
    {
      id: 'mcq-federation',
      type: 'mcq',
      question:
        'Analysts occasionally need to join a small PostgreSQL reference table with lakehouse data. The data must not be copied into Databricks, and the source team accepts the occasional query load. What is the best fit?',
      options: [
        { id: 'a', text: 'A Lakeflow Connect managed PostgreSQL connector with SCD type 2.' },
        { id: 'b', text: 'Lakehouse Federation: a connection and a foreign catalog for the PostgreSQL database.' },
        { id: 'c', text: 'A nightly JDBC notebook that overwrites a Delta copy.' },
        { id: 'd', text: 'Auto Loader pointed at the PostgreSQL server.' },
      ],
      correct: ['b'],
      optionFeedback: {
        a: 'Managed connectors ingest (copy) data into streaming tables, which the requirement rules out.',
        b: 'Correct: federation queries PostgreSQL in place, read-only, through a Unity Catalog foreign catalog.',
        c: 'A nightly JDBC notebook also makes a copy, and it is custom code to maintain.',
        d: 'Auto Loader reads files from cloud storage; it cannot query a database.',
      },
      explanation:
        '**Lakehouse Federation** exposes an external database as a Unity Catalog **foreign catalog** (via a **connection**) and pushes queries down to it: no copy, read-only, governed. Federation suits occasional or ad hoc access. **Lakeflow Connect** copies data into Delta streaming tables and is preferred when volume, performance or latency matter.',
      examObjective:
        'Prioritize between Auto Loader, Lakeflow Connect (standard and managed connectors), partner connectors, and other ingestion methods based on technical requirements such as data volume, ingestion frequency, data types, and governance needs with Unity Catalog.',
    },
    {
      id: 'concept-partners',
      type: 'concept',
      title: 'Partner connectors',
      body: 'Third-party ingestion tools (Fivetran, Qlik, Informatica and others) cover sources Lakeflow Connect doesn’t, or that a company already licenses. Partner tools write into Delta tables in Unity Catalog like any other client.\n\n**Partner Connect** is the shortcut for trying a partner tool. From the workspace, Partner Connect creates a trial account with a chosen partner and connects it to your workspace’s compute and credentials. Partner Connect is a setup helper, not part of Lakeflow Connect.\n\nThe trade-off against a managed connector: another vendor, another bill, another place where credentials and run history live.',
      takeaways: [
        'Partner tools fill source gaps; they still land in Unity Catalog.',
        'Partner Connect = guided trial setup for partner tools.',
      ],
    },
    {
      id: 'concept-jdbc-rest',
      type: 'concept',
      title: 'No connector? Code the pull yourself',
      body: 'For sources with no managed connector and no federation support, notebooks can reach out directly: **JDBC** for databases, **REST** clients for APIs. The data lands in a volume as raw files or directly in a Delta table. A **Lakeflow Job** schedules the notebook and supplies retries, alerts and run history.\n\nCustom code is the most flexible option and the most work to own, so it comes last in the decision order. The next lesson covers custom pulls properly.',
      takeaways: [
        'JDBC for databases; REST for APIs; scheduled by Lakeflow Jobs.',
        'Prefer a connector or federation when one exists.',
      ],
    },
    {
      id: 'diagram-sources',
      type: 'diagram',
      title: 'Every road leads to Unity Catalog',
      spec: {
        kind: 'flow',
        steps: [
          { label: 'Sources', sublabel: 'SaaS · databases · APIs · files · streams', tone: 'neutral' },
          { label: 'Ingestion layer', sublabel: 'managed connectors · Auto Loader · COPY INTO · partner tools · notebooks', tone: 'brand' },
          { label: 'Governed Delta tables', sublabel: 'catalog.schema.table', tone: 'good' },
        ],
        arrows: [null, 'one governance model'],
      },
      caption:
        'The method varies by source; the destination doesn’t: Delta tables governed by Unity Catalog, with permissions, lineage and audit from the first row.',
    },
    {
      id: 'concept-choosing',
      type: 'concept',
      title: 'The decision guide',
      body: 'Ask in this order:\n\n**Where is the data?**\n• Database or SaaS app with a managed connector → **Lakeflow Connect**.\n• Files in cloud storage or a volume → **Auto Loader**, or **COPY INTO** for simple scheduled SQL loads.\n• Message bus → **Structured Streaming**, or a managed connector if one exists.\n• API with no connector → **REST in a notebook**.\n\n**Copy or query in place?** Occasional reads, no copy wanted → **Lakehouse Federation**.\n\n**How much, how often?** Huge file counts or continuous arrival → Auto Loader with file events. Hourly or nightly → any of these tools with an `availableNow` or scheduled trigger.\n\n**Governance?** Every route should land in Unity Catalog. A tool that bypasses Unity Catalog, such as a mount with access keys, loses points.',
      takeaways: [
        'Source type first, then copy vs federate, then volume and frequency, then governance.',
        'Partner connectors fill gaps the native options don’t cover.',
      ],
    },
    {
      id: 'mistake-csv-everything',
      type: 'mistake',
      title: 'The CSV-export reflex',
      myth: '“Easiest way to get Salesforce data in: schedule a CSV export to S3 and Auto Load it.”',
      reality:
        'A scheduled CSV export builds a second, fragile pipeline to avoid using the tool built for the job: an export job, file naming conventions, partial exports, no change capture, no deletes. A **managed connector** handles authentication, incremental sync, deletes, schema drift and history tracking. Export-to-file is the fallback, not the default.',
    },
    {
      id: 'mcq-choose',
      type: 'mcq',
      question:
        'Match the tool to the job:\n(1) nightly sync of a SQL Server orders database, including deletes;\n(2) continuous ingestion of millions of small JSON events landing in S3;\n(3) weekly pull from a small vendor REST API with no connector available.',
      options: [
        { id: 'a', text: '1 → Auto Loader · 2 → Lakeflow Connect managed connector · 3 → COPY INTO' },
        { id: 'b', text: '1 → Lakeflow Connect managed connector · 2 → Auto Loader · 3 → REST client in a notebook, scheduled with Lakeflow Jobs' },
        { id: 'c', text: '1 → COPY INTO · 2 → REST client in a notebook · 3 → Auto Loader' },
        { id: 'd', text: 'All three → Auto Loader, since it handles any source' },
      ],
      correct: ['b'],
      optionFeedback: {
        a: 'Auto Loader reads files, not databases, and COPY INTO cannot call an API.',
        b: 'Correct: database with CDC → managed connector; files at scale → Auto Loader; API without a connector → notebook code on a schedule.',
        c: 'COPY INTO reads files, not a database. A REST client is the wrong tool for millions of files in S3. Auto Loader cannot call an API.',
        d: 'Auto Loader only ingests files from cloud storage or volumes; it cannot query databases or call APIs.',
      },
      explanation:
        'The source picks the tool. **Lakeflow Connect managed connectors** handle databases and SaaS apps, including change capture and deletes. **Auto Loader** ingests files from cloud storage at any scale. **Custom code** (JDBC or REST in a notebook, scheduled by Lakeflow Jobs) covers sources nothing else supports.',
      examObjective:
        'Prioritize between Auto Loader, Lakeflow Connect (standard and managed connectors), partner connectors, and other ingestion methods based on technical requirements such as data volume, ingestion frequency, data types, and governance needs with Unity Catalog.',
    },
    {
      id: 'tf-governance',
      type: 'truefalse',
      statement:
        'Data ingested through Lakeflow Connect managed connectors lands in Unity Catalog–governed tables.',
      answer: true,
      explanation:
        'Managed connectors write to **streaming tables** in a Unity Catalog catalog and schema you choose, and store source credentials in a Unity Catalog **connection**. Permissions, lineage and auditing cover connector-ingested data like any other table.',
    },
    {
      id: 'flash-connect',
      type: 'flashcard',
      front: 'Managed connector defaults: what compute does the connector run on, what does it write, and what history does it keep?',
      back: '**Serverless** Lakeflow pipeline · writes **streaming tables** in Unity Catalog · **SCD type 1** (latest only) unless history tracking (SCD type 2) is enabled. First run = full snapshot, then incremental.',
    },
    {
      id: 'recap',
      type: 'recap',
      title: 'You can now ingest from enterprise systems',
      points: [
        'Managed connectors: hosted, serverless, write streaming tables; snapshot then incremental.',
        'Standard connectors: Auto Loader and streaming sources; you own the code.',
        'Database connectors: continuous **gateway** to a staging volume + scheduled **pipeline**.',
        'History tracking: SCD type 1 by default; type 2 opt-in.',
        '**Lakehouse Federation** queries in place (read-only, no copy); Lakeflow Connect copies.',
        'Partner tools and Partner Connect fill gaps; custom JDBC/REST comes last.',
      ],
      closing: 'Next, the last resort that is still on the exam: **custom pulls with JDBC and REST**. 🛠️',
    },
  ],
}
