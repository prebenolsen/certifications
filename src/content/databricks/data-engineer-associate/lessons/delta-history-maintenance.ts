import type { Lesson } from '@/types/content'

/**
 * Lesson: Delta tables over time — versions, DESCRIBE HISTORY/DETAIL, time
 * travel, RESTORE, retention, VACUUM, OPTIMIZE/ZORDER, deletion vectors, and
 * the less common statements (CONVERT TO DELTA, FSCK, REORG, GENERATE).
 * Maps to exam Section 1 (core components: Delta Lake).
 *
 * Added in the v2 rebuild. Facts: research/verify-ingestion-delta-pipelines.md
 * §1, §4, §5, plus docs checks for CONVERT TO DELTA, FSCK, REORG and GENERATE
 * recorded in that file under "Added by platform author".
 */
export const deltaHistoryMaintenanceLesson: Lesson = {
  id: 'delta-history-maintenance',
  title: 'Delta tables over time: history, time travel & maintenance',
  summary:
    'How a Delta table keeps its old versions, how to query and restore those versions, and how VACUUM, OPTIMIZE and ZORDER maintain the table’s files.',
  status: 'complete',
  cards: [
    {
      id: 'hook',
      type: 'scenario',
      eyebrow: 'Why this matters',
      title: 'A bad overwrite, and 40,000 tiny files',
      body: 'Two problems are waiting on Monday morning.\n\nProblem one: a Friday job overwrote `sales.orders` with a half-empty extract, and nobody noticed until the Monday dashboard.\n\nProblem two: a streaming job has been appending every minute for a month. The table now holds 40,000 tiny files, and a query that once took 5 seconds takes 3 minutes.\n\nDelta Lake has a command for each problem. `RESTORE` brings back the version from before the overwrite, and `OPTIMIZE` combines the tiny files into larger ones. Both commands depend on how a Delta table changes **over time**: every write creates a new version, and the files of older versions stay in storage.',
      atWork:
        'The exam expects you to know `RESTORE`, `VACUUM` and `OPTIMIZE`. The same commands help when a production table contains bad data or becomes slow.',
    },
    {
      id: 'concept-versions',
      type: 'concept',
      title: 'Every write creates a new table version',
      body: 'Each successful write adds one numbered commit to `_delta_log`: version 0, 1, 2, and so on. `INSERT`, `UPDATE`, `MERGE`, `DELETE`, overwrites and schema changes all create a version. So does `OPTIMIZE`. A commit lists the Parquet files **added** to the table and the files **removed** from it.\n\nA removed file is not deleted from storage. An `UPDATE`, for example, writes new files that contain the changed rows and marks the old files as removed. The old files keep earlier versions readable, but they also take up storage. `VACUUM`, a cleanup command covered later in this lesson, deletes them.\n\nDelta also writes a **checkpoint** from time to time: a Parquet file that summarizes the log so far. Readers start from the latest checkpoint instead of reading every commit since version 0.',
      takeaways: [
        'One commit creates one version and lists the files added and removed.',
        'Removed files stay in storage until `VACUUM` deletes them.',
      ],
    },
    {
      id: 'example-history',
      type: 'example',
      title: 'DESCRIBE HISTORY and DESCRIBE DETAIL',
      intro: '`DESCRIBE HISTORY` lists the table’s past versions. `DESCRIBE DETAIL` describes the table as it is now:',
      code: {
        language: 'sql',
        content:
          "DESCRIBE HISTORY sales.orders;          -- newest version first\nDESCRIBE HISTORY sales.orders LIMIT 5;\n-- version | timestamp | userName | operation | operationParameters\n--         | readVersion | operationMetrics (rows / files written)\n\nDESCRIBE DETAIL sales.orders;\n-- one row: format, location, numFiles, sizeInBytes,\n--          partitionColumns, clusteringColumns, properties",
      },
      explanation:
        '`DESCRIBE HISTORY` is the audit trail: who ran which operation, when, and how many rows and files the operation touched (`operationMetrics`). `DESCRIBE DETAIL` helps you spot a small-file problem: a very high `numFiles` combined with a modest `sizeInBytes` means that the average file is small.',
    },
    {
      id: 'concept-time-travel',
      type: 'concept',
      title: 'Time travel: query an earlier version by number or timestamp',
      body: 'A query can read the table **as of an earlier version**. There are two ways to say which version:\n\n• `VERSION AS OF 12`: a version number from `DESCRIBE HISTORY`.\n• `TIMESTAMP AS OF \'2026-07-01 08:00:00\'`: the latest version committed at or before that time. Any timestamp expression works, such as `current_timestamp() - INTERVAL 1 HOUR`.\n\nThe version number can also be written as part of the table name: `orders@v12`. In PySpark, use the read option `versionAsOf` or `timestampAsOf`.\n\nTime travel is useful for comparing today’s data with yesterday’s, reproducing last month’s report, or finding out what a bad job changed.',
      takeaways: [
        'The two time-travel clauses are `VERSION AS OF` and `TIMESTAMP AS OF`. `table@v12` is shorthand for a version number.',
        'Querying an old version does not change the table.',
      ],
    },
    {
      id: 'example-time-travel',
      type: 'example',
      title: 'Querying and restoring an earlier version',
      intro: '`SELECT` reads an earlier version. `RESTORE`, explained on the next card, brings that version back. Both accept a version number or a timestamp:',
      code: {
        language: 'sql',
        content:
          "SELECT * FROM sales.orders VERSION AS OF 12;\nSELECT * FROM sales.orders TIMESTAMP AS OF '2026-07-01';\nSELECT * FROM sales.orders@v12;                        -- shorthand\n\n-- Rows from version 12 that are now missing or different\nSELECT * FROM sales.orders VERSION AS OF 12\nEXCEPT\nSELECT * FROM sales.orders;\n\nRESTORE TABLE sales.orders TO VERSION AS OF 12;\nRESTORE TABLE sales.orders TO TIMESTAMP AS OF current_timestamp() - INTERVAL 1 HOUR;",
      },
      explanation:
        'In PySpark, the first query is `spark.read.option("versionAsOf", 12).table("sales.orders")`. `RESTORE` needs the `MODIFY` privilege on the table, and Unity Catalog requires `SELECT` together with `MODIFY`.',
    },
    {
      id: 'concept-restore',
      type: 'concept',
      title: 'RESTORE makes an old version current again',
      body: '`RESTORE TABLE t TO VERSION AS OF n` (or `TO TIMESTAMP AS OF …`) makes an old version current again. `RESTORE` does not erase history, because it writes a **new** version with the same contents as version *n*.\n\nFor example, a table is at version 15 and you restore it to version 12. The table is now at version 16, and version 16 contains the same data as version 12. Versions 13–15 stay in the history, so the restore itself can be undone.\n\nTo repair the Friday overwrite, find the last good version in `DESCRIBE HISTORY` and restore the table to that version. Nothing has to be reloaded from the source system, because the old files are still in storage.',
      takeaways: [
        '`RESTORE` writes a new version that has the contents of an old one.',
        '`RESTORE` keeps the full history, so a restore can be undone with another `RESTORE`.',
      ],
    },
    {
      id: 'mcq-syntax',
      type: 'mcq',
      question:
        'A bad `MERGE` ran against `finance.ledger` about 40 minutes ago. Which statement returns the table to its state from one hour ago?',
      options: [
        { id: 'a', text: '`ROLLBACK TABLE finance.ledger TO current_timestamp() - INTERVAL 1 HOUR`' },
        { id: 'b', text: '`RESTORE TABLE finance.ledger TO TIMESTAMP AS OF current_timestamp() - INTERVAL 1 HOUR`' },
        { id: 'c', text: '`SELECT * FROM finance.ledger AS OF HOUR -1`' },
        { id: 'd', text: '`UNDO TABLE finance.ledger VERSION -1`' },
      ],
      correct: ['b'],
      optionFeedback: {
        a: 'There is no `ROLLBACK TABLE` statement for Delta history; the command is `RESTORE`.',
        b: '`RESTORE TABLE … TO TIMESTAMP AS OF <expression>` restores the version current at that time.',
        c: 'Not valid syntax, and a `SELECT` would only read the old state, not restore it.',
        d: 'There is no `UNDO` statement; versions are named with `VERSION AS OF n`.',
      },
      explanation:
        'Delta names a past state with `VERSION AS OF <number>` or `TIMESTAMP AS OF <timestamp expression>`. Used in a `SELECT`, either clause only reads the past state. Used in `RESTORE TABLE … TO`, either clause makes the past state current again by writing a new version. One hour ago is before the bad `MERGE`, so restoring to that time removes its changes.',
      examObjective:
        'Understand the core components of the Databricks Data Intelligence Platform, such as its architecture, Delta Lake, and Unity Catalog.',
    },
    {
      id: 'concept-retention',
      type: 'concept',
      title: 'How far back you can go: two retention settings',
      body: 'Time travel needs two things: the **log entries** that describe an old version, and the **data files** that the version points to. Each has its own retention setting, stored as a table property:\n\n• `delta.logRetentionDuration`: how long the table history is kept. The default is **30 days**.\n• `delta.deletedFileRetentionDuration`: how long a removed data file is kept before `VACUUM` may delete the file. The default is **7 days**.\n\nThe shorter period decides, so time travel reaches back about **7 days** by default. Once `VACUUM` deletes old data files, the versions that need those files cannot be read or restored, even if `DESCRIBE HISTORY` still lists them.\n\nFrom Databricks Runtime 18.0 (the Runtime is the software installed on Databricks compute), queries older than the file retention period are blocked even if `VACUUM` has not run.',
      takeaways: [
        'The default retention is 30 days for the log and 7 days for removed data files.',
        'By default, time travel reaches back about 7 days, because `VACUUM` deletes older files.',
        'For a longer window, raise `delta.deletedFileRetentionDuration`. The log retention must be at least as long.',
      ],
    },
    {
      id: 'concept-vacuum',
      type: 'concept',
      title: 'VACUUM: deleting files the table no longer uses',
      body: '`VACUUM` permanently deletes data files that were **removed from the table** longer ago than the retention period (default **7 days**). `VACUUM` also deletes files in the table directory that Delta does not track, but it never touches `_delta_log`.\n\nThere are two reasons to run `VACUUM`: storage cost and compliance. Personal data removed with `DELETE` is still present in the old files until `VACUUM` deletes those files.\n\nA safety check blocks `VACUUM` with a retention period below 7 days. A long-running job may have written files that are not committed yet, and a long-running query may still be reading old files. If `VACUUM` deletes those files, the job or the query breaks. To turn the safety check off, set `spark.databricks.delta.retentionDurationCheck.enabled` to `false`.',
      takeaways: [
        '`VACUUM` deletes data files that were removed from the table more than 7 days ago (default).',
        'After `VACUUM`, versions older than the retention period can no longer be queried or restored.',
        'A retention period below 7 days requires turning off a safety check, which is rarely a good idea.',
      ],
    },
    {
      id: 'example-vacuum',
      type: 'example',
      title: 'Previewing and running VACUUM',
      intro: 'Preview the deletion first, then run it:',
      code: {
        language: 'sql',
        content:
          "VACUUM sales.orders DRY RUN;    -- lists files it would delete (up to 1,000)\nVACUUM sales.orders;            -- deletes them; default retention is 7 days\nVACUUM sales.orders LITE;       -- finds the files in the log instead of listing the directory\n\n-- Keep removed files for 30 days instead of 7\nALTER TABLE sales.orders\nSET TBLPROPERTIES ('delta.deletedFileRetentionDuration' = '30 days');\n\n-- Older syntax: retention for one run, in hours (7 days x 24 = 168)\nVACUUM sales.orders RETAIN 168 HOURS;",
      },
      explanation:
        '`RETAIN n HOURS` appears in older code and study material. From Databricks Runtime 18.0 (12.2 LTS for Unity Catalog managed tables), the table property controls retention instead.\n\n**Predictive optimization** is a Databricks feature that runs `VACUUM` and `OPTIMIZE` automatically on Unity Catalog **managed tables** (tables whose files Databricks manages). Predictive optimization is on by default, and Module 6 covers it in detail. You mainly run these commands yourself on **external tables**, whose files you manage. The next lesson compares the two table types.',
    },
    {
      id: 'tf-vacuum',
      type: 'truefalse',
      statement:
        'The table `orders` is overwritten every night. After running `VACUUM orders RETAIN 168 HOURS`, you can still query the version written 20 days ago, because the transaction log keeps 30 days of history.',
      answer: false,
      explanation:
        'Time travel needs the old version’s **data files**, not only its log entry. `VACUUM` deleted the data files that were removed from the table more than 168 hours (7 days) ago, and the nightly overwrite replaced the 20-day-old files 19 days ago. The log may still list the version, but the query fails. The file retention period limits time travel, not the 30-day log retention.',
    },
    {
      id: 'concept-small-files',
      type: 'concept',
      title: 'The small-file problem: many tiny files make queries slow',
      body: 'Every write adds files. Frequent small writes, such as a streaming job that writes every minute or many small `MERGE` statements, add many **small** files.\n\nA query has to open every file it reads, and opening a file has a fixed cost: a storage request, a Parquet footer to read, and a task to schedule. Reading ten thousand 1 MB files is therefore much slower than reading ten 1 GB files that hold the same data.\n\n`OPTIMIZE` solves the problem by **rewriting** many small files into fewer large ones. The rewrite is a normal commit, so running queries are not disturbed. The small files that were replaced stay in storage until `VACUUM` deletes them.',
      takeaways: [
        'Many small files make reads slow, because each file has a fixed cost to open.',
        '`OPTIMIZE` combines small files, and `VACUUM` later deletes the files that were replaced.',
      ],
    },
    {
      id: 'concept-optimize',
      type: 'concept',
      title: 'OPTIMIZE: combining small files into large ones',
      body: '`OPTIMIZE` rewrites small files into larger files of similar size. The technique is called **bin-packing**. Databricks chooses the target file size from the table size: 256 MB for tables under about 2.5 TB, rising to **1 GB** for tables over 10 TB. Older material often gives 1 GB as a fixed target.\n\n`OPTIMIZE` is **idempotent**: running `OPTIMIZE` a second time on unchanged data has no effect. On a partitioned table, a filter on the partition column limits the work to some partitions: `OPTIMIZE orders WHERE order_date >= \'2026-07-01\'`.\n\n`OPTIMIZE` usually runs as a separate scheduled job, and once a day is a common starting point. On managed tables, predictive optimization can run `OPTIMIZE` instead.',
      takeaways: [
        '`OPTIMIZE` compacts small files into large ones (bin-packing).',
        '`OPTIMIZE` changes the file layout only. Query results stay the same.',
      ],
    },
    {
      id: 'concept-zorder',
      type: 'concept',
      title: 'ZORDER BY: storing similar rows together so queries skip files',
      body: 'Delta stores the minimum and maximum value of each column for every file (by default, for the first 32 columns). A query with `WHERE customer_id = 42` skips every file whose range cannot contain 42. Skipping files this way is called **data skipping**. If `customer_id` values are scattered, almost every file’s range includes 42 and nothing is skipped.\n\n`OPTIMIZE t ZORDER BY (customer_id)` compacts files **and** places rows with similar values in the same files. Each file then covers a narrow range, so queries skip more files.\n\n• Choose **high-cardinality** columns (many distinct values) that queries filter on, such as IDs and timestamps.\n• Use few columns, because each extra column makes ZORDER less effective.\n\nZORDER cannot be combined with **liquid clustering**, the newer layout method that Databricks recommends for new tables. Module 6 covers liquid clustering.',
      takeaways: [
        'ZORDER groups rows by the columns you filter on, which improves data skipping.',
        'Use ZORDER on a few high-cardinality columns that queries often filter on.',
      ],
    },
    {
      id: 'mcq-zorder',
      type: 'mcq',
      question:
        'Queries on a 3 TB Delta table almost always filter on `device_id` (millions of distinct values). `DESCRIBE DETAIL` shows 180,000 files. The table does not use liquid clustering. Which command best improves read performance?',
      options: [
        { id: 'a', text: '`VACUUM telemetry RETAIN 0 HOURS`' },
        { id: 'b', text: '`OPTIMIZE telemetry ZORDER BY (device_id)`' },
        { id: 'c', text: '`OPTIMIZE telemetry ZORDER BY (country, device_type, firmware, region, model)`' },
        { id: 'd', text: '`RESTORE TABLE telemetry TO VERSION AS OF 0`' },
      ],
      correct: ['b'],
      optionFeedback: {
        a: '`VACUUM` deletes old files the table no longer uses; it does not compact current files. Retaining 0 hours also needs the safety check turned off and breaks time travel.',
        b: 'Compacts the small files and stores rows with similar `device_id` values together, so queries can skip files.',
        c: 'None of the five columns is the one queries filter on, most have few distinct values, and each extra column weakens ZORDER.',
        d: 'Restoring an old version changes the data, not the layout, and loses every change made since that version.',
      },
      explanation:
        '`OPTIMIZE` compacts the 180,000 small files into fewer large ones. `ZORDER BY (device_id)` also places similar `device_id` values in the same files, so the minimum and maximum values stored per file let Delta skip most files. ZORDER works best on a few **high-cardinality** columns that queries often filter on. ZORDER cannot be used on tables with liquid clustering.',
      examObjective:
        'Understand the core components of the Databricks Data Intelligence Platform, such as its architecture, Delta Lake, and Unity Catalog.',
    },
    {
      id: 'concept-deletion-vectors',
      type: 'concept',
      title: 'Deletion vectors: marking rows as deleted without rewriting files',
      body: 'Without deletion vectors, deleting one row from a 1 GB file means rewriting the whole file. A **deletion vector** is a small file that records which rows of a data file are deleted, for example rows 17 and 4,021. Readers skip those rows. `DELETE`, `UPDATE` and `MERGE` become much faster, because the data file is not rewritten immediately.\n\nThe deleted rows are hidden, but their data is still in the original file. The data leaves the table’s current files when `OPTIMIZE`, auto compaction (compaction that runs right after a write) or `REORG TABLE … APPLY (PURGE)` rewrites the file. `VACUUM` then deletes the old file.\n\nA workspace setting controls whether new Delta tables use deletion vectors automatically. The default for that setting varies by region.',
    },
    {
      id: 'concept-other-commands',
      type: 'concept',
      title: 'Four less common Delta statements',
      body: '• `CONVERT TO DELTA legacy.sales_parquet` converts an existing **Parquet** table to Delta **in place**. The statement creates a `_delta_log` for the existing files without copying the data. If you give a path instead of a table name, and the data is partitioned, add `PARTITIONED BY (...)`.\n• `FSCK REPAIR TABLE t` removes log entries for data files that **no longer exist** because they were deleted outside Delta. Queries then stop failing on the missing files. `DRY RUN` previews the result.\n• `REORG TABLE t APPLY (PURGE)` rewrites files to remove **soft-deleted** data: rows marked by deletion vectors and columns removed with `DROP COLUMN`. Run `VACUUM` afterwards to delete the old files.\n• `GENERATE symlink_format_manifest FOR TABLE t` writes manifest files, which list the table’s data files. External engines such as Presto and Athena can use the manifests to read the table.',
      takeaways: [
        '`CONVERT TO DELTA` turns a Parquet table into a Delta table in place.',
        '`FSCK REPAIR TABLE` fixes a log that points to missing files. `REORG … APPLY (PURGE)` removes soft-deleted data from the files.',
        '`GENERATE` writes manifests so that external engines can read the table.',
      ],
    },
    {
      id: 'mcq-commands',
      type: 'mcq',
      question:
        'Someone deleted several Parquet files directly from a Delta table’s storage folder with a cloud CLI. Queries now fail with file-not-found errors. Which statement makes the table readable again?',
      options: [
        { id: 'a', text: '`CONVERT TO DELTA` on the table path' },
        { id: 'b', text: '`FSCK REPAIR TABLE` on the table' },
        { id: 'c', text: '`VACUUM` on the table' },
        { id: 'd', text: '`GENERATE symlink_format_manifest FOR TABLE` on the table' },
      ],
      correct: ['b'],
      optionFeedback: {
        a: 'The table is already Delta; CONVERT TO DELTA turns a Parquet table into a Delta table.',
        b: 'FSCK REPAIR TABLE removes log references to data files that can no longer be found, so reads stop failing.',
        c: 'VACUUM deletes unreferenced files; the problem here is referenced files that are missing.',
        d: 'GENERATE writes manifests for external engines; it does not repair the log.',
      },
      explanation:
        '`FSCK REPAIR TABLE` repairs a Delta table whose transaction log points to data files that were deleted outside Delta. The rows in those files are lost, but the table can be queried again. Run the statement with `DRY RUN` first to see what will be removed.',
      examObjective:
        'Understand the core components of the Databricks Data Intelligence Platform, such as its architecture, Delta Lake, and Unity Catalog.',
    },
    {
      id: 'flash-retention',
      type: 'flashcard',
      front: 'How long does Delta keep log history and removed data files by default, and which of the two limits time travel?',
      back: 'Log history (`delta.logRetentionDuration`): **30 days**. Removed data files (`delta.deletedFileRetentionDuration`): **7 days**. The **7-day file retention** limits time travel, because `VACUUM` deletes the files that old versions need.',
    },
    {
      id: 'recap',
      type: 'recap',
      title: 'You now know how a Delta table changes and how to maintain it',
      points: [
        'Every write creates a new version. Replaced files stay in storage until `VACUUM`.',
        '`DESCRIBE HISTORY` shows who changed the table, when and how. `DESCRIBE DETAIL` shows location, `numFiles` and size.',
        '`VERSION AS OF` and `TIMESTAMP AS OF` query an old version. `RESTORE` makes an old version current by writing a new one.',
        'Log history is kept for 30 days and removed data files for 7 days, so time travel reaches back about 7 days by default.',
        '`VACUUM` deletes files the table stopped using more than 7 days ago. `DRY RUN` previews, and a safety check blocks shorter periods.',
        '`OPTIMIZE` compacts small files. `ZORDER BY` also groups rows by high-cardinality filter columns, but not on tables with liquid clustering.',
        'Deletion vectors mark rows as deleted. `REORG … APPLY (PURGE)` and then `VACUUM` remove the data physically.',
        '`CONVERT TO DELTA` converts Parquet in place, `FSCK REPAIR TABLE` handles missing files, and `GENERATE` writes manifests.',
      ],
      closing:
        'Next: **Unity Catalog’s object model**, which shows how every table, file and credential is named and organized. 🗂️',
    },
  ],
}
