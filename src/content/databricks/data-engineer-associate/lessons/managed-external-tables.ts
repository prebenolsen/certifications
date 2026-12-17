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
      title: 'One DROP deleted the files, the other did not',
      body: 'Two engineers each drop a deprecated table. For the first engineer, the data files are gone a week later. For the second engineer, the files stay in an S3 bucket, which is lucky because a downstream team still reads them.\n\nBoth engineers ran the same command. The outcomes differ because the first table was created as a **managed** table and the second as an **external** table.',
      atWork:
        'Before dropping any table, check which kind it is with `DESCRIBE TABLE EXTENDED`. The difference between managed and external tables is also named in the official exam outline.',
    },
    {
      id: 'concept-two-kinds',
      type: 'concept',
      title: 'Managed or external: who owns the data files',
      body: 'For a **managed table**, Unity Catalog owns the metadata *and* the data files. You choose no path. The files go into the managed storage location configured for the schema, catalog or metastore. Dropping a managed table **also deletes its files**, after a recovery window covered later in this lesson.\n\nFor an **external table**, Unity Catalog owns only the metadata. The files live at a path **you** choose and manage (`LOCATION \'s3://…\'`). Dropping an external table **removes only the catalog entry**; the files stay.\n\nManaged and external tables are queried and secured the same way. What differs is who stores, maintains and deletes the files.',
      takeaways: [
        'Managed table: Unity Catalog owns the files, and `DROP` deletes them.',
        'External table: you own the files at a `LOCATION`, and `DROP` keeps them.',
        'Queries and grants work the same way on both kinds.',
      ],
    },
    {
      id: 'diagram-managed-external',
      type: 'diagram',
      title: 'Managed vs external tables side by side',
      spec: {
        kind: 'compare',
        left: {
          label: 'Managed table',
          sublabel: 'no LOCATION at creation',
          tone: 'brand',
          items: [
            'Files in Unity Catalog managed storage',
            'Formats: **Delta** (default) or **Iceberg**',
            'DROP → metadata and files deleted (`UNDROP` possible for 7 days by default)',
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
            'You run `OPTIMIZE` and `VACUUM` yourself',
          ],
        },
      },
      caption:
        'Managed is the default, and Databricks recommends it. Choose an external table when a system outside Databricks must own the files or read them at a fixed path.',
    },
    {
      id: 'concept-managed-features',
      type: 'concept',
      title: 'Why managed is the default: automatic maintenance',
      body: 'Because Unity Catalog owns a managed table’s files, Databricks can also maintain those files. **Predictive optimization** is on by default for managed tables: Databricks automatically runs `OPTIMIZE`, `VACUUM` and statistics collection on the tables that need it.\n\nA managed table is a **Delta** table unless it is created with `USING iceberg`, which makes an Apache Iceberg table. An external table can be Delta or a plain file format (CSV, JSON, Parquet…). An external table has ACID transactions and time travel only if its format is Delta.',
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
      body: 'Unity Catalog does not let users point a table at any bucket they like. An admin first registers the storage, using two objects from Module 1:\n\n• A **storage credential** is a cloud identity Databricks can use, such as an AWS IAM role.\n• An **external location** pairs a storage path (`s3://bucket/path`) with a storage credential. Privileges on the storage are granted on the external location.\n\nTo create an external table, a user needs **`CREATE EXTERNAL TABLE`** on an external location that covers the path. The user also needs `CREATE TABLE` on the schema, as for any table.\n\nExternal locations **cannot overlap**. Each path belongs to one external location, so it is always clear which permissions apply to the path.',
      takeaways: [
        'A storage credential is the cloud identity. An external location is a path plus a storage credential.',
        '`CREATE EXTERNAL TABLE` is granted on the external location.',
        'External location paths may not overlap.',
      ],
    },
    {
      id: 'example-create',
      type: 'example',
      title: 'Creating, modifying and dropping both kinds',
      intro: 'In `CREATE TABLE`, only the `LOCATION` clause makes a table external:',
      code: {
        language: 'sql',
        content:
          "-- One-time setup by an admin: a governed path\nCREATE EXTERNAL LOCATION sales_landing\n  URL 's3://acme-sales/landing'\n  WITH (STORAGE CREDENTIAL acme_s3_role);\nGRANT CREATE EXTERNAL TABLE ON EXTERNAL LOCATION sales_landing TO `data_engineers`;\n\n-- Managed: no LOCATION\nCREATE TABLE sales.core.orders (id BIGINT, amount DOUBLE);\n\n-- External: a path inside that external location\nCREATE TABLE sales.core.orders_ext (id BIGINT, amount DOUBLE)\nLOCATION 's3://acme-sales/landing/orders';\n\n-- Modify either the same way\nALTER TABLE sales.core.orders ADD COLUMN currency STRING;\n\n-- Delete: same command, different consequences\nDROP TABLE sales.core.orders;      -- files deleted (recoverable 7 days)\nDROP TABLE sales.core.orders_ext;  -- files stay in the bucket",
      },
      explanation:
        'For Delta tables, `ALTER TABLE`, `INSERT`, `MERGE` and grants work the same way on both kinds. Only `CREATE` (where the files go) and `DROP` (whether the files are deleted) differ. An external table in another format, such as CSV, does not support `MERGE`.',
    },
    {
      id: 'example-describe',
      type: 'example',
      title: 'Checking a table’s type and storage path',
      intro: 'Exam questions may ask which command shows where data is stored:',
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
      title: 'UNDROP restores a dropped table within 7 days',
      body: 'Dropping a managed table removes it from the catalog immediately, but the files are not deleted on the spot. Unity Catalog keeps the files for a retention window, **7 days by default**, then deletes them in the background. The window can be changed per catalog or schema: 7 to 30 days, or 0 hours to turn recovery off.\n\nWithin that window, **`UNDROP TABLE`** brings the table back with its data, history and grants. `SHOW TABLES DROPPED` lists the tables that can be recovered. The list includes table IDs, which are needed when several dropped tables share a name.\n\n`UNDROP TABLE` also works on a dropped **external** table, by default for the same 7 days. Only the catalog entry needs restoring, because the files were never deleted.',
      takeaways: [
        'After `DROP`, a managed table’s files are kept for 7 days by default, then deleted.',
        '`UNDROP TABLE name` (or `WITH ID`) restores the table with its data and grants.',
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
          'DROP TABLE sales.core.orders;           -- dropped by mistake\n\nSHOW TABLES DROPPED IN sales.core;      -- lists it, with a table ID and drop time\n\nUNDROP TABLE sales.core.orders;         -- restored with data, history and grants\n-- if two dropped tables share the name:\n-- UNDROP TABLE WITH ID \'6d2e…\';',
      },
      explanation:
        '`UNDROP` does not restore primary-key and foreign-key constraints, so add them again afterwards. After the retention window, `UNDROP` fails. To prevent accidental drops, limit who owns the table or holds `MANAGE` on it, because those principals can drop it.',
    },
    {
      id: 'tf-undrop',
      type: 'truefalse',
      statement:
        'In Unity Catalog, dropping a managed table deletes its data files immediately and permanently.',
      answer: false,
      explanation:
        'The table leaves the catalog immediately, but its files are kept for a recovery window: **7 days by default**. The window can be set to 7–30 days per catalog or schema, or to 0 hours to turn recovery off. Within the window, `UNDROP TABLE` restores the table. After the window, Databricks deletes the files in the background.',
    },
    {
      id: 'concept-volumes',
      type: 'concept',
      title: 'Volumes are also managed or external',
      body: 'Tables govern tabular data. **Volumes** govern files that are not tables (CSV drops, images, PDFs, JARs), reached at `/Volumes/<catalog>/<schema>/<volume>/<path>`.\n\nVolumes come in the same two kinds, with the same DROP rule:\n\n• A **managed volume** stores its files in Unity Catalog managed storage. Drop a managed volume and the files are deleted.\n• An **external volume** is registered on a path inside an external location. Creating an external volume requires the `CREATE EXTERNAL VOLUME` privilege on that location. Drop an external volume and the files stay.\n\nAccess is granted with `READ VOLUME` and `WRITE VOLUME`, not `SELECT`.',
      takeaways: [
        'A volume is a governed folder of non-tabular files under `/Volumes/…`.',
        'Dropping a managed volume deletes its files. Dropping an external volume keeps them.',
        'Volume privileges: `READ VOLUME`, `WRITE VOLUME`.',
      ],
    },
    {
      id: 'concept-foreign',
      type: 'concept',
      title: 'Foreign tables: data that stays in another system',
      body: 'The data of a **foreign table** lives in another system, such as PostgreSQL or Snowflake. **Lakehouse Federation** makes the table visible in Unity Catalog by mirroring the external database as a *foreign catalog*. Foreign tables are **read-only** from Databricks and get no automatic maintenance. Dropping a foreign table in Databricks does not delete anything in the source system.\n\nTables created before Unity Catalog appear in the legacy `hive_metastore` catalog, which has its own managed and external tables. `hive_metastore` is deprecated, so create new tables in Unity Catalog. During a migration, a workspace’s own Hive metastore can also be added as a foreign catalog. Its tables are the one exception to the read-only rule: Databricks can write to them.',
      takeaways: [
        'Unity Catalog has three table types: managed, external and foreign.',
        'Foreign tables from an external database are read-only and queried in place through Lakehouse Federation.',
        '`hive_metastore` is legacy and deprecated.',
      ],
    },
    {
      id: 'concept-convert',
      type: 'concept',
      title: 'Converting external to managed: SET MANAGED',
      body: '**`ALTER TABLE … SET MANAGED`** converts an external **Delta** table into a managed one **in place**. Databricks copies the files into managed storage and then switches the table to the copy. The table keeps its **name, grants, dependent views and history**. Writes pause briefly during the switch: about 1–2 minutes, or up to about 5 minutes for a 10 TB table.\n\nRequirements: Databricks Runtime **17.3 LTS or later** (or serverless) and **ownership or `MANAGE`** on the table.\n\n`ALTER TABLE … UNSET MANAGED` rolls the conversion back. Databricks keeps the original files at the external location for **14 days**, so the rollback must happen within that time.',
      takeaways: [
        '`ALTER TABLE t SET MANAGED` converts an external Delta table to a managed table.',
        'The table keeps its name, grants, views and history. Writes pause briefly.',
        '`UNSET MANAGED` rolls the conversion back within 14 days.',
      ],
    },
    {
      id: 'example-convert',
      type: 'example',
      title: 'Converting in both directions with SQL',
      code: {
        language: 'sql',
        content:
          "-- External → managed, in place\nALTER TABLE sales.core.orders_ext SET MANAGED;\n\n-- Managed → external: copy the data into a new external table\n-- (UNSET MANAGED only rolls back a recent SET MANAGED)\nCREATE TABLE sales.core.orders_export\nLOCATION 's3://acme-sales/landing/orders_export'\nAS SELECT * FROM sales.core.orders;\n\n-- Non-Delta external table (e.g. CSV) → managed Delta: copy with CTAS\nCREATE TABLE sales.core.raw_orders AS SELECT * FROM sales.core.raw_orders_csv;",
      },
      explanation:
        '`SET MANAGED` converts in one direction only, from external to managed, and the table must be Delta. The other two conversions copy the rows into a new table. The new table starts without the old table’s grants and history, and existing queries and views still point at the old table.',
    },
    {
      id: 'mistake-external-safer',
      type: 'mistake',
      title: '“External is safer, so use it everywhere”',
      myth: '“Since DROP can’t delete external data, external tables are the safe default.”',
      reality:
        'The files of an external table do survive a `DROP`, but external tables have costs:\n\n• Files of dropped tables stay in storage until someone deletes them.\n• Predictive optimization does not run, so you schedule maintenance yourself.\n• Tools with direct access to the bucket can change the files without Unity Catalog checking their permissions.\n\nManaged tables have their own protection: `UNDROP` recovers an accidental drop within 7 days by default. **Use managed tables** unless a system outside Databricks needs the files at a path you control.',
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
        c: 'There is no 90-day rule. A dropped managed table’s files are kept for 7 days by default and 30 days at most. An external table’s files are not deleted at all.',
        d: 'The table is gone from the catalog, so the DROP succeeded.',
      },
      explanation:
        'A table created with a `LOCATION` clause is **external**. Unity Catalog owns only its metadata, so `DROP TABLE` removes the catalog entry and leaves the files in place. A **managed** table has no `LOCATION`, and its files are deleted after a recovery window (7 days by default, at most 30).',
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
        { id: 'b', text: 'Run `ALTER TABLE finance.core.ledger SET MANAGED` and leave the grants and views as they are.' },
        { id: 'c', text: 'Run `ALTER TABLE finance.core.ledger UNSET LOCATION`.' },
        { id: 'd', text: 'Drop the table and immediately `UNDROP` it; it comes back as managed.' },
      ],
      correct: ['b'],
      optionFeedback: {
        a: 'This statement copies the data into a new table with a new name. The grants and views would have to be recreated.',
        b: '`SET MANAGED` converts the table in place and keeps its name, grants, dependent views and history.',
        c: 'There is no `UNSET LOCATION` command.',
        d: '`UNDROP` restores a table as it was; it does not change its type.',
      },
      explanation:
        '`ALTER TABLE … SET MANAGED` converts an external Delta table to a managed one **in place**, keeping its name, grants, views and history, with only a brief pause for writes. `SET MANAGED` needs Databricks Runtime 17.3 LTS or later, or serverless compute, plus ownership of the table or `MANAGE` on it. `UNSET MANAGED` rolls the conversion back within 14 days. `CREATE TABLE … AS SELECT` creates a separate table without the grants.',
      examObjective:
        'Differentiate between managed and external tables in Unity Catalog and perform basic operations (create, modify, delete, and convert between managed and external tables) on them.',
    },
    {
      id: 'flash-managed',
      type: 'flashcard',
      front: 'What makes a table external at creation, what happens to its files on DROP, and how do you convert it to managed?',
      back: '• A `LOCATION \'<path>\'` clause makes the table external. The path must be inside an external location.\n• `DROP` keeps the files.\n• `ALTER TABLE … SET MANAGED` converts a Delta table in place. `UNSET MANAGED` rolls the conversion back within 14 days.',
    },
    {
      id: 'recap',
      type: 'recap',
      title: 'You now know what happens to a table’s files',
      points: [
        '**Managed table**: Unity Catalog owns the files (Delta or Iceberg). `DROP` deletes them after a recovery window, 7 days by default.',
        '**External table**: the files are at your `LOCATION`, and `DROP` keeps them. Creating one needs `CREATE EXTERNAL TABLE` on an external location.',
        'A storage credential is a cloud identity. An external location is a path plus a credential, and locations cannot overlap.',
        '`DESCRIBE TABLE EXTENDED` shows Type and Location; `DESCRIBE EXTERNAL LOCATION` shows a location’s URL.',
        'Dropping a managed volume deletes its files. Dropping an external volume keeps them.',
        '**Foreign** tables come through Lakehouse Federation. Tables from an external database are read-only.',
        '`SET MANAGED` converts an external Delta table to managed in place. Converting managed to external, or a non-Delta table to managed, means copying into a new table.',
      ],
      closing: 'Next: who is allowed to read and change the data, with privileges, principals, `GRANT` and `REVOKE`. 🔑',
    },
  ],
}
