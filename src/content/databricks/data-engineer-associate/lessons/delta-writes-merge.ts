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
      title: 'Four ways to write to a table that already has rows',
      body: 'Every write to a table answers one question: **what should happen to the rows already there?**\n\n• **Append**: keep the existing rows and add more.\n• **Overwrite**: replace all the existing rows.\n• **Selective overwrite**: replace only one slice, such as yesterday’s rows.\n• **Upsert**: update the rows that changed and insert the new rows.\n\nWith the wrong choice the job still succeeds, but the table ends up with duplicate or missing rows. The exam usually tests these choices by showing SQL and asking what the table contains afterwards.',
      atWork: 'The choice matters most when a failed job is run again. An append that runs twice duplicates the data. An overwrite or an upsert that runs twice with the same input leaves the same table as one run.',
    },
    {
      id: 'concept-insert-into',
      type: 'concept',
      title: 'INSERT INTO: add rows',
      body: '`INSERT INTO t SELECT …` or `INSERT INTO t VALUES (…)` **adds** rows and leaves the existing rows untouched. Each statement commits one new table version.\n\nName the target columns when you can: `INSERT INTO t (id, name) VALUES (…)`. A column left out of the list gets its default value, or null. Without a column list, values are matched **by position**, and the wrong number of columns fails ("target has 3 columns but inserted data has 2").\n\n`INSERT INTO` is **not idempotent**: run the same statement twice and the rows are in the table twice.',
      takeaways: [
        '`INSERT INTO` appends rows and commits one new version.',
        'Prefer an explicit column list over matching by position.',
        'Running the same `INSERT INTO` again duplicates the data.',
      ],
    },
    {
      id: 'concept-insert-overwrite',
      type: 'concept',
      title: 'INSERT OVERWRITE: replace the rows, keep the table',
      body: '`INSERT OVERWRITE t SELECT …` **replaces all existing rows** with the query result, atomically. A table with 20 rows overwritten with 9 rows has **9** rows afterwards, not 29.\n\nEverything except the rows survives: the **schema**, constraints, properties, comments, grants and history. The old rows stay reachable by time travel until `VACUUM` removes their files.\n\nBecause the schema is kept, the new data must fit it. By default, `INSERT OVERWRITE` cannot add columns or change column types.',
      takeaways: [
        '`INSERT OVERWRITE` replaces all rows in one atomic commit.',
        '`INSERT OVERWRITE` leaves the schema and table definition unchanged.',
        '`INSERT OVERWRITE` is idempotent: running it twice with the same data gives the same table.',
      ],
    },
    {
      id: 'concept-create-replace',
      type: 'concept',
      title: 'CTAS, CREATE OR REPLACE and IF NOT EXISTS',
      body: '• **`CREATE TABLE t AS SELECT …`** (CTAS) creates a table from a query result and takes the schema from the query. CTAS **fails if `t` exists**.\n• **`CREATE OR REPLACE TABLE t …`** replaces the **definition and the data**: new columns, new types, new rows. On Delta, the result is a new version of the **same** table, so the history and the grants are kept. `DROP TABLE` followed by `CREATE TABLE` loses both, and readers find no table between the two commands.\n• **`CREATE TABLE IF NOT EXISTS t …`** does **nothing** if `t` exists, even if the existing table has a different schema than the statement.',
      takeaways: [
        'CTAS creates a table from a query and fails if the table exists.',
        '`CREATE OR REPLACE` replaces schema and data but keeps the history.',
        '`IF NOT EXISTS` does nothing, and gives no error, when the table exists.',
      ],
    },
    {
      id: 'diagram-overwrite-replace',
      type: 'diagram',
      title: 'INSERT OVERWRITE vs CREATE OR REPLACE TABLE',
      spec: {
        kind: 'compare',
        left: {
          label: 'INSERT OVERWRITE',
          sublabel: 'replace the rows',
          tone: 'accent',
          items: [
            'Schema, constraints and properties kept',
            'New data must match the existing schema',
            'For a routine full reload',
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
      caption: 'Both commands are atomic, and repeating either one with the same data gives the same table. By default, only CREATE OR REPLACE TABLE can change the schema.',
    },
    {
      id: 'mcq-overwrite',
      type: 'mcq',
      question:
        'Delta table `silver.tasks` has 20 rows and columns `(id BIGINT, name STRING)`. A job runs `INSERT OVERWRITE silver.tasks SELECT id, name FROM staging.tasks`, where the query returns 9 rows. What is true afterwards?',
      options: [
        { id: 'a', text: 'The table has 29 rows: the 20 existing rows and the 9 new rows from the query.' },
        { id: 'b', text: 'The table has 9 rows and the same schema, and time travel can still read the previous 20 rows.' },
        { id: 'c', text: 'The table was dropped and recreated, so its history starts again at version 0.' },
        { id: 'd', text: 'The command writes the 9 rows as files to a directory and leaves the table unchanged.' },
      ],
      correct: ['b'],
      optionFeedback: {
        a: '29 rows would be the result of `INSERT INTO`. Overwrite replaces the existing rows.',
        b: '`INSERT OVERWRITE` replaces all rows atomically, keeps the table definition, and commits a new version, so time travel can read the earlier versions until `VACUUM` removes their files.',
        c: 'Nothing is dropped. The overwrite is one more version in the same table’s history.',
        d: 'Writing files to a directory is what `INSERT OVERWRITE DIRECTORY` does. This statement names a table.',
      },
      explanation: '`INSERT OVERWRITE <table>` replaces all rows in one Delta commit. The table then has as many rows as the query returned, 9 in this case. The schema and properties stay the same, and the previous version remains available for time travel until `VACUUM` removes its files.',
      examObjective:
        'Implement data cleaning by reading bronze tables with PySpark/SQL, cleaning nulls, standardizing data types, and writing to new silver tables.',
    },
    {
      id: 'concept-dataframe-writes',
      type: 'concept',
      title: 'Write modes: the same choices from a DataFrame',
      body: 'In PySpark, the write mode in `df.write.mode(…).saveAsTable("cat.schema.t")` decides what happens to an existing table:\n\n• `"append"` adds rows, like `INSERT INTO`.\n• `"overwrite"` replaces all rows, like `INSERT OVERWRITE`.\n• `"error"` (or `"errorifexists"`) fails if the table exists. This mode is the **default**.\n• `"ignore"` does nothing if the table exists, like `IF NOT EXISTS`.\n\nTwo options allow a write to change the schema. `.option("mergeSchema", "true")` lets an append or overwrite **add** new columns. `.option("overwriteSchema", "true")` lets an overwrite **replace** the whole schema, for example to rename or retype columns.',
      takeaways: [
        'The default write mode fails if the table exists.',
        '`append`, `overwrite` and `ignore` work like `INSERT INTO`, `INSERT OVERWRITE` and `IF NOT EXISTS`.',
        '`mergeSchema` adds columns; `overwriteSchema` replaces the schema.',
      ],
    },
    {
      id: 'concept-replace-where',
      type: 'concept',
      title: 'REPLACE WHERE: overwrite one slice of a table',
      body: 'When only yesterday’s rows need reprocessing, there is no reason to rewrite three years of data. A **selective overwrite** replaces only the rows that match a condition:\n\n`INSERT INTO sales REPLACE WHERE sale_date = \'2026-12-11\' SELECT * FROM staging_sales`\n\nPython: `.mode("overwrite").option("replaceWhere", "sale_date = \'2026-12-11\'")`.\n\nThe write is atomic and idempotent, and the table **doesn’t need to be partitioned** by the column in the condition. By default, the write **fails** if the new data contains rows outside the condition.\n\nA newer form, `REPLACE USING (cols)`, replaces the rows whose values in those columns also appear in the new data. `REPLACE USING` takes over from *dynamic partition overwrite*, a legacy setting that replaced whole partitions.',
      takeaways: [
        '`REPLACE WHERE` (Python: `replaceWhere`) overwrites only the matching rows.',
        'The write fails if the new data has rows outside the condition.',
        'Use `REPLACE WHERE` to reprocess one day, region or batch.',
      ],
    },
    {
      id: 'concept-merge',
      type: 'concept',
      title: 'MERGE INTO: update and insert by key',
      body: '`MERGE` compares a **source** (a table, view or query) with a **target** Delta table on a join condition. Each clause handles one kind of row:\n\n• **`WHEN MATCHED [AND cond] THEN UPDATE SET …`** or **`DELETE`**: the key is in both tables.\n• **`WHEN NOT MATCHED [AND cond] THEN INSERT …`**: the key is only in the source.\n• **`WHEN NOT MATCHED BY SOURCE [AND cond] THEN UPDATE SET …`** or **`DELETE`**: the key is only in the target.\n\n`UPDATE SET *` and `INSERT *` fill every target column from the source column with the same name. Several clauses of the same kind are checked in order, and all but the last need a condition. The whole `MERGE` is one atomic commit.',
      takeaways: [
        '`WHEN MATCHED` updates or deletes, `WHEN NOT MATCHED` inserts, and `WHEN NOT MATCHED BY SOURCE` updates or deletes.',
        '`UPDATE SET *` and `INSERT *` match all columns by name.',
        'Repeating an upsert with the same source leaves the same data in the table.',
      ],
    },
    {
      id: 'example-merge',
      type: 'example',
      title: 'Apply a change feed with MERGE',
      code: {
        language: 'sql',
        content:
          "CREATE OR REPLACE TEMP VIEW customer_updates AS\nSELECT * FROM crm.bronze.customer_feed\nQUALIFY row_number() OVER (PARTITION BY customer_id ORDER BY updated_at DESC) = 1;\n\nMERGE INTO crm.silver.customers AS t\nUSING customer_updates AS s\nON t.customer_id = s.customer_id\nWHEN MATCHED AND s.op = 'DELETE' THEN DELETE\nWHEN MATCHED THEN UPDATE SET *\nWHEN NOT MATCHED AND s.op <> 'DELETE' THEN INSERT *;",
      },
      explanation: 'The temp view first reduces the source to the latest row per customer. The `op` column says what happened to each customer. The first `WHEN MATCHED` has a condition, so a second `WHEN MATCHED` can follow. The condition on `WHEN NOT MATCHED` stops a delete event from being inserted as a new customer. The target has no `op` column, so `UPDATE SET *` and `INSERT *` ignore `op`.\n\nThis `MERGE` applies a **CDC** (change data capture) feed: the inserts, updates and deletes recorded in a source system.',
    },
    {
      id: 'concept-merge-patterns',
      type: 'concept',
      title: 'Four common uses of MERGE',
      body: '• **Upsert**: `WHEN MATCHED THEN UPDATE` and `WHEN NOT MATCHED THEN INSERT`. Use it to load silver tables whose rows change, such as customers.\n• **Insert only new keys**: only `WHEN NOT MATCHED THEN INSERT *`. Rows whose key is already in the target are skipped. Duplicates inside the source would all be inserted, so deduplicate the source first.\n• **CDC apply**: an upsert plus `WHEN MATCHED AND op = \'DELETE\' THEN DELETE`, for a source that lists changes.\n• **Full sync**: an upsert plus `WHEN NOT MATCHED BY SOURCE THEN DELETE`, for a source that is a complete snapshot. Target rows missing from the snapshot are deleted.\n\nIn a Lakeflow pipeline, **AUTO CDC** applies a change feed without a hand-written `MERGE`, and handles events that arrive out of order. The last lesson of this module covers AUTO CDC.',
      takeaways: [
        'An insert-only `MERGE` is an append that can safely run twice.',
        'For a feed of changes, delete on the operation column. For a full snapshot, delete with `WHEN NOT MATCHED BY SOURCE`.',
      ],
    },
    {
      id: 'mistake-merge-dupes',
      type: 'mistake',
      title: '“MERGE will sort out duplicate source rows”',
      myth: '“If the source has two updates for the same customer, MERGE just applies one of them.”',
      reality: 'If **more than one source row matches the same target row**, `MERGE` **fails** with `DELTA_MULTIPLE_SOURCE_ROW_MATCHING_TARGET_ROW_IN_MERGE`. Delta cannot know which of the updates should win. Deduplicate the source to one row per key first, usually keeping the latest with `row_number()`. The one exception is an unconditional `WHEN MATCHED THEN DELETE`, because deleting a row twice gives the same result.',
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
        a: 'Id 2 is in both tables and is updated. Id 4 is only in the source and is inserted. Ids 1 and 3 are only in the target and are deleted by `WHEN NOT MATCHED BY SOURCE`.',
        b: 'All four ids would be the result without the `WHEN NOT MATCHED BY SOURCE THEN DELETE` clause.',
        c: 'Id 2 matched, so `UPDATE SET *` replaced its price.',
        d: 'Ids 1 and 3 are the rows that the `WHEN NOT MATCHED BY SOURCE` clause deletes.',
      },
      explanation: '`WHEN MATCHED` acts on keys in both tables, `WHEN NOT MATCHED` on keys only in the source, and `WHEN NOT MATCHED BY SOURCE` on keys only in the target. Together, the three clauses make the target an exact copy of the snapshot in one atomic commit.',
      examObjective:
        'Apply data quality checks and validation rules to ensure reliable Silver and Gold datasets.',
    },
    {
      id: 'concept-update-delete',
      type: 'concept',
      title: 'UPDATE and DELETE: change individual rows',
      body: 'Delta tables support changes to individual rows:\n\n• `UPDATE t SET status = \'closed\' WHERE closed_at IS NOT NULL`\n• `DELETE FROM t WHERE event_date < \'2020-01-01\'`\n\n**`DELETE FROM t` with no `WHERE` deletes every row.** The empty table and its schema remain, unlike after a `DROP`. Like every write, a `DELETE` creates a new version, so `RESTORE` can undo the delete until `VACUUM` removes the old files.\n\n`UPDATE`, `DELETE` and `MERGE` work on Delta tables and on managed Iceberg tables. Tables over CSV or plain Parquet files do not support these commands.',
      takeaways: [
        '`DELETE` without `WHERE` removes all rows but keeps the table.',
        'Every `UPDATE` or `DELETE` creates a version, so `RESTORE` can undo it.',
        'CSV and plain Parquet tables do not support row-level changes.',
      ],
    },
    {
      id: 'concept-schema-evolution',
      type: 'concept',
      title: 'Schema enforcement vs schema evolution',
      body: 'Delta **enforces** the table’s schema. An append **fails** if the DataFrame has an extra column, or a type that can’t be safely cast to the column’s type. Enforcement stops an unexpected source change from reaching the table.\n\nWhen the change is intended, let the schema **evolve** for that write:\n\n• **Append or overwrite**: `.option("mergeSchema", "true")` adds the new columns at the end.\n• **MERGE**: `MERGE WITH SCHEMA EVOLUTION INTO …`. Without this clause, `UPDATE SET *` and `INSERT *` ignore extra source columns.\n• **Rename or change a type**: overwrite with `overwriteSchema`, or use `CREATE OR REPLACE`.\n\nThe session setting `spark.databricks.delta.schema.autoMerge.enabled` turns evolution on for every write. Databricks calls this setting **legacy** and doesn’t recommend it for production. A schema change also stops any stream that reads the table.',
      takeaways: [
        'By default, an append with an extra column fails.',
        '`mergeSchema` (writes) and `WITH SCHEMA EVOLUTION` (`MERGE`) add columns.',
        'The `autoMerge` session setting is legacy.',
      ],
    },
    {
      id: 'tf-schema',
      type: 'truefalse',
      statement:
        'Appending a DataFrame that has one more column than the target Delta table succeeds by default, and the new column is added to the table.',
      answer: false,
      explanation: 'By default, Delta **enforces** the table’s schema, so the append fails. To add the column on purpose, write with `.option("mergeSchema", "true")`. Delta then adds the column at the end of the schema.',
    },
    {
      id: 'concept-identity',
      type: 'concept',
      title: 'Identity columns: generated unique keys',
      body: 'An **identity column** is the Databricks version of auto-increment: Delta generates a unique number for each new row. The column must be a `BIGINT`. There are two forms:\n\n• `id BIGINT GENERATED ALWAYS AS IDENTITY`: Delta always assigns the value, and **inserting an explicit value fails**. Leave the column out of the `INSERT`.\n• `id BIGINT GENERATED BY DEFAULT AS IDENTITY`: Delta assigns a value only when the `INSERT` doesn’t supply one.\n\nAdd `(START WITH 1 INCREMENT BY 1)` after `IDENTITY` to set the start and the step. The generated values are unique but **can have gaps**.\n\nDefine an identity column in `CREATE TABLE`. `ALTER TABLE` cannot add one, and a CTAS cannot define one. By default, a table with an identity column does not support concurrent writes. An identity column is **not** automatically a primary key.',
      takeaways: [
        '`ALWAYS` rejects supplied values; `BY DEFAULT` accepts them.',
        'Generated identity values are unique but can have gaps.',
        'Define an identity column in `CREATE TABLE`, not with `ALTER TABLE` or CTAS.',
      ],
    },
    {
      id: 'concept-generated',
      type: 'concept',
      title: 'Generated columns: computed on write',
      body: 'A **generated column** is computed from other columns of the same row when the row is written:\n\n`order_date DATE GENERATED ALWAYS AS (CAST(order_ts AS DATE))`\n\nDelta **always stores the value** in the data files. Some databases also offer "virtual" generated columns, computed on read; Delta does not. An `INSERT` can leave the column out. A supplied value **must equal** the expression’s result, or the write fails.\n\nThe classic use is partitioning by a date derived from a timestamp. If the table is partitioned by `order_date`, a query that filters only on `order_ts` still skips the other partitions, because Delta derives the filter on `order_date`. For most new tables, Databricks recommends liquid clustering instead of partitioning; Module 6 covers both.',
      takeaways: [
        '`GENERATED ALWAYS AS (expr)` computes a value on write and stores it.',
        'A supplied value must match the expression, or the write fails.',
      ],
    },
    {
      id: 'concept-defaults-comments',
      type: 'concept',
      title: 'Column defaults: values for omitted columns',
      body: 'A **default** fills a column that the `INSERT` leaves out: `created_at TIMESTAMP DEFAULT current_timestamp()`.\n\nOn Delta, column defaults are a **table feature**, an optional capability that is turned on per table. Without the feature, a `CREATE TABLE` that contains a `DEFAULT` fails. Turn the feature on with `TBLPROPERTIES (\'delta.feature.allowColumnDefaults\' = \'supported\')`.\n\nOn an existing table, `ADD COLUMN` **can’t** include a default. Add the column first, then run `ALTER TABLE t ALTER COLUMN c SET DEFAULT …`. The default applies to new rows only.',
      takeaways: [
        'Column defaults need the `allowColumnDefaults` table feature.',
        'On an existing table, run `ADD COLUMN`, then `SET DEFAULT`; old rows don’t change.',
      ],
    },
    {
      id: 'concept-comments',
      type: 'concept',
      title: 'Comments: describe tables and columns',
      body: 'A **comment** is a description stored with a table or column. Catalog Explorer shows comments to everyone who browses the table. There are three ways to set one:\n\n• In the `CREATE TABLE` statement: `amount DOUBLE COMMENT \'Gross amount in EUR\'`.\n• On an existing table: `COMMENT ON TABLE t IS \'One row per order\'`.\n• On an existing column: `ALTER TABLE t ALTER COLUMN c COMMENT \'Gross amount in EUR\'`.',
      takeaways: [
        '`COMMENT` inside `CREATE TABLE` describes a new table or column.',
        '`COMMENT ON TABLE` sets the comment of an existing table.',
      ],
    },
    {
      id: 'example-ddl',
      type: 'example',
      title: 'One table with identity, generated and default columns',
      code: {
        language: 'sql',
        content:
          "CREATE TABLE shop.silver.orders (\n  order_key   BIGINT GENERATED ALWAYS AS IDENTITY,\n  order_id    STRING NOT NULL,\n  order_ts    TIMESTAMP,\n  order_date  DATE GENERATED ALWAYS AS (CAST(order_ts AS DATE)),\n  amount      DECIMAL(12,2) COMMENT 'Gross amount in EUR',\n  loaded_at   TIMESTAMP DEFAULT current_timestamp()\n)\nCOMMENT 'One row per order; loaded hourly from bronze'\nTBLPROPERTIES ('delta.feature.allowColumnDefaults' = 'supported');\n\nALTER TABLE shop.silver.orders\n  ADD CONSTRAINT positive_amount CHECK (amount >= 0);\n\nINSERT INTO shop.silver.orders (order_id, order_ts, amount)\nVALUES ('A-1001', current_timestamp(), 49.90);\n-- order_key, order_date and loaded_at are filled in automatically",
      },
      explanation: 'The `INSERT` names only three columns, and Delta fills in the rest. Supplying an `order_key` would fail, because the column is `GENERATED ALWAYS AS IDENTITY`. Supplying an `order_date` that differs from the date in `order_ts` would also fail. The `CHECK` constraint is added with `ALTER TABLE`, because `CREATE TABLE` does not accept `CHECK` constraints.',
    },
    {
      id: 'mistake-overwrite-directory',
      type: 'mistake',
      title: '“INSERT OVERWRITE DIRECTORY loads files into a table”',
      myth: '“`INSERT OVERWRITE DIRECTORY \'/Volumes/…/out\' USING PARQUET SELECT …` is how to load a folder of files.”',
      reality: '`INSERT OVERWRITE DIRECTORY` does the opposite: it **exports** a query result **as files** (Parquet, CSV, JSON or text) and overwrites what is in the directory. No table is created or changed. To load files into a table, use `COPY INTO`, Auto Loader, or a CTAS with `read_files`.',
    },
    {
      id: 'flash-writes',
      type: 'flashcard',
      front: 'What happens to the existing rows and schema with INSERT INTO, INSERT OVERWRITE and CREATE OR REPLACE TABLE?',
      back: '**INSERT INTO**: rows and schema kept, new rows added. **INSERT OVERWRITE**: rows replaced, schema kept. **CREATE OR REPLACE TABLE**: rows *and* schema replaced. All three keep the Delta history.',
    },
    {
      id: 'recap',
      type: 'recap',
      title: 'You can now choose the right write for each load',
      points: [
        '`INSERT INTO` appends and is not idempotent. `INSERT OVERWRITE` replaces the rows and keeps the schema. `CREATE OR REPLACE` replaces schema and data and keeps the history.',
        'CTAS fails if the table exists; `IF NOT EXISTS` does nothing if the table exists.',
        'DataFrame write modes: `error` (default), `append`, `overwrite`, `ignore`.',
        '`REPLACE WHERE` overwrites one slice and fails if the new data has rows outside the condition.',
        '`MERGE` has three clauses: `WHEN MATCHED`, `WHEN NOT MATCHED` and `WHEN NOT MATCHED BY SOURCE`. Two source rows for one target row make the `MERGE` fail.',
        'Delta enforces the schema by default; `mergeSchema` and `MERGE WITH SCHEMA EVOLUTION` add columns.',
        'Identity columns generate unique numbers with gaps. Generated columns are stored, and a supplied value must match the expression. Column defaults need a table feature.',
      ],
      closing: 'You can now create and update Delta tables. Next: what the gold layer should serve to BI tools: a table, a view or a materialized view. 🥇',
    },
  ],
}
