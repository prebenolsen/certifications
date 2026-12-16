import type { Lesson } from '@/types/content'

/**
 * Lesson: writing to Delta tables — append, full overwrite, replace a slice,
 * upsert with MERGE, UPDATE/DELETE, schema enforcement and evolution, and the
 * special column kinds (identity, generated, default) plus comments.
 * Maps to exam Section 3 (writing to new silver tables; reliable silver and
 * gold datasets) and underpins the CDC material in `pipelines-in-practice`.
 *
 * Verified (verify-ingestion-delta-pipelines.md §2–3, 2026-12-12): MERGE
 * syntax incl. WHEN NOT MATCHED BY SOURCE and WITH SCHEMA EVOLUTION, the
 * multiple-source-rows error, REPLACE WHERE / REPLACE USING, mergeSchema /
 * overwriteSchema, autoMerge conf now legacy. Identity/generated columns —
 * docs.databricks.com/aws/en/delta/generated-columns; column defaults —
 * sql-ref-syntax-ddl-alter-table-manage-column.
 */
export const deltaWritesMergeLesson: Lesson = {
  id: 'delta-writes-merge',
  title: 'Writing to Delta: append, overwrite, upsert',
  summary:
    'INSERT INTO vs INSERT OVERWRITE vs CREATE OR REPLACE, replacing a slice with REPLACE WHERE, MERGE for upserts and CDC, schema enforcement vs evolution, and identity, generated and default columns.',
  status: 'complete',
  cards: [
    {
      id: 'hook',
      type: 'scenario',
      eyebrow: 'Why this matters',
      title: 'Same data, four different intentions',
      body: 'Every write to a table answers one question: **what should happen to the rows already there?**\n\n• Keep the existing rows and add more → **append**.\n• Replace all the existing rows → **overwrite**.\n• Replace only one slice (yesterday) → **selective overwrite**.\n• Update the rows that changed, insert the new rows → **upsert**.\n\nPick the wrong intention and the job still succeeds, with doubled rows or vanished history. The exam tests these distinctions, usually by showing SQL and asking what the table contains afterwards.',
      atWork:
        'A re-run of a failed job is the moment the choice matters: an append run twice doubles the data; an overwrite or MERGE run twice gives the same result.',
    },
    {
      id: 'concept-insert-into',
      type: 'concept',
      title: 'INSERT INTO: append',
      body: '`INSERT INTO t SELECT …` or `INSERT INTO t VALUES (…)` **adds** rows; existing rows are untouched. Each statement commits one new table version.\n\nName the target columns when you can: `INSERT INTO t (id, name) VALUES (…)`. Without a column list, values map **by position**, and a column-count mismatch fails ("target has 3 columns but inserted data has 2"). Omitted columns get their default value or null; identity and generated columns are computed.\n\nAppending is **not idempotent**: run the same `INSERT` twice and the rows are there twice.',
      takeaways: [
        'INSERT INTO = append; one version per statement.',
        'Prefer an explicit column list over position.',
        'Re-running an INSERT INTO duplicates the data.',
      ],
    },
    {
      id: 'concept-insert-overwrite',
      type: 'concept',
      title: 'INSERT OVERWRITE: replace the rows, keep the table',
      body: '`INSERT OVERWRITE t SELECT …` **replaces all existing rows** with the query result, atomically. A table with 20 rows overwritten with 9 rows has **9** rows afterwards, not 29.\n\nEverything except the rows survives: the **schema**, constraints, properties, comments, grants and history. The old rows stay reachable by time travel until VACUUM removes their files.\n\nBecause the schema is kept, the new data must fit it. `INSERT OVERWRITE` cannot change column types or add columns.',
      takeaways: [
        'INSERT OVERWRITE = truncate + insert, in one atomic commit.',
        'INSERT OVERWRITE leaves the schema and table definition unchanged.',
        'Idempotent: running the same INSERT OVERWRITE twice gives the same table.',
      ],
    },
    {
      id: 'concept-create-replace',
      type: 'concept',
      title: 'CREATE OR REPLACE, CTAS, IF NOT EXISTS',
      body: '• **`CREATE TABLE t AS SELECT …`** (CTAS) creates a table whose schema is inferred from the query, filled with its result. CTAS **fails if `t` exists**.\n• **`CREATE OR REPLACE TABLE t …`** replaces the **definition and the data**: new columns, new types, new rows. On Delta it is a new version of the **same** table, so `DESCRIBE HISTORY` and time travel still show what came before. Replacing the table beats `DROP TABLE` + `CREATE TABLE`, which destroys the history and briefly leaves readers with no table.\n• **`CREATE TABLE IF NOT EXISTS t …`** does **nothing** if `t` exists, even if its schema differs from your statement.',
      takeaways: [
        'CTAS: new table from a query; errors if the table exists.',
        'CREATE OR REPLACE: new schema + data, history kept.',
        'IF NOT EXISTS: silent no-op when the table exists.',
      ],
    },
    {
      id: 'diagram-overwrite-replace',
      type: 'diagram',
      title: 'Two ways to "start fresh"',
      spec: {
        kind: 'compare',
        left: {
          label: 'INSERT OVERWRITE',
          sublabel: 'replace the rows',
          tone: 'accent',
          items: [
            'Schema, constraints, properties kept',
            'New data must match the existing schema',
            'Use for a routine full reload',
          ],
        },
        right: {
          label: 'CREATE OR REPLACE TABLE',
          sublabel: 'replace the table definition',
          tone: 'brand',
          items: [
            'Schema comes from the new statement',
            'Can change columns and types',
            'History kept, unlike DROP + CREATE',
          ],
        },
      },
      caption: 'Both are atomic and idempotent; they differ in whether the schema can change.',
    },
    {
      id: 'mcq-overwrite',
      type: 'mcq',
      question:
        'Delta table `silver.tasks` has 20 rows and columns `(id BIGINT, name STRING)`. A job runs `INSERT OVERWRITE silver.tasks SELECT id, name FROM staging.tasks`, where the query returns 9 rows. What is true afterwards?',
      options: [
        { id: 'a', text: 'The table has 29 rows.' },
        { id: 'b', text: 'The table has 9 rows, keeps its schema, and the 20 previous rows are still reachable with time travel.' },
        { id: 'c', text: 'The table was dropped and recreated, so its history starts again at version 0.' },
        { id: 'd', text: 'The command writes the 9 rows as files to a directory and leaves the table unchanged.' },
      ],
      correct: ['b'],
      optionFeedback: {
        a: '29 rows would be the result of `INSERT INTO`. Overwrite replaces the existing rows.',
        b: 'INSERT OVERWRITE replaces all rows atomically, keeps the table definition, and commits a new version, so earlier versions remain queryable until VACUUM.',
        c: 'Nothing is dropped. The overwrite is one more version in the same table’s history.',
        d: 'Writing files to a directory is what `INSERT OVERWRITE DIRECTORY` does: it exports query results.',
      },
      explanation:
        '`INSERT OVERWRITE <table>` truncates and inserts in one Delta commit. The row count becomes the query’s row count, the schema and properties stay, and the previous version remains available for time travel.',
      examObjective:
        'Implement data cleaning by reading bronze tables with PySpark/SQL, cleaning nulls, standardizing data types, and writing to new silver tables.',
    },
    {
      id: 'concept-dataframe-writes',
      type: 'concept',
      title: 'The same choices from a DataFrame',
      body: '`df.write.mode(…).saveAsTable("cat.schema.t")` maps onto the SQL commands:\n\n• `mode("append")` = `INSERT INTO`.\n• `mode("overwrite")` = replace all rows (like `INSERT OVERWRITE`).\n• `mode("error")` / `"errorifexists"` is the **default**: fail if the table exists.\n• `mode("ignore")`: do nothing if the table exists (like `IF NOT EXISTS`).\n\nTwo options change the schema rules. `.option("mergeSchema", "true")` lets an append or overwrite **add** new columns. `.option("overwriteSchema", "true")` lets an overwrite **replace** the schema entirely (renamed or retyped columns).',
      takeaways: [
        'Default write mode errors if the table exists.',
        'append / overwrite / ignore mirror INSERT / INSERT OVERWRITE / IF NOT EXISTS.',
        'mergeSchema adds columns; overwriteSchema replaces the schema.',
      ],
    },
    {
      id: 'concept-replace-where',
      type: 'concept',
      title: 'Replacing one slice: REPLACE WHERE',
      body: 'Reprocessing yesterday shouldn’t rewrite three years of data. A **selective overwrite** replaces only the rows matching a predicate:\n\n`INSERT INTO sales REPLACE WHERE sale_date = \'2026-12-11\' SELECT * FROM staging_sales`\n\nPython: `.mode("overwrite").option("replaceWhere", "sale_date = \'2026-12-11\'")`.\n\nA selective overwrite is atomic and idempotent (a re-run replaces the same slice again), and the table **doesn’t need to be partitioned** on the predicate column. As a safety check, the write **fails** if the new data contains rows outside the predicate. Newer runtimes add `REPLACE USING (cols)`, which replaces the rows whose key values appear in the new data. The older "dynamic partition overwrite" setting is now legacy.',
      takeaways: [
        'REPLACE WHERE / replaceWhere = overwrite only matching rows.',
        'The REPLACE WHERE write fails if source rows fall outside the predicate.',
        'Idempotent re-processing of a day, a region, a batch.',
      ],
    },
    {
      id: 'concept-merge',
      type: 'concept',
      title: 'MERGE INTO: upsert by key',
      body: '`MERGE` compares a **source** (a table, view or query) to a **target** Delta table on a join condition, then decides per row:\n\n• **`WHEN MATCHED [AND cond] THEN UPDATE SET …`** or **`DELETE`**: the key exists in both source and target.\n• **`WHEN NOT MATCHED [AND cond] THEN INSERT …`**: the key is only in the source.\n• **`WHEN NOT MATCHED BY SOURCE [AND cond] THEN DELETE`** or **`UPDATE`**: the key is only in the target (gone from the source).\n\n`UPDATE SET *` and `INSERT *` copy every column by name. Clauses are checked in order; with several `WHEN MATCHED` clauses, all but the last need a condition. The whole MERGE is one atomic commit.',
      takeaways: [
        'MATCHED → update/delete; NOT MATCHED → insert; NOT MATCHED BY SOURCE → delete/update.',
        '`SET *` / `INSERT *` map all columns by name.',
        'One atomic, idempotent commit.',
      ],
    },
    {
      id: 'example-merge',
      type: 'example',
      title: 'An upsert from a temp view',
      code: {
        language: 'sql',
        content:
          "CREATE OR REPLACE TEMP VIEW customer_updates AS\nSELECT * FROM crm.bronze.customer_feed\nQUALIFY row_number() OVER (PARTITION BY customer_id ORDER BY updated_at DESC) = 1;\n\nMERGE INTO crm.silver.customers AS t\nUSING customer_updates AS s\nON t.customer_id = s.customer_id\nWHEN MATCHED AND s.op = 'DELETE' THEN DELETE\nWHEN MATCHED THEN UPDATE SET *\nWHEN NOT MATCHED AND s.op <> 'DELETE' THEN INSERT *;",
      },
      explanation:
        'The temp view deduplicates the source to one row per key first. The first `WHEN MATCHED` has a condition, so a second `WHEN MATCHED` can follow. This MERGE is a hand-written **CDC apply**: deletes, updates and inserts from one change feed in one commit.',
    },
    {
      id: 'concept-merge-patterns',
      type: 'concept',
      title: 'Three jobs MERGE does',
      body: '• **Upsert**: `WHEN MATCHED UPDATE` + `WHEN NOT MATCHED INSERT`. The standard silver load for entities that change (customers, products).\n• **Insert-only dedup**: only `WHEN NOT MATCHED THEN INSERT *`. Rows whose key already exists are skipped, so re-delivered events are never inserted twice: an **idempotent** append.\n• **Full sync / CDC apply**: add `WHEN MATCHED AND op = \'DELETE\' THEN DELETE`. Or add `WHEN NOT MATCHED BY SOURCE THEN DELETE` to remove target rows missing from a full snapshot.\n\nLakeflow pipelines automate the CDC case (ordering, out-of-order events, history) with AUTO CDC, at the end of this module.',
      takeaways: [
        'Upsert, insert-if-new, and sync/CDC are all MERGE.',
        'Insert-only MERGE = idempotent append.',
      ],
    },
    {
      id: 'mistake-merge-dupes',
      type: 'mistake',
      title: '“MERGE will sort out duplicate source rows”',
      myth: '“If the source has two updates for the same customer, MERGE just applies one of them.”',
      reality:
        'If **more than one source row matches the same target row**, MERGE **fails** (`DELTA_MULTIPLE_SOURCE_ROW_MATCHING_TARGET_ROW_IN_MERGE`), because applying them in arbitrary order would be non-deterministic. Deduplicate the source to one row per key first, usually keeping the latest with `row_number()`. An unconditional `WHEN MATCHED THEN DELETE` is the one exception.',
    },
    {
      id: 'mcq-merge',
      type: 'mcq',
      question:
        'Target `silver.products` holds ids 1, 2, 3. Source `daily_snapshot` holds ids 2 (with a new price) and 4. What does `silver.products` contain after this statement?\n\n`MERGE INTO silver.products t USING daily_snapshot s ON t.id = s.id WHEN MATCHED THEN UPDATE SET * WHEN NOT MATCHED THEN INSERT * WHEN NOT MATCHED BY SOURCE THEN DELETE`',
      options: [
        { id: 'a', text: 'Ids 2 (new price) and 4.' },
        { id: 'b', text: 'Ids 1, 2 (new price), 3 and 4.' },
        { id: 'c', text: 'Ids 1, 2 (old price), 3 and 4.' },
        { id: 'd', text: 'Ids 1 and 3 only.' },
      ],
      correct: ['a'],
      optionFeedback: {
        a: 'Id 2 matched → updated; id 4 only in source → inserted; ids 1 and 3 only in target → deleted by `NOT MATCHED BY SOURCE`.',
        b: 'All four ids would be the result without the `WHEN NOT MATCHED BY SOURCE THEN DELETE` clause.',
        c: 'Id 2 matched, so `UPDATE SET *` replaced its price.',
        d: 'Ids 1 and 3 are exactly the rows the BY SOURCE clause deletes.',
      },
      explanation:
        '`WHEN MATCHED` acts on keys in both tables, `WHEN NOT MATCHED` (by target) on keys only in the source, and `WHEN NOT MATCHED BY SOURCE` on keys only in the target. Together the three clauses make the target an exact copy of the snapshot in one atomic commit.',
      examObjective:
        'Apply data quality checks and validation rules to ensure reliable Silver and Gold datasets.',
    },
    {
      id: 'concept-update-delete',
      type: 'concept',
      title: 'UPDATE and DELETE',
      body: 'Delta tables support row-level DML that plain Parquet files cannot:\n\n• `UPDATE t SET status = \'closed\' WHERE closed_at IS NOT NULL`\n• `DELETE FROM t WHERE event_date < \'2020-01-01\'`\n\n**`DELETE FROM t` with no `WHERE` deletes every row.** The table and schema remain; it is not a `DROP`. Like every write, a `DELETE` creates a new version, so `RESTORE` can undo the delete until VACUUM removes the old files.\n\nThese commands, like `MERGE`, need a Delta table. Non-Delta external tables (CSV, plain Parquet) do not support these commands.',
      takeaways: [
        'DELETE without WHERE = all rows gone, table kept.',
        'Every UPDATE/DELETE is a version; time travel can undo it.',
        'Row-level DML requires Delta.',
      ],
    },
    {
      id: 'concept-schema-evolution',
      type: 'concept',
      title: 'Schema enforcement vs schema evolution',
      body: 'Delta **enforces** the table’s schema on every write: a DataFrame with an extra column or an incompatible type **fails** instead of silently writing garbage. That default is a feature.\n\nWhen a change is intended, **evolve** the schema explicitly:\n\n• Appends/overwrites: `.option("mergeSchema", "true")`; new columns are added at the end.\n• MERGE: `MERGE WITH SCHEMA EVOLUTION INTO …`.\n• Renames and type changes: overwrite with `overwriteSchema`, or `CREATE OR REPLACE`.\n\nThe session setting `spark.databricks.delta.schema.autoMerge.enabled` also turns evolution on. Databricks now calls this setting **legacy** and doesn’t recommend it for production; per-write options are explicit. A schema change also stops any stream reading the table.',
      takeaways: [
        'Default = enforcement: mismatched writes fail.',
        'mergeSchema (writes) and WITH SCHEMA EVOLUTION (MERGE) add columns.',
        'autoMerge session conf = legacy.',
      ],
    },
    {
      id: 'tf-schema',
      type: 'truefalse',
      statement:
        'Appending a DataFrame that has one more column than the target Delta table succeeds by default, and the new column is added to the table.',
      answer: false,
      explanation:
        'By default Delta **enforces** the schema and the append fails. To add the column on purpose, write with `.option("mergeSchema", "true")`, or `MERGE WITH SCHEMA EVOLUTION` for merges. The column is added at the end of the schema.',
    },
    {
      id: 'concept-identity',
      type: 'concept',
      title: 'Identity columns: surrogate keys',
      body: 'Databricks’ auto-increment is an **identity column**, declared on a `BIGINT`:\n\n• `id BIGINT GENERATED ALWAYS AS IDENTITY`: Delta always assigns the value; **inserting an explicit value fails**. Omit the column in the `INSERT`.\n• `id BIGINT GENERATED BY DEFAULT AS IDENTITY`: Delta assigns a value only when you don’t supply one.\n• Optional `(START WITH 1 INCREMENT BY 1)`.\n\nValues are unique but **not guaranteed consecutive**; gaps are normal. An identity column can’t be added with `ALTER TABLE` or defined in a CTAS, and is **not** automatically a primary key. Writes that assign identity values cannot run concurrently by default.',
      takeaways: [
        'ALWAYS = never supply a value; BY DEFAULT = may supply one.',
        'Identity values are unique and increasing, with gaps.',
        'Define an identity column at CREATE TABLE; not via ALTER or CTAS.',
      ],
    },
    {
      id: 'concept-generated',
      type: 'concept',
      title: 'Generated columns: computed on write',
      body: 'A **generated column** is computed from other columns of the same row whenever a row is written:\n\n`order_date DATE GENERATED ALWAYS AS (CAST(order_ts AS DATE))`\n\nIn Delta the value is **always physically stored**. Other databases have "virtual" and "stored" generated columns; Delta has only the stored kind, with no `STORED` keyword. Writes may omit the column. A supplied value **must equal** the expression’s result, or the write fails.\n\nThe classic use is deriving a date or month from a timestamp, so a filter on the timestamp can also skip data by the derived column.',
      takeaways: [
        '`GENERATED ALWAYS AS (expr)`: stored, computed on write.',
        'A supplied value must match the expression, or the write fails.',
      ],
    },
    {
      id: 'concept-defaults-comments',
      type: 'concept',
      title: 'Column defaults and comments',
      body: '**Defaults** fill a column the `INSERT` leaves out: `created_at TIMESTAMP DEFAULT current_timestamp()`. On Delta, column defaults are a **table feature** you must enable first, or the write errors: `TBLPROPERTIES (\'delta.feature.allowColumnDefaults\' = \'supported\')`. On an existing table you **can’t** give a default in `ADD COLUMN`: add the column, then `ALTER TABLE t ALTER COLUMN c SET DEFAULT …`. The default applies to new rows only.\n\n**Comments** document tables and columns in Catalog Explorer. Set comments with `amount DOUBLE COMMENT \'Gross, in EUR\'` in the DDL, `COMMENT ON TABLE t IS \'…\'`, or `ALTER TABLE t ALTER COLUMN c COMMENT \'…\'`.',
      takeaways: [
        'Defaults need the allowColumnDefaults table feature.',
        'Existing table: ADD COLUMN, then SET DEFAULT; old rows unaffected.',
        'COMMENT in DDL or COMMENT ON TABLE; shown in Catalog Explorer.',
      ],
    },
    {
      id: 'example-ddl',
      type: 'example',
      title: 'One table, every special column',
      code: {
        language: 'sql',
        content:
          "CREATE TABLE IF NOT EXISTS shop.silver.orders (\n  order_key   BIGINT GENERATED ALWAYS AS IDENTITY,\n  order_id    STRING NOT NULL,\n  order_ts    TIMESTAMP,\n  order_date  DATE GENERATED ALWAYS AS (CAST(order_ts AS DATE)),\n  amount      DECIMAL(12,2) COMMENT 'Gross amount in EUR',\n  loaded_at   TIMESTAMP DEFAULT current_timestamp(),\n  CONSTRAINT positive_amount CHECK (amount >= 0)\n)\nCOMMENT 'One row per order; loaded hourly from bronze'\nTBLPROPERTIES ('delta.feature.allowColumnDefaults' = 'supported');\n\nINSERT INTO shop.silver.orders (order_id, order_ts, amount)\nVALUES ('A-1001', current_timestamp(), 49.90);\n-- order_key, order_date and loaded_at are filled in automatically",
      },
      explanation:
        'The `INSERT` names only the business columns. Supplying `order_key` would fail (`ALWAYS AS IDENTITY`), and a wrong `order_date` would fail the generated-column check.',
    },
    {
      id: 'mistake-overwrite-directory',
      type: 'mistake',
      title: '“INSERT OVERWRITE DIRECTORY loads files into a table”',
      myth: '“`INSERT OVERWRITE DIRECTORY \'/Volumes/…/out\' USING PARQUET SELECT …` is how to load a folder of files.”',
      reality:
        '`INSERT OVERWRITE DIRECTORY` goes the other way: it **exports** a query result **as files** (Parquet, CSV, JSON, text) into a directory, overwriting what is there. No table is created or changed. To load files into a table, use `COPY INTO`, Auto Loader, `read_files`, or a CTAS over the files.',
    },
    {
      id: 'flash-writes',
      type: 'flashcard',
      front: 'INSERT INTO vs INSERT OVERWRITE vs CREATE OR REPLACE TABLE: what happens to the existing rows and schema?',
      back: '**INSERT INTO**: rows kept, new rows added. **INSERT OVERWRITE**: rows replaced, schema kept. **CREATE OR REPLACE**: rows *and* schema replaced. All three keep Delta history.',
    },
    {
      id: 'recap',
      type: 'recap',
      title: 'You now choose writes by intent',
      points: [
        'INSERT INTO = append (not idempotent). INSERT OVERWRITE = replace rows, keep schema. CREATE OR REPLACE = replace definition + data, history kept.',
        'CTAS errors if the table exists; IF NOT EXISTS silently does nothing.',
        'DataFrame modes: error (default), append, overwrite, ignore.',
        'REPLACE WHERE / replaceWhere overwrites one slice; fails on rows outside the predicate.',
        'MERGE: MATCHED, NOT MATCHED, NOT MATCHED BY SOURCE. Deduplicate the source or the MERGE fails.',
        'Schema enforced by default; mergeSchema / WITH SCHEMA EVOLUTION to add columns; autoMerge conf is legacy.',
        'Identity (ALWAYS vs BY DEFAULT, gaps), generated (stored, must match), defaults (table feature), comments.',
      ],
      closing: 'You can build and maintain any table. Next: which kind of object the gold layer should serve to BI: table, view, or materialized view. 🥇',
    },
  ],
}
