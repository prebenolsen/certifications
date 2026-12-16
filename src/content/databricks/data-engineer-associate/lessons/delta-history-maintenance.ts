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
    'Versions, DESCRIBE HISTORY, time travel and RESTORE, VACUUM and retention, OPTIMIZE and ZORDER — and the small-file problem behind them.',
  status: 'complete',
  cards: [
    {
      id: 'hook',
      type: 'scenario',
      eyebrow: 'Why this matters',
      title: 'Monday morning, two problems',
      body: 'Problem one: a Friday job overwrote `sales.orders` with a half-empty extract, and nobody noticed until the Monday dashboard.\n\nProblem two: a streaming job has been appending every minute for a month. The table holds 40,000 tiny files, and a query that once took 5 seconds now takes 3 minutes.\n\nBoth problems have a one-line answer in Delta Lake. Both answers depend on what happens to a Delta table **over time**: every write leaves a version, and every version leaves files behind.',
      atWork:
        'The exam treats `RESTORE`, `VACUUM` and `OPTIMIZE` as must-know commands, and so does every on-call rota.',
    },
    {
      id: 'concept-versions',
      type: 'concept',
      title: 'Every write is a version',
      body: 'Each successful write appends one numbered commit to `_delta_log`: version 0, 1, 2… Writes include `INSERT`, `UPDATE`, `MERGE`, `DELETE`, overwrite, schema change, even `OPTIMIZE`. A commit lists the Parquet files **added** to the table and the files **removed** from it.\n\n"Removed" is the key word: the old files are not deleted. An `UPDATE` writes new files with the changed rows and marks the old files as no longer current, but those files stay in storage. Keeping the old files makes old versions readable, and makes storage grow until something cleans up.\n\nDelta also writes a periodic **checkpoint** (a Parquet summary of the log), so readers do not replay every commit.',
      takeaways: [
        'One commit = one version, listing files added and removed.',
        'Removed files stay in storage until VACUUM.',
      ],
    },
    {
      id: 'example-history',
      type: 'example',
      title: 'DESCRIBE HISTORY and DESCRIBE DETAIL',
      intro: '`DESCRIBE HISTORY` shows the table’s past; `DESCRIBE DETAIL` shows its present:',
      code: {
        language: 'sql',
        content:
          "DESCRIBE HISTORY sales.orders;          -- newest version first\nDESCRIBE HISTORY sales.orders LIMIT 5;\n-- version | timestamp | userName | operation | operationParameters\n--         | readVersion | operationMetrics (rows / files written)\n\nDESCRIBE DETAIL sales.orders;\n-- one row: format, location, numFiles, sizeInBytes,\n--          partitionColumns, clusteringColumns, properties",
      },
      explanation:
        '`DESCRIBE HISTORY` is the audit trail: who ran which operation when, and how many rows and files it touched (`operationMetrics`). `DESCRIBE DETAIL` gives facts about the current snapshot. `DESCRIBE DETAIL` is how you spot a small-file problem: a huge `numFiles` against a modest `sizeInBytes`.',
    },
    {
      id: 'concept-time-travel',
      type: 'concept',
      title: 'Time travel: exactly two ways to name the past',
      body: 'A query can read the table **as of an earlier version**, named in one of exactly two ways:\n\n• `VERSION AS OF 12` — a version number from `DESCRIBE HISTORY`.\n• `TIMESTAMP AS OF \'2026-07-01 08:00:00\'` — the latest version committed at or before that time. Any timestamp expression works, such as `current_timestamp() - INTERVAL 1 HOUR`.\n\nA shorthand goes in the table name: `orders@v12`. In PySpark, use a read option: `versionAsOf` or `timestampAsOf`.\n\nUses: compare today with yesterday, reproduce last month’s report, find out what a bad job changed.',
      takeaways: [
        'Past versions are named only with `VERSION AS OF` and `TIMESTAMP AS OF` (plus the `@v` shorthand).',
        'Reading an old version changes nothing.',
      ],
    },
    {
      id: 'example-time-travel',
      type: 'example',
      title: 'Reading and restoring the past',
      intro: 'The same two forms, version and timestamp, appear in both `SELECT` and `RESTORE`:',
      code: {
        language: 'sql',
        content:
          "SELECT * FROM sales.orders VERSION AS OF 12;\nSELECT * FROM sales.orders TIMESTAMP AS OF '2026-07-01';\nSELECT * FROM sales.orders@v12;                        -- shorthand\n\n-- What did the bad job change?\nSELECT * FROM sales.orders VERSION AS OF 12\nEXCEPT\nSELECT * FROM sales.orders;\n\nRESTORE TABLE sales.orders TO VERSION AS OF 12;\nRESTORE TABLE sales.orders TO TIMESTAMP AS OF current_timestamp() - INTERVAL 1 HOUR;",
      },
      explanation:
        'Python equivalent: `spark.read.option("versionAsOf", 12).table("sales.orders")`. `RESTORE` needs the `MODIFY` privilege on the table.',
    },
    {
      id: 'concept-restore',
      type: 'concept',
      title: 'RESTORE rolls forward to the past',
      body: '`RESTORE TABLE t TO VERSION AS OF n` (or `TO TIMESTAMP AS OF …`) makes an old version current again. `RESTORE` does not erase history; it writes a **new** version whose contents equal version *n*. Restore a table at version 15 to version 12, and it is now at version 16. Versions 13–15 stay in the history, so the restore itself can be undone.\n\nFor the Friday overwrite: find the last good version in `DESCRIBE HISTORY` and `RESTORE` to it. Done in seconds, with no reload from source.',
      takeaways: [
        'RESTORE = a new commit that recreates an old version.',
        'History stays intact; a restore can be restored away.',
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
        'Delta time travel names a past state in exactly two ways: `VERSION AS OF <n>` and `TIMESTAMP AS OF <timestamp expression>`. `SELECT … VERSION|TIMESTAMP AS OF` reads that past state; `RESTORE TABLE … TO VERSION|TIMESTAMP AS OF` makes that state current again by writing a new version.',
      examObjective:
        'Understand the core components of the Databricks Data Intelligence Platform, such as its architecture, Delta Lake, and Unity Catalog.',
    },
    {
      id: 'concept-retention',
      type: 'concept',
      title: 'How far back you can go: two retention settings',
      body: 'Time travel needs two things: the **log entries** describing an old version, and the **data files** that version points to. Log entries and data files each have their own retention property:\n\n• `delta.logRetentionDuration` — how long history stays in the log. Default **30 days**.\n• `delta.deletedFileRetentionDuration` — how long removed data files must be kept before `VACUUM` may delete them. Default **7 days**.\n\nThe data files are the real limit. Once `VACUUM` deletes the old data files, older versions cannot be read or restored, even if `DESCRIBE HISTORY` still lists them. Recent runtimes and Unity Catalog managed tables refuse time travel beyond the file retention period outright. So the practical window is about **7 days** by default, not 30.',
      takeaways: [
        'Log history: 30 days. Removed data files: 7 days.',
        'Effective time-travel window ≈ file retention (7 days), because VACUUM removes the files.',
        'Need a longer window? Raise `deletedFileRetentionDuration` (and the log retention with it).',
      ],
    },
    {
      id: 'concept-vacuum',
      type: 'concept',
      title: 'VACUUM: deleting the files nobody points to',
      body: '`VACUUM` permanently deletes data files that are **no longer referenced** by the current version and are older than the retention threshold (default **7 days**). `VACUUM` also removes stray files in the table directory that Delta does not manage, but never touches `_delta_log`.\n\nWhy run `VACUUM`: storage cost, and compliance. Personal data removed with `DELETE` is not physically gone until the old files are vacuumed.\n\nThe safety check: asking for less than 7 days of retention (`RETAIN 0 HOURS`) fails unless you set `spark.databricks.delta.retentionDurationCheck.enabled = false`. A long-running reader or writer may still need those files, and vacuuming them can break that reader or writer and corrupt in-flight work.',
      takeaways: [
        'VACUUM deletes unreferenced files older than the threshold; default 7 days.',
        'After VACUUM, time travel to older versions fails.',
        'A threshold below 7 days requires disabling a safety check — rarely a good idea.',
      ],
    },
    {
      id: 'example-vacuum',
      type: 'example',
      title: 'VACUUM, carefully',
      intro: 'Preview first, then delete:',
      code: {
        language: 'sql',
        content:
          "VACUUM sales.orders DRY RUN;              -- lists files it would delete (up to 1,000)\nVACUUM sales.orders;                      -- default threshold: 7 days\nVACUUM sales.orders RETAIN 168 HOURS;     -- same thing, explicit (7 × 24)\nVACUUM sales.orders RETAIN 720 HOURS;     -- keep 30 days of files\n\nVACUUM sales.orders LITE;                 -- newer runtimes: uses the log, no full directory listing",
      },
      explanation:
        'Retention in `VACUUM` is given in **hours**. On Unity Catalog managed tables with **predictive optimization** (on by default), Databricks runs `VACUUM` and `OPTIMIZE` for you; manual runs matter most for external tables.',
    },
    {
      id: 'tf-vacuum',
      type: 'truefalse',
      statement:
        'After running `VACUUM orders RETAIN 168 HOURS`, you can still query `orders VERSION AS OF` a version written 20 days ago, because the transaction log keeps 30 days of history.',
      answer: false,
      explanation:
        'Time travel needs the old version’s **data files**, and `VACUUM` just deleted every unreferenced file older than 168 hours (7 days). The log may still list the 20-day-old version, but its files are gone, so the query fails. The effective time-travel window is the file retention period, not the 30-day log retention.',
    },
    {
      id: 'concept-small-files',
      type: 'concept',
      title: 'The small-file problem',
      body: 'Every write adds files. Frequent small writes (streaming micro-batches, hourly appends, many small `MERGE`s) add many **small** files. Reading a table means opening every file, and each open has fixed overhead: a storage request, a Parquet footer to parse, a task to schedule. Ten thousand 1 MB files read far slower than ten 1 GB files holding the same data.\n\nDelta’s fix is to **rewrite** small files into fewer large ones: `OPTIMIZE`. The rewrite is just another commit, so readers are never disturbed. The replaced small files become old-version files that a later `VACUUM` removes.',
      takeaways: [
        'Many small files → slow reads (per-file overhead).',
        'OPTIMIZE compacts; VACUUM later deletes the replaced files.',
      ],
    },
    {
      id: 'concept-optimize',
      type: 'concept',
      title: 'OPTIMIZE: bin-packing',
      body: '`OPTIMIZE table` rewrites small files into larger, evenly sized ones (**bin-packing**). The target size is tuned to the table: about 256 MB for smaller tables, growing toward **1 GB** for very large ones (older material just says "1 GB").\n\n`OPTIMIZE` is **idempotent**: a second run in a row does nothing. `OPTIMIZE t WHERE <partition-column predicate>` limits the work to part of a partitioned table. `OPTIMIZE` is usually scheduled as a separate job (daily is a common start), or left to predictive optimization on managed tables.',
      takeaways: [
        'OPTIMIZE = compact small files into large ones.',
        'OPTIMIZE is idempotent; data and results stay unchanged, only the layout changes.',
      ],
    },
    {
      id: 'concept-zorder',
      type: 'concept',
      title: 'ZORDER BY: co-locating rows for data skipping',
      body: 'Delta keeps min/max statistics per column for every file. A query with `WHERE customer_id = 42` skips any file whose range cannot contain 42: **data skipping**. But if `customer_id` values are scattered across files, every file’s range covers 42 and nothing is skipped.\n\n`OPTIMIZE t ZORDER BY (customer_id)` compacts **and** sorts rows so similar values land in the same files, making ranges narrow and skipping effective.\n\n• Choose **high-cardinality** columns that appear in filters (IDs, timestamps), not low-cardinality ones like `country`.\n• Use few columns: effectiveness drops with each one added; about four is the practical limit.\n• ZORDER is **not compatible with liquid clustering**. That newer layout can change its keys without rewriting the table, and Databricks now recommends it for new tables (module 6).',
      takeaways: [
        'ZORDER = cluster rows by filter columns → better data skipping.',
        'ZORDER by high-cardinality, frequently filtered columns, at most about 4 columns.',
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
        a: 'VACUUM deletes unreferenced old files; it does not compact current files. Retaining 0 hours also needs the safety check disabled and breaks time travel.',
        b: 'Compacts the small files and co-locates rows by the high-cardinality filter column, so data skipping works.',
        c: 'Five mostly low-cardinality columns, none of them the filter column: weak co-location and little skipping.',
        d: 'Restoring an old version changes the data, not the layout, and loses every change made since that version.',
      },
      explanation:
        '`OPTIMIZE` fixes the small-file problem by bin-packing. `ZORDER BY` also co-locates rows by the columns queries filter on, so per-file min/max statistics let Delta skip files. Pick **high-cardinality**, frequently filtered columns and keep the list short. ZORDER does not apply to tables with liquid clustering.',
      examObjective:
        'Understand the core components of the Databricks Data Intelligence Platform, such as its architecture, Delta Lake, and Unity Catalog.',
    },
    {
      id: 'concept-deletion-vectors',
      type: 'concept',
      title: 'Deletion vectors: delete now, rewrite later',
      body: 'Without deletion vectors, deleting one row from a 1 GB file means rewriting the whole file. **Deletion vectors** instead record "rows 17 and 4,021 of this file are deleted" in a small side file, and readers skip those rows. `DELETE`, `UPDATE` and `MERGE` become much faster.\n\nThe deleted rows are only *logically* gone. The bytes stay in the original file until `OPTIMIZE`, auto compaction or `REORG TABLE … APPLY (PURGE)` rewrites it. `VACUUM` then removes the old file. Most workspaces enable deletion vectors for new tables automatically.',
    },
    {
      id: 'concept-other-commands',
      type: 'concept',
      title: 'Four less common Delta statements',
      body: '• `CONVERT TO DELTA legacy.sales_parquet` — converts an existing **Parquet** table to Delta **in place**. Name the Parquet table by table name, or by `parquet.` plus a back-quoted path. The statement builds a `_delta_log` over the existing files without copying data. Partitioned paths need `PARTITIONED BY (...)`.\n• `FSCK REPAIR TABLE t` — removes log entries pointing to data files that **no longer exist** because they were deleted outside Delta. Queries then stop failing on missing files. `DRY RUN` previews the removals.\n• `REORG TABLE t APPLY (PURGE)` — rewrites files to physically drop **soft-deleted** data: rows behind deletion vectors, columns removed with `DROP COLUMN`. Follow with `VACUUM` to remove the old files.\n• `GENERATE symlink_format_manifest FOR TABLE t` — writes manifest files so older external engines (Presto, Athena) can read the table. Legacy interoperability.',
      takeaways: [
        'Parquet → Delta in place: CONVERT TO DELTA.',
        'Missing files: FSCK REPAIR TABLE. Purge soft deletes: REORG … APPLY (PURGE).',
        'Manifests for other engines: GENERATE.',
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
        '`FSCK REPAIR TABLE` repairs a Delta table whose transaction log references data files removed outside Delta. The rows in those files are lost, but the table becomes queryable again. Run `DRY RUN` first to see what will be removed.',
      examObjective:
        'Understand the core components of the Databricks Data Intelligence Platform, such as its architecture, Delta Lake, and Unity Catalog.',
    },
    {
      id: 'flash-retention',
      type: 'flashcard',
      front: 'Default retention for Delta log history vs removed data files — and which one limits time travel after VACUUM?',
      back: 'Log history (`delta.logRetentionDuration`): **30 days**. Removed data files (`delta.deletedFileRetentionDuration`, VACUUM’s default threshold): **7 days**. The **7-day file retention** is the practical limit, because VACUUM deletes the files old versions need.',
    },
    {
      id: 'recap',
      type: 'recap',
      title: 'You now manage a Delta table over time',
      points: [
        'Every write = a new version; replaced files stay until VACUUM.',
        '`DESCRIBE HISTORY` = who/what/when per version; `DESCRIBE DETAIL` = location, `numFiles`, size.',
        'Time travel: `VERSION AS OF` / `TIMESTAMP AS OF` (and `@v`); `RESTORE` writes a new version.',
        'Log history is kept 30 days, removed data files 7 days → VACUUM caps time travel at ~7 days.',
        'VACUUM: unreferenced files older than the threshold; `DRY RUN`, `RETAIN n HOURS`, safety check below 7 days.',
        'OPTIMIZE compacts small files; ZORDER co-locates high-cardinality filter columns (not with liquid clustering).',
        'Deletion vectors defer rewrites; REORG … APPLY (PURGE) makes deletes physical.',
        'CONVERT TO DELTA (Parquet in place), FSCK REPAIR TABLE (missing files), GENERATE (manifests).',
      ],
      closing:
        'Delta governs a table’s past. Next: **Unity Catalog’s object model**, which governs where every table, file and credential lives. 🗂️',
    },
  ],
}
