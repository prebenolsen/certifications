import type { Lesson } from '@/types/content'

/**
 * Lesson: managed vs external tables in Unity Catalog, and operations on them.
 * Maps to exam Section 7 (differentiate between managed and external tables
 * and perform basic operations — create, modify, delete, convert).
 *
 * v2 rebuild: added the storage-credential/external-location prerequisite,
 * the 7-day UNDROP window for managed tables, managed vs external volumes,
 * foreign tables, and the exact behavior of ALTER TABLE … SET MANAGED.
 * Facts: research/verify-platform-governance.md §8–§9.
 */
export const managedExternalTablesLesson: Lesson = {
  id: 'managed-external-tables',
  title: 'Managed vs external tables',
  summary:
    'Who owns the files, what DROP really deletes (and for how long it can be undone), how each kind is created, and how to convert between them.',
  status: 'complete',
  cards: [
    {
      id: 'hook',
      type: 'scenario',
      eyebrow: 'Why this matters',
      title: 'The DROP that didn’t delete (and the one that did)',
      body: 'Two engineers each drop a deprecated table. For the first engineer, the data files are gone a week later. For the second engineer, the files sit untouched in an S3 bucket — lucky, because a downstream team still reads them.\n\nSame command, opposite outcomes. The difference is one decision made at creation: **managed or external**.',
      atWork:
        'Before dropping any table, know which kind it is (`DESCRIBE TABLE EXTENDED` says). Managed vs external is also a near-certain exam topic.',
    },
    {
      id: 'concept-two-kinds',
      type: 'concept',
      title: 'One difference: who owns the storage',
      body: 'A **managed table**: Unity Catalog owns the metadata *and* the data files. You choose no path; the files go into the managed storage location configured for the catalog, schema or metastore. Drop the table and **the files are deleted too**.\n\nAn **external table**: Unity Catalog owns only the metadata. The files live at a path **you** choose and manage (`LOCATION \'s3://…\'`). Drop the table and **only the catalog entry disappears**; the files stay.\n\nBoth are queried, granted and secured the same way. Only the lifecycle of the files differs.',
      takeaways: [
        'Managed = Unity Catalog owns the files; DROP deletes them.',
        'External = you own the files at a LOCATION; DROP keeps them.',
        'Queries and grants work identically on both.',
      ],
    },
    {
      id: 'diagram-managed-external',
      type: 'diagram',
      title: 'What DROP TABLE actually removes',
      spec: {
        kind: 'compare',
        left: {
          label: 'Managed table',
          sublabel: 'no LOCATION at creation',
          tone: 'brand',
          items: [
            'Files in Unity Catalog managed storage',
            'Formats: **Delta** (default) or **Iceberg**',
            'DROP → metadata and files deleted (UNDROP for 7 days)',
            'Predictive optimization on by default',
          ],
        },
        right: {
          label: 'External table',
          sublabel: 'created with LOCATION',
          tone: 'accent',
          items: [
            'Files at a path you own, under an external location',
            'Formats: Delta, CSV, JSON, Avro, Parquet, ORC, text',
            'DROP → metadata only; **files survive**',
            'Maintenance is your job',
          ],
        },
      },
      caption:
        'Databricks’ default and recommendation is managed. Go external when something outside Databricks must own or read the files at a fixed path.',
    },
    {
      id: 'concept-managed-features',
      type: 'concept',
      title: 'Why managed is the default',
      body: 'Because Unity Catalog owns a managed table’s files, it can maintain them. **Predictive optimization** is on by default for managed tables: Databricks automatically runs `OPTIMIZE`, `VACUUM` and statistics collection on tables that need it.\n\nManaged tables are **Delta** unless created `USING iceberg`. An external table can be Delta or a plain file format (CSV, JSON, Parquet…). Only Delta gives an external table ACID transactions and time travel.',
      takeaways: [
        'Managed tables get automatic maintenance (predictive optimization).',
        'Managed formats: Delta (default) or Apache Iceberg.',
        'External non-Delta tables have no transaction log and no time travel.',
      ],
    },
    {
      id: 'concept-storage-access',
      type: 'concept',
      title: 'External tables need an external location first',
      body: 'Unity Catalog will not let anyone point a table at an arbitrary bucket. Two objects from the Unity Catalog object model sit in between:\n\n• A **storage credential** is a cloud identity Databricks can use, such as an AWS IAM role.\n• An **external location** pairs a storage path (`s3://bucket/path`) with a storage credential, and is the object you grant on.\n\nTo create an external table, a user needs **`CREATE EXTERNAL TABLE`** on an external location that covers the path. External locations **cannot overlap**: one path belongs to exactly one location, so its permissions are unambiguous.',
      takeaways: [
        'Storage credential = the cloud identity; external location = path + credential.',
        '`CREATE EXTERNAL TABLE` is granted on the external location.',
        'External location paths may not overlap.',
      ],
    },
    {
      id: 'example-create',
      type: 'example',
      title: 'Create, modify, delete — both kinds',
      intro: 'The `LOCATION` clause is the entire difference:',
      code: {
        language: 'sql',
        content:
          "-- One-time setup by an admin: a governed path\nCREATE EXTERNAL LOCATION sales_landing\n  URL 's3://acme-sales/landing'\n  WITH (STORAGE CREDENTIAL acme_s3_role);\nGRANT CREATE EXTERNAL TABLE ON EXTERNAL LOCATION sales_landing TO `data_engineers`;\n\n-- Managed: no LOCATION\nCREATE TABLE sales.core.orders (id BIGINT, amount DOUBLE);\n\n-- External: a path inside that external location\nCREATE TABLE sales.core.orders_ext (id BIGINT, amount DOUBLE)\nLOCATION 's3://acme-sales/landing/orders';\n\n-- Modify either the same way\nALTER TABLE sales.core.orders ADD COLUMN currency STRING;\n\n-- Delete: same command, different consequences\nDROP TABLE sales.core.orders;      -- files deleted (recoverable 7 days)\nDROP TABLE sales.core.orders_ext;  -- files stay in the bucket",
      },
      explanation:
        '`ALTER TABLE`, `INSERT`, `MERGE` and grants behave identically on both kinds. Only `CREATE` (where the files go) and `DROP` (whether they are removed) differ.',
    },
    {
      id: 'example-describe',
      type: 'example',
      title: 'Finding out which kind you have — and where it lives',
      intro: 'A favorite exam question is “which command shows where this data is stored?”:',
      code: {
        language: 'sql',
        content:
          "DESCRIBE TABLE EXTENDED sales.core.orders_ext;\n-- … Type: EXTERNAL   Location: s3://acme-sales/landing/orders\n\nDESCRIBE DETAIL sales.core.orders;      -- Delta only: format, location, numFiles, sizeInBytes\n\nDESCRIBE EXTERNAL LOCATION sales_landing;\n-- name, url (the path), credential_name, owner",
      },
      explanation:
        '`DESCRIBE TABLE EXTENDED` reports **Type** (`MANAGED` or `EXTERNAL`) and **Location** for any table. For an external location, `DESCRIBE EXTERNAL LOCATION` returns the URL it governs and the credential it uses.',
    },
    {
      id: 'concept-undrop',
      type: 'concept',
      title: 'DROP on a managed table can be undone — for a while',
      body: 'Dropping a managed table removes it from the catalog immediately, but the files are not deleted on the spot. Unity Catalog keeps the files for a retention window, **7 days by default**, then an asynchronous purge deletes them. The window is configurable per catalog or schema, from 0 hours to 30 days.\n\nWithin that window, **`UNDROP TABLE`** brings the table back with its data, history and grants. `SHOW TABLES DROPPED` lists what can be recovered, with IDs in case several dropped tables share a name.\n\n`UNDROP` also restores a dropped **external** table’s catalog entry; its files were never touched.',
      takeaways: [
        'Managed DROP: files kept 7 days by default, then purged.',
        '`UNDROP TABLE name` (or `WITH ID`) restores table, data and grants.',
        '`SHOW TABLES DROPPED` lists recoverable tables.',
      ],
    },
    {
      id: 'example-undrop',
      type: 'example',
      title: 'Recovering an accidental DROP',
      code: {
        language: 'sql',
        content:
          'DROP TABLE sales.core.orders;           -- oops\n\nSHOW TABLES DROPPED IN sales.core;      -- lists it, with a table ID and drop time\n\nUNDROP TABLE sales.core.orders;         -- back, with data, history and grants\n-- if two dropped tables share the name:\n-- UNDROP TABLE WITH ID \'6d2e…\';',
      },
      explanation:
        'Primary-key and foreign-key constraints are not restored. After the retention window the files are gone and `UNDROP` fails. The real safety net is still permissions, not recovery.',
    },
    {
      id: 'tf-undrop',
      type: 'truefalse',
      statement:
        'In Unity Catalog, dropping a managed table deletes its data files immediately and permanently.',
      answer: false,
      explanation:
        'The table leaves the catalog immediately, but its files are kept for a recovery window: **7 days by default**, configurable from 0 hours to 30 days per catalog or schema. Within that window `UNDROP TABLE` restores the table; afterwards an asynchronous purge deletes the files.',
    },
    {
      id: 'concept-volumes',
      type: 'concept',
      title: 'The same split for files: managed and external volumes',
      body: 'Tables govern tabular data. **Volumes** govern files that are not tables (CSV drops, images, PDFs, JARs), addressed as `/Volumes/<catalog>/<schema>/<volume>/<path>`.\n\nVolumes come in the same two kinds, with the same DROP rule:\n\n• A **managed volume** stores its files in Unity Catalog managed storage. Drop a managed volume and the files are deleted.\n• An **external volume** is registered on a path inside an external location (`CREATE EXTERNAL VOLUME` privilege). Drop an external volume and the files stay.\n\nAccess is granted with `READ VOLUME` and `WRITE VOLUME`, not `SELECT`.',
      takeaways: [
        'Volume = governed folder of non-tabular files under `/Volumes/…`.',
        'Managed volume DROP deletes files; external volume DROP keeps them.',
        'Volume privileges: `READ VOLUME`, `WRITE VOLUME`.',
      ],
    },
    {
      id: 'concept-foreign',
      type: 'concept',
      title: 'A third kind: foreign tables',
      body: 'A **foreign table** lives in another system entirely (PostgreSQL, Snowflake, a legacy Hive metastore). The foreign table is visible in Unity Catalog through **Lakehouse Federation**, which mirrors the external database as a *foreign catalog*. Foreign tables are **read-only** from Databricks and get no managed-table optimizations. Dropping a foreign table in Databricks never touches the source.\n\nThe legacy `hive_metastore` catalog, where pre-Unity-Catalog tables appear, has its own managed and external tables. `hive_metastore` is deprecated; new work goes in Unity Catalog.',
      takeaways: [
        'Managed, external, foreign: the three Unity Catalog table types.',
        'Foreign = read-only, queried in place via Lakehouse Federation.',
        '`hive_metastore` is legacy and deprecated.',
      ],
    },
    {
      id: 'concept-convert',
      type: 'concept',
      title: 'Converting external to managed: SET MANAGED',
      body: '**`ALTER TABLE … SET MANAGED`** converts an external **Delta** table into a managed one **in place**. Unity Catalog copies the files into managed storage and switches the table over, keeping its **name, grants, dependent views and history**. Writers see a brief pause at the switchover: a minute or two, or a few minutes for multi-terabyte tables.\n\nRequirements: Databricks Runtime **17.3 LTS or later** (or serverless) and **ownership or `MANAGE`** on the table.\n\nThe conversion is reversible with `ALTER TABLE … UNSET MANAGED`. Databricks keeps the original files at the external location for **14 days** to allow the rollback.',
      takeaways: [
        'External → managed: `ALTER TABLE t SET MANAGED` (Delta tables only).',
        'Keeps name, permissions, views and history; brief writer pause.',
        'Rollback: `UNSET MANAGED` within 14 days.',
      ],
    },
    {
      id: 'example-convert',
      type: 'example',
      title: 'Both directions in SQL',
      code: {
        language: 'sql',
        content:
          "-- External → managed, in place\nALTER TABLE sales.core.orders_ext SET MANAGED;\n\n-- Managed → external: no in-place command; copy the data out\nCREATE TABLE sales.core.orders_export (id BIGINT, amount DOUBLE)\nLOCATION 's3://acme-sales/landing/orders_export';\nINSERT INTO sales.core.orders_export SELECT id, amount FROM sales.core.orders;\n\n-- Non-Delta external table (e.g. CSV) → managed Delta: copy with CTAS\nCREATE TABLE sales.core.raw_orders AS SELECT * FROM sales.core.raw_orders_csv;",
      },
      explanation:
        '`SET MANAGED` exists only in the external-to-managed direction and only for Delta. Every other conversion is a copy into a new table with a new identity. Grants, history and downstream references do not follow automatically.',
    },
    {
      id: 'mistake-external-safer',
      type: 'mistake',
      title: '“External is safer, so use it everywhere”',
      myth: '“Since DROP can’t delete external data, external tables are the safe default.”',
      reality:
        'That safety is really *unmanagement*. You own file cleanup (orphaned data accumulates), you lose predictive optimization, and other tools can write to the path behind Unity Catalog’s back. Managed tables already have a recovery window through `UNDROP`. Databricks’ default is the opposite: **managed unless** a system outside Databricks needs the files at a path you control. Protection from deletion comes from permissions, not table type.',
    },
    {
      id: 'mcq-drop',
      type: 'mcq',
      question:
        'Three months after a table was dropped, its data files are found intact at the exact path that was given in the table’s `LOCATION` clause. The table no longer appears in Catalog Explorer, and `UNDROP` cannot find it. What explains this?',
      options: [
        { id: 'a', text: 'The table was managed, and its files are still inside the UNDROP retention window.' },
        { id: 'b', text: 'The table was external: DROP removed only the metadata, and Unity Catalog never deletes files at an external path.' },
        { id: 'c', text: 'Unity Catalog keeps every dropped table’s files for 90 days before purging them.' },
        { id: 'd', text: 'The DROP failed silently and the table is still registered.' },
      ],
      correct: ['b'],
      optionFeedback: {
        a: 'The managed retention window is 7 days by default and at most 30 days, and a managed table is created without a `LOCATION`. Neither fits this table.',
        b: 'A `LOCATION` clause makes a table external, and dropping an external table never deletes its files.',
        c: 'There is no 90-day rule. Managed tables are retained 7 days by default (0 hours to 30 days, configurable); external files are not deleted at all.',
        d: 'The table is gone from the catalog, so the DROP succeeded.',
      },
      explanation:
        'A table created with a `LOCATION` clause is **external**. Unity Catalog owns only its metadata, so `DROP TABLE` removes the catalog entry and leaves the files in place indefinitely. A **managed** table has no `LOCATION`; its files are deleted after a recovery window (7 days by default, at most 30).',
      examObjective:
        'Differentiate between managed and external tables in Unity Catalog and perform basic operations (create, modify, delete, and convert between managed and external tables) on them.',
    },
    {
      id: 'mcq-convert',
      type: 'mcq',
      question:
        'A team owns an external Delta table `finance.core.ledger` with grants to six groups and three views built on it. The team wants `ledger` to become a managed table so predictive optimization maintains it, without breaking the grants or the views. What should the team do?',
      options: [
        { id: 'a', text: 'Run `CREATE TABLE finance.core.ledger_m AS SELECT * FROM finance.core.ledger`, then drop the original.' },
        { id: 'b', text: 'Run `ALTER TABLE finance.core.ledger SET MANAGED` on Databricks Runtime 17.3 LTS+ or serverless.' },
        { id: 'c', text: 'Run `ALTER TABLE finance.core.ledger UNSET LOCATION`.' },
        { id: 'd', text: 'Drop the table and immediately `UNDROP` it; it comes back as managed.' },
      ],
      correct: ['b'],
      optionFeedback: {
        a: 'A CTAS works as a copy, but the new table has a new name and identity: grants and views would have to be rebuilt.',
        b: '`SET MANAGED` converts in place, keeping name, permissions, dependent views and history.',
        c: 'There is no `UNSET LOCATION` command.',
        d: '`UNDROP` restores a table as it was; it does not change its type.',
      },
      explanation:
        '`ALTER TABLE … SET MANAGED` converts an external Delta table to a managed one **in place**, keeping its name, grants, views and history, with only a brief writer pause. `SET MANAGED` needs DBR 17.3 LTS+ or serverless, plus ownership or `MANAGE` on the table. `UNSET MANAGED` rolls the conversion back within 14 days. A CTAS copy creates a different table.',
      examObjective:
        'Differentiate between managed and external tables in Unity Catalog and perform basic operations (create, modify, delete, and convert between managed and external tables) on them.',
    },
    {
      id: 'flash-managed',
      type: 'flashcard',
      front: 'What makes a table external at creation, what happens to its files on DROP, and how do you convert it to managed?',
      back: 'A `LOCATION \'<path>\'` clause (inside an external location) · DROP keeps the files · `ALTER TABLE … SET MANAGED` converts it in place (Delta only; rollback with `UNSET MANAGED` within 14 days).',
    },
    {
      id: 'recap',
      type: 'recap',
      title: 'You now control table lifecycles deliberately',
      points: [
        '**Managed**: Unity Catalog owns files (Delta or Iceberg); DROP deletes them after a 7-day `UNDROP` window.',
        '**External**: files at your `LOCATION`; DROP keeps them. Needs an external location + `CREATE EXTERNAL TABLE`.',
        'Storage credential = cloud identity; external location = path + credential; no overlaps.',
        '`DESCRIBE TABLE EXTENDED` shows Type and Location; `DESCRIBE EXTERNAL LOCATION` shows a location’s URL.',
        'Volumes follow the same managed/external DROP rule for files.',
        '**Foreign** tables come through Lakehouse Federation and are read-only.',
        '`SET MANAGED` converts external Delta → managed in place; every other conversion is a copy.',
      ],
      closing: 'You know who owns the data. Next: who is allowed to *touch* it — privileges, principals and GRANT/REVOKE. 🔑',
    },
  ],
}
