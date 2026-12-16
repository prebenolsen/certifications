import type { Lesson } from '@/types/content'

/**
 * Lesson: ingestion patterns — batch, streaming, incremental — the ingestion
 * menu (Lakeflow Connect standard vs managed connectors), where files land
 * (volumes vs external locations), and local file upload.
 * Maps to exam Section 2 (enable and detail data ingestion patterns; import
 * from local files and Lakeflow Connect connectors). Covers sample question 3.
 */
export const ingestionPatternsLesson: Lesson = {
  id: 'ingestion-patterns',
  title: 'Batch, streaming, or incremental?',
  summary:
    'The three rhythms data arrives in, the ingestion menu Databricks offers (standard vs managed connectors), where files should land, and how local files get in.',
  status: 'complete',
  cards: [
    {
      id: 'hook',
      type: 'scenario',
      eyebrow: 'Why this matters',
      title: 'Three sources, three rhythms',
      body: 'Monday morning you inherit three feeds:\n• a **nightly full dump** from the ERP system;\n• **clickstream events** arriving every second;\n• a partner who **drops a few CSV files** into cloud storage at random times.\n\nOne ingestion style cannot serve all three. Recognizing a source’s *rhythm* is the first design decision of every pipeline, and it decides which Databricks tool you use.',
      atWork:
        'The interview question “how would you ingest this?” is really asking: batch, streaming, or incremental, and why?',
    },
    {
      id: 'concept-patterns',
      type: 'concept',
      title: 'The three patterns',
      body: '**Batch**: process a bounded chunk on a schedule (last night’s dump). Simple and predictable; fine when hours of latency are acceptable.\n\n**Streaming**: process records continuously as they arrive, for latency of seconds to minutes.\n\n**Incremental**: on each run, pick up **only what is new** since the last run, never reprocessing history. Incremental loading can run on a schedule (like batch) or continuously (like streaming), and it is the workhorse of real pipelines.',
      takeaways: [
        'Batch = bounded chunks on a schedule.',
        'Streaming = continuous, low latency.',
        'Incremental = only the new data; works on a schedule or continuously.',
      ],
    },
    {
      id: 'concept-state',
      type: 'concept',
      title: 'Incremental needs a memory',
      body: 'To load “only what is new”, a loader must remember what it already loaded. Each Databricks tool keeps that memory in a different place:\n\n• `COPY INTO` records the files it loaded **with the target table**.\n• **Auto Loader** and every Structured Streaming query keep a **checkpoint**: a folder holding progress and state.\n• A custom database pull stores a **high-watermark**, such as the largest `updated_at` value it has seen.\n\nThat memory makes a re-run **idempotent**: running it twice gives the same result as running it once.',
      takeaways: [
        'No memory → every run reloads everything → duplicates or wasted compute.',
        'Lose the loader’s memory (delete a checkpoint) and the loader starts from scratch.',
      ],
    },
    {
      id: 'diagram-patterns',
      type: 'diagram',
      title: 'Same destination, whatever the rhythm',
      spec: {
        kind: 'flow',
        steps: [
          { label: 'Source', sublabel: 'files, databases, SaaS apps, event streams', tone: 'neutral' },
          { label: 'Ingest', sublabel: 'batch · streaming · incremental', tone: 'brand' },
          { label: 'Bronze table', sublabel: 'raw, governed by Unity Catalog', tone: 'warn' },
        ],
        arrows: [null, 'lands as Delta'],
      },
      caption:
        'Ingestion fills the medallion **bronze** layer: data kept as close to the source as possible, plus ingest metadata (source file, load time), so it can be replayed. Bronze is most often loaded with Auto Loader.',
    },
    {
      id: 'concept-menu',
      type: 'concept',
      title: 'The ingestion menu',
      body: 'Each tool fits a kind of source:\n\n• **File upload in the UI**: one-off local files, straight into a table.\n• **`COPY INTO`**: a SQL command that loads new files from cloud storage into a table, skipping files it already loaded.\n• **Auto Loader**: a streaming source that discovers and loads new files in cloud storage at any scale.\n• **Structured Streaming**: Spark’s streaming engine, for event buses such as Kafka (and the engine under Auto Loader).\n• **Lakeflow Connect managed connectors**: hosted connectors for databases and SaaS apps.\n• **JDBC or REST code in a notebook**: your own pull when nothing else fits.',
      takeaways: [
        'Local one-off file → UI upload.',
        'Files in cloud storage → COPY INTO or Auto Loader.',
        'Databases and SaaS → managed connectors; anything else → notebook code on a schedule.',
      ],
    },
    {
      id: 'concept-standard-managed',
      type: 'concept',
      title: '“Standard” vs “managed” connectors',
      body: 'The exam guide splits **Lakeflow Connect** (the ingestion member of the Lakeflow family) into two kinds of connector.\n\n**Managed connectors** are fully hosted. You pick a source such as Salesforce or SQL Server, supply credentials and choose tables. Databricks runs the pipeline: authentication, change capture, retries, schema changes. Little or no code.\n\n**Standard connectors** are the customizable layer: **Auto Loader** for cloud object storage, Structured Streaming sources for **Kafka, Kinesis, Pub/Sub** and similar, and SFTP. You write and own the code, with full control over parsing and transformation. Current docs call this layer the *customizable SQL and Spark APIs*; older docs and the exam say *standard connectors*.',
      takeaways: [
        'Managed = Databricks runs the connector; best for databases and SaaS apps.',
        'Standard = you configure the connector in code; best for files and message buses.',
        'Docs advice: start with the most managed option that supports your source, and drop down a layer only when it doesn’t.',
      ],
    },
    {
      id: 'diagram-standard-managed',
      type: 'diagram',
      title: 'The two kinds of Lakeflow Connect connector',
      spec: {
        kind: 'compare',
        left: {
          label: 'Standard connectors',
          sublabel: 'customizable SQL and Spark APIs',
          tone: 'accent',
          items: [
            'Auto Loader for S3 / ADLS / GCS',
            'Kafka, Kinesis, Pub/Sub via Structured Streaming',
            'You write the code; full control',
            'Runs in notebooks, jobs, or pipelines',
          ],
        },
        right: {
          label: 'Managed connectors',
          sublabel: 'fully hosted',
          tone: 'brand',
          items: [
            'Salesforce, Workday, ServiceNow, SQL Server, PostgreSQL…',
            'Change capture, retries, schema drift handled',
            'Configured in a UI or API, little or no code',
            'Runs on serverless Lakeflow pipelines',
          ],
        },
      },
      caption: 'Both kinds of connector land data in Delta tables governed by Unity Catalog.',
    },
    {
      id: 'concept-landing',
      type: 'concept',
      title: 'Where files should land: volumes and external locations',
      body: 'Before any file tool can run, Databricks needs governed access to the storage. Two Unity Catalog objects, met in the object-model lesson, provide that access:\n\n• A **volume** is a Unity Catalog object for **files**, addressed as `/Volumes/<catalog>/<schema>/<volume>/<path>`. Access is granted with `READ VOLUME` / `WRITE VOLUME`. A *managed* volume lives in Databricks-managed storage; an *external* volume points at your own bucket.\n• An **external location** pairs a cloud path (`s3://…`, `abfss://…`, `gs://…`) with a **storage credential**: the cloud identity, such as an IAM role. Access is granted with `READ FILES` on that path.\n\nDatabricks recommends **volumes** as the place to land and read files. Use the raw cloud URI under an external location when a tool needs it, such as file events (storage notifications that tell Auto Loader a new file arrived).',
      takeaways: [
        'Landing zone for files → a volume.',
        'Raw `s3://` paths → must sit under an external location.',
        'DBFS root and DBFS mounts are legacy; don’t build new ingestion on them.',
      ],
    },
    {
      id: 'mistake-credential',
      type: 'mistake',
      title: '“The storage credential is set up, so we can read the bucket”',
      myth: '“We created a storage credential for the bucket’s IAM role and validated it, so `LIST \'s3://landing/\'` should work now.”',
      reality:
        'A **storage credential** only stores *how* to authenticate. To read a path, an **external location** must link that path to the credential, and someone must be granted `READ FILES` on the external location. A volume created on top of the external location also works.\n\nTwo more facts from real setups. External locations **cannot overlap**: a second location on a parent or child path of an existing one is rejected. And the old fix, mounting the bucket with access keys, bypasses Unity Catalog entirely. Don’t mount buckets.',
    },
    {
      id: 'tf-credential',
      type: 'truefalse',
      statement:
        'Once a Unity Catalog storage credential for an S3 bucket exists, users can read files in that bucket without any external location.',
      answer: false,
      explanation:
        'A **storage credential** holds a cloud identity (for example an IAM role) but grants access to no path. Reading `s3://…` paths through Unity Catalog needs an **external location** that pairs the path with the credential, plus `READ FILES` on that location. A **volume** created on that location, with `READ VOLUME`, also works. External locations cannot overlap.',
    },
    {
      id: 'concept-local-files',
      type: 'concept',
      title: 'Local files: two upload paths',
      body: 'A file on a laptop gets in one of two ways.\n\n**Create or modify a table using file upload** (New → Add or upload data). Upload CSV, TSV, JSON, Avro, Parquet, text or Excel files, and the upload creates a **Unity Catalog managed table** or overwrites an existing table. Limits: up to 10 files, under 2 GB in total, no zip or tar archives. You can rename columns and change types in the preview. This route needs a running SQL warehouse and `CREATE TABLE` on the schema.\n\n**Upload to a volume** (Catalog Explorer → the volume → Upload). The file stays a file, up to 5 GB per file through the UI. Read the file like any other landed file: with `read_files` (a SQL function that reads files as rows), `COPY INTO`, or Auto Loader.',
      takeaways: [
        'Want a table now → upload UI → managed Delta table.',
        'Want the raw file kept (reprocess later, many files) → upload to a volume.',
      ],
    },
    {
      id: 'mistake-streaming',
      type: 'mistake',
      title: '“Streaming means milliseconds”',
      myth: '“If the business asks for ‘real-time’, we need a millisecond-latency streaming system running 24/7.”',
      reality:
        'Spark streaming runs as **micro-batches**, and incremental loads every few minutes meet most “real-time” requirements. The same Auto Loader stream can run **continuously** or as a **scheduled incremental batch** (`trigger(availableNow=True)`): one codebase, two rhythms, very different bills. Get the freshness requirement in minutes before paying for always-on compute.',
    },
    {
      id: 'scenario-auditlogs',
      type: 'scenario',
      title: 'Know your source before you build',
      body: 'You must consume **Databricks audit logs** delivered to a customer-owned S3 bucket. Before writing code, you check the delivery contract:\n• logs arrive as **JSON** files;\n• once delivery has started, events typically land **within about 15 minutes**;\n• **new deliveries can overwrite existing files**.\n\nThe possible overwrite changes the design: a loader that assumes files never change after landing can miss updates. (Inside Databricks, the same events are also queryable as the `system.access.audit` system table, which Databricks recommends.)',
      atWork:
        'For every new source, ask three questions first: what format, how fresh, and can files change after they land?',
    },
    {
      id: 'mcq-auditlogs',
      type: 'mcq',
      question:
        'A data engineer is building downstream pipelines to consume Databricks audit logs from a customer-owned S3 bucket. Before implementing schema inference and checkpointing, they want to understand the delivery format, typical ingestion latency, and whether files may be overwritten. What is Databricks audit log storage behavior?',
      options: [
        { id: 'a', text: 'Files are delivered as JSON with typical event logging under 15 minutes after delivery begins, and new deliveries can overwrite existing files.' },
        { id: 'b', text: 'Files are delivered as CSV with sub-minute latency guarantees, and overwrites never occur once a file is written.' },
        { id: 'c', text: 'Files are delivered as Parquet with eventual consistency beyond 24 hours, and overwrites are disabled to simplify streaming ingestion.' },
        { id: 'd', text: 'Files are delivered as JSON on a weekly batch cadence, and overwrites replace prior content completely without appending.' },
      ],
      correct: ['a'],
      optionFeedback: {
        a: 'Correct: JSON, typically within about 15 minutes, and later deliveries may overwrite files, so the ingest must not assume immutability.',
        b: 'Audit logs are JSON, not CSV, and there is no sub-minute latency guarantee or immutability promise.',
        c: 'Audit logs are JSON, not Parquet, and latency is minutes, not more than a day.',
        d: 'JSON is right but the weekly cadence is wrong: log delivery is continual, typically within about 15 minutes, not weekly.',
      },
      explanation:
        'Databricks delivers audit logs to customer storage as **JSON** files. After the first delivery, events typically arrive **within about 15 minutes**, and a later delivery **can overwrite** an existing file. The design lesson: check a source’s format, latency and mutability before choosing schema inference and checkpointing. The same audit events are also in the `system.access.audit` system table.',
      examObjective:
        'Enable and detail data ingestion patterns, including batch, streaming, and incremental loading, and import data from sources such as local files, Lakeflow Connect standard connectors, and Lakeflow Connect managed connectors.',
    },
    {
      id: 'mcq-local-upload',
      type: 'mcq',
      question:
        'An analyst has a 40 MB CSV export on their laptop and needs it queryable as a governed table in `main.finance` today. It is a one-off; nobody needs the raw file afterwards. What is the simplest correct approach?',
      options: [
        { id: 'a', text: 'Use “Create or modify a table using file upload” to create a Unity Catalog managed table from the file.' },
        { id: 'b', text: 'Configure a Lakeflow Connect managed connector pointed at the analyst’s laptop.' },
        { id: 'c', text: 'Mount the analyst’s laptop to DBFS and run `COPY INTO`.' },
        { id: 'd', text: 'Set up Auto Loader with file notification mode on the analyst’s Downloads folder.' },
      ],
      correct: ['a'],
      optionFeedback: {
        a: 'Correct: the upload UI turns a small local file straight into a Unity Catalog managed table (it needs a SQL warehouse and CREATE TABLE on the schema).',
        b: 'Managed connectors target databases and SaaS applications, not files on a laptop.',
        c: 'A laptop cannot be mounted, and DBFS mounts are legacy. COPY INTO reads cloud storage or volumes.',
        d: 'Auto Loader reads cloud object storage or volumes, and it is built for continuous arrival, not a single file.',
      },
      explanation:
        'For a one-off local file, **file upload** (New → Add or upload data) creates a **Unity Catalog managed table** directly. File upload accepts CSV, TSV, JSON, Avro, Parquet, text and Excel, up to 10 files under 2 GB in total. To keep the raw file for reprocessing, upload the file to a **volume** instead and read it from there.',
      examObjective:
        'Enable and detail data ingestion patterns, including batch, streaming, and incremental loading, and import data from sources such as local files, Lakeflow Connect standard connectors, and Lakeflow Connect managed connectors.',
    },
    {
      id: 'tf-incremental',
      type: 'truefalse',
      statement: 'An incremental load reprocesses the entire source dataset on every run.',
      answer: false,
      explanation:
        'Reprocessing the entire source is a **full reload**. Incremental loading remembers what it already ingested and processes **only new data**. COPY INTO tracks loaded files with the target table; Auto Loader and Structured Streaming keep a checkpoint. That memory makes an incremental load cheap to run often and safe to re-run.',
    },
    {
      id: 'flash-patterns',
      type: 'flashcard',
      front: 'Nightly ERP dump · continuous clickstream · random file drops: name the pattern for each.',
      back: 'Nightly dump → **batch** · clickstream → **streaming** · random file drops → **incremental** (Auto Loader or COPY INTO).',
    },
    {
      id: 'recap',
      type: 'recap',
      title: 'You now speak ingestion',
      points: [
        'Batch = scheduled chunks; streaming = continuous micro-batches; incremental = only the new data.',
        'Incremental needs memory: file tracking, a checkpoint, or a high-watermark.',
        '**Standard connectors** (Auto Loader, streaming sources) = you write the code; **managed connectors** = Databricks hosts the pipeline.',
        'Files land in a **volume**; raw cloud paths need an **external location** (a storage credential alone grants nothing).',
        'Local files: upload UI → managed table, or upload to a volume.',
        'Check a source’s format, latency and mutability before designing.',
      ],
      closing: 'Next: what Spark actually does when you point it at a file, which is reading formats, paths, and building your first tables. 📂',
    },
  ],
}
