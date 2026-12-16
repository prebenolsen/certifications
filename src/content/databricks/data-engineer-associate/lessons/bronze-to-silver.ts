import type { Lesson } from '@/types/content'

/**
 * Lesson: the medallion layers in detail, and cleaning bronze into silver —
 * string/date/null functions, profiling with count variants, and the table
 * constraints Delta actually enforces.
 * Maps to exam Section 3 (implement data cleaning by reading bronze tables,
 * cleaning nulls, standardizing types, writing silver tables; apply data
 * quality checks and validation rules).
 *
 * v2: added the per-layer detail (all three layers are persisted tables),
 * the cleaning function toolkit, null profiling with count_if, ANSI-mode
 * casting, and enforced (NOT NULL, CHECK) vs informational (PK/FK)
 * constraints. Verified: docs.databricks.com/aws/en/tables/constraints.
 */
export const bronzeToSilverLesson: Lesson = {
  id: 'bronze-to-silver',
  title: 'Bronze to silver: making data trustworthy',
  summary:
    'What each medallion layer holds and why all three are stored, the cleanup toolkit for strings, dates, nulls and types, profiling bad data, and enforced vs informational constraints.',
  status: 'complete',
  cards: [
    {
      id: 'hook',
      type: 'scenario',
      eyebrow: 'Why this matters',
      title: 'Raw data lies',
      body: 'The bronze `customers` table just ingested has ages stored as strings (`"34"`), phone numbers that are sometimes null, dates in three formats, and a `country` column containing `"NO"`, `" no"` and `"Norway"`.\n\nIf analysts query this table directly, each analyst fixes these problems differently. The **silver layer** exists so the fixing happens once, with rules everyone shares.',
      atWork:
        'When two dashboards disagree, the usual culprit is two analysts cleaning raw data in two different ways.',
    },
    {
      id: 'analogy-kitchen',
      type: 'analogy',
      title: 'Medallion = a restaurant’s food flow',
      body: 'A restaurant never cooks straight from the delivery truck. Deliveries land at the **loading dock** (bronze). Prep **washes, trims and portions** the ingredients (silver). Service **plates the ingredients into dishes** (gold).\n\nThe dock keeps raw goods untouched, so a ruined prep batch is re-prepped from raw instead of reordered.',
      mapping: [
        { from: 'Loading dock: accept everything as delivered', to: 'Bronze: raw, as ingested' },
        { from: 'Prep station: washed, trimmed, portioned', to: 'Silver: cleaned, typed, deduplicated, joined' },
        { from: 'Plated dishes ready to serve', to: 'Gold: business-ready aggregates and models' },
        { from: 'Re-prepping from the dock', to: 'Rebuilding silver by replaying bronze' },
      ],
    },
    {
      id: 'diagram-medallion',
      type: 'diagram',
      title: 'The medallion architecture',
      spec: {
        kind: 'flow',
        steps: [
          { label: 'Bronze', sublabel: 'raw, append-only, + ingest metadata', tone: 'warn' },
          { label: 'Silver', sublabel: 'cleaned, conformed, deduplicated', tone: 'accent' },
          { label: 'Gold', sublabel: 'aggregates, facts & dimensions', tone: 'good' },
        ],
        arrows: ['clean · type · dedupe · join', 'aggregate · model'],
      },
      caption:
        'Each hop raises quality. The medallion architecture is also called the **multi-hop architecture**. Bronze is never edited in place; it is the replayable source of truth.',
    },
    {
      id: 'concept-layers',
      type: 'concept',
      title: 'What each layer holds',
      body: '**Bronze** is the source’s data in its original form, often semi-structured, typically loaded by Auto Loader or a Lakeflow Connect connector. Bronze adds ingest metadata (source file name, load timestamp) and is kept for replay and audit.\n\n**Silver** is filtered, cleaned, typed, deduplicated and **joined** data with business rules applied. Silver is the most flexible layer: analysts, ML features and many gold tables all start here.\n\n**Gold** is shaped for one use: KPI aggregates, and **fact and dimension tables** for BI tools.\n\nAll three are **persisted tables**: the data is stored three times, at three levels of refinement.',
      takeaways: [
        'Bronze = raw + ingest metadata; replayable.',
        'Silver = clean, deduplicated, joined, conformed; most reusable.',
        'Gold = aggregated or modeled for a specific consumer.',
        'Every layer is a real table, not a view over the layer before.',
      ],
    },
    {
      id: 'concept-cleaning',
      type: 'concept',
      title: 'The cleanup toolkit: nulls and types',
      body: 'A silver job reads bronze, applies a small set of standard moves, and writes a new table.\n\n• **Nulls**: `dropna(subset=[...])` removes rows missing critical fields; `fillna({...})` defaults optional ones; `coalesce(a, b, \'unknown\')` returns the first non-null value.\n• **Types**: `cast()` strings into real `int`, `double`, `date`, `timestamp` columns.\n\nUnder **ANSI mode** (the default on serverless, SQL warehouses and Databricks Runtime 17.0+), casting `"abc"` to `INT` **fails the query** rather than quietly producing null. When bad values are expected, use `try_cast(...)`: it returns null for unparseable input, and you handle the nulls deliberately.',
      takeaways: [
        'dropna / fillna / coalesce: decide per column which function is right.',
        'Cast early: typed columns catch bad data and enable date maths.',
        '`try_cast` returns null instead of failing on bad input.',
      ],
    },
    {
      id: 'concept-strings-dates',
      type: 'concept',
      title: 'Standardizing strings and dates',
      body: 'Most "dirty data" is inconsistent text. The fixes have the same names in SQL and in `pyspark.sql.functions`:\n\n• `trim(col)` strips leading and trailing spaces.\n• `lower(col)` / `upper(col)` make case consistent.\n• `regexp_replace(col, pattern, replacement)`: e.g. strip everything but digits from a phone number with `\'[^0-9]\'`.\n• `to_date(col, \'dd.MM.yyyy\')` / `to_timestamp(col, fmt)` parse text in a known format. `try_to_timestamp` returns null instead of failing.\n• `when(cond, value).otherwise(other)` (SQL: `CASE WHEN`) maps variants to one code: `"Norway"`, `"no"` → `"NO"`.',
      takeaways: [
        'trim + lower/upper before comparing any text.',
        'regexp_replace for pattern-based cleanup.',
        'Parse dates with an explicit format; never trust inference.',
      ],
    },
    {
      id: 'example-cleaning',
      type: 'example',
      title: 'A real silver job',
      intro: 'Read bronze → clean → write a new silver table:',
      code: {
        language: 'python',
        content:
          'from pyspark.sql import functions as F\n\nbronze = spark.read.table("crm.bronze.customers")\n\nsilver = (bronze\n  .dropna(subset=["customer_id"])                        # no id, no row\n  .withColumn("country", F.upper(F.trim("country")))\n  .withColumn("country", F.when(F.col("country") == "NORWAY", "NO")\n                          .otherwise(F.col("country")))\n  .withColumn("phone", F.regexp_replace("phone", "[^0-9+]", ""))\n  .withColumn("phone", F.coalesce("phone", F.lit("unknown")))\n  .withColumn("age", F.expr("try_cast(age AS INT)"))       # "34" -> 34, "n/a" -> null\n  .withColumn("signup_date", F.to_date("signup_date", "yyyy-MM-dd"))\n  .dropDuplicates(["customer_id"]))\n\nsilver.write.mode("overwrite").saveAsTable("crm.silver.customers")',
      },
      explanation:
        'The shape is **read a table, return a better table**. Each step is a pure transformation, so the job is testable and safe to re-run. Nothing executes until `saveAsTable`, the action.',
    },
    {
      id: 'concept-profiling',
      type: 'concept',
      title: 'Profiling: three counts that mean different things',
      body: 'Before cleaning, measure how dirty the data is. Three counts look alike but answer different questions:\n\n• `count(*)` counts **rows**, nulls included.\n• `count(col)` counts **non-null values** in that column.\n• `count_if(cond)` counts rows where a condition is true, e.g. `count_if(email IS NULL)`.\n\nSo `count(*) - count(email)` and `count_if(email IS NULL)` both give the number of missing emails. `count_if` states the null check directly and works for any condition (`count_if(age < 0)`).',
      takeaways: [
        '`count(*)` = rows; `count(col)` = non-null values.',
        '`count_if(col IS NULL)` = null count, in one readable expression.',
      ],
    },
    {
      id: 'example-profiling',
      type: 'example',
      title: 'A one-query data-quality profile',
      code: {
        language: 'sql',
        content:
          "SELECT\n  count(*)                              AS total_rows,\n  count(email)                          AS emails_present,\n  count_if(email IS NULL)               AS emails_missing,\n  count_if(try_cast(age AS INT) IS NULL\n           AND age IS NOT NULL)         AS ages_unparseable,\n  count(DISTINCT customer_id)           AS distinct_ids\nFROM crm.bronze.customers;",
      },
      explanation:
        'Run this query on bronze before writing the silver rules. `distinct_ids` lower than `total_rows` means duplicates to handle; `ages_unparseable` tells you whether `try_cast` will silently null out real data.',
    },
    {
      id: 'tf-count-col',
      type: 'truefalse',
      statement: 'On a table of 1,000 rows where 40 rows have a null `email`, `SELECT count(email)` returns 1,000.',
      answer: false,
      explanation:
        '`count(col)` counts only **non-null** values, so `count(email)` returns **960** (1,000 rows minus 40 nulls). `count(*)` returns 1,000; `count_if(email IS NULL)` returns 40.',
    },
    {
      id: 'concept-quality',
      type: 'concept',
      title: 'Quality checks: two places to put them',
      body: 'Cleaning fixes what you *expected* to be wrong. **Quality checks** catch the problems you did not expect. Quality checks go in one of two places:\n\n• **Table constraints** on a Delta table: `NOT NULL` and `CHECK`. The table itself **rejects** any write that breaks a constraint.\n• **Pipeline expectations**: rules on a table in a Lakeflow pipeline (taught at the end of this module). Expectations keep, drop, or fail on violating rows, and **count** violations on every run, so quality becomes a number you can watch.',
      takeaways: [
        'Constraints = the table defends itself; a bad write fails.',
        'Expectations = quality measured and acted on per pipeline run.',
        'Silver and gold should both carry validation rules.',
      ],
    },
    {
      id: 'concept-constraints',
      type: 'concept',
      title: 'Enforced vs informational constraints',
      body: 'Delta tables in Unity Catalog accept several kinds of constraint; only two are **enforced**:\n\n• **`NOT NULL`** and **`CHECK (expr)`** are enforced. A write containing even one violating row **fails as a whole transaction**; nothing is partly written. Adding a `CHECK` with `ALTER TABLE … ADD CONSTRAINT` first verifies that **all existing rows** satisfy it.\n• **`PRIMARY KEY`** and **`FOREIGN KEY`** are **informational**. Primary and foreign keys document relationships for BI tools and the optimizer, but Databricks does **not** stop duplicate keys or orphan foreign keys.\n\nTwo prerequisites trip people up: a primary key column must be `NOT NULL`, and a foreign key must reference a column that has a declared primary key.',
      takeaways: [
        'Enforced: NOT NULL, CHECK. Informational: PRIMARY KEY, FOREIGN KEY.',
        'One row that violates an enforced constraint fails the whole write.',
        'Uniqueness and referential integrity are your pipeline’s job.',
      ],
    },
    {
      id: 'example-constraints',
      type: 'example',
      title: 'Constraints in DDL',
      code: {
        language: 'sql',
        content:
          "CREATE TABLE crm.silver.orders (\n  order_id    BIGINT NOT NULL,\n  customer_id BIGINT,\n  amount      DECIMAL(10,2),\n  CONSTRAINT orders_pk PRIMARY KEY (order_id),                 -- informational\n  CONSTRAINT orders_customer_fk FOREIGN KEY (customer_id)\n    REFERENCES crm.silver.customers (customer_id)              -- informational\n);\n\nALTER TABLE crm.silver.orders\n  ADD CONSTRAINT positive_amount CHECK (amount > 0);         -- enforced\n\nINSERT INTO crm.silver.orders VALUES (1, 999999, 10.00);   -- succeeds: orphan FK not checked\nINSERT INTO crm.silver.orders VALUES (2, 1, -5.00);        -- fails: CHECK violated",
      },
      explanation:
        'The orphan `customer_id` goes in without complaint because the foreign key is informational. The negative amount is rejected because `CHECK` is enforced.',
    },
    {
      id: 'mistake-pk',
      type: 'mistake',
      title: '“The primary key will stop duplicates”',
      myth: '“We declared `order_id` as the PRIMARY KEY, so the table can’t contain two rows with the same order id.”',
      reality:
        'Primary keys in Databricks are **not enforced**. Two inserts with the same `order_id` both succeed. To guarantee uniqueness, deduplicate in the pipeline, write with `MERGE` (match on the key, insert only when not matched), or detect duplicates with a quality check. The same goes for foreign keys: an anti join against the parent table finds orphans.',
    },
    {
      id: 'mistake-overwrite-bronze',
      type: 'mistake',
      title: 'The tidy-bronze temptation',
      myth: '“The bronze table is messy. Let’s clean it in place and keep one tidy table.”',
      reality:
        'Bronze’s messiness is its value: bronze is the **faithful record of what the source sent**. Clean bronze in place and you can no longer replay history, debug ingestion, or recover from a cleaning mistake. Keep bronze raw and append-only; put the cleaned version in silver.',
    },
    {
      id: 'mcq-cleaning',
      type: 'mcq',
      question:
        'A bronze table has `order_total` stored as a string, some rows with a null `order_id`, and occasional exact-duplicate rows. Which sequence produces a correct silver table?',
      options: [
        { id: 'a', text: 'Drop rows with null order_id → cast order_total to double → dropDuplicates → write to a new silver table.' },
        { id: 'b', text: 'fillna("0") on order_id → write over the bronze table.' },
        { id: 'c', text: 'Cast order_total to double in a view over bronze; keep duplicates since storage is cheap.' },
        { id: 'd', text: 'Delete the null and duplicate rows from bronze, then rename bronze to silver.' },
      ],
      correct: ['a'],
      optionFeedback: {
        a: 'Filter the unusable rows, fix the types, deduplicate, and write a **new** table: the standard silver recipe.',
        b: 'Inventing fake ids corrupts joins downstream, and overwriting bronze destroys the raw record.',
        c: 'Duplicates aren’t a storage problem; they are a *correctness* problem (double-counted revenue). And silver is a persisted table, not a view.',
        d: 'Mutating and renaming bronze leaves no raw layer to replay from.',
      },
      explanation:
        'Silver = a **new** table derived from bronze with nulls handled, types standardized, and duplicates removed. Bronze stays untouched so it can be replayed.',
      examObjective:
        'Implement data cleaning by reading bronze tables with PySpark/SQL, cleaning nulls, standardizing data types, and writing to new silver tables.',
    },
    {
      id: 'mcq-constraints',
      type: 'mcq',
      question:
        'A silver `orders` table declares `customer_id` as a FOREIGN KEY referencing `customers(customer_id)` and has `CONSTRAINT valid_qty CHECK (quantity > 0)`. A batch arrives containing one row with an unknown `customer_id` and one row with `quantity = 0`. What happens when the batch is inserted?',
      options: [
        { id: 'a', text: 'Both rows are rejected; the rest of the batch is written.' },
        { id: 'b', text: 'The insert fails as a whole because of the CHECK violation; the unknown customer_id alone would not have stopped it.' },
        { id: 'c', text: 'The whole insert fails because of the foreign key violation.' },
        { id: 'd', text: 'Everything is written; Delta constraints are informational only.' },
      ],
      correct: ['b'],
      optionFeedback: {
        a: 'Constraints don’t filter rows. A violation fails the whole transaction. Dropping individual bad rows is what a pipeline expectation with `DROP ROW` does.',
        b: '`CHECK` is enforced, so the transaction fails. The foreign key is informational and would never have blocked the orphan row.',
        c: 'Foreign keys are not enforced in Databricks. The failure comes from the `CHECK` constraint.',
        d: '`NOT NULL` and `CHECK` **are** enforced. Only primary and foreign keys are informational.',
      },
      explanation:
        'In Databricks, `NOT NULL` and `CHECK` constraints are enforced: one violating row fails the entire write. `PRIMARY KEY` and `FOREIGN KEY` constraints are informational and never block a write, so referential integrity has to be checked in the pipeline.',
      examObjective:
        'Apply data quality checks and validation rules to ensure reliable Silver and Gold datasets.',
    },
    {
      id: 'flash-medallion',
      type: 'flashcard',
      front: 'Which medallion layer is append-only and never edited in place, and why?',
      back: '**Bronze.** Bronze is the replayable record of what sources actually sent; every downstream fix can be rebuilt from it.',
    },
    {
      id: 'recap',
      type: 'recap',
      title: 'You now clean data like a pipeline, not a script',
      points: [
        'Bronze (raw + ingest metadata) → silver (clean, deduped, joined) → gold (aggregates, facts/dims). All three are stored tables.',
        'Toolkit: dropna/fillna/coalesce, cast/try_cast, trim/lower/regexp_replace, to_date with a format, when/otherwise.',
        'Profile first: `count(*)` rows, `count(col)` non-nulls, `count_if(cond)` conditional counts.',
        'Enforced constraints: NOT NULL and CHECK (one bad row fails the write). PK/FK are informational.',
        'Always write silver as a new table; bronze stays raw.',
      ],
      closing: 'You wrote this lesson’s code in both SQL and Python. Next: how the two mix in one notebook, and what they share. 🔀',
    },
  ],
}
