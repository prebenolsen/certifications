import type { Lesson } from '@/types/content'

/**
 * Lesson: building and running a Lakeflow pipeline — SQL and Python
 * (`from pyspark import pipelines as dp`), Python expectations, AUTO CDC with
 * SCD type 1 and 2, triggered vs continuous, the two run behaviors that
 * replaced development/production mode, refresh vs full refresh, and the
 * event log.
 * Maps to exam Section 3 (gold-layer objects; data quality checks) and feeds
 * Section 4 (pipeline tasks) and Section 6 (monitoring pipeline health).
 *
 * Verified (verify-ingestion-delta-pipelines.md §15–17, 2026-12-12): Python
 * module and decorators, `import dlt` still works, AUTO CDC syntax and
 * `__START_AT`/`__END_AT`, APPLY CHANGES legacy, triggered default,
 * serverless default, "Run now" vs "automatic retry and restart" (the
 * development/production toggle is gone from current docs), full refresh
 * clears checkpoints, `pipelines.reset.allowed`, event_log() and event types.
 */
export const pipelinesInPracticeLesson: Lesson = {
  id: 'pipelines-in-practice',
  title: 'Lakeflow Pipelines in practice',
  summary:
    'Writing a pipeline in SQL and Python, AUTO CDC as SCD type 1 or 2, triggered vs continuous runs, what replaced development mode, why a full refresh is dangerous, and the event log.',
  status: 'complete',
  cards: [
    {
      id: 'hook',
      type: 'scenario',
      eyebrow: 'Why this matters',
      title: 'A change feed, two questions',
      body: 'The CRM database emits a **change feed**: every insert, update and delete to the `customers` table, as rows with an operation type and a sequence number. Some change rows arrive out of order.\n\nThe BI team asks "what is each customer’s address **now**?" Compliance asks "what was it **on 1 March**?" With hand-written MERGE you deduplicate, order, handle deletes and version history yourself. A Lakeflow pipeline does all of that work in one declaration, with retries, run history and quality metrics included.',
      atWork:
        'CDC into SCD type 2 dimensions is one of the most common, and most commonly botched, jobs in data engineering.',
    },
    {
      id: 'example-sql-pipeline',
      type: 'example',
      title: 'A medallion pipeline in SQL',
      intro: 'Bronze, silver and gold as three declarations in one source file:',
      code: {
        language: 'sql',
        content:
          "-- Bronze: Auto Loader under the hood, new files only\nCREATE OR REFRESH STREAMING TABLE orders_bronze\nCOMMENT 'Raw orders as landed'\nAS SELECT *, _metadata.file_path AS source_file\nFROM STREAM read_files('/Volumes/shop/landing/orders/', format => 'json');\n\n-- Silver: incremental, with quality rules\nCREATE OR REFRESH STREAMING TABLE orders_silver (\n  CONSTRAINT valid_id     EXPECT (order_id IS NOT NULL) ON VIOLATION DROP ROW,\n  CONSTRAINT valid_amount EXPECT (amount >= 0)\n) AS SELECT order_id, customer_id, CAST(amount AS DECIMAL(12,2)) AS amount,\n          to_timestamp(order_ts) AS order_ts\nFROM STREAM(orders_bronze);\n\n-- Gold: an aggregate that must stay correct\nCREATE OR REFRESH MATERIALIZED VIEW revenue_by_day AS\nSELECT date(order_ts) AS day, sum(amount) AS revenue\nFROM orders_silver GROUP BY 1;",
      },
      explanation:
        '`valid_id` drops bad rows. `valid_amount` has no action, so it only **warns**: rows kept, violations counted. The order of the statements doesn’t matter; the references do.',
    },
    {
      id: 'concept-python-api',
      type: 'concept',
      title: 'The same pipeline in Python',
      body: 'Python pipelines use decorators on functions that **return a DataFrame**. The current module is `from pyspark import pipelines as dp`:\n\n• **`@dp.table`** on a function returning a **streaming** read (`spark.readStream…`) creates a **streaming table**.\n• **`@dp.materialized_view`** on a function returning a **batch** read creates a **materialized view**.\n• **`@dp.temporary_view`** creates a non-persisted view.\n\nThe function name becomes the table name unless you pass `name=`. You never call the functions or write the results; the engine does.\n\nOlder code uses `import dlt`, with `@dlt.table` for both kinds and `dlt.read` / `dlt.read_stream`. The `dlt` module still works, but Databricks recommends the `pipelines` module.',
      takeaways: [
        '`@dp.table` + streaming read → streaming table.',
        '`@dp.materialized_view` + batch read → materialized view.',
        '`import dlt` = legacy, still supported.',
      ],
    },
    {
      id: 'concept-python-expectations',
      type: 'concept',
      title: 'Expectations as decorators',
      body: 'Each SQL `ON VIOLATION` choice has a decorator, stacked on the dataset function:\n\n• **`@dp.expect("name", "condition")`**: warn. Rows kept, violations counted.\n• **`@dp.expect_or_drop(…)`**: drop violating rows.\n• **`@dp.expect_or_fail(…)`**: fail the update.\n\nThe grouped forms (**`@dp.expect_all({...})`**, `@dp.expect_all_or_drop`, `@dp.expect_all_or_fail`) take a dictionary of name → condition. A team can keep its rules in one place and apply them to many tables. Grouped expectations exist only in Python.',
      takeaways: [
        'expect = warn · expect_or_drop = drop · expect_or_fail = fail.',
        'expect_all* = many rules at once (Python only).',
      ],
    },
    {
      id: 'example-python',
      type: 'example',
      title: 'Bronze to gold in Python',
      code: {
        language: 'python',
        content:
          'from pyspark import pipelines as dp\nfrom pyspark.sql import functions as F\n\n@dp.table(comment="Raw orders as landed")             # streaming read -> streaming table\ndef orders_bronze():\n    return (spark.readStream.format("cloudFiles")\n            .option("cloudFiles.format", "json")\n            .load("/Volumes/shop/landing/orders/"))\n\n@dp.table\n@dp.expect_or_drop("valid_id", "order_id IS NOT NULL")\n@dp.expect("valid_amount", "amount >= 0")\ndef orders_silver():\n    return (spark.readStream.table("orders_bronze")\n            .withColumn("amount", F.col("amount").cast("decimal(12,2)")))\n\n@dp.materialized_view                                   # batch read -> materialized view\ndef revenue_by_day():\n    return (spark.read.table("orders_silver")\n            .groupBy(F.to_date("order_ts").alias("day"))\n            .agg(F.sum("amount").alias("revenue")))',
      },
      explanation:
        'Reading `orders_bronze` by name inside the pipeline is what creates the dependency. `readStream` vs `read` is the Python version of `STREAM()` vs a plain `FROM`.',
    },
    {
      id: 'mcq-python',
      type: 'mcq',
      question:
        'In a Python Lakeflow pipeline, rows with a null `customer_id` must be removed from `customers_silver`, and the number removed must appear in the pipeline’s quality metrics. Which decorator does this?',
      options: [
        { id: 'a', text: '`@dp.expect_or_drop("has_id", "customer_id IS NOT NULL")`' },
        { id: 'b', text: '`@dp.expect("has_id", "customer_id IS NOT NULL")`' },
        { id: 'c', text: '`@dp.expect_or_fail("has_id", "customer_id IS NOT NULL")`' },
        { id: 'd', text: 'A `.filter("customer_id IS NOT NULL")` inside the function, with no decorator.' },
      ],
      correct: ['a'],
      optionFeedback: {
        a: 'Drops violating rows and records how many were dropped in the event log.',
        b: '`expect` only warns: the null rows stay in the table, though they are counted.',
        c: '`expect_or_fail` stops the whole update on the first violating row instead of removing it.',
        d: 'A filter removes the rows silently; nothing is recorded as a quality metric.',
      },
      explanation:
        'Pipeline expectations in Python: `@dp.expect` warns (keeps rows), `@dp.expect_or_drop` drops violating rows, `@dp.expect_or_fail` fails the update. All three record pass/fail counts in the pipeline event log, which a plain filter does not.',
      examObjective:
        'Apply data quality checks and validation rules to ensure reliable Silver and Gold datasets.',
    },
    {
      id: 'concept-scd',
      type: 'concept',
      title: 'SCD type 1 vs type 2',
      body: 'A **slowly changing dimension** (SCD) is a dimension table whose rows change occasionally: a customer moves, a product is renamed. Two standard ways to apply a change:\n\n• **SCD type 1**: **overwrite** the row. The table shows the current value; the old one is gone. Simple; answers "what is the value now?".\n• **SCD type 2**: **keep history**. The current row is closed off and a new row added; each version carries the time range when it was valid. SCD type 2 also answers "what was the value then?".\n\nIn Lakeflow pipelines a type 2 table gets two extra columns, **`__START_AT`** and **`__END_AT`**; the current version is the row whose `__END_AT` is **null**.',
      takeaways: [
        'SCD1 = overwrite, current state only.',
        'SCD2 = new row per change; `__END_AT IS NULL` = current.',
      ],
    },
    {
      id: 'diagram-scd',
      type: 'diagram',
      title: 'Customer 7 moves from Oslo to Bergen',
      spec: {
        kind: 'compare',
        left: {
          label: 'SCD type 1',
          sublabel: 'overwrite',
          tone: 'accent',
          items: [
            'Before: 7 · Oslo',
            'After: 7 · Bergen',
            'One row per key; Oslo is lost',
          ],
        },
        right: {
          label: 'SCD type 2',
          sublabel: 'keep history',
          tone: 'brand',
          items: [
            '7 · Oslo · __START_AT 2024-01 · __END_AT 2026-03',
            '7 · Bergen · __START_AT 2026-03 · __END_AT null',
            'One row per version; null end = current',
          ],
        },
      },
      caption: 'Same change event, two storage strategies.',
    },
    {
      id: 'concept-auto-cdc',
      type: 'concept',
      title: 'AUTO CDC: change feeds, applied correctly',
      body: '**AUTO CDC** (formerly `APPLY CHANGES INTO`, same syntax) is a pipeline flow that applies a change feed to a target streaming table. You state:\n\n• **`KEYS (id)`**: which column(s) identify a row.\n• **`SEQUENCE BY seq`**: the column that orders events. `SEQUENCE BY` handles **out-of-order** arrival: a late, older update never overwrites a newer one.\n• **`APPLY AS DELETE WHEN op = \'DELETE\'`**: which events are deletes.\n• **`COLUMNS * EXCEPT (op, seq)`**: which columns to store.\n• **`STORED AS SCD TYPE 1`** or **`2`**, optionally `TRACK HISTORY ON` chosen columns.\n\nAUTO CDC replaces the MERGE, dedup and ordering code you would otherwise write. AUTO CDC exists only in Lakeflow pipelines.',
      takeaways: [
        'KEYS = identity; SEQUENCE BY = ordering (out-of-order safe).',
        'APPLY AS DELETE WHEN = deletes; STORED AS SCD TYPE 1|2.',
        'Formerly APPLY CHANGES INTO.',
      ],
    },
    {
      id: 'example-auto-cdc',
      type: 'example',
      title: 'AUTO CDC in SQL and Python',
      code: {
        language: 'sql',
        content:
          "CREATE OR REFRESH STREAMING TABLE customers_dim;      -- target first\n\nCREATE FLOW customers_cdc AS AUTO CDC INTO customers_dim\nFROM STREAM(customers_changes)\nKEYS (customer_id)\nAPPLY AS DELETE WHEN operation = 'DELETE'\nSEQUENCE BY change_seq\nCOLUMNS * EXCEPT (operation, change_seq)\nSTORED AS SCD TYPE 2;\n\n-- Python equivalent:\n-- dp.create_streaming_table(\"customers_dim\")\n-- dp.create_auto_cdc_flow(\n--     target=\"customers_dim\", source=\"customers_changes\",\n--     keys=[\"customer_id\"], sequence_by=F.col(\"change_seq\"),\n--     apply_as_deletes=F.expr(\"operation = 'DELETE'\"),\n--     except_column_list=[\"operation\", \"change_seq\"],\n--     stored_as_scd_type=\"2\")",
      },
      explanation:
        'The target is declared as an empty streaming table; the flow fills it. Swap `SCD TYPE 2` for `SCD TYPE 1` and the same feed maintains a current-state table instead of a history.',
    },
    {
      id: 'mcq-scd2',
      type: 'mcq',
      question:
        'A pipeline receives customer change events that can arrive out of order. Analysts must be able to see every past address of each customer and the period it was valid. Which definition meets this requirement?',
      options: [
        { id: 'a', text: 'AUTO CDC with `KEYS (customer_id)`, `SEQUENCE BY event_ts`, `STORED AS SCD TYPE 2`.' },
        { id: 'b', text: 'AUTO CDC with `KEYS (customer_id)`, `SEQUENCE BY event_ts`, `STORED AS SCD TYPE 1`.' },
        { id: 'c', text: 'A materialized view selecting the latest event per customer.' },
        { id: 'd', text: 'A streaming table appending every event, with no keys.' },
      ],
      correct: ['a'],
      optionFeedback: {
        a: 'SCD type 2 keeps one row per version with `__START_AT`/`__END_AT`, and `SEQUENCE BY` puts out-of-order events in the right order.',
        b: 'SCD type 1 overwrites each customer’s row, so past addresses are lost.',
        c: 'Latest-per-key is current state only, the same information as SCD type 1.',
        d: 'Raw events contain the changes, but without keys or sequencing there are no validity periods, and deletes and late events are not handled.',
      },
      explanation:
        '**SCD type 2** keeps history: each change closes the current row and adds a new one, with validity columns `__START_AT` and `__END_AT` (null for the current row). **`SEQUENCE BY`** tells AUTO CDC how to order events, so late arrivals are applied correctly.',
      examObjective:
        'Apply data quality checks and validation rules to ensure reliable Silver and Gold datasets.',
    },
    {
      id: 'concept-triggered-continuous',
      type: 'concept',
      title: 'Triggered vs continuous',
      body: 'The pipeline mode decides how long an update runs:\n\n• **Triggered** (the default): an update processes all data available when it starts, refreshes every dataset, then **stops** and releases compute. A job or schedule starts the next update. Latency = your schedule interval; you pay only while an update runs.\n• **Continuous**: the pipeline **keeps running** and processes new data as it arrives. Seconds-to-minutes latency, but compute runs around the clock.\n\nChoose by required latency: hourly reports want triggered; a fraud alert that must fire within a minute justifies continuous. New pipelines also default to **serverless** compute.',
      takeaways: [
        'Triggered (default) = run, finish, stop: cheapest.',
        'Continuous = always on: lowest latency, highest cost.',
      ],
    },
    {
      id: 'concept-run-modes',
      type: 'concept',
      title: 'What happened to development mode',
      body: 'Older docs and many exam questions describe a **development / production** toggle. Current docs describe the same two behaviors by **how a run is started**:\n\n• **Run from the editor ("Run now")**: for debugging. Compute stays warm for reuse between runs (about two hours) and **retries are off**, so an error surfaces immediately.\n• **Run by a job, the API, or in continuous mode**: for production. Failures are **retried** and the pipeline restarted automatically; compute shuts down after the run.\n\nSo "development mode" ≈ fast restarts, no retries; "production mode" ≈ automatic retries, compute released. The word `development` survives as a setting in Declarative Automation Bundles deployment targets.',
      takeaways: [
        'Interactive run = reuse compute, no retries (old "development").',
        'Job/API/continuous run = retries, compute released (old "production").',
      ],
    },
    {
      id: 'concept-full-refresh',
      type: 'concept',
      title: 'Refresh vs full refresh',
      body: 'A normal **refresh** is incremental: streaming tables process only new records since their checkpoint; materialized views recompute what changed (incrementally when cheaper).\n\nA **full refresh** of a streaming table **clears its data and its checkpoints** and reprocesses **every** record from the source. A full refresh is how you rebuild a table after a logic change. The risk: if the source no longer holds old data (a Kafka topic with 7-day retention, files already archived), that history is **lost** from the table.\n\nProtect such tables with the table property **`pipelines.reset.allowed = false`**. You can also refresh only selected tables, or only the ones that failed.',
      takeaways: [
        'Refresh = incremental. Full refresh = truncate + reprocess everything.',
        'Data gone from the source is gone from the table after a full refresh.',
        '`pipelines.reset.allowed = false` blocks a full refresh.',
      ],
    },
    {
      id: 'tf-full-refresh',
      type: 'truefalse',
      statement:
        'A full refresh of a streaming table that reads from Kafka is always safe, because the pipeline’s checkpoint remembers everything already processed.',
      answer: false,
      explanation:
        'A full refresh **clears the checkpoint and the table’s data**, then re-reads the source from the beginning. Records that Kafka has already expired can’t be re-read, so they disappear from the table. Set `pipelines.reset.allowed = false` on tables that must never be fully refreshed.',
    },
    {
      id: 'concept-event-log',
      type: 'concept',
      title: 'The event log: the pipeline’s flight recorder',
      body: 'Every pipeline writes an **event log**: a record of each update, and each dataset’s progress, schema, lineage and errors. The UI’s run view is built on the event log; when an update fails, the run view points to the failing dataset, error message and stage. You can also query the event log:\n\n`SELECT * FROM event_log(\'<pipeline-id>\')`\n\nor publish it to a named Unity Catalog table in the pipeline settings. The event types you will query most:\n\n• **`flow_progress`**: rows processed, and **expectation results** (passed/failed counts per rule, dropped records).\n• **`flow_definition`**: each dataset’s inputs and outputs, i.e. **lineage**.\n• **`update_progress`**: the state of each update (running, completed, failed).\n• **`user_action`**: who started, stopped or changed what.',
      takeaways: [
        '`event_log(\'<pipeline-id>\')` or publish to a table.',
        'flow_progress = metrics + data quality; flow_definition = lineage.',
        'update_progress = run state; user_action = audit.',
      ],
    },
    {
      id: 'example-event-log',
      type: 'example',
      title: 'Data-quality results from the event log',
      code: {
        language: 'sql',
        content:
          "SELECT\n  timestamp,\n  origin.flow_name                                AS dataset,\n  details:flow_progress.data_quality.dropped_records AS dropped,\n  details:flow_progress.data_quality.expectations     AS expectations\nFROM event_log('a1b2c3d4-0000-1111-2222-333344445555')\nWHERE event_type = 'flow_progress'\n  AND details:flow_progress.data_quality IS NOT NULL\nORDER BY timestamp DESC;",
      },
      explanation:
        '`details` is a JSON string, so the `:` path syntax from the nested-data lesson reads it. `expectations` holds one entry per rule with its passed and failed counts: a quality trend you can chart or alert on.',
    },
    {
      id: 'mcq-event-log',
      type: 'mcq',
      question:
        'A data engineer must build a daily report of how many rows each expectation in a pipeline rejected over the last month. Where does this data come from?',
      options: [
        { id: 'a', text: 'The pipeline’s event log, filtering `flow_progress` events and reading their data-quality details.' },
        { id: 'b', text: '`DESCRIBE HISTORY` on each target table.' },
        { id: 'c', text: 'The Spark UI of the pipeline’s compute.' },
        { id: 'd', text: 'Nothing records the rejected rows; expectations only act on rows.' },
      ],
      correct: ['a'],
      optionFeedback: {
        a: '`flow_progress` events in the event log carry per-expectation passed/failed counts and dropped-record totals for every update.',
        b: 'Delta history shows operations and row counts written, not which expectation rejected how many rows.',
        c: 'The Spark UI shows stages and tasks for live compute; it doesn’t keep expectation metrics, and serverless compute has no Spark UI.',
        d: 'Recording violations per run is a core purpose of expectations.',
      },
      explanation:
        'Every pipeline update writes expectation metrics (passed, failed and dropped records per rule) to the pipeline **event log** as `flow_progress` events. Query the event log with `event_log(\'<pipeline-id>\')` or from the table it is published to.',
      examObjective:
        'Apply data quality checks and validation rules to ensure reliable Silver and Gold datasets.',
    },
    {
      id: 'flash-auto-cdc',
      type: 'flashcard',
      front: 'In AUTO CDC, what do `KEYS`, `SEQUENCE BY` and `STORED AS SCD TYPE 2` each do?',
      back: '**KEYS**: identify the row to update. **SEQUENCE BY**: order the events, so late or out-of-order changes apply correctly. **SCD TYPE 2**: keep every version with `__START_AT`/`__END_AT` (null end = current).',
    },
    {
      id: 'recap',
      type: 'recap',
      title: 'You can now build and run a pipeline',
      points: [
        'SQL: `CREATE OR REFRESH STREAMING TABLE … FROM STREAM(…)` and `CREATE OR REFRESH MATERIALIZED VIEW`.',
        'Python: `from pyspark import pipelines as dp`; `@dp.table` (streaming read) → ST, `@dp.materialized_view` → MV; `import dlt` is legacy.',
        'Expectation decorators: expect (warn), expect_or_drop, expect_or_fail, expect_all* (Python only).',
        'AUTO CDC (formerly APPLY CHANGES): KEYS, SEQUENCE BY, APPLY AS DELETE WHEN, SCD TYPE 1 (overwrite) or 2 (history).',
        'Triggered (default) vs continuous. Editor runs: no retries, warm compute; job runs: retries, compute released.',
        'Full refresh wipes data and checkpoints; `pipelines.reset.allowed = false` protects tables.',
        'Event log: flow_progress (quality metrics), flow_definition (lineage), update_progress, user_action.',
      ],
      closing:
        'Your tables now build themselves. Module 4 decides **when** they run: Lakeflow Jobs, with tasks, dependencies, retries and triggers. 🗓️',
    },
  ],
}
