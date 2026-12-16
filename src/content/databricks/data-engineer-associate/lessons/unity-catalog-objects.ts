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
      title: '"Hive metastore is disabled"',
      body: 'You open the SQL editor in a new workspace and run `CREATE TABLE tasks (...)`. The statement fails:\n\n*"The operation attempted to use Hive metastore which is disabled… Please double check the default catalog in the current session."*\n\nThe SQL is fine. The statement used a one-part name, so Databricks had to guess **which catalog and schema** you meant, and it guessed a legacy catalog. Every object in Unity Catalog has an address, and most first-week errors are address errors.',
      atWork:
        'Knowing the object model turns "permission denied" and "table not found" from mysteries into a short checklist.',
    },
    {
      id: 'diagram-hierarchy',
      type: 'diagram',
      title: 'The hierarchy',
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
        'Three-level name: `catalog.schema.object`. The metastore is not part of the name; it is the container the whole namespace lives in.',
    },
    {
      id: 'concept-metastore',
      type: 'concept',
      title: 'Metastore: the top container',
      body: 'The **metastore** is Unity Catalog’s top-level container for metadata. The metastore records every catalog, schema, table and other object, and the **permissions** on each. The metastore is an **account-level** object, created in the account console, with **only one per region**.\n\nA workspace must be **attached** to a metastore to use Unity Catalog. Several workspaces in the same region can attach to the same metastore. Dev, test and prod workspaces attached to the same metastore share the same catalogs and the same permissions. Module 7 returns to how those permissions are granted. Workspaces created since late 2023 get Unity Catalog enabled automatically.\n\nTo see which metastore you are on: `SELECT current_metastore();`',
      takeaways: [
        'One metastore per region; many workspaces per metastore.',
        'The metastore holds metadata and permissions, not the data files.',
        '`SELECT current_metastore()` confirms UC is enabled.',
      ],
    },
    {
      id: 'concept-catalog-schema',
      type: 'concept',
      title: 'Catalogs and schemas',
      body: 'A **catalog** is the first level of the name and the usual unit of isolation. Teams create one catalog per environment (`dev`, `prod`) or per business unit (`finance`). The create-catalog dialog offers three **types**:\n\n• **Standard** — a normal catalog whose data Databricks manages.\n• **Foreign** — mirrors a database in an external system (PostgreSQL, Snowflake…) through **Lakehouse Federation**, Databricks’ query-in-place feature. A foreign catalog is read-only.\n• **Shared** — created from a share someone sent you via **Delta Sharing**: Databricks’ open protocol for sharing live tables across organizations, renamed **OpenSharing** in 2026. A shared catalog is read-only.\n\nA **schema** is the second level; other systems call it a *database*. `CREATE DATABASE` and `CREATE SCHEMA` are synonyms. A schema groups the tables, views and volumes for one subject area.',
      takeaways: [
        'Catalog types: standard, foreign (Lakehouse Federation), shared (Delta Sharing).',
        'Schema = database. Catalog is the level above the schema.',
      ],
    },
    {
      id: 'concept-tables',
      type: 'concept',
      title: 'Tables: managed, external, foreign',
      body: 'A table’s **metadata** is in Unity Catalog; its **data** is files in cloud storage. Who owns those files decides the type:\n\n• **Managed** (the default) — Unity Catalog chooses the storage location and manages the files, in Delta or Iceberg. Dropping a managed table deletes the data (after a recovery window). Managed tables get automatic maintenance.\n• **External** — you give a `LOCATION` in your own storage; Unity Catalog governs access but does not own the files. Dropping an external table leaves the files.\n• **Foreign** — a table in a foreign catalog, read in place from another system.\n\nTwo more managed table kinds come from Lakeflow pipelines: **streaming tables** (incremental, append-style) and **materialized views** (stored query results kept up to date). Module 7 goes deep on managed vs external.',
      takeaways: [
        'Managed = UC owns the files (DROP deletes data). External = you own the files (DROP keeps data).',
        'Foreign = federated, read-only. Streaming tables and MVs are managed too.',
      ],
    },
    {
      id: 'concept-views',
      type: 'concept',
      title: 'Five kinds of view',
      body: 'A **view** stores only a query, not data; reading it runs the query. The exam expects you to know the kinds apart:\n\n• **Standard view** — a saved query, registered in a schema, governed like a table.\n• **Temporary view** — exists only in your session; not registered in any catalog and gone when the session ends.\n• **Dynamic view** — a standard view whose query checks *who is asking* (e.g. `is_account_group_member(\'hr\')`) to filter rows or mask columns.\n• **Materialized view** — the exception: its results **are stored** and refreshed, so reads are fast.\n• **Metric view** — defines business metrics (measures and dimensions) once, so every dashboard computes "revenue" the same way.',
      takeaways: [
        'Only a materialized view stores results.',
        'Temp view = session-scoped, not in the catalog.',
        'Dynamic view = row/column security inside the view’s SQL.',
      ],
    },
    {
      id: 'concept-volumes',
      type: 'concept',
      title: 'Volumes: governed folders for files',
      body: 'Tables govern **tabular** data. **Volumes** govern **non-tabular** data: raw CSV and JSON drops, images, PDFs, library wheels, anything that is a file rather than rows. A volume is a schema-level object, so like a table it has a three-level name and permissions (`READ VOLUME`, `WRITE VOLUME`).\n\nEvery language reaches a volume through the same path:\n`/Volumes/<catalog>/<schema>/<volume>/<path>/<file>`\n\nLike tables, volumes are **managed** or **external**. A managed volume’s storage is chosen by Unity Catalog, and its files are deleted on drop. An external volume is registered on a path in your storage, and its files are kept on drop. You cannot register a file in a volume *as* a table; you read the file and write a table from it.',
      takeaways: [
        'Tables = rows. Volumes = files.',
        'Path: `/Volumes/catalog/schema/volume/...`',
        'Volumes replace the legacy **DBFS root and mounts** for file storage.',
      ],
    },
    {
      id: 'example-volume',
      type: 'example',
      title: 'Creating and using a volume',
      intro: 'A landing zone for raw files, read straight into a DataFrame:',
      code: {
        language: 'sql',
        content:
          "CREATE VOLUME IF NOT EXISTS dev.raw.landing;            -- managed volume\n\n-- upload files via Catalog Explorer, or write them from code, then:\nSELECT * FROM json.`/Volumes/dev/raw/landing/orders/`;\n\n-- Python sees the same path:\n-- spark.read.json(\"/Volumes/dev/raw/landing/orders/\")",
      },
      explanation:
        'One path works in SQL, PySpark and shell commands. Access is checked against Unity Catalog privileges on the volume, so no cloud keys appear in the code.',
    },
    {
      id: 'concept-functions-models',
      type: 'concept',
      title: 'Functions and models',
      body: 'Two more object types live in schemas alongside tables:\n\n• **Functions** — user-defined functions created with `CREATE FUNCTION` and called by three-level name: `main.util.hash_email(email)`. The `EXECUTE` privilege governs them. Functions are also the building blocks of row filters and column masks.\n• **Models** — machine-learning models registered through MLflow, versioned and permissioned in the same namespace as their training data.\n\nThe point is uniformity: data, logic and models are found, secured and audited the same way.',
    },
    {
      id: 'concept-credential-location',
      type: 'concept',
      title: 'Storage credential vs external location',
      body: 'Unity Catalog needs two objects before it can touch **your own** cloud storage:\n\n• A **storage credential** wraps a cloud identity that may read and write some storage, such as an AWS IAM role or an Azure managed identity.\n• An **external location** pairs a **storage path** (`s3://acme-raw/landing/`) with a storage credential.\n\nPermissions (`READ FILES`, `CREATE EXTERNAL TABLE`, …) are granted on the external location, so users never see the credential itself. External locations **cannot overlap**: one path, one location.\n\nBoth objects are metastore-level objects, created under **Catalog → External data**.',
      takeaways: [
        'Credential = *who* (a cloud identity). Location = *where* (path + credential).',
        'External tables and external volumes need an external location.',
        'Overlapping external location paths are rejected.',
      ],
    },
    {
      id: 'diagram-credential-location',
      type: 'diagram',
      title: 'The exam’s favorite pair',
      spec: {
        kind: 'compare',
        left: {
          label: 'Storage credential',
          sublabel: 'an identity',
          tone: 'brand',
          items: [
            'Wraps an IAM role / managed identity',
            'Not tied to one path',
            'Rarely granted to end users',
            '`DESCRIBE CREDENTIAL`',
          ],
        },
        right: {
          label: 'External location',
          sublabel: 'a path you may use',
          tone: 'accent',
          items: [
            '`URL` + `STORAGE CREDENTIAL`',
            'Grant `READ FILES`, `CREATE EXTERNAL TABLE` on the location',
            'Paths may not overlap',
            '`DESCRIBE EXTERNAL LOCATION` shows the URL',
          ],
        },
      },
      caption:
        'Older patterns (cloud keys in notebooks, DBFS mounts) bypass Unity Catalog. The governed path is always credential → external location → grants.',
    },
    {
      id: 'concept-name-resolution',
      type: 'concept',
      title: 'How names resolve: the current catalog and schema',
      body: 'A one- or two-part name is completed from the session’s **current catalog** and **current schema**. Each workspace has a **default catalog**. On new workspaces the default is the auto-created **workspace catalog**, usually named after the workspace. Change the current catalog and schema with `USE CATALOG prod; USE SCHEMA sales;` or the editor’s catalog dropdown.\n\nThe opening error comes from **`hive_metastore`**: the legacy, per-workspace catalog that holds pre-Unity-Catalog tables. `hive_metastore` is deprecated, and many accounts disable legacy access. If a statement resolves to `hive_metastore`, set the catalog or use a full three-level name.\n\nA catalog can also be **bound to specific workspaces**, so the `prod` catalog is invisible from the dev workspace.',
      takeaways: [
        'Fully qualified names never depend on session state.',
        '`hive_metastore` = legacy; Unity Catalog workspaces migrate away from it.',
        'Workspace-catalog binding limits where a catalog is visible.',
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
      title: 'Finding where things live: DESCRIBE and SHOW',
      body: 'Exam questions often ask which statement reveals a storage path or owner:\n\n• `DESCRIBE TABLE EXTENDED t` — columns, then type, provider, owner and **location**.\n• `DESCRIBE DETAIL t` — Delta table facts as one row: **location**, format, `numFiles`, `sizeInBytes`, clustering columns.\n• `DESCRIBE EXTERNAL LOCATION loc` — name, **url**, credential name, owner.\n• `DESCRIBE VOLUME v` — the volume’s type and **storage location**.\n• `DESCRIBE CATALOG` / `DESCRIBE SCHEMA` — owner, comment, properties. These two statements do **not** list contents.\n• `SHOW TABLES IN sales`, `SHOW SCHEMAS`, `SHOW CATALOGS`, `SHOW VOLUMES` — the listings.\n\nEvery catalog also has an `information_schema` schema whose views (`tables`, `columns`…) can be queried with SQL.',
      takeaways: [
        'Where is the data? `DESCRIBE DETAIL` / `DESCRIBE TABLE EXTENDED` / `DESCRIBE EXTERNAL LOCATION` / `DESCRIBE VOLUME`.',
        'What is in a catalog or schema? `SHOW …`.',
      ],
    },
    {
      id: 'example-describe',
      type: 'example',
      title: 'An address check in five statements',
      intro: 'Orienting yourself in an unfamiliar workspace:',
      code: {
        language: 'sql',
        content:
          "SELECT current_metastore(), current_catalog(), current_schema();\n\nUSE CATALOG prod;\nSHOW TABLES IN sales;                         -- what exists\n\nDESCRIBE DETAIL prod.sales.orders;           -- location, numFiles, size\nDESCRIBE EXTERNAL LOCATION raw_landing;      -- url, credential, owner",
      },
      explanation:
        '`current_catalog()` and `current_schema()` show exactly what a one-part name resolves to. That check is the fastest fix for "table not found" and the Hive metastore error.',
    },
    {
      id: 'mistake-dbfs',
      type: 'mistake',
      title: '"Just mount the bucket to DBFS"',
      myth: '"To read files from S3, mount the bucket to DBFS with access keys, then read `/mnt/raw/...`."',
      reality:
        '**DBFS** (the Databricks File System) and its **mounts** are the pre-Unity-Catalog way to reach storage. A mount bakes one credential into a workspace-wide path, so everyone in the workspace gets that access, with no per-user permissions and no audit. Databricks treats the DBFS root and mounts as **legacy**; many new and serverless workspaces disable public DBFS root access.\n\nThe governed replacement: a **storage credential** + **external location** for paths, and **volumes** for files.',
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
        a: '`raw_landing` is an external location, not a schema; and DESCRIBE SCHEMA returns schema metadata, not a credential.',
        b: 'Returns name, url, credential_name, owner, created_by, created_at and comment.',
        c: 'Lists the tables in a schema, and says nothing about storage paths or credentials.',
        d: 'Returns the version history of a Delta table, not the definition of a storage location.',
      },
      explanation:
        'An **external location** pairs a storage path with a **storage credential**. `DESCRIBE EXTERNAL LOCATION <name>` returns the location’s **url** and **credential_name** (plus owner and creation details). For tables, the equivalents are `DESCRIBE DETAIL` and `DESCRIBE TABLE EXTENDED`; for volumes, `DESCRIBE VOLUME`.',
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
        { id: 'c', text: 'A volume in the relevant schema, granting `READ VOLUME` / `WRITE VOLUME` to the teams.' },
        { id: 'd', text: 'A foreign catalog pointing at the bucket.' },
      ],
      correct: ['c'],
      optionFeedback: {
        a: 'Tables govern rows; raw PDFs and files belong in a volume until something parses them.',
        b: 'Mounts are legacy, workspace-wide, and bypass Unity Catalog permissions.',
        c: 'Volumes are Unity Catalog’s object for non-tabular files, with path access and per-volume privileges.',
        d: 'Foreign catalogs mirror external databases through Lakehouse Federation, not file buckets.',
      },
      explanation:
        '**Volumes** govern non-tabular data in Unity Catalog. Files are reached at `/Volumes/<catalog>/<schema>/<volume>/…` from any language, and access is controlled with `READ VOLUME` and `WRITE VOLUME`. Tables are for tabular data; DBFS mounts are legacy.',
      examObjective:
        'Understand the core components of the Databricks Data Intelligence Platform, such as its architecture, Delta Lake, and Unity Catalog.',
    },
    {
      id: 'flash-credential',
      type: 'flashcard',
      front: 'Storage credential vs external location: what is each?',
      back: '**Storage credential** = a cloud identity (IAM role, managed identity) that can access storage. **External location** = a storage **path** plus the credential used to reach it; privileges such as `READ FILES` and `CREATE EXTERNAL TABLE` are granted on the external location.',
    },
    {
      id: 'recap',
      type: 'recap',
      title: 'You can now read any Unity Catalog address',
      points: [
        '**Metastore** (one per region, account-level) → **catalog** → **schema** (= database) → objects.',
        'Catalog types: standard, foreign (Lakehouse Federation), shared (Delta Sharing).',
        'Tables: managed (UC owns files), external (you own the files), foreign (read-only); plus streaming tables and MVs.',
        'Views: standard, temporary, dynamic, materialized (stores results), metric.',
        '**Volumes** govern files at `/Volumes/cat/schema/vol/...`; DBFS root and mounts are legacy.',
        '**Storage credential** = identity; **external location** = path + credential; location paths cannot overlap.',
        'Unqualified names use the current/default catalog; `hive_metastore` is legacy.',
        'Find storage locations with `DESCRIBE DETAIL`, `DESCRIBE TABLE EXTENDED`, `DESCRIBE EXTERNAL LOCATION`, `DESCRIBE VOLUME`.',
      ],
      closing:
        'Storage and governance are in place. Next: **Lakeflow**, the product family that moves the data. 🌊',
    },
  ],
}
