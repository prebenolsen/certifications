import type { Lesson } from '@/types/content'

/**
 * Lesson: the lakehouse, Delta Lake, ACID, Unity Catalog, and the control /
 * compute plane split.
 * Maps to exam Section 1 (core components of the Data Intelligence Platform:
 * architecture, Delta Lake, Unity Catalog). Covers sample question 2.
 *
 * v2: adds warehouse vs lake vs lakehouse side by side, the data swamp, ACID
 * via the bank-transfer example (per-statement ACID vs multi-statement
 * transactions), open formats, the serverless compute plane, and the
 * medallion pointer. Deep Delta history/maintenance moved to
 * `delta-history-maintenance`.
 */
export const lakehouseFoundationsLesson: Lesson = {
  id: 'lakehouse-foundations',
  title: 'Why the lakehouse exists',
  summary:
    'Data warehouses vs data lakes, how Delta Lake’s transaction log adds ACID guarantees to files, what Unity Catalog adds, and where Databricks runs your work.',
  status: 'complete',
  cards: [
    {
      id: 'hook',
      type: 'scenario',
      eyebrow: 'Why this matters',
      title: 'Two copies of the data, two revenue numbers',
      body: 'Your company keeps a **data warehouse** for dashboards and a separate **data lake** for machine learning. Every night, jobs copy data between the two. Sometimes a copy fails or runs late, so the two systems no longer match. The BI team and the ML team then report *different revenue numbers* for the same month.\n\nA **lakehouse** removes the cause of this problem. A lakehouse keeps **one copy of the data**, and BI and ML both use that copy.',
      atWork: 'When two teams disagree about a number, check first whether they read from two different copies of the data.',
    },
    {
      id: 'diagram-lake-warehouse',
      type: 'diagram',
      title: 'Data warehouse vs data lake',
      spec: {
        kind: 'compare',
        left: {
          label: 'Data warehouse',
          sublabel: 'modeled, reliable, expensive',
          tone: 'brand',
          items: [
            'Structured tables, schema defined up front',
            'ACID transactions, fast SQL, good for BI',
            'Proprietary storage format; data must be loaded in',
            'Poor fit for images, logs, ML training data',
          ],
        },
        right: {
          label: 'Data lake',
          sublabel: 'cheap, flexible, unreliable',
          tone: 'accent',
          items: [
            'Any file in cloud object storage (S3, ADLS, GCS)',
            'Open formats: Parquet, JSON, CSV, images',
            'No transactions: a failed write can leave half a dataset',
            'No schema enforcement, and no catalog of what is stored',
          ],
        },
      },
      caption: 'A **lakehouse** keeps the storage of the data lake (cheap, open, any type of data) and adds the guarantees of the warehouse (transactions, schemas, governance, fast SQL).',
    },
    {
      id: 'concept-swamp',
      type: 'concept',
      title: 'How a data lake becomes a data swamp',
      body: 'A data lake accepts any file. That makes the lake flexible, but nothing keeps it in order: a plain data lake has no schema enforcement, no record of who wrote what, and no transactions. Over time the lake can fill up with half-written folders, duplicate extracts, and files nobody understands. The result is called a **data swamp**: the data is there, but nobody can find it or trust it.\n\nA lakehouse keeps the files in the data lake and adds two things:\n\n• A **transaction log** for every table, which is the job of **Delta Lake**.\n• A **catalog with permissions** for all the data, which is the job of **Unity Catalog**.',
      takeaways: [
        'A data swamp is a data lake where nobody can find or trust the data.',
        'A lakehouse is data lake storage plus a transaction log and a catalog.',
      ],
    },
    {
      id: 'analogy-catalogue',
      type: 'analogy',
      title: 'A reference library, a storage unit, and a cataloged storage unit',
      body: 'A **data warehouse** is a reference library: everything cataloged and findable in seconds, but a librarian decides what is allowed in, and shelf space is expensive.\n\nA **data lake** is a self-storage unit: cheap by the square meter, takes anything. Nothing is indexed, so finding one document means opening boxes.\n\nA **lakehouse** adds the library’s catalog to the storage unit. The space is just as cheap and still takes anything, but now every box has a record: what is inside, who put the contents there, when, and what changed.',
      mapping: [
        { from: 'Reference library', to: 'Warehouse: findable and reliable, but gated and costly' },
        { from: 'Self-storage unit', to: 'Lake: cheap and takes anything, but unindexed' },
        { from: 'A catalog over the storage unit', to: 'Lakehouse: cheap, open storage with a full record of what is in it' },
        { from: 'The record of what changed', to: 'Delta Lake’s transaction log' },
        { from: 'The catalog itself', to: 'Unity Catalog' },
      ],
    },
    {
      id: 'concept-delta',
      type: 'concept',
      title: 'Delta Lake: Parquet files plus a transaction log',
      body: '**Delta Lake** is an **open table format**. A Delta table is a folder in cloud storage with two parts:\n\n• **Parquet files**, which hold the data.\n• A subfolder called `_delta_log`, which holds the **transaction log**: a numbered list of commits. Each commit records which files a write added to the table and which files it removed.\n\nA write has two steps. First, Spark writes the new Parquet files. Then Delta adds a commit to the log. Readers only use files that the log lists, so the new files stay invisible until the commit is written. If the job fails before the commit, readers never see the new files.\n\nOn Databricks, **every table is a Delta table unless you choose another format**.',
      takeaways: [
        'A Delta table is Parquet data files plus commits in `_delta_log`.',
        'A write becomes visible at the commit: either all of its files, or none.',
        'Delta is the default table format on Databricks.',
      ],
    },
    {
      id: 'concept-acid',
      type: 'concept',
      title: 'ACID: what each letter guarantees',
      body: 'To transfer $100 from account 1 to account 2, a job subtracts $100 from account 1 and then adds $100 to account 2. If the job crashes between the two steps, the $100 is lost. **ACID** is a set of four guarantees about changes to data:\n\n• **Atomicity** — all of a transaction happens, or none of it. If both steps of the transfer belong to one transaction, atomicity protects the $100.\n• **Consistency** — the data obeys its rules (types, constraints) after every change.\n• **Isolation** — concurrent readers and writers do not see each other’s half-finished work. Delta readers always see a complete snapshot.\n• **Durability** — once committed, a change stays committed.\n\nPlain files in a data lake do not come with these guarantees. Delta Lake’s transaction log provides all four.',
      takeaways: [
        'A failed Delta write leaves the table exactly as it was.',
        'Readers see a consistent snapshot even while a write is running.',
        'If two writes conflict, one succeeds and the other fails and can be retried. Delta takes no locks and checks for conflicts at the commit. This is called **optimistic concurrency control**.',
      ],
    },
    {
      id: 'concept-transaction-scope',
      type: 'concept',
      title: 'By default, a transaction covers one statement on one table',
      body: 'An `UPDATE`, `MERGE` or `INSERT` on a Delta table is atomic by itself. Two statements in a row are two separate commits. If the second statement fails, the first has already changed the table.\n\nThe $100 transfer needs two updates that succeed or fail together. For such cases Databricks offers **multi-statement transactions**. Every table they write to must be a **Unity Catalog managed table** (a table whose files Unity Catalog manages) with **catalog commits** turned on. Catalog commits is a table feature that lets Unity Catalog coordinate the commits.\n\nMulti-statement transactions are a recent addition. Older material may therefore say that Delta Lake has no transactions across several statements or tables.\n\nFor the exam, remember the default: **Delta is ACID per statement, per table**.',
      takeaways: [
        'By default, each statement is its own atomic commit on one table.',
        'Multi-statement transactions can cover several tables. They need Unity Catalog managed tables with catalog commits.',
      ],
    },
    {
      id: 'example-acid',
      type: 'example',
      title: 'Two separate commits vs one transaction',
      intro: 'The first version makes two independent commits. The second version succeeds or fails as a whole:',
      code: {
        language: 'sql',
        content:
          "-- Two separate commits: a failure in the 2nd leaves the 1st applied\nUPDATE bank.accounts SET balance = balance - 100 WHERE id = 1;\nUPDATE bank.accounts SET balance = balance + 100 WHERE id = 2;\n\n-- One transaction (Unity Catalog managed tables with catalog commits)\nBEGIN ATOMIC\n  UPDATE bank.accounts SET balance = balance - 100 WHERE id = 1;\n  UPDATE bank.accounts SET balance = balance + 100 WHERE id = 2;\nEND;\n\n-- Interactive form (SQL warehouses): BEGIN TRANSACTION; ... COMMIT; / ROLLBACK;",
      },
      explanation: '`BEGIN ATOMIC … END` commits when every statement succeeds and rolls everything back on any error. With `BEGIN TRANSACTION`, you end the transaction yourself with `COMMIT` or `ROLLBACK`.',
    },
    {
      id: 'tf-acid',
      type: 'truefalse',
      statement:
        'A Spark job overwriting a Delta table crashes halfway through. Readers querying the table afterwards will see a mix of old and new data files.',
      answer: false,
      explanation:
        'Delta writes data files first and only then adds a commit to the `_delta_log` transaction log. A crash before the commit means the new files are never referenced, so readers keep seeing the previous complete version. This all-or-nothing behavior is **atomicity**, the A in ACID.',
    },
    {
      id: 'concept-timetravel',
      type: 'concept',
      title: 'Time travel: reading an earlier version of a table',
      body: 'Every change to a Delta table is a numbered commit, so the transaction log is also a **history** of the table. The log records which operation ran, who ran it, when, and which files it changed.\n\nWith that history, Delta can read the table **as it was at an earlier version**. Reading an earlier version is called **time travel**. Time travel works as long as the old data files still exist. Two common uses:\n\n• Undo a bad load by restoring the version before it.\n• Show an auditor what the data looked like last week.\n\nThe next lesson covers how long old versions are kept and what removes them.',
      takeaways: [
        'Every write creates a new table **version**.',
        'Time travel means querying an earlier version. `RESTORE` makes an earlier version current again.',
      ],
    },
    {
      id: 'example-timetravel',
      type: 'example',
      title: 'History, time travel and restore in SQL',
      intro: 'All three features use ordinary SQL on the table name:',
      code: {
        language: 'sql',
        content:
          "DESCRIBE HISTORY sales.orders;                    -- every version: who / what / when\n\nSELECT * FROM sales.orders VERSION AS OF 42;      -- read an old version\nSELECT * FROM sales.orders TIMESTAMP AS OF '2026-07-01';\n\nRESTORE TABLE sales.orders TO VERSION AS OF 42;   -- the actual rollback",
      },
      explanation: '`DESCRIBE HISTORY` also works as an **audit trail** of changes, because every commit records the operation, the user and the timestamp.',
    },
    {
      id: 'concept-open-formats',
      type: 'concept',
      title: 'Open formats: other engines can read the same tables',
      body: 'A traditional data warehouse stores data in its own format, which other engines cannot read directly. Moving to another product then means exporting all the data.\n\nA Delta table is Parquet files plus a log, and both formats are publicly documented. Other engines, such as open-source Spark and Trino, can therefore read the table too.\n\nDatabricks also supports **Apache Iceberg**, the other major open table format. Iceberg works on the same idea: data files, plus metadata that says which files belong to each version. A Unity Catalog managed table can be Delta or Iceberg. Delta is the default.',
      takeaways: [
        'Delta Lake and Apache Iceberg are both open table formats.',
        'With an open format, any compatible engine can read the same files.',
      ],
    },
    {
      id: 'concept-uc',
      type: 'concept',
      title: 'Unity Catalog: one place to govern all data',
      body: '**Unity Catalog** is the **data governance** layer of Databricks. Unity Catalog controls who can access which data, and records where data came from and who used it.\n\nEvery table, view, volume (a governed folder of files), function and model gets a three-part name: `catalog.schema.object`. Permissions, **lineage** (which table was built from which) and audit logs are kept in one central place.\n\nUnity Catalog sits above the workspaces. The same permissions apply in every workspace attached to the same metastore. Before Unity Catalog, each workspace kept its own access rules, so answering “who can read customer emails?” meant checking every workspace.\n\nThe Unity Catalog lesson later in this module covers the objects. Module 7 covers the permissions.',
      takeaways: [
        'Every object has a three-part name: `catalog.schema.object`.',
        'One set of permissions applies in all workspaces attached to the metastore.',
        'Unity Catalog records **lineage** and **audit logs** automatically.',
      ],
    },
    {
      id: 'diagram-architecture',
      type: 'diagram',
      title: 'Control plane vs compute plane',
      spec: {
        kind: 'compare',
        left: {
          label: 'Control plane',
          sublabel: 'Databricks’ cloud account',
          tone: 'brand',
          items: [
            'Web app, notebook editor, APIs',
            'Job scheduler and compute manager',
            'Unity Catalog metadata and permissions',
          ],
        },
        right: {
          label: 'Compute plane',
          sublabel: 'where Spark processes data',
          tone: 'accent',
          items: [
            '**Classic**: clusters run in **your** cloud account',
            '**Serverless**: compute runs in **Databricks’** account, same region',
          ],
        },
      },
      caption: 'The control plane decides what runs, and the compute plane runs it. Table data sits in cloud object storage (S3, ADLS or GCS), separate from both. Older material calls the compute plane the **data plane**.',
    },
    {
      id: 'concept-planes',
      type: 'concept',
      title: 'Where your compute and your data are located',
      body: 'The **control plane** is the set of backend services that Databricks runs: the web UI, the job scheduler, and Unity Catalog’s metadata.\n\nThe **compute plane** is where Spark reads and transforms data. There are two compute planes:\n\n• **Classic compute plane** — clusters are VMs **in your cloud account**, in your network. The VMs appear on your cloud bill.\n• **Serverless compute plane** — compute runs **in Databricks’ account**, in the same region as your workspace. Each workspace is isolated by its own network boundary. You pay only for DBUs.\n\nTable data stays in cloud storage, normally in your own cloud account. The exception is **default storage**: storage that Databricks manages in its own account, used mainly by serverless workspaces.',
      takeaways: [
        'The control plane manages the work. The compute plane executes it.',
        'Classic compute runs in your cloud account. Serverless compute runs in Databricks’ account.',
        'Unity Catalog keeps metadata and permissions in the control plane. The table data stays in cloud storage.',
      ],
    },
    {
      id: 'mistake-delta',
      type: 'mistake',
      title: 'Delta Lake is a table format, not a storage service',
      myth: '“Delta Lake is a separate storage service — my data gets copied into Databricks.”',
      reality:
        'Delta Lake is a **format** for tables in cloud object storage (S3, ADLS or GCS). The data is stored there as Parquet files. The `_delta_log` folder next to those files makes them behave like one transactional table.',
    },
    {
      id: 'concept-medallion',
      type: 'concept',
      title: 'The medallion architecture: bronze, silver, gold',
      body: 'Databricks recommends organizing a lakehouse with the **medallion architecture** (also called *multi-hop*): three layers of tables, where each layer has higher quality than the one before.\n\n• **Bronze** — raw data as it arrived, plus details such as load time and source file. Bronze keeps the original data so that later layers can be rebuilt.\n• **Silver** — data that has been cleaned, deduplicated, given correct types, and joined.\n• **Gold** — business-level aggregates and models for dashboards and ML.\n\nAll three layers are normally **stored as Delta tables**, so each layer can be queried. Module 3 builds each layer.',
      takeaways: [
        'Bronze is raw, silver is clean, and gold is ready for business use.',
        'Each layer is stored as tables, not only held in memory during a job.',
      ],
    },
    {
      id: 'mcq-platform',
      type: 'mcq',
      question:
        'A data engineer needs rapid pipeline iteration with reliable rollbacks after bad ingests, audit trails for compliance, and one consistent source of truth for both AI and BI workloads. Which approach meets all of these requirements?',
      options: [
        { id: 'a', text: 'CSV files on DBFS with manual file versioning and nightly copies for rollback.' },
        { id: 'b', text: 'Delta Lake ACID transactions and time travel, governed by Unity Catalog for consistent access and lineage.' },
        { id: 'c', text: 'Cloud object storage only, with ad hoc SQL queries for recovery and governance.' },
        { id: 'd', text: 'Ephemeral in-memory DataFrames for audit trails and BI distribution.' },
      ],
      correct: ['b'],
      optionFeedback: {
        a: 'DBFS (the Databricks File System) is an older way to store files. Manual copies give neither transactions nor an audit trail, and the copies stop matching each other.',
        b: 'Time travel covers rollbacks, the transaction log and Unity Catalog cover the audit trail, and one governed table serves both AI and BI.',
        c: 'Plain object storage has no table transactions, no table history, and no permissions on tables or columns.',
        d: 'In-memory DataFrames disappear when the compute stops, so they cannot serve as an audit trail.',
      },
      explanation:
        'Each requirement is met by one part of the platform:\n\n• **Rollbacks** — Delta time travel can restore the version before a bad ingest.\n• **Audit trails** — the Delta transaction log records every change, and Unity Catalog records access and lineage.\n• **One source of truth** — AI and BI read the same governed Delta tables instead of separate copies.',
      examObjective:
        'Understand the core components of the Databricks Data Intelligence Platform, such as its architecture, Delta Lake, and Unity Catalog.',
    },
    {
      id: 'mcq-planes',
      type: 'mcq',
      question:
        'A security reviewer asks where a scheduled notebook’s Spark executors physically run when the job uses **serverless** compute, compared with a classic job cluster. Which answer is correct?',
      options: [
        { id: 'a', text: 'Both run in the customer’s cloud account; serverless only starts faster.' },
        { id: 'b', text: 'Serverless runs in the Databricks control plane alongside the web application.' },
        { id: 'c', text: 'Serverless runs in Databricks’ account, in the workspace’s region; the classic cluster runs in the customer’s account.' },
        { id: 'd', text: 'Both run in Databricks’ account; only the data files stay in the customer’s account.' },
      ],
      correct: ['c'],
      optionFeedback: {
        a: 'Only classic compute runs in the customer’s account. Serverless machines belong to Databricks.',
        b: 'The control plane manages and schedules; it does not run customer Spark workloads.',
        c: 'There are two compute planes: classic in the customer’s account, and serverless in Databricks’ account.',
        d: 'Classic clusters are VMs in the customer’s own cloud account.',
      },
      explanation:
        'Databricks separates the **control plane** (web app, scheduler, Unity Catalog metadata) from the **compute plane**. The **classic** compute plane runs clusters in the customer’s cloud account. The **serverless** compute plane runs compute in Databricks’ account in the same region, with network isolation per workspace.',
      examObjective:
        'Understand the core components of the Databricks Data Intelligence Platform, such as its architecture, Delta Lake, and Unity Catalog.',
    },
    {
      id: 'flash-log',
      type: 'flashcard',
      front: 'What single mechanism gives Delta Lake ACID transactions, time travel, *and* an audit history?',
      back: 'The **transaction log** (`_delta_log`): an ordered record of every commit. Each commit records which Parquet files were added or removed, who made the change, and when.',
    },
    {
      id: 'recap',
      type: 'recap',
      title: 'You now know how a lakehouse is built',
      points: [
        'A data warehouse is reliable but closed and expensive. A data lake is cheap and open but can become a **data swamp**. A lakehouse combines the strengths of both.',
        'A Delta table is Parquet files plus the `_delta_log` transaction log, which provides **ACID** guarantees.',
        'ACID applies per statement, per table by default. Multi-statement transactions need Unity Catalog managed tables with catalog commits.',
        'Every commit creates a version. **Time travel** reads an earlier version, and `RESTORE` brings it back.',
        'Unity Catalog manages names, permissions, lineage and audit logs across workspaces.',
        'The control plane manages the work. Classic compute runs in your cloud account, and serverless compute runs in Databricks’ account.',
        'The medallion architecture has three layers of stored tables: bronze, silver and gold.',
      ],
      closing: 'Next: what happens to a Delta table over time, including its history and the maintenance commands the exam asks about. 🕰️',
    },
  ],
}
