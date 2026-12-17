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
    'The three ingestion patterns, the Databricks tools for each kind of source (standard vs managed connectors), where files should land, and how to upload local files.',
  status: 'complete',
  cards: [
    {
      id: 'hook',
      type: 'scenario',
      eyebrow: 'Why this matters',
      title: 'Three sources that need three ingestion patterns',
      body: 'You take over three data feeds:\n• a **nightly full dump** from the ERP system;\n• **clickstream events** arriving every second;\n• **a few CSV files** that a partner drops into cloud storage at random times.\n\nEach feed needs a different ingestion pattern. Two questions decide the pattern: how often does the source deliver data, and how soon does the business need that data? The pattern then narrows the choice of Databricks tool.',
      atWork:
        'When an interviewer asks “how would you ingest this?”, name the pattern first (batch, streaming or incremental), and then explain why it fits.',
    },
    {
      id: 'concept-patterns',
      type: 'concept',
      title: 'The three patterns: batch, streaming, incremental',
      body: '**Batch**: process a fixed amount of data on a schedule, such as last night’s dump. Batch is simple and predictable, and it fits when data may be hours old.\n\n**Streaming**: process records continuously as they arrive, so new data is available within seconds to minutes.\n\n**Incremental**: on each run, process **only the data that is new** since the last run. Incremental loading can run on a schedule (like batch) or continuously (like streaming). Most production pipelines load incrementally, because the cost of a run then depends on the amount of new data, not on the size of the full history.',
      takeaways: [
        'Batch processes a fixed amount of data on a schedule.',
        'Streaming processes data continuously, with low latency.',
        'Incremental loading processes only new data, on a schedule or continuously.',
      ],
    },
    {
      id: 'concept-state',
      type: 'concept',
      title: 'Incremental loading needs a record of what was loaded',
      body: 'To load only new data, a loader must remember what it already loaded. Each Databricks tool keeps that record in a different place:\n\n• `COPY INTO` records the files it loaded **with the target table**.\n• **Auto Loader**, which loads new files as they arrive in cloud storage, keeps a **checkpoint**: a folder that stores the progress of the load. Every other Structured Streaming query does the same.\n• Custom code that reads a database stores a **high-watermark**, such as the largest `updated_at` value loaded so far.\n\nWith such a record, a load can be **idempotent**: running the load twice gives the same result as running it once.',
      takeaways: [
        'Without a record of loaded data, every run loads everything again, which wastes compute or creates duplicates.',
        'If the record is lost, for example because someone deletes the checkpoint, the loader starts again from the beginning.',
      ],
    },
    {
      id: 'diagram-patterns',
      type: 'diagram',
      title: 'Every pattern loads data into a bronze table',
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
        'Ingestion fills the **bronze** layer of the medallion architecture. A bronze table keeps the data as close to the source as possible and adds ingest metadata, such as the source file and the load time. Later layers can then be rebuilt from bronze without going back to the source.',
    },
    {
      id: 'concept-menu',
      type: 'concept',
      title: 'Which ingestion tool fits which source',
      body: 'Each tool fits a kind of source:\n\n• **File upload in the UI**: a one-off file from your own computer, loaded straight into a table.\n• `COPY INTO`: a SQL command that loads new files from cloud storage into a table and skips files it already loaded.\n• **Auto Loader**: a streaming source that finds and loads new files in cloud storage, even when there are millions of files.\n• **Structured Streaming**: Spark’s streaming engine. It reads message buses such as Kafka, and Auto Loader runs on it.\n• **Lakeflow Connect managed connectors**: connectors that Databricks hosts, for databases and SaaS apps.\n• **JDBC or REST code in a notebook**: your own code that reads a database (JDBC) or a web API (REST) when no other tool supports the source.',
      takeaways: [
        'One-off local file: upload it in the UI.',
        'Files in cloud storage: `COPY INTO` or Auto Loader.',
        'Message bus such as Kafka: Structured Streaming.',
        'Database or SaaS app: a managed connector, or JDBC/REST code in a scheduled notebook if no connector exists.',
      ],
    },
    {
      id: 'concept-standard-managed',
      type: 'concept',
      title: 'Standard and managed connectors',
      body: '**Lakeflow Connect**, the ingestion part of Lakeflow, has two kinds of connector.\n\n**Managed connectors** are hosted by Databricks. You choose a source such as Salesforce or SQL Server, and Databricks runs the pipeline that loads the data.\n\n**Standard connectors** are code that you write yourself. They include **Auto Loader** for files, and Structured Streaming sources for message buses such as **Kafka, Kinesis and Pub/Sub**. Because you own the code, you control parsing and transformation.\n\nThe exam guide says *standard connectors*. The docs often call the same group the *customizable SQL and Spark APIs*.\n\nThe Lakeflow Connect lesson later in this module covers managed connectors in detail.',
      takeaways: [
        'Managed connector: Databricks runs the pipeline. Best for databases and SaaS apps.',
        'Standard connector: you write the code. Best for files and message buses.',
        'Databricks advises starting with the most managed option that supports the source, and using a more customizable one only when needed.',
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
            'Auto Loader for S3, ADLS, GCS and SFTP servers',
            'Kafka, Kinesis, Pub/Sub via Structured Streaming',
            'You write and own the code',
            'Runs in notebooks, jobs, or pipelines',
          ],
        },
        right: {
          label: 'Managed connectors',
          sublabel: 'fully hosted',
          tone: 'brand',
          items: [
            'Salesforce, Workday, ServiceNow, SQL Server, PostgreSQL…',
            'Databricks handles changed rows, retries and schema changes',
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
      body: 'Before any tool can read files, Databricks needs governed access to the storage. Two Unity Catalog objects from Module 1 provide that access:\n\n• A **volume** is a Unity Catalog object for **files**, addressed as `/Volumes/<catalog>/<schema>/<volume>/<path>`. Access is granted with `READ VOLUME` and `WRITE VOLUME`. A *managed* volume lives in storage that Unity Catalog manages; an *external* volume points at your own bucket.\n• An **external location** pairs a cloud path (`s3://…`, `abfss://…` or `gs://…`) with a **storage credential**, which holds a cloud identity such as an IAM role. Access is granted with `READ FILES` on the external location.\n\nDatabricks recommends **volumes** as the place to land and read files. The ingestion tools can also read a cloud path directly, if an external location covers that path.',
      takeaways: [
        'Land files in a volume.',
        'A cloud path such as `s3://…` must be covered by an external location.',
        'DBFS root and DBFS mounts are legacy; don’t build new ingestion on them.',
      ],
    },
    {
      id: 'mistake-credential',
      type: 'mistake',
      title: '“The storage credential is set up, so we can read the bucket”',
      myth: '“We created a storage credential for the bucket’s IAM role and validated the credential, so `LIST \'s3://landing/\'` should work now.”',
      reality:
        'A **storage credential** stores only *how* to authenticate. To read a path, two more things are needed. An **external location** must link the path to the credential, and someone must be granted `READ FILES` on that external location. Alternatively, create a volume on top of the external location and grant `READ VOLUME`.',
    },
    {
      id: 'tf-credential',
      type: 'truefalse',
      statement:
        'Once a Unity Catalog storage credential for an S3 bucket exists, users can read files in that bucket without any external location.',
      answer: false,
      explanation:
        'A **storage credential** holds a cloud identity, for example an IAM role, but is not linked to any path. Reading `s3://…` paths through Unity Catalog needs an **external location** that pairs the path with the credential, plus `READ FILES` on that external location. A **volume** created on top of the external location, with `READ VOLUME` granted, also works.',
    },
    {
      id: 'concept-local-files',
      type: 'concept',
      title: 'Two ways to upload a local file',
      body: 'A file on your own computer can reach Databricks in two ways.\n\n**Create or modify a table using file upload** (New → Add or upload data). The upload creates a **Unity Catalog managed table** or overwrites an existing table. In the preview you can rename columns and change types.\n• Formats: CSV, TSV, JSON, Avro, Parquet, text and Excel. Zip and tar archives are not supported.\n• Limits: up to 10 files, under 2 GB in total.\n• Requirements: running compute, such as a SQL warehouse, and `CREATE TABLE` on the schema.\n\n**Upload to a volume** (Catalog Explorer → the volume → Upload). The file stays a file, with a limit of 5 GB per file in the UI. You can then read it with `read_files` (a SQL function that returns the contents of files as rows), `COPY INTO` or Auto Loader.',
      takeaways: [
        'To get a table immediately, use file upload. It creates a managed Delta table.',
        'To keep the raw file, for example to process it again later, upload the file to a volume.',
      ],
    },
    {
      id: 'mistake-streaming',
      type: 'mistake',
      title: '“Real-time always needs milliseconds”',
      myth: '“If the business asks for ‘real-time’, we need a millisecond-latency streaming system running 24/7.”',
      reality:
        'Most “real-time” requirements are met by loading new data every few minutes. Ask how many minutes old the data may be before paying for compute that is always on.\n\nSpark streaming normally works in **micro-batches**: it collects the newest records and processes them as one small batch, so latency is usually seconds, not milliseconds. The same Auto Loader code can run **continuously** or as a **scheduled incremental batch** with `trigger(availableNow=True)`, which loads everything new and then stops. The scheduled run usually costs far less. The Structured Streaming lesson in this module covers triggers.',
    },
    {
      id: 'scenario-auditlogs',
      type: 'scenario',
      title: 'Check how a source delivers files before you build',
      body: 'You must process **Databricks audit logs**, which record who did what in the workspace. The logs are delivered to your company’s own S3 bucket. Before writing code, you read how the delivery works:\n• logs arrive as **JSON** files;\n• once delivery has started, events are typically logged **within 15 minutes**;\n• Databricks **can overwrite a delivered file** at any time, and the new version may contain extra events.\n\nThe last point affects the design. A loader that never reads the same file twice would miss the extra events. The Auto Loader lesson shows the option for files that change. (Databricks recommends another route for audit events: the `system.access.audit` system table, which you can query without loading any files.)',
      atWork:
        'Ask three questions about every new source. What format are the files in? How soon do they arrive? Can a file change after it lands?',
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
        a: 'Correct: audit logs are JSON, typically arrive within 15 minutes, and can be overwritten by later deliveries, so the pipeline must handle files that change.',
        b: 'Audit logs are JSON, not CSV. Databricks guarantees no sub-minute latency, and delivered files can be overwritten.',
        c: 'Audit logs are JSON, not Parquet. They typically arrive within 15 minutes, not after 24 hours, and delivered files can be overwritten.',
        d: 'The JSON format is right, but the weekly schedule is wrong. Events are typically logged within 15 minutes. An overwritten file also keeps its earlier events and may gain new ones.',
      },
      explanation:
        'Databricks delivers audit logs to customer storage as **JSON** files. Once delivery has started, events are typically logged **within 15 minutes**. Databricks **can overwrite** a delivered file later, and the new version may contain extra events. For this reason, check a source’s format, latency and possible file changes before designing schema inference and checkpointing. The same audit events are also in the `system.access.audit` system table.',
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
        a: 'Correct: file upload turns a small local file straight into a Unity Catalog managed table.',
        b: 'Managed connectors target databases and SaaS applications, not files on a laptop.',
        c: 'A laptop cannot be mounted, and DBFS mounts are legacy. `COPY INTO` reads files from cloud storage or volumes.',
        d: 'Auto Loader reads cloud storage or volumes, not a laptop, and it is built for files that keep arriving.',
      },
      explanation:
        'For a one-off local file, **file upload** (New → Add or upload data) creates a **Unity Catalog managed table** directly. File upload accepts CSV, TSV, JSON, Avro, Parquet, text and Excel, up to 10 files and under 2 GB in total. If the raw file must be kept, upload the file to a **volume** instead and read it from there.',
      examObjective:
        'Enable and detail data ingestion patterns, including batch, streaming, and incremental loading, and import data from sources such as local files, Lakeflow Connect standard connectors, and Lakeflow Connect managed connectors.',
    },
    {
      id: 'tf-incremental',
      type: 'truefalse',
      statement: 'An incremental load reprocesses the entire source dataset on every run.',
      answer: false,
      explanation:
        'Reprocessing the entire source is a **full reload**. An incremental load keeps a record of what it already ingested and processes **only new data**. `COPY INTO` keeps that record with the target table; Auto Loader and Structured Streaming keep it in a checkpoint. Incremental loads are therefore cheap to run often.',
    },
    {
      id: 'flash-patterns',
      type: 'flashcard',
      front: 'Name the ingestion pattern for each source: a nightly ERP dump, a continuous clickstream, and files dropped at random times.',
      back: 'Nightly dump: **batch**.\nContinuous clickstream: **streaming**.\nFiles dropped at random times: **incremental**, with Auto Loader or `COPY INTO`.',
    },
    {
      id: 'recap',
      type: 'recap',
      title: 'You can now choose an ingestion pattern',
      points: [
        'Batch runs on a schedule, streaming runs continuously, and incremental loading processes only new data.',
        'Incremental loading needs a record of what was loaded: tracked files, a checkpoint or a high-watermark.',
        '**Standard connectors** (Auto Loader, streaming sources) are code you write. **Managed connectors** are pipelines Databricks hosts.',
        'Files land in a **volume**. A cloud path needs an **external location**; a storage credential alone is not enough.',
        'A local file can be uploaded as a managed table or stored in a volume.',
        'Check a source’s format, latency and possible file changes before designing the pipeline.',
      ],
      closing: 'Next: how Spark reads files. You will learn the formats, the paths, and how to build your first table from files. 📂',
    },
  ],
}
