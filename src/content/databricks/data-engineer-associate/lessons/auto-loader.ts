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
  title: 'Auto Loader: incremental file ingestion at scale',
  summary:
    'How Auto Loader finds new files at any scale, loads each file exactly once, infers schemas, and reacts when files bring new columns.',
  status: 'complete',
  cards: [
    {
      id: 'hook',
      type: 'scenario',
      eyebrow: 'Why this matters',
      title: 'When COPY INTO becomes too slow',
      body: 'Your IoT platform lands **hundreds of thousands of small JSON files a day** in cloud storage, and the firmware team adds a field every few weeks. A scheduled `COPY INTO` now spends most of its runtime working out which files are new.\n\n**Auto Loader** is built for this situation. It finds new files efficiently at any scale, loads each file exactly once, and can add new fields to its schema.',
      atWork:
        'Auto Loader is how most bronze tables on Databricks are loaded. A streaming table that reads files also uses Auto Loader.',
    },
    {
      id: 'analogy-mailcarrier',
      type: 'analogy',
      title: 'A mail carrier with a delivery log',
      body: 'Auto Loader works like a mail carrier who keeps a **logbook of every letter already delivered**. Each round, the carrier checks the logbook, delivers only the new letters, and logs those letters. If the carrier is off sick for a week, nothing is lost: the logbook shows where to resume.\n\nThat logbook is the **checkpoint**. The checkpoint lets Auto Loader crash and restart without ever delivering a file twice or skipping one.',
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
      body: '**Auto Loader** is a Structured Streaming source named **`cloudFiles`**. Point Auto Loader at a directory in S3, ADLS, GCS or a volume. It finds files that arrived since the last run and processes those files as a stream. Auto Loader reads JSON, CSV, XML, Parquet, Avro, ORC, text and binary files.\n\nThe list of files already ingested is kept in a **RocksDB** key-value store inside the stream’s **checkpoint location**. The RocksDB store scales to billions of files, so checking whether a file is already loaded stays fast. Finding the new files is a separate step, covered later in this lesson.',
      takeaways: [
        'In code, Auto Loader is `spark.readStream.format("cloudFiles")`.',
        'The checkpoint records every ingested file, so each file is loaded exactly once.',
        'Auto Loader runs continuously, or as scheduled incremental batch with `trigger(availableNow=True)`.',
      ],
    },
    {
      id: 'example-autoloader',
      type: 'example',
      title: 'A complete Auto Loader ingest',
      intro: 'This code loads JSON files from a landing volume into a bronze table, as a scheduled incremental batch:',
      code: {
        language: 'python',
        content:
          'base = "/Volumes/main/bronze/_autoloader/iot_readings"\n\n(spark.readStream\n  .format("cloudFiles")\n  .option("cloudFiles.format", "json")\n  .option("cloudFiles.schemaLocation", f"{base}/schema")   # where the inferred schema is kept\n  .option("cloudFiles.inferColumnTypes", "true")           # real types, not all STRING\n  .load("/Volumes/main/raw/landing/iot/")\n  .select("*", "_metadata.file_path")\n  .writeStream\n  .option("checkpointLocation", f"{base}/checkpoint")\n  .option("mergeSchema", "true")       # let the target table gain new columns\n  .trigger(availableNow=True)          # process all new files, then stop\n  .toTable("main.bronze.iot_readings"))',
      },
      explanation:
        '`cloudFiles.format` is required. With `schemaLocation`, Auto Loader infers the schema once, reuses that schema across runs, and tracks its evolution. `_metadata.file_path` adds the source file’s path to every row. Without the trigger line, the same code runs continuously.',
    },
    {
      id: 'diagram-autoloader',
      type: 'diagram',
      title: 'How files move through Auto Loader',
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
        'Auto Loader keeps two records: the **checkpoint** (which files are done) and the **schema location** (the current schema and its history). If the checkpoint is lost, Auto Loader reprocesses every file.',
    },
    {
      id: 'concept-overwrites',
      type: 'concept',
      title: 'Files that change after they were loaded',
      body: 'By default, Auto Loader processes each file once. If the source later overwrites or appends to a file that was already loaded, Auto Loader does not load the new content.\n\nSome sources do change delivered files, such as the Databricks audit logs described at the start of this module. For such a source, set **`cloudFiles.allowOverwrites`** to true. Auto Loader then loads the **whole** changed file again, including the rows it already loaded. Your own code must remove those duplicates on the way to silver.',
      takeaways: [
        'By default, a change to a file that was already loaded is not picked up.',
        'With `cloudFiles.allowOverwrites` set to true, a changed file is loaded again in full, so you must handle duplicates.',
      ],
    },
    {
      id: 'concept-discovery',
      type: 'concept',
      title: 'Two ways to find new files',
      body: '**Directory listing** (the default): each run, Auto Loader lists the input directory and compares the listing with the files in its checkpoint. Directory listing needs no setup beyond read access. Listing cost grows with the directory, so directory listing suits moderate volumes.\n\n**File notification**: the cloud storage service sends an event for each new file, and Auto Loader reads the events instead of listing. Discovery cost stays flat however large the directory gets.\n\nThe *classic* notification setup is `cloudFiles.useNotifications = true`. Auto Loader then creates a queue and subscription in your cloud account: SNS and SQS on AWS, Event Grid and Queue Storage on Azure, Pub/Sub on Google Cloud. Creating those resources for each stream requires extra cloud permissions.',
      takeaways: [
        'Directory listing is the default: simple, but slower as the directory grows.',
        'File notification reacts to cloud storage events and scales to huge directories.',
        'Classic notifications create cloud queue resources per stream.',
      ],
    },
    {
      id: 'concept-file-events',
      type: 'concept',
      title: 'File events: notification mode managed by Databricks',
      body: 'The current way to use notification mode is **file events**. File events are enabled once, **on the external location**, and Databricks manages the cloud notification setup. New external locations have file events enabled by default. Each stream then sets **`cloudFiles.useManagedFileEvents = true`**. The stream needs no queue of its own and no extra cloud permissions.\n\nFile events need Unity Catalog, an external location with file events enabled, and Databricks Runtime 14.3 LTS or above. From Databricks Runtime 18.1, Auto Loader uses file events automatically when they are available, without the option.\n\nDatabricks recommends file events over directory listing for most workloads.',
      takeaways: [
        'File events are notification mode, configured once on the external location.',
        'To use file events, set `cloudFiles.useManagedFileEvents = true` on the stream.',
        'Databricks recommends file events for most Auto Loader workloads.',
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
      caption: 'Both modes load each file exactly once. The modes differ only in how new files are found.',
    },
    {
      id: 'concept-inference',
      type: 'concept',
      title: 'Schema inference: JSON, CSV and XML columns default to STRING',
      body: 'Without a schema, Auto Loader **samples the first files** (by default up to 50 GB or 1,000 files), infers a schema, and stores it in `cloudFiles.schemaLocation`. Later runs reuse the stored schema.\n\nFor **JSON, CSV and XML**, every inferred column is a **STRING** by default, nested JSON fields included. `price` arrives as `"19.99"`, and `in_stock` as `"true"`. The default is the safe choice: any value fits in a STRING column, so a value that changes type in the source can’t break the stream. Parquet and Avro carry their own schema, so their types are kept.\n\nFor real types, set **`cloudFiles.inferColumnTypes = true`**, provide a full schema with `.schema(...)`, or fix specific columns with schema hints.',
      takeaways: [
        'JSON, CSV and XML columns are all STRING unless `cloudFiles.inferColumnTypes` is true.',
        'Parquet and Avro columns take their types from the files.',
        '`read_files` differs: it infers types by default.',
      ],
    },
    {
      id: 'concept-schemahints',
      type: 'concept',
      title: 'Schema hints: set the type of chosen columns',
      body: '**`cloudFiles.schemaHints`** overrides the inferred type of specific columns and leaves the rest to inference: `.option("cloudFiles.schemaHints", "order_date DATE, amount DECIMAL(10,2), customer.dob DATE")`. Dot paths reach nested fields.\n\nSchema hints apply only when you **don’t** provide a full schema. Hints suit files with many columns where only a few need an exact type, such as dates and amounts.',
      takeaways: [
        'Schema hints set some column types; inference sets the rest.',
        'Schema hints are ignored if a full schema is supplied.',
      ],
    },
    {
      id: 'concept-schema',
      type: 'concept',
      title: 'Enforcement and the rescued data column',
      body: 'Auto Loader **enforces** its schema: a value is stored in a column only if the value fits that column. When a value doesn’t fit, the row still loads, and the value goes into the **`_rescued_data`** column instead. `_rescued_data` holds a JSON string with the rescued fields and the source file path.\n\n`_rescued_data` catches three things:\n• **type mismatches**, such as `"abc"` in an INT column;\n• **fields that are not in the schema**, unless Auto Loader is set to add new columns (see the next card);\n• **case mismatches**, such as `Amount` when the column is `amount`.\n\nFind the affected rows with `WHERE _rescued_data IS NOT NULL`.\n\nAuto Loader adds `_rescued_data` automatically when it infers the schema. If you supply a full schema, turn the column on with the `rescuedDataColumn` option.',
      takeaways: [
        'Enforcement: only values that fit the schema go into the normal columns.',
        '`_rescued_data` keeps the values that didn’t fit, with their source file.',
        'When one value doesn’t fit, the rest of the row still loads.',
      ],
    },
    {
      id: 'concept-evolution-modes',
      type: 'concept',
      title: 'Five ways to react to a new column',
      body: '**`cloudFiles.schemaEvolutionMode`** decides what happens when files bring a column the schema doesn’t have:\n\n• **`addNewColumns`** (default when no schema is given): Auto Loader adds the column to the stored schema, then **stops the stream** with an `UnknownFieldException`. After a restart, the stream continues with the new schema. A Lakeflow Job with retries restarts the stream automatically.\n• **`addNewColumnsWithTypeWidening`**: the same as `addNewColumns`, and also widens types, for example from INT to BIGINT (Public Preview).\n• **`rescue`**: never changes the schema and never fails; new columns go to `_rescued_data`.\n• **`failOnNewColumns`**: the stream fails and stays failed until someone updates the schema or removes the file.\n• **`none`** (default when you supply a schema): new columns are ignored, and are rescued only if `rescuedDataColumn` is set.',
      takeaways: [
        'No schema given: the default is `addNewColumns` (add the column, stop, continue after a restart).',
        'Schema given: the default is `none` (new columns are ignored).',
        '`rescue` never fails on a new column; `failOnNewColumns` fails until someone steps in.',
      ],
    },
    {
      id: 'concept-merge-schema',
      type: 'concept',
      title: 'The target table must accept the new column too',
      body: 'Two schemas are involved when a new column arrives. `addNewColumns` updates the schema that **Auto Loader** keeps in its schema location. The **target Delta table** has a schema of its own, and Delta rejects a write that contains a column the table doesn’t have.\n\nTo let the write add the column to the table, set **`.option("mergeSchema", "true")`** on the `writeStream`, as in the complete example earlier in this lesson. Without `mergeSchema`, the restarted stream fails again, this time on the write.',
      takeaways: [
        '`cloudFiles.schemaEvolutionMode` controls the schema Auto Loader reads with.',
        '`mergeSchema` on the write lets the target Delta table gain the new column.',
      ],
    },
    {
      id: 'mcq-schema',
      type: 'mcq',
      question:
        'An Auto Loader stream ingests JSON with `cloudFiles.schemaEvolutionMode` set to `addNewColumns`. The write to the Delta table sets `mergeSchema` to true, and the stream runs as a Lakeflow Job task with retries enabled. One morning the source adds a `device_firmware` field. What happens?',
      options: [
        { id: 'a', text: 'The stream fails permanently until an engineer drops and recreates the target table.' },
        { id: 'b', text: 'The new field is silently dropped from all rows.' },
        { id: 'c', text: 'The stream stops with an error, the job’s retry restarts the stream, and the table gains `device_firmware`.' },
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
        'With **`addNewColumns`** (the default when no schema is provided), Auto Loader adds the new column to the schema in `cloudFiles.schemaLocation`, then **stops the stream** with an `UnknownFieldException`. A **restart** resumes with the evolved schema, and `mergeSchema` on the write lets the Delta table gain the column. That stop is why Databricks recommends running Auto Loader in Lakeflow Jobs: job retries restart the stream automatically.',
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
        'For **JSON, CSV and XML**, Auto Loader infers **every column as STRING** by default, including nested fields, so a value that changes type in the source can’t break the stream. For typed columns, set `cloudFiles.inferColumnTypes` to true, supply a schema, or use `cloudFiles.schemaHints`. (`read_files`, by contrast, infers types by default.)',
    },
    {
      id: 'concept-permissions',
      type: 'concept',
      title: 'Permissions Auto Loader needs',
      body: 'Auto Loader reads files through Unity Catalog, in one of two ways: a **volume** path with `READ VOLUME`, or a cloud URI under an **external location** with `READ FILES`. File events work with both, as long as file events are enabled on the external location that holds the files.\n\nThe checkpoint and the schema location need a writable place, usually a volume where you hold `READ VOLUME` and `WRITE VOLUME`.\n\nTo write to an existing target table, you need `MODIFY` and `SELECT` on the table. If the stream creates the table, you need `CREATE TABLE` on the schema. You also need `USE CATALOG` and `USE SCHEMA` on the catalog and schema that contain each object.',
      takeaways: [
        'Source: a volume (`READ VOLUME`) or an external location (`READ FILES`).',
        'Checkpoint and schema location: a writable volume path (`WRITE VOLUME`).',
        'Target: `MODIFY` and `SELECT` on the table, or `CREATE TABLE` on the schema for a new table.',
        'Never share one checkpoint between two streams.',
      ],
    },
    {
      id: 'concept-in-pipelines',
      type: 'concept',
      title: 'Auto Loader in streaming tables: STREAM read_files',
      body: 'Inside **Lakeflow pipelines** and Databricks SQL, Auto Loader runs whenever a streaming table reads files:\n\n`CREATE OR REFRESH STREAMING TABLE main.bronze.orders AS SELECT * FROM STREAM read_files(\'/Volumes/main/raw/landing/orders/\', format => \'json\');`\n\nThe **`STREAM`** keyword makes `read_files` incremental, and Auto Loader does the incremental reading. The pipeline manages the checkpoint and schema location for you. In Python pipelines, the same `spark.readStream.format("cloudFiles")` code goes inside a table definition. Module 3 builds these pipelines.',
      takeaways: [
        '`STREAM read_files(...)` in a streaming table runs Auto Loader.',
        'Without `STREAM`, `read_files` is a one-time batch read.',
      ],
    },
    {
      id: 'mistake-vs-copyinto',
      type: 'mistake',
      title: 'Auto Loader vs COPY INTO: not interchangeable',
      myth: '“Auto Loader and COPY INTO do the same thing, so pick whichever syntax you like.”',
      reality:
        'Auto Loader and COPY INTO both load files incrementally and exactly once, but they suit different workloads.\n\n• **COPY INTO** is a SQL command for scheduled loads from directories of moderate size.\n• **Auto Loader** is a streaming source that runs continuously or on a schedule. Auto Loader adds file notifications, schema evolution modes and `_rescued_data`.\n\nDatabricks recommends Auto Loader for very large numbers of files. For SQL users, Databricks recommends a streaming table, which uses Auto Loader to read the files.',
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
        'Auto Loader’s default **directory listing** mode lists the input path every run, so its cost grows with the directory. **File notification** mode reacts to cloud storage events instead. The current form of file notification is **file events**: enabled once on the Unity Catalog **external location**, then `cloudFiles.useManagedFileEvents = true` on each stream (Databricks Runtime 14.3 LTS or above). Databricks recommends file events over directory listing for most workloads.',
      examObjective:
        'Use Auto Loader with schema enforcement and schema evolution in batch modes (for example, directory listing or file notification) to land data into Unity Catalog–governed tables.',
    },
    {
      id: 'flash-checkpoint',
      type: 'flashcard',
      front: 'What remembers which files Auto Loader has already processed, and what remembers the schema?',
      back: 'The **checkpoint location** (a RocksDB store of ingested files) remembers the files, so each file is loaded exactly once. The **schema location** (`cloudFiles.schemaLocation`) stores the inferred schema and its later versions.',
    },
    {
      id: 'recap',
      type: 'recap',
      title: 'You now understand ingestion at scale',
      points: [
        'Auto Loader is the `cloudFiles` streaming source. Its checkpoint records every ingested file.',
        'Auto Loader finds new files by directory listing (default) or file notification. Databricks recommends **file events**, enabled on the external location.',
        'JSON, CSV and XML columns are STRING unless `cloudFiles.inferColumnTypes` is true; schema hints set the type of chosen columns.',
        'Evolution modes: `addNewColumns` (add the column, stop, continue after a restart), `addNewColumnsWithTypeWidening`, `rescue`, `failOnNewColumns`, `none`.',
        '`mergeSchema` on the write lets the target table gain the new column.',
        '`_rescued_data` keeps type mismatches, unknown fields, and case mismatches.',
        '`STREAM read_files(...)` in a streaming table runs Auto Loader.',
      ],
      closing: 'Next: **Lakeflow Connect**, for data that lives in databases and SaaS apps. 🔌',
    },
  ],
}
