import type { Lesson } from '@/types/content'

/**
 * Lesson: caching on Databricks — the automatic disk cache vs the explicit
 * Spark cache, the SQL cache statements (CACHE TABLE, UNCACHE TABLE, CLEAR
 * CACHE, REFRESH TABLE, REFRESH <path>, REFRESH FUNCTION), and serverless
 * limits. Supports exam Sections 3 (tuning, re-measure) and 6 (performance).
 *
 * New in the v2 rebuild. The course transcript's instructor reported an exam
 * question on the cache statements, most likely REFRESH TABLE.
 */
export const cachingLesson: Lesson = {
  id: 'caching',
  title: 'Caching: disk cache vs Spark cache',
  summary:
    'The automatic disk cache, and the Spark cache behind df.cache() and CACHE TABLE: what each one stores, where, when cached data is out of date, and when caching hurts.',
  status: 'complete',
  cards: [
    {
      id: 'hook',
      type: 'scenario',
      eyebrow: 'Why this matters',
      title: 'A cached table that returns old numbers',
      body: 'In the morning, an engineer runs `CACHE TABLE silver.orders` so that a notebook’s many queries stop rereading cloud storage. Queries drop from 40 seconds to 3 seconds. In the afternoon, a job on another cluster updates the table, but the notebook still returns the morning’s numbers.\n\nA teammate never cached anything, yet her second query on the same table was also faster than her first, and her results were up to date.\n\nThey used two different caches. The teammate used the **disk cache**, which is automatic and never returns old data. The engineer used the **Spark cache**, which you fill yourself and must refresh when the data changes.',
      atWork:
        'Before caching something, know which cache you are using. The wrong choice can waste memory or return outdated results.',
    },
    {
      id: 'analogy-notes',
      type: 'analogy',
      title: 'Photocopied pages and your own notes',
      body: 'You study from library books and want to avoid walking back to the shelves. There are two ways.\n\nThe library can leave a **photocopy** of every page you read on your desk, and replace the photocopy when the book is revised. You do nothing, and the copy is always up to date.\n\nOr you write **your own summary notes**. Notes are faster to use, because the reading and thinking are already done. But you must write them, they take up space on your desk, and they don’t change when the book does.',
      mapping: [
        { from: 'A photocopy of each page you read', to: '**Disk cache**: copies of data files on the worker’s local SSD' },
        { from: 'The library replaces outdated photocopies', to: 'The disk cache detects changed files by itself' },
        { from: 'Your own summary notes', to: '**Spark cache**: computed results you chose to keep' },
        { from: 'Notes don’t change when the book does', to: 'You must refresh the Spark cache yourself' },
      ],
    },
    {
      id: 'concept-two-caches',
      type: 'concept',
      title: 'The disk cache stores files; the Spark cache stores results',
      body: 'The **disk cache** works with **files**. When a worker reads a Parquet file from cloud storage, Databricks keeps a copy on that worker’s **local SSD**. The next read of the same file comes from the SSD. This includes Delta tables, because their data files are Parquet. The disk cache works automatically.\n\nThe **Spark cache** works with **results**. You mark a DataFrame or table to be kept, and Spark stores its computed rows in **executor memory**, on local disk, or both. The next action reuses those rows, so Spark does not repeat the filters, joins and calculations that produced them. The Spark cache is used only when you ask for it.',
      takeaways: [
        'Disk cache: copies of data files on local SSD, automatic.',
        'Spark cache: computed rows in executor memory or on disk, only when you ask for it.',
      ],
    },
    {
      id: 'diagram-two-caches',
      type: 'diagram',
      title: 'Disk cache vs Spark cache',
      spec: {
        kind: 'compare',
        left: {
          label: 'Disk cache',
          sublabel: 'formerly “Delta cache” / “DBIO cache”',
          tone: 'good',
          items: [
            'Automatic on supported instance types',
            'Copies of remote **Parquet / Delta** files',
            'Stored on workers’ local SSDs',
            'Detects changed files: **never out of date**',
            'Saves reading from cloud storage',
          ],
        },
        right: {
          label: 'Spark cache',
          sublabel: '`cache()`, `persist()`, `CACHE TABLE`',
          tone: 'accent',
          items: [
            'Used only when you ask for it',
            'Any DataFrame or query result',
            'Executor memory and/or disk (storage level)',
            'Can be **out of date** until you refresh it',
            'Saves reading **and** recomputing',
          ],
        },
      },
      caption:
        'When an exam question says “cache”, first work out which of the two it means.',
    },
    {
      id: 'concept-disk-cache',
      type: 'concept',
      title: 'The disk cache: automatic and always up to date',
      body: 'The disk cache is **on by default** for worker instance types with suitable local SSDs, and uses at most half of the SSD space. You can turn the disk cache on or off with `spark.databricks.io.cache.enabled`.\n\nThe disk cache detects when a data file is created, deleted or changed, and stops using the old copy. Reads therefore **never return outdated data**, and you don’t need to refresh anything.\n\nOlder material uses two other names for the disk cache: **Delta cache** and **DBIO cache**. Older material also mentions `CACHE SELECT`, a statement that loads a query’s data into the disk cache in advance. SQL warehouses and Databricks Runtime 14.2 and above **ignore** `CACHE SELECT`.',
      takeaways: [
        'Disk cache, Delta cache and DBIO cache are the same thing.',
        'The disk cache handles changed files by itself.',
        'The disk cache speeds up repeated *reads*; joins and calculations still run again.',
      ],
    },
    {
      id: 'tf-cache-select',
      type: 'truefalse',
      statement:
        '`CACHE SELECT * FROM sales WHERE region = \'EU\'` loads the matching rows into the Spark cache in executor memory, and it is the recommended way to speed up repeated queries on current Databricks runtimes.',
      answer: false,
      explanation:
        '`CACHE SELECT` is for the **disk cache**, not the Spark cache: the statement loads the data a query would read onto the workers’ local SSDs in advance. SQL warehouses and Databricks Runtime 14.2 and above **ignore** `CACHE SELECT`. The disk cache fills automatically when data is first read, so no statement is needed.',
    },
    {
      id: 'concept-spark-cache',
      type: 'concept',
      title: 'The Spark cache: cache() and persist()',
      body: '`df.cache()` marks a DataFrame to be kept once it is computed. `cache()` is **lazy**, like a transformation: nothing is stored until an **action** runs, and only the partitions that the action computes are stored. `count()` computes every partition, so it fills the whole cache. `show()` or `display()` may compute only a few partitions.\n\n`df.persist(level)` does the same, but lets you choose the **storage level**, such as `MEMORY_ONLY`, `MEMORY_AND_DISK` or `DISK_ONLY`. `cache()` uses the default level, which keeps what fits in memory and puts the rest on disk.\n\nWhen memory runs short, Spark removes the least recently used data from memory first. Call `df.unpersist()` to remove a DataFrame from the cache yourself. Restarting the compute empties the cache. The Spark UI’s **Storage** tab shows what is cached.',
      takeaways: [
        '`cache()` is lazy: an action fills the cache.',
        '`persist()` lets you choose the storage level; `cache()` uses the default.',
        '`unpersist()` removes the DataFrame from the cache.',
      ],
    },
    {
      id: 'example-spark-cache',
      type: 'example',
      title: 'Caching a reused intermediate result',
      intro: 'The result of an expensive join is used to write three tables:',
      code: {
        language: 'python',
        content:
          'from pyspark.sql import functions as F\n\nenriched = (orders.join(customers, "customer_id")\n                  .filter("status = \'shipped\'"))\n\nenriched.cache()      # marks it; nothing stored yet\nenriched.count()      # action: computes the join once, fills the cache\n\nenriched.groupBy("region").agg(F.sum("amount").alias("revenue")).write.saveAsTable("gold.rev_by_region")\nenriched.groupBy("segment").count().write.saveAsTable("gold.orders_by_segment")\nenriched.filter("amount > 1000").write.saveAsTable("gold.large_orders")\n\nenriched.unpersist()  # release executor memory',
      },
      explanation:
        'Each of the three writes is an action. Without the cache, each write would run the join again from the source tables. With the cache, the join runs once. Caching is worth it here because the result is **expensive** to compute, is **used several times**, and is **small enough** to fit in the cache.',
    },
    {
      id: 'tf-lazy-cache',
      type: 'truefalse',
      statement: 'Calling `df.cache()` immediately reads the source data and stores the DataFrame in memory.',
      answer: false,
      explanation:
        '`cache()` is **lazy**, like a transformation: it only marks the DataFrame. Spark stores the data when the first **action** runs, such as `count()` or a write, and stores only the partitions that the action computes. This is why code often calls `count()` right after `cache()`.',
    },
    {
      id: 'concept-cache-table',
      type: 'concept',
      title: 'CACHE TABLE: the Spark cache from SQL',
      body: 'In SQL, you fill the Spark cache with `CACHE TABLE`:\n\n`CACHE [LAZY] TABLE name [OPTIONS (\'storageLevel\' \'DISK_ONLY\')] [AS query]`\n\n`CACHE TABLE` caches a table, a view, or the result of a query. With `AS query`, the statement also creates a temporary view with the given name.\n\nThe main difference from `df.cache()` is **when** the data is stored. `CACHE TABLE` is **eager**: the statement stores the data immediately. Add `LAZY` to store the data at first use instead. The default storage level is `MEMORY_AND_DISK`. As with `df.cache()`, what fits stays in memory and the rest goes to disk.\n\n`CACHE TABLE` works on classic compute only. Databricks recommends against using it, because serverless compute does not support it.',
      takeaways: [
        '`CACHE TABLE` is eager; `CACHE LAZY TABLE` and `df.cache()` are lazy.',
        '`CACHE TABLE name AS query` caches a result under a temporary view name.',
        '`CACHE TABLE` is not supported on serverless compute.',
      ],
    },
    {
      id: 'concept-invalidate',
      type: 'concept',
      title: 'Removing and refreshing cached data',
      body: 'These statements manage the Spark cache:\n\n• **`REFRESH TABLE name`**: discards the cached data *and metadata* of one table or view. The table stays marked as cached, and Spark **fills the cache again at the next query**. Use this statement when cached results are out of date.\n• **`UNCACHE TABLE name`**: stops caching **one** table or view. Later queries read the source.\n• **`CLEAR CACHE`**: removes **every** cached table and view.\n• **`REFRESH "path"`**: discards all cached data whose source path starts with the given path.\n• **`REFRESH FUNCTION name`**: reloads the cached definition of a **permanent** function, for example after its code changed.',
      takeaways: [
        '`REFRESH TABLE`: discard old contents, cache again at the next query.',
        '`UNCACHE TABLE`: stop caching one table.',
        '`CLEAR CACHE`: remove everything from the cache.',
      ],
    },
    {
      id: 'example-sql-cache',
      type: 'example',
      title: 'The cache statements in order',
      intro: 'The statements as they could run in one notebook:',
      code: {
        language: 'sql',
        content:
          'CACHE TABLE silver.orders;                -- eager: cached now (MEMORY_AND_DISK)\nCACHE LAZY TABLE silver.customers;        -- cached on first use\nCACHE TABLE eu_orders AS\n  SELECT * FROM silver.orders WHERE region = \'EU\';  -- caches a result as a temp view\n\n-- a job on another cluster updated silver.orders:\nREFRESH TABLE silver.orders;              -- invalidate; re-cached lazily on next query\n\nUNCACHE TABLE silver.customers;           -- stop caching this one\nCLEAR CACHE;                              -- remove every table and view from the cache',
      },
      explanation:
        'After `REFRESH TABLE`, `silver.orders` is still cached, and the next query fills the cache with current data. After `UNCACHE TABLE`, `silver.customers` is no longer cached.',
    },
    {
      id: 'mcq-refresh',
      type: 'mcq',
      question:
        'On classic compute, an analyst ran `CACHE TABLE sales.daily_summary` at 08:00. At 10:00 an ingestion job on another cluster rewrote the table’s data. Queries in the analyst’s session still return the 08:00 figures. The analyst wants this table’s cache rebuilt from current data the next time it is queried, without affecting other cached tables. Which statement does this?',
      options: [
        { id: 'a', text: '`CLEAR CACHE`' },
        { id: 'b', text: '`REFRESH TABLE sales.daily_summary`' },
        { id: 'c', text: '`UNCACHE TABLE sales.daily_summary`' },
        { id: 'd', text: '`REFRESH FUNCTION sales.daily_summary`' },
      ],
      correct: ['b'],
      optionFeedback: {
        a: 'Removes **every** cached table and view, so the other cached tables are affected.',
        b: 'Discards the table’s cached data and metadata. The next query fills the cache again from current data.',
        c: 'Removes the table from the cache entirely. Later queries are correct but no longer cached.',
        d: 'Reloads the cached definition of a permanent **function**, not a table.',
      },
      explanation:
        'A table in the Spark cache can be out of date after another cluster changes the data. `REFRESH TABLE` discards the cached data and metadata of one table or view, and the next query fills the cache again. `UNCACHE TABLE` stops caching that table, `CLEAR CACHE` removes everything from the cache, and `REFRESH FUNCTION` applies to functions.',
      examObjective:
        'Understand the basic tuning parameters (spark.sql.shuffle.partitions:, spark.default.parallelism, spark.executor/driver.memory, spark.sql.autoBroadcastJoinThreshold) and re-measure the performance.',
    },
    {
      id: 'concept-when-hurts',
      type: 'concept',
      title: 'When the Spark cache makes things worse',
      body: 'Use the Spark cache for a result that is **expensive** to compute, **used several times**, and **small enough** to fit. Avoid the Spark cache when:\n\n• **The result is used once.** Storing the result takes time, and nothing reuses it.\n• **The result is too big.** Cached data takes executor memory that joins and shuffles need, which can cause spill. Spark may also remove the data before it is reused.\n• **The DataFrame is only a table read.** The disk cache already speeds up repeated reads of Delta tables. With the Spark cache, later filters also lose *data skipping*, where Spark reads only the files that can contain matching rows.\n• **The source changes often.** Cached results can be out of date, and no warning is shown.\n\nCaching is a tuning change, so measure before and after.',
      takeaways: [
        'Cache results that are expensive, reused and small enough to fit.',
        'Don’t cache plain table reads, one-time results or very large DataFrames.',
      ],
    },
    {
      id: 'mistake-cache-everything',
      type: 'mistake',
      title: 'Calling .cache() on every DataFrame',
      myth: '“Caching can only help, so call `.cache()` on every DataFrame in the pipeline.”',
      reality:
        'Every cached DataFrame takes executor memory that joins and shuffles could use, so too much caching can cause spill. Caching a DataFrame that is used once costs time and saves nothing. A cached result can also be out of date after its source changes. Cache the expensive result that several actions reuse, then call `unpersist()` when you are done.',
    },
    {
      id: 'concept-serverless-cache',
      type: 'concept',
      title: 'Caching on serverless compute and SQL warehouses',
      body: 'On **serverless compute**:\n\n• `CACHE TABLE`, `UNCACHE TABLE`, `REFRESH TABLE` and `CLEAR CACHE` are **not supported** and raise an error.\n• `df.checkpoint()`, which saves a DataFrame’s data to storage so that Spark does not recompute it, is not supported either.\n• `df.cache()` and `df.persist()` work only on environment version 5 and above, with the preview feature for DataFrame caching turned on.\n\nOn **SQL warehouses**, caching is automatic. The disk cache keeps copies of data files. The **result cache** keeps query results for up to 24 hours, so an identical query can be answered without running again. When an underlying table changes, its cached results are no longer used.\n\nTo reuse an expensive result on any compute type, save the result as a Delta table.',
      takeaways: [
        'Serverless compute: no `CACHE TABLE`, `REFRESH TABLE` or `checkpoint()`; `cache()` only with limits.',
        'SQL warehouses: the disk cache and the result cache work automatically.',
      ],
    },
    {
      id: 'mcq-which-cache',
      type: 'mcq',
      question:
        'On a classic cluster with default settings, a data engineer runs the same `SELECT` against a Delta table twice. Nobody has called `cache()` or `CACHE TABLE`. The second run is noticeably faster, and when another job updates the table, the next query returns the new rows. What explains this?',
      options: [
        { id: 'a', text: 'The Spark cache stored the first result in executor memory and refreshes it automatically.' },
        { id: 'b', text: 'The disk cache kept copies of the table’s Parquet files on the workers’ local SSDs and detects changed files.' },
        { id: 'c', text: 'Delta Lake caches every query result inside the `_delta_log` directory.' },
        { id: 'd', text: '`CACHE SELECT` runs implicitly before every query on classic compute.' },
      ],
      correct: ['b'],
      optionFeedback: {
        a: 'The Spark cache is used only when code asks for it, and nobody called `cache()` or `CACHE TABLE`.',
        b: 'The disk cache works automatically on supported instance types and stops using copies of changed files, so results stay up to date.',
        c: 'The transaction log records table versions and file statistics, not cached query results.',
        d: '`CACHE SELECT` never runs by itself. The statement loads data into the disk cache in advance, and recent runtimes ignore it.',
      },
      explanation:
        'The **disk cache** (formerly the Delta cache) copies Parquet files, including the data files of Delta tables, to the workers’ local SSDs when they are first read. Later reads are faster. The disk cache detects changed files, so it never returns outdated data. The **Spark cache** is used only when code asks for it, and can be out of date after the source changes.',
      examObjective:
        'Understand the basic tuning parameters (spark.sql.shuffle.partitions:, spark.default.parallelism, spark.executor/driver.memory, spark.sql.autoBroadcastJoinThreshold) and re-measure the performance.',
    },
    {
      id: 'flash-statements',
      type: 'flashcard',
      front: 'What do `REFRESH TABLE t`, `UNCACHE TABLE t` and `CLEAR CACHE` each do, and which one fixes a cached table that is out of date?',
      back: '`REFRESH TABLE t` fixes it: the old cached data and metadata are discarded, and the next query caches **t** again.\n`UNCACHE TABLE t` stops caching **t**.\n`CLEAR CACHE` removes **all** cached tables and views.',
    },
    {
      id: 'recap',
      type: 'recap',
      title: 'You can now tell the two caches apart',
      points: [
        '**Disk cache** (formerly Delta cache or DBIO cache): automatic copies of data files on local SSD, never out of date.',
        '`CACHE SELECT` was for the disk cache; SQL warehouses and Databricks Runtime 14.2 and above ignore it.',
        '**Spark cache**: computed results you choose to keep, which can be out of date after the source changes.',
        '`cache()` and `persist()` are lazy: an action fills the cache. `CACHE TABLE` is eager unless you add `LAZY`.',
        '`REFRESH TABLE` renews one cached table, `UNCACHE TABLE` stops caching one table, and `CLEAR CACHE` removes all.',
        'Cache results that are expensive, reused and small enough to fit.',
        'Serverless compute does not support `CACHE TABLE` or `REFRESH TABLE`.',
      ],
      closing: 'Next: watching whole **jobs** over time, from the run history to system tables.',
    },
  ],
}
