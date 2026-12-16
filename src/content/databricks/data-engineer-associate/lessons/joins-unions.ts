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
    'Which rows survive each join type, including semi and anti joins; why broadcast joins skip the shuffle; the duplicate-column trap; and how UNION and union() differ on duplicates.',
  status: 'complete',
  cards: [
    {
      id: 'hook',
      type: 'scenario',
      eyebrow: 'Why this matters',
      title: 'The vanishing customers',
      body: 'You join `orders` to `customers` to build a revenue-per-customer report. The total revenue in the report is **lower than in the orders table**. Nothing errored.\n\nThe cause: an **inner join** silently dropped every order whose customer id was missing from the customers table. The join type is not syntax; it decides *which rows survive*.',
      atWork:
        'Totals that shrink after a join are the classic sign of the wrong join type. Check row counts before and after any join you are unsure of.',
    },
    {
      id: 'concept-inner-left',
      type: 'concept',
      title: 'Inner keeps matches; left keeps everything on one side',
      body: 'An **inner join** keeps only rows that match on **both** sides. Inner is the default when no join type is given.\n\nA **left join** (left outer) keeps *every* left row and fills the right side’s columns with nulls where there is no match.\n\nThe question: if a row has no partner, should it disappear or survive with nulls? Report of record → usually **left**. Strict intersection → **inner**.',
      takeaways: [
        'inner = intersection; unmatched rows vanish. Default join type.',
        'left = every left row survives; right side may be null.',
        'The wrong join type fails silently, so check row counts.',
      ],
    },
    {
      id: 'diagram-joins',
      type: 'diagram',
      title: 'Who survives the join?',
      spec: {
        kind: 'compare',
        left: {
          label: 'INNER join',
          sublabel: 'orders ⋈ customers',
          tone: 'brand',
          items: [
            'Order with known customer → kept',
            'Order with unknown customer → **dropped**',
            'Customer with no orders → dropped',
          ],
        },
        right: {
          label: 'LEFT join',
          sublabel: 'orders ⟕ customers',
          tone: 'good',
          items: [
            'Order with known customer → kept',
            'Order with unknown customer → kept, customer columns null',
            'Customer with no orders → not in result',
          ],
        },
      },
      caption: 'Same tables, same key, different survivors.',
    },
    {
      id: 'concept-outer-cross',
      type: 'concept',
      title: 'Right, full and cross joins',
      body: '• **Right join**: the mirror of left; every right row survives. Rarely written, because swapping the tables and using left reads better.\n• **Full outer join**: every row from **both** sides survives; nulls fill whichever side has no match. Use a full outer join to reconcile two sources ("which records are only in system A, only in B, or in both?").\n• **Cross join**: no key at all. Every left row pairs with every right row: 4 sizes × 5 colors = 20 rows. Useful for generating combinations. An accidental cross join is catastrophic: a join condition that matches everything turns a million rows into a trillion.',
      takeaways: [
        'full = union of left and right survivors.',
        'cross = Cartesian product; rows multiply.',
      ],
    },
    {
      id: 'concept-semi-anti',
      type: 'concept',
      title: 'Semi and anti joins: filter by existence',
      body: 'Sometimes you only need to know whether a match **exists**, not the other table’s columns.\n\n• **Left semi join**: left rows that **have** a match on the right. Only left columns come back, and each left row appears **at most once** even if it matches many right rows. A semi join is `WHERE EXISTS` written as a join.\n• **Left anti join**: left rows with **no** match on the right. An anti join is `WHERE NOT EXISTS`, and the standard way to find orphans (orders whose customer doesn’t exist) or incoming records not yet loaded.\n\nPySpark: `how="left_semi"`, `how="left_anti"`. SQL: `LEFT SEMI JOIN`, `LEFT ANTI JOIN`.',
      takeaways: [
        'semi = keep left rows WITH a match; never duplicates them.',
        'anti = keep left rows WITHOUT a match; finds orphans and new records.',
        'Semi and anti joins return only the left table’s columns.',
      ],
    },
    {
      id: 'example-joins',
      type: 'example',
      title: 'Every join, in PySpark and SQL',
      intro: 'The join type is one argument; keys can be compound:',
      code: {
        language: 'python',
        content:
          'orders.join(customers, on="customer_id", how="inner")   # default how\norders.join(customers, on="customer_id", how="left")\norders.join(customers, on="customer_id", how="full")\n\n# Multiple keys: rows match only when BOTH columns are equal\nevents.join(sessions, on=["user_id", "session_date"], how="inner")\n\n# Existence filters: only the left table\'s columns come back\norders.join(customers, on="customer_id", how="left_semi")   # orders with a known customer\norders.join(customers, on="customer_id", how="left_anti")   # orphan orders\n\n# Cross join: every combination\nsizes.crossJoin(colors)      # 4 sizes x 5 colors = 20 rows\n\n# SQL equivalents\nspark.sql("""\n  SELECT o.* FROM orders o\n  LEFT ANTI JOIN customers c ON o.customer_id = c.customer_id\n""")',
      },
      explanation:
        'Read `how` first: it tells you which rows can survive before you read anything else in the line.',
    },
    {
      id: 'mistake-ambiguous',
      type: 'mistake',
      title: 'The duplicate-column trap',
      myth: '“`orders.join(customers, orders.customer_id == customers.customer_id)` and `orders.join(customers, "customer_id")` are the same join.”',
      reality:
        'The two joins match the same rows, but the results differ. Joining on an **expression** keeps **both** `customer_id` columns, so a later `select("customer_id")` fails with an *ambiguous reference* error. Joining on a **column name** (or list of names) keeps **one** copy of the column. After an expression join, select through the parent DataFrame (`orders.customer_id`) or drop one side’s column. In SQL, `JOIN … USING (customer_id)` behaves like the name form.',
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
        a: 'An anti join keeps left rows with **no** match on the right and returns only left columns: exactly the orphan orders.',
        b: 'A semi join is the opposite: orders that **do** have a matching customer.',
        c: 'An inner join returns only matched orders, plus the customer columns.',
        d: 'A full join returns everything from both sides. You would still have to filter for null customers, and the customer columns come along.',
      },
      explanation:
        'A **left anti join** returns rows from the left table that have no match in the right table, with only the left table’s columns. It is the join form of `NOT EXISTS` and the standard way to find orphaned foreign keys, which Databricks does not enforce.',
      examObjective:
        'Combine DataFrames with operations such as Inner join, left join, broadcast join, multiple keys, cross join, union, and union all.',
    },
    {
      id: 'concept-broadcast',
      type: 'concept',
      title: 'Broadcast joins: skip the shuffle',
      body: 'Joining two big DataFrames forces a **shuffle**: rows with the same key travel across the network to meet on the same executor. A shuffle is the most expensive thing Spark does.\n\nIf one side is **small** (a country-code lookup, a product dimension), Spark can instead **broadcast** a full copy of the small side to every executor. The big table never moves; each executor joins its own partitions locally. Spark broadcasts automatically below a size threshold, covered in the tuning lesson. You can force a broadcast with `F.broadcast(small_df)` or the SQL hint `/*+ BROADCAST(c) */`.',
      takeaways: [
        'Broadcast = ship the small table everywhere; the big table stays put.',
        'Force a broadcast: `big.join(F.broadcast(small), "key")`.',
        'Never broadcast the big side: every executor would need a full copy.',
      ],
    },
    {
      id: 'mcq-broadcast',
      type: 'mcq',
      question:
        'A join between a 900 GB events table and a 30 MB country-lookup table is slow, and the Spark UI shows heavy shuffle for the join stage. What is the best fix?',
      options: [
        { id: 'a', text: 'Broadcast the 30 MB lookup table so the events table is joined locally on each executor without shuffling.' },
        { id: 'b', text: 'Broadcast the 900 GB events table to every executor.' },
        { id: 'c', text: 'Replace the join with a crossJoin and filter afterwards.' },
        { id: 'd', text: 'Split the events table into 100 unions of smaller joins.' },
      ],
      correct: ['a'],
      optionFeedback: {
        a: 'The classic broadcast case: tiny dimension, huge fact. The big side never moves.',
        b: 'Broadcasting copies the table to every executor. Copying 900 GB everywhere is the opposite of a fix.',
        c: 'A cross join multiplies the data massively before filtering, which is far worse.',
        d: 'Manual splitting adds complexity without removing the shuffle.',
      },
      explanation:
        'When one join side fits in executor memory, broadcasting it removes the shuffle of the large side. Broadcasting is usually the single biggest join speedup available.',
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
        'A left join never drops left-side rows: every order survives, with null customer columns if unmatched. The result can have **more** rows if a customer id matches several customer rows, another reason to check counts after joining.',
    },
    {
      id: 'concept-union',
      type: 'concept',
      title: 'Unions: stacking, not matching',
      body: 'A **union** stacks two datasets with compatible columns; no keys involved. Think "this quarter’s orders + last quarter’s orders".\n\n• `df1.union(df2)` matches columns **by position**. If the column orders differ, values land in the wrong columns, silently when the types are compatible.\n• `df1.unionByName(df2)` matches columns **by name**, so order stops mattering.\n• `unionByName(df2, allowMissingColumns=True)` also tolerates columns present on only one side, filling them with nulls. Useful when a newer file version added a column.',
      takeaways: [
        'Join = combine sideways by key; union = stack rows.',
        'union() is positional; unionByName() is by name.',
        '`allowMissingColumns=True` fills missing columns with nulls.',
      ],
    },
    {
      id: 'concept-union-sql',
      type: 'concept',
      title: 'UNION vs UNION ALL',
      body: 'In SQL the two forms differ in one thing:\n\n• **`UNION`** (same as `UNION DISTINCT`) stacks the rows **and removes duplicates**. Removing duplicates needs a shuffle, so it costs more.\n• **`UNION ALL`** stacks and **keeps every row**.\n\nIn PySpark, **`union()` and `unionByName()` behave like `UNION ALL`**. To get SQL `UNION` behavior, add `.distinct()`.\n\nPick deliberately. Two non-overlapping months: `UNION ALL`, cheaper and nothing to remove. Two feeds that may contain the same record: deduplicate, usually by key rather than by whole row.',
      takeaways: [
        'SQL UNION = dedup; SQL UNION ALL = keep all.',
        'DataFrame union()/unionByName() = UNION ALL.',
      ],
    },
    {
      id: 'mistake-union',
      type: 'mistake',
      title: 'The union() dedup trap',
      myth: '“SQL’s UNION removes duplicates, so DataFrame union() does too.”',
      reality:
        'DataFrame **`union()` keeps duplicates**: it behaves like SQL `UNION ALL`, not `UNION`. To deduplicate, call `.distinct()` after the union, or `dropDuplicates([...])` on a key. Teams porting SQL to PySpark hit this trap constantly; the symptom is inflated counts, not an error.',
    },
    {
      id: 'tf-union-sql',
      type: 'truefalse',
      statement:
        'In Databricks SQL, `SELECT id FROM a UNION SELECT id FROM b` returns duplicate ids when the same id appears in both tables.',
      answer: false,
      explanation:
        'SQL `UNION` (= `UNION DISTINCT`) removes duplicate rows. `UNION ALL` keeps duplicates. The DataFrame methods `union()` and `unionByName()` behave like `UNION ALL`.',
    },
    {
      id: 'flash-union',
      type: 'flashcard',
      front: 'DataFrame `union()` behaves like which SQL operator, UNION or UNION ALL? And how does it match columns?',
      back: '**UNION ALL**: duplicates are kept (add `.distinct()` for UNION). `union()` matches columns **by position**; use `unionByName()` to match by name.',
    },
    {
      id: 'recap',
      type: 'recap',
      title: 'You can now combine data deliberately',
      points: [
        'inner (default) = matches only; left/right = one side survives; full = both survive; cross = every combination.',
        'left_semi = left rows with a match; left_anti = left rows without a match (orphans). Both return left columns only.',
        'Join on a column name to avoid duplicate, ambiguous key columns.',
        'Broadcast the small side to remove the shuffle.',
        'SQL UNION dedups; UNION ALL and DataFrame union() keep everything. unionByName matches by name.',
      ],
      closing: 'Tables combined. Next: reshaping what’s inside them. 🪚',
    },
  ],
}
