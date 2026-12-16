import type { Lesson } from '@/types/content'

/**
 * Lesson: Auto Loader — incremental file ingestion at scale.
 * Maps to exam Section 2 (use Auto Loader with schema enforcement and schema
 * evolution in batch modes, e.g. directory listing or file notification).
 *
 * v2: added RocksDB state, string-by-default inference for JSON/CSV/XML,
 * schema hints, all five schemaEvolutionModes, _rescued_data detail, managed
 * file events, permissions, and Auto Loader inside pipelines. Fixed
 * mcq-schema: with addNewColumns the stream stops first and picks up the new
 * column on restart; it does not carry on uninterrupted.
 */
export const autoLoaderLesson: Lesson = {
  id: 'auto-loader',
  title: 'Auto Loader: ingestion that never forgets',
  summary:
    'How cloudFiles discovers new files at any scale, keeps exactly-once guarantees with checkpoints, infers schemas, and handles columns that appear under you.',
  status: 'complete',
  cards: [
    {
      id: 'hook',
      type: 'scenario',
      eyebrow: 'Why this matters',
      title: 'When COPY INTO runs out of breath',
      body: 'Your IoT platform lands **hundreds of thousands of small JSON files a day** in cloud storage, and the firmware team adds a field every few weeks. A scheduled `COPY INTO` now spends most of its runtime working out which files are new, and fails every time a field appears.\n\n**Auto Loader** was built for this: find new files efficiently at any scale, load each file exactly once, and cope with a changing schema.',
      atWork:
        'Auto Loader is how most bronze tables on Databricks are loaded. Auto Loader is also what runs inside a streaming table that reads files.',
    },
    {
      id: 'analogy-mailcarrier',
      type: 'analogy',
      title: 'A mail carrier with a delivery log',
      body: 'Auto Loader works like a mail carrier who keeps a **logbook of every letter already delivered**. Each round, the carrier checks the logbook, delivers only the new letters, and logs those letters. If the carrier is off sick for a week, nothing is lost: the logbook shows exactly where to resume.\n\nThat logbook is the **checkpoint**. The checkpoint lets Auto Loader crash and restart without ever delivering a file twice or skipping one.',
      mapping: [
        { from: 'Delivery logbook', to: 'Checkpoint (which files are done)' },
        { from: 'Only new letters delivered', to: 'Incremental file discovery' },
        { from: 'Resume after sick leave', to: 'Exactly-once recovery after failure' },
      ],
    },
    {
      id: 'concept-cloudfiles',
      type: 'concept',
      title: 'The cloudFiles source',
      body: '**Auto Loader** is a Structured Streaming source named **`cloudFiles`**. Point Auto Loader at a directory in S3, ADLS, GCS or a volume. It finds files that arrived since the last run and processes those files as a stream. Auto Loader reads JSON, CSV, XML, Parquet, Avro, ORC, text and binary files.\n\nThe list of files already ingested is kept in a **RocksDB** key-value store inside the stream’s **checkpoint location**. The RocksDB store scales to billions of files, so Auto Loader doesn’t slow down as a directory grows, the way a list-and-compare loader does.',
      takeaways: [
        'Auto Loader = `spark.readStream.format("cloudFiles")`.',
        'Ingested-file state lives in RocksDB in the checkpoint → exactly-once.',
        'Auto Loader runs continuously, or as scheduled incremental batch with `trigger(availableNow=True)`.',
      ],
    },
    {
      id: 'example-autoloader',
      type: 'example',
      title: 'A complete Auto Loader ingest',
      intro: 'JSON landing zone → Unity Catalog bronze table, run as a scheduled incremental batch:',
      code: {
        language: 'python',
        content:
          'base = "/Volumes/main/bronze/_autoloader/iot_readings"\n\n(spark.readStream\n  .format("cloudFiles")\n  .option("cloudFiles.format", "json")\n  .option("cloudFiles.schemaLocation", f"{base}/schema")   # where the inferred schema is kept\n  .option("cloudFiles.inferColumnTypes", "true")           # real types, not all STRING\n  .load("/Volumes/main/raw/landing/iot/")\n  .select("*", "_metadata.file_path")\n  .writeStream\n  .option("checkpointLocation", f"{base}/checkpoint")\n  .trigger(availableNow=True)          # drain new files, then stop\n  .toTable("main.bronze.iot_readings"))',
      },
      explanation:
        '`cloudFiles.format` is required. With `schemaLocation`, Auto Loader infers the schema once, reuses that schema across runs, and tracks its evolution. Remove the trigger and the same code runs continuously.',
    },
    {
      id: 'diagram-autoloader',
      type: 'diagram',
      title: 'The moving parts',
      spec: {
        kind: 'flow',
        steps: [
          { label: 'Landing zone', sublabel: 'volume or external location', tone: 'neutral' },
          { label: 'Auto Loader', sublabel: 'checkpoint + schema location', tone: 'brand' },
          { label: 'Bronze Delta table', sublabel: 'Unity Catalog–governed', tone: 'warn' },
        ],
        arrows: ['discovers new files', 'exactly-once append'],
      },
      caption:
        'Two pieces of memory: the **checkpoint** (which files are done) and the **schema location** (the current schema and its history). Lose the checkpoint and Auto Loader reprocesses every file.',
    },
    {
      id: 'concept-discovery',
      type: 'concept',
      title: 'Two ways to spot new files',
      body: '**Directory listing** (the default): each run, Auto Loader lists the input directory and compares it with the files in its checkpoint. No setup beyond read access. Listing cost grows with the directory, so directory listing suits moderate volumes.\n\n**File notification**: the cloud storage service sends an event for each new file, and Auto Loader reads the events instead of listing. Discovery cost stays flat however large the directory gets.\n\nThe *classic* notification setup is `cloudFiles.useNotifications = true`. Auto Loader then creates a queue and subscription in your cloud account: SQS/SNS on AWS, Event Grid on Azure, Pub/Sub on GCP. Each stream needs extra cloud permissions to create those resources.',
      takeaways: [
        'Directory listing = default, simple, slows with directory size.',
        'File notification = event-driven, scales to huge directories.',
        'Classic notifications create cloud queue resources per stream.',
      ],
    },
    {
      id: 'concept-file-events',
      type: 'concept',
      title: 'File events: notification mode, managed for you',
      body: 'The current way to use notification mode is **file events**. A Unity Catalog admin enables file events **on the external location** once, and Databricks manages the cloud notification setup. Each stream then sets **`cloudFiles.useManagedFileEvents = true`**: no per-stream queues, no extra cloud permissions.\n\nFile events need Unity Catalog, an external location with file events enabled, and Databricks Runtime 14.3 LTS or above. **Databricks now recommends file events over directory listing for most workloads.**',
      takeaways: [
        'File events = notification mode configured once on the external location.',
        'To use file events, set `cloudFiles.useManagedFileEvents = true` on the stream.',
        'File events are recommended for most new Auto Loader workloads.',
      ],
    },
    {
      id: 'diagram-discovery',
      type: 'diagram',
      title: 'Directory listing vs file notification',
      spec: {
        kind: 'compare',
        left: {
          label: 'Directory listing',
          sublabel: 'default',
          tone: 'neutral',
          items: [
            'Lists the directory every run',
            'No setup beyond read access',
            'Cost grows with directory size',
            'Good for moderate volumes, quick starts',
          ],
        },
        right: {
          label: 'File notification',
          sublabel: 'file events (recommended) or classic queues',
          tone: 'brand',
          items: [
            'Cloud storage events announce new files',
            'File events: enabled once on the external location',
            'Cost stays flat as the directory grows',
            'Good for very large or busy directories',
          ],
        },
      },
      caption: 'Both modes give the same exactly-once guarantee; they differ only in how new files are found.',
    },
    {
      id: 'concept-inference',
      type: 'concept',
      title: 'Schema inference: everything is a string (by default)',
      body: 'Without a schema, Auto Loader **samples the first files** (by default up to 50 GB or 1,000 files), infers a schema, and stores it in `cloudFiles.schemaLocation`. Later runs reuse the stored schema.\n\nThe surprise: for **JSON, CSV and XML, every inferred column is a STRING**, nested JSON fields included. `price` arrives as `"19.99"`, `in_stock` as `"true"`. The STRING default is deliberate: a string never fails to parse, so type drift in the source can’t break the stream. Parquet and Avro carry their own schema, so their types are kept.\n\nFor real types, set **`cloudFiles.inferColumnTypes = true`**, provide a full schema with `.schema(...)`, or fix specific columns with schema hints.',
      takeaways: [
        'JSON / CSV / XML → all STRING unless `cloudFiles.inferColumnTypes` = true.',
        'Parquet / Avro → types from the files.',
        '`read_files` differs: it infers types by default.',
      ],
    },
    {
      id: 'concept-schemahints',
      type: 'concept',
      title: 'Schema hints: fix the columns you care about',
      body: '**`cloudFiles.schemaHints`** overrides the inferred type of specific columns and leaves the rest to inference: `.option("cloudFiles.schemaHints", "order_date DATE, amount DECIMAL(10,2), customer.dob DATE")`. Dot paths reach nested fields.\n\nHints apply only when you **don’t** provide a full schema. They are the usual middle ground: inference for most columns, explicit types for the few that matter downstream.',
      takeaways: [
        'Hints = partial schema; inference fills in the rest.',
        'Schema hints are ignored if a full schema is supplied.',
      ],
    },
    {
      id: 'concept-schema',
      type: 'concept',
      title: 'Enforcement and the rescued data column',
      body: 'Once a schema is set, Auto Loader **enforces** that schema: every row must fit. A row that doesn’t fit is not thrown away. The value that doesn’t fit goes into **`_rescued_data`**: a column Auto Loader adds, holding a JSON blob of the unparsed fields plus the source file path.\n\n`_rescued_data` catches three things: **type mismatches** (`"abc"` in an INT column), **fields not in the schema**, and **case mismatches** (`Amount` vs `amount`). The row itself still loads, so nothing is silently lost. `WHERE _rescued_data IS NOT NULL` shows what needs attention.',
      takeaways: [
        'Enforcement: rows must fit the schema.',
        '`_rescued_data` keeps the values that didn’t fit, with their source file.',
        'When one value doesn’t fit, the rest of the row still loads.',
      ],
    },
    {
      id: 'concept-evolution-modes',
      type: 'concept',
      title: 'Five ways to react to a new column',
      body: '**`cloudFiles.schemaEvolutionMode`** decides what happens when files bring a column the schema doesn’t have:\n\n• **`addNewColumns`** (default when no schema is given): Auto Loader adds the column to the stored schema, then **stops the stream** with an `UnknownFieldException`. On restart the stream continues with the new schema. Run the stream as a Lakeflow Job with retries, and the restart is automatic.\n• **`addNewColumnsWithTypeWidening`**: the same as `addNewColumns`, and also widens types (for example INT → BIGINT).\n• **`rescue`**: never changes the schema and never fails; new columns go to `_rescued_data`.\n• **`failOnNewColumns`**: the stream fails and stays failed until someone updates the schema or removes the file.\n• **`none`** (default when you supply a schema): new columns are ignored, and are not rescued unless a rescued data column is configured.',
      takeaways: [
        'No schema given → `addNewColumns`: stop, evolve, restart.',
        'Schema given → `none`: new columns ignored.',
        '`rescue` = never fail; `failOnNewColumns` = fail until fixed.',
      ],
    },
    {
      id: 'mcq-schema',
      type: 'mcq',
      question:
        'An Auto Loader stream ingests JSON with `cloudFiles.schemaEvolutionMode` = `addNewColumns` and runs as a Lakeflow Job task with retries enabled. One morning the source adds a `device_firmware` field. What happens?',
      options: [
        { id: 'a', text: 'The stream fails permanently until an engineer drops and recreates the target table.' },
        { id: 'b', text: 'The new field is silently dropped from all rows.' },
        { id: 'c', text: 'The stream records the new column in its schema location and stops with an error; the job’s retry restarts it, and it continues with `device_firmware` added to the table.' },
        { id: 'd', text: 'Rows containing the new field are routed to a separate quarantine table.' },
      ],
      correct: ['c'],
      optionFeedback: {
        a: 'Staying failed until someone steps in describes `failOnNewColumns`, and even then no table rebuild is needed. `addNewColumns` recovers on restart.',
        b: 'Ignoring new columns is the `none` mode (the default only when a schema is supplied).',
        c: 'Correct: `addNewColumns` updates the stored schema, fails the current run with `UnknownFieldException`, and a restart resumes with the evolved schema.',
        d: 'Auto Loader has no quarantine table. Data that doesn’t fit goes to the `_rescued_data` column in the same table.',
      },
      explanation:
        'With **`addNewColumns`** (the default when no schema is provided), Auto Loader adds the new column to the schema in `cloudFiles.schemaLocation`, then **stops the stream** with an `UnknownFieldException`. **Restarting** resumes with the evolved schema, and the table gains the column. That stop is why Databricks recommends running Auto Loader in Lakeflow Jobs: job retries restart the stream automatically.',
      examObjective:
        'Use Auto Loader with schema enforcement and schema evolution in batch modes (for example, directory listing or file notification) to land data into Unity Catalog–governed tables.',
    },
    {
      id: 'tf-strings',
      type: 'truefalse',
      statement:
        'With default options, Auto Loader infers a JSON field containing `19.99` as a DOUBLE.',
      answer: false,
      explanation:
        'For **JSON, CSV and XML**, Auto Loader infers **every column as STRING** by default, including nested fields, so type drift can’t break the stream. For typed columns, set `cloudFiles.inferColumnTypes` = true, supply a schema, or use `cloudFiles.schemaHints`. (`read_files`, by contrast, infers types by default.)',
    },
    {
      id: 'concept-permissions',
      type: 'concept',
      title: 'What Auto Loader needs to run',
      body: 'Auto Loader reads through Unity Catalog like everything else: a **volume** path with `READ VOLUME`, or a cloud URI under an **external location** with `READ FILES`. File events are enabled **on the external location**, so a stream using file events reads the cloud URI under that location.\n\nThe checkpoint and schema location need a writable place, usually a volume with `WRITE VOLUME`. The target table needs `MODIFY`, or `CREATE TABLE` on the schema if the stream creates the table.',
      takeaways: [
        'Source: volume or external location.',
        'Checkpoint + schema location: a writable volume path.',
        'Never share one checkpoint between two streams.',
      ],
    },
    {
      id: 'concept-in-pipelines',
      type: 'concept',
      title: 'Auto Loader without writing cloudFiles',
      body: 'Inside **Lakeflow pipelines** and Databricks SQL, Auto Loader runs whenever a streaming table reads files:\n\n`CREATE OR REFRESH STREAMING TABLE main.bronze.orders AS SELECT * FROM STREAM read_files(\'/Volumes/main/raw/landing/orders/\', format => \'json\');`\n\nThe **`STREAM`** keyword makes `read_files` incremental, which means Auto Loader. The pipeline manages the checkpoint and schema location for you. In Python pipelines, the same `spark.readStream.format("cloudFiles")` code goes inside a table definition. Module 3 builds these pipelines.',
      takeaways: [
        '`STREAM read_files(...)` in a streaming table = Auto Loader.',
        'Without `STREAM`, `read_files` is a one-time batch read.',
      ],
    },
    {
      id: 'mistake-vs-copyinto',
      type: 'mistake',
      title: 'Auto Loader vs COPY INTO: not interchangeable',
      myth: '“Auto Loader and COPY INTO do the same thing, so pick whichever syntax you like.”',
      reality:
        'Auto Loader and COPY INTO both load files incrementally and exactly once, but they are built differently. **COPY INTO** is a SQL command that works out which files are new on every run; it suits scheduled loads of moderate directories. **Auto Loader** is a streaming source. Auto Loader adds scalable RocksDB file tracking, file notifications, schema inference with evolution modes and `_rescued_data`, and continuous or scheduled runs. Databricks recommends Auto Loader for very large numbers of files. For SQL users Databricks recommends a streaming table, which is Auto Loader underneath.',
    },
    {
      id: 'mcq-detection',
      type: 'mcq',
      question:
        'An Auto Loader stream reads a landing directory that now holds 40 million files, and most of each run is spent finding the few thousand new ones. The data is in S3 under a Unity Catalog external location. What is the recommended change?',
      options: [
        { id: 'a', text: 'Enable file events on the external location and set `cloudFiles.useManagedFileEvents` to true on the stream.' },
        { id: 'b', text: 'Switch from Auto Loader to `COPY INTO` with a `PATTERN` clause.' },
        { id: 'c', text: 'Delete the checkpoint so the stream rebuilds its file list from scratch.' },
        { id: 'd', text: 'Set `cloudFiles.inferColumnTypes` to true.' },
      ],
      correct: ['a'],
      optionFeedback: {
        a: 'Correct: notification via file events replaces directory listing, so discovery cost no longer grows with the directory. File events are Databricks’ recommended detection mode for most workloads.',
        b: 'COPY INTO must also work out which files are new on every run, so COPY INTO has the same problem on a 40-million-file directory.',
        c: 'Deleting the checkpoint makes the stream forget every file it loaded and reprocess all 40 million files.',
        d: '`cloudFiles.inferColumnTypes` changes schema inference, not file discovery.',
      },
      explanation:
        'Auto Loader’s default **directory listing** mode lists the input path every run, so its cost grows with the directory. **File notification** mode reacts to cloud storage events instead. The current form of file notification is **file events**: enabled once on the Unity Catalog **external location**, then `cloudFiles.useManagedFileEvents = true` on each stream (DBR 14.3 LTS+). Databricks recommends file events over directory listing for most workloads.',
      examObjective:
        'Use Auto Loader with schema enforcement and schema evolution in batch modes (for example, directory listing or file notification) to land data into Unity Catalog–governed tables.',
    },
    {
      id: 'flash-checkpoint',
      type: 'flashcard',
      front: 'What remembers which files Auto Loader has already processed, and what remembers the schema?',
      back: 'The **checkpoint location** (a RocksDB store of ingested files) gives exactly-once. The **schema location** (`cloudFiles.schemaLocation`) stores the inferred schema and its evolution. Protect both locations like production state.',
    },
    {
      id: 'recap',
      type: 'recap',
      title: 'You now understand ingestion at scale',
      points: [
        'Auto Loader = the `cloudFiles` streaming source; file state in RocksDB in the checkpoint.',
        'Directory listing (default) vs file notification; **file events** on the external location are recommended.',
        'JSON/CSV/XML infer as STRING unless `cloudFiles.inferColumnTypes`; schema hints fix chosen columns.',
        'Evolution modes: `addNewColumns` (stop, evolve, restart), `addNewColumnsWithTypeWidening`, `rescue`, `failOnNewColumns`, `none`.',
        '`_rescued_data` keeps type mismatches, unknown fields, and case mismatches.',
        '`STREAM read_files(...)` in a streaming table is Auto Loader.',
      ],
      closing: 'Files handled. Next: data that lives inside databases and SaaS apps, with **Lakeflow Connect**. 🔌',
    },
  ],
}
