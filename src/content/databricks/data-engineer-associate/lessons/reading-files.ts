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
  title: 'Reading files: formats, paths and first tables',
  summary:
    'How to read files with spark.read, SQL format prefixes and read_files, how to turn files into a Delta table, and why Parquet beats CSV.',
  status: 'complete',
  cards: [
    {
      id: 'hook',
      type: 'scenario',
      eyebrow: 'Why this matters',
      title: '300 JSON files that someone wants as a table',
      body: 'A partner has dropped 300 JSON files into `/Volumes/main/raw/landing/orders/`. Before any pipeline exists, a colleague asks what the files contain and whether they can become a table today.\n\nThe answer takes three skills: **read** the files with Spark or SQL, **look** at the rows without creating anything, and **turn** the rows into a governed Delta table. The ingestion tools later in this module (`COPY INTO`, Auto Loader, streaming tables) automate the same work for files that keep arriving.',
      atWork:
        'Exam questions often show a short read command with a path, a format and an option, and ask what the command returns.',
    },
    {
      id: 'concept-spark-read',
      type: 'concept',
      title: 'spark.read: format, options and path',
      body: 'In PySpark, every file read has the same form and returns a DataFrame:\n`spark.read.format(<format>).option(<key>, <value>).load(<path>)`\nCommon formats also have a shortcut, such as `spark.read.csv(path, header=True)`, `spark.read.json(path)` or `spark.read.parquet(path)`.\n\nThe available options depend on the format. Two options matter most for CSV:\n• `header`: the default is **false**, so the first line is read as data.\n• `inferSchema`: the default is **false**, so every column is a STRING. Setting `inferSchema` to true makes Spark read the data one extra time to work out the types.\n\nFor a production load, give the schema yourself, such as `.schema("id INT, amount DOUBLE, ts TIMESTAMP")`. Spark then skips inference, so the read is faster and the types never change unexpectedly.',
      takeaways: [
        '`format`, `option` and `load` describe the read; the result is a DataFrame.',
        'By default, CSV is read with no header row and with every column as STRING.',
        'In production, an explicit schema is better than inference.',
      ],
    },
    {
      id: 'concept-file-vs-dir',
      type: 'concept',
      title: 'Reading one file or a whole directory',
      body: 'The path decides how much is read:\n• A **file path** reads that one file.\n• A **directory path** reads **every file in the directory** into one DataFrame. No wildcard is needed.\n• A **glob** (a path with wildcards) reads only the matching files, such as `/landing/orders/*.json` or `/landing/orders/2026-12-*/`.\n\nReading a directory is the normal case, because most sources deliver many files over time. All files in the directory should have the same format, so give each data feed its own folder.',
      takeaways: [
        'A file path reads one file. A directory path reads all files in that directory.',
        'Globs (`*`, `?`, `[ab]`) select a subset of the files.',
        'Keep one feed, in one format, per folder.',
      ],
    },
    {
      id: 'example-spark-read',
      type: 'example',
      title: 'Reading files in PySpark',
      code: {
        language: 'python',
        content:
          '# One CSV file, header row, types inferred (extra pass over the data)\ncustomers = (spark.read.format("csv")\n        .option("header", "true")\n        .option("inferSchema", "true")\n        .load("/Volumes/main/raw/landing/customers/2026-12-01.csv"))\n\n# Every JSON file in the directory, with an explicit schema (no inference)\nall_orders = (spark.read\n        .schema("order_id BIGINT, customer STRING, amount DOUBLE, ts TIMESTAMP")\n        .json("/Volumes/main/raw/landing/orders/"))\n\n# Only December files, plus the source file name for traceability\ndec = (spark.read.json("/Volumes/main/raw/landing/orders/*-12-*.json")\n        .select("*", "_metadata.file_name"))',
      },
      explanation:
        'All three reads are lazy: Spark processes the rows only when an action runs, such as `display()` or a write. `_metadata` is a hidden column available on every file read. A later card in this lesson covers `_metadata`.',
    },
    {
      id: 'concept-query-direct',
      type: 'concept',
      title: 'Querying files directly in SQL',
      body: 'SQL can query a file or directory **without creating a table**. Write the format as a prefix, then the path in **backticks** (not quotes). The prefixes are `csv`, `json`, `parquet`, `delta`, `avro`, `orc`, `text` and `binaryFile`.\n\nTwo prefixes work differently from the rest:\n• `text` returns one row per line, in a single column called `value`. Use `text` to inspect raw or malformed files.\n• `binaryFile` returns one row per file, with `path`, `modificationTime`, `length`, and the raw bytes in `content`. Use `binaryFile` to load **unstructured** files such as images and PDFs.\n\nA prefix query uses the reader’s default settings. The defaults work well for Parquet, Delta and JSON, which carry their own column names. They work badly for CSV: the columns are named `_c0`, `_c1` and so on, and the header row is returned as data.',
      takeaways: [
        'A format prefix plus a path in backticks queries files without a table.',
        '`text` returns one `value` column; `binaryFile` returns the bytes and details of each file.',
        'A prefix query ignores a CSV header, so use `read_files` for CSV.',
      ],
    },
    {
      id: 'example-query-direct',
      type: 'example',
      title: 'Format prefixes in SQL',
      code: {
        language: 'sql',
        content:
          "SELECT * FROM json.`/Volumes/main/raw/landing/orders/`;          -- whole directory\nSELECT * FROM parquet.`/Volumes/main/raw/exports/2026-12-01.parquet`;\nSELECT * FROM delta.`s3://lake/tables/orders`;                   -- Delta by path\nSELECT value FROM text.`/Volumes/main/raw/landing/orders/bad.json`;\nSELECT path, length FROM binaryFile.`/Volumes/main/raw/scans/`;\n\n-- CSV: default settings, so the header row is returned as data\nSELECT * FROM csv.`/Volumes/main/raw/landing/customers/`;     -- _c0, _c1, …",
      },
      explanation:
        'The path is in backticks, not single quotes, because SQL treats the path as an identifier, like a table name. If the data is already a table, use the table name (`main.sales.orders`) instead of a `delta.` path. Unity Catalog applies its permissions and records lineage through the table name.',
    },
    {
      id: 'concept-read-files',
      type: 'concept',
      title: 'read_files(): reading files in SQL with options',
      body: '`read_files` is a SQL function that reads the files under a path and returns a table you can `SELECT` from. Options are passed as **named arguments**, such as `format => \'csv\'`, `header => true`, `schema => \'…\'`, `schemaHints => \'id INT\'` or `multiLine => true`.\n\nWithout a given schema, `read_files` **detects the format** and **infers one schema across all files**, with real column types rather than only STRING. It also adds a `_rescued_data` column. That column keeps any values that don’t fit the schema, so the values are not lost.\n\n`read_files` supports JSON, CSV, XML, Parquet, Avro, ORC, text and binary files. In a streaming table you write `STREAM read_files(...)`. The same function then runs Auto Loader and reads only new files.',
      takeaways: [
        '`read_files` reads files in SQL and accepts format options.',
        '`read_files` infers column types by default and adds `_rescued_data`.',
        '`read_files` works on SQL warehouses and on Databricks Runtime 13.3 LTS and above.',
      ],
    },
    {
      id: 'concept-metadata',
      type: 'concept',
      title: 'The _metadata column: which file a row came from',
      body: 'Every file read offers a hidden column called `_metadata`. It is a struct with the fields `file_path`, `file_name`, `file_size`, `file_modification_time`, `file_block_start` and `file_block_length`. Because the column is hidden, `SELECT *` leaves it out. Select it by name: `SELECT *, _metadata.file_path AS source_file …`.\n\nA bronze table uses `_metadata` to store the source file next to every row, and `current_timestamp()` to store the load time. When a bad row turns up in silver, you can then trace it to the file it came from.',
      takeaways: [
        '`_metadata` is a hidden struct with the file’s path, name, size and modification time.',
        'Select `_metadata` by name, and store the source file in bronze so rows can be traced.',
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
          "CREATE OR REPLACE TABLE main.bronze.orders AS\nSELECT\n  *,\n  _metadata.file_path  AS source_file,\n  current_timestamp()  AS ingested_at\nFROM read_files(\n  '/Volumes/main/raw/landing/orders/',\n  format => 'json'\n);",
      },
      explanation:
        'The CTAS **copies the data once**. After that, the Delta table no longer depends on the files. Files that arrive later are not included, and running the statement again reads *every* file again. A CTAS therefore suits a one-off load, not a recurring feed. The next lessons cover `COPY INTO` and Auto Loader, which load only new files.',
    },
    {
      id: 'concept-using-csv',
      type: 'concept',
      title: 'USING CSV: a table that reads the files in place',
      body: 'SQL can also register existing files as a table without copying them: `CREATE TABLE … USING CSV OPTIONS (header \'true\') LOCATION \'s3://…\'`. The result is an **external, non-Delta table**. Unity Catalog stores only the path and the options, and every query reads the CSV files themselves.\n\nCreating the table is fast and needs no extra storage, but the table has none of Delta’s features: no ACID transactions, no time travel, no `MERGE`, `UPDATE` or `DELETE`, and no data skipping. Every query must parse the CSV text again. Spark may also cache the list of files, so new files can stay invisible until you run `REFRESH TABLE`.\n\nThe path must be covered by an external location on which you hold `CREATE EXTERNAL TABLE`.',
      takeaways: [
        '`USING CSV`, `USING JSON` or `USING PARQUET` with a `LOCATION` creates a non-Delta external table.',
        'A non-Delta table has none of Delta’s guarantees and reads the files on every query.',
        'For production use, load the files into a Delta table instead.',
      ],
    },
    {
      id: 'diagram-ctas-vs-using',
      type: 'diagram',
      title: 'CTAS from files vs a USING CSV table',
      spec: {
        kind: 'compare',
        left: {
          label: 'CTAS from read_files',
          sublabel: 'CREATE TABLE t AS SELECT * FROM read_files(...)',
          tone: 'good',
          items: [
            'Copies data into a **Delta** table (managed by default)',
            'ACID, time travel, MERGE, data skipping',
            'Copied once: later files are not included',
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
            'Reads the source files on every query',
            'Deleting the files deletes the table’s data',
          ],
        },
      },
      caption: 'If an exam question needs Delta features such as time travel or `MERGE`, copy the files into a Delta table. If the files must be queried where they are, choose the `USING` form.',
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
            'Plain text: usually larger files',
            'Every query parses every column',
            'Flat rows only, but readable by people and almost any tool',
          ],
        },
      },
      caption:
        'Delta tables store their data as Parquet. Converting CSV to Delta once makes every later query faster. Use CSV to exchange data between systems, not to store it for analytics.',
    },
    {
      id: 'concept-json-lines',
      type: 'concept',
      title: 'JSON Lines vs multi-line JSON',
      body: 'By default, Spark’s JSON reader expects **JSON Lines** (also called NDJSON): **one complete JSON object per line**. Each line is one record, so Spark can split a large file at line breaks and read the parts in parallel. Many event exports use JSON Lines for this reason.\n\nIn **multi-line JSON**, one object or array is spread over several lines, as in a pretty-printed document. With the default setting, Spark cannot parse such a file and returns the text in a single `_corrupt_record` column. Set `multiLine` to fix the read: `.option("multiLine", "true")` in PySpark, or `multiLine => true` in `read_files`. The cost is less parallelism, because one task must parse each whole file.',
      takeaways: [
        'By default, Spark expects one JSON object per line.',
        'JSON spread over several lines needs `multiLine` set to true.',
        'Nested objects are read as structs and arrays, which can be stored in bronze unchanged.',
      ],
    },
    {
      id: 'tf-directory',
      type: 'truefalse',
      statement:
        '`spark.read.format("json").load("/Volumes/main/raw/landing/orders/")` reads only the first file it finds in the directory.',
      answer: false,
      explanation:
        'A **directory path reads every file in the directory** into one DataFrame, with no wildcard needed. A file path reads one file, and a glob such as `*.json` reads the matching files. All files in the directory should have the same format.',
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
        b: '`WITH HEADER` is not valid SQL here.',
        c: 'The file is CSV; reading it as JSON would produce corrupt records, not named columns.',
        d: '`REFRESH TABLE` invalidates cached data and metadata; it does not change how a file is parsed.',
      },
      explanation:
        'A query with a format prefix (`csv.` plus a path in backticks) uses the reader’s default settings, and the CSV option `header` defaults to false. The header line is therefore read as data, and the columns are named `_c0`, `_c1` and so on. `read_files` accepts format options as named arguments (`format => \'csv\', header => true`). In Python, `spark.read.option("header", "true")` does the same.',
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
        a: '`USING CSV` registers a non-Delta external table over the files: no `MERGE`, no time travel, and no data once the files are deleted. A table’s `LOCATION` also cannot be inside a volume.',
        b: 'Correct: CTAS copies the data into a Delta table, which supports MERGE and time travel and no longer depends on the source files.',
        c: 'A temporary view stores no data, disappears with the session, and supports neither `MERGE` nor time travel.',
        d: 'A saved query reads the raw files each time, so it fails once the files are deleted. It also offers none of Delta’s features.',
      },
      explanation:
        '**CTAS** (`CREATE TABLE … AS SELECT`) over `read_files` **copies** the rows into a **Delta** table, by default a Unity Catalog managed table. The Delta table supports ACID writes, `MERGE` and time travel, and it no longer depends on the source files. `CREATE TABLE … USING CSV … LOCATION` only registers the files as a **non-Delta** external table, without those features.',
      examObjective:
        'Enable and detail data ingestion patterns, including batch, streaming, and incremental loading, and import data from sources such as local files, Lakeflow Connect standard connectors, and Lakeflow Connect managed connectors.',
    },
    {
      id: 'flash-prefixes',
      type: 'flashcard',
      front: 'Which SQL format prefixes can query files directly, and which of them loads unstructured files?',
      back: '`csv`, `json`, `parquet`, `delta`, `avro`, `orc`, `text` and `binaryFile`, each followed by the path in **backticks**. `binaryFile` loads unstructured files such as images and PDFs. It returns one row per file: path, modificationTime, length and content.',
    },
    {
      id: 'recap',
      type: 'recap',
      title: 'You can now read files and build a table from them',
      points: [
        '`spark.read.format().option().load()` reads files. CSV defaults to no header and all STRING columns.',
        'A file path reads one file, a directory path reads all files, and a glob reads the matching files.',
        'A format prefix plus a path in backticks queries files without a table, using default settings.',
        '`read_files` reads files in SQL with options, infers types and adds `_rescued_data`.',
        'CTAS from files copies the data once into Delta. `USING CSV … LOCATION` creates a non-Delta external table.',
        '`_metadata` shows the source file of each row, but only when you select it by name.',
        'Parquet is columnar, typed and compressed. CSV is untyped text. JSON is read as JSON Lines by default.',
      ],
      closing: 'A CTAS reloads every file each time it runs. Next: `COPY INTO`, the SQL command that loads only the files it has not loaded before. 📄',
    },
  ],
}
