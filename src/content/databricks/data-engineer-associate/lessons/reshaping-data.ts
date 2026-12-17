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
    'Changing columns and filtering rows, common date and string functions, explode() for arrays, and pivoting between long and wide tables.',
  status: 'complete',
  cards: [
    {
      id: 'hook',
      type: 'scenario',
      eyebrow: 'Why this matters',
      title: 'The table is right, the shape is wrong',
      body: 'The silver table contains all the data the marketing team asked for, but not in the form they need:\n\n• The name is one `full_name` column. Marketing needs separate first and last names.\n• Amounts are in cents. Marketing needs euros.\n• Dates are full timestamps. Marketing needs months such as `2026-03`.\n• Each order row holds an **array of items**. Marketing’s tool needs **one row per item**.\n\nThe finance team wants the same sales with **one column per month**. Neither request needs new data. Both need the same data in a different shape.',
      atWork:
        'Much of the transformation code in a pipeline does this kind of work: renaming, splitting, filtering and reshaping data for the team or tool that uses it.',
    },
    {
      id: 'concept-columns',
      type: 'concept',
      title: 'Adding, renaming, dropping and splitting columns',
      body: 'Four operations cover most column changes:\n\n• **Add or replace**: `withColumn("price_eur", F.col("price_cents") / 100)`. An existing column with that name is overwritten. `withColumns({...})` adds several columns at once.\n• **Rename**: `withColumnRenamed("cust_nm", "customer_name")`.\n• **Drop**: `drop("legacy_id", "temp_col")`. Dropping a column that doesn’t exist has no effect and raises no error.\n• **Split**: `F.split("full_name", " ")` returns an **array** of the parts. `.getItem(0)` takes the first part, because positions start at 0.\n\nEach method returns a **new** DataFrame; the original DataFrame is untouched.',
      takeaways: [
        '`withColumn` adds or replaces a column, `withColumnRenamed` renames it, and `drop` removes it.',
        '`split()` turns one string into an array. The separator is a regular expression, so a literal `|` or `.` must be escaped.',
        'DataFrames are immutable: every operation returns a new DataFrame.',
      ],
    },
    {
      id: 'concept-select',
      type: 'concept',
      title: 'select and selectExpr: choose the output columns',
      body: '`withColumn` keeps all existing columns and adds one. **`select`** defines the whole output: only the listed columns are kept, in the listed order.\n\n`df.select("order_id", F.col("amount").alias("amount_eur"), F.year("order_ts").alias("yr"))`\n\n**`selectExpr`** takes SQL expressions as strings, which helps when the logic is easier to write in SQL:\n\n`df.selectExpr("order_id", "amount / 100 AS amount_eur", "upper(country) AS country")`\n\nEnd a job with `select` to fix the output schema, so temporary helper columns don’t end up in the table.',
      takeaways: [
        '`select` returns only the columns you list, including calculated ones.',
        '`selectExpr` does the same with SQL expression strings.',
        '`alias()` names a calculated column.',
      ],
    },
    {
      id: 'concept-filter',
      type: 'concept',
      title: 'Filtering rows',
      body: '`filter()` and its alias `where()` keep rows matching a condition:\n\n`df.filter(F.col("status") == "active")`\n`df.filter((F.col("amount") > 100) & (F.col("country") == "NO"))`\n`df.filter("amount > 100 AND country = \'NO\'")` (a SQL string also works)\n\nPySpark conditions differ from normal Python in three ways:\n\n• Use `&`, `|` and `~` instead of `and`, `or` and `not`.\n• Put **parentheses around each condition**, because Python evaluates `&` before `==`.\n• Test for null with `F.col("x").isNull()` or `.isNotNull()`. A comparison with `== None` never matches any row.',
      takeaways: [
        '`filter()` and `where()` do the same thing.',
        'Combine conditions with `&`, `|` and `~`, and put each condition in parentheses.',
        'Test for null with `isNull()` and `isNotNull()`.',
      ],
    },
    {
      id: 'concept-dates',
      type: 'concept',
      title: 'Date and timestamp functions',
      body: 'The same function names work in SQL and in `pyspark.sql.functions`:\n\n• **Parts**: `year(ts)`, `month(ts)`, `dayofmonth(ts)`, `dayofweek(ts)` (1 = Sunday), `hour(ts)`.\n• **Formatting**: `date_format(ts, \'yyyy-MM\')` returns a **string** such as `"2026-03"`.\n• **Truncating**: `date_trunc(\'MONTH\', ts)` returns a **timestamp** at the start of the month, so date functions and date comparisons still work on the result.\n• **Arithmetic**: `date_add(d, 7)`, `datediff(end, start)` (number of days), `current_date()`, `current_timestamp()`.\n• **Parsing**: `to_date(str, fmt)`, `to_timestamp(str, fmt)`.',
      takeaways: [
        '`year`, `month` and `dayofmonth` return integers.',
        '`date_format` returns a string; `date_trunc` returns a timestamp.',
        '`datediff(end, start)` returns the number of days, with the end date as the first argument.',
      ],
    },
    {
      id: 'concept-strings',
      type: 'concept',
      title: 'String functions: extracting and joining text',
      body: '• **`regexp_extract(col, pattern, idx)`** finds the first match of a pattern and returns one capture group, a part of the pattern in parentheses. `regexp_extract(email, \'@(.*)$\', 1)` returns group 1, the domain. Group `0` is the whole match. **No match returns an empty string**, not null.\n• **`concat_ws(sep, a, b, …)`** joins values with a separator and **skips nulls**. Plain `concat(a, b)` returns **null if any input is null**.\n• **`substring(col, pos, len)`** returns `len` characters starting at position `pos`. Positions start at 1.\n• **`length(col)`** counts characters, **`lpad(col, len, pad)`** pads text on the left to a fixed length, and **`initcap(col)`** capitalizes each word.',
      takeaways: [
        '`regexp_extract` returns an empty string when nothing matches.',
        '`concat_ws` skips nulls; `concat` returns null if any input is null.',
      ],
    },
    {
      id: 'example-reshape',
      type: 'example',
      title: 'The marketing job from start to finish',
      intro: 'The job makes all the changes marketing asked for. It also adds the email domain and keeps only completed orders with an email address:',
      code: {
        language: 'python',
        content:
          'from pyspark.sql import functions as F\n\nresult = (orders\n  .withColumn("price_eur", F.col("price_cents") / 100)\n  .withColumn("name_parts", F.split("full_name", " "))\n  .withColumn("first_name", F.col("name_parts").getItem(0))\n  .withColumn("last_name", F.element_at("name_parts", -1))  # -1 = last element\n  .withColumn("email_domain", F.regexp_extract("email", "@(.*)$", 1))\n  .withColumn("order_month", F.date_format("order_ts", "yyyy-MM"))\n  .withColumnRenamed("cust_id", "customer_id")\n  .filter((F.col("status") == "completed") & F.col("email").isNotNull())\n  .withColumn("item", F.explode("items"))\n  .select("order_id", "customer_id", "first_name", "last_name",\n          "email_domain", "order_month", "item", "price_eur"))',
      },
      explanation:
        'Each step makes one change, so a wrong result is easy to trace to a step. `F.explode("items")` creates one row per item; the next card explains it. The final `select` defines the output columns and leaves out the helper column `name_parts`.\n\n`price_eur` is the amount of the whole order. After `explode`, the same amount is repeated on every item row, so summing `price_eur` here would count an order several times.',
    },
    {
      id: 'concept-explode',
      type: 'concept',
      title: 'explode(): arrays become rows',
      body: 'Nested JSON often produces one row per order with the items in an array: order 42 has `items = [book, pen, mug]`. You cannot group by item while the items share one row.\n\n`F.explode("items")` returns **one row per array element** and copies the other columns onto each new row. Order 42 has three items, so it becomes three rows. A row whose array is empty or null produces no rows at all.\n\nThe next lesson covers `explode_outer`, which keeps the rows with empty or null arrays, and other functions for arrays.',
      takeaways: [
        '`explode` returns one row per array element.',
        'The other columns are repeated on each new row.',
        'Rows with an empty or null array disappear.',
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
          { label: '3 rows', sublabel: '(42, book), (42, pen), (42, mug)', tone: 'good' },
        ],
      },
      caption: 'One row with a three-element array becomes three rows. The order number is repeated on each row.',
    },
    {
      id: 'mistake-explode-count',
      type: 'mistake',
      title: 'Counting exploded rows as orders',
      myth: '“The table has 3,000 rows after `explode()`, so we had 3,000 orders.”',
      reality:
        'After `explode()`, each row is one **item**, so `count()` returns the number of items. To count the orders that remain, use `count(DISTINCT order_id)`.\n\nWhat one row represents is called the **grain** of a table. `explode()` changes the grain from one row per order to one row per item. Give the new table a name that shows its grain, such as `order_items`.',
    },
    {
      id: 'concept-pivot',
      type: 'concept',
      title: 'PIVOT: turning rows into columns',
      body: 'Sales data is usually stored in **long** format: one row per product per month. Reports often need **wide** format: one row per product, with one column per month. A pivot turns the distinct values of one column into new columns and fills them with an aggregate, like a pivot table in a spreadsheet.\n\nPySpark: `df.groupBy("product").pivot("month", ["Jan", "Feb", "Mar"]).agg(F.sum("sales"))`\n\nIn PySpark the list of pivot values is optional, but you should supply it. Without the list, Spark runs an **extra job** to find the distinct values, and a new month in the data adds a new column to the output. Every pivot needs an aggregate. When each cell has only one value, `first()` returns that value.',
      takeaways: [
        'A pivot turns the distinct values of one column into columns.',
        'The output has one row per value of the grouping column, and an aggregate fills the cells.',
        'List the pivot values to avoid an extra job and unexpected new columns.',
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
        '`PIVOT` has no `GROUP BY`. Databricks groups by every column that the `PIVOT` clause does not mention, here only `product`. The inner `SELECT` therefore lists only the columns the pivot needs. An extra column such as `store` would give one row per product and store.',
    },
    {
      id: 'concept-unpivot',
      type: 'concept',
      title: 'UNPIVOT: turning columns into rows',
      body: '`UNPIVOT` changes wide data to long. A spreadsheet export with the columns `product`, `jan`, `feb` and `mar` becomes rows of `(product, month, sales)`. In the long format, you can group and filter by month. There are three ways to write an unpivot:\n\n• SQL: `SELECT * FROM wide UNPIVOT (sales FOR month IN (jan, feb, mar))`\n• PySpark: `df.unpivot("product", ["jan", "feb", "mar"], "month", "sales")` (also available as `melt`)\n• Older code uses the `stack` expression: `selectExpr("product", "stack(3, \'jan\', jan, \'feb\', feb, \'mar\', mar) AS (month, sales)")`\n\nBy default, SQL `UNPIVOT` leaves out rows whose value is null. `UNPIVOT INCLUDE NULLS` keeps those rows.',
      takeaways: [
        'An unpivot turns each listed column into a row that holds the column’s name and its value.',
        'Use `UNPIVOT` in SQL and `unpivot()` or `melt()` in PySpark. Older code uses `stack()`.',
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
        a: '`explode` gives one row per tag, so grouping by `tag` counts each tag separately.',
        b: 'This code counts the rows where `tags` is not null, not how often each tag occurs.',
        c: 'Renaming doesn’t change the type. You would group by whole arrays, not by individual tags.',
        d: 'Dropping the column removes the tags you need to count.',
      },
      explanation:
        'To count the individual elements of an array column, first use `explode()` to get one row per element. Then group by the element and count.',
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
        c: 'This answer swaps rows and columns. The quarters, listed in the `FOR` clause, become columns, and each region stays a row.',
        d: 'PIVOT groups implicitly by every column not used in the aggregate or the `FOR` clause.',
      },
      explanation:
        'PIVOT turns the listed values of the `FOR` column into columns, fills them with the aggregate, and groups implicitly by the remaining columns. Here the only remaining column is `region`, so the result has one row per region and the columns `region`, `Q1`, `Q2`, `Q3` and `Q4`.',
      examObjective:
        'Manipulate columns, rows, and table structures by adding, dropping, splitting, renaming column names, applying filters, and exploding arrays.',
    },
    {
      id: 'tf-immutable',
      type: 'truefalse',
      statement: '`df.drop("col_x")` removes the column from `df` itself.',
      answer: false,
      explanation:
        'DataFrames are **immutable**: `drop()` returns a *new* DataFrame without the column; `df` is unchanged. To keep the change, assign the result to a variable, as in `df = df.drop("col_x")`.',
    },
    {
      id: 'flash-regexp',
      type: 'flashcard',
      front: 'What does `regexp_extract(col, pattern, 1)` return when the pattern doesn’t match? And `concat(a, b)` when `b` is null?',
      back: '`regexp_extract` returns an **empty string**, not null. `concat` returns **null**. `concat_ws` would skip the null instead.',
    },
    {
      id: 'recap',
      type: 'recap',
      title: 'You can now reshape tables',
      points: [
        'Change columns with `withColumn`, `withColumnRenamed`, `drop` and `split`. Define the output columns with `select` or `selectExpr`.',
        'Filter rows with `filter` or `where`, using `&`, `|`, `~` and parentheses around each condition.',
        '`date_format` returns a string, `date_trunc` returns a timestamp, and `datediff(end, start)` returns days.',
        '`regexp_extract` returns an empty string when nothing matches, and `concat_ws` skips nulls.',
        '`explode()` returns one row per array element, so the grain of the table changes.',
        '`PIVOT` turns rows into columns (long to wide). `UNPIVOT`, `unpivot()` and `stack()` turn columns into rows (wide to long).',
      ],
      closing: 'Next: data nested inside a single column, such as structs, arrays, maps and JSON. 🪆',
    },
  ],
}
