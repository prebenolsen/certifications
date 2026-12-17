import type { Lesson } from '@/types/content'

/**
 * Lesson: combining DataFrames — every join type including semi and anti,
 * join-key ambiguity, broadcast joins, and the union family.
 * Maps to exam Section 3 (combine DataFrames: inner, left, broadcast join,
 * multiple keys, cross join, union and union all).
 *
 * v2: added right/full/semi/anti joins, SQL join syntax, the duplicate-column
 * trap, SQL UNION vs UNION ALL, and unionByName(allowMissingColumns=True).
 * Tuning (autoBroadcastJoinThreshold, AQE) stays in module 6.
 */
export const joinsUnionsLesson: Lesson = {
  id: 'joins-unions',
  title: 'Joins & unions: combining DataFrames',
  summary:
    'Which rows each join type keeps, including semi and anti joins; why broadcast joins avoid the shuffle; how to avoid duplicate key columns; and how UNION and union() treat duplicates.',
  status: 'complete',
  cards: [
    {
      id: 'hook',
      type: 'scenario',
      eyebrow: 'Why this matters',
      title: 'Orders that disappear in a join',
      body: 'You join `orders` to `customers` to build a revenue-per-customer report. The total revenue in the report is **lower than in the orders table**, and the query raised no error.\n\nThe cause is the **inner join**, which dropped every order whose customer id was missing from the `customers` table. The join type decides *which rows are kept*.',
      atWork:
        'If a total shrinks after a join, suspect the join type first. Compare the row counts before and after the join.',
    },
    {
      id: 'concept-inner-left',
      type: 'concept',
      title: 'Inner keeps matches; left keeps everything on one side',
      body: 'An **inner join** keeps only rows that match on **both** sides. Inner is the default when no join type is given.\n\nA **left join** (left outer) keeps *every* left row and fills the right side’s columns with nulls where there is no match.\n\nTo choose, decide what should happen to a left row without a match. If the row must still be counted, as in a revenue report, use a **left** join. If a row is useless without its match, use an **inner** join.',
      takeaways: [
        'An inner join drops rows without a match. Inner is the default join type.',
        'A left join keeps every left row; the right side’s columns can be null.',
        'The wrong join type raises no error, so check row counts.',
      ],
    },
    {
      id: 'diagram-joins',
      type: 'diagram',
      title: 'Which rows does each join keep?',
      spec: {
        kind: 'compare',
        left: {
          label: 'INNER join',
          sublabel: 'orders joined to customers',
          tone: 'brand',
          items: [
            'Order with known customer → kept',
            'Order with unknown customer → dropped',
            'Customer with no orders → dropped',
          ],
        },
        right: {
          label: 'LEFT join',
          sublabel: 'orders left joined to customers',
          tone: 'good',
          items: [
            'Order with known customer → kept',
            'Order with unknown customer → kept, customer columns null',
            'Customer with no orders → dropped',
          ],
        },
      },
      caption: 'The two joins differ only for orders with an unknown customer.',
    },
    {
      id: 'concept-outer-cross',
      type: 'concept',
      title: 'Right, full and cross joins',
      body: '• **Right join**: the mirror image of a left join. Every right row is kept. Right joins are rare, because most people swap the two tables and write a left join instead.\n• **Full outer join**: every row from **both** sides is kept, with nulls where the other side has no match. Use a full outer join to compare two sources and find the records that exist only in system A, only in system B, or in both.\n• **Cross join**: no join key. Every left row is paired with every right row, so 4 sizes and 5 colors give 20 rows. A cross join is useful for generating all combinations. An accidental cross join is very expensive: two tables of one million rows each produce one trillion rows.',
      takeaways: [
        'A full outer join keeps every row from both sides.',
        'A cross join (Cartesian product) pairs every left row with every right row, so the row counts multiply.',
      ],
    },
    {
      id: 'concept-semi-anti',
      type: 'concept',
      title: 'Semi and anti joins: filter by whether a match exists',
      body: 'Sometimes you only need to know whether a match **exists**, not the other table’s columns.\n\n• **Left semi join**: left rows that **have** a match on the right. Only left columns come back, and each left row appears **at most once** even if it matches many right rows. A semi join does the same as `WHERE EXISTS`.\n• **Left anti join**: left rows with **no** match on the right. An anti join does the same as `WHERE NOT EXISTS`. Use an anti join to find orphans (orders whose customer doesn’t exist) or incoming records that are not yet loaded.\n\nPySpark: `how="left_semi"`, `how="left_anti"`. SQL: `LEFT SEMI JOIN`, `LEFT ANTI JOIN`.',
      takeaways: [
        'A semi join keeps left rows that have a match and never duplicates them.',
        'An anti join keeps left rows that have no match, such as orphans and new records.',
        'Semi and anti joins return only the left table’s columns.',
      ],
    },
    {
      id: 'example-joins',
      type: 'example',
      title: 'Join types in PySpark, with a SQL example',
      intro: 'The `how` argument sets the join type. The `on` argument takes one key column or a list of key columns:',
      code: {
        language: 'python',
        content:
          'orders.join(customers, on="customer_id", how="inner")   # default how\norders.join(customers, on="customer_id", how="left")\norders.join(customers, on="customer_id", how="full")\n\n# Multiple keys: rows match only when BOTH columns are equal\nevents.join(sessions, on=["user_id", "session_date"], how="inner")\n\n# Existence filters: only the left table\'s columns come back\norders.join(customers, on="customer_id", how="left_semi")   # orders with a known customer\norders.join(customers, on="customer_id", how="left_anti")   # orphan orders\n\n# Cross join: every combination\nsizes.crossJoin(colors)      # 4 sizes x 5 colors = 20 rows\n\n# The same anti join in SQL\nspark.sql("""\n  SELECT o.* FROM orders o\n  LEFT ANTI JOIN customers c ON o.customer_id = c.customer_id\n""")',
      },
      explanation:
        'The tables and the key are the same in most of these lines. Only `how` changes, and `how` decides which rows are kept and which columns come back.',
    },
    {
      id: 'mistake-ambiguous',
      type: 'mistake',
      title: 'Joining on an expression keeps two key columns',
      myth: '“`orders.join(customers, orders.customer_id == customers.customer_id)` and `orders.join(customers, "customer_id")` are the same join.”',
      reality:
        'The two joins match the same rows, but the resulting columns differ. Joining on an **expression** keeps **both** `customer_id` columns, so a later `select("customer_id")` fails with an *ambiguous reference* error. Joining on a **column name** (or list of names) keeps **one** copy of the column.\n\nAfter an expression join, name the DataFrame when you select the column (`orders.customer_id`), or drop one of the two columns with `drop(customers.customer_id)`. In SQL, `JOIN … USING (customer_id)` also keeps one copy.',
    },
    {
      id: 'mcq-anti',
      type: 'mcq',
      question:
        'A data quality check must list every row in `silver.orders` whose `customer_id` does not exist in `silver.customers`, returning only the order columns. Which code does this?',
      options: [
        { id: 'a', text: '`orders.join(customers, "customer_id", "left_anti")`' },
        { id: 'b', text: '`orders.join(customers, "customer_id", "left_semi")`' },
        { id: 'c', text: '`orders.join(customers, "customer_id", "inner")`' },
        { id: 'd', text: '`orders.join(customers, "customer_id", "full")`' },
      ],
      correct: ['a'],
      optionFeedback: {
        a: 'An anti join keeps left rows with **no** match on the right and returns only the left table’s columns, so the result is the orphan orders.',
        b: 'A semi join is the opposite: orders that **do** have a matching customer.',
        c: 'An inner join returns the orders that **do** have a matching customer, plus the customer columns.',
        d: 'A full join returns everything from both sides. You would still have to filter out the matched rows and remove the customer columns.',
      },
      explanation:
        'A **left anti join** returns rows from the left table that have no match in the right table, with only the left table’s columns. An anti join gives the same result as `NOT EXISTS`. Databricks does not enforce foreign keys, so an anti join is a common check for orders that point to a missing customer.',
      examObjective:
        'Combine DataFrames with operations such as Inner join, left join, broadcast join, multiple keys, cross join, union, and union all.',
    },
    {
      id: 'concept-broadcast',
      type: 'concept',
      title: 'Broadcast joins: avoid the shuffle',
      body: 'Joining two big DataFrames normally requires a **shuffle**: Spark moves rows across the network so that rows with the same key end up on the same executor. A shuffle is often the most expensive part of a query.\n\nIf one side is **small** (a country-code lookup, a product dimension), Spark can instead **broadcast** the small side, which means sending a full copy of it to every executor. The big table is not shuffled, because each executor joins its own partitions to its local copy.\n\nSpark broadcasts automatically when a table is below a size threshold, which the tuning lesson in Module 6 covers. You can also request a broadcast with `F.broadcast(small_df)`, or in SQL with the hint `/*+ BROADCAST(c) */`, where `c` is the table’s alias.',
      takeaways: [
        'A broadcast join copies the small table to every executor, so the big table is not shuffled.',
        'Request a broadcast with `big.join(F.broadcast(small), "key")`.',
        'Never broadcast the big table: every executor would need memory for a full copy.',
      ],
    },
    {
      id: 'mcq-broadcast',
      type: 'mcq',
      question:
        'A join between a 900 GB events table and a 30 MB country-lookup table is slow, and the Spark UI shows heavy shuffle for the join stage. What is the best fix?',
      options: [
        { id: 'a', text: 'Broadcast the 30 MB lookup table to every executor.' },
        { id: 'b', text: 'Broadcast the 900 GB events table to every executor.' },
        { id: 'c', text: 'Replace the join with a cross join and filter the result.' },
        { id: 'd', text: 'Split the events table into 100 parts, join each part, and union the results.' },
      ],
      correct: ['a'],
      optionFeedback: {
        a: 'A 30 MB copy fits easily in each executor’s memory. Each executor then joins its part of the events table locally, and the 900 GB are not shuffled.',
        b: 'Broadcasting copies the whole table to every executor, and 900 GB does not fit in an executor’s memory.',
        c: 'A cross join pairs every event with every country before filtering, which creates far more work.',
        d: 'Each smaller join still shuffles its part of the events table, so splitting does not remove the shuffle.',
      },
      explanation:
        'When one side of a join is small enough to fit in each executor’s memory, Spark can broadcast that side to every executor. The large side is then joined without a shuffle.',
      examObjective:
        'Combine DataFrames with operations such as Inner join, left join, broadcast join, multiple keys, cross join, union, and union all.',
    },
    {
      id: 'tf-left',
      type: 'truefalse',
      statement:
        'After a left join of orders (1M rows) to customers, the result can have fewer than 1M rows.',
      answer: false,
      explanation:
        'A left join keeps every row from the left table. An order without a matching customer stays in the result with null customer columns. The result can have **more** than 1M rows if one customer id matches several rows in `customers`.',
    },
    {
      id: 'concept-union',
      type: 'concept',
      title: 'Unions: stacking rows from two DataFrames',
      body: 'A **union** stacks the rows of one dataset on top of another, for example this quarter’s orders and last quarter’s orders. A union uses no key, but the two datasets must have compatible columns.\n\n• `df1.union(df2)` matches columns **by position**. If the columns are in a different order, values end up in the wrong columns. Spark raises no error when the types are compatible.\n• `df1.unionByName(df2)` matches columns **by name**, so the column order does not matter.\n• `unionByName(df2, allowMissingColumns=True)` also accepts columns that exist on only one side and fills the missing values with nulls. This option helps when newer files have an extra column.',
      takeaways: [
        'A join adds columns by matching keys; a union adds rows.',
        '`union()` matches columns by position; `unionByName()` matches columns by name.',
        '`allowMissingColumns=True` fills missing columns with nulls.',
      ],
    },
    {
      id: 'concept-union-sql',
      type: 'concept',
      title: 'UNION vs UNION ALL',
      body: 'In SQL, both forms match columns by position. They differ in how they treat duplicates:\n\n• **`UNION`** (same as `UNION DISTINCT`) stacks the rows **and removes duplicate rows**. Finding the duplicates needs a shuffle, so `UNION` costs more.\n• **`UNION ALL`** stacks the rows and **keeps every row**.\n\nIn PySpark, **`union()` and `unionByName()` behave like `UNION ALL`**. To get the behavior of SQL `UNION`, add `.distinct()`.\n\nFor two months of orders that cannot overlap, use `UNION ALL`: it is cheaper, and there are no duplicates to remove. For two feeds that may contain the same record, deduplicate after the union. Deduplicating by key is usually safer than comparing whole rows, because two copies of a record can differ in a column such as load time.',
      takeaways: [
        'SQL `UNION` removes duplicate rows; SQL `UNION ALL` keeps every row.',
        'DataFrame `union()` and `unionByName()` behave like `UNION ALL`.',
      ],
    },
    {
      id: 'mistake-union',
      type: 'mistake',
      title: '“DataFrame union() removes duplicates”',
      myth: '“SQL’s UNION removes duplicates, so DataFrame union() does too.”',
      reality:
        'DataFrame **`union()` keeps duplicates**: it behaves like SQL `UNION ALL`, not `UNION`. To deduplicate, call `.distinct()` after the union, or `dropDuplicates([...])` on a key. This mistake is easy to make when converting SQL to PySpark. Spark raises no error; the only symptom is counts and totals that are too high.',
    },
    {
      id: 'tf-union-sql',
      type: 'truefalse',
      statement:
        'In Databricks SQL, `SELECT id FROM a UNION SELECT id FROM b` returns duplicate ids when the same id appears in both tables.',
      answer: false,
      explanation:
        'SQL `UNION`, also written `UNION DISTINCT`, removes duplicate rows, so each id is returned once. `UNION ALL` keeps duplicates. The DataFrame methods `union()` and `unionByName()` behave like `UNION ALL`.',
    },
    {
      id: 'flash-union',
      type: 'flashcard',
      front: 'DataFrame `union()` behaves like which SQL operator, UNION or UNION ALL? And how does it match columns?',
      back: '**UNION ALL**: duplicates are kept (add `.distinct()` to remove them, as `UNION` does). `union()` matches columns **by position**; use `unionByName()` to match by name.',
    },
    {
      id: 'recap',
      type: 'recap',
      title: 'You can now choose the right join or union',
      points: [
        'An inner join (the default) keeps only matches. A left or right join keeps every row from one side, a full join keeps every row from both sides, and a cross join returns every combination.',
        '`left_semi` keeps left rows with a match, and `left_anti` keeps left rows without a match, such as orphans. Both return only the left table’s columns.',
        'Join on a column name instead of an expression to get one key column instead of two.',
        'Broadcast the small table so that the big table is not shuffled.',
        'SQL `UNION` removes duplicates; `UNION ALL` and DataFrame `union()` keep every row. `union()` matches columns by position, and `unionByName()` matches by name.',
      ],
      closing: 'Next: changing the columns and rows inside a table. 🪚',
    },
  ],
}
