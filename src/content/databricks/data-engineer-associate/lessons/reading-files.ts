import type { Lesson } from '@/types/content'

/**
 * Lesson: reading files — spark.read, single file vs directory, querying files
 * directly with format prefixes, read_files(), CTAS from files, non-Delta
 * external tables (USING CSV … LOCATION), Parquet vs CSV, JSON Lines, and the
 * _metadata column.
 * Maps to exam Section 2 (import data from sources such as local files;
 * ingest semi-structured data into Unity Catalog–governed Delta tables).
 *
 * Added in the v2 rebuild: COPY INTO and Auto Loader both assume the learner
 * already knows how Spark reads a file. This lesson is that foundation.
 */
export const readingFilesLesson: Lesson = {
  id: 'reading-files',
  title: 'Reading files: formats, paths & first tables',
  summary:
    'spark.read, querying files directly, read_files, CTAS from files, non-Delta tables over files, and why Parquet beats CSV.',
  status: 'complete',
  cards: [
    {
      id: 'hook',
      type: 'scenario',
      eyebrow: 'Why this matters',
      title: 'A folder of files and a question',
      body: 'A partner has dropped 300 JSON files into `/Volumes/main/raw/landing/orders/`. Before any pipeline exists, someone asks: “What’s in there, and can we get it into a table today?”\n\nAnswering takes three skills: **read** files with Spark or SQL, **look** at them without creating anything, and **turn** them into a governed Delta table. Every later ingestion tool (COPY INTO, Auto Loader, streaming tables) automates these three steps further.',
      atWork:
        'Exam questions show this code constantly: a path, a format, an option, and ask what comes back.',
    },
    {
      id: 'concept-spark-read',
      type: 'concept',
      title: 'spark.read: format, options, load',
      body: 'In PySpark, reading files has one shape, and it returns a DataFrame:\n**`spark.read.format(<format>).option(<key>, <value>).load(<path>)`**\nEach format has a shortcut, such as `spark.read.csv(path, header=True)`, `spark.read.json(path)` or `spark.read.parquet(path)`.\n\nOptions depend on the format. For CSV, two matter most:\n• `header` — default **false**, so the first line is read as data.\n• `inferSchema` — default **false**, so every column is a STRING.\nTurning on `inferSchema` costs an extra pass over the data. An explicit schema, `.schema("id INT, amount DOUBLE, ts TIMESTAMP")`, skips inference: faster and predictable.',
      takeaways: [
        'Read = `format` + `option`s + `load(path)` → DataFrame.',
        'CSV defaults: no header, all columns STRING.',
        'Explicit schema beats inference for production loads.',
      ],
    },
    {
      id: 'concept-file-vs-dir',
      type: 'concept',
      title: 'One file or a whole directory',
      body: 'The path decides the scope. A **file path** reads that one file. A **directory path** reads **every file in the directory** as one DataFrame, with no wildcard needed. A **glob** narrows the selection: `/landing/orders/*.json` or `/landing/orders/2026-12-*/`.\n\nDirectory reads are the normal case: daily drops, partitioned folders, event logs. Every file in the directory should have the same format, so keep one feed per folder.',
      takeaways: [
        'File path → one file. Directory path → all files in that directory.',
        'Globs (`*`, `?`, `[ab]`) select a subset.',
        'One format per folder.',
      ],
    },
    {
      id: 'example-spark-read',
      type: 'example',
      title: 'Reading files in PySpark',
      code: {
        language: 'python',
        content:
          '# One CSV file, header row, types inferred (extra pass over the data)\none = (spark.read.format("csv")\n        .option("header", "true")\n        .option("inferSchema", "true")\n        .load("/Volumes/main/raw/landing/orders/2026-12-01.csv"))\n\n# Every JSON file in the directory, with an explicit schema (no inference)\nall_orders = (spark.read\n        .schema("order_id BIGINT, customer STRING, amount DOUBLE, ts TIMESTAMP")\n        .json("/Volumes/main/raw/landing/orders/"))\n\n# Only December files, plus the source file name for traceability\ndec = (spark.read.json("/Volumes/main/raw/landing/orders/*-12-*.json")\n        .select("*", "_metadata.file_name"))',
      },
      explanation:
        'All three reads are lazy: nothing is read until an action such as `display()` or a write. `_metadata` is a hidden column every file read offers; a card below covers it.',
    },
    {
      id: 'concept-query-direct',
      type: 'concept',
      title: 'Querying files directly in SQL',
      body: 'SQL can query a file or directory **without creating a table**: write the format as a prefix, then the path in **backticks** (not quotes). The prefixes are `csv`, `json`, `parquet`, `delta`, `avro`, `orc`, `text` and `binaryFile`.\n\nTwo prefixes are special. **`text`** returns one row per line in a single `value` column, useful for inspecting raw or malformed files. **`binaryFile`** returns one row per file with `path`, `modificationTime`, `length`, and the raw bytes in `content`. `binaryFile` is how you load **unstructured** files such as images and PDFs.\n\nThe catch: the prefix syntax takes **no options**. Self-describing formats (Parquet, Delta, JSON) read fine. A CSV comes back with columns named `_c0`, `_c1`… and the header row as a data row.',
      takeaways: [
        'Prefix + backticked path = query files with no table.',
        '`text` → one `value` column per line; `binaryFile` → bytes + metadata.',
        'The prefix syntax takes no options, so CSV is read badly; use `read_files` for CSV.',
      ],
    },
    {
      id: 'example-query-direct',
      type: 'example',
      title: 'Format prefixes in action',
      code: {
        language: 'sql',
        content:
          "SELECT * FROM json.`/Volumes/main/raw/landing/orders/`;          -- whole directory\nSELECT * FROM parquet.`/Volumes/main/raw/exports/2026-12-01.parquet`;\nSELECT * FROM delta.`s3://lake/tables/orders`;                   -- Delta by path\nSELECT value FROM text.`/Volumes/main/raw/landing/orders/bad.json`;\nSELECT path, length FROM binaryFile.`/Volumes/main/raw/scans/`;\n\n-- CSV: no way to say header=true here\nSELECT * FROM csv.`/Volumes/main/raw/landing/orders.csv`;      -- _c0, _c1, …",
      },
      explanation:
        'Backticks, not single quotes: the path is an identifier here. For tables, Databricks recommends the table name (`main.sales.orders`) over a `delta.` path, because names carry Unity Catalog permissions and lineage.',
    },
    {
      id: 'concept-read-files',
      type: 'concept',
      title: 'read_files(): the SQL reader with options',
      body: '**`read_files`** is a table-valued function: it reads files under a path and returns a table you can `SELECT` from. Unlike the prefix syntax, it takes options as **named arguments**: `format => \'csv\'`, `header => true`, `schema => \'…\'`, `schemaHints => \'id INT\'`, `multiLine => true`.\n\n`read_files` can **detect the format** and **infer one unified schema across all files**. It infers real column types by default (`inferColumnTypes` is true). `read_files` also adds a **`_rescued_data`** column that keeps values that don’t fit the inferred schema, instead of silently losing them.\n\nFormats: JSON, CSV, XML, Parquet, Avro, ORC, text, binary. `read_files` accepts Auto Loader’s options too. Inside a streaming table, `STREAM read_files(...)` runs Auto Loader, so the same call becomes an incremental ingest.',
      takeaways: [
        '`read_files` = SQL file reading with options.',
        '`read_files` infers typed columns by default and adds `_rescued_data`.',
        '`read_files` works on SQL warehouses and Databricks Runtime 13.3 LTS and above.',
      ],
    },
    {
      id: 'concept-metadata',
      type: 'concept',
      title: 'The _metadata column: where did this row come from?',
      body: 'Every file-based read offers a hidden column, **`_metadata`**: a struct with `file_path`, `file_name`, `file_size`, `file_modification_time`, `file_block_start` and `file_block_length`. Hidden means `SELECT *` leaves `_metadata` out; select it explicitly: `SELECT *, _metadata.file_path AS source_file …`.\n\nSelecting `_metadata` is how a bronze table records ingest metadata: the source file and its timestamp next to every row, plus `current_timestamp()` as the load time. When a bad row turns up in silver, you can trace the row to the exact file.',
      takeaways: [
        '`_metadata` = hidden struct of file path, name, size, modification time.',
        'Select `_metadata` explicitly; store it in bronze for traceability.',
      ],
    },
    {
      id: 'example-ctas',
      type: 'example',
      title: 'From files to a governed Delta table in one statement',
      intro: 'CTAS (`CREATE TABLE … AS SELECT`) over `read_files` creates a **Unity Catalog managed Delta table** with the inferred schema:',
      code: {
        language: 'sql',
        content:
          "CREATE OR REPLACE TABLE main.bronze.orders AS\nSELECT\n  *,\n  _metadata.file_path  AS source_file,\n  current_timestamp()  AS ingested_at\nFROM read_files(\n  '/Volumes/main/raw/landing/orders/',\n  format => 'csv',\n  header => true\n);",
      },
      explanation:
        'CTAS is a **one-time snapshot**: the data is copied into Delta and the table no longer depends on the files. Run the CTAS again and it reads *every* file again. A CTAS is fine for a one-off load, wrong for a recurring feed. The next lessons cover COPY INTO and streaming reads, which load only new files.',
    },
    {
      id: 'concept-using-csv',
      type: 'concept',
      title: 'A table over files that stay files',
      body: 'There is a second way to make a “table” from files: **`CREATE TABLE … USING CSV OPTIONS (header \'true\') LOCATION \'s3://…\'`**. This statement registers an **external, non-Delta table**. Unity Catalog records the path and options, and every query reads the CSV files as they are at that moment.\n\nA `USING CSV` table copies nothing, so it is cheap. But the table gives up everything Delta adds: no ACID transactions, no time travel, no `MERGE`/`UPDATE`/`DELETE`, no data skipping, and CSV parsing on every query. Spark may also cache the file listing and miss later files until you run `REFRESH TABLE`. The path must sit under an external location, with `CREATE EXTERNAL TABLE` granted on that location.',
      takeaways: [
        '`USING CSV|JSON|PARQUET … LOCATION` = non-Delta external table over files.',
        'A non-Delta table has no Delta guarantees and reads the files on every query.',
        'For anything production-grade, load the files into Delta instead.',
      ],
    },
    {
      id: 'diagram-ctas-vs-using',
      type: 'diagram',
      title: 'Two kinds of “table from files”',
      spec: {
        kind: 'compare',
        left: {
          label: 'CTAS from read_files',
          sublabel: 'CREATE TABLE t AS SELECT * FROM read_files(...)',
          tone: 'good',
          items: [
            'Copies data into a **Delta** table (managed by default)',
            'ACID, time travel, MERGE, data skipping',
            'Snapshot: later files are not included',
            'Source files can be deleted afterwards',
          ],
        },
        right: {
          label: 'USING CSV … LOCATION',
          sublabel: 'CREATE TABLE t USING CSV LOCATION …',
          tone: 'warn',
          items: [
            '**Non-Delta external** table: metadata only',
            'No ACID, no time travel, no MERGE/UPDATE',
            'Reads current files on every query',
            'Deleting the files empties the table',
          ],
        },
      },
      caption: 'The exam’s tell: “needs Delta Lake guarantees” → copy into Delta; “query the files where they are” → the USING form.',
    },
    {
      id: 'diagram-parquet-csv',
      type: 'diagram',
      title: 'Parquet vs CSV',
      spec: {
        kind: 'compare',
        left: {
          label: 'Parquet',
          sublabel: 'columnar, binary',
          tone: 'good',
          items: [
            'Schema and types stored in the file',
            'Compressed per column: small files',
            'Reads only the columns a query needs',
            'Supports nested structs and arrays',
          ],
        },
        right: {
          label: 'CSV',
          sublabel: 'row-based text',
          tone: 'warn',
          items: [
            'No schema: types must be inferred or given',
            'Uncompressed text: large files',
            'Every query parses every column',
            'Flat only; human-readable; universal',
          ],
        },
      },
      caption:
        'Delta tables store their data as Parquet, so converting CSV to Delta early pays off on every later query. CSV is an exchange format, not a storage format.',
    },
    {
      id: 'concept-json-lines',
      type: 'concept',
      title: 'JSON Lines vs multi-line JSON',
      body: 'Spark’s JSON reader expects **JSON Lines** (also called NDJSON) by default: **one complete JSON object per line**. Every line break is a record boundary, so Spark can split a large file across many tasks. That makes it the common format for event exports and warehouse loads.\n\nOne big pretty-printed document, or a top-level JSON array, is **multi-line JSON**. Read multi-line JSON with the default and you get a single `_corrupt_record` column. Set `multiLine`: `.option("multiLine", "true")`, or `multiLine => true` in `read_files`. The cost: one task parses each whole file.',
      takeaways: [
        'Default JSON = one object per line.',
        'Pretty-printed or array-wrapped JSON → `multiLine` = true.',
        'Nested objects arrive as structs and arrays, which is fine for bronze.',
      ],
    },
    {
      id: 'tf-directory',
      type: 'truefalse',
      statement:
        '`spark.read.format("json").load("/Volumes/main/raw/landing/orders/")` reads only the first file it finds in the directory.',
      answer: false,
      explanation:
        'A **directory path reads every file in the directory** into one DataFrame, with no wildcard needed. A file path reads one file; a glob such as `*.json` reads a matching subset. All files in the directory should share the format.',
    },
    {
      id: 'mcq-csv-direct',
      type: 'mcq',
      question:
        'An engineer runs this query on a CSV file whose first line is `order_id,customer,amount`:\n\n`SELECT * FROM csv.<path in backticks>`\n\nThe result has columns `_c0`, `_c1`, `_c2`, and the first row contains the text `order_id`, `customer`, `amount`. What is the best way to get correctly named columns in SQL?',
      options: [
        { id: 'a', text: 'Use `read_files(<path>, format => \'csv\', header => true)` instead of the prefix syntax.' },
        { id: 'b', text: 'Add `WITH HEADER` after the backticked path.' },
        { id: 'c', text: 'Switch the prefix to `json.` so Spark detects the header.' },
        { id: 'd', text: 'Run `REFRESH TABLE` so the header is re-read.' },
      ],
      correct: ['a'],
      optionFeedback: {
        a: 'Correct: `read_files` accepts format options as named arguments, including `header`.',
        b: 'There is no `WITH HEADER` clause; the prefix syntax accepts no options at all.',
        c: 'The file is CSV; reading it as JSON would produce corrupt records, not named columns.',
        d: '`REFRESH TABLE` invalidates cached data and metadata; it does not change how a file is parsed.',
      },
      explanation:
        'Querying a file with a format prefix (`csv.`, `json.`, `parquet.` + backticked path) takes **no options**, and the CSV reader’s `header` option defaults to false. So the header line becomes data and columns are named `_c0`, `_c1`…. **`read_files`** takes options as named arguments (`format => \'csv\', header => true`). In Python, `spark.read.option("header", "true")` does the same.',
      examObjective:
        'Enable and detail data ingestion patterns, including batch, streaming, and incremental loading, and import data from sources such as local files, Lakeflow Connect standard connectors, and Lakeflow Connect managed connectors.',
    },
    {
      id: 'mcq-delta-guarantees',
      type: 'mcq',
      question:
        'A team needs a table built from CSV files in a volume. Requirements: it must support `MERGE` corrections, time travel for audits, and keep working after the landing files are cleaned up. Which statement meets them?',
      options: [
        { id: 'a', text: '`CREATE TABLE t USING CSV OPTIONS (header \'true\') LOCATION \'/Volumes/…\'`' },
        { id: 'b', text: '`CREATE TABLE t AS SELECT * FROM read_files(\'/Volumes/…\', format => \'csv\', header => true)`' },
        { id: 'c', text: '`CREATE TEMPORARY VIEW t AS SELECT * FROM read_files(\'/Volumes/…\', format => \'csv\')`' },
        { id: 'd', text: '`SELECT * FROM csv.<path in backticks>` saved as a query' },
      ],
      correct: ['b'],
      optionFeedback: {
        a: '`USING CSV` registers a non-Delta external table over the files: no MERGE, no time travel, and the table breaks when the files are deleted. (Volumes also hold files, not tables, so a volume is the wrong location anyway.)',
        b: 'Correct: CTAS copies the data into a Delta table, which supports MERGE and time travel and no longer depends on the source files.',
        c: 'A temporary view stores no data and disappears with the session.',
        d: 'A saved query re-reads the raw files each time and offers none of Delta’s features.',
      },
      explanation:
        '**CTAS** (`CREATE TABLE … AS SELECT`) over `read_files` **copies** the rows into a **Delta** table, by default a Unity Catalog managed table. The Delta copy gives ACID writes, `MERGE` and time travel, independent of the source files. `CREATE TABLE … USING CSV … LOCATION` only registers the files as a **non-Delta** external table, with none of those Delta guarantees.',
      examObjective:
        'Enable and detail data ingestion patterns, including batch, streaming, and incremental loading, and import data from sources such as local files, Lakeflow Connect standard connectors, and Lakeflow Connect managed connectors.',
    },
    {
      id: 'flash-prefixes',
      type: 'flashcard',
      front: 'Name the SQL format prefixes for querying files directly, and the one that loads unstructured files.',
      back: '`csv`, `json`, `parquet`, `delta`, `avro`, `orc`, `text`, `binaryFile`, followed by the path in **backticks**. `binaryFile` returns one row per file (path, modificationTime, length, content) for images, PDFs and other unstructured data.',
    },
    {
      id: 'recap',
      type: 'recap',
      title: 'You can now read any file Databricks can reach',
      points: [
        '`spark.read.format().option().load()`; CSV defaults: no header, all STRING.',
        'File path → one file; directory → all files; globs select a subset.',
        'Format prefix + backticked path queries files with no table, and no options.',
        '`read_files` = SQL reader with options, typed inference, `_rescued_data`.',
        'CTAS from files → Delta snapshot; `USING CSV … LOCATION` → non-Delta external table.',
        '`_metadata` gives the source file per row; select `_metadata` explicitly.',
        'Parquet: columnar, typed, compressed. CSV: text, untyped. JSON default = JSON Lines.',
      ],
      closing: 'A CTAS reloads everything each time. Next: **COPY INTO**, the SQL command that loads only the files it hasn’t seen. 📄',
    },
  ],
}
