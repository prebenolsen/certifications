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
  title: 'COPY INTO: incremental file loading in SQL',
  summary:
    'One SQL command that loads only the files it has not loaded before: its clauses and options, how to preview or force a load, and when to use another tool.',
  status: 'complete',
  cards: [
    {
      id: 'hook',
      type: 'scenario',
      eyebrow: 'Why this matters',
      title: 'A weekly load that duplicates old orders',
      body: 'A partner drops order files into a landing folder every week. Each Sunday, your job reads *the whole folder* and appends all the rows to a table. After three weeks, the first week’s orders exist **three times**, and the revenue dashboard counts them three times.\n\nThe job needs to **remember which files it already loaded** and skip them.',
      atWork:
        'When duplicate rows appear after a re-run, check first whether the load is idempotent, meaning that running it twice gives the same result as running it once.',
    },
    {
      id: 'concept-copyinto',
      type: 'concept',
      title: 'What COPY INTO does',
      body: '`COPY INTO` is a SQL command that loads files into a Delta table and records **every file it has loaded**. The files can be in cloud object storage (S3, ADLS, GCS) or in a Unity Catalog volume.\n\nIf you run `COPY INTO` again tomorrow, it loads only the *new* files. If you run the command twice by accident, the second run loads **nothing**. `COPY INTO` is therefore **idempotent**, which makes it safe to schedule and to retry.\n\nA file counts as loaded even if someone changes it afterwards. By default, `COPY INTO` does not pick up later changes to a file it already loaded.',
      takeaways: [
        '`COPY INTO` loads files into a Delta table incrementally, using only SQL.',
        '`COPY INTO` is **idempotent**: it skips files it already loaded, even if those files were modified later.',
        '`COPY INTO` runs on a SQL warehouse, in a notebook or as a job task.',
      ],
    },
    {
      id: 'example-copyinto',
      type: 'example',
      title: 'A COPY INTO command, clause by clause',
      intro: 'This command loads a partner’s weekly CSV files from a volume:',
      code: {
        language: 'sql',
        content:
          "COPY INTO main.bronze.orders                 -- target Delta table\nFROM '/Volumes/main/raw/landing/orders/'     -- source directory\nFILEFORMAT = CSV                              -- CSV | JSON | PARQUET | AVRO | ORC | TEXT | BINARYFILE\nFORMAT_OPTIONS ('header' = 'true',            -- how to PARSE the files\n                'inferSchema' = 'true')\nCOPY_OPTIONS ('mergeSchema' = 'true');        -- how the COMMAND behaves",
      },
      explanation:
        '`FILEFORMAT` is required; the two option lists are not. The command returns the number of rows it loaded. A second run with no new files returns zero.',
    },
    {
      id: 'concept-options',
      type: 'concept',
      title: 'FORMAT_OPTIONS vs COPY_OPTIONS',
      body: 'The exam tests the difference between the two option lists.\n\n`FORMAT_OPTIONS` tells the **file reader** how to parse the files. Examples are `header`, `inferSchema`, `delimiter` and `multiLine`. The options are the same ones that `spark.read` accepts for that file format.\n\n`COPY_OPTIONS` tells the **command** how to behave. There are two:\n• `mergeSchema`: when true, new columns in the files are **added to the target table** instead of failing the load.\n• `force`: when true, files are loaded even if they were loaded before.\n\n`mergeSchema` can also appear in `FORMAT_OPTIONS`, with a different meaning: there it combines the schemas of the source files while reading them.',
      takeaways: [
        '`FORMAT_OPTIONS` controls how files are parsed.',
        '`COPY_OPTIONS` controls schema changes in the target table and reloading of files.',
        'Without `COPY_OPTIONS (\'mergeSchema\' = \'true\')`, a new column in the files fails the load, because Delta enforces the table’s schema.',
      ],
    },
    {
      id: 'concept-files-pattern',
      type: 'concept',
      title: 'Choosing files with FILES or PATTERN',
      body: 'By default `COPY INTO` considers every file under the `FROM` path. Two optional clauses narrow the selection:\n\n• `FILES = (\'f1.csv\', \'f2.csv\')` gives an explicit list of up to **1,000** file names.\n• `PATTERN = \'2026-12-*/*.csv\'` gives a glob that is matched under the source path.\n\nA command can use `FILES` or `PATTERN`, but **not both**. With either clause, files that were already loaded are still skipped.',
      takeaways: [
        '`FILES` is an explicit list of at most 1,000 files. `PATTERN` is a glob.',
        '`FILES` and `PATTERN` cannot be combined.',
      ],
    },
    {
      id: 'concept-force',
      type: 'concept',
      title: 'force: loading files again on purpose',
      body: '`COPY_OPTIONS (\'force\' = \'true\')` loads every matching file **whether or not the file was loaded before**. The default is false.\n\nUse `force` for a deliberate reload. For example, the partner has corrected old files, so you empty the target table and load all files again. Do not leave `force` in a scheduled job: every run would append every file again and create duplicates.',
      takeaways: [
        '`force` is false by default, so files that were already loaded are skipped.',
        'With `force` set to true, all files are loaded again. Rows are duplicated unless the target table was emptied first.',
      ],
    },
    {
      id: 'concept-validate',
      type: 'concept',
      title: 'VALIDATE: checking files without loading them',
      body: '`VALIDATE` checks the files **without writing anything** to the table. Place it after `FILEFORMAT`. It checks that the files can be parsed, that their schema matches the target table, and that the rows satisfy the table’s constraints. `VALIDATE` or `VALIDATE ALL` checks all the data; `VALIDATE 100 ROWS` checks only 100 rows.\n\nRun `VALIDATE` before the first load of a new feed, or after a partner announces a format change. You then find problems before the real load fails.',
      takeaways: [
        '`VALIDATE` checks parsing, schema and constraints, and writes nothing.',
      ],
    },
    {
      id: 'concept-schemaless',
      type: 'concept',
      title: 'Letting COPY INTO define the table’s columns',
      body: '`COPY INTO` needs an existing target table, but that table does not need any columns yet. Create an **empty placeholder table**:\n\n`CREATE TABLE IF NOT EXISTS main.bronze.orders;`\n\nThen run `COPY INTO` with `FORMAT_OPTIONS (\'inferSchema\' = \'true\')` and `COPY_OPTIONS (\'mergeSchema\' = \'true\')`. The first load infers the columns from the files and adds them to the table.\n\nUntil the first load has run, only `COPY INTO` can write to the placeholder table. `INSERT` and `MERGE` are not supported.',
      takeaways: [
        'An empty table created without columns can get its schema from the first `COPY INTO`.',
        'The first load needs `mergeSchema` in `COPY_OPTIONS`, because it adds columns to the table.',
      ],
    },
    {
      id: 'example-select',
      type: 'example',
      title: 'Transforming while loading',
      intro: '`FROM` also accepts a `SELECT` over the source path. The `SELECT` can pick columns, cast types and add ingest metadata.',
      code: {
        language: 'sql',
        content:
          "COPY INTO main.bronze.orders\nFROM (\n  SELECT\n    CAST(order_id AS BIGINT)  AS order_id,\n    customer,\n    CAST(amount AS DOUBLE)    AS amount,\n    _metadata.file_name       AS source_file,\n    current_timestamp()       AS ingested_at\n  FROM '/Volumes/main/raw/landing/orders/'\n)\nFILEFORMAT = CSV\nPATTERN = '*.csv'\nFORMAT_OPTIONS ('header' = 'true');",
      },
      explanation:
        'Keep these transformations small, such as casts and metadata columns. Cleaning and business rules belong in the later step from bronze to silver.',
    },
    {
      id: 'concept-access',
      type: 'concept',
      title: 'Permissions COPY INTO needs',
      body: 'To read the source files, you need one of these:\n• for a **volume** path (`/Volumes/…`): `READ VOLUME` on the volume;\n• for a cloud path (`s3://…`, `abfss://…` or `gs://…`) covered by an **external location**: `READ FILES` on the external location.\n\nTo write to the target table, you need `MODIFY` and `SELECT` on the table. You also need `USE CATALOG` and `USE SCHEMA` on the catalog and schema that contain each object.',
      takeaways: [
        'Source: `READ VOLUME` on a volume, or `READ FILES` on an external location.',
        'Target: `MODIFY` and `SELECT` on the table.',
      ],
    },
    {
      id: 'mistake-rerun',
      type: 'mistake',
      title: '“Running COPY INTO twice creates duplicates”',
      myth: '“Our COPY INTO job ran twice last night, so we must have duplicate data now.”',
      reality:
        '`COPY INTO` keeps its record of loaded files **with the target table**. The second run found no new files and loaded zero rows. Re-runs and job retries are safe unless someone set `\'force\' = \'true\'`.\n\nThe record belongs to one target table. If the same command writes to a *different* table, every file is new to that table and is loaded.',
    },
    {
      id: 'concept-when',
      type: 'concept',
      title: 'When to use COPY INTO',
      body: '`COPY INTO` fits when the source is **files**, the team wants to write only **SQL**, and the load runs **on a schedule**, for example as a nightly Lakeflow job.\n\nEvery run must work out which files are new, and that gets slower as a directory grows very large. Databricks recommends other tools in two cases:\n• For directories with a **very large number of files**, use **Auto Loader**.\n• For SQL users who want a more scalable and robust load, use a **streaming table**, which runs Auto Loader underneath: `CREATE OR REFRESH STREAMING TABLE … AS SELECT * FROM STREAM read_files(…)`.\n\nOlder material and some exam questions say “thousands of files: `COPY INTO`; millions of files: Auto Loader”. The current docs no longer give numbers, but the advice points the same way.',
      takeaways: [
        'Scheduled loads in SQL with a moderate number of files: `COPY INTO`.',
        'Very many files, files that arrive continuously, or schemas that change often: Auto Loader.',
        'SQL users who need more scale: a streaming table.',
      ],
    },
    {
      id: 'tf-force',
      type: 'truefalse',
      statement:
        'Adding `COPY_OPTIONS (\'force\' = \'true\')` to a scheduled COPY INTO job makes it skip files that were already loaded.',
      answer: false,
      explanation:
        'Setting `force` to true does the opposite: `COPY INTO` loads every matching file again on each run, which creates duplicates. With the default, `force` = false, `COPY INTO` skips files that were already loaded.',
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
        a: '`CREATE OR REPLACE TABLE AS SELECT` rebuilds the table from every file each night. It creates no duplicates, but the cost grows with the full history.',
        b: 'Correct: `COPY INTO` uses plain SQL, can be scheduled, and loads only files it has not loaded before.',
        c: 'The notebook appends old files again on every run, so it creates duplicates.',
        d: 'Uploading hundreds of files by hand every day is not a scheduled load.',
      },
      explanation:
        '`COPY INTO` loads files from cloud storage into a Delta table and **skips files it has already loaded**, so a re-run never duplicates rows. It fits when the team wants SQL, the load runs on a schedule, and the number of files is moderate.',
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
        a: 'In `FORMAT_OPTIONS`, `mergeSchema` only combines the schemas *of the source files* while reading. It does not change the target table.',
        b: 'Correct: in `COPY_OPTIONS`, `mergeSchema` adds new source columns to the target table.',
        c: '`force` loads old files again, which creates duplicates. It does not change the table’s schema.',
        d: '`VALIDATE` checks the files without writing them, so nothing would be loaded.',
      },
      explanation:
        'Delta enforces the target table’s schema, so a file with an extra column fails the load. `COPY_OPTIONS (\'mergeSchema\' = \'true\')` tells `COPY INTO` to add the new column to the target table. `FORMAT_OPTIONS` controls only how files are read, `force` controls reloading, and `VALIDATE` checks files without loading them.',
      examObjective:
        'Use the COPY INTO command to incrementally load files from cloud object storage (ADLS/S3/GCS) into Unity Catalog–governed tables.',
    },
    {
      id: 'flash-copyinto',
      type: 'flashcard',
      front: 'Why is it safe to run the same COPY INTO command twice, and which option removes that safety?',
      back: '`COPY INTO` records which files were loaded into the target table and **skips those files** on the next run. `COPY_OPTIONS (\'force\' = \'true\')` removes that safety: every file is loaded again.',
    },
    {
      id: 'recap',
      type: 'recap',
      title: 'You can now load files incrementally with SQL',
      points: [
        '`COPY INTO` loads new files from cloud storage or a volume into a Delta table.',
        '`COPY INTO` records loaded files per target table, so re-runs create no duplicates.',
        '`FORMAT_OPTIONS` controls parsing; `COPY_OPTIONS` (`mergeSchema`, `force`) controls the command.',
        'Choose files with `FILES` (at most 1,000) or `PATTERN` (a glob), never both. `VALIDATE` writes nothing.',
        'An empty table without columns gets its schema from the first load when `mergeSchema` is on.',
        'For very large numbers of files use Auto Loader; SQL users can use a streaming table.',
      ],
      closing: 'Auto Loader is built on Spark’s streaming engine. Next: **Structured Streaming**, the engine itself. 🌊',
    },
  ],
}
