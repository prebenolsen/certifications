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
      title: 'Duplicate events doubled the reported revenue',
      body: 'A retry bug in the ingestion job delivered Tuesday’s events **twice**. The job did not fail. The error was found only when finance asked why Tuesday’s revenue had doubled.\n\nEvery `SUM` and `COUNT` on a table with duplicates can be wrong, so deduplication is a standard step on the way to silver. Deduplication also raises a harder question. When two rows share a key but differ, such as an old and a new version of a customer, **which row** should be kept?',
      atWork: 'Many sources guarantee *at-least-once* delivery: every event arrives, but a retry or a reconnect can deliver an event again. Assume a source contains duplicates until you have checked.',
    },
    {
      id: 'concept-dedup',
      type: 'concept',
      title: 'distinct vs dropDuplicates: choosing the key',
      body: '`df.distinct()` (SQL: `SELECT DISTINCT *`) removes rows that are identical in **every** column. `df.dropDuplicates()` with no arguments does the same.\n\nMore often the goal is one row per **business key**, even if other columns differ: `df.dropDuplicates(["event_id"])`.\n\nThe catch: **which row survives is arbitrary** and can change between runs. An arbitrary survivor is fine when the rows are true copies, such as a replayed event. An arbitrary survivor is wrong when the rows are different versions of the same record.',
      takeaways: [
        '`distinct()` removes rows that are identical in every column.',
        '`dropDuplicates(["key"])` keeps one arbitrary row per key.',
      ],
    },
    {
      id: 'concept-keep-latest',
      type: 'concept',
      title: 'Keep the latest row per key with row_number()',
      body: 'To choose which row survives, use a **window function**. A window function calculates a value over a group of rows *without* collapsing the group, so each row can be numbered within its key:\n\n`row_number() OVER (PARTITION BY customer_id ORDER BY updated_at DESC)`\n\nThe newest row per customer gets number `1`, the next row gets `2`, and so on. Keeping only number `1` leaves one row per customer: the latest.\n\nDatabricks SQL can filter on a window function directly with **`QUALIFY`**, in the same way that `HAVING` filters on an aggregate. Without `QUALIFY`, the filter needs a subquery.',
      takeaways: [
        '`PARTITION BY` sets the key; `ORDER BY` decides which row gets number 1.',
        '`row_number() … = 1` keeps exactly one row per key.',
        '`QUALIFY` filters on a window function without a subquery.',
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
      explanation: 'Both versions shuffle once, by `customer_id`, and keep the newest update per customer. The same pattern prepares the source of a `MERGE`, the command that updates and inserts rows by key. The next lesson covers `MERGE`, which fails if two source rows match the same target row.',
    },
    {
      id: 'mistake-rank',
      type: 'mistake',
      title: '“rank() and row_number() are interchangeable”',
      myth: '“Any ranking function works for keep-latest: `rank() … = 1` is the same as `row_number() … = 1`.”',
      reality: 'The ranking functions differ on **ties**. If the two newest updates for a customer share an `updated_at`, `rank()` and `dense_rank()` give **both** rows the value 1, so both rows survive. `row_number()` gives every row a different number, so exactly one row per key survives.\n\nWith `row_number()`, the choice between tied rows is still arbitrary. Add a second `ORDER BY` column, such as an ingestion sequence number, to decide the winner.',
    },
    {
      id: 'concept-groupby',
      type: 'concept',
      title: 'groupBy and agg: one summary row per group',
      body: 'Aggregation collapses many rows into one row per group:\n\n`df.groupBy("country").agg(F.count("*").alias("orders"), F.avg("amount").alias("avg_amount"))`\n\nThe most used aggregates are `count`, `sum`, `avg` (also called `mean`), `min` and `max`. Name each result with `alias()`; otherwise the column gets a name like `avg(amount)`.\n\nThe SQL form does the same work: `SELECT country, count(*) AS orders, avg(amount) AS avg_amount FROM orders GROUP BY country`. Every selected column must be grouped or aggregated. `GROUP BY ALL` groups by every non-aggregated column in the select list, so those columns need not be listed again.',
      takeaways: [
        '`groupBy` defines the groups; `agg` calculates values per group.',
        '`mean` and `avg` are the same function.',
        '`groupBy` is a wide transformation: it shuffles rows by the grouping key.',
      ],
    },
    {
      id: 'concept-count-family',
      type: 'concept',
      title: 'Five ways to count',
      body: 'Each count function answers a different question:\n\n• `count("*")` / `count(*)`: how many rows are in the group, including rows with nulls?\n• `count("col")`: in how many rows is `col` **not null**?\n• `count_if(cond)` (SQL) / `F.count_if(...)`: in how many rows is the condition true?\n• `countDistinct("col")` / `count(DISTINCT col)`: exactly how many distinct non-null values are there? This count is expensive at scale, because the distinct values must be shuffled and tracked.\n• `approx_count_distinct("col")`: roughly how many distinct non-null values are there? The estimate is far cheaper than the exact count.\n\n`count(*)` and `count(col)` give different results whenever `col` contains nulls. Exam questions often depend on that difference.',
      takeaways: [
        '`count(*)` counts rows; `count(col)` skips nulls.',
        '`countDistinct` is exact and costly; `approx_count_distinct` is a cheap estimate.',
      ],
    },
    {
      id: 'concept-approx',
      type: 'concept',
      title: 'approx_count_distinct: a cheap estimate of distinct values',
      body: 'Counting distinct values **exactly** across billions of rows is expensive. `approx_count_distinct("user_id")` returns an estimate at a fraction of the cost.\n\nThe function uses an algorithm called **HyperLogLog**. Each partition builds a small, fixed-size summary of its values, and Spark merges the summaries into one estimate.\n\nThe default accuracy is **5%**. This number is the *relative standard deviation*, the typical size of the error, not a hard limit. A single estimate can be off by more than 5%. The `rsd` argument changes the accuracy: `approx_count_distinct("user_id", 0.01)` asks for 1%, at a higher cost.\n\nUse the estimate for dashboards and monitoring. Use the exact count when the number has legal or financial weight, as in billing or regulatory reporting.',
      takeaways: [
        'HyperLogLog merges small summaries instead of shuffling every distinct value.',
        'The default relative standard deviation is 5%; change it with `rsd`.',
        'Use exact counts for billing and compliance.',
      ],
    },
    {
      id: 'concept-having',
      type: 'concept',
      title: 'WHERE vs HAVING',
      body: 'Both clauses filter, but at different points in the query:\n\n• **`WHERE`** filters **rows before** grouping. `WHERE` can’t reference an aggregate.\n• **`HAVING`** filters **groups after** aggregation. A condition on an aggregate goes here, such as `HAVING count(*) > 10`.\n\n`SELECT customer_id, sum(amount) AS spend FROM orders WHERE status = \'complete\' GROUP BY customer_id HAVING sum(amount) > 1000`\n\nPySpark has no `having` method. Aggregate first, then call `filter` on the aggregated column. Put every condition that doesn’t need an aggregate in `WHERE`, so fewer rows reach the shuffle.',
      takeaways: [
        '`WHERE` filters rows before grouping; `HAVING` filters groups after aggregation.',
        'In PySpark, `.groupBy().agg(...).filter(...)` does the job of `HAVING`.',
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
      title: 'describe() vs summary(): quick statistics for a DataFrame',
      body: 'Two methods calculate basic statistics for the numeric and string columns of a DataFrame:\n\n• **`df.describe()`** returns `count`, `mean`, `stddev`, `min` and `max`.\n• **`df.summary()`** returns the same statistics **plus the 25%, 50% and 75% percentiles**. `summary()` can also return only the statistics you name: `df.summary("count", "min", "50%", "max")`.\n\nBoth methods return a DataFrame, so show the result with `.show()` or `display()`. Both methods scan all the data, which is slow on a very large table. In a notebook, the output of `display(df)` can also show a **data profile**, with similar statistics and charts.',
      takeaways: [
        '`describe()` returns count, mean, stddev, min and max.',
        '`summary()` adds the 25%, 50% and 75% percentiles and lets you choose the statistics.',
      ],
    },
    {
      id: 'example-agg',
      type: 'example',
      title: 'Deduplicate, then aggregate per day',
      intro: 'Remove the replayed events first, then summarize per day:',
      code: {
        language: 'python',
        content:
          'from pyspark.sql import functions as F\n\nclean = events.dropDuplicates(["event_id"])          # replayed events are true copies\n\ndaily = (clean\n  .groupBy("event_date")\n  .agg(\n    F.count("*").alias("events"),\n    F.count("user_id").alias("events_with_user"),\n    F.approx_count_distinct("user_id").alias("unique_users_approx"),\n    F.avg("duration_ms").alias("avg_duration_ms"),\n  )\n  .filter(F.col("events") >= 1000))                  # like HAVING: skip days with few events\n\nclean.summary().show()   # count, mean, stddev, min, 25/50/75%, max',
      },
      explanation: 'Deduplicating **before** aggregating keeps the duplicates out of every count and average. `dropDuplicates` is safe here because replayed events are identical copies. Different versions of a record would need the keep-latest pattern with `row_number()`.',
    },
    {
      id: 'mistake-order',
      type: 'mistake',
      title: 'Aggregating before deduplicating',
      myth: '“We can clean up duplicates later. Let’s build the daily aggregates first.”',
      reality: 'After aggregation, the duplicates are part of the totals. The aggregate table no longer contains the individual rows, so the duplicates can be neither found nor removed there. Deduplicate earlier, between bronze and silver, so that every table built on silver gets correct counts.',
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
        a: '`dropDuplicates` keeps one row per key, but that row is arbitrary and not necessarily the latest.',
        b: 'The ordering puts the newest row first, and `row_number()` never gives two rows the same number, so exactly one row per customer survives.',
        c: 'The result has only the key and the latest timestamp. Every other column is lost unless you join back to the source.',
        d: '`rank()` gives tied rows the same rank, so two updates with the same timestamp would both survive.',
      },
      explanation: '`dropDuplicates` keeps an arbitrary row per key. To keep a specific row, number the rows within each key with `row_number()`, newest first, and keep row 1. `row_number()` never gives two rows in a group the same number, unlike `rank()` and `dense_rank()`.',
      examObjective:
        'Perform data deduplication operations and aggregate operations on DataFrames, such as count, approximate count distinct, and mean, summary.',
    },
    {
      id: 'mcq-approx',
      type: 'mcq',
      question: 'A monitoring dashboard shows unique visitors over about 5 billion events and is refreshed hourly. With an exact `countDistinct`, the job takes more than an hour. What is the standard fix?',
      options: [
        { id: 'a', text: 'Use `approx_count_distinct` and accept a small error in the count.' },
        { id: 'b', text: 'Run `countDistinct` on a 1% random sample and multiply by 100.' },
        { id: 'c', text: 'Use `count("*")`, because total events approximate unique visitors.' },
        { id: 'd', text: 'Cache the DataFrame and run the exact `countDistinct` again.' },
      ],
      correct: ['a'],
      optionFeedback: {
        a: 'A monitoring dashboard can tolerate a small error, and the estimate is far cheaper than an exact count.',
        b: 'Distinct counts don’t grow in proportion to the sample. A frequent visitor appears in almost any sample, so multiplying by 100 counts that visitor about 100 times.',
        c: 'One visitor can produce thousands of events, so total events say little about unique visitors.',
        d: 'Caching doesn’t remove the shuffle that makes exact distinct counting slow.',
      },
      explanation: '`approx_count_distinct` estimates the number of distinct values with the HyperLogLog algorithm. The estimate has a default relative standard deviation of 5%, adjustable with `rsd`, and costs far less than an exact count. Keep exact distinct counts for numbers with legal or billing weight.',
      examObjective:
        'Perform data deduplication operations and aggregate operations on DataFrames, such as count, approximate count distinct, and mean, summary.',
    },
    {
      id: 'flash-dedup',
      type: 'flashcard',
      front: 'distinct() vs dropDuplicates(["order_id"]): what’s the difference?',
      back: '`distinct()` removes rows that are identical in **all** columns. `dropDuplicates(["order_id"])` keeps one row per `order_id`, even if the rows differ in other columns. The row that survives is arbitrary.',
    },
    {
      id: 'recap',
      type: 'recap',
      title: 'You can now deduplicate and summarize data',
      points: [
        '`distinct()` removes fully identical rows; `dropDuplicates(keys)` keeps one arbitrary row per key.',
        'To keep the latest row per key, filter on `row_number() OVER (PARTITION BY key ORDER BY ts DESC) = 1`. In SQL, use `QUALIFY`. `rank()` keeps every tied row.',
        '`count(*)` counts rows, `count(col)` counts non-null values, and `count_if` counts rows that meet a condition.',
        '`countDistinct` is exact; `approx_count_distinct` is an estimate with a default relative standard deviation of 5% (`rsd`).',
        '`WHERE` filters rows before grouping; `HAVING` filters groups after aggregation.',
        '`describe()` returns count, mean, stddev, min and max; `summary()` adds the 25%, 50% and 75% percentiles.',
      ],
      closing: 'The data is now deduplicated and summarized. Next: writing the data into Delta tables with append, overwrite and MERGE. 💾',
    },
  ],
}
