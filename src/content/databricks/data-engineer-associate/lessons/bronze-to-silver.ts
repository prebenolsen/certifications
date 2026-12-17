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
      title: 'Every analyst cleans the raw data differently',
      body: 'The newly ingested bronze `customers` table has ages stored as strings (`"34"`), phone numbers that are sometimes null, dates in three formats, and a `country` column containing `"NO"`, `" no"` and `"Norway"`.\n\nIf analysts query this table directly, each analyst fixes these problems differently. The **silver layer** exists so the problems are fixed once, with rules everyone shares.',
      atWork:
        'When two dashboards show different numbers for the same metric, a common cause is that each one cleans the raw data in its own way.',
    },
    {
      id: 'analogy-kitchen',
      type: 'analogy',
      title: 'The medallion layers work like a restaurant kitchen',
      body: 'Deliveries arrive at the **loading dock** and are stored as they came (bronze). The **prep station** washes, trims and portions the ingredients (silver). The **kitchen** turns them into finished dishes (gold).\n\nIf the prep station ruins a batch, the cooks start again from the raw goods at the dock. They do not need a new delivery.',
      mapping: [
        { from: 'Loading dock: accept everything as delivered', to: 'Bronze: raw, as ingested' },
        { from: 'Prep station: washed, trimmed, portioned', to: 'Silver: cleaned, typed, deduplicated, joined' },
        { from: 'Plated dishes ready to serve', to: 'Gold: business-ready aggregates and models' },
        { from: 'Starting again from the raw goods at the dock', to: 'Rebuilding silver by replaying bronze' },
      ],
    },
    {
      id: 'diagram-medallion',
      type: 'diagram',
      title: 'The medallion architecture',
      spec: {
        kind: 'flow',
        steps: [
          { label: 'Bronze', sublabel: 'raw, append-only, with ingest metadata', tone: 'warn' },
          { label: 'Silver', sublabel: 'cleaned, conformed, deduplicated', tone: 'accent' },
          { label: 'Gold', sublabel: 'aggregates, facts & dimensions', tone: 'good' },
        ],
        arrows: ['clean · type · dedupe · join', 'aggregate · model'],
      },
      caption:
        'Each step from one layer to the next (a *hop*) raises the quality of the data, which is why the medallion architecture is also called the **multi-hop architecture**. Bronze is never edited in place, so silver and gold can always be rebuilt from bronze.',
    },
    {
      id: 'concept-layers',
      type: 'concept',
      title: 'What each layer holds',
      body: '**Bronze** is the source’s data in its original form, often semi-structured, typically loaded by Auto Loader or a Lakeflow Connect connector. Bronze adds ingest metadata (source file name, load timestamp). Bronze is kept for audits and for **replay**: rebuilding the later layers from the stored raw data.\n\n**Silver** is filtered, cleaned, typed, deduplicated and **joined** data. Silver is also **conformed**: data from different sources uses the same column names, types and codes. Silver is the most reused layer: analysts, ML features and many gold tables all start here.\n\n**Gold** is shaped for a specific use: KPI aggregates, or **fact and dimension tables** for BI tools.\n\nAll three layers are **persisted tables**. The data is stored three times, so queries do not repeat the cleaning and joining each time they run. Gold can also contain views, covered later in this module.',
      takeaways: [
        'Bronze holds raw data plus ingest metadata, and can be replayed.',
        'Silver holds clean, deduplicated, joined and conformed data that many consumers reuse.',
        'Gold holds data aggregated or modeled for a specific consumer.',
        'All three layers are stored as tables. Gold can also contain views.',
      ],
    },
    {
      id: 'concept-cleaning',
      type: 'concept',
      title: 'The cleanup toolkit: nulls and types',
      body: 'A silver job reads bronze, applies a small set of standard fixes, and writes a new table. The first two groups of fixes handle nulls and types.\n\n• **Nulls**: `dropna(subset=[...])` removes rows missing critical fields; `fillna({...})` fills nulls in optional fields with a default value. `coalesce(a, b)` returns the first of its arguments that is not null, so a second column or a fixed value such as `\'unknown\'` can replace a null.\n• **Types**: `cast()` converts strings into `int`, `double`, `date` or `timestamp` columns.\n\n**ANSI mode** makes Spark follow the SQL standard and raise errors on invalid data. Under ANSI mode (the default on serverless, SQL warehouses and Databricks Runtime 17.0+), casting `"abc"` to `INT` **fails the query** instead of returning null. When bad values are expected, use `try_cast(...)`, which returns null for input that cannot be converted.',
      takeaways: [
        'Decide per column: drop the row (`dropna`), fill in a default (`fillna`), or use another column or value (`coalesce`).',
        'Cast early: typed columns expose bad data and make date arithmetic possible.',
        '`try_cast` returns null instead of failing on bad input.',
      ],
    },
    {
      id: 'concept-strings-dates',
      type: 'concept',
      title: 'Standardizing strings and dates',
      body: 'Much of the dirt in raw data is inconsistent text. The functions that fix inconsistent text have the same names in SQL and in `pyspark.sql.functions`:\n\n• `trim(col)` strips leading and trailing spaces.\n• `lower(col)` / `upper(col)` make case consistent.\n• `regexp_replace(col, pattern, replacement)` replaces every match of a pattern. The pattern `\'[^0-9]\'` with an empty replacement removes everything except digits from a phone number.\n• `to_date(col, \'dd.MM.yyyy\')` / `to_timestamp(col, fmt)` parse text in a known format. Under ANSI mode, text in another format fails the query; `try_to_timestamp` returns null instead.\n• `when(cond, value).otherwise(other)` (SQL: `CASE WHEN`) maps variants to one code, for example both `"Norway"` and `"no"` to `"NO"`.',
      takeaways: [
        'Apply `trim` and `lower` or `upper` before comparing text.',
        'Use `regexp_replace` to remove or replace characters by pattern.',
        'Always give the format when parsing dates, because `03.04.2026` can mean March 4 or April 3.',
      ],
    },
    {
      id: 'example-cleaning',
      type: 'example',
      title: 'A silver job in PySpark',
      intro: 'The job reads the bronze `customers` table, fixes the problems listed above, and writes a new silver table:',
      code: {
        language: 'python',
        content:
          'from pyspark.sql import functions as F\n\nbronze = spark.read.table("crm.bronze.customers")\n\nsilver = (bronze\n  .dropna(subset=["customer_id"])                        # no id, no row\n  .withColumn("country", F.upper(F.trim("country")))\n  .withColumn("country", F.when(F.col("country") == "NORWAY", "NO")\n                          .otherwise(F.col("country")))\n  .withColumn("phone", F.regexp_replace("phone", "[^0-9+]", ""))\n  .withColumn("phone", F.coalesce("phone", F.lit("unknown")))\n  .withColumn("age", F.expr("try_cast(age AS INT)"))       # "34" -> 34, "n/a" -> null\n  .withColumn("signup_date", F.coalesce(                  # try three formats\n      F.try_to_timestamp("signup_date", F.lit("yyyy-MM-dd")),\n      F.try_to_timestamp("signup_date", F.lit("dd.MM.yyyy")),\n      F.try_to_timestamp("signup_date", F.lit("MM/dd/yyyy"))).cast("date"))\n  .dropDuplicates(["customer_id"]))\n\nsilver.write.mode("overwrite").saveAsTable("crm.silver.customers")',
      },
      explanation:
        'For dates, `coalesce` keeps the first format that parses; a date in none of the three formats becomes null. `dropDuplicates` keeps one arbitrary row per `customer_id`; the deduplication lesson later in this module shows how to keep the newest row.\n\nThe job is safe to re-run, because bronze is only read and `overwrite` replaces the silver table instead of adding to it. Nothing executes until `saveAsTable`, which is the action.',
    },
    {
      id: 'concept-profiling',
      type: 'concept',
      title: 'Profiling: three counts that mean different things',
      body: 'Before cleaning, measure how dirty the data is. Three counts look alike but answer different questions:\n\n• `count(*)` counts **rows**, nulls included.\n• `count(col)` counts **non-null values** in that column.\n• `count_if(cond)` counts rows where a condition is true, for example `count_if(email IS NULL)`.\n\nSo `count(*) - count(email)` and `count_if(email IS NULL)` both give the number of missing emails. `count_if` states the null check directly and also works for any other condition, such as `count_if(age < 0)`.',
      takeaways: [
        '`count(*)` counts rows; `count(col)` counts non-null values.',
        '`count_if(col IS NULL)` counts the nulls in a column.',
      ],
    },
    {
      id: 'example-profiling',
      type: 'example',
      title: 'A data-quality profile in one query',
      code: {
        language: 'sql',
        content:
          "SELECT\n  count(*)                              AS total_rows,\n  count(email)                          AS emails_present,\n  count_if(email IS NULL)               AS emails_missing,\n  count_if(try_cast(age AS INT) IS NULL\n           AND age IS NOT NULL)         AS ages_unparseable,\n  count(DISTINCT customer_id)           AS distinct_ids\nFROM crm.bronze.customers;",
      },
      explanation:
        'Run this query on bronze before writing the silver rules. If `distinct_ids` is lower than `total_rows`, some ids are duplicated or null. `ages_unparseable` is the number of ages that `try_cast` would turn into null.',
    },
    {
      id: 'tf-count-col',
      type: 'truefalse',
      statement: 'On a table of 1,000 rows where 40 rows have a null `email`, `SELECT count(email)` returns 1,000.',
      answer: false,
      explanation:
        '`count(col)` counts only **non-null** values, so `count(email)` returns **960** (1,000 rows minus 40 nulls). `count(*)` returns 1,000, and `count_if(email IS NULL)` returns 40.',
    },
    {
      id: 'concept-quality',
      type: 'concept',
      title: 'Quality checks: two places to put them',
      body: 'Cleaning fixes the problems you already know about. **Quality checks** state what valid data looks like, so they also catch problems that the cleaning missed. Quality checks go in one of two places:\n\n• **Table constraints** on a Delta table: `NOT NULL` and `CHECK`. The table **rejects** any write that breaks a constraint, no matter which job or user made the write.\n• **Pipeline expectations**: rules on a table in a Lakeflow pipeline (taught at the end of this module). For rows that break a rule, an expectation keeps the rows, drops the rows, or fails the run. Expectations also **count** the violations on every run, so you can follow data quality over time.',
      takeaways: [
        'A table constraint makes a bad write fail.',
        'A pipeline expectation counts bad rows on each run and keeps them, drops them, or fails the run.',
        'Silver and gold tables should both have validation rules.',
      ],
    },
    {
      id: 'concept-constraints',
      type: 'concept',
      title: 'Enforced vs informational constraints',
      body: 'Delta tables in Unity Catalog accept several kinds of constraint. Only two kinds are **enforced**:\n\n• **`NOT NULL`** and **`CHECK (expr)`** are enforced. A write containing even one violating row **fails as a whole**, so none of its rows are written. Adding a `CHECK` with `ALTER TABLE … ADD CONSTRAINT` first verifies that **all existing rows** satisfy it.\n• **`PRIMARY KEY`** and **`FOREIGN KEY`** are **informational**. Primary and foreign keys tell people, BI tools and the query optimizer how tables relate. Databricks does **not** stop duplicate primary keys, or orphans: rows whose foreign key value does not exist in the parent table.\n\nTwo rules apply when you declare keys. Primary key columns are always `NOT NULL`, and that part is enforced. A foreign key can only reference a key declared on the parent table, normally its primary key.',
      takeaways: [
        'Enforced: NOT NULL, CHECK. Informational: PRIMARY KEY, FOREIGN KEY.',
        'One row that violates an enforced constraint fails the whole write.',
        'Your pipeline must check for duplicate keys and orphans, because the table does not.',
      ],
    },
    {
      id: 'example-constraints',
      type: 'example',
      title: 'Declaring constraints in SQL',
      intro: 'The foreign key below requires that `crm.silver.customers` already declares `customer_id` as its primary key:',
      code: {
        language: 'sql',
        content:
          "CREATE TABLE crm.silver.orders (\n  order_id    BIGINT NOT NULL,\n  customer_id BIGINT,\n  amount      DECIMAL(10,2),\n  CONSTRAINT orders_pk PRIMARY KEY (order_id),                 -- informational\n  CONSTRAINT orders_customer_fk FOREIGN KEY (customer_id)\n    REFERENCES crm.silver.customers (customer_id)              -- informational\n);\n\nALTER TABLE crm.silver.orders\n  ADD CONSTRAINT positive_amount CHECK (amount > 0);         -- enforced\n\nINSERT INTO crm.silver.orders VALUES (1, 999999, 10.00);   -- succeeds: orphan FK not checked\nINSERT INTO crm.silver.orders VALUES (2, 1, -5.00);        -- fails: CHECK violated",
      },
      explanation:
        'The first insert succeeds even though customer 999999 does not exist, because the foreign key is informational. The second insert fails because the amount is negative and `CHECK` is enforced.',
    },
    {
      id: 'mistake-pk',
      type: 'mistake',
      title: '“The primary key will stop duplicates”',
      myth: '“We declared `order_id` as the PRIMARY KEY, so the table can’t contain two rows with the same order id.”',
      reality:
        'Primary keys in Databricks are **not enforced**. Two inserts with the same `order_id` both succeed. To keep order ids unique, deduplicate the incoming rows. Then write them with `MERGE`, a statement taught later in this module that can insert only the rows whose key is not already in the table. A scheduled quality check can also look for duplicates.\n\nForeign keys are not enforced either. A **left anti join** against the parent table, taught in the joins lesson, finds the orphans.',
    },
    {
      id: 'mistake-overwrite-bronze',
      type: 'mistake',
      title: '“Clean the bronze table in place”',
      myth: '“The bronze table is messy. Let’s clean it in place and keep one tidy table.”',
      reality:
        'Bronze is the **record of what the source sent**. After bronze is cleaned in place, that record is gone: you can no longer rebuild silver from the original data, debug ingestion, or recover from a mistake in the cleaning code. Keep bronze raw and append-only, and write the cleaned version to silver.',
    },
    {
      id: 'mcq-cleaning',
      type: 'mcq',
      question:
        'A bronze table has `order_total` stored as a string, some rows with a null `order_id`, and occasional exact-duplicate rows. Which sequence produces a correct silver table?',
      options: [
        { id: 'a', text: 'Drop rows with a null order_id, cast order_total to a decimal, remove duplicates, and write a new silver table.' },
        { id: 'b', text: 'Fill null order_id values with "0", cast order_total to a decimal, and write the result over the bronze table.' },
        { id: 'c', text: 'Create a view over bronze that casts order_total to a decimal, and keep the duplicates because storage is cheap.' },
        { id: 'd', text: 'Delete the null and duplicate rows from bronze, then rename the bronze table to silver.' },
      ],
      correct: ['a'],
      optionFeedback: {
        a: 'Filter the unusable rows, fix the types, deduplicate, and write a **new** table. Bronze is left unchanged.',
        b: 'Every row with the invented id `"0"` would look like the same order, and overwriting bronze destroys the raw record.',
        c: 'Duplicates make results wrong, because the same order is counted twice in revenue. Rows with a null `order_id` also remain, and silver should be a stored table, not a view.',
        d: 'After bronze is edited and renamed, no raw data is left to rebuild silver from. `order_total` is also still a string.',
      },
      explanation:
        'Silver is a **new** table built from bronze, with nulls handled, types standardized and duplicates removed. Bronze stays unchanged so that silver can be rebuilt from the raw data.',
      examObjective:
        'Implement data cleaning by reading bronze tables with PySpark/SQL, cleaning nulls, standardizing data types, and writing to new silver tables.',
    },
    {
      id: 'mcq-constraints',
      type: 'mcq',
      question:
        'A silver `orders` table declares `customer_id` as a FOREIGN KEY referencing `customers(customer_id)` and has `CONSTRAINT valid_qty CHECK (quantity > 0)`. A batch arrives containing one row with an unknown `customer_id` and one row with `quantity = 0`. What happens when the batch is inserted into the table?',
      options: [
        { id: 'a', text: 'Both rows are rejected; the rest of the batch is written.' },
        { id: 'b', text: 'The whole insert fails because of the CHECK violation.' },
        { id: 'c', text: 'The whole insert fails because of the foreign key violation.' },
        { id: 'd', text: 'Everything is written; Delta constraints are informational only.' },
      ],
      correct: ['b'],
      optionFeedback: {
        a: 'Constraints don’t filter rows. One violation fails the whole write. To drop only the bad rows, use a pipeline expectation with `ON VIOLATION DROP ROW`.',
        b: '`CHECK` is enforced, so the transaction fails. The foreign key is informational, so the unknown `customer_id` alone would not have stopped the insert.',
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
      back: '**Bronze.** Bronze is the record of what the sources sent. As long as bronze is unchanged, silver and gold can be rebuilt from it.',
    },
    {
      id: 'recap',
      type: 'recap',
      title: 'You can now turn bronze data into a silver table',
      points: [
        'Bronze holds raw data plus ingest metadata, silver holds clean, deduplicated, joined data, and gold holds aggregates, facts and dimensions. All three are stored as tables.',
        'Nulls: `dropna`, `fillna`, `coalesce`. Types: `cast`, `try_cast`. Text: `trim`, `lower`, `regexp_replace`, `when`/`otherwise`. Dates: `to_date` with a format.',
        'Profile before cleaning: `count(*)` counts rows, `count(col)` counts non-null values, and `count_if(cond)` counts rows that meet a condition.',
        '`NOT NULL` and `CHECK` are enforced: one bad row fails the whole write. `PRIMARY KEY` and `FOREIGN KEY` are informational.',
        'Write silver as a new table and leave bronze raw.',
      ],
      closing: 'This lesson used both SQL and Python. Next: how the two languages work together in one notebook. 🔀',
    },
  ],
}
