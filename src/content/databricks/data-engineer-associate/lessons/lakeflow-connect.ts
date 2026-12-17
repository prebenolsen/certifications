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
      body: 'The CRM data lives in **Salesforce**. Orders sit in **SQL Server**. HR runs on **Workday**. None of this data arrives as files in cloud storage, so COPY INTO and Auto Loader can’t reach it.\n\nYou could build exports, schedule and parse them, and track changes yourself. A **Lakeflow Connect** managed connector does all of that work for you.',
      atWork:
        'In most companies the highest-value data (CRM, ERP, finance, HR) lives behind databases and SaaS APIs, not in file drops.',
    },
    {
      id: 'concept-lakeflow-connect',
      type: 'concept',
      title: 'Lakeflow Connect: managed and standard connectors',
      body: '**Lakeflow Connect** is the ingestion part of Lakeflow. It offers two levels of automation.\n\n**Managed connectors** are fully hosted. You choose a source, supply its credentials, pick the tables or objects, and set a schedule. Databricks handles authentication, **incremental change capture**, retries and schema changes, and you write no pipeline code.\n\n**Standard connectors** are the customizable layer: Auto Loader for cloud storage and SFTP servers, and Structured Streaming sources for Kafka, Kinesis, Pub/Sub and similar message buses. You write and own the code.\n\nDatabricks’ advice is to start with a managed connector, and use a standard connector when no managed connector fits your source.',
      takeaways: [
        'Managed connectors: mainly databases and SaaS apps; hosted by Databricks, no code.',
        'Standard connectors: files and message buses; you write the code.',
        'Both kinds of connector land data in Unity Catalog–governed tables.',
      ],
    },
    {
      id: 'concept-managed-how',
      type: 'concept',
      title: 'What a managed connector runs',
      body: 'A managed connector runs as a **Lakeflow pipeline** that Databricks builds for you, called the *ingestion pipeline*. The ingestion pipeline runs on **serverless** compute, so the pipeline has no cluster for you to size. The ingestion pipeline writes to **streaming tables** in the Unity Catalog catalog and schema you choose.\n\nThe **first run is a full load** of each selected table (the *snapshot*). Later runs are **incremental** when the source supports it: they load only rows inserted, updated or deleted since the previous run.\n\nThe source credentials are stored in a Unity Catalog **connection** object, never in code.',
      takeaways: [
        'A managed connector’s ingestion pipeline is a serverless Lakeflow pipeline.',
        'The destination is streaming tables in Unity Catalog.',
        'The first run loads a full snapshot; later runs load only changes.',
      ],
    },
    {
      id: 'concept-categories',
      type: 'concept',
      title: 'Which sources have managed connectors',
      body: 'The list of managed connectors keeps growing. The main categories are:\n\n• **Databases**: **SQL Server, MySQL, PostgreSQL, Oracle**. These connectors use **change data capture (CDC)**: a technique that captures each insert, update and delete in a database, so that only the changes are copied. *Query-based* connectors are an alternative without CDC: they query the database for changed rows on a schedule.\n• **SaaS applications**: **Salesforce, Workday, ServiceNow, Google Analytics, Dynamics 365, NetSuite, HubSpot, Jira, Zendesk**, ad platforms and dozens more.\n• **File sources** outside cloud storage: **SharePoint, Google Drive**.\n• **Message buses**: **Kafka** and **RabbitMQ**.\n\nFor a source without a managed connector, use a standard connector, a partner tool, or your own code.',
      takeaways: [
        'Managed connectors cover databases (with CDC), SaaS apps, SharePoint and Google Drive, and some message buses.',
        'Cloud object storage has no managed connector; Auto Loader reads it.',
      ],
    },
    {
      id: 'concept-db-architecture',
      type: 'concept',
      title: 'Database connectors: gateway + pipeline',
      body: 'A database records inserts, updates and deletes in a **change log**. Database connectors perform CDC by reading that log. The standard setup has two parts:\n\n• The **ingestion gateway** runs continuously, on classic compute. The gateway extracts the snapshot and the changes, and writes both to **staging storage**, a Unity Catalog volume.\n• The **ingestion pipeline** runs on a schedule, on serverless compute. The pipeline applies the staged changes to the destination **streaming tables**.\n\nThe gateway runs continuously because databases delete old log entries. If a log entry is deleted before the gateway reads it, the change is missed and the table needs a full refresh. The pipeline can run less often, because the changes wait in staging.\n\nSaaS connectors need no gateway: the pipeline calls the app’s API directly.',
      takeaways: [
        'The gateway extracts changes continuously to a staging volume.',
        'The pipeline applies the staged changes to streaming tables on a schedule.',
        'SaaS connectors have a pipeline but no gateway.',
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
          { label: 'Ingestion gateway', sublabel: 'always on, classic compute', tone: 'accent' },
          { label: 'Staging volume', sublabel: 'Unity Catalog', tone: 'neutral' },
          { label: 'Ingestion pipeline', sublabel: 'scheduled, serverless', tone: 'brand' },
          { label: 'Streaming tables', sublabel: 'one per source table', tone: 'good' },
        ],
        arrows: ['CDC', 'stage changes', 'read', 'apply'],
      },
      caption: 'The gateway captures changes continuously. The pipeline applies the changes on a schedule.',
    },
    {
      id: 'concept-scd',
      type: 'concept',
      title: 'History tracking: SCD type 1 or type 2',
      body: 'When a source row changes, the destination can overwrite the old version or keep both versions. Managed connectors call this choice **history tracking**. SCD stands for *slowly changing dimension*, the data-warehouse term for a table whose rows change over time.\n\n**SCD type 1** (the **default**): the destination holds only the **current** version of each row. An update overwrites the row, and a delete removes the row.\n\n**SCD type 2** (opt-in): every change adds a new version, and the `__START_AT` and `__END_AT` columns show when each version was valid. The current version has NULL in `__END_AT`. Use type 2 when someone needs to ask “what was this customer’s tier last March?”\n\nSet the SCD type per table in the UI (*History tracking*) or with `scd_type: SCD_TYPE_2` in the pipeline’s table configuration. Not every connector supports type 2.',
      takeaways: [
        'The default is SCD type 1: only the latest version of each row.',
        'SCD type 2 keeps every version of each row; turn it on per table.',
      ],
    },
    {
      id: 'mcq-scd',
      type: 'mcq',
      question:
        'A Salesforce managed connector ingests the Account object. From now on, every change to an account’s `Tier` field must stay visible to auditors, not only the current value. What should the engineer configure?',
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
        c: 'Time travel is limited by retention (deleted data files are kept for 7 days by default), so it cannot serve as a permanent history.',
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
      title: 'Configuring a managed connector in four steps',
      body: 'The steps are similar for every source. In the UI, choose *Add data* and pick the connector:\n\n1. **Connection**: create or pick a Unity Catalog connection with the credentials for the source.\n2. **Source**: select the tables, objects or reports to ingest. For databases, also set up the gateway and its staging location.\n3. **Destination**: the catalog and schema where the streaming tables are created.\n4. **Settings**: history tracking per table, and a schedule.\n\nYou can also define the configuration as code, through the API, the CLI or **Declarative Automation Bundles**, formerly Databricks Asset Bundles. A bundle is a project folder that defines Databricks resources as code, ready to deploy to dev, test and prod (Module 5).',
      takeaways: [
        'The steps are connection, source objects, destination schema, then history and schedule.',
        'Credentials live in a Unity Catalog connection, never in code.',
      ],
    },
    {
      id: 'concept-connector-privileges',
      type: 'concept',
      title: 'Privileges for setting up a managed connector',
      body: 'Whoever sets up the connector needs Unity Catalog privileges in two places:\n\n• **On the connection**: `CREATE CONNECTION` on the metastore to create a new connection, or `USE CONNECTION` to use an existing one.\n• **On the destination**: `USE CATALOG` on the catalog, and `USE SCHEMA` and `CREATE TABLE` on the schema. A database connector also needs `CREATE VOLUME` on the schema that holds the staging volume.\n\nWith `USE CONNECTION`, a colleague can build an ingestion pipeline without ever seeing the source’s password.',
      takeaways: [
        'A new connection needs `CREATE CONNECTION`; an existing connection needs `USE CONNECTION`.',
        'The destination needs `USE CATALOG`, `USE SCHEMA` and `CREATE TABLE`.',
      ],
    },
    {
      id: 'concept-semistructured',
      type: 'concept',
      title: 'Semi-structured data: ingest it nested, flatten it later',
      body: 'JSON with nested objects and arrays needs no flattening before ingest. Delta tables store **structs, arrays and maps** natively, so a nested record can be stored with its nesting intact. Auto Loader keeps the nested types when `cloudFiles.inferColumnTypes` is true.\n\nThe usual pattern is to land nested data raw in **bronze**. Then, on the way to silver, flatten what analytics needs with dot paths like `payload.user.id` and `explode()` for arrays. Module 3 covers flattening in detail.',
      takeaways: [
        'Ingest nested JSON into bronze Delta tables without flattening it.',
        'Flatten the fields analytics needs on the way to silver.',
      ],
    },
    {
      id: 'concept-federation',
      type: 'concept',
      title: 'Lakehouse Federation: query data where it lives',
      body: 'Some queries don’t need a copy of the data. **Lakehouse Federation** lets Databricks **query an external database in place**. You create a Unity Catalog **connection** to, say, PostgreSQL or Snowflake, then a **foreign catalog** that mirrors the database’s schemas and tables. Queries are pushed down to the source over JDBC, so results always show the current data.\n\nFederation is **read-only** and copies nothing, but every query puts load on the source system. Federation suits ad hoc queries, proofs of concept and migrations. When data volumes are high, queries must be fast, or the source can’t take the extra load, **ingest** with Lakeflow Connect instead.',
      takeaways: [
        'Federation queries data in place through a foreign catalog; read-only, no copy.',
        'Lakeflow Connect copies data into Delta streaming tables, incrementally.',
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
            'Ad hoc queries, proofs of concept, migrations',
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
            'High volumes, fast queries, history (SCD type 2)',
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
      body: 'Third-party ingestion tools (Fivetran, Qlik, Informatica and others) cover sources Lakeflow Connect doesn’t, or that a company already licenses. Partner tools write into Delta tables in Unity Catalog like any other client.\n\n**Partner Connect** is the shortcut for trying a partner tool. From the workspace, Partner Connect creates a trial account with a chosen partner and connects it to your workspace’s compute and credentials. Partner Connect is a setup helper, not part of Lakeflow Connect.\n\nCompared with a managed connector, a partner tool adds another vendor, another bill, and another place where credentials and run history are stored.',
      takeaways: [
        'Partner tools cover sources that Lakeflow Connect doesn’t, and still write to Unity Catalog tables.',
        'Partner Connect sets up a trial of a partner tool; it is not part of Lakeflow Connect.',
      ],
    },
    {
      id: 'concept-jdbc-rest',
      type: 'concept',
      title: 'No connector: pull the data with your own code',
      body: 'For sources with no managed connector and no federation support, notebooks can reach out directly: **JDBC** for databases, **REST** clients for APIs. The data lands in a volume as raw files or directly in a Delta table. A **Lakeflow Job** schedules the notebook and supplies retries, alerts and run history.\n\nCustom code is the most flexible option and the most work to own, so it comes last in the decision order. The next lesson covers custom pulls in detail.',
      takeaways: [
        'JDBC for databases; REST for APIs; scheduled by Lakeflow Jobs.',
        'Prefer a connector or federation when one exists.',
      ],
    },
    {
      id: 'diagram-sources',
      type: 'diagram',
      title: 'Every ingestion method ends in Unity Catalog tables',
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
        'The ingestion method depends on the source. The destination is the same for all methods: Delta tables governed by Unity Catalog, with permissions, lineage and audit logs.',
    },
    {
      id: 'concept-choosing',
      type: 'concept',
      title: 'How to choose an ingestion method',
      body: 'Ask in this order:\n\n**Where is the data?**\n• Database or SaaS app with a managed connector: **Lakeflow Connect**.\n• Files in cloud storage or a volume: **Auto Loader**, or **COPY INTO** for simple scheduled SQL loads.\n• Message bus: a managed connector if one exists, otherwise **Structured Streaming**.\n• Database or API that no connector supports: **JDBC or REST code in a notebook**.\n\n**Copy or query in place?** For occasional reads of a database without a copy, use **Lakehouse Federation**.\n\n**How much, how often?** For huge file counts or continuous arrival, use Auto Loader with file events. For hourly or nightly loads, schedule the tool that fits the source.\n\n**Governance?** Data should land in Unity Catalog tables. Avoid setups that bypass Unity Catalog, such as a legacy DBFS mount with access keys.',
      takeaways: [
        'Decide by source type first, then copy or federate, then volume and frequency, then governance.',
        'Partner connectors cover sources that the Databricks options don’t.',
      ],
    },
    {
      id: 'mistake-csv-everything',
      type: 'mistake',
      title: 'Exporting Salesforce to CSV when a connector exists',
      myth: '“The easiest way to get Salesforce data in is to schedule a CSV export to S3 and load the files with Auto Loader.”',
      reality:
        'A scheduled CSV export adds an export job that you must build and maintain. You must also handle file naming, partial exports and changed columns, and work out which records were updated or deleted. A **managed connector** handles authentication, incremental loading, deletes, schema changes and history tracking. Export to files only when no connector supports the source.',
    },
    {
      id: 'mcq-choose',
      type: 'mcq',
      question:
        'Match the tool to the job:\n(1) nightly sync of a SQL Server orders database, including deletes;\n(2) continuous ingestion of millions of small JSON events landing in S3;\n(3) weekly pull from a small vendor REST API with no connector available.',
      options: [
        { id: 'a', text: '1 → Auto Loader · 2 → Lakeflow Connect managed connector · 3 → COPY INTO' },
        { id: 'b', text: '1 → Lakeflow Connect managed connector · 2 → Auto Loader · 3 → REST client in a notebook' },
        { id: 'c', text: '1 → COPY INTO · 2 → REST client in a notebook · 3 → Auto Loader' },
        { id: 'd', text: 'All three → Auto Loader, since it handles any source' },
      ],
      correct: ['b'],
      optionFeedback: {
        a: 'Auto Loader reads files, not databases, and COPY INTO cannot call an API.',
        b: 'Correct: a managed connector captures the database changes, including deletes. Auto Loader handles millions of files, and scheduled notebook code calls the API.',
        c: 'COPY INTO reads files, not a database. A REST client is the wrong tool for millions of files in S3. Auto Loader cannot call an API.',
        d: 'Auto Loader only ingests files from cloud storage or volumes; it cannot query databases or call APIs.',
      },
      explanation:
        'The source picks the tool. **Lakeflow Connect managed connectors** handle databases and SaaS apps, including change capture and deletes. **Auto Loader** ingests files from cloud storage at any scale. **Custom code** (JDBC or REST in a notebook, scheduled by Lakeflow Jobs) covers sources that no connector supports.',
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
      front: 'What compute does a managed connector’s ingestion pipeline run on, what does the pipeline write, and what history does the pipeline keep by default?',
      back: 'The ingestion pipeline runs on **serverless** compute and writes **streaming tables** in Unity Catalog. By default the tables keep only the latest version of each row (**SCD type 1**). The first run loads a full snapshot; later runs load only changes.',
    },
    {
      id: 'recap',
      type: 'recap',
      title: 'You can now ingest from enterprise systems',
      points: [
        'Managed connectors are hosted by Databricks and write streaming tables: first a full snapshot, then only changes.',
        'Standard connectors are Auto Loader and Structured Streaming sources; you write the code.',
        'Database connectors use a continuous **gateway** that fills a staging volume, and a scheduled **pipeline** that applies the changes.',
        'History tracking is SCD type 1 by default; type 2 must be turned on.',
        '**Lakehouse Federation** queries data in place (read-only, no copy); Lakeflow Connect copies the data.',
        'Partner tools cover sources without a Databricks connector; custom JDBC or REST code comes last.',
      ],
      closing: 'Next: **custom pulls with JDBC and REST**, for sources without a connector. 🛠️',
    },
  ],
}
