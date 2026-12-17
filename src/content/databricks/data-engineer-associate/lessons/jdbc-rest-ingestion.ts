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
    'Reading databases over JDBC (secrets, parallel reads, fetchsize), loading data from REST APIs incrementally, and scheduling both with Lakeflow Jobs.',
  status: 'complete',
  cards: [
    {
      id: 'hook',
      type: 'scenario',
      eyebrow: 'Why this matters',
      title: 'Why one table of 20 million rows took two hours to read',
      body: 'A vendor’s inventory database has no managed connector and no Lakehouse Federation support. An engineer therefore writes a **custom pull**: notebook code that fetches the data directly, here with `spark.read.format("jdbc")`. Reading the 20-million-row table takes **two hours**. The cluster has 64 cores, but the Spark UI shows only **one task** running. The database team sees about two million small requests, each returning 10 rows.\n\nTwo default settings cause the slow read, and both can appear on the exam:\n• Spark reads over JDBC with a **single task** unless you configure parallel reads.\n• Many database drivers fetch **very few rows per network round trip**.',
      atWork:
        'Most data teams have a few sources that no connector supports. Your team maintains the custom code for those sources, so it needs safe credentials, retries and sensible read settings.',
    },
    {
      id: 'concept-jdbc',
      type: 'concept',
      title: 'Reading a database with Spark’s JDBC source',
      body: '**JDBC** is the standard Java API for relational databases, and almost every database has a JDBC driver. Spark’s `jdbc` source uses that driver to run a query on the database and return the result as a DataFrame. Write the DataFrame to a Delta table, and the data is in the lakehouse.\n\nThe essential options are:\n• `url`: the connection string, such as `jdbc:postgresql://host:5432/shop`;\n• `dbtable`: the table to read;\n• `user` and `password`: the database login.\nSpark reads the column names and types from the database, so you don’t supply a schema.\n\n**ODBC** is a similar standard for programs not written in Java. BI tools often use ODBC to connect *to* Databricks.',
      takeaways: [
        'A JDBC read uses `spark.read.format("jdbc")` with `url`, `dbtable`, `user` and `password`.',
        'The schema comes from the database.',
        'The compute needs the database’s JDBC driver, a JAR file. Databricks Runtime includes several common drivers.',
      ],
    },
    {
      id: 'example-jdbc',
      type: 'example',
      title: 'A complete JDBC read and write',
      code: {
        language: 'python',
        content:
          'from pyspark.sql import functions as F\n\norders = (spark.read.format("jdbc")\n    .option("url", "jdbc:postgresql://pg.internal:5432/shop")\n    .option("dbtable", "public.orders")\n    .option("user",     dbutils.secrets.get(scope="vendor-db", key="user"))\n    .option("password", dbutils.secrets.get(scope="vendor-db", key="password"))\n    .option("fetchsize", "10000")\n    .load())\n\n(orders.withColumn("ingested_at", F.current_timestamp())\n    .write.mode("overwrite")\n    .saveAsTable("main.bronze.vendor_orders"))',
      },
      explanation:
        'The credentials come from a **secret scope**, not from the notebook text. The `saveAsTable` write is the action that makes Spark run the read.\n\nPostgreSQL is used here only because its connection string is familiar. A real PostgreSQL database has a managed connector and federation support, so check those options first.',
    },
    {
      id: 'concept-secrets',
      type: 'concept',
      title: 'Keep credentials in a secret scope',
      body: 'A **secret scope** is a named, access-controlled store for passwords and tokens in the workspace. In Python, `dbutils.secrets.get(scope, key)` returns the value when the code runs. In SQL, the `secret(scope, key)` function returns the same value.\n\nDatabricks recommends secrets for all database credentials. A password typed into a notebook ends up in the revision history, in Git, and in every copy of the notebook.\n\nIf code prints a secret, the notebook shows `[REDACTED]` instead. This protection cannot catch every case, so never print secrets on purpose.',
      takeaways: [
        'Use `dbutils.secrets.get("scope", "key")` in Python and `secret(\'scope\', \'key\')` in SQL.',
        'A printed secret is shown as `[REDACTED]`.',
        'Whoever runs the job needs READ permission on the secret scope.',
      ],
    },
    {
      id: 'concept-dbtable-query',
      type: 'concept',
      title: 'dbtable and query: filter in the database',
      body: 'Two options say what to read. Use one of them, not both:\n• `dbtable` takes a table name (`public.orders`) or a **subquery in parentheses with an alias**, such as `(SELECT * FROM orders WHERE updated_at > \'2026-12-01\') AS o`.\n• `query` takes only the text of the query, without parentheses or an alias.\n\nIn both cases the SQL runs **in the database**, so only the matching rows cross the network. Spark also sends simple DataFrame filters and column selections to the database automatically.\n\n`query` cannot be combined with parallel reads, the subject of the next card. If you need both a custom query and a parallel read, use a subquery in `dbtable`.',
      takeaways: [
        '`dbtable` takes a table name or `(subquery) AS alias`. `query` takes the query text.',
        'A filter in either option runs in the database, so less data crosses the network.',
        'Parallel reads need `dbtable`, not `query`.',
      ],
    },
    {
      id: 'concept-parallel',
      type: 'concept',
      title: 'Parallel reads need four options together',
      body: 'By default, Spark opens **one connection** and reads the whole result into **one partition**. One task on one core does all the work, however large the cluster is. To read in parallel, set all four of these options:\n\n• `partitionColumn`: a numeric, date or timestamp column, ideally indexed and with evenly spread values.\n• `lowerBound` and `upperBound`: the range of values to split.\n• `numPartitions`: how many slices to read at once. Each slice uses its own **connection** to the database.\n\nSpark splits the range into equal slices and runs one query per slice, such as `WHERE id >= 125001 AND id < 250001`. Each query runs in its own task.\n\nOn a small cluster, set `numPartitions` to the number of cores. Databricks warns against values above 50, because too many connections can overload the database.',
      takeaways: [
        'By default, a JDBC read uses one connection and one task.',
        '`partitionColumn`, `lowerBound`, `upperBound` and `numPartitions` must be set together.',
        '`numPartitions` sets both the number of parallel tasks and the number of database connections.',
      ],
    },
    {
      id: 'mistake-bounds',
      type: 'mistake',
      title: '“lowerBound and upperBound filter the rows”',
      myth: '“With `lowerBound` = 1 and `upperBound` = 1,000,000, only orders with ids in that range are read.”',
      reality:
        'The bounds decide only how the range is divided into slices. **Every row is still read.** Values below `lowerBound` go into the first partition, and values above `upperBound` go into the last partition.\n\nIf the bounds are far from the real minimum and maximum, one partition gets most of the rows, and one slow task does most of the work again. To *filter* rows, put a `WHERE` in the `dbtable` subquery.',
    },
    {
      id: 'concept-fetchsize',
      type: 'concept',
      title: 'fetchsize: rows per network round trip',
      body: '`fetchsize` sets how many rows the driver gets from the database in each network round trip. Many drivers have a very low default. **Oracle’s default is 10 rows**, so reading 20 million rows takes two million round trips. Most of the time is spent waiting for the network, while the CPUs on both sides are nearly idle.\n\nRaising `fetchsize` from 10 to 100 rows cuts the number of round trips to one tenth. Values in the thousands often work best. If `fetchsize` is too high, each task holds too many rows in memory at once and can fail with an out-of-memory error.',
      takeaways: [
        'A low `fetchsize` causes many round trips, so the read is slow while CPU use is low.',
        'Raise `fetchsize` to hundreds or thousands of rows. A value that is too high can cause an out-of-memory error.',
        '`fetchsize` applies to reads. The matching option for JDBC writes is `batchsize`.',
      ],
    },
    {
      id: 'example-parallel',
      type: 'example',
      title: 'A JDBC read that is parallel and filtered',
      code: {
        language: 'python',
        content:
          'no_orders = (spark.read.format("jdbc")\n    .option("url", jdbc_url)\n    .option("dbtable", "(SELECT * FROM orders WHERE country = \'NO\') AS o")\n    .option("user", user).option("password", pwd)   # from the secret scope\n    .option("partitionColumn", "order_id")   # indexed, evenly spread\n    .option("lowerBound", "1")\n    .option("upperBound", "20000000")        # close to the real min and max\n    .option("numPartitions", "16")           # 16 tasks, 16 connections\n    .option("fetchsize", "5000")\n    .load())',
      },
      explanation:
        'The `WHERE` in the subquery filters in the database. The bounds split the read into 16 slices of about 1.25 million `order_id` values each.\n\nThe slices hold a similar number of rows because `country` has nothing to do with `order_id`. A filter on recent dates would be different: recent orders have the highest ids, so the last slice would get most of the rows. In that case, set the bounds to the lowest and highest `order_id` that the filter returns.',
    },
    {
      id: 'mcq-bounds',
      type: 'mcq',
      question:
        'A table has 5,000,000 rows with `order_id` values from 1 to 5,000,000. An engineer reads it with `partitionColumn` = `order_id`, `lowerBound` = 1, `upperBound` = 1,000,000 and `numPartitions` = 8. What happens?',
      options: [
        { id: 'a', text: 'Only rows with `order_id` between 1 and 1,000,000 are read.' },
        { id: 'b', text: 'All rows are read, but the last of the 8 partitions gets most of them.' },
        { id: 'c', text: 'The read fails because rows exist outside the bounds.' },
        { id: 'd', text: 'Spark detects the real range and rebalances the 8 partitions evenly.' },
      ],
      correct: ['b'],
      optionFeedback: {
        a: 'The bounds decide how the range is split; they do not filter. Rows outside the range are still read.',
        b: 'Correct: each slice covers about 125,000 ids. The eighth slice starts at about 875,000 and has no upper limit, so one task reads about 4.1 million rows.',
        c: 'The read does not fail. Values outside the bounds go into the first or last partition.',
        d: 'Spark does not look at the data to choose better bounds. It uses the bounds it was given.',
      },
      explanation:
        'In a parallel JDBC read, `lowerBound` and `upperBound` decide only how the `partitionColumn` range is split into `numPartitions` equal slices. **The bounds do not filter rows.** Values below the lower bound go into the first partition, and values above the upper bound go into the last partition. Set the bounds close to the column’s real minimum and maximum. To filter, put a `WHERE` in the `dbtable` subquery.',
      examObjective:
        'Use JDBC/ODBC or REST clients in notebooks to land data into cloud storage or directly into Unity Catalog–governed tables, usually orchestrated and scheduled with Lakeflow Jobs.',
    },
    {
      id: 'concept-sql-jdbc',
      type: 'concept',
      title: 'Reading a database from SQL with USING JDBC',
      body: 'SQL can also read over JDBC: `CREATE TEMPORARY VIEW pg_orders USING JDBC OPTIONS (url \'…\', dbtable \'public.orders\', user \'…\', password \'…\')`.\n\nThe view **copies nothing**. Every query on the view reads from the database again. To store a copy, write the rows to a Delta table: `CREATE OR REPLACE TABLE main.bronze.vendor_orders AS SELECT * FROM pg_orders`. Older material also uses `CREATE TABLE … USING JDBC` to create a permanent table that points at the database in the same way.\n\nIn this SQL form, using a secret for the password needs extra Spark configuration on the cluster. The Python form with `dbutils.secrets.get` is therefore more common.\n\nIf the database is supported by **Lakehouse Federation**, Databricks recommends federation over JDBC. Federation also queries the database in place, and Unity Catalog governs the access.',
      takeaways: [
        'A `USING JDBC` view points at the database and stores no data.',
        'To store a Delta copy, run a CTAS that selects from the view.',
        'If Lakehouse Federation supports the database, use federation instead of JDBC.',
      ],
    },
    {
      id: 'concept-rest',
      type: 'concept',
      title: 'Calling a REST API from a notebook',
      body: 'To read from a web API, the notebook uses an ordinary Python library such as `requests`. The code must handle three things:\n• **Authentication**: send a token with each request, and read the token from a secret scope.\n• **Pagination**: an API returns its records in pages, so keep requesting the next page until there are no more.\n• **Rate limits**: an API answers with HTTP status 429 when it gets too many requests. Wait before trying again.\n\nThis code is plain Python, so it runs only on the **driver** and is not spread across the executors. The driver is usually fast enough, because the API’s own limits decide how quickly records arrive. All records held in memory must fit on the driver.',
      takeaways: [
        'Use a Python library such as `requests`, and handle authentication, pagination and rate limits.',
        'The code runs on the driver only, not in parallel on the executors.',
      ],
    },
    {
      id: 'concept-rest-landing',
      type: 'concept',
      title: 'Where to store the API data',
      body: 'Data from an API can be stored in one of two places:\n\n• **As JSON files in a volume**, such as `/Volumes/main/raw/landing/vendor_api/2026-12-12T03.json`. The original records are kept, so you can process them again after a mistake without calling the API. Auto Loader then loads the files into bronze like any other files.\n• **Directly in a Delta table.** Build a DataFrame from the records, then append it or use `MERGE`. This route has fewer steps, but the original records are not kept.',
      takeaways: [
        'JSON files in a volume keep the original records for reprocessing.',
        'Writing directly to a Delta table is simpler, but the original records are not kept.',
      ],
    },
    {
      id: 'concept-watermark-pull',
      type: 'concept',
      title: 'Incremental pulls with a high-watermark',
      body: 'Fetching a whole table or API on every run is slow and puts load on the source. A **high-watermark** makes the pull incremental. The high-watermark is the largest change timestamp (or id) already loaded.\n\nEach run has four steps:\n1. Read the watermark, either from a small Delta table that stores it or with `SELECT max(updated_at)` on the target table.\n2. Request only newer records, with `?updated_since=…` in an API call or `WHERE updated_at > …` in a query.\n3. Write the records to the target table.\n4. If you store the watermark separately, update it **only after the write has succeeded**.\n\nA record that changed in the source is returned again, even though an older version is already in the target. Write with `MERGE` on the record’s key, so the new version replaces the old one. A retried run then creates no duplicates.',
      takeaways: [
        'The high-watermark is the latest change already loaded.',
        'Update the watermark only after a successful write, or a failed run can skip records.',
        'Write with `MERGE`, so a retry creates no duplicates.',
        'A high-watermark pull does not notice rows deleted in the source. A managed connector that uses CDC does.',
        'A high-watermark is not the Structured Streaming watermark, which limits how late an event may arrive.',
      ],
    },
    {
      id: 'example-rest',
      type: 'example',
      title: 'An incremental pull from a REST API',
      code: {
        language: 'python',
        content:
          'import json, requests\n\ntoken = dbutils.secrets.get("vendor-api", "token")\nsince = spark.sql("SELECT coalesce(max(updated_at), \'1970-01-01\') FROM main.bronze.vendor_items").first()[0]\n\nrecords, url = [], f"https://api.vendor.com/v2/items?updated_since={since}"\nwhile url:                                            # follow pagination\n    r = requests.get(url, headers={"Authorization": f"Bearer {token}"}, timeout=30)\n    r.raise_for_status()\n    body = r.json()\n    records += body["items"]\n    url = body.get("next")\n\n# Store the original records in a volume\ndbutils.fs.put(f"/Volumes/main/raw/landing/vendor_api/{run_ts}.json",\n               "\\n".join(json.dumps(x) for x in records),\n               overwrite=True)\n# Then load the file into the bronze table with MERGE on the item id (not shown).',
      },
      explanation:
        'The high-watermark comes from the bronze table, so it moves forward only after the new records have been merged into that table.\n\nThe file is written as **JSON Lines** (one record per line), so Auto Loader and `read_files` can read it with default settings. `run_ts` is the scheduled run time, passed in as a job parameter. If the job retries a run, the retry overwrites the same file instead of adding a second one.',
    },
    {
      id: 'concept-schedule',
      type: 'concept',
      title: 'Scheduling the pull with Lakeflow Jobs',
      body: 'A custom pull is a notebook. To run it in production, make the notebook a **task** in a **Lakeflow job**. The job adds what the notebook lacks:\n• a **schedule**;\n• **retries** when the network fails for a moment;\n• **notifications** when a run fails;\n• **parameters**, such as the start date or the environment.\n\nRun the job as a **service principal** (an identity for automation), not as a person, so the job keeps working when someone leaves the team. The service principal needs READ on the secret scope, plus `MODIFY` and `SELECT` on the target table. If the pull writes files to a volume, it also needs `WRITE VOLUME`.\n\nLater tasks, such as the load into bronze and the transformations, can depend on the pull task. They then start only after the pull has succeeded. Module 4 covers jobs in detail.',
      takeaways: [
        'A Lakeflow job gives the notebook a schedule, retries, notifications and parameters.',
        'Run the job as a service principal that has only the permissions the job needs.',
        'Make later tasks depend on the pull task.',
      ],
    },
    {
      id: 'concept-prefer',
      type: 'concept',
      title: 'Check the other ingestion options before writing code',
      body: 'With a custom pull, your team must maintain everything: driver upgrades, schema changes, pagination, new passwords and retries. Check the options in this order:\n\n1. **Managed connector** (Lakeflow Connect), if one exists for the source. It captures changes and deletes without any code.\n2. **Lakehouse Federation**, if the database is supported and querying it in place is enough.\n3. **Partner connector**, if the company already uses a partner tool that covers the source.\n4. **JDBC or REST code in a notebook**, scheduled with Lakeflow Jobs, for all other sources.',
      takeaways: [
        'The order is: managed connector, federation, partner connector, custom code.',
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
        a: 'Correct: Oracle’s driver fetches 10 rows per round trip by default. Fetching thousands of rows at a time removes most of the round trips.',
        b: '500 connections at once could overload the database, and each connection would still fetch very few rows per round trip.',
        c: '`query` changes how the SQL is passed, not how many rows are fetched at a time. It also cannot be combined with `partitionColumn`, which this read uses.',
        d: 'Photon speeds up computation. This read is waiting for the network, not for the CPU.',
      },
      explanation:
        '`fetchsize` sets how many rows a JDBC driver gets per network round trip. Many drivers have a very low default (**Oracle: 10 rows**), so a large read spends most of its time waiting for the network while CPU use stays low. The fix is to raise `fetchsize` to hundreds or thousands of rows. A value that is too high can cause out-of-memory errors.',
      examObjective:
        'Use JDBC/ODBC or REST clients in notebooks to land data into cloud storage or directly into Unity Catalog–governed tables, usually orchestrated and scheduled with Lakeflow Jobs.',
    },
    {
      id: 'flash-parallel',
      type: 'flashcard',
      front: 'Which four JDBC options enable a parallel read, and what do the two bounds do?',
      back: '`partitionColumn`, `lowerBound`, `upperBound` and `numPartitions`, all set together. The bounds decide how the range is split into slices. They **do not filter** rows: values outside the bounds go into the first or last partition.',
    },
    {
      id: 'recap',
      type: 'recap',
      title: 'You can now write a custom pull',
      points: [
        'A JDBC read needs `url`, `dbtable` or `query`, and credentials from `dbutils.secrets.get`.',
        'By default, a JDBC read uses one task. Parallel reads need `partitionColumn`, both bounds and `numPartitions`; the bounds do not filter.',
        '`fetchsize` sets the rows per round trip, and driver defaults can be very low (Oracle: 10 rows).',
        'A `USING JDBC` view points at the database. Use a CTAS to store a copy.',
        'REST code runs on the driver and handles authentication, pagination and rate limits. Store the records in a volume or a Delta table.',
        'A high-watermark plus `MERGE` makes a pull incremental and safe to retry. Schedule it with Lakeflow Jobs.',
        'Use a managed connector or Lakehouse Federation instead when the source is supported.',
      ],
      closing: 'Module 2 is done: the raw data is in bronze. Next, Module 3 cleans and combines that data with PySpark and SQL, from **bronze to silver to gold**. 🔄',
    },
  ],
}
