import type { Lesson } from '@/types/content'

/**
 * Lesson: Lakeflow pipelines — concepts. Declarative datasets, the pipeline
 * as a container, streaming tables vs materialized views, flows/views/sinks,
 * pipeline settings, the STREAM keyword, legacy DLT syntax, expectations.
 * Touches exam Section 3 (gold-layer objects; data-quality checks), Section 4
 * (pipeline tasks) and Section 5 (deploying pipelines via bundles).
 *
 * The exam guide never gives pipelines their own section — it references them
 * from three others. `pipelines-in-practice` (next) covers the Python API,
 * AUTO CDC, run modes, full refresh and the event log.
 * Verified: research/lakeflow.md and verify-ingestion-delta-pipelines.md
 * §15–17 (name history, publishing mode, LIVE legacy, expectations).
 */
export const lakeflowPipelinesLesson: Lesson = {
  id: 'lakeflow-pipelines',
  title: 'Lakeflow Pipelines: describe the table, not the steps',
  summary:
    'Declaring what each table should contain and letting the engine handle order, incremental reads, retries and quality checks; plus pipeline settings, the STREAM keyword, and legacy Delta Live Tables syntax.',
  status: 'complete',
  cards: [
    {
      id: 'hook',
      type: 'scenario',
      eyebrow: 'Why this matters',
      title: 'A wrong task order makes the dashboard a day late',
      body: 'You add a new silver table and change the gold query to read from it. The new table works. Two weeks later, someone notices that the gold dashboard has been one day behind ever since.\n\nThe new silver step was added to the nightly job **after** the gold step. Each night, gold therefore read the silver data from the night before. Every task succeeded, so no alert was sent.',
      atWork:
        'When you maintain the order of steps by hand, every new table is a chance to get the order wrong. The job still succeeds, so nobody is told that the numbers are old.',
    },
    {
      id: 'analogy-gps',
      type: 'analogy',
      title: 'Written directions vs a GPS',
      body: 'Writing a pipeline as ordered steps is like driving with directions you wrote down yourself. If a road closes, you must rewrite the directions.\n\nWith a **GPS**, you enter only the **destination**. The GPS works out the route, and works out a new one when something changes.\n\nA Lakeflow pipeline works like the GPS. You declare *what each table should contain*, and the engine works out the order of the steps.',
      mapping: [
        { from: 'Your written directions', to: 'Notebooks run in an order you maintain' },
        { from: 'Entering the destination', to: 'Declaring what each table should contain' },
        { from: 'The GPS planning the route', to: 'The engine working out which table depends on which' },
        { from: 'A new route when a road closes', to: 'A new order when you add or change a table' },
      ],
    },
    {
      id: 'concept-declarative',
      type: 'concept',
      title: 'Declarative: you define the result, the engine plans the steps',
      body: 'So far in this module, **you** controlled the order: read this, transform that, write there, then run the next notebook.\n\nA Lakeflow pipeline is **declarative**. For each table, you write a query that says **what the table should contain**. You never write "run this after that". The engine sees that `silver_orders` selects from `bronze_orders`, so it updates `bronze_orders` first.\n\nThe engine also handles work you would otherwise do yourself: keeping checkpoints for incremental reads, retrying failures, and managing compute.',
      takeaways: [
        'You define the **result**. The engine works out the **steps**.',
        'The engine finds the dependencies in your queries, so you maintain no separate task order.',
        'When you add a table in the middle, the engine works out the new order.',
      ],
    },
    {
      id: 'concept-names',
      type: 'concept',
      title: 'One product, four names',
      body: 'Databricks has renamed this product several times. You need to recognize all four names:\n\n• **Delta Live Tables (DLT)**: the original name, still common in blogs, courses and older exam questions.\n• **Lakeflow Declarative Pipelines**: a name used for a short time in 2025.\n• **Lakeflow Spark Declarative Pipelines**: the name in the current **exam guide**.\n• **Lakeflow pipelines**: the name in the current documentation, and in this course.\n\nThe product is built on **Apache Spark Declarative Pipelines**, an open-source framework that is part of Apache Spark.',
      takeaways: [
        'All four names mean the same product.',
        'The exam guide says Lakeflow Spark Declarative Pipelines. Older questions say Delta Live Tables or DLT.',
      ],
    },
    {
      id: 'concept-pipeline',
      type: 'concept',
      title: 'What a pipeline is',
      body: 'A **pipeline** is the unit you develop, deploy and run. It contains **datasets**: streaming tables, materialized views and temporary views. It also contains the **flows** that load data into them. A later card explains flows.\n\nA pipeline consists of **source code files and a configuration**. The files define the datasets, in SQL or Python. The configuration says where and how the pipeline runs.\n\nYou write the files in the **Lakeflow Pipelines Editor**, a code editor in the workspace for pipeline projects. You find your pipelines under *Jobs & Pipelines*. Each run of a pipeline is called an **update**.',
      takeaways: [
        'A pipeline contains the datasets you define and the flows that load them.',
        'A pipeline consists of source code files and a configuration.',
        'One run of a pipeline is called an update.',
        'Unity Catalog governs the tables a pipeline creates like any other table.',
      ],
    },
    {
      id: 'diagram-pipeline',
      type: 'diagram',
      title: 'One pipeline, several declared tables',
      spec: {
        kind: 'flow',
        steps: [
          { label: 'Cloud files', sublabel: 'new orders land in a volume', tone: 'neutral' },
          { label: 'orders_raw', sublabel: 'streaming table · append-only', tone: 'accent' },
          { label: 'orders_valid', sublabel: 'streaming table · expectations applied', tone: 'accent' },
          { label: 'daily_revenue', sublabel: 'materialized view · total per day', tone: 'good' },
        ],
        arrows: ['ingest', 'clean', 'aggregate'],
      },
      caption:
        'You write three `CREATE` statements, in **any order**. The engine sees that `orders_valid` selects from `orders_raw`, and that `daily_revenue` selects from `orders_valid`. It builds this graph from those references. All three tables belong to **one pipeline**.',
    },
    {
      id: 'concept-settings',
      type: 'concept',
      title: 'The main pipeline settings',
      body: '• **Source code**: the files or folders that hold the definitions.\n• **Default catalog and schema**: where a dataset is stored when your code gives only its name. Older material calls this setting the **target**. A full three-level name stores the dataset somewhere else.\n• **Compute**: **serverless** by default for new pipelines. Classic clusters are also possible.\n• **Pipeline mode**: **triggered** (the default) processes the available data and then stops. **Continuous** keeps running to give low latency.\n• **Parameters and configuration**: key–value pairs. Use them to give your code a value that differs per environment, such as a source path, or to set Spark configuration values.\n• **Channel**: the version of the pipeline runtime. **Current** is the default. **Preview** lets you test upcoming runtime changes.',
      takeaways: [
        'The default catalog and schema replace the older "target" setting.',
        'New pipelines use serverless compute and triggered mode by default.',
      ],
    },
    {
      id: 'concept-streaming-table',
      type: 'concept',
      title: 'Streaming table: for append-only sources',
      body: 'The previous lesson introduced streaming tables. In a pipeline, you use a streaming table when the source is **append-only**: new records arrive, but existing records never change. Event streams, log files and new files in cloud storage are typical examples.\n\nThe pipeline processes each record **exactly once**. A checkpoint records how far the pipeline has read, and the pipeline manages that checkpoint for you. The work in each update therefore depends on how much data is new, not on the size of the table.',
      takeaways: [
        'Streaming tables are for append-only sources and process each record **exactly once**.',
        'The cost of an update depends on the amount of new data, not on the total data.',
        'A streaming table does not have to run continuously. It can also be updated on a schedule.',
      ],
    },
    {
      id: 'concept-materialized-view',
      type: 'concept',
      title: 'Materialized view: for changing sources and aggregates',
      body: 'Use a materialized view when rows in the source can **change**, through corrections, late updates or deletes. Also use one when the query **aggregates or joins** data. In both cases, new source data can change results that are already stored.\n\nEach update brings the materialized view in line with the current source data. You write the query, and the engine handles the refresh. On **serverless** compute, the engine can refresh incrementally. On classic compute, it recomputes the full result.',
      takeaways: [
        'A materialized view reflects **updates and deletes** in its sources.',
        'Aggregations and joins usually belong in a materialized view.',
        'Incremental refresh of a materialized view requires serverless compute.',
      ],
    },
    {
      id: 'mistake-choosing',
      type: 'mistake',
      title: 'How to choose: streaming table or materialized view',
      myth: '"Streaming tables are for real-time dashboards; materialized views are for batch reports. Pick based on how fresh the data needs to be."',
      reality:
        'Do not choose by freshness. Choose by **how the source changes** and what the query does.\n\n• The source only gets **new rows**: use a **streaming table**. It processes each new row once.\n• Existing rows can **change or be deleted**, or the query **aggregates**: use a **materialized view**. A total that is already stored must sometimes be corrected, and appending rows cannot correct it.\n\nBoth kinds of table can be updated hourly or continuously. How often they are updated depends on how you run the pipeline, not on the kind of table.',
    },
    {
      id: 'concept-vocabulary',
      type: 'concept',
      title: 'Flows, views and sinks',
      body: 'The pipeline documentation and exam questions use three more terms:\n\n• **Flow**: the process that reads a source, applies a query and writes to a target. `CREATE STREAMING TABLE … AS SELECT` creates a table and its flow in one statement. You can also define flows separately, for example to append several sources to one streaming table. **AUTO CDC**, covered in the next lesson, is a special flow that applies inserts, updates and deletes from a source.\n• **View** in a pipeline: a temporary dataset that is **not stored**. Use a view to name an intermediate step.\n• **Sink**: a streaming target **outside** the pipeline’s own tables. Examples are a topic in Kafka or Azure Event Hubs (message services), or an external Delta table.',
      takeaways: [
        'A flow reads a source, applies a query and writes to a target.',
        'A view in a pipeline is not stored. A sink is a target outside the pipeline.',
      ],
    },
    {
      id: 'concept-stream-keyword',
      type: 'concept',
      title: 'STREAM: read only new records',
      body: 'In a pipeline, the `STREAM` keyword decides how a source is read:\n\n• **With `STREAM`**, each update reads only the records added since the last update. Write `FROM STREAM(bronze_orders)` for a table and `FROM STREAM read_files(…)` for files. The query of a streaming table must read its source this way.\n• **Without `STREAM`**, as in `FROM bronze_orders`, the query sees the whole source. This is a batch read, and materialized views use it.\n\n`STREAM` expects an append-only source. If rows in a source Delta table are updated or deleted, the streaming read fails by default.',
      takeaways: [
        '`STREAM(x)` reads only new records. Streaming tables require it.',
        'Without `STREAM`, the query reads the whole source. Materialized views use this.',
      ],
    },
    {
      id: 'example-sql',
      type: 'example',
      title: 'What it looks like in SQL',
      intro:
        'The streaming table loads new files and drops rows without an order date. The materialized view sums the revenue per day:',
      code: {
        language: 'sql',
        content: `CREATE OR REFRESH STREAMING TABLE orders_valid(
  CONSTRAINT valid_date
  EXPECT (order_datetime IS NOT NULL AND length(order_datetime) > 0)
  ON VIOLATION DROP ROW
) AS
SELECT * FROM STREAM read_files("/Volumes/shop/landing/sales_orders", format => "json");

CREATE OR REFRESH MATERIALIZED VIEW daily_revenue AS
SELECT date(order_datetime) AS day, sum(amount) AS revenue
FROM orders_valid
GROUP BY 1;`,
      },
      explanation:
        'The code contains no loop, no checkpoint handling and no task order. `daily_revenue` selects from `orders_valid`, and that reference is enough for the engine to update `orders_valid` first. Both table names are given without a catalog and schema, so the tables are stored in the pipeline’s default catalog and schema.',
    },
    {
      id: 'concept-legacy-syntax',
      type: 'concept',
      title: 'Reading legacy DLT syntax',
      body: 'Older code and some exam questions use syntax from Delta Live Tables. Here is what each form means today:\n\n• `CREATE OR REFRESH LIVE TABLE x` is now `CREATE OR REFRESH MATERIALIZED VIEW x`.\n• `CREATE OR REFRESH STREAMING LIVE TABLE x` is now `CREATE OR REFRESH STREAMING TABLE x`.\n• `CREATE LIVE VIEW x` is now `CREATE TEMPORARY VIEW x`.\n• `FROM LIVE.orders_raw` is now `FROM orders_raw`. The `LIVE.` prefix meant "the dataset with this name in the same pipeline". Today, a name without a catalog and schema points to the pipeline’s default catalog and schema, so no prefix is needed.\n• `STREAM(LIVE.orders_raw)` is now `STREAM(orders_raw)`.\n\nIn Python, older code uses `import dlt` and `@dlt.table`. Both still work. The next lesson teaches the current Python module.',
      takeaways: [
        '`LIVE TABLE` is a materialized view. `STREAMING LIVE TABLE` is a streaming table.',
        '`LIVE.name` means a dataset in the same pipeline.',
      ],
    },
    {
      id: 'mcq-legacy',
      type: 'mcq',
      question:
        'An exam question shows this pipeline code:\n\n`CREATE OR REFRESH STREAMING LIVE TABLE orders_clean AS SELECT * FROM STREAM(LIVE.orders_raw) WHERE amount > 0`\n\nWhich statement is correct?',
      options: [
        { id: 'a', text: 'It defines a streaming table that incrementally reads `orders_raw` from the same pipeline.' },
        { id: 'b', text: 'It defines a materialized view that recomputes all of `orders_raw` on every update.' },
        { id: 'c', text: 'It defines a streaming table that reads `orders_raw` from a catalog named `LIVE`.' },
        { id: 'd', text: 'It defines a table that can be updated only when the pipeline runs in continuous mode.' },
      ],
      correct: ['a'],
      optionFeedback: {
        a: '`STREAMING LIVE TABLE` is the legacy name for a streaming table. `LIVE.` marks a dataset in the same pipeline, and `STREAM()` reads that dataset incrementally.',
        b: 'A materialized view would be `LIVE TABLE` in legacy syntax, with no `STREAM()` around the source.',
        c: '`LIVE` was a keyword that meant "this pipeline". It was not a catalog name.',
        d: '`STREAM()` controls how a source is read. Triggered or continuous mode is a separate pipeline setting, and a streaming table works in both.',
      },
      explanation:
        'In legacy Delta Live Tables SQL, `STREAMING LIVE TABLE` declared a streaming table, the prefix `LIVE.` pointed to a dataset in the same pipeline, and `STREAM()` read a source incrementally. The current form is `CREATE OR REFRESH STREAMING TABLE orders_clean AS SELECT * FROM STREAM(orders_raw) WHERE amount > 0`.',
      examObjective:
        'Understand the difference between, and how to build, Gold layer objects such as materialized views, views, streaming tables, and tables for BI and analytics teams in Unity Catalog.',
    },
    {
      id: 'concept-expectations',
      type: 'concept',
      title: 'Expectations: data-quality rules in a pipeline',
      body: 'An **expectation** is a data-quality rule on a dataset. It has a name, a SQL condition that each row should meet, and an action for rows that do not:\n\n`CONSTRAINT valid_date EXPECT (order_date IS NOT NULL) ON VIOLATION DROP ROW`\n\nThere are three actions:\n\n• **Warn** (no `ON VIOLATION` clause): the row is kept, and the violation is counted.\n• **`DROP ROW`**: the row is dropped and counted.\n• **`FAIL UPDATE`**: the update fails, and the change to the table is rolled back.\n\nWith warn and `DROP ROW`, the **event log** (the pipeline’s record of its runs) stores how many rows passed and failed each expectation, so you can follow data quality over time. `FAIL UPDATE` records no counts, because the update stops.',
      takeaways: [
        'An expectation has a name, a condition and an action.',
        'Warn and `DROP ROW` record passed and failed row counts in the event log. `FAIL UPDATE` does not.',
        'A condition can use the dataset’s columns and built-in SQL functions, but not a subquery on another table.',
      ],
    },
    {
      id: 'check-on-violation',
      type: 'truefalse',
      statement:
        'If you write an expectation without an `ON VIOLATION` clause, rows that fail it are dropped.',
      answer: false,
      explanation:
        'The default action is **warn**. Rows that fail the expectation are **kept**, and the number of violations is recorded in the pipeline’s event log. Rows are dropped only with `ON VIOLATION DROP ROW`, and the update fails only with `ON VIOLATION FAIL UPDATE`.',
    },
    {
      id: 'concept-running',
      type: 'concept',
      title: 'Scheduling and deploying a pipeline',
      body: 'Two other Databricks features run and deploy pipelines:\n\n• **Lakeflow Jobs** decides when a pipeline runs. A job can contain a **pipeline task**, which starts an update of the pipeline. The same job can also contain notebook, SQL and dashboard tasks. Module 4 covers Lakeflow Jobs.\n• **Declarative Automation Bundles** (formerly Databricks Asset Bundles) deploy a pipeline. A bundle is a project folder that defines the pipeline and other resources as code. You deploy the same bundle to the development, test and production environments. Module 5 covers bundles.',
      takeaways: [
        'A pipeline task in a job runs a pipeline on a schedule.',
        'A bundle deploys a pipeline to each environment.',
      ],
    },
    {
      id: 'mcq-choose',
      type: 'mcq',
      question:
        'A team ingests an append-only stream of purchase events and must publish revenue per region every hour. The region comes from a customer table whose rows are sometimes corrected later. Events with a null `customer_id` must be excluded, and the excluded rows must be counted. Which design fits?',
      options: [
        {
          id: 'a',
          text: 'Streaming table for the events, with an expectation using `ON VIOLATION DROP ROW`; materialized view for the revenue per region.',
        },
        {
          id: 'b',
          text: 'Materialized view for the events, with an expectation using `ON VIOLATION DROP ROW`; streaming table for the revenue per region.',
        },
        {
          id: 'c',
          text: 'Streaming table for the events, with the null rows removed in a `WHERE` clause; streaming table for the revenue per region.',
        },
        {
          id: 'd',
          text: 'Streaming table for the events, with an expectation that has no `ON VIOLATION` clause; materialized view for the revenue per region.',
        },
      ],
      correct: ['a'],
      optionFeedback: {
        a: 'The append-only events fit a streaming table. The aggregate depends on customer rows that can change, so it fits a materialized view. `DROP ROW` removes the null rows and counts them.',
        b: 'The two kinds of table are swapped. A streaming table fits the append-only events, and a materialized view fits the aggregate over data that can change.',
        c: 'A `WHERE` clause removes the rows without counting them. A streaming table also does not correct stored revenue when a customer’s region changes.',
        d: 'Without `ON VIOLATION`, the expectation only warns. The null rows are counted, but they stay in the table.',
      },
      explanation:
        'Each requirement decides one part of the design. An **append-only** source fits a streaming table. An **aggregate over data that can be corrected** fits a materialized view. Rows that must be **excluded and counted** need an expectation with `ON VIOLATION DROP ROW`.',
      examObjective:
        'Understand the difference between, and how to build, Gold layer objects such as materialized views, views, streaming tables, and tables for BI and analytics teams in Unity Catalog.',
    },
    {
      id: 'flash-violation',
      type: 'flashcard',
      front: 'What are the three actions for rows that fail a pipeline expectation, and which is the default?',
      back: '• **Warn** (the default, with no `ON VIOLATION` clause): keep the row and count the violation.\n• **`DROP ROW`**: drop the row and count it.\n• **`FAIL UPDATE`**: fail the update and roll back the change.',
    },
    {
      id: 'recap',
      type: 'recap',
      title: 'You can now read a pipeline',
      points: [
        'You declare **what each table contains**, and the engine works out the order of the steps.',
        'Delta Live Tables (DLT), Lakeflow Spark Declarative Pipelines and Lakeflow pipelines are the same product.',
        'A **pipeline** consists of source code files and a configuration. New pipelines are serverless and triggered by default. One run is called an update.',
        'A **streaming table** fits an append-only source and reads it with `STREAM`. A **materialized view** fits sources that change, and queries that aggregate.',
        'A flow loads data into a target, a view in a pipeline is not stored, and a sink is a target outside the pipeline.',
        'In legacy syntax, `LIVE TABLE` is a materialized view, `STREAMING LIVE TABLE` is a streaming table, and `LIVE.x` is a dataset in the same pipeline.',
        'An **expectation** checks each row. The default action is **warn**. The alternatives are `DROP ROW` and `FAIL UPDATE`.',
      ],
      closing:
        'Next: writing a complete pipeline in SQL and Python, applying source changes with AUTO CDC, and running and monitoring the pipeline. 🛠️',
    },
  ],
}
