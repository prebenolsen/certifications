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
    'Writing a pipeline in SQL and Python, AUTO CDC with SCD type 1 or 2, triggered vs continuous runs, what replaced development mode, the risk of a full refresh, and the event log.',
  status: 'complete',
  cards: [
    {
      id: 'hook',
      type: 'scenario',
      eyebrow: 'Why this matters',
      title: 'Keeping customer history from a change feed',
      body: 'A customer database produces a **change feed**: one row for every insert, update and delete in the `customers` table. Each row has an operation type and the time of the change. Some rows arrive out of order.\n\nThe BI team asks, "What is each customer’s address **now**?" The compliance team asks, "What was the address **on March 1**?"\n\nWith a hand-written `MERGE`, your code must remove duplicates, order the changes, handle deletes and keep old versions. A Lakeflow pipeline does this work from one declaration, called AUTO CDC. CDC stands for change data capture.',
      atWork:
        'Keeping history from a change feed is a common task. Hand-written code for it often goes wrong when changes arrive late or rows are deleted.',
    },
    {
      id: 'example-sql-pipeline',
      type: 'example',
      title: 'A medallion pipeline in SQL',
      intro: 'Bronze, silver and gold as three declarations in one source file:',
      code: {
        language: 'sql',
        content:
          "-- Bronze: STREAM read_files uses Auto Loader and loads only new files\nCREATE OR REFRESH STREAMING TABLE orders_bronze\nCOMMENT 'Raw orders as landed'\nAS SELECT *, _metadata.file_path AS source_file\nFROM STREAM read_files('/Volumes/shop/landing/orders/', format => 'json');\n\n-- Silver: incremental, with quality rules\nCREATE OR REFRESH STREAMING TABLE orders_silver (\n  CONSTRAINT valid_id     EXPECT (order_id IS NOT NULL) ON VIOLATION DROP ROW,\n  CONSTRAINT valid_amount EXPECT (amount >= 0)\n) AS SELECT order_id, customer_id, CAST(amount AS DECIMAL(12,2)) AS amount,\n          to_timestamp(order_ts) AS order_ts\nFROM STREAM(orders_bronze);\n\n-- Gold: an aggregate that must stay correct\nCREATE OR REFRESH MATERIALIZED VIEW revenue_by_day AS\nSELECT date(order_ts) AS day, sum(amount) AS revenue\nFROM orders_silver GROUP BY 1;",
      },
      explanation:
        '`valid_id` drops rows without an order ID. `valid_amount` has no `ON VIOLATION` clause, so it only **warns**: rows with a negative amount are kept and counted. You can write the three statements in any order, because the engine works out the order from the table references.',
    },
    {
      id: 'concept-python-api',
      type: 'concept',
      title: 'Defining datasets in Python',
      body: 'In Python, you define each dataset as a function that **returns a DataFrame**. A decorator on the function says what kind of dataset to create. Import the decorators with `from pyspark import pipelines as dp`:\n\n• **`@dp.table`** with a **streaming** read (`spark.readStream`) creates a **streaming table**.\n• **`@dp.materialized_view`** with a **batch** read (`spark.read`) creates a **materialized view**.\n• **`@dp.temporary_view`** creates a view that is not stored.\n\nThe function name becomes the dataset name, unless you set `name=` in the decorator. You never call the function or write the result yourself. The engine does both.\n\nOlder code uses `import dlt`, with `@dlt.table` for both streaming tables and materialized views. The `dlt` module still works, but Databricks recommends `pipelines`.',
      takeaways: [
        '`@dp.table` with a streaming read creates a streaming table.',
        '`@dp.materialized_view` with a batch read creates a materialized view.',
        '`import dlt` is the legacy module and still works.',
      ],
    },
    {
      id: 'concept-python-expectations',
      type: 'concept',
      title: 'Expectations in Python',
      body: 'In Python, an expectation is a decorator on the dataset function. Each action has its own decorator:\n\n• **`@dp.expect("name", "condition")`** warns: rows are kept, and violations are counted.\n• **`@dp.expect_or_drop("name", "condition")`** drops rows that fail.\n• **`@dp.expect_or_fail("name", "condition")`** fails the update.\n\nTo apply several rules at once, use `@dp.expect_all`, `@dp.expect_all_or_drop` or `@dp.expect_all_or_fail`. Each one takes a dictionary with the rule names as keys and the conditions as values. A team can keep the dictionary in one file and use the same rules on many tables. SQL has no grouped form.',
      takeaways: [
        '`expect` warns, `expect_or_drop` drops the row, and `expect_or_fail` fails the update.',
        'The `expect_all` decorators apply several rules at once and exist only in Python.',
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
        '`orders_silver` reads `orders_bronze` by name, and that reference creates the dependency. `spark.readStream` does the same as `STREAM` in SQL, and `spark.read` does the same as a `FROM` without `STREAM`.',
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
        a: '`expect_or_drop` removes rows with a null `customer_id` and records the number of dropped rows in the event log.',
        b: '`expect` only warns. Rows with a null `customer_id` are counted, but they stay in the table.',
        c: '`expect_or_fail` fails the update when a row violates the rule. It does not remove the row and continue.',
        d: 'A filter removes the rows but records no quality metric.',
      },
      explanation:
        '`@dp.expect_or_drop` drops rows that fail the condition and records the number in the pipeline’s event log. `@dp.expect` also records the number but keeps the rows. `@dp.expect_or_fail` fails the update and records no metrics. A plain filter removes rows without recording anything.',
      examObjective:
        'Apply data quality checks and validation rules to ensure reliable Silver and Gold datasets.',
    },
    {
      id: 'concept-scd',
      type: 'concept',
      title: 'SCD type 1 vs type 2',
      body: 'A **slowly changing dimension** (SCD) is a dimension table whose rows change occasionally, for example when a customer moves. There are two common ways to store a change:\n\n• **SCD type 1** **overwrites** the row. The table holds only the current value.\n• **SCD type 2** **keeps history**. The current row is closed, and a new row is added. Each version records the period when it was valid, so you can look up the value at an earlier date.\n\nIn a Lakeflow pipeline, an SCD type 2 table gets two extra columns, **`__START_AT`** and **`__END_AT`**. The current version has a **null** `__END_AT`. The values come from the column that orders the changes. That column must be a timestamp or date if you want to look up history by date.',
      takeaways: [
        'SCD type 1 overwrites the row and keeps only the current value.',
        'SCD type 2 adds a new row for each change. The current row has a null `__END_AT`.',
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
            'One row per customer; Oslo is lost',
          ],
        },
        right: {
          label: 'SCD type 2',
          sublabel: 'keep history',
          tone: 'brand',
          items: [
            '7 · Oslo · __START_AT 2024-01 · __END_AT 2026-03',
            '7 · Bergen · __START_AT 2026-03 · __END_AT null',
            'One row per version; a null __END_AT marks the current one',
          ],
        },
      },
      caption: 'Both tables receive the same change. Only the SCD type 2 table can still show where customer 7 lived in 2025.',
    },
    {
      id: 'concept-auto-cdc',
      type: 'concept',
      title: 'AUTO CDC: applying a change feed',
      body: '**AUTO CDC** is a flow that applies a change feed to a streaming table. It replaces the `MERGE`, deduplication and ordering code you would otherwise write. You specify:\n\n• **`KEYS (customer_id)`**: the columns that identify a row.\n• **`SEQUENCE BY changed_at`**: the column that orders the changes. An older change that arrives late never overwrites a newer one.\n• **`APPLY AS DELETE WHEN operation = \'DELETE\'`**: which changes are deletes.\n• **`COLUMNS * EXCEPT (operation, changed_at)`**: which columns to store.\n• **`STORED AS SCD TYPE 1`** (the default) or **`2`**. With type 2, `TRACK HISTORY ON` limits which columns create a new version.\n\nOlder code says `APPLY CHANGES INTO`, with the same clauses. AUTO CDC is a Databricks feature. The open-source Apache Spark Declarative Pipelines does not include it.',
      takeaways: [
        '`KEYS` identifies the row. `SEQUENCE BY` orders the changes, even when they arrive out of order.',
        '`APPLY AS DELETE WHEN` marks deletes. `STORED AS SCD TYPE` chooses type 1 or type 2.',
        'AUTO CDC was formerly called `APPLY CHANGES INTO`.',
      ],
    },
    {
      id: 'example-auto-cdc',
      type: 'example',
      title: 'AUTO CDC in SQL and Python',
      code: {
        language: 'sql',
        content:
          "CREATE OR REFRESH STREAMING TABLE customers_dim;      -- create the target first\n\nCREATE FLOW customers_cdc AS AUTO CDC INTO customers_dim\nFROM STREAM(customers_changes)\nKEYS (customer_id)\nAPPLY AS DELETE WHEN operation = 'DELETE'\nSEQUENCE BY changed_at\nCOLUMNS * EXCEPT (operation, changed_at)\nSTORED AS SCD TYPE 2;\n\n-- Python equivalent:\n-- dp.create_streaming_table(\"customers_dim\")\n-- dp.create_auto_cdc_flow(\n--     target=\"customers_dim\", source=\"customers_changes\",\n--     keys=[\"customer_id\"], sequence_by=F.col(\"changed_at\"),\n--     apply_as_deletes=F.expr(\"operation = 'DELETE'\"),\n--     except_column_list=[\"operation\", \"changed_at\"],\n--     stored_as_scd_type=\"2\")",
      },
      explanation:
        'The first statement creates an empty streaming table, and the flow fills it. `SEQUENCE BY` uses a timestamp, so `__START_AT` and `__END_AT` also hold timestamps and analysts can look up an address by date. With `SCD TYPE 1` instead of `SCD TYPE 2`, the same change feed would keep only each customer’s current row.',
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
        a: 'SCD type 2 keeps one row per version, with `__START_AT` and `__END_AT`. `SEQUENCE BY` applies out-of-order changes correctly.',
        b: 'SCD type 1 overwrites each customer’s row, so past addresses are lost.',
        c: 'The latest event per customer gives only the current address, which is the same information as SCD type 1.',
        d: 'The table would contain every change, but not the period when each address was valid. Analysts would have to order the events and work out the periods themselves.',
      },
      explanation:
        '**SCD type 2** keeps history. Each change closes the current row and adds a new one. The columns `__START_AT` and `__END_AT` show when each version was valid, and `__END_AT` is null for the current version. **`SEQUENCE BY`** tells AUTO CDC how to order the changes, so late changes are applied correctly.',
      examObjective:
        'Apply data quality checks and validation rules to ensure reliable Silver and Gold datasets.',
    },
    {
      id: 'concept-triggered-continuous',
      type: 'concept',
      title: 'Triggered vs continuous mode',
      body: 'The pipeline mode decides whether an update ends:\n\n• **Triggered** (the default): an update processes the data that is available when it starts, and then **stops**. A schedule or a job starts the next update. New data waits until then, but you pay for compute only while an update runs.\n• **Continuous**: the pipeline **keeps running** and processes new data as it arrives. New data is usually available within seconds or minutes, but compute runs all the time.\n\nChoose by how quickly new data must be available. Triggered mode fits an hourly report. Continuous mode fits a fraud alert that must be sent within a minute.',
      takeaways: [
        'Triggered mode (the default) runs, stops and costs less.',
        'Continuous mode always runs, has the lowest latency and costs more.',
      ],
    },
    {
      id: 'concept-run-modes',
      type: 'concept',
      title: 'What replaced development and production mode',
      body: 'Older documentation and exam questions describe a switch between **development** and **production** mode. In the current documentation, the behavior depends on **how the run is started**:\n\n• **You click Run now**: the run behaves like the old development mode. Compute stays on for about two hours, so the next run starts quickly. **Retries are off**, so you see an error immediately.\n• **A job or the API starts the run, or the pipeline is continuous**: the run behaves like the old production mode. Databricks **retries** after errors that can be recovered from, and restarts compute if needed. Compute shuts down when the run ends.\n\nThe word `development` is still used as a setting for deployment targets in Declarative Automation Bundles.',
      takeaways: [
        'Run now keeps compute on and does not retry (the old development mode).',
        'Job, API and continuous runs retry, and compute shuts down when the run ends (the old production mode).',
      ],
    },
    {
      id: 'concept-full-refresh',
      type: 'concept',
      title: 'Refresh vs full refresh',
      body: 'A normal **refresh** processes only new records in a streaming table. A materialized view is updated to match its sources, incrementally where possible.\n\nA **full refresh** of a streaming table **deletes its data and its checkpoints**, and then reprocesses **every** record in the source. You use a full refresh to rebuild a table after changing its logic.\n\nThe risk is that the source may no longer hold the old data. A Kafka topic may keep messages for only 7 days, or old files may have been deleted. Those records are then **permanently missing** from the table.\n\nTo block full refreshes of a table, set the table property **`pipelines.reset.allowed`** to `false`. You can also refresh only selected tables, or only the tables that failed and those that depend on them.',
      takeaways: [
        'A refresh processes new data. A full refresh deletes the table’s data and reprocesses the whole source.',
        'After a full refresh, data that is gone from the source is also gone from the table.',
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
        'A full refresh **deletes the checkpoint and the table’s data**, and then reads the source from the beginning. Kafka keeps messages only for a limited time, so expired records cannot be read again and disappear from the table. Set the table property `pipelines.reset.allowed` to `false` on tables that must never be fully refreshed.',
    },
    {
      id: 'concept-event-log',
      type: 'concept',
      title: 'The event log: a record of every update',
      body: 'Every pipeline writes an **event log** with the progress, data quality, lineage and errors of each update. The pipeline’s page in the UI shows much of this information, including which dataset failed and why.\n\nYou can also query the event log with `SELECT * FROM event_log(\'<pipeline-id>\')`, or publish it as a Unity Catalog table in the pipeline settings. The most useful event types are:\n\n• **`flow_progress`**: the number of rows processed, and the **expectation results** (rows passed, failed and dropped).\n• **`flow_definition`**: the inputs and outputs of each dataset, which give the **lineage**.\n• **`update_progress`**: the state of each update, such as running, completed or failed.\n• **`user_action`**: what users did to the pipeline, such as starting an update.',
      takeaways: [
        'Query the event log with `event_log(\'<pipeline-id>\')`, or publish it as a table.',
        '`flow_progress` holds row counts and data quality. `flow_definition` holds lineage.',
        '`update_progress` holds the state of each update. `user_action` holds what users did.',
      ],
    },
    {
      id: 'example-event-log',
      type: 'example',
      title: 'Querying data-quality results in the event log',
      code: {
        language: 'sql',
        content:
          "SELECT\n  timestamp,\n  origin.flow_name                                AS dataset,\n  details:flow_progress.data_quality.dropped_records AS dropped,\n  details:flow_progress.data_quality.expectations     AS expectations\nFROM event_log('a1b2c3d4-0000-1111-2222-333344445555')\nWHERE event_type = 'flow_progress'\n  AND details:flow_progress.data_quality IS NOT NULL\nORDER BY timestamp DESC;",
      },
      explanation:
        '`details` is a JSON string, so the query reads it with the `:` syntax from the nested-data lesson. `expectations` is a list with one entry per rule, and each entry has the number of rows that passed and failed. By default, only the user or service principal that the pipeline runs as can query the event log.',
    },
    {
      id: 'mcq-event-log',
      type: 'mcq',
      question:
        'A data engineer must build a daily report of how many rows each expectation in a pipeline rejected over the last month. Where can the engineer find this data?',
      options: [
        { id: 'a', text: 'In the `flow_progress` events of the pipeline’s event log.' },
        { id: 'b', text: 'In the output of `DESCRIBE HISTORY` for each target table.' },
        { id: 'c', text: 'In the Spark UI of the pipeline’s compute.' },
        { id: 'd', text: 'Nowhere, because expectations drop rows without recording them.' },
      ],
      correct: ['a'],
      optionFeedback: {
        a: '`flow_progress` events record how many rows passed and failed each expectation, and how many rows were dropped.',
        b: 'Table history shows the operations on the table and how many rows they wrote. It does not show which expectation rejected a row.',
        c: 'The Spark UI shows jobs, stages and tasks. It does not show expectation results, and serverless compute has no Spark UI.',
        d: 'Expectations that warn or drop rows record the number of violations in every update.',
      },
      explanation:
        'Each pipeline update writes expectation results to the pipeline’s **event log**, in events of type `flow_progress`. The results show how many rows passed and failed each expectation, and how many were dropped. You can query the event log with `event_log(\'<pipeline-id>\')`, or from the table it is published to.',
      examObjective:
        'Apply data quality checks and validation rules to ensure reliable Silver and Gold datasets.',
    },
    {
      id: 'flash-auto-cdc',
      type: 'flashcard',
      front: 'In AUTO CDC, what do `KEYS`, `SEQUENCE BY` and `STORED AS SCD TYPE 2` each do?',
      back: '• **`KEYS`** names the columns that identify a row.\n• **`SEQUENCE BY`** names the column that orders the changes, so late changes are applied correctly.\n• **`STORED AS SCD TYPE 2`** keeps every version, with `__START_AT` and `__END_AT`. The current version has a null `__END_AT`.',
    },
    {
      id: 'recap',
      type: 'recap',
      title: 'You can now build and run a pipeline',
      points: [
        'In SQL, `CREATE OR REFRESH STREAMING TABLE` reads its source with `STREAM`. `CREATE OR REFRESH MATERIALIZED VIEW` reads without `STREAM`.',
        'In Python, `@dp.table` with a streaming read creates a streaming table, and `@dp.materialized_view` creates a materialized view. `import dlt` is the legacy module.',
        '`@dp.expect` warns, `@dp.expect_or_drop` drops rows, and `@dp.expect_or_fail` fails the update. The `expect_all` versions take several rules.',
        'AUTO CDC (formerly `APPLY CHANGES INTO`) uses `KEYS`, `SEQUENCE BY` and `APPLY AS DELETE WHEN`. SCD type 1 overwrites, and SCD type 2 keeps history.',
        'Triggered mode is the default and stops after each update. Continuous mode keeps running.',
        'Run now keeps compute on and does not retry. Job and API runs retry, and compute shuts down afterwards.',
        'A full refresh deletes a streaming table’s data and checkpoints. `pipelines.reset.allowed = false` blocks it.',
        'In the event log, `flow_progress` holds quality results, `flow_definition` holds lineage, and `update_progress` holds the state of each update.',
      ],
      closing:
        'Module 3 is complete. Module 4 covers **when** your pipelines and notebooks run: Lakeflow Jobs, with tasks, dependencies, retries and triggers. 🗓️',
    },
  ],
}
