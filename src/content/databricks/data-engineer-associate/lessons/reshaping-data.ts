import type { Lesson } from '@/types/content'

/**
 * Lesson: manipulating columns and rows — select/selectExpr, add, rename,
 * drop, split, filter, the everyday date and string functions, explode, and
 * pivot/unpivot.
 * Maps to exam Section 3 (add, drop, split, rename columns, apply filters,
 * explode arrays).
 *
 * v2: added select/selectExpr, date-part and string functions
 * (regexp_extract, concat_ws), PIVOT (SQL and groupBy().pivot()) and
 * UNPIVOT/stack. Deep array handling moved to `nested-data`, next.
 */
export const reshapingDataLesson: Lesson = {
  id: 'reshaping-data',
  title: 'Reshaping tables: columns, rows & pivots',
  summary:
    'The everyday column and row moves, the date and string functions every job uses, explode() for arrays, and pivoting between long and wide shapes.',
  status: 'complete',
  cards: [
    {
      id: 'hook',
      type: 'scenario',
      eyebrow: 'Why this matters',
      title: 'The table is right, the shape is wrong',
      body: 'Silver has everything the marketing team asked for, technically. The name is one `full_name` column; marketing needs first and last name split. Amounts are in cents, not euros. Dates are timestamps, not `yyyy-MM` months. Each order row holds an **array of items**, and marketing’s tool needs **one row per item**. Finance wants the same sales with **one column per month**.\n\nNo new data is needed, only reshaping. These moves are most of day-to-day PySpark and SQL.',
      atWork:
        'Most transformation code is not clever algorithms; it reshapes data to match what a consumer expects.',
    },
    {
      id: 'concept-columns',
      type: 'concept',
      title: 'The column toolkit',
      body: 'Four verbs cover nearly everything:\n\n• **Add or replace**: `withColumn("price_eur", F.col("price_cents") / 100)`. An existing column with that name is overwritten. `withColumns({...})` adds several columns at once.\n• **Rename**: `withColumnRenamed("cust_nm", "customer_name")`.\n• **Drop**: `drop("legacy_id", "temp_col")`. Dropping a column that doesn’t exist is silently ignored.\n• **Split**: `F.split("full_name", " ")` returns an **array**; take parts with `.getItem(0)` (0-based).\n\nEach method returns a **new** DataFrame; the original DataFrame is untouched.',
      takeaways: [
        'withColumn adds or replaces; withColumnRenamed renames; drop removes.',
        'split() turns one string into an array of parts (pattern is a regex).',
        'DataFrames are immutable: every operation returns a new one.',
      ],
    },
    {
      id: 'concept-select',
      type: 'concept',
      title: 'select and selectExpr: say exactly what comes out',
      body: '`withColumn` adds to whatever is there. **`select`** states the full output: only the listed columns survive, in that order.\n\n`df.select("order_id", F.col("amount").alias("amount_eur"), F.year("order_ts").alias("yr"))`\n\n**`selectExpr`** takes SQL expression strings instead, handy when the logic is easier to write in SQL:\n\n`df.selectExpr("order_id", "amount / 100 AS amount_eur", "upper(country) AS country")`\n\nEnd a job with `select` to fix the output schema, so a stray helper column can’t leak into the table.',
      takeaways: [
        'select = choose and derive the exact output columns.',
        'selectExpr = select with SQL expression strings.',
        '`alias()` names a derived column.',
      ],
    },
    {
      id: 'concept-filter',
      type: 'concept',
      title: 'Filtering rows',
      body: '`filter()` and its alias `where()` keep rows matching a condition:\n\n`df.filter(F.col("status") == "active")`\n`df.filter((F.col("amount") > 100) & (F.col("country") == "NO"))`\n`df.filter("amount > 100 AND country = \'NO\'")` (a SQL string also works)\n\nThe PySpark quirks: `&`, `|`, `~` instead of `and`, `or`, `not`, and **parentheses around each condition**, because Python binds `&` tighter than `==`. Null tests are `F.col("x").isNull()` / `.isNotNull()`, never `== None`.',
      takeaways: [
        'filter == where; both keep matching rows.',
        'Use & | ~ with parentheses, not Python’s and/or/not.',
        'Test nulls with isNull()/isNotNull().',
      ],
    },
    {
      id: 'concept-dates',
      type: 'concept',
      title: 'Date and timestamp functions',
      body: 'The same function names work in SQL and in `pyspark.sql.functions`:\n\n• **Parts**: `year(ts)`, `month(ts)`, `dayofmonth(ts)`, `dayofweek(ts)` (1 = Sunday), `hour(ts)`.\n• **Formatting**: `date_format(ts, \'yyyy-MM\')` returns a **string** such as `"2026-03"`.\n• **Truncating**: `date_trunc(\'MONTH\', ts)` returns a **timestamp** at the start of the month, so it still sorts and compares as a date.\n• **Arithmetic**: `date_add(d, 7)`, `datediff(end, start)` (days), `current_date()`, `current_timestamp()`.\n• **Parsing**: `to_date(str, fmt)`, `to_timestamp(str, fmt)`.',
      takeaways: [
        'year / month / dayofmonth extract parts as integers.',
        'date_format → string; date_trunc → timestamp.',
        'datediff(end, start) counts days.',
      ],
    },
    {
      id: 'concept-strings',
      type: 'concept',
      title: 'String functions: extract and assemble',
      body: '• **`regexp_extract(col, pattern, idx)`** returns capture group `idx` of the first match: `regexp_extract(email, \'@(.*)$\', 1)` gives the domain. Group `0` is the whole match. **No match returns an empty string**, not null.\n• **`concat_ws(sep, a, b, …)`** joins values with a separator and **skips nulls**. Plain `concat(a, b)` returns **null if any input is null**.\n• **`substring(col, pos, len)`** is 1-based. `length`, `lpad`, `initcap` complete the set.\n\nThe cleaning functions from the bronze-to-silver lesson (`trim`, `lower`, `regexp_replace`) belong to the same family.',
      takeaways: [
        'regexp_extract(col, pattern, group): no match → empty string.',
        'concat_ws skips nulls; concat returns null if any input is null.',
      ],
    },
    {
      id: 'example-reshape',
      type: 'example',
      title: 'All the moves in one job',
      intro: 'The marketing reshape, start to finish:',
      code: {
        language: 'python',
        content:
          'from pyspark.sql import functions as F\n\nresult = (orders\n  .withColumn("price_eur", F.col("price_cents") / 100)\n  .withColumn("name_parts", F.split("full_name", " "))\n  .withColumn("first_name", F.col("name_parts").getItem(0))\n  .withColumn("email_domain", F.regexp_extract("email", "@(.*)$", 1))\n  .withColumn("order_month", F.date_format("order_ts", "yyyy-MM"))\n  .withColumnRenamed("cust_id", "customer_id")\n  .filter((F.col("status") == "completed") & F.col("email").isNotNull())\n  .withColumn("item", F.explode("items"))\n  .select("order_id", "customer_id", "first_name", "email_domain",\n          "order_month", "item", "price_eur"))',
      },
      explanation:
        'Read the chain top to bottom: derive, split, extract, format, rename, filter, explode, then a final `select` that fixes the output schema. Chained single-purpose steps are easier to debug than one clever expression.',
    },
    {
      id: 'concept-explode',
      type: 'concept',
      title: 'explode(): arrays become rows',
      body: 'Nested JSON often produces a row like `order 42 → items: [book, pen, mug]`. In that shape you cannot aggregate revenue per item.\n\n`F.explode("items")` **unfolds the array**: one output row per element, with the other columns copied along. Three items → three rows. `explode` is the standard bridge from nested bronze data to flat silver tables. Its variants (`explode_outer`, `posexplode`) and the rest of the array toolkit are the next lesson.',
      takeaways: [
        'explode = one row per array element.',
        'Other columns are duplicated onto each new row.',
        'The row count grows; expect and verify the growth.',
      ],
    },
    {
      id: 'diagram-explode',
      type: 'diagram',
      title: 'What explode does to a row',
      spec: {
        kind: 'flow',
        steps: [
          { label: 'order 42', sublabel: 'items = [book, pen, mug]', tone: 'brand' },
          { label: 'explode("items")', tone: 'neutral' },
          { label: '3 rows', sublabel: '42·book — 42·pen — 42·mug', tone: 'good' },
        ],
      },
      caption: 'One nested row in, one flat row per element out.',
    },
    {
      id: 'mistake-explode-count',
      type: 'mistake',
      title: 'Counting after explode',
      myth: '“Row count changed after my transformation, so something is broken.”',
      reality:
        'After `explode()`, a larger row count is **correct**: one-row-per-order became one-row-per-item. The real danger is `count()`-ing exploded rows and reporting them as "orders". Know the **grain** (what one row means) of every table, and name tables after it (`order_items`, not `orders2`).',
    },
    {
      id: 'concept-pivot',
      type: 'concept',
      title: 'PIVOT: long to wide',
      body: 'Data usually arrives **long**: one row per product per month. Reports often want the data **wide**: one row per product, one column per month. A pivot turns the distinct values of one column into column headers and fills the cells with an aggregate, like a spreadsheet pivot table.\n\nPySpark: `df.groupBy("product").pivot("month", ["Jan", "Feb", "Mar"]).agg(F.sum("sales"))`\n\nThe list of pivot values is optional, but supply it. Without the list, Spark runs an **extra job** to find the distinct values, and a new value next month silently adds a column. Every pivot needs an aggregate, even when each cell has one value (use `first()` then).',
      takeaways: [
        'Pivot = distinct values of one column become columns.',
        'Grouping column(s) stay as rows; an aggregate fills the cells.',
        'List the pivot values to avoid an extra job and a drifting schema.',
      ],
    },
    {
      id: 'example-pivot',
      type: 'example',
      title: 'PIVOT in SQL',
      code: {
        language: 'sql',
        content:
          "-- Long: (product, month, sales)\nSELECT * FROM (\n  SELECT product, month, sales FROM shop.silver.monthly_sales\n)\nPIVOT (\n  SUM(sales) FOR month IN ('Jan' AS jan, 'Feb' AS feb, 'Mar' AS mar)\n);\n\n-- Result: product | jan | feb | mar   (one row per product)",
      },
      explanation:
        'Columns not named in the `PIVOT` clause (here `product`) become the implicit grouping. So the inner `SELECT` lists exactly the columns you want: an extra column would split the rows further.',
    },
    {
      id: 'concept-unpivot',
      type: 'concept',
      title: 'UNPIVOT: wide back to long',
      body: 'UNPIVOT is the reverse of PIVOT: a spreadsheet export with columns `jan`, `feb`, `mar` becomes rows of `(product, month, sales)`, the shape every aggregation and chart expects.\n\n• SQL: `SELECT * FROM wide UNPIVOT (sales FOR month IN (jan, feb, mar))`\n• PySpark: `df.unpivot("product", ["jan", "feb", "mar"], "month", "sales")` (alias `melt`)\n• Older code uses the `stack` expression: `selectExpr("product", "stack(3, \'jan\', jan, \'feb\', feb, \'mar\', mar) AS (month, sales)")`\n\nBy default `UNPIVOT` drops rows whose value is null; `UNPIVOT INCLUDE NULLS` keeps them.',
      takeaways: [
        'Unpivot = columns become (name, value) rows.',
        'SQL UNPIVOT · DataFrame unpivot/melt · legacy stack().',
      ],
    },
    {
      id: 'mcq-reshape',
      type: 'mcq',
      question:
        'A DataFrame has a `tags` column of type array<string>, and you need to count how many times each individual tag occurs across all rows. Which is the right first step?',
      options: [
        { id: 'a', text: '`df.withColumn("tag", explode("tags"))`, then group by tag and count.' },
        { id: 'b', text: '`df.filter(col("tags").isNotNull()).count()`' },
        { id: 'c', text: '`df.withColumnRenamed("tags", "tag")`, then group by tag.' },
        { id: 'd', text: '`df.drop("tags").distinct()`' },
      ],
      correct: ['a'],
      optionFeedback: {
        a: 'Unfold the array to one row per tag; then an ordinary groupBy/count works.',
        b: 'This code counts rows that *have* tags, not occurrences of each tag.',
        c: 'Renaming doesn’t change the type; you would be grouping by whole arrays.',
        d: 'Dropping the column removes exactly the data you need.',
      },
      explanation:
        'Aggregating array *elements* starts with `explode()`: get to one row per element, then use ordinary grouping.',
      examObjective:
        'Manipulate columns, rows, and table structures by adding, dropping, splitting, renaming column names, applying filters, and exploding arrays.',
    },
    {
      id: 'mcq-pivot',
      type: 'mcq',
      question:
        'Table `sales(region STRING, quarter STRING, amount DOUBLE)` has 5 regions and 4 quarters (Q1–Q4), one row per region per quarter. What does this query return?\n\n`SELECT * FROM (SELECT region, quarter, amount FROM sales) PIVOT (SUM(amount) FOR quarter IN (\'Q1\', \'Q2\', \'Q3\', \'Q4\'))`',
      options: [
        { id: 'a', text: '5 rows and 5 columns: `region` plus one column per quarter.' },
        { id: 'b', text: '20 rows and 3 columns, unchanged.' },
        { id: 'c', text: '4 rows (one per quarter) and 6 columns (one per region plus quarter).' },
        { id: 'd', text: 'An error, because PIVOT requires a GROUP BY clause.' },
      ],
      correct: ['a'],
      optionFeedback: {
        a: 'The non-pivoted column `region` becomes the grouping (5 rows); each listed quarter value becomes a column holding SUM(amount).',
        b: '20 rows and 3 columns is the long input shape; PIVOT turns quarter values into columns.',
        c: 'Backwards: the values in the `FOR` column become columns, and the remaining column stays as rows.',
        d: 'PIVOT groups implicitly by every column not used in the aggregate or the `FOR` clause.',
      },
      explanation:
        'PIVOT turns the listed values of the `FOR` column into columns, fills them with the aggregate, and groups implicitly by the remaining columns. Long (region, quarter, amount) becomes wide (region, Q1, Q2, Q3, Q4).',
      examObjective:
        'Manipulate columns, rows, and table structures by adding, dropping, splitting, renaming column names, applying filters, and exploding arrays.',
    },
    {
      id: 'tf-immutable',
      type: 'truefalse',
      statement: '`df.drop("col_x")` removes the column from `df` itself.',
      answer: false,
      explanation:
        'DataFrames are **immutable**: `drop()` returns a *new* DataFrame without the column; `df` is unchanged. Forgetting to assign the result (`df = df.drop(...)`) is a classic beginner mistake.',
    },
    {
      id: 'flash-regexp',
      type: 'flashcard',
      front: 'What does `regexp_extract(col, pattern, 1)` return when the pattern doesn’t match? And `concat(a, b)` when `b` is null?',
      back: '`regexp_extract` → an **empty string** (not null). `concat` → **null**; `concat_ws` would skip the null instead.',
    },
    {
      id: 'recap',
      type: 'recap',
      title: 'You can now bend tables to any shape',
      points: [
        'withColumn / withColumnRenamed / drop / split for column surgery; select / selectExpr to fix the output.',
        'filter (= where) with & | ~ and parentheses.',
        'Dates: year/month/dayofmonth, date_format → string, date_trunc → timestamp, datediff.',
        'Strings: regexp_extract (no match → ""), concat_ws skips nulls.',
        'explode() unfolds arrays; the grain changes.',
        'PIVOT = long → wide (list the values); UNPIVOT / unpivot / stack = wide → long.',
      ],
      closing: 'One kind of shape is still left: data nested inside a single column. Structs, arrays, maps and JSON are next. 🪆',
    },
  ],
}
