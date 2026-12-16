import type { Lesson } from '@/types/content'

/**
 * Lesson: COPY INTO for incremental file loading.
 * Maps to exam Section 2 (use COPY INTO to incrementally load files from
 * cloud object storage into Unity Catalog–governed tables).
 *
 * v2: added FORMAT_OPTIONS vs COPY_OPTIONS, FILES/PATTERN, force, VALIDATE,
 * the schemaless placeholder table, SELECT transforms, source access, and the
 * current Databricks recommendation (streaming tables / Auto Loader). The old
 * "thousands vs millions of files" rule is no longer in the docs.
 */
export const copyIntoLesson: Lesson = {
  id: 'copy-into',
  title: 'COPY INTO: incremental loading in plain SQL',
  summary:
    'One SQL command that loads only the files it has not seen before: its clauses, its options, how to force or preview a load, and when to use something else.',
  status: 'complete',
  cards: [
    {
      id: 'hook',
      type: 'scenario',
      eyebrow: 'Why this matters',
      title: 'The double-load disaster',
      body: 'A partner drops order files into a landing folder every week. Your loader reads *the whole folder* each Sunday and appends it to the table. Three weeks in, every early order exists **three times**, and revenue dashboards are triple-counting.\n\nYou needed a loader that **remembers which files it already ingested**.',
      atWork:
        'Duplicate rows after a re-run are the classic symptom of a non-idempotent loader.',
    },
    {
      id: 'concept-copyinto',
      type: 'concept',
      title: 'What COPY INTO does',
      body: '`COPY INTO` is a SQL command that loads files into a Delta table and records **every file it has loaded**. The source is cloud object storage (S3, ADLS, GCS) or a Unity Catalog volume.\n\nRun `COPY INTO` again tomorrow and it loads only the *new* files. Run the command twice by accident and the second run loads **nothing**. That property is **idempotency**, and it makes the command safe to schedule and retry.',
      takeaways: [
        'SQL-native incremental file loading into Delta.',
        '**Idempotent**: already-loaded files are skipped.',
        'Runs anywhere SQL runs: a SQL warehouse, a notebook, a job task.',
      ],
    },
    {
      id: 'example-copyinto',
      type: 'example',
      title: 'The command, annotated',
      intro: 'A weekly load of partner CSVs from a volume:',
      code: {
        language: 'sql',
        content:
          "COPY INTO main.bronze.orders                 -- target Delta table\nFROM '/Volumes/main/raw/landing/orders/'     -- source directory\nFILEFORMAT = CSV                              -- CSV | JSON | PARQUET | AVRO | ORC | TEXT | BINARYFILE\nFORMAT_OPTIONS ('header' = 'true',            -- how to PARSE the files\n                'inferSchema' = 'true')\nCOPY_OPTIONS ('mergeSchema' = 'true');        -- how the COMMAND behaves",
      },
      explanation:
        '`FILEFORMAT` is required. The output reports how many files and rows were loaded; a re-run with no new files reports zero.',
    },
    {
      id: 'concept-options',
      type: 'concept',
      title: 'FORMAT_OPTIONS vs COPY_OPTIONS',
      body: 'The two option lists are easy to mix up, and the exam tests exactly that difference.\n\n**`FORMAT_OPTIONS`** tells the **file reader** how to parse: `header`, `inferSchema`, `delimiter`, `multiLine`, and `mergeSchema` across the source files. The available options are the ones `spark.read` accepts for that file format.\n\n**`COPY_OPTIONS`** tells the **command** how to behave. `mergeSchema` = true lets new columns in the files **evolve the target table’s schema** instead of failing the load. `force` = true disables idempotency.',
      takeaways: [
        'Parsing → `FORMAT_OPTIONS`.',
        'Target schema evolution and reload behavior → `COPY_OPTIONS`.',
        'Without `COPY_OPTIONS (\'mergeSchema\' = \'true\')`, a new column in the files fails the load (schema enforcement).',
      ],
    },
    {
      id: 'concept-files-pattern',
      type: 'concept',
      title: 'Choosing files: FILES and PATTERN',
      body: 'By default `COPY INTO` considers every file under the `FROM` path. Two optional clauses narrow the selection:\n\n• **`FILES = (\'f1.csv\', \'f2.csv\')`**: an explicit list of file names, up to **1,000**.\n• **`PATTERN = \'2026-12-*/*.csv\'`**: a glob matched under the source path.\n\nYou can use `FILES` or `PATTERN`, **not both**. Either way, files already loaded are still skipped.',
      takeaways: [
        '`FILES` = explicit list (≤ 1,000). `PATTERN` = glob.',
        'Never combine `FILES` and `PATTERN`.',
      ],
    },
    {
      id: 'concept-force',
      type: 'concept',
      title: 'force: turning idempotency off on purpose',
      body: '**`COPY_OPTIONS (\'force\' = \'true\')`** loads every matching file **whether or not it was loaded before**. The default is false.\n\nUse `force` deliberately, for example after truncating the target to reload a corrected history. Leave `force` in a scheduled job and every run re-appends every file: the double-load disaster, by configuration.',
      takeaways: [
        '`force` default = false (skip loaded files).',
        '`force` = true → reload everything → duplicates unless the target was emptied.',
      ],
    },
    {
      id: 'concept-validate',
      type: 'concept',
      title: 'VALIDATE: a dry run',
      body: '**`VALIDATE`** (or `VALIDATE ALL`, or `VALIDATE 100 ROWS`), placed after `FILEFORMAT`, checks the files **without writing anything**. `VALIDATE` parses the files, checks the schema against the target, and reports problems.\n\nRun `VALIDATE` before the first load of a new feed, or after a partner announces a format change, to learn whether the real load will fail.',
      takeaways: ['`VALIDATE` parses and checks, writes nothing.'],
    },
    {
      id: 'concept-schemaless',
      type: 'concept',
      title: 'Let COPY INTO define the table',
      body: 'You need not write out the column list before the first load. Create an **empty placeholder table** with no columns, and let the first `COPY INTO` infer and set the schema:\n\n`CREATE TABLE IF NOT EXISTS main.bronze.orders;`\n\nfollowed by `COPY INTO` with `FORMAT_OPTIONS (\'inferSchema\' = \'true\')` and `COPY_OPTIONS (\'mergeSchema\' = \'true\')`. Until that first load runs, the empty table works only as a `COPY INTO` target; `INSERT` or `MERGE` into it is not supported.',
      takeaways: [
        'Schemaless `CREATE TABLE IF NOT EXISTS t;` + `mergeSchema` = schema from the files.',
        '`mergeSchema` must be in `COPY_OPTIONS` for the first load to set the schema.',
      ],
    },
    {
      id: 'example-select',
      type: 'example',
      title: 'Transforming while loading',
      intro: '`FROM` also accepts a `SELECT` over the source path: cast types, pick columns, and record ingest metadata.',
      code: {
        language: 'sql',
        content:
          "COPY INTO main.bronze.orders\nFROM (\n  SELECT\n    CAST(order_id AS BIGINT)  AS order_id,\n    customer,\n    CAST(amount AS DOUBLE)    AS amount,\n    _metadata.file_name       AS source_file,\n    current_timestamp()       AS ingested_at\n  FROM '/Volumes/main/raw/landing/orders/'\n)\nFILEFORMAT = CSV\nPATTERN = '*.csv'\nFORMAT_OPTIONS ('header' = 'true');",
      },
      explanation:
        'Keep transformations light here: casts and metadata columns. Cleaning and business rules belong in the bronze → silver step.',
    },
    {
      id: 'concept-access',
      type: 'concept',
      title: 'What COPY INTO needs to reach the files',
      body: 'The source must be reachable through Unity Catalog, in one of two ways:\n• a **volume** path (`/Volumes/…`), where you hold `READ VOLUME`;\n• a cloud URI (`s3://…`, `abfss://…`, `gs://…`) under an **external location**, where you hold `READ FILES`.\nYou also need `MODIFY` on the target table, plus `USE CATALOG` / `USE SCHEMA` on the way down.\n\nThe record of loaded files is kept **with the target table**. Point the same command at a *different* table and every file is new to that table.',
      takeaways: [
        'Source: volume (`READ VOLUME`) or external location (`READ FILES`).',
        'Target: `MODIFY` on the table.',
        'Load tracking is per target table.',
      ],
    },
    {
      id: 'mistake-rerun',
      type: 'mistake',
      title: 'The re-run fear',
      myth: '“Our COPY INTO job ran twice last night, so we must have duplicate data now.”',
      reality:
        '`COPY INTO` tracks loaded files as state on the **target table**. The second run found no new files and loaded zero rows. Re-runs and job retries are safe by design, unless someone set `\'force\' = \'true\'`.',
    },
    {
      id: 'concept-when',
      type: 'concept',
      title: 'When COPY INTO is the right tool',
      body: '`COPY INTO` fits when the source is **files**, the team wants **plain SQL**, and loads run **on a schedule** (a nightly Lakeflow Jobs task, say) over a directory of manageable size.\n\nEvery run must work out which files are new, which gets slow as a directory grows very large. Current Databricks guidance:\n• **very large numbers of files** → **Auto Loader**;\n• SQL users who want a more scalable, robust file ingest → a **streaming table**, which runs Auto Loader underneath: `CREATE OR REFRESH STREAMING TABLE … AS SELECT * FROM STREAM read_files(…)`.\nOlder material and many exam questions say “thousands of files → COPY INTO, millions → Auto Loader”. The direction is right, though the docs no longer give numbers.',
      takeaways: [
        'Scheduled, SQL-first, moderate file counts → COPY INTO.',
        'Huge file counts, continuous arrival, schema drift → Auto Loader.',
        'SQL users wanting the scalable option → streaming tables.',
      ],
    },
    {
      id: 'tf-force',
      type: 'truefalse',
      statement:
        'Adding `COPY_OPTIONS (\'force\' = \'true\')` to a scheduled COPY INTO job makes it skip files that were already loaded.',
      answer: false,
      explanation:
        '`force` = true does the opposite: it **disables idempotency**, so every matching file is loaded again on each run, creating duplicates. The default (`force` = false) makes `COPY INTO` skip already-loaded files.',
    },
    {
      id: 'mcq-copyinto',
      type: 'mcq',
      question:
        'A team receives a few hundred Parquet files per day in ADLS and wants a simple, SQL-based, scheduled load into a Unity Catalog table. Re-running the load must never duplicate rows. Which approach fits best?',
      options: [
        { id: 'a', text: 'CREATE OR REPLACE TABLE AS SELECT over the whole folder every night.' },
        { id: 'b', text: 'COPY INTO the target table on a nightly schedule.' },
        { id: 'c', text: 'A Python notebook that lists the folder and appends everything it finds.' },
        { id: 'd', text: 'Manually upload each file through the UI.' },
      ],
      correct: ['b'],
      optionFeedback: {
        a: 'CTAS rebuilds the table from every file each night: a full reload, not incremental, and the cost grows with history.',
        b: 'Correct: incremental, idempotent, SQL-native, and schedulable.',
        c: 'Appending everything it finds re-loads old files on every run, which is exactly how duplicates happen.',
        d: 'Hundreds of files per day rules out manual uploads.',
      },
      explanation:
        '`COPY INTO` loads files from cloud storage into a Delta table and **skips files it has already loaded**, so re-runs never duplicate data. Moderate daily file volume, SQL, a schedule and idempotency: the textbook `COPY INTO` case.',
      examObjective:
        'Use the COPY INTO command to incrementally load files from cloud object storage (ADLS/S3/GCS) into Unity Catalog–governed tables.',
    },
    {
      id: 'mcq-mergeschema',
      type: 'mcq',
      question:
        'This nightly load started failing after the partner added a `discount` column to their CSV files:\n\n`COPY INTO main.bronze.orders FROM \'/Volumes/main/raw/landing/orders/\' FILEFORMAT = CSV FORMAT_OPTIONS (\'header\' = \'true\', \'inferSchema\' = \'true\')`\n\nThe team wants the table to gain the new column automatically. What should they change?',
      options: [
        { id: 'a', text: 'Add `\'mergeSchema\' = \'true\'` to `FORMAT_OPTIONS`.' },
        { id: 'b', text: 'Add `COPY_OPTIONS (\'mergeSchema\' = \'true\')`.' },
        { id: 'c', text: 'Add `COPY_OPTIONS (\'force\' = \'true\')`.' },
        { id: 'd', text: 'Add `VALIDATE ALL` after `FILEFORMAT`.' },
      ],
      correct: ['b'],
      optionFeedback: {
        a: '`mergeSchema` in `FORMAT_OPTIONS` only merges schemas *across the source files* while reading; it does not change the target table.',
        b: 'Correct: `mergeSchema` in `COPY_OPTIONS` lets new source columns evolve the target table’s schema.',
        c: '`force` reloads already-loaded files; it does nothing about the schema and would create duplicates.',
        d: '`VALIDATE` only checks the files without writing; the load would still not happen.',
      },
      explanation:
        'Delta enforces the target schema, so a file with an extra column fails the load. **`COPY_OPTIONS (\'mergeSchema\' = \'true\')`** tells `COPY INTO` to add the new column to the target table. `FORMAT_OPTIONS` controls only how files are parsed; `force` controls reloading; `VALIDATE` is a dry run.',
      examObjective:
        'Use the COPY INTO command to incrementally load files from cloud object storage (ADLS/S3/GCS) into Unity Catalog–governed tables.',
    },
    {
      id: 'flash-copyinto',
      type: 'flashcard',
      front: 'Why is it safe to run the same COPY INTO command twice, and which option removes that safety?',
      back: '`COPY INTO` records which files were already loaded into that target table and **skips those files** (idempotent). `COPY_OPTIONS (\'force\' = \'true\')` disables the skipping and reloads every file.',
    },
    {
      id: 'recap',
      type: 'recap',
      title: 'You now own the simplest incremental loader',
      points: [
        'COPY INTO = SQL incremental loading from cloud storage or a volume into Delta.',
        '`COPY INTO` remembers loaded files per target table → re-runs are harmless.',
        '`FORMAT_OPTIONS` parse the files; `COPY_OPTIONS` (`mergeSchema`, `force`) control the command.',
        '`FILES` (≤ 1,000) or `PATTERN` (glob), never both; `VALIDATE` writes nothing.',
        'Schemaless placeholder table + `mergeSchema` = schema from the first load.',
        'Very large file counts → Auto Loader; SQL users → streaming tables.',
      ],
      closing: 'Auto Loader is built on Spark’s streaming engine. Next: **Structured Streaming** itself, in one lesson. 🌊',
    },
  ],
}
