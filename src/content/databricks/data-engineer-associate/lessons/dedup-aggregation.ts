import type { Lesson } from '@/types/content'

/**
 * Lesson: deduplication (distinct, dropDuplicates, keep-latest with window
 * functions) and aggregation (groupBy/agg, count variants, approximate
 * distinct counts, HAVING, describe/summary).
 * Maps to exam Section 3 (perform data deduplication and aggregate operations
 * such as count, approximate count distinct, and mean, summary).
 *
 * v2: added keep-latest with row_number() and QUALIFY, rank vs row_number,
 * the count family, countDistinct vs approx_count_distinct, SQL GROUP BY /
 * HAVING, and describe() vs summary().
 */
export const dedupAggregationLesson: Lesson = {
  id: 'dedup-aggregation',
  title: 'Deduplication & aggregation',
  summary:
    'Choosing which duplicate survives, keep-latest with window functions, the count family, approximate distinct counts, HAVING vs WHERE, and profiling with describe() and summary().',
  status: 'complete',
  cards: [
    {
      id: 'hook',
      type: 'scenario',
      eyebrow: 'Why this matters',
      title: 'Revenue that doubled overnight',
      body: 'A retry bug in the ingestion job delivered many events **twice**. Nobody noticed until finance asked why Tuesday’s revenue doubled.\n\nDuplicates are not cosmetic: every `SUM` and `COUNT` downstream silently inherits them. Deduplication is a standard step on the way to silver. Deduplication also has a subtler half: when two rows share a key but differ, such as an old and a new version of a customer, **which one** survives?',
      atWork:
        'At-least-once delivery is everywhere (retries, replays, reconnects). Assume duplicates exist until proven otherwise.',
    },
    {
      id: 'concept-dedup',
      type: 'concept',
      title: 'distinct vs dropDuplicates: choosing the key',
      body: '`df.distinct()` (SQL: `SELECT DISTINCT *`) removes rows that are identical in **every** column. `df.dropDuplicates()` with no arguments does the same.\n\nUsually you want `df.dropDuplicates(["event_id"])`: keep one row per **business key**, even if other columns differ.\n\nThe catch: **which row survives is arbitrary**, and can change between runs. An arbitrary survivor is fine for true copies (a replayed event) but wrong when the rows are different versions of the same record.',
      takeaways: [
        'distinct() = drop fully identical rows.',
        'dropDuplicates(["key"]) = one row per key; the survivor is arbitrary.',
      ],
    },
    {
      id: 'concept-keep-latest',
      type: 'concept',
      title: 'Keep-latest: rank within each key, keep rank 1',
      body: 'To decide the survivor, use a **window function**. A window groups rows by key *without* collapsing them, so each row can be numbered within its group:\n\n`row_number() OVER (PARTITION BY customer_id ORDER BY updated_at DESC)`\n\nThe newest row per customer gets row number `1`, the next row gets `2`, and so on. Filter to row number `1` for exactly one row per key: the latest, every time.\n\nDatabricks SQL has a shortcut, **`QUALIFY`**, which filters on a window function the way `HAVING` filters on an aggregate, so no subquery is needed.',
      takeaways: [
        'PARTITION BY = the key; ORDER BY = the tie-breaker that picks the winner.',
        'row_number() … = 1 keeps exactly one row per key, deterministically.',
        '`QUALIFY` filters on a window result directly.',
      ],
    },
    {
      id: 'example-keep-latest',
      type: 'example',
      title: 'Latest row per key, in SQL and PySpark',
      code: {
        language: 'python',
        content:
          '# SQL with QUALIFY\nlatest = spark.sql("""\n  SELECT *\n  FROM crm.bronze.customer_updates\n  QUALIFY row_number() OVER (PARTITION BY customer_id ORDER BY updated_at DESC) = 1\n""")\n\n# PySpark equivalent\nfrom pyspark.sql import functions as F, Window\n\nw = Window.partitionBy("customer_id").orderBy(F.col("updated_at").desc())\nlatest = (spark.table("crm.bronze.customer_updates")\n  .withColumn("rn", F.row_number().over(w))\n  .filter("rn = 1")\n  .drop("rn"))',
      },
      explanation:
        'Both versions shuffle once (by `customer_id`) and keep the newest update per customer. Keep-latest is also how you clean a MERGE source, which must not contain two rows for the same key.',
    },
    {
      id: 'mistake-rank',
      type: 'mistake',
      title: '“rank() and row_number() are interchangeable”',
      myth: '“Any ranking function works for keep-latest: `rank() … = 1` is the same as `row_number() … = 1`.”',
      reality:
        'The ranking functions differ on **ties**. If two updates for one customer share an `updated_at`, `rank()` and `dense_rank()` give **both** updates the value 1, so both rows survive. `row_number()` always assigns 1, 2, 3 with no ties, so exactly one row per key survives. Add a second ORDER BY column (e.g. an ingest sequence) so the winner is not arbitrary.',
    },
    {
      id: 'concept-groupby',
      type: 'concept',
      title: 'groupBy + agg: the summarizing machine',
      body: 'Aggregation collapses many rows into one per group:\n\n`df.groupBy("country").agg(F.count("*").alias("orders"), F.avg("amount").alias("avg_amount"), F.sum("amount"))`\n\n`count`, `sum`, `avg` (alias `mean`), `min`, `max` are the everyday five. Always `alias()` aggregates, or the column is named `sum(amount)`.\n\nThe SQL form is the same plan: `SELECT country, count(*), avg(amount) FROM orders GROUP BY country`. Every selected column must be grouped or aggregated. `GROUP BY ALL` groups by every non-aggregated column in the select list.',
      takeaways: [
        'groupBy defines the groups; agg computes per group.',
        'mean == avg. Alias every aggregate.',
        'A groupBy is wide: it shuffles by the grouping key.',
      ],
    },
    {
      id: 'concept-count-family',
      type: 'concept',
      title: 'The count family',
      body: 'Five counts, five different questions:\n\n• `count("*")` / `count(*)`: rows in the group, nulls included.\n• `count("col")`: rows where `col` is **not null**.\n• `count_if(cond)` (SQL) / `F.count_if(...)`: rows where the condition is true.\n• `countDistinct("col")` / `count(DISTINCT col)`: exact number of distinct non-null values. Expensive at scale, because every distinct value is shuffled and tracked.\n• `approx_count_distinct("col")`: an estimate of the same number, far cheaper.\n\nMixing up `count(*)` and `count(col)` is a classic exam distractor.',
      takeaways: [
        'count(*) counts rows; count(col) skips nulls.',
        'countDistinct is exact and costly; approx_count_distinct is an estimate.',
      ],
    },
    {
      id: 'concept-approx',
      type: 'concept',
      title: 'approx_count_distinct: fast, slightly fuzzy counting',
      body: 'Counting **exact** distinct values on billions of rows is expensive.\n\n`approx_count_distinct("user_id")` uses the **HyperLogLog** sketch: each partition keeps a small fixed-size summary, and summaries merge cheaply. The function answers "how many unique users?" at a fraction of the cost, with a bounded error: **5% by default**. The `rsd` argument adjusts the error (`approx_count_distinct("user_id", 0.01)` for 1%).\n\nFor dashboards and monitoring, approximately right now beats exactly right later. When the number is contractual (billing, regulatory reporting), use the exact count.',
      takeaways: [
        'HyperLogLog: small mergeable summaries instead of every value.',
        'Default max relative error 5%; tune with `rsd`.',
        'Exact counts for money and compliance.',
      ],
    },
    {
      id: 'concept-having',
      type: 'concept',
      title: 'WHERE vs HAVING',
      body: 'Two filters, two moments:\n\n• **`WHERE`** filters **rows before** grouping. `WHERE` can’t reference an aggregate.\n• **`HAVING`** filters **groups after** aggregation. A condition on an aggregate goes here, such as `HAVING count(*) > 10`.\n\n`SELECT customer_id, sum(amount) AS spend FROM orders WHERE status = \'complete\' GROUP BY customer_id HAVING sum(amount) > 1000`\n\nPySpark has no `having`: aggregate, then `filter` on the aggregated column. Filter as much as possible with `WHERE`, so fewer rows reach the shuffle.',
      takeaways: [
        'WHERE = rows, before grouping. HAVING = groups, after.',
        'PySpark: `.groupBy().agg(...).filter(...)` plays the role of HAVING.',
      ],
    },
    {
      id: 'tf-having',
      type: 'truefalse',
      statement: '`SELECT region, count(*) FROM orders WHERE count(*) > 100 GROUP BY region` returns the regions with more than 100 orders.',
      answer: false,
      explanation:
        'The query fails: `WHERE` runs before grouping, so it cannot use an aggregate. Conditions on aggregates go in **`HAVING`**: `… GROUP BY region HAVING count(*) > 100`.',
    },
    {
      id: 'concept-describe-summary',
      type: 'concept',
      title: 'describe() vs summary(): instant profiles',
      body: 'Two one-call profiles of a DataFrame:\n\n• **`df.describe()`** returns `count`, `mean`, `stddev`, `min`, `max` for each column.\n• **`df.summary()`** returns all the `describe()` statistics **plus the 25%, 50% and 75% percentiles**. You can also ask for specific statistics: `df.summary("count", "min", "50%", "max")`.\n\nBoth methods return a DataFrame (display it or call `.show()`). Both methods scan all the data: fine on a sample, costly on a giant table. In a notebook, `display(df)` also offers a Data Profile tab with the same statistics as charts.',
      takeaways: [
        'describe = count, mean, stddev, min, max.',
        'summary = the describe statistics + quartiles; you can choose which statistics to compute.',
      ],
    },
    {
      id: 'example-agg',
      type: 'example',
      title: 'The full pattern',
      intro: 'Dedup, then summarize per group:',
      code: {
        language: 'python',
        content:
          'from pyspark.sql import functions as F\n\nclean = events.dropDuplicates(["event_id"])          # replayed events are true copies\n\ndaily = (clean\n  .groupBy("event_date")\n  .agg(\n    F.count("*").alias("events"),\n    F.count("user_id").alias("events_with_user"),\n    F.approx_count_distinct("user_id").alias("unique_users_approx"),\n    F.avg("duration_ms").alias("avg_duration_ms"),\n  )\n  .filter(F.col("events") > 0))                     # HAVING-style filter\n\nclean.summary().show()   # count, mean, stddev, min, 25/50/75%, max',
      },
      explanation:
        'Dedup **before** aggregating, so sums and counts never see the duplicates. `dropDuplicates` is safe here because replayed events are identical copies; versioned records would need keep-latest.',
    },
    {
      id: 'mistake-order',
      type: 'mistake',
      title: 'Aggregating first, deduplicating never',
      myth: '“We can clean up duplicates later. Let’s build the daily aggregates first.”',
      reality:
        'Once rows are collapsed into aggregates, the duplicates are **baked in** and undetectable: you cannot un-sum a number. Dedup belongs upstream (bronze → silver), so every consumer inherits clean counts.',
    },
    {
      id: 'mcq-keep-latest',
      type: 'mcq',
      question:
        'A bronze table receives several updates per customer per day. Silver must contain exactly one row per `customer_id`: the one with the latest `updated_at`. Which approach guarantees this?',
      options: [
        { id: 'a', text: '`dropDuplicates(["customer_id"])`' },
        { id: 'b', text: 'Number rows with `row_number() OVER (PARTITION BY customer_id ORDER BY updated_at DESC)` and keep row 1.' },
        { id: 'c', text: '`groupBy("customer_id").agg(max("updated_at"))`' },
        { id: 'd', text: 'Keep rows where `rank() OVER (PARTITION BY customer_id ORDER BY updated_at DESC) = 1`.' },
      ],
      correct: ['b'],
      optionFeedback: {
        a: 'One row per key, but which one survives is arbitrary, not necessarily the latest.',
        b: 'The ordering picks the newest row, and row_number never ties, so exactly one row per customer survives.',
        c: 'This returns only the key and the latest timestamp, losing every other column; you would have to join back.',
        d: 'rank() gives tied rows the same rank, so two updates with the same timestamp would both survive.',
      },
      explanation:
        '`dropDuplicates` keeps an arbitrary row per key. To keep a specific row, number the rows inside each key with `row_number()` ordered by the tie-breaker (newest first) and keep row 1. `row_number` never assigns ties, unlike `rank` and `dense_rank`.',
      examObjective:
        'Perform data deduplication operations and aggregate operations on DataFrames, such as count, approximate count distinct, and mean, summary.',
    },
    {
      id: 'mcq-approx',
      type: 'mcq',
      question:
        'A monitoring dashboard needs "unique visitors" over ~5 billion events, refreshed hourly. Exact countDistinct makes the job miss its SLA. What is the standard fix?',
      options: [
        { id: 'a', text: 'Use approx_count_distinct, accepting a small bounded error for a large speedup.' },
        { id: 'b', text: 'Run countDistinct on a 1% random sample and multiply by 100.' },
        { id: 'c', text: 'count("*"): total events approximate unique visitors well enough.' },
        { id: 'd', text: 'Cache the DataFrame and rerun exact countDistinct.' },
      ],
      correct: ['a'],
      optionFeedback: {
        a: 'Monitoring-grade distinct counts at scale are what `approx_count_distinct` exists for.',
        b: 'Distinct counts don’t scale linearly with sample size; frequent and rare values break the multiplication.',
        c: 'Total events ≠ unique visitors; one user can produce thousands of events.',
        d: 'Caching doesn’t remove the shuffle that makes exact distinct counting slow.',
      },
      explanation:
        '`approx_count_distinct` uses HyperLogLog sketches with a default maximum relative error of 5% (tunable with `rsd`). For operational metrics that error is invisible and the speedup is large; keep exact distinct counts for numbers with legal or billing weight.',
      examObjective:
        'Perform data deduplication operations and aggregate operations on DataFrames, such as count, approximate count distinct, and mean, summary.',
    },
    {
      id: 'flash-dedup',
      type: 'flashcard',
      front: 'distinct() vs dropDuplicates(["order_id"]): what’s the difference?',
      back: '`distinct()` removes rows identical in **all** columns. `dropDuplicates([cols])` keeps one row per **key**, even if the rows differ elsewhere; the survivor is arbitrary.',
    },
    {
      id: 'recap',
      type: 'recap',
      title: 'You now deduplicate and summarize with intent',
      points: [
        'distinct = identical rows; dropDuplicates(keys) = one row per key, arbitrary survivor.',
        'Keep-latest = row_number() OVER (PARTITION BY key ORDER BY ts DESC) = 1, or QUALIFY. rank() keeps ties.',
        'count(*) rows · count(col) non-nulls · count_if conditions · countDistinct exact · approx_count_distinct (5% default, `rsd`).',
        'WHERE filters rows before grouping; HAVING filters groups after aggregation.',
        'describe() = count/mean/stddev/min/max; summary() adds quartiles.',
      ],
      closing: 'Clean, deduplicated, summarized. Next: writing the data into Delta tables safely: append, overwrite, and MERGE. 💾',
    },
  ],
}
