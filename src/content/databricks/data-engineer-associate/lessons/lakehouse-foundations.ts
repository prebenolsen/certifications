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
    'Warehouses vs lakes, how Delta Lake’s transaction log brings ACID to cheap files, what Unity Catalog adds, and where Databricks actually runs your work.',
  status: 'complete',
  cards: [
    {
      id: 'hook',
      type: 'scenario',
      eyebrow: 'Why this matters',
      title: 'Two copies of the truth',
      body: 'Your company keeps a **data warehouse** for dashboards and a separate **data lake** for machine learning. Every night, jobs copy data between them. The copies drift. The BI team and the ML team report *different revenue numbers* for the same month.\n\nThe lakehouse exists to end this disagreement: **one copy of the data** that serves BI, ML, and everything in between.',
      atWork:
        'When two teams argue about whose number is right, the root cause is usually two storage systems pretending to be one.',
    },
    {
      id: 'diagram-lake-warehouse',
      type: 'diagram',
      title: 'The two systems the lakehouse replaces',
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
            'No transactions: a failed write leaves half a dataset',
            'No schema enforcement or catalog → **data swamp**',
          ],
        },
      },
      caption:
        'A **lakehouse** keeps the lake’s storage (cheap, open, any data type) and adds the warehouse’s guarantees (transactions, schemas, governance, fast SQL).',
    },
    {
      id: 'concept-swamp',
      type: 'concept',
      title: 'How a lake becomes a swamp',
      body: 'A data lake accepts anything, which is its strength and its failure mode. With no schema enforcement, no record of who wrote what, and no transactions, the lake fills up with half-written folders, duplicate extracts, and files nobody understands. That lake is now a **data swamp**: the data is there, but nobody can trust or find it.\n\nThe lakehouse keeps the files and adds a **transaction log** on every table (Delta Lake) and a **catalog with permissions** over everything (Unity Catalog).',
      takeaways: [
        'Data swamp = an ungoverned lake nobody trusts.',
        'Lakehouse = lake storage + transaction log + catalog.',
      ],
    },
    {
      id: 'analogy-catalogue',
      type: 'analogy',
      title: 'A reference library, a storage unit, and a cataloged storage unit',
      body: 'A **data warehouse** is a reference library: everything cataloged and findable in seconds, but a librarian decides what is allowed in, and shelf space is expensive.\n\nA **data lake** is a self-storage unit: cheap by the square meter, takes anything. Nothing is indexed, so finding one document means opening boxes.\n\nA **lakehouse** installs the library’s catalog over the storage unit. Same cheap space and flexibility, but now every box has a record: what is inside, who put the contents there, when, and what changed.',
      mapping: [
        { from: 'Reference library', to: 'Warehouse: findable and reliable, but gated and costly' },
        { from: 'Self-storage unit', to: 'Lake: cheap and takes anything, but unindexed' },
        { from: 'A catalog over the storage unit', to: 'Lakehouse: cheap open storage + a full record of what is in it' },
        { from: 'The record of what changed', to: 'Delta Lake’s transaction log' },
        { from: 'The catalog itself', to: 'Unity Catalog' },
      ],
    },
    {
      id: 'concept-delta',
      type: 'concept',
      title: 'Delta Lake: Parquet plus a transaction log',
      body: '**Delta Lake** is an **open table format**. Data is stored as ordinary **Parquet** files in cloud storage. Next to the Parquet files, a folder called `_delta_log` holds the **transaction log**: an ordered list of numbered commits.\n\nA write has two steps. First the new Parquet files are written. Then a commit is added to the log, listing exactly which files now belong to the table. Readers only see files the log points to. Until the commit lands, the new files are invisible; if the job dies halfway, they are never referenced.\n\nOn Databricks, **every table is a Delta table unless you say otherwise**.',
      takeaways: [
        'Delta = Parquet data files + `_delta_log` commits.',
        'The commit is the moment a write becomes visible: all files, or none.',
        'Delta is the default table format on Databricks.',
      ],
    },
    {
      id: 'concept-acid',
      type: 'concept',
      title: 'ACID, with the classic example',
      body: 'Transfer $100 from account 1 to account 2: subtract $100 from account 1, then add $100 to account 2. If the job crashes between the two steps, the $100 has vanished. **ACID** is the set of guarantees that prevents such a loss:\n\n• **Atomicity** — all of the change happens, or none of it.\n• **Consistency** — the data obeys its rules (types, constraints) after every change.\n• **Isolation** — concurrent readers and writers do not see each other’s half-finished work. Delta readers always see a complete snapshot.\n• **Durability** — once committed, a change stays committed.\n\nPlain files in a lake give you none of these guarantees. Delta’s log gives you all four.',
      takeaways: [
        'A failed Delta write leaves the table exactly as it was.',
        'Readers see a consistent snapshot even while a write is running.',
        'Concurrent conflicting writes: one wins, the other fails and can retry (optimistic concurrency, no locks).',
      ],
    },
    {
      id: 'concept-transaction-scope',
      type: 'concept',
      title: 'One statement, one table — unless you ask for more',
      body: 'By default the ACID guarantee covers **one statement on one table**. An `UPDATE`, `MERGE` or `INSERT` is atomic by itself. Two statements in a row are two separate commits: if the second fails, the first has already happened.\n\nFor the $100 transfer, where both updates must succeed together, Databricks now offers **multi-statement transactions**. Multi-statement transactions work on **Unity Catalog managed tables** with *catalog commits* enabled, a newer feature not every workspace has on. A workspace without catalog commits answers `BEGIN TRANSACTION` with "Multi-statement transactions are not enabled for this workspace."\n\nFor the exam: **Delta is ACID per statement, per table**; multi-statement transactions are an opt-in extension.',
      takeaways: [
        'Default: each statement on each table is its own atomic commit.',
        'Multi-statement, multi-table transactions: UC managed tables only, newer feature.',
      ],
    },
    {
      id: 'example-acid',
      type: 'example',
      title: 'Single-statement vs multi-statement',
      intro: 'The first form is two independent commits. The second is all-or-nothing across both statements:',
      code: {
        language: 'sql',
        content:
          "-- Two separate commits: a failure in the 2nd leaves the 1st applied\nUPDATE bank.accounts SET balance = balance - 100 WHERE id = 1;\nUPDATE bank.accounts SET balance = balance + 100 WHERE id = 2;\n\n-- One transaction (UC managed tables with catalog commits)\nBEGIN ATOMIC\n  UPDATE bank.accounts SET balance = balance - 100 WHERE id = 1;\n  UPDATE bank.accounts SET balance = balance + 100 WHERE id = 2;\nEND;\n\n-- Interactive form (SQL warehouses): BEGIN TRANSACTION; ... COMMIT; / ROLLBACK;",
      },
      explanation:
        '`BEGIN ATOMIC … END` commits if every statement succeeds and rolls back on any error. With `BEGIN TRANSACTION` you decide yourself with `COMMIT` or `ROLLBACK`.',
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
      title: 'A log of commits is a history',
      body: 'Because every change is a numbered commit, the log is also a complete **history**: which operation ran, who ran it, when, and which files made up each version. From that history, Delta can read the table **as it was at an earlier version**. Reading an earlier version is called **time travel**.\n\nTwo everyday uses: roll back a bad load by restoring the previous version, and show an auditor what the data looked like last week. The next lesson covers how long that history lasts and what removes it.',
      takeaways: [
        'Every write creates a new table **version**.',
        'Time travel = query or restore an earlier version.',
      ],
    },
    {
      id: 'example-timetravel',
      type: 'example',
      title: 'History and rollback in SQL',
      intro: 'History, time travel and rollback are all plain SQL against the table name:',
      code: {
        language: 'sql',
        content:
          "DESCRIBE HISTORY sales.orders;                    -- every version: who / what / when\n\nSELECT * FROM sales.orders VERSION AS OF 42;      -- read an old version\nSELECT * FROM sales.orders TIMESTAMP AS OF '2026-07-01';\n\nRESTORE TABLE sales.orders TO VERSION AS OF 42;   -- the actual rollback",
      },
      explanation:
        '`DESCRIBE HISTORY` doubles as an **audit trail**: every commit records the operation, the user and the timestamp.',
    },
    {
      id: 'concept-open-formats',
      type: 'concept',
      title: 'Open formats: why "no lock-in" is literally true',
      body: 'A warehouse stores data in its own format that only that warehouse can read. A Delta table is Parquet files plus a log in a documented, open protocol, so other engines (open-source Spark, Trino, many others) can read the table too.\n\nDatabricks also supports **Apache Iceberg**, the other major open table format. Iceberg uses the same idea: data files plus metadata describing which files form each version. Unity Catalog managed tables can be Delta or Iceberg; Delta is the default.',
      takeaways: [
        'Delta Lake and Apache Iceberg: open table formats over Parquet.',
        'Open format = any compatible engine can read the same files.',
      ],
    },
    {
      id: 'concept-uc',
      type: 'concept',
      title: 'Unity Catalog: one place to govern everything',
      body: '**Unity Catalog** is the platform’s **data governance** layer: the part that controls who can access which data, and records where data came from and who used it. Every table, view, volume (a governed folder of files), function and model gets a three-part name, `catalog.schema.object`. Permissions, lineage (which table was built from which) and audit logs are kept in **one central place**.\n\nUnity Catalog lives at the **account** level, not inside a workspace, so the same permissions apply in every workspace attached to it. Without Unity Catalog, each workspace kept its own access rules, and nobody could answer "who can read customer emails?". With Unity Catalog, the answer is one query. The Unity Catalog lesson later in this module covers the objects, and Module 7 covers the permissions.',
      takeaways: [
        'One namespace: `catalog.schema.table`.',
        'One permission model across all workspaces.',
        'Automatic **lineage** and **audit logs**.',
      ],
    },
    {
      id: 'diagram-architecture',
      type: 'diagram',
      title: 'Where things actually run',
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
          sublabel: 'where data is processed',
          tone: 'accent',
          items: [
            '**Classic**: clusters run in **your** cloud account',
            '**Serverless**: compute runs in **Databricks’** account, same region',
            'Data files in cloud storage (S3 / ADLS / GCS)',
          ],
        },
      },
      caption:
        'The control plane decides what runs; the compute plane runs it. Older material calls the compute plane the **data plane**.',
    },
    {
      id: 'concept-planes',
      type: 'concept',
      title: 'Classic vs serverless compute plane',
      body: 'The **control plane** is the set of backend services Databricks manages: the web UI, the scheduler, Unity Catalog’s metadata. The control plane orchestrates; it does not process your data.\n\nThe **compute plane** is where Spark reads and transforms data. The compute plane comes in two forms:\n\n• **Classic compute plane** — clusters are VMs created **in your cloud account**, in your network. You see those VMs on your cloud bill.\n• **Serverless compute plane** — compute runs **in Databricks’ account**, in your workspace’s region, with a network boundary per workspace. You see only DBUs.\n\nUnity Catalog metadata lives in the control plane, but the **data** never does: it stays in cloud storage.',
      takeaways: [
        'Control plane = management. Compute plane = execution.',
        'Classic compute runs in your account. Serverless compute runs in Databricks’ account.',
        'UC stores metadata and permissions, not your data.',
      ],
    },
    {
      id: 'mistake-delta',
      type: 'mistake',
      title: 'What Delta Lake is not',
      myth: '“Delta Lake is a separate storage service — my data gets copied into Databricks.”',
      reality:
        'Delta Lake is a **format**, not a place. The data stays as Parquet files in cloud object storage (S3/ADLS/GCS). The `_delta_log` folder next to those files makes them behave like a transactional table.',
    },
    {
      id: 'concept-medallion',
      type: 'concept',
      title: 'Organizing a lakehouse: bronze, silver, gold',
      body: 'Databricks recommends laying out a lakehouse with the **medallion architecture** (also called *multi-hop*): three layers of tables of increasing quality.\n\n• **Bronze** — raw data as ingested, plus ingest metadata; kept so it can be replayed.\n• **Silver** — cleaned, deduplicated, typed, joined.\n• **Gold** — business-level aggregates and models for dashboards and ML.\n\nAll three layers are **persisted Delta tables**, not passing stages. Module 3 builds each layer.',
      takeaways: [
        'Medallion = bronze (raw) → silver (clean) → gold (business-ready).',
        'Every layer is a real table, stored.',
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
        a: 'Manual copies give neither transactions nor an audit trail, and they drift.',
        b: 'Time travel = rollback, the transaction log + Unity Catalog = audit and lineage, one governed table = one truth.',
        c: 'Plain object storage has no transactions, no history, no permissions model.',
        d: 'In-memory DataFrames vanish when the compute stops, the opposite of an audit trail.',
      },
      explanation:
        'Each requirement maps to a platform piece. Rollbacks → Delta **time travel**. Audit → the **transaction log** plus **Unity Catalog** audit and lineage. One source of truth for AI *and* BI → **one governed Delta table** instead of copies.',
      examObjective:
        'Understand the core components of the Databricks Data Intelligence Platform, such as its architecture, Delta Lake, and Unity Catalog.',
    },
    {
      id: 'mcq-planes',
      type: 'mcq',
      question:
        'A security reviewer asks where a scheduled notebook’s Spark executors physically run when the job uses **serverless** compute, compared with a classic job cluster. Which answer is correct?',
      options: [
        { id: 'a', text: 'Both run in the customer’s cloud account; serverless just starts faster.' },
        { id: 'b', text: 'Serverless runs in the Databricks control plane alongside the web application.' },
        { id: 'c', text: 'Serverless runs in the serverless compute plane in Databricks’ account, in the workspace’s region; the classic cluster runs in the customer’s cloud account.' },
        { id: 'd', text: 'Both run in Databricks’ account; only the data files stay in the customer’s account.' },
      ],
      correct: ['c'],
      optionFeedback: {
        a: 'Only classic compute runs in the customer’s account. Serverless machines belong to Databricks.',
        b: 'The control plane manages and schedules; it does not run customer Spark workloads.',
        c: 'Two compute planes: classic in the customer’s account, serverless in Databricks’ account, same region, isolated per workspace.',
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
      back: 'The **transaction log** (`_delta_log`): an ordered record of every commit, each listing which Parquet files make up that version.',
    },
    {
      id: 'recap',
      type: 'recap',
      title: 'You now understand the platform’s foundation',
      points: [
        'Warehouse = reliable but closed and costly; lake = cheap and open but becomes a **swamp**; lakehouse = both strengths.',
        'Delta Lake = Parquet + `_delta_log` → **ACID** on object storage.',
        'ACID is per statement, per table by default; multi-statement transactions are a newer opt-in on UC managed tables.',
        'Every commit is a version → **time travel** and `RESTORE`.',
        'Unity Catalog centralizes naming, permissions, lineage and audit across workspaces.',
        'Control plane manages; classic compute runs in your account, serverless in Databricks’ account.',
        'Medallion: bronze → silver → gold, all persisted tables.',
      ],
      closing:
        'Next: what happens to a Delta table over time — history, time travel, and the maintenance commands the exam loves. 🕰️',
    },
  ],
}
