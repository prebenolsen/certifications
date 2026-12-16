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
    'Declaring what each table should contain and letting the engine handle order, incremental reads, retries and quality checks; plus pipeline settings, the STREAM keyword, and legacy DLT syntax.',
  status: 'complete',
  cards: [
    {
      id: 'hook',
      type: 'scenario',
      eyebrow: 'Why this matters',
      title: 'The table nobody noticed had gone stale',
      body: 'You add a new silver table between bronze and gold. The new table works. Two weeks later someone spots that the gold dashboard has been a day behind ever since.\n\nThe cause: the new table was added to the job, but the *task order* was never updated, so gold kept running **before** the new silver step. Nothing failed or alerted. The numbers were quietly wrong.',
      atWork:
        'Hand-maintained ordering is where pipelines rot. Every new table is another chance to get the sequence wrong, and wrong-but-succeeding is the worst failure mode.',
    },
    {
      id: 'analogy-gps',
      type: 'analogy',
      title: 'Turn-by-turn notes vs a destination',
      body: 'Writing a pipeline as ordered steps is like driving with turn-by-turn notes you wrote yourself. The notes work until a road closes; then you rewrite the whole list.\n\nA **satnav** works the other way round. You give the satnav the **destination**; it works out the route and re-plans when something changes.\n\nLakeflow pipelines are the satnav. You declare *what each table should contain*; the engine derives the route.',
      mapping: [
        { from: 'Your handwritten turn list', to: 'Notebooks wired together in a fixed order' },
        { from: 'Typing in the destination', to: 'Declaring what each table should contain' },
        { from: 'The satnav planning the route', to: 'The engine deriving the dependency graph' },
        { from: 'Re-planning around a closed road', to: 'Retrying and reprocessing only what changed' },
      ],
    },
    {
      id: 'concept-declarative',
      type: 'concept',
      title: 'Declarative: the destination, not the directions',
      body: 'So far in this module, **you** controlled the order: read this, transform that, write there, then the next notebook.\n\nIn a pipeline you write, for each table, a query that says **what should be in that table**. You never say "run this after that". The engine sees that `silver_orders` selects from `bronze_orders` and derives the order itself. The engine also handles what you would otherwise hand-code: checkpoints for incremental reads, retries, and compute.',
      takeaways: [
        'You describe the **result**; the engine derives the **procedure**.',
        'Dependencies come from your queries; nothing to keep in sync by hand.',
        'Add a table in the middle and the graph re-derives itself.',
      ],
    },
    {
      id: 'concept-names',
      type: 'concept',
      title: 'One product, four names',
      body: 'No product in the exam material has been renamed more often:\n\n• **Delta Live Tables (DLT)**: the original name, still everywhere in blogs, courses and older questions.\n• **Lakeflow Declarative Pipelines**, then **Lakeflow Spark Declarative Pipelines**: the latter is what the current **exam guide** says.\n• **Lakeflow pipelines**: what the current documentation says.\n\nThe product is the transformation member of the Lakeflow family, built on the open-source **Apache Spark Declarative Pipelines** framework. All four names mean the same thing.',
      takeaways: [
        'DLT = Lakeflow (Spark) Declarative Pipelines = Lakeflow pipelines.',
        'Open-source core: Apache Spark Declarative Pipelines.',
      ],
    },
    {
      id: 'concept-pipeline',
      type: 'concept',
      title: 'What "a pipeline" actually is',
      body: 'A **pipeline** is the unit you develop, deploy and run: a **container** for the datasets defined inside it (streaming tables, materialized views, temporary views) and the flows that feed them.\n\nPhysically it is **a set of source code files plus a configuration**. The files hold the dataset definitions, in SQL or Python. You edit the files in the **Lakeflow Pipelines Editor** under *Jobs & Pipelines*, or as notebooks. The configuration says how and where the pipeline runs. Each run is called an **update**.',
      takeaways: [
        'A pipeline **contains** the datasets you declare in it.',
        'Pipeline = source files + configuration; a run = an update.',
        'A pipeline’s output tables are governed by Unity Catalog like any others.',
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
          { label: 'daily_revenue', sublabel: 'materialized view · recomputed', tone: 'good' },
        ],
        arrows: ['ingest', 'clean', 'aggregate'],
      },
      caption:
        'You write three `CREATE` statements, in **any order**. The engine sees that each selects from the one before it and builds this graph itself. All three live in **one pipeline**.',
    },
    {
      id: 'concept-settings',
      type: 'concept',
      title: 'The settings that matter',
      body: '• **Source code**: the files or folders holding the definitions.\n• **Default catalog and schema**: where datasets with unqualified names are published in Unity Catalog. Older material calls this setting the pipeline’s **target**. A dataset can still be written elsewhere with a fully qualified name.\n• **Compute**: **serverless** by default for new pipelines; classic clusters are still possible.\n• **Pipeline mode**: **triggered** (the default: process what is available, then stop) or **continuous** (keep running for low latency).\n• **Configuration**: key–value parameters your code reads, such as a source path per environment.\n• **Channel**: Current (default) or Preview runtime.',
      takeaways: [
        'Default catalog + schema = the old "target".',
        'Serverless and triggered are the defaults.',
      ],
    },
    {
      id: 'concept-streaming-table',
      type: 'concept',
      title: 'Streaming table: for data that only ever arrives',
      body: 'You met streaming tables as gold objects. Inside a pipeline you declare one for an **append-only** source (event streams, log files, new files in cloud storage). Each incoming record is processed **exactly once** and never revisited.\n\nSo work stays proportional to *what arrived*, not to the size of the table. The pipeline keeps the checkpoint that remembers how far it has read.',
      takeaways: [
        'Append-only sources; **exactly-once** processing per record.',
        'Cost scales with new data, not total data.',
        '"Streaming" is about the processing model; it doesn’t have to run continuously.',
      ],
    },
    {
      id: 'concept-materialized-view',
      type: 'concept',
      title: 'Materialized view: for results that must stay correct',
      body: 'A materialized view is the counterpart for data that does not simply append: a table defined by a query and **recomputed as needed** to match its sources, incrementally when the engine can.\n\nUse a materialized view when upstream rows can **change** (corrections, late updates, deletes), or when the query aggregates or joins in ways appending cannot express. The engine keeps the view consistent; you write no refresh logic.',
      takeaways: [
        'A materialized view handles **updates and deletes** upstream; a streaming table cannot.',
        'Aggregations and joins usually want a materialized view.',
        'You declare the query once; refreshing is the engine’s problem.',
      ],
    },
    {
      id: 'mistake-choosing',
      type: 'mistake',
      title: 'How to choose: streaming table or materialized view',
      myth: '"Streaming tables are for real-time dashboards; materialized views are for batch reports. Pick based on how fresh the data needs to be."',
      reality:
        'Freshness is not the deciding question; **what the source does** is.\n\n• Does the source only ever **append**? → **streaming table**. Cheap, exactly-once, work proportional to new rows.\n• Can existing rows **change or disappear**, or does the query **aggregate**? → **materialized view**, because appending cannot express "that number went down".\n\nBoth kinds of table can run hourly or continuously. Freshness is a setting; the source’s behavior is the constraint.',
    },
    {
      id: 'concept-vocabulary',
      type: 'concept',
      title: 'Flows, views and sinks',
      body: 'Three more words appear in pipeline docs and questions:\n\n• **Flow**: the unit of processing that reads a source, applies logic and writes to a target. Usually invisible: `CREATE STREAMING TABLE … AS SELECT` declares the table and its flow in one go. Explicit flows let several sources append into one streaming table. AUTO CDC is a flow type.\n• **View** (in a pipeline): a temporary, **not persisted** dataset that names an intermediate step without storing it.\n• **Sink**: a streaming target **outside** the pipeline’s own tables, such as a Kafka or Event Hubs topic, or an external Delta table.',
      takeaways: [
        'Flow = read → transform → write; often implicit.',
        'Pipeline view = not persisted; sink = external target.',
      ],
    },
    {
      id: 'concept-stream-keyword',
      type: 'concept',
      title: 'STREAM(): read incrementally',
      body: 'Inside a pipeline, how you read a source decides how it is processed:\n\n• `FROM STREAM(bronze_orders)` or `FROM STREAM read_files(…)` reads the source **as a stream**: each run sees only records added since the last run. A streaming table’s query **must** read this way.\n• `FROM bronze_orders` without `STREAM` is a **batch** read of the whole source, which is what a materialized view does.\n\nSo `STREAM` switches between "process what’s new" and "look at everything". `STREAM` treats the source as append-only even if the source is an ordinary Delta table, which is why the source must not have rows updated or deleted.',
      takeaways: [
        'STREAM(x) = incremental, new records only. Required for streaming tables.',
        'No STREAM = full batch read (materialized views).',
      ],
    },
    {
      id: 'example-sql',
      type: 'example',
      title: 'What it looks like in SQL',
      intro:
        'A streaming table that reads new files as they land and refuses rows without a valid date, and an aggregate on top:',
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
        'Note what is **absent**: no loop, no checkpoint handling, no "run this after that", no refresh schedule. `daily_revenue` reads from `orders_valid`, and that is the entire dependency declaration. Both names are unqualified, so they publish to the pipeline’s default catalog and schema.',
    },
    {
      id: 'concept-legacy-syntax',
      type: 'concept',
      title: 'Reading legacy DLT syntax',
      body: 'Older code and many exam questions use DLT-era keywords. Translate them:\n\n• `CREATE OR REFRESH LIVE TABLE x` (or `CREATE LIVE TABLE`) → today `CREATE OR REFRESH MATERIALIZED VIEW x`.\n• `CREATE OR REFRESH STREAMING LIVE TABLE x` → `CREATE OR REFRESH STREAMING TABLE x`.\n• `CREATE LIVE VIEW` → `CREATE TEMPORARY VIEW`.\n• **`LIVE.` prefix**, as in `FROM LIVE.orders_raw`, meant "the dataset of that name defined **in this pipeline**". Today’s default publishing mode doesn’t need the prefix: an unqualified name resolves to the pipeline’s default catalog and schema.\n• `STREAM(LIVE.orders_raw)` → `STREAM(orders_raw)`.\n\nPython: `import dlt` and `@dlt.table` still work; the current module is covered in the next lesson.',
      takeaways: [
        'LIVE TABLE = materialized view; STREAMING LIVE TABLE = streaming table.',
        '`LIVE.name` = a dataset in the same pipeline (legacy prefix).',
      ],
    },
    {
      id: 'mcq-legacy',
      type: 'mcq',
      question:
        'An exam question shows this pipeline code:\n\n`CREATE OR REFRESH STREAMING LIVE TABLE orders_clean AS SELECT * FROM STREAM(LIVE.orders_raw) WHERE amount > 0`\n\nWhich statement is correct?',
      options: [
        { id: 'a', text: 'It defines a streaming table that incrementally reads `orders_raw`, a dataset defined in the same pipeline; today it would be written `CREATE OR REFRESH STREAMING TABLE orders_clean AS SELECT * FROM STREAM(orders_raw) WHERE amount > 0`.' },
        { id: 'b', text: 'It defines a materialized view that recomputes all of `orders_raw` on every update.' },
        { id: 'c', text: '`LIVE.orders_raw` refers to a table in a catalog named `LIVE`.' },
        { id: 'd', text: '`STREAM()` makes the pipeline run in continuous mode.' },
      ],
      correct: ['a'],
      optionFeedback: {
        a: '`STREAMING LIVE TABLE` is the legacy spelling of a streaming table, `LIVE.` marks a dataset from the same pipeline, and `STREAM()` reads it incrementally.',
        b: 'A materialized view would be `LIVE TABLE` (now `MATERIALIZED VIEW`) with a batch read. `STREAMING` and `STREAM()` make this table incremental.',
        c: '`LIVE` was a keyword meaning "this pipeline", not a catalog name.',
        d: '`STREAM()` controls how a source is read (incrementally). Triggered vs continuous is a pipeline setting.',
      },
      explanation:
        'In legacy Delta Live Tables SQL, `CREATE STREAMING LIVE TABLE` declared a streaming table, `LIVE.<name>` referenced a dataset defined in the same pipeline, and `STREAM()` read a source incrementally. Current syntax is `CREATE OR REFRESH STREAMING TABLE … FROM STREAM(<name>)`.',
      examObjective:
        'Understand the difference between, and how to build, Gold layer objects such as materialized views, views, streaming tables, and tables for BI and analytics teams in Unity Catalog.',
    },
    {
      id: 'concept-expectations',
      type: 'concept',
      title: 'Expectations: quality rules that report, not just block',
      body: 'An **expectation** is a data-quality rule attached to a dataset: a name, a SQL boolean condition, and what to do when a row fails it.\n\n`CONSTRAINT valid_date EXPECT (order_date IS NOT NULL) ON VIOLATION DROP ROW`\n\nThree actions:\n• No clause = **warn**: row kept, violation counted.\n• **`DROP ROW`**: row discarded, counted.\n• **`FAIL UPDATE`**: the update stops and its changes roll back.\n\nThe value is **measurement** as much as enforcement: every run records how many rows passed and failed each expectation, so data quality becomes a number you can watch.',
      takeaways: [
        'An expectation = a name, a condition, and an action.',
        'Violations are **counted per run** in the pipeline event log.',
        'An expectation’s condition can use columns and built-in functions, but **no subqueries**.',
      ],
    },
    {
      id: 'check-on-violation',
      type: 'truefalse',
      statement:
        'If you write an expectation without an `ON VIOLATION` clause, rows that fail it are dropped.',
      answer: false,
      explanation:
        'The default is **warn**, not drop. Violating rows are **kept** and the violation count is recorded in the event log. You get `DROP ROW` or `FAIL UPDATE` only by asking for them: a favorite exam trap, and a real-world one.',
    },
    {
      id: 'concept-running',
      type: 'concept',
      title: 'How a pipeline gets run, and shipped',
      body: 'A pipeline does not schedule itself. Two things connect it to the rest of the platform:\n\n• **Lakeflow Jobs** runs the pipeline: a job can contain a **pipeline task** that triggers an update, alongside notebook, SQL and dashboard tasks. Pipelines answer *what*; jobs answer *when*.\n• **Declarative Automation Bundles** (formerly Databricks Asset Bundles) ship the pipeline. A `databricks.yml` project declares the pipeline and other resources as code, promoted through dev, test and prod.',
      takeaways: [
        'Pipeline task in a job = how a pipeline is scheduled.',
        'Bundles = how a pipeline moves between environments.',
      ],
    },
    {
      id: 'mcq-choose',
      type: 'mcq',
      question:
        'A team ingests an append-only clickstream and must publish an hourly revenue-by-region figure. Customer records upstream are occasionally corrected retroactively, and rows with a null region must be excluded and the exclusions counted. Which design fits?',
      options: [
        {
          id: 'a',
          text: 'Streaming table for the clickstream with an expectation using `ON VIOLATION DROP ROW`; materialized view for the revenue aggregate.',
        },
        {
          id: 'b',
          text: 'Materialized view for the clickstream; streaming table for the revenue aggregate.',
        },
        {
          id: 'c',
          text: 'Streaming tables for both, with the null regions filtered in a `WHERE` clause.',
        },
        {
          id: 'd',
          text: 'Two notebooks scheduled an hour apart, with the second reading the first table.',
        },
      ],
      correct: ['a'],
      optionFeedback: {
        a: 'Append-only source → streaming table. Aggregate over data that can be corrected → materialized view. Exclude-and-count → an expectation with `DROP ROW`.',
        b: 'Backwards: the append-only source is what a streaming table is for, and an aggregate over changeable data is what a materialized view is for.',
        c: 'A `WHERE` clause silently discards the rows. The requirement was to **count** the exclusions, which is what an expectation gives you.',
        d: 'This is the hand-ordered design pipelines replace, and it brings back the ordering bug they exist to remove.',
      },
      explanation:
        'Three requirements, three decisions: **append-only** → streaming table · **retroactive corrections + aggregation** → materialized view · **exclude and count** → expectation with `ON VIOLATION DROP ROW`.',
      examObjective:
        'Understand the difference between, and how to build, Gold layer objects such as materialized views, views, streaming tables, and tables for BI and analytics teams in Unity Catalog.',
    },
    {
      id: 'flash-violation',
      type: 'flashcard',
      front: 'Name the three `ON VIOLATION` behaviors for a pipeline expectation, and the default.',
      back: '**warn** (the default when the clause is omitted: rows kept, violations counted), **`DROP ROW`**, and **`FAIL UPDATE`** (stop the update and roll it back).',
    },
    {
      id: 'recap',
      type: 'recap',
      title: 'You can now read a pipeline',
      points: [
        'Declare **what each table contains**; the engine derives the order. DLT = Lakeflow (Spark) Declarative Pipelines = Lakeflow pipelines.',
        'A **pipeline** = source files + configuration (default catalog/schema, serverless, triggered or continuous); a run is an update.',
        '**Streaming table** = append-only source, exactly-once, read with `STREAM()`. **Materialized view** = rows can change, or the query aggregates.',
        'Flow = read → write; pipeline view = not persisted; sink = external target.',
        'Legacy: `LIVE TABLE` = MV, `STREAMING LIVE TABLE` = ST, `LIVE.x` = dataset in this pipeline.',
        '**Expectations** validate and *count*; default **warn**, or `DROP ROW` / `FAIL UPDATE`.',
      ],
      closing:
        'You can read a pipeline. Next: writing a pipeline in SQL and Python, handling CDC with AUTO CDC, and running and debugging the result. 🛠️',
    },
  ],
}
