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
    'The automatic disk cache, df.cache(), CACHE TABLE and REFRESH TABLE: what each caches, where, how it goes stale, and when caching hurts.',
  status: 'complete',
  cards: [
    {
      id: 'hook',
      type: 'scenario',
      eyebrow: 'Why this matters',
      title: 'Faster, then wrong',
      body: 'An engineer runs `CACHE TABLE silver.orders` so a notebook’s many queries stop rereading cloud storage. The cache works: queries drop from 40 s to 3 s. That afternoon another process rewrites the table’s files, and the notebook now returns yesterday’s numbers.\n\nMeanwhile a teammate never cached anything, yet her second query on the same table was also faster than her first.\n\nTwo different caches are at work. One is automatic and always correct. The other is explicit, and keeping it correct is the user’s job.',
      atWork:
        'Knowing which cache is in play decides whether “cache it” is a speed-up, a waste of memory, or a source of stale answers.',
    },
    {
      id: 'analogy-notes',
      type: 'analogy',
      title: 'A photocopy vs your own notes',
      body: 'Studying from library books, there are two ways to avoid walking back to the shelves.\n\nThe library can keep a **photocopy** of every page you have read at your desk, and swap it automatically when the book is revised. You never ask for the photocopy, and it is never out of date.\n\nOr you write **your own summary notes**. Your notes are even faster to reread, since the thinking is done. But notes cost effort, take up your desk, and say nothing when the book changes.',
      mapping: [
        { from: 'Automatic photocopy at your desk', to: '**Disk cache**: copies of raw data files on the worker’s local SSD' },
        { from: 'Swapped when the book is revised', to: 'Disk cache detects changed files; never stale' },
        { from: 'Your own summary notes', to: '**Spark cache**: computed results you chose to keep' },
        { from: 'Notes don’t notice a new edition', to: 'Spark cache must be refreshed by hand' },
      ],
    },
    {
      id: 'concept-two-caches',
      type: 'concept',
      title: 'Two caches, two levels',
      body: 'The **disk cache** works at the **file** level. When a worker reads a remote Parquet file (Delta tables are Parquet files), Databricks keeps a copy on that worker’s **local SSD**. The next read of that file comes from local disk instead of cloud storage. The disk cache is automatic.\n\nThe **Spark cache** works at the **result** level. You mark a DataFrame or table to be kept, and once computed, Spark holds its rows in **executor memory** (and/or local disk). The next action reuses the rows, so the filtering, joining and computing that produced them is not repeated. The Spark cache is explicit.',
      takeaways: [
        'Disk cache: raw file bytes, automatic, local SSD.',
        'Spark cache: computed DataFrame rows, explicit, executor memory/disk.',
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
            'Detects changed files: **never stale**',
            'Nothing to manage',
          ],
        },
        right: {
          label: 'Spark cache',
          sublabel: '`cache()`, `persist()`, `CACHE TABLE`',
          tone: 'accent',
          items: [
            'Explicit: you ask for it',
            'Any DataFrame or query result',
            'Executor memory and/or disk (storage level)',
            'Does **not** track source changes',
            'Evicted by LRU, `unpersist()`, `UNCACHE`',
          ],
        },
      },
      caption: 'Same word, different mechanism. Exam questions usually hinge on which one is meant.',
    },
    {
      id: 'concept-disk-cache',
      type: 'concept',
      title: 'The disk cache in detail',
      body: 'The **disk cache** stores copies of remote Parquet files on the workers’ local SSDs, on first read. Older docs call the disk cache the **Delta cache** or **DBIO cache**; it was renamed because it is not part of the Delta protocol.\n\nThe disk cache is **on by default** for instance types with suitable local SSDs, uses at most half of the SSD, and is toggled with `spark.databricks.io.cache.enabled`.\n\nThe disk cache notices when a file has changed or been replaced and drops the old copy, so reads are **never stale**. That makes the disk cache safe to leave on everywhere. Local file copies are why repeated reads of the same Delta table get faster with no effort.',
      takeaways: [
        'Automatic, file-level, local SSD, on first read.',
        'The disk cache invalidates changed files itself: always consistent.',
        'The disk cache helps repeated *reads*; it does not save recomputation.',
      ],
    },
    {
      id: 'tf-cache-select',
      type: 'truefalse',
      statement:
        '`CACHE SELECT * FROM sales WHERE region = \'EU\'` loads the matching rows into the Spark cache in executor memory, and it is the recommended way to speed up repeated queries on current Databricks runtimes.',
      answer: false,
      explanation:
        '`CACHE SELECT` targets the **disk cache**, not the Spark cache: it pre-loads the files a query would read onto workers’ local SSDs. On SQL warehouses and on Databricks Runtime 14.2 and above the statement is **ignored**, because the disk cache fills itself on first read. Recognize `CACHE SELECT` as legacy.',
    },
    {
      id: 'concept-spark-cache',
      type: 'concept',
      title: 'The Spark cache: `cache()` and `persist()`',
      body: '`df.cache()` marks a DataFrame to be kept once computed. Like any transformation, `cache()` is **lazy**: nothing is stored until an **action** runs, and only the partitions that action computes get cached. `count()` touches every partition, so it fills the cache completely. `show()` or `display()` may compute only a few partitions.\n\n`df.persist(level)` does the same with an explicit **storage level**: `MEMORY_ONLY`, `MEMORY_AND_DISK`, `DISK_ONLY`, and variants. `cache()` is `persist()` with the default level, which keeps what fits in memory and puts the rest on disk.\n\nCached data stays until `df.unpersist()`, until memory pressure evicts it (least recently used first), or until the compute restarts. The Spark UI’s **Storage** tab shows what is cached and how much.',
      takeaways: [
        '`cache()` is lazy; an action fills the cache.',
        '`persist()` = `cache()` with a chosen storage level.',
        'Cached data is freed by `unpersist()`, LRU eviction, or a restart.',
      ],
    },
    {
      id: 'example-spark-cache',
      type: 'example',
      title: 'Caching a reused intermediate result',
      intro: 'An expensive join feeds three outputs:',
      code: {
        language: 'python',
        content:
          'enriched = (orders.join(customers, "customer_id")\n                  .filter("status = \'shipped\'"))\n\nenriched.cache()      # marks it; nothing stored yet\nenriched.count()      # action: computes the join once, fills the cache\n\nenriched.groupBy("region").sum("amount").write.saveAsTable("gold.rev_by_region")\nenriched.groupBy("segment").count().write.saveAsTable("gold.orders_by_segment")\nenriched.filter("amount > 1000").write.saveAsTable("gold.large_orders")\n\nenriched.unpersist()  # release executor memory',
      },
      explanation:
        'Without the cache, each of the three writes is an action that re-runs the join from the source tables. With the cache, the join runs once. Caching pays off exactly here: an **expensive** result, **reused** by several actions, **small enough** to fit.',
    },
    {
      id: 'tf-lazy-cache',
      type: 'truefalse',
      statement: 'Calling `df.cache()` immediately reads the source data and stores the DataFrame in memory.',
      answer: false,
      explanation:
        '`cache()` is **lazy**, like a transformation: it only marks the DataFrame. The data is stored when the first **action** runs, such as `count()` or a write, and only for the partitions that action computes. That is why a full action like `count()` often follows `cache()`.',
    },
    {
      id: 'concept-cache-table',
      type: 'concept',
      title: '`CACHE TABLE` in SQL',
      body: 'SQL has its own way into the Spark cache:\n\n`CACHE [LAZY] TABLE name [OPTIONS (\'storageLevel\' \'DISK_ONLY\')] [AS query]`\n\n`CACHE TABLE` caches a table, a view, or a query’s result. `AS SELECT …` also creates a temporary view with that name. Two differences from `df.cache()`:\n\n• `CACHE TABLE` is **eager** by default: the data is cached immediately. Add `LAZY` to cache on first use instead.\n• The default storage level is `MEMORY_AND_DISK`.\n\nThe SQL cache statements apply to **Databricks Runtime** (classic compute). Databricks recommends against `CACHE TABLE` on serverless compute, where it is not supported.',
      takeaways: [
        '`CACHE TABLE` = Spark cache from SQL; eager unless `LAZY`.',
        '`AS query` caches a result under a temp view name.',
        '`CACHE TABLE` is for Databricks Runtime only; not on serverless.',
      ],
    },
    {
      id: 'concept-invalidate',
      type: 'concept',
      title: 'Removing and refreshing cached data',
      body: '• **`UNCACHE TABLE name`**: drops the cache for **one** table or view. Future queries read the source again, uncached.\n• **`CLEAR CACHE`**: drops **every** cached table and view.\n• **`REFRESH TABLE name`**: **invalidates** the cached data *and metadata* of one table or view. The cache entry stays registered and is **repopulated lazily** when the table or its cached query next runs. `REFRESH TABLE` is the fix for stale cached results.\n• **`REFRESH \'path\'`**: invalidates every cached dataset whose source is under that storage path (matched by prefix).\n• **`REFRESH FUNCTION name`**: invalidates the cached definition of a **permanent** function, after its code or library changed.',
      takeaways: [
        'UNCACHE = stop caching one table. CLEAR CACHE = everything.',
        'REFRESH TABLE = throw away stale contents, re-cache on next use.',
      ],
    },
    {
      id: 'example-sql-cache',
      type: 'example',
      title: 'The statements in sequence',
      intro: 'One session, start to finish:',
      code: {
        language: 'sql',
        content:
          'CACHE TABLE silver.orders;                -- eager: cached now (MEMORY_AND_DISK)\nCACHE LAZY TABLE silver.customers;        -- cached on first use\nCACHE TABLE eu_orders AS\n  SELECT * FROM silver.orders WHERE region = \'EU\';  -- caches a result as a temp view\n\n-- another process rewrote silver.orders:\nREFRESH TABLE silver.orders;              -- invalidate; re-cached lazily on next query\n\nUNCACHE TABLE silver.customers;           -- stop caching this one\nCLEAR CACHE;                              -- drop all cached tables and views',
      },
      explanation:
        'After `REFRESH TABLE` the table is still cached; its contents are rebuilt from current data on the next query. After `UNCACHE TABLE` the table is not cached at all.',
    },
    {
      id: 'mcq-refresh',
      type: 'mcq',
      question:
        'On classic compute, an analyst ran `CACHE TABLE sales.daily_summary` at 08:00. At 10:00 an ingestion job rewrote the table’s data. Queries in the analyst’s session still return the 08:00 figures. The analyst wants this table’s cache rebuilt from current data the next time it is queried, without affecting other cached tables. Which statement does this?',
      options: [
        { id: 'a', text: '`CLEAR CACHE`' },
        { id: 'b', text: '`REFRESH TABLE sales.daily_summary`' },
        { id: 'c', text: '`UNCACHE TABLE sales.daily_summary`' },
        { id: 'd', text: '`REFRESH FUNCTION sales.daily_summary`' },
      ],
      correct: ['b'],
      optionFeedback: {
        a: 'Drops **every** cached table and view, not just this one.',
        b: 'Invalidates the table’s cached data and metadata; the cache is repopulated lazily on the next query.',
        c: 'Removes the table from the cache entirely. Later queries are correct but no longer cached.',
        d: 'Refreshes the cached definition of a permanent **function**, not a table.',
      },
      explanation:
        'The Spark cache does not track changes to its source, so a cached table goes stale when the data is rewritten. `REFRESH TABLE` invalidates the cached data and metadata for one table or view, and repopulates the cache lazily on next use. `UNCACHE TABLE` removes caching for that table, `CLEAR CACHE` removes all cached entries, and `REFRESH FUNCTION` applies to functions.',
      examObjective:
        'Understand the basic tuning parameters (spark.sql.shuffle.partitions:, spark.default.parallelism, spark.executor/driver.memory, spark.sql.autoBroadcastJoinThreshold) and re-measure the performance.',
    },
    {
      id: 'concept-when-hurts',
      type: 'concept',
      title: 'When caching hurts',
      body: 'The Spark cache is not free. Caching is worth it when a result is **expensive** to compute, **reused** by several actions, and **fits** comfortably. Caching hurts when:\n\n• **Used once.** Writing the cache costs more than it saves.\n• **Too big.** Cached data takes executor memory that joins and shuffles need, causing spill. Or the cached data gets evicted before reuse.\n• **Raw tables.** Caching a plain Delta table mostly duplicates what the disk cache already does for free.\n• **The source changes.** Cached results go stale silently until refreshed.\n\nTreat a cache like any tuning change: measure before and after.',
      takeaways: [
        'Cache expensive, reused, reasonably sized results.',
        'Don’t cache raw reads, one-off results, or huge DataFrames.',
      ],
    },
    {
      id: 'mistake-cache-everything',
      type: 'mistake',
      title: '“Sprinkle `.cache()` to make it faster”',
      myth: '“Caching can only help, so call `.cache()` on every DataFrame in the pipeline.”',
      reality:
        'Each cache takes executor memory away from execution, so heavy caching causes the very spill and OOM errors it was meant to avoid. A DataFrame used once is written to the cache for nothing. A cached result ignores later changes to its source. Cache the one expensive result that several actions reuse, then `unpersist()` it.',
    },
    {
      id: 'concept-serverless-cache',
      type: 'concept',
      title: 'Caching on serverless and SQL warehouses',
      body: 'Explicit caching is a classic-compute habit. On **serverless compute**, `CACHE TABLE` and `df.checkpoint()` are **not supported**. `df.cache()` / `persist()` work only on environment version 5 and above, with a preview feature enabled. The SQL cache statements (`CACHE TABLE`, `REFRESH TABLE`, …) are documented for Databricks Runtime only. On **SQL warehouses**, `CACHE SELECT` is ignored.\n\nOn serverless compute and SQL warehouses, caching is the platform’s job: data files are cached automatically, and repeated identical queries can be answered from a result cache. The engineer’s levers are table layout and query design.',
      takeaways: [
        'Serverless: no `CACHE TABLE`, no `checkpoint()`; `cache()` limited.',
        'SQL warehouses and serverless cache automatically.',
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
        a: 'The Spark cache is only used when asked for, and it does not track source changes.',
        b: 'The disk cache is automatic on supported instance types, file-level, and invalidates changed files, so results stay correct.',
        c: 'The transaction log records table versions and file statistics, not cached query results.',
        d: '`CACHE SELECT` is an explicit statement for pre-warming the disk cache, and it is ignored on recent runtimes.',
      },
      explanation:
        'Databricks’ **disk cache** (formerly the Delta cache) automatically copies remote Parquet files, including Delta tables, onto workers’ local SSDs on first read, so later reads are faster. The disk cache detects changed files and invalidates them, so it never serves stale data. The **Spark cache**, by contrast, must be requested explicitly and goes stale when the source changes.',
      examObjective:
        'Understand the basic tuning parameters (spark.sql.shuffle.partitions:, spark.default.parallelism, spark.executor/driver.memory, spark.sql.autoBroadcastJoinThreshold) and re-measure the performance.',
    },
    {
      id: 'flash-statements',
      type: 'flashcard',
      front: 'Cached table is stale. What do `UNCACHE TABLE`, `CLEAR CACHE` and `REFRESH TABLE` each do?',
      back: '`UNCACHE TABLE t`: stop caching **t**. `CLEAR CACHE`: drop **all** cached tables and views. `REFRESH TABLE t`: **invalidate** t’s cached data and metadata; it is re-cached **lazily** on next use.',
    },
    {
      id: 'recap',
      type: 'recap',
      title: 'You can now tell the caches apart',
      points: [
        '**Disk cache**: automatic, file copies on local SSD, never stale (formerly Delta/DBIO cache).',
        '`CACHE SELECT` warms the disk cache; ignored on SQL warehouses and DBR 14.2+.',
        '**Spark cache**: explicit `cache()`/`persist()`, lazy, filled by an action, not change-aware.',
        '`CACHE TABLE` is eager unless `LAZY`; default `MEMORY_AND_DISK`.',
        '`UNCACHE TABLE` drops one table · `CLEAR CACHE` drops all · `REFRESH TABLE` invalidates + lazily re-caches one table.',
        'Cache only expensive, reused, reasonably sized results.',
        'Serverless: no `CACHE TABLE`; caching is the platform’s job.',
      ],
      closing: 'Single queries are covered. Next: watching whole **jobs** over time, from run history to system tables.',
    },
  ],
}
