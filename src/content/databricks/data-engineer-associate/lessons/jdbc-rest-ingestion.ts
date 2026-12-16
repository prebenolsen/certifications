import type { Lesson } from '@/types/content'

/**
 * Lesson: custom ingestion with JDBC and REST clients in notebooks — JDBC read
 * options, secrets, parallel reads, fetchsize, SQL USING JDBC, REST pulls with
 * pagination and high-watermarks, landing raw vs Delta, scheduling with
 * Lakeflow Jobs.
 * Maps to exam Section 2 (use JDBC/ODBC or REST clients in notebooks to land
 * data into cloud storage or Unity Catalog–governed tables, orchestrated with
 * Lakeflow Jobs).
 *
 * Added in the v2 rebuild: the old course covered this in two sentences.
 */
export const jdbcRestIngestionLesson: Lesson = {
  id: 'jdbc-rest-ingestion',
  title: 'Custom pulls: JDBC and REST',
  summary:
    'Reading databases over JDBC (secrets, parallel reads, fetchsize) and landing REST API data incrementally, scheduled with Lakeflow Jobs.',
  status: 'complete',
  cards: [
    {
      id: 'hook',
      type: 'scenario',
      eyebrow: 'Why this matters',
      title: 'The two-hour read of a 20-million-row table',
      body: 'A vendor’s inventory database has no managed connector and no Lakehouse Federation support, so an engineer writes `spark.read.format("jdbc")` against the database. The read takes **two hours**. The cluster has 64 cores; the Spark UI shows **one task** running. The database team reports thousands of tiny network round trips.\n\nTwo default settings caused the slow read, and both are exam material. JDBC reads are **single-threaded** unless told otherwise. And drivers fetch **very few rows per round trip** by default.',
      atWork:
        'Custom pulls are the last resort in the ingestion order, but every data team has a few, and custom pulls are the ones that break at 3 a.m.',
    },
    {
      id: 'concept-jdbc',
      type: 'concept',
      title: 'Spark’s JDBC source',
      body: '**JDBC** is the standard Java API for relational databases, and almost every database ships a JDBC driver. Spark’s `jdbc` source uses that driver to run a query on the database and turn the result into a DataFrame. Write that DataFrame to Delta and the data is in the lakehouse. (**ODBC** is the same idea for non-Java clients; BI tools usually use ODBC to connect *to* Databricks.)\n\nThe essential options:\n• **`url`** — the JDBC connection string, such as `jdbc:postgresql://host:5432/shop`;\n• **`dbtable`** — what to read;\n• **`user`** / **`password`**.\nSpark reads the column names and types from the database, so no schema is needed.',
      takeaways: [
        '`spark.read.format("jdbc")` + `url`, `dbtable`, `user`, `password`.',
        'Schema comes from the database.',
        'The driver JAR must be available on the compute (many common drivers are built in).',
      ],
    },
    {
      id: 'example-jdbc',
      type: 'example',
      title: 'A JDBC read, done properly',
      code: {
        language: 'python',
        content:
          'from pyspark.sql import functions as F\n\norders = (spark.read.format("jdbc")\n    .option("url", "jdbc:postgresql://pg.internal:5432/shop")\n    .option("dbtable", "public.orders")\n    .option("user",     dbutils.secrets.get(scope="vendor-db", key="user"))\n    .option("password", dbutils.secrets.get(scope="vendor-db", key="password"))\n    .option("fetchsize", "10000")\n    .load())\n\n(orders.withColumn("ingested_at", F.current_timestamp())\n    .write.mode("overwrite")\n    .saveAsTable("main.bronze.vendor_orders"))',
      },
      explanation:
        'Credentials come from a **secret scope**, never from the notebook text. The `saveAsTable` write is the action that runs the read.',
    },
    {
      id: 'concept-secrets',
      type: 'concept',
      title: 'Credentials belong in a secret scope',
      body: 'A **secret scope** is a named, access-controlled store of key–value secrets in the workspace (covered with notebooks and `dbutils`). `dbutils.secrets.get(scope, key)` returns the value at run time; in SQL, the `secret(scope, key)` function returns the same value.\n\nDatabricks recommends secrets for all database credentials. If code prints a secret, the notebook shows **`[REDACTED]`** instead. Redaction is a best-effort guard, not a reason to print secrets. A password in notebook text ends up in revision history, Git, and every copy of the notebook.',
      takeaways: [
        '`dbutils.secrets.get("scope", "key")` in Python; `secret(\'scope\', \'key\')` in SQL.',
        'Printed secrets show as `[REDACTED]`.',
        'Grant READ on the scope to whoever runs the job, such as its service principal.',
      ],
    },
    {
      id: 'concept-dbtable-query',
      type: 'concept',
      title: 'dbtable vs query: let the database filter',
      body: '**`dbtable`** names what to read: a table (`public.orders`) or a **parenthesized subquery with an alias**, such as `(SELECT * FROM orders WHERE updated_at > \'2026-12-01\') AS o`. **`query`** takes the subquery text directly, without the alias. Use `dbtable` or `query`, not both.\n\nEither way the SQL runs **on the database**, so only matching rows cross the network. Spark also pushes simple filters and column selections down automatically. Filter at the source, not after loading.\n\nOne restriction: `query` cannot be combined with parallel reads (`partitionColumn`). If you need a custom query and parallel reads, use the subquery form of `dbtable`.',
      takeaways: [
        '`dbtable` = table name or `(subquery) alias`. `query` = subquery text.',
        'Filtering happens in the database, not in Spark.',
        'Parallel reads need `dbtable`, not `query`.',
      ],
    },
    {
      id: 'concept-parallel',
      type: 'concept',
      title: 'Parallel reads: four options that go together',
      body: 'By default Spark opens **one connection** and reads the whole result into **one partition**: one task, one core, however large the cluster. To read in parallel, set all four of these options:\n\n• **`partitionColumn`**: a numeric, date or timestamp column, ideally indexed and evenly distributed.\n• **`lowerBound`** and **`upperBound`**: the value range to split.\n• **`numPartitions`**: how many slices to read, and therefore how many **concurrent connections** to the database.\n\nSpark splits the range into equal strides and runs one query per slice (`WHERE id >= 1 AND id < 125001`, …), each in its own task. Docs advice: on small clusters, match `numPartitions` to the cluster’s cores. Be wary of going above about 50 partitions, because each partition is another open connection to a production database.',
      takeaways: [
        'Default = single connection, single task.',
        '`partitionColumn`, `lowerBound`, `upperBound` and `numPartitions` are required together.',
        '`numPartitions` = parallel tasks = concurrent DB connections.',
      ],
    },
    {
      id: 'mistake-bounds',
      type: 'mistake',
      title: '“lowerBound and upperBound filter the rows”',
      myth: '“With `lowerBound` = 1 and `upperBound` = 1,000,000, only orders with ids in that range are read.”',
      reality:
        'The bounds only set the **stride** of the slices. **Every row is still read.** Values below `lowerBound` go into the first partition, and values above `upperBound` into the last partition. Set bounds far from the real range and one partition gets most of the table: back to a single slow task, now with skew. To *filter*, put a `WHERE` in the `dbtable` subquery.',
    },
    {
      id: 'concept-fetchsize',
      type: 'concept',
      title: 'fetchsize: rows per round trip',
      body: '**`fetchsize`** is how many rows the driver pulls from the database per network round trip. Many drivers default very low. **Oracle’s default is 10 rows**, so a 20-million-row read makes two million round trips. The time goes to network latency while the CPUs on both sides sit idle.\n\nRaising `fetchsize` to hundreds or thousands of rows cuts round trips by orders of magnitude; going from 10 to 100 rows alone is roughly a 10× reduction. Set `fetchsize` too high, and each task holds a huge batch in memory, risking an out-of-memory error. Thousands of rows is a common sweet spot.',
      takeaways: [
        'Low `fetchsize` → many round trips → slow, idle CPUs.',
        'Raise `fetchsize` to hundreds or thousands of rows; too high risks an out-of-memory error.',
        '`fetchsize` is a read option; `batchsize` is the matching option for JDBC writes.',
      ],
    },
    {
      id: 'example-parallel',
      type: 'example',
      title: 'Parallel, filtered, and tuned',
      code: {
        language: 'python',
        content:
          'recent = (spark.read.format("jdbc")\n    .option("url", jdbc_url)\n    .option("dbtable", "(SELECT * FROM orders WHERE updated_at >= \'2026-12-01\') AS o")\n    .option("user", user).option("password", pwd)\n    .option("partitionColumn", "order_id")   # indexed, evenly spread\n    .option("lowerBound", "1")\n    .option("upperBound", "20000000")        # ~ the real min/max\n    .option("numPartitions", "16")           # 16 tasks, 16 connections\n    .option("fetchsize", "5000")\n    .load())',
      },
      explanation:
        'The `WHERE` in the subquery filters at the source. The bounds only split the work into 16 slices of about 1.25 million ids each.',
    },
    {
      id: 'mcq-bounds',
      type: 'mcq',
      question:
        'An engineer reads a table whose `order_id` values run from 1 to 5,000,000, with `partitionColumn` = `order_id`, `lowerBound` = 1, `upperBound` = 1,000,000 and `numPartitions` = 8. What happens?',
      options: [
        { id: 'a', text: 'Only rows with `order_id` between 1 and 1,000,000 are read.' },
        { id: 'b', text: 'All rows are read; the last partition receives every row with `order_id` above about 875,000, so one task does most of the work.' },
        { id: 'c', text: 'The read fails because rows exist outside the bounds.' },
        { id: 'd', text: 'Spark detects the real range and rebalances the 8 partitions evenly.' },
      ],
      correct: ['b'],
      optionFeedback: {
        a: 'Bounds set the stride, not a filter. Rows outside the range are still read.',
        b: 'Correct: the stride is ~125,000, so the eighth slice is `order_id >= ~875,001` with no upper limit: about 4.1 million rows in one task.',
        c: 'The read does not fail: out-of-range values simply fall into the first or last partition.',
        d: 'Spark does not inspect the data to pick bounds; it uses the bounds given.',
      },
      explanation:
        'For parallel JDBC reads, `lowerBound` and `upperBound` only decide how the `partitionColumn` range is split into `numPartitions` equal strides. **The bounds do not filter**: values below the lower bound go into the first partition, and values above the upper bound into the last partition. Set the bounds close to the column’s real min and max, and filter with a `WHERE` in the `dbtable` subquery.',
      examObjective:
        'Use JDBC/ODBC or REST clients in notebooks to land data into cloud storage or directly into Unity Catalog–governed tables, usually orchestrated and scheduled with Lakeflow Jobs.',
    },
    {
      id: 'concept-sql-jdbc',
      type: 'concept',
      title: 'The SQL form: USING JDBC',
      body: 'SQL can register a JDBC source too: `CREATE TEMPORARY VIEW pg_orders USING JDBC OPTIONS (url \'…\', dbtable \'public.orders\', user \'…\', password \'…\')`.\n\nThat view **copies nothing**: every query against the view runs on the database. To land the data, copy the rows into Delta, for example with `CREATE OR REPLACE TABLE main.bronze.vendor_orders AS SELECT * FROM pg_orders`. Older material uses `CREATE TABLE … USING JDBC` for the same pointer object.\n\nPassing credentials safely is awkward in the SQL form, one more reason the Python form with `dbutils.secrets.get` is the norm. For SQL access to a supported database *without* copying, **Lakehouse Federation** is the governed way. Databricks recommends federation over JDBC wherever the source is supported.',
      takeaways: [
        '`USING JDBC` = live pointer to the database, not a copy.',
        'To land a Delta copy, run a CTAS from the JDBC view.',
        'Supported database + no copy needed → Lakehouse Federation instead.',
      ],
    },
    {
      id: 'concept-rest',
      type: 'concept',
      title: 'REST APIs: Python on the driver',
      body: 'For an HTTP API, the notebook uses an ordinary Python client such as `requests`. The code must:\n• call the endpoint with an auth header, using a token from a secret scope;\n• handle **pagination**: keep requesting the next page until no page is left;\n• respect **rate limits**: back off on HTTP 429.\n\nThis code runs on the **driver** as plain Python, not across executors. Running on the driver is fine for the thousands to low millions of records most APIs return. Two places to land the result:\n\n• **Raw JSON files in a volume** (`/Volumes/main/raw/landing/vendor_api/2026-12-12T03.json`). The untouched response is kept for replay, and Auto Loader can ingest it into bronze like any other file feed.\n• **Directly into a Delta table**: build a DataFrame from the records and append or `MERGE`. This route has fewer moving parts, but the raw payload is gone.',
      takeaways: [
        'REST pull = Python `requests` on the driver, with pagination and back-off.',
        'Land raw JSON in a volume (replayable) or write straight to Delta.',
      ],
    },
    {
      id: 'concept-watermark-pull',
      type: 'concept',
      title: 'Incremental pulls: keep a high-watermark',
      body: 'Re-pulling a whole API or table every run is slow, costly and hard on the source. Make the pull incremental with a **high-watermark**: the largest change timestamp (or id) already loaded.\n\nEach run:\n1. Read the watermark, from a small Delta control table or `SELECT max(updated_at)` on the target.\n2. Request only newer records: `?updated_since=…` or `WHERE updated_at > …`.\n3. Write those records.\n4. Advance the watermark **only after the write succeeds**.\nChanged records come back again, so apply the records with **`MERGE`** on the business key, not a blind append. A retried run then cannot duplicate rows.',
      takeaways: [
        'Watermark = last change timestamp loaded; store the watermark durably.',
        'Advance the watermark only after a successful write.',
        'Upsert with MERGE so retries are idempotent.',
      ],
    },
    {
      id: 'example-rest',
      type: 'example',
      title: 'An incremental REST pull',
      code: {
        language: 'python',
        content:
          'import json, requests\n\ntoken = dbutils.secrets.get("vendor-api", "token")\nsince = spark.sql("SELECT coalesce(max(updated_at), \'1970-01-01\') FROM main.bronze.vendor_items").first()[0]\n\nrecords, url = [], f"https://api.vendor.com/v2/items?updated_since={since}"\nwhile url:                                            # follow pagination\n    r = requests.get(url, headers={"Authorization": f"Bearer {token}"}, timeout=30)\n    r.raise_for_status()\n    body = r.json()\n    records += body["items"]\n    url = body.get("next")\n\n# Land the raw payload in a volume (replayable) …\ndbutils.fs.put(f"/Volumes/main/raw/landing/vendor_api/{run_ts}.json",\n               "\\n".join(json.dumps(x) for x in records))\n# … and/or upsert into the bronze Delta table with MERGE on the item id.',
      },
      explanation:
        'The raw file is written as **JSON Lines** (one record per line), so Auto Loader or `read_files` can read it directly. `run_ts` would come from a job parameter, which keeps re-runs of the same job run deterministic.',
    },
    {
      id: 'concept-schedule',
      type: 'concept',
      title: 'Orchestrate the pull with Lakeflow Jobs',
      body: 'A custom pull is a notebook; **Lakeflow Jobs** turns that notebook into a production process. Make the notebook a **task** in a job with a **schedule**, **retries** for transient network failures, **failure notifications**, and job **parameters** for things like the start date or environment. Run the job as a **service principal**, not a person, with `READ` on the secret scope and `MODIFY` on the target table.\n\nDownstream tasks (Auto Loader into bronze, then transformations) can depend on the pull task, so the whole chain runs in order. Module 4 covers jobs in detail.',
      takeaways: [
        'Notebook task + schedule + retries + alerts.',
        'Run the job as a service principal with least privilege.',
        'Chain downstream tasks after the pull.',
      ],
    },
    {
      id: 'concept-prefer',
      type: 'concept',
      title: 'Custom code comes last',
      body: 'Every custom pull is code your team owns: driver upgrades, schema changes, pagination quirks, credential rotation, retries. So the ingestion order is:\n\n1. **Managed connector** (Lakeflow Connect) if the source has a managed connector: CDC, history, deletes, no code.\n2. **Lakehouse Federation** if the database is supported and querying in place is enough.\n3. **Partner connector** if the company already uses a partner tool that covers the source.\n4. **JDBC / REST in a notebook**, scheduled by Lakeflow Jobs, for everything else.',
      takeaways: [
        'Managed connector → federation → partner tool → custom code.',
        'JDBC/REST notebooks are for the long tail.',
      ],
    },
    {
      id: 'tf-redacted',
      type: 'truefalse',
      statement:
        'If a notebook prints the value returned by `dbutils.secrets.get(scope="vendor-db", key="password")`, the output shows `[REDACTED]` instead of the password.',
      answer: true,
      explanation:
        'Databricks **redacts secret values** in notebook output as a best-effort safeguard. Secrets still reach the code that uses them, for example as a JDBC `password` option; only displayed output is masked. Credentials should always come from a **secret scope** (`dbutils.secrets.get` in Python, `secret()` in SQL), never typed into a notebook.',
    },
    {
      id: 'mcq-fetchsize',
      type: 'mcq',
      question:
        'A JDBC read from Oracle is already split into 16 partitions, yet it is still slow. Executors and the database both show low CPU use, and the network shows a very large number of small requests. Which change is most likely to help?',
      options: [
        { id: 'a', text: 'Increase `fetchsize` from the driver default to several thousand rows.' },
        { id: 'b', text: 'Increase `numPartitions` to 500.' },
        { id: 'c', text: 'Switch from `dbtable` to the `query` option.' },
        { id: 'd', text: 'Enable Photon on the cluster.' },
      ],
      correct: ['a'],
      optionFeedback: {
        a: 'Correct: Oracle’s driver fetches 10 rows per round trip by default; raising `fetchsize` cuts round trips by orders of magnitude.',
        b: '500 concurrent connections would overload the database (docs advise caution above about 50), and each connection would still make tiny round trips.',
        c: '`query` changes how the SQL is passed, not how rows are fetched, and `query` cannot be combined with `partitionColumn`.',
        d: 'Photon speeds up computation; this read is waiting on the network, not on CPU.',
      },
      explanation:
        '**`fetchsize`** sets how many rows a JDBC driver returns per network round trip. Many drivers default very low (**Oracle: 10 rows**), so large reads spend their time on round-trip latency while both sides sit idle. Raising `fetchsize` to hundreds or thousands of rows is the standard fix; too high a value risks executor memory pressure.',
      examObjective:
        'Use JDBC/ODBC or REST clients in notebooks to land data into cloud storage or directly into Unity Catalog–governed tables, usually orchestrated and scheduled with Lakeflow Jobs.',
    },
    {
      id: 'flash-parallel',
      type: 'flashcard',
      front: 'Which four JDBC options enable a parallel read, and what do the bounds actually do?',
      back: '`partitionColumn`, `lowerBound`, `upperBound`, `numPartitions`, all four options together. The bounds set the **stride** of the slices; they **do not filter** rows (out-of-range values land in the first or last partition).',
    },
    {
      id: 'recap',
      type: 'recap',
      title: 'You can now write the custom pull properly',
      points: [
        'JDBC: `url`, `dbtable` (table or `(subquery) alias`) or `query`, credentials from `dbutils.secrets.get`.',
        'Default read = one connection, one task. Parallel = `partitionColumn` + bounds + `numPartitions`; bounds don’t filter.',
        '`fetchsize` = rows per round trip; driver defaults are tiny (Oracle: 10 rows).',
        '`USING JDBC` is a live pointer to the database; use CTAS to land a copy, or Lakehouse Federation if the database is supported.',
        'REST: `requests` on the driver, pagination, back-off; land raw JSON in a volume or write to Delta.',
        'High-watermark + MERGE for incremental, idempotent pulls; schedule with Lakeflow Jobs.',
      ],
      closing: 'Module 2 done: the data is in bronze. Module 3 turns it into something trustworthy: **bronze → silver → gold** with PySpark and SQL. 🔄',
    },
  ],
}
