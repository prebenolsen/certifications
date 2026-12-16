import type { Lesson } from '@/types/content'

/**
 * Lesson: SQL and PySpark as two front ends to one engine — moving between
 * them (spark.sql, spark.table, temp views), view scopes, CTEs, session
 * variables vs Spark conf, widget parameters, CASE WHEN, and UDFs.
 * Maps to exam Section 3 (reading bronze tables "with PySpark/SQL").
 *
 * Verified 2026-12-12: session variables (DBR 14.1+) —
 * docs.databricks.com/aws/en/sql/language-manual/sql-ref-variables; widget
 * parameter markers (DBR 15.2+) — /notebooks/widgets; UDF performance —
 * /udf/; no global temp views on serverless — verify-platform-governance.md.
 */
export const sqlAndPysparkTogetherLesson: Lesson = {
  id: 'sql-and-pyspark-together',
  title: 'SQL and PySpark, one engine',
  summary:
    'Passing data between SQL and Python, the three scopes of a view, CTEs, session variables versus Spark settings, notebook parameters, and why a Python UDF is the slowest way to write a transformation.',
  status: 'complete',
  cards: [
    {
      id: 'hook',
      type: 'scenario',
      eyebrow: 'Why this matters',
      title: 'Half the team writes SQL, half writes Python',
      body: 'An analyst writes the cleanup logic as a SQL query. An engineer needs the same logic inside a PySpark job that also calls an API. Neither wants to rewrite the other’s code.\n\nNobody has to. SQL and PySpark both describe work to **the same Spark engine**, and they can hand data to each other inside one notebook. Exam questions mix them freely: a Python cell creates a view, a SQL cell queries it, and you are asked what is visible where.',
      atWork:
        'Use whichever language expresses the step most clearly. Performance is the same; what matters is how data crosses the boundary.',
    },
    {
      id: 'concept-one-engine',
      type: 'concept',
      title: 'Crossing between SQL and Python',
      body: 'Both languages compile to the same optimized plan; Catalyst does not care which language you wrote. Three calls move data across:\n\n• **`spark.sql("SELECT …")`** runs SQL from Python and returns a **DataFrame**.\n• **`spark.table("cat.schema.t")`** (same as `spark.read.table`) loads a Unity Catalog table as a DataFrame.\n• **`df.createOrReplaceTempView("name")`** gives a DataFrame a name that SQL can query.\n\nIn a notebook, `%sql` switches a cell to SQL; its result is also available to Python as the DataFrame `_sqldf`.',
      takeaways: [
        'SQL → Python: `spark.sql(...)` returns a DataFrame.',
        'Python → SQL: `createOrReplaceTempView` registers a name.',
        'Same engine, same plan, same speed.',
      ],
    },
    {
      id: 'example-roundtrip',
      type: 'example',
      title: 'One notebook, both languages',
      code: {
        language: 'python',
        content:
          '# Python: read and clean\norders = spark.table("shop.silver.orders").filter("status = \'complete\'")\norders.createOrReplaceTempView("complete_orders")\n\n# SQL (from Python here; a %sql cell works the same)\nby_region = spark.sql("""\n  SELECT region, SUM(amount) AS revenue\n  FROM complete_orders\n  GROUP BY region\n""")\n\n# Back in Python: by_region is an ordinary DataFrame\nby_region.write.mode("overwrite").saveAsTable("shop.gold.revenue_by_region")',
      },
      explanation:
        'The temp view is only a name for the DataFrame’s plan; no data is copied. The SQL query and the Python write are one lazy plan that runs at `saveAsTable`.',
    },
    {
      id: 'concept-view-scopes',
      type: 'concept',
      title: 'Three scopes of view',
      body: 'A view stores a query, not data. Views differ in **who can see the view and for how long**:\n\n• **Temporary view** (`CREATE TEMP VIEW`, `createOrReplaceTempView`): visible only in the **current Spark session**. In Databricks a session covers this notebook, plus notebooks it pulls in with `%run`. A temporary view is gone when the session ends and is never registered in Unity Catalog.\n• **Global temporary view** (`CREATE GLOBAL TEMP VIEW`): visible to every session **on the same cluster**, under the special schema **`global_temp`**. Gone when the cluster restarts. Not available on serverless compute.\n• **Permanent view** (`CREATE VIEW cat.schema.v`): a Unity Catalog object, visible to anyone granted access, until dropped.',
      takeaways: [
        'Temp view = this session only.',
        'Global temp view = this cluster, queried as `global_temp.name`.',
        'Permanent view = Unity Catalog object, governed by grants.',
      ],
    },
    {
      id: 'diagram-view-scopes',
      type: 'diagram',
      title: 'Who can see the view?',
      spec: {
        kind: 'layers',
        layers: [
          { label: 'Permanent view', sublabel: 'catalog.schema.view: anyone with privileges, until dropped', tone: 'brand' },
          { label: 'Global temp view', sublabel: 'global_temp.view: any session on this cluster, until restart', tone: 'accent' },
          { label: 'Temp view', sublabel: 'this Spark session (notebook) only', tone: 'neutral' },
        ],
      },
      caption:
        'Wider scope, longer life. Only the outermost layer is governed by Unity Catalog.',
    },
    {
      id: 'mistake-global-temp',
      type: 'mistake',
      title: 'Two ways to lose a global temp view',
      myth: '“I created `GLOBAL TEMP VIEW daily_sales`, so another notebook can run `SELECT * FROM daily_sales` any time.”',
      reality:
        'Two errors. First, a global temp view lives in the **`global_temp`** schema: the other notebook must query `global_temp.daily_sales`. Second, the view is **temporary**: it exists only while its cluster runs, and only for sessions on that cluster. Anything that must survive a restart or be shared across compute belongs in a permanent view or a table.',
    },
    {
      id: 'tf-temp-view',
      type: 'truefalse',
      statement:
        'A temporary view created in notebook A can be queried by notebook B attached to the same cluster.',
      answer: false,
      explanation:
        'A temporary view is scoped to one **Spark session**, and each Databricks notebook has its own session. To share a view across notebooks on one cluster, use a **global** temp view (`global_temp.name`). To share data beyond that cluster, use a permanent view or a table in Unity Catalog.',
    },
    {
      id: 'concept-cte',
      type: 'concept',
      title: 'CTEs: a view for one statement',
      body: 'A **common table expression** names a subquery for the duration of a single statement:\n\n`WITH recent AS (SELECT * FROM orders WHERE order_date >= current_date() - 7)`\n`SELECT region, count(*) FROM recent GROUP BY region`\n\nA CTE is like a temp view with a shorter life: the name disappears when the statement ends. Use CTEs to break one complex query into readable steps. Use a temp view when several statements, or a Python cell, need the same intermediate result.',
      takeaways: [
        'CTE scope = one statement; temp view scope = the session.',
        'Neither a CTE nor a temp view stores data; both are named query plans.',
      ],
    },
    {
      id: 'concept-variables',
      type: 'concept',
      title: 'Session variables vs SET',
      body: 'To hold a value and reuse it, Databricks SQL has **session variables** (Databricks Runtime 14.1+):\n\n`DECLARE VARIABLE cutoff DATE DEFAULT current_date() - 30;`\n`SET VARIABLE cutoff = (SELECT max(load_date) FROM audit.loads);`\n\nThen use `cutoff` by name in any later statement of the session. `SET VAR` is short for `SET VARIABLE`.\n\nThe trap: a bare **`SET key = value`** does something else: it sets a **Spark configuration property** (e.g. `SET spark.sql.shuffle.partitions = 64`). `SET cutoff = …` without `VARIABLE` fails with "Configuration cutoff is not available".',
      takeaways: [
        '`DECLARE VARIABLE` then `SET VARIABLE` (or `SET VAR`).',
        'Bare `SET key = value` = Spark configuration, not a variable.',
        'Variables are private to the session and vanish when it ends.',
      ],
    },
    {
      id: 'example-variables',
      type: 'example',
      title: 'A variable fed by a subquery',
      code: {
        language: 'sql',
        content:
          "DECLARE VARIABLE var_project_id BIGINT;\n\nSET VARIABLE var_project_id =\n  (SELECT id FROM todo.app.projects WHERE name = 'Migration');\n\nINSERT INTO todo.app.tasks (project_id, name)\nVALUES (var_project_id, 'Design schema');\n\nSET spark.sql.shuffle.partitions = 64;   -- a Spark setting, not a variable",
      },
      explanation:
        'A `var_` prefix avoids a variable silently shadowing a column of the same name. The subquery must return exactly one value.',
    },
    {
      id: 'concept-parameters',
      type: 'concept',
      title: 'Parameters from outside: widgets and markers',
      body: 'A notebook that runs as a job needs inputs (a date, an environment name). In Python the inputs arrive as **widgets**: `dbutils.widgets.text("run_date", "")` defines a widget and `dbutils.widgets.get("run_date")` reads its value. A job parameter with the same name fills the widget.\n\nIn SQL cells and the SQL editor, a parameter is referenced with a **parameter marker**: `SELECT * FROM orders WHERE order_date = :run_date` (Databricks Runtime 15.2+). Older notebooks use the legacy `${run_date}` text substitution, which still appears on the exam.\n\nA parameter marker exists for one statement; a session variable lives for the session.',
      takeaways: [
        'Python: `dbutils.widgets.get("name")`.',
        'SQL: `:name` parameter marker; `${name}` is the legacy form.',
      ],
    },
    {
      id: 'concept-case-when',
      type: 'concept',
      title: 'CASE WHEN and its PySpark twin',
      body: 'Conditional logic is the commonest transformation in silver and gold. In SQL, conditional logic is written with `CASE`, evaluated top to bottom, first match wins:\n\n`CASE WHEN total > 1000 THEN \'high\' WHEN total > 500 THEN \'medium\' ELSE \'low\' END AS tier`\n\nPySpark spells the same thing with chained `when`:\n\n`F.when(F.col("total") > 1000, "high").when(F.col("total") > 500, "medium").otherwise("low")`\n\nWithout `ELSE` / `otherwise`, unmatched rows get **null**. `CASE` works anywhere an expression does: `SELECT`, `WHERE`, `ORDER BY`, inside aggregates (`SUM(CASE WHEN … THEN amount END)`).',
      takeaways: [
        'First matching branch wins; order the conditions.',
        'No ELSE / otherwise → null for unmatched rows.',
      ],
    },
    {
      id: 'concept-sql-udf',
      type: 'concept',
      title: 'SQL UDFs: reusable logic in Unity Catalog',
      body: 'When the same expression appears in ten queries, make it a function. A **SQL UDF** is a function whose body is a SQL expression, stored in Unity Catalog under a three-level name:\n\n`CREATE FUNCTION main.util.mask_email(email STRING) RETURNS STRING RETURN concat(left(email, 2), \'***\');`\n\nAnyone with the `EXECUTE` privilege can call `main.util.mask_email(email)` from SQL or from `spark.sql`. The optimizer **inlines** the body into the query, so it runs as fast as the hand-written expression.',
      takeaways: [
        'SQL UDF = `CREATE FUNCTION catalog.schema.name(...) RETURNS type RETURN expr`.',
        'Governed by Unity Catalog; callers need `EXECUTE`.',
        'Inlined by the optimizer: no performance penalty.',
      ],
    },
    {
      id: 'concept-python-udf',
      type: 'concept',
      title: 'Python UDFs: the slow path',
      body: 'A **Python UDF** (`@udf` or `spark.udf.register`) runs arbitrary Python per row. Spark must **serialize every row out of the JVM** to a Python worker and the result back. That serialization cost dominates. The optimizer cannot see inside the function, so it cannot push filters through it, and **Photon cannot accelerate it**.\n\nDatabricks’ order of preference: **built-in functions** and **SQL UDFs** first. Then **pandas UDFs**, vectorized with Apache Arrow and up to 100× faster than row-at-a-time Python UDFs. Plain Python UDFs come last, for logic nothing else can express.',
      takeaways: [
        'Python UDF = per-row serialization between JVM and Python.',
        'Opaque to Catalyst; not accelerated by Photon.',
        'Prefer built-ins → SQL UDF → pandas UDF → Python UDF.',
      ],
    },
    {
      id: 'diagram-udf',
      type: 'diagram',
      title: 'Where the logic runs',
      spec: {
        kind: 'compare',
        left: {
          label: 'Built-in / SQL UDF',
          sublabel: 'stays in the engine',
          tone: 'good',
          items: ['Optimized by Catalyst', 'Runs in the JVM, or Photon', 'Filters push through it'],
        },
        right: {
          label: 'Python UDF',
          sublabel: 'leaves the engine per row',
          tone: 'warn',
          items: ['Rows serialized to a Python worker', 'A black box to the optimizer', 'No Photon acceleration'],
        },
      },
      caption: 'Same result, very different cost at a billion rows.',
    },
    {
      id: 'mcq-set',
      type: 'mcq',
      question:
        'A SQL notebook needs to store the latest `load_id` from an audit table and use it in three later `INSERT` statements. Which code does this?',
      options: [
        { id: 'a', text: '`SET last_load = (SELECT max(load_id) FROM audit.loads);`' },
        { id: 'b', text: '`DECLARE VARIABLE last_load BIGINT;` then `SET VARIABLE last_load = (SELECT max(load_id) FROM audit.loads);`' },
        { id: 'c', text: '`CREATE GLOBAL TEMP VIEW last_load AS SELECT max(load_id) FROM audit.loads;` then reference `last_load` as a value.' },
        { id: 'd', text: '`spark.conf.set("last_load", "max(load_id)")`' },
      ],
      correct: ['b'],
      optionFeedback: {
        a: 'Bare `SET` sets a Spark configuration property; this statement fails with "Configuration last_load is not available".',
        b: 'Declare a typed session variable, assign it from a scalar subquery, then use it by name in later statements.',
        c: 'A view is a named query, not a scalar value. The view would have to be queried, and it lives in `global_temp`.',
        d: 'This call stores the literal text "max(load_id)" as a Spark setting; nothing is computed.',
      },
      explanation:
        'Databricks SQL session variables are created with `DECLARE VARIABLE` and assigned with `SET VARIABLE` (or `SET VAR`), including from a scalar subquery. A bare `SET key = value` only sets Spark configuration properties.',
      examObjective:
        'Implement data cleaning by reading bronze tables with PySpark/SQL, cleaning nulls, standardizing data types, and writing to new silver tables.',
    },
    {
      id: 'mcq-udf',
      type: 'mcq',
      question:
        'A team wraps a simple string-normalization rule in a Python UDF used by a 2-billion-row silver job. The job is slow, and enabling Photon did not help. What is the best change?',
      options: [
        { id: 'a', text: 'Rewrite the rule with built-in functions (or as a SQL UDF in Unity Catalog) so it runs inside the engine.' },
        { id: 'b', text: 'Increase `spark.sql.shuffle.partitions`.' },
        { id: 'c', text: 'Register the Python UDF with `spark.udf.register` so SQL can call it.' },
        { id: 'd', text: 'Cache the DataFrame before applying the UDF.' },
      ],
      correct: ['a'],
      optionFeedback: {
        a: 'Built-in functions and SQL UDFs avoid per-row serialization to Python, are visible to the optimizer, and can run on Photon.',
        b: 'The cost is per-row Python serialization, not shuffle parallelism.',
        c: 'Registering changes how the UDF is called, not how it runs; the rule is still a Python UDF.',
        d: 'Caching avoids re-reading input; every row still crosses into Python.',
      },
      explanation:
        'Python UDFs serialize every row between the JVM and a Python worker, are opaque to the Catalyst optimizer, and are not accelerated by Photon. Built-in functions and SQL UDFs run inside the engine and are the most efficient choice.',
      examObjective:
        'Manipulate columns, rows, and table structures by adding, dropping, splitting, renaming column names, applying filters, and exploding arrays.',
    },
    {
      id: 'flash-views',
      type: 'flashcard',
      front: 'Temp view vs global temp view vs permanent view: scope and lifetime of each?',
      back: '**Temp**: this Spark session (notebook), until it ends. **Global temp**: any session on the same cluster, as `global_temp.name`, until restart. **Permanent**: a Unity Catalog object, for anyone with privileges, until dropped.',
    },
    {
      id: 'recap',
      type: 'recap',
      title: 'You can now move freely between SQL and Python',
      points: [
        '`spark.sql()` → DataFrame; `createOrReplaceTempView` → name for SQL; same engine either way.',
        'Temp view (session) · global temp view (`global_temp`, same cluster, not serverless) · permanent view (Unity Catalog).',
        'CTE = a named subquery for one statement.',
        '`DECLARE VARIABLE` / `SET VARIABLE` for values; bare `SET` = Spark config.',
        'Parameters: `dbutils.widgets.get` in Python, `:name` in SQL (`${name}` legacy).',
        'Built-ins and SQL UDFs run in the engine; Python UDFs are slow and Photon can’t help.',
      ],
      closing: 'Both languages in hand. Next: combining tables with joins and unions. 🤝',
    },
  ],
}
