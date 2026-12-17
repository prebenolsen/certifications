import type { Lesson } from '@/types/content'

/**
 * Lesson: Unity Catalog's object model — metastore, catalogs, schemas, tables,
 * views, volumes, functions, storage credentials and external locations, plus
 * the DESCRIBE family for finding where things live.
 * Maps to exam Section 1 (core components: Unity Catalog). Privileges and
 * managed vs external tables are taught in module 7; this lesson is the map.
 *
 * Added in the v2 rebuild. Facts: research/verify-platform-governance.md §8,
 * plus docs checks recorded in research/author-report-platform.md.
 */
export const unityCatalogObjectsLesson: Lesson = {
  id: 'unity-catalog-objects',
  title: "Unity Catalog's object model",
  summary:
    'Metastore, catalogs, schemas, tables, views, volumes, storage credentials and external locations — what each object is, how names resolve, and how to find where data lives.',
  status: 'complete',
  cards: [
    {
      id: 'hook',
      type: 'scenario',
      eyebrow: 'Why this matters',
      title: 'An unfamiliar workspace rejects your first CREATE TABLE',
      body: 'You open the SQL editor in a workspace you have not used before and run `CREATE TABLE tasks (...)`. The statement fails:\n\n*"The operation attempted to use Hive metastore which is disabled… Please double check the default catalog in the current session."*\n\nThe SQL syntax is correct. The problem is the name `tasks`. A full table name in Unity Catalog has three parts: catalog, schema and table. The statement gave only the table, so Databricks filled in the default catalog. Here the default was the **Hive metastore**, the legacy catalog from before Unity Catalog, and that catalog is disabled.\n\nThis lesson explains the objects in Unity Catalog and how their names work.',
      atWork:
        'Many "table not found" errors come from an incomplete name or the wrong catalog. Knowing the object model tells you what to check first.',
    },
    {
      id: 'diagram-hierarchy',
      type: 'diagram',
      title: 'The hierarchy: metastore, catalog, schema, object',
      spec: {
        kind: 'layers',
        layers: [
          { label: 'Metastore', sublabel: 'one per region; workspaces attach to it', tone: 'brand' },
          { label: 'Catalog', sublabel: 'e.g. an environment or business unit: `prod`, `finance`', tone: 'accent' },
          { label: 'Schema (database)', sublabel: 'e.g. `sales`', tone: 'good' },
          { label: 'Tables · views · volumes · functions · models', sublabel: '`prod.sales.orders`', tone: 'neutral' },
        ],
      },
      caption:
        'An object’s full name has three levels: `catalog.schema.object`. The metastore contains all the catalogs, but it is not part of the name.',
    },
    {
      id: 'concept-metastore',
      type: 'concept',
      title: 'Metastore: the top-level container',
      body: 'The **metastore** is Unity Catalog’s top-level container for metadata. The metastore records every catalog, schema, table and other object, and the **permissions** on each. The metastore is an **account-level** object, created in the account console, with **only one per region**.\n\nA workspace must be **attached** to a metastore to use Unity Catalog. Several workspaces in the same region can attach to the same metastore. If the dev, test and prod workspaces share a metastore, they share the same catalogs and the same permissions. Module 7 covers how to grant permissions.\n\nWorkspaces created after November 8, 2023 have Unity Catalog enabled automatically. To see which metastore a workspace is attached to, run `SELECT current_metastore();`.',
      takeaways: [
        'Each region has one metastore, and many workspaces can attach to it.',
        'The metastore holds metadata and permissions, not the data files.',
        '`SELECT current_metastore()` shows which metastore the workspace uses.',
      ],
    },
    {
      id: 'concept-catalog-schema',
      type: 'concept',
      title: 'Catalogs: the first level of the name',
      body: 'A **catalog** is the first level of the name. Teams use catalogs to keep data apart, with one catalog per environment (`dev`, `prod`) or per business unit (`finance`). There are three **types** to choose from when you create a catalog:\n\n• **Standard**: a normal catalog for your own data and AI objects.\n• **Foreign**: mirrors a database in an external system, such as PostgreSQL or Snowflake. Foreign catalogs use **Lakehouse Federation**, the Databricks feature for querying external data without copying it. Tables from an external database are read-only.\n• **Shared**: contains data that another organization shared with you through **Delta Sharing**, an open protocol for sharing live tables. Delta Sharing was renamed **OpenSharing** in 2026. The shared tables are read-only.\n\nModule 7 covers Lakehouse Federation and Delta Sharing.',
      takeaways: [
        'Standard catalogs hold your own data and AI objects.',
        'Tables from an external database (Lakehouse Federation) and tables in shared catalogs (Delta Sharing) are read-only.',
      ],
    },
    {
      id: 'concept-schemas',
      type: 'concept',
      title: 'Schemas: the second level of the name',
      body: 'A **schema** sits inside a catalog and groups the tables, views, volumes and other objects for one subject area. For example, the schema `prod.sales` holds the sales objects in the `prod` catalog.\n\nA schema is also called a *database*. `CREATE SCHEMA` and `CREATE DATABASE` do the same thing: both create a schema inside a catalog.',
      takeaways: [
        'In Databricks, schema and database mean the same thing.',
        'The catalog is the level above the schema.',
      ],
    },
    {
      id: 'concept-tables',
      type: 'concept',
      title: 'Tables: managed, external, foreign',
      body: 'A table’s **metadata** is in Unity Catalog, and its **data** is files in storage. The table type depends on who manages those files:\n\n• **Managed** (the default): Unity Catalog chooses the storage location and manages the files. Dropping a managed table deletes the data after a recovery period (7 days by default). Databricks also maintains the files automatically.\n• **External**: you give a `LOCATION` in your own storage. Unity Catalog controls access but does not manage the files. Dropping an external table leaves the files in place.\n• **Foreign**: a table in a foreign catalog, read from another system.\n\nDatabricks keeps two special kinds of managed table up to date. A **streaming table** processes each new source row once. A **materialized view** stores the result of a query and refreshes it.\n\nModule 3 covers these two kinds. Module 7 compares managed and external tables.',
      takeaways: [
        'Dropping a managed table deletes its data after the recovery period. Dropping an external table keeps the files.',
        'During the recovery period, `UNDROP TABLE` brings a dropped table back. The default is 7 days. An admin can set 7 to 30 days, or 0 hours to turn recovery off.',
        'Foreign tables from an external database are read-only and stay in the external system.',
        'Streaming tables and materialized views are managed by Unity Catalog too.',
      ],
    },
    {
      id: 'concept-views',
      type: 'concept',
      title: 'Five kinds of view',
      body: 'A standard **view** stores a query, not data. Reading the view runs the query. There are five kinds to know:\n\n• **Standard view**: a saved query, registered in a schema, with permissions like a table.\n• **Temporary view**: exists only in your session. A temporary view is not registered in any catalog and disappears when the session ends.\n• **Dynamic view**: a view whose query checks *who is asking*, for example with `is_account_group_member(\'hr\')`. The query then hides rows or masks column values for users who should not see them.\n• **Materialized view**: **stores the query result** and refreshes it, so reads are fast.\n• **Metric view**: defines business metrics in one place, so that every dashboard calculates "revenue" the same way.\n\nModule 3 covers materialized and metric views, and Module 7 covers dynamic views.',
      takeaways: [
        'Of the five kinds, only a materialized view stores its results.',
        'A temporary view lasts for one session and is not in the catalog.',
        'A dynamic view controls which rows and column values each user sees.',
      ],
    },
    {
      id: 'concept-volumes',
      type: 'concept',
      title: 'Volumes: governed folders for files',
      body: 'Tables hold **tabular** data. **Volumes** hold files: raw CSV and JSON files, images, PDFs or Python packages. A volume belongs to a schema, so it has a three-level name and its own permissions (`READ VOLUME`, `WRITE VOLUME`).\n\nEvery language reaches the files through the same path:\n`/Volumes/<catalog>/<schema>/<volume>/<path>/<file>`\n\nLike tables, volumes are **managed** or **external**. Unity Catalog chooses the storage for a managed volume, and dropping the volume deletes the files after a recovery period (7 days by default). An external volume points to a path in your own storage, and dropping the volume keeps the files.\n\nA file in a volume cannot be registered *as* a table. To get a table, read the file and write its data to a table.',
      takeaways: [
        'Tables hold rows. Volumes hold files.',
        'The path is `/Volumes/catalog/schema/volume/...`.',
        'Volumes replace **DBFS** (the Databricks File System), the older place for files that a later card explains.',
      ],
    },
    {
      id: 'example-volume',
      type: 'example',
      title: 'Creating and using a volume',
      intro: 'This volume is a landing place for raw files, which are then read directly from the path:',
      code: {
        language: 'sql',
        content:
          "CREATE VOLUME IF NOT EXISTS dev.raw.landing;            -- managed volume\n\n-- upload files via Catalog Explorer, or write them from code, then:\nSELECT * FROM json.`/Volumes/dev/raw/landing/orders/`;\n\n-- Python sees the same path:\n-- spark.read.json(\"/Volumes/dev/raw/landing/orders/\")",
      },
      explanation:
        'The same path works in SQL, PySpark and shell commands. Unity Catalog checks your privileges on the volume, so the code contains no cloud keys.',
    },
    {
      id: 'concept-functions-models',
      type: 'concept',
      title: 'Functions and models',
      body: 'A schema can also contain functions and models:\n\n• **Functions** are user-defined functions, created with `CREATE FUNCTION` and called by their three-level name: `main.util.hash_email(email)`. A user needs the `EXECUTE` privilege to call one. Functions also define row filters and column masks, which hide rows or column values from some users (Module 7).\n• **Models** are machine-learning models registered through MLflow. Unity Catalog keeps their versions and permissions next to the data they were trained on.\n\nTables, functions and models are therefore found, secured and audited in the same way.',
    },
    {
      id: 'concept-credential-location',
      type: 'concept',
      title: 'Storage credential and external location',
      body: 'Unity Catalog needs two objects before it can use **your own** cloud storage:\n\n• A **storage credential** holds a cloud identity that may read and write the storage, such as an AWS IAM role or an Azure managed identity.\n• An **external location** combines a **storage path** (`s3://acme-raw/landing/`) with a storage credential.\n\nPermissions such as `READ FILES` and `CREATE EXTERNAL TABLE` are granted on the external location, so users never handle the credential. External locations **cannot overlap**: the path of one cannot lie inside the path of another.\n\nBoth objects belong directly to the metastore, so their names have no catalog or schema part. In Catalog Explorer, find them under **Connect**.',
      takeaways: [
        'A storage credential says *who* accesses the storage. An external location says *where*, and which credential to use.',
        'External tables and external volumes need an external location.',
        'Databricks rejects an external location whose path overlaps another one.',
      ],
    },
    {
      id: 'diagram-credential-location',
      type: 'diagram',
      title: 'Storage credential and external location side by side',
      spec: {
        kind: 'compare',
        left: {
          label: 'Storage credential',
          sublabel: 'an identity',
          tone: 'brand',
          items: [
            'Holds an IAM role or managed identity',
            'Not tied to one path',
            'Rarely granted to end users',
            '`DESCRIBE CREDENTIAL`',
          ],
        },
        right: {
          label: 'External location',
          sublabel: 'a path plus a credential',
          tone: 'accent',
          items: [
            'Holds one storage path (`URL`) and names the credential to use',
            'Grant `READ FILES`, `CREATE EXTERNAL TABLE` on the location',
            'Paths may not overlap',
            '`DESCRIBE EXTERNAL LOCATION` shows the URL',
          ],
        },
      },
      caption:
        'Cloud keys in notebooks and DBFS mounts (an older way to connect storage) bypass Unity Catalog permissions. With Unity Catalog, an admin creates the credential and the external location, then grants users access to the external location.',
    },
    {
      id: 'concept-name-resolution',
      type: 'concept',
      title: 'How Databricks completes a short name',
      body: 'When a name has one or two parts, Databricks adds the missing parts from the session’s **current catalog** and **current schema**. A session starts in the workspace’s **default catalog**. In newer workspaces the default is usually the **workspace catalog**, which Databricks creates automatically and names after the workspace. To switch, run `USE CATALOG prod; USE SCHEMA sales;` or use the editor’s catalog dropdown.\n\nThe error in the opening scenario comes from **`hive_metastore`**, the legacy catalog in each workspace for tables from before Unity Catalog. `hive_metastore` is deprecated and often disabled. If a short name points there, switch to another catalog or write the full three-level name.\n\nA catalog can also be **bound to specific workspaces**. For example, the `prod` catalog can be hidden from the dev workspace.',
      takeaways: [
        'A full three-level name works the same in every session.',
        '`hive_metastore` is legacy. Databricks recommends moving its tables to Unity Catalog.',
        'Binding a catalog to workspaces limits where the catalog can be used.',
      ],
    },
    {
      id: 'tf-schema',
      type: 'truefalse',
      statement:
        'In Unity Catalog, `CREATE DATABASE sales` creates a new catalog called `sales`.',
      answer: false,
      explanation:
        '`DATABASE` and `SCHEMA` are synonyms: the statement creates a **schema** named `sales` in the current catalog. Catalogs, the level above schemas, are created with `CREATE CATALOG`.',
    },
    {
      id: 'concept-describe',
      type: 'concept',
      title: 'DESCRIBE and SHOW: finding locations, owners and contents',
      body: 'Use `DESCRIBE` to look up one object, such as its storage path or owner:\n\n• `DESCRIBE TABLE EXTENDED t`: columns, type, provider, owner and **location**.\n• `DESCRIBE DETAIL t`: one row of Delta table facts, with **location**, format, `numFiles`, `sizeInBytes` and clustering columns.\n• `DESCRIBE EXTERNAL LOCATION loc`: name, **url**, credential name and owner.\n• `DESCRIBE VOLUME v`: the volume’s type, owner and **storage location**.\n• `DESCRIBE CATALOG` and `DESCRIBE SCHEMA`: details such as owner and comment. Neither statement lists the contents.\n\nUse `SHOW` to list what exists: `SHOW CATALOGS`, `SHOW SCHEMAS`, `SHOW TABLES IN sales` and `SHOW VOLUMES`.\n\nEach catalog in Unity Catalog also has a schema called `information_schema`. The views in that schema, such as `tables` and `columns`, let you query the same metadata with SQL.',
      takeaways: [
        'To find where data is stored, use `DESCRIBE DETAIL` or `DESCRIBE TABLE EXTENDED` for a table, `DESCRIBE VOLUME` for a volume and `DESCRIBE EXTERNAL LOCATION` for an external location.',
        'To list what a catalog or schema contains, use `SHOW`.',
      ],
    },
    {
      id: 'example-describe',
      type: 'example',
      title: 'Finding your way in an unfamiliar workspace',
      intro: 'Five statements show where you are, what exists and where the data is stored:',
      code: {
        language: 'sql',
        content:
          "SELECT current_metastore(), current_catalog(), current_schema();\n\nUSE CATALOG prod;\nSHOW TABLES IN sales;                         -- what exists\n\nDESCRIBE DETAIL prod.sales.orders;           -- location, numFiles, size\nDESCRIBE EXTERNAL LOCATION raw_landing;      -- url, credential, owner",
      },
      explanation:
        '`current_catalog()` and `current_schema()` show which catalog and schema Databricks adds to a short name. Check them first when you get "table not found" or the Hive metastore error.',
    },
    {
      id: 'mistake-dbfs',
      type: 'mistake',
      title: 'Mounting a bucket to DBFS is the old approach',
      myth: '"To read files from S3, mount the bucket to DBFS with access keys, then read `/mnt/raw/...`."',
      reality:
        '**DBFS** (the Databricks File System) and its **mounts** are how Databricks reached storage before Unity Catalog. A mount connects a bucket to a path with one stored credential. Everyone in the workspace can then use that path with the same access, and Unity Catalog permissions do not apply.\n\nDBFS mounts and the DBFS root (the workspace’s built-in DBFS storage) are **deprecated**, and new workspaces are created without them.\n\nWith Unity Catalog, use a **storage credential** and an **external location** to connect the bucket, and **volumes** to work with the files.',
    },
    {
      id: 'mcq-describe-location',
      type: 'mcq',
      question:
        'A data engineer needs to confirm which cloud storage URL and which storage credential are behind the Unity Catalog object `raw_landing`, which other teams use to create external tables. Which statement returns this information?',
      options: [
        { id: 'a', text: '`DESCRIBE SCHEMA EXTENDED raw_landing`' },
        { id: 'b', text: '`DESCRIBE EXTERNAL LOCATION raw_landing`' },
        { id: 'c', text: '`SHOW TABLES IN raw_landing`' },
        { id: 'd', text: '`DESCRIBE HISTORY raw_landing`' },
      ],
      correct: ['b'],
      optionFeedback: {
        a: '`raw_landing` is an external location, not a schema. `DESCRIBE SCHEMA` returns schema metadata, not a storage credential.',
        b: 'Returns the location’s url and credential name, along with its owner and creation details.',
        c: 'Lists the tables in a schema, and says nothing about storage paths or credentials.',
        d: 'Returns the version history of a Delta table, not the definition of a storage location.',
      },
      explanation:
        'An **external location** combines a storage path with a **storage credential**. `DESCRIBE EXTERNAL LOCATION <name>` returns the location’s url, credential name and owner. To find the storage path of a table, use `DESCRIBE DETAIL` or `DESCRIBE TABLE EXTENDED`. For a volume, use `DESCRIBE VOLUME`.',
      examObjective:
        'Understand the core components of the Databricks Data Intelligence Platform, such as its architecture, Delta Lake, and Unity Catalog.',
    },
    {
      id: 'mcq-object-choice',
      type: 'mcq',
      question:
        'A team receives thousands of PDF contracts and JSON files a day. The files must be stored under Unity Catalog governance, readable from Python by path, with access granted per team, before any table is built from them. What should the team create?',
      options: [
        { id: 'a', text: 'A managed table with one row per file.' },
        { id: 'b', text: 'A DBFS mount of the storage bucket.' },
        { id: 'c', text: 'A volume in a Unity Catalog schema.' },
        { id: 'd', text: 'A foreign catalog pointing at the bucket.' },
      ],
      correct: ['c'],
      optionFeedback: {
        a: 'Tables hold rows. The team wants to keep the original files and read them by path, which is what a volume is for.',
        b: 'DBFS mounts are deprecated, and they bypass Unity Catalog permissions.',
        c: 'A volume stores files of any type, gives Python a path to them, and has its own permissions.',
        d: 'A foreign catalog mirrors an external database through Lakehouse Federation. It does not store files.',
      },
      explanation:
        '**Volumes** are the Unity Catalog object for files. Any language reads the files at `/Volumes/<catalog>/<schema>/<volume>/…`, and each team gets access through `READ VOLUME` and `WRITE VOLUME`. Tables are for tabular data, and DBFS mounts bypass Unity Catalog.',
      examObjective:
        'Understand the core components of the Databricks Data Intelligence Platform, such as its architecture, Delta Lake, and Unity Catalog.',
    },
    {
      id: 'flash-credential',
      type: 'flashcard',
      front: 'What is a storage credential, and what is an external location?',
      back: 'A **storage credential** holds a cloud identity (an IAM role or managed identity) that can access storage. An **external location** combines a storage **path** with a storage credential. Privileges such as `READ FILES` and `CREATE EXTERNAL TABLE` are granted on the external location.',
    },
    {
      id: 'recap',
      type: 'recap',
      title: 'You now know the objects in Unity Catalog',
      points: [
        'The hierarchy is **metastore** (one per region), **catalog**, **schema** (also called database), then objects such as tables and volumes.',
        'Catalogs are standard, foreign (Lakehouse Federation) or shared (Delta Sharing).',
        'Dropping a managed table deletes its data after a recovery period (7 days by default). Dropping an external table keeps the files. Foreign tables from an external database are read-only.',
        'Views are standard, temporary, dynamic, materialized or metric. Only a materialized view stores its results.',
        '**Volumes** hold files at `/Volumes/catalog/schema/volume/...`. DBFS root and mounts are deprecated.',
        'A **storage credential** is a cloud identity. An **external location** is a path plus a credential, and its path cannot overlap another location’s path.',
        'Short names are completed with the current catalog and schema. `hive_metastore` is the legacy catalog.',
        '`DESCRIBE` shows where one object is stored. `SHOW` lists the objects in a catalog or schema.',
      ],
      closing:
        'Next: **Lakeflow**, the Databricks product family that loads, transforms and schedules the data in these tables. 🌊',
    },
  ],
}
