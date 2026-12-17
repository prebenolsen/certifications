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
    'Passing data between SQL and Python, who can see each kind of view, CTEs, session variables versus Spark settings, notebook parameters, conditional logic, and why built-in functions and SQL UDFs are faster than Python UDFs.',
  status: 'complete',
  cards: [
    {
      id: 'hook',
      type: 'scenario',
      eyebrow: 'Why this matters',
      title: 'Half the team writes SQL, half writes Python',
      body: 'An analyst writes the cleanup logic as a SQL query. An engineer needs the same logic inside a PySpark job that also calls an API. Neither wants to rewrite the other’s code.\n\nThe analyst’s query can be used as it is, because SQL and PySpark both run on **the same Spark engine** and can share data inside one notebook. Exam questions mix the two languages: a Python cell creates a view, a SQL cell queries the view, and the question asks where that view is visible.',
      atWork:
        'Write each step in the language that expresses it most clearly. Built-in operations run equally fast in SQL and PySpark.',
    },
    {
      id: 'concept-one-engine',
      type: 'concept',
      title: 'Passing data between SQL and Python',
      body: 'The same logic written in SQL or in PySpark becomes the same plan, because Catalyst, Spark’s query optimizer, handles both. Three calls connect the two languages:\n\n• **`spark.sql("SELECT …")`** runs SQL from Python and returns a **DataFrame**.\n• **`spark.table("catalog.schema.table")`** (same as `spark.read.table`) opens a Unity Catalog table as a DataFrame.\n• **`df.createOrReplaceTempView("name")`** gives a DataFrame a name that SQL can query.\n\nIn a Python notebook, `%sql` switches a cell to SQL. The result of the latest SQL cell is available in Python as the DataFrame `_sqldf`.',
      takeaways: [
        'From SQL to Python: `spark.sql(...)` returns a DataFrame.',
        'From Python to SQL: `createOrReplaceTempView` gives a DataFrame a name that SQL can query.',
        'The same built-in operations run at the same speed in both languages.',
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
        'The temp view is only a name for the DataFrame’s plan, so creating the view copies no data. The Python filter and the SQL aggregation form one plan, and Spark runs that plan when `saveAsTable` is called.',
    },
    {
      id: 'concept-view-scopes',
      type: 'concept',
      title: 'Temporary, global temporary and permanent views',
      body: 'A view stores a query, not data. Views differ in **who can see the view and for how long**:\n\n• **Temporary view** (`CREATE TEMP VIEW`, `createOrReplaceTempView`): visible only in the **current Spark session**. Each Databricks notebook has its own session, shared only with notebooks it includes with `%run`. A temporary view disappears when the session ends and is never registered in Unity Catalog.\n• **Global temporary view** (`CREATE GLOBAL TEMP VIEW`): visible to every session **on the same cluster**, in the special schema **`global_temp`**. A global temporary view disappears when the cluster restarts. Global temporary views are not available on serverless compute.\n• **Permanent view** (`CREATE VIEW catalog.schema.view`): a Unity Catalog object, visible to everyone who has been granted access, until someone drops the view.',
      takeaways: [
        'A temp view is visible only in its own session.',
        'A global temp view is visible to all sessions on its cluster and is queried as `global_temp.name`.',
        'A permanent view is a Unity Catalog object, and access is controlled with grants.',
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
        'Each outer layer is visible to more users and lasts longer than the layer inside it. Only permanent views are governed by Unity Catalog.',
    },
    {
      id: 'mistake-global-temp',
      type: 'mistake',
      title: '“Any notebook can query my global temp view”',
      myth: '“I created `GLOBAL TEMP VIEW daily_sales`, so another notebook can run `SELECT * FROM daily_sales` any time.”',
      reality:
        'The claim contains two errors. First, a global temp view lives in the **`global_temp`** schema: the other notebook must query `global_temp.daily_sales`. Second, the view is **temporary**: it exists only while its cluster runs, and only for sessions on that cluster. If data must survive a restart or be shared with other compute, use a permanent view or a table.',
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
      title: 'CTEs: a named subquery for one statement',
      body: 'A **common table expression** (CTE) gives a subquery a name that exists only within a single statement:\n\n`WITH recent AS (SELECT * FROM orders WHERE order_date >= current_date() - 7)`\n`SELECT region, count(*) FROM recent GROUP BY region`\n\nUse CTEs to break one complex query into readable steps. Use a temp view when several statements, or a Python cell, need the same intermediate result.',
      takeaways: [
        'A CTE exists for one statement; a temp view exists for the whole session.',
        'Neither a CTE nor a temp view stores data. Both are named queries.',
      ],
    },
    {
      id: 'concept-variables',
      type: 'concept',
      title: 'Session variables: SET VARIABLE, not SET',
      body: 'To hold a value and reuse it, Databricks SQL has **session variables** (Databricks Runtime 14.1+):\n\n`DECLARE VARIABLE cutoff DATE DEFAULT current_date() - 30;`\n`SET VARIABLE cutoff = (SELECT max(load_date) FROM audit.loads);`\n\nAny later statement in the session can then use `cutoff` by name. `SET VAR` is short for `SET VARIABLE`.\n\n**`SET key = value`**, without the word `VARIABLE`, sets a **Spark configuration property** instead, as in `SET spark.sql.shuffle.partitions = 64`. `SET cutoff = …` therefore does not change the variable; Databricks returns an error.',
      takeaways: [
        'Create a variable with `DECLARE VARIABLE` and change its value with `SET VARIABLE` (or `SET VAR`).',
        '`SET key = value` changes Spark configuration, not a variable.',
        'A session variable is private to its session and disappears when the session ends.',
      ],
    },
    {
      id: 'example-variables',
      type: 'example',
      title: 'Setting a variable from a subquery',
      code: {
        language: 'sql',
        content:
          "DECLARE VARIABLE var_project_id BIGINT;\n\nSET VARIABLE var_project_id =\n  (SELECT id FROM todo.app.projects WHERE name = 'Migration');\n\nINSERT INTO todo.app.tasks (project_id, name)\nVALUES (var_project_id, 'Design schema');\n\nSET spark.sql.shuffle.partitions = 64;   -- a Spark setting, not a variable",
      },
      explanation:
        'The subquery looks up the id once, and the `INSERT` uses the stored value. The subquery must return one column and at most one row.\n\nThe `var_` prefix prevents name clashes: when a column and a variable have the same name, Databricks uses the column.',
    },
    {
      id: 'concept-parameters',
      type: 'concept',
      title: 'Notebook parameters: widgets and parameter markers',
      body: 'A notebook that runs as a job needs inputs (a date, an environment name). A notebook receives its inputs through **widgets**, which are named input fields. In Python, `dbutils.widgets.text("run_date", "")` defines a widget with an empty default value, and `dbutils.widgets.get("run_date")` reads the value. When the notebook runs in a job, a job parameter with the same name supplies the value. Module 4 covers job parameters in detail.\n\nIn SQL, a **parameter marker**, a colon followed by the name, reads the same value: `SELECT * FROM orders WHERE order_date = :run_date` (Databricks Runtime 15.2+). Older notebooks use the legacy form `${run_date}`, which pastes the value into the SQL text before the statement runs.',
      takeaways: [
        'Python reads a parameter with `dbutils.widgets.get("name")`.',
        'SQL reads a parameter with the marker `:name`; `${name}` is the legacy form.',
      ],
    },
    {
      id: 'concept-case-when',
      type: 'concept',
      title: 'Conditional logic: CASE WHEN and when/otherwise',
      body: 'Silver and gold tables often need a column whose value depends on a condition. SQL uses `CASE`, which checks the conditions from top to bottom and returns the result of the first one that is true:\n\n`CASE WHEN total > 1000 THEN \'high\' WHEN total > 500 THEN \'medium\' ELSE \'low\' END AS tier`\n\nPySpark expresses the same logic with chained `when` calls:\n\n`F.when(F.col("total") > 1000, "high").when(F.col("total") > 500, "medium").otherwise("low")`\n\nWithout `ELSE` / `otherwise`, rows that match no condition get **null**. `CASE` works wherever an expression is allowed: in `SELECT`, `WHERE` and `ORDER BY`, and inside aggregates such as `SUM(CASE WHEN … THEN amount END)`.',
      takeaways: [
        'The first true condition decides the result, so `total > 1000` must come before `total > 500`.',
        'Without `ELSE` or `otherwise`, rows that match no condition get null.',
      ],
    },
    {
      id: 'concept-sql-udf',
      type: 'concept',
      title: 'SQL UDFs: reusable logic in Unity Catalog',
      body: 'When the same expression is needed in many queries, define it once as a user-defined function (**UDF**). A **SQL UDF** has a SQL expression as its body and is stored in Unity Catalog under a three-level name:\n\n`CREATE FUNCTION main.util.mask_email(email STRING) RETURNS STRING RETURN concat(left(email, 2), \'***\');`\n\nUsers with the `EXECUTE` privilege on the function, plus access to its catalog and schema, can call `main.util.mask_email(email)` in SQL. The optimizer **inlines** the function: it replaces the call with the function’s expression. The query therefore runs as fast as if the expression had been written directly in the query.',
      takeaways: [
        'Create a SQL UDF with `CREATE FUNCTION catalog.schema.name(...) RETURNS type RETURN expression`.',
        'Unity Catalog governs the function; callers need the `EXECUTE` privilege.',
        'A SQL UDF is as fast as writing the expression directly in the query.',
      ],
    },
    {
      id: 'concept-python-udf',
      type: 'concept',
      title: 'Python UDFs: why they are slow',
      body: 'A **Python UDF** (`@udf` or `spark.udf.register`) runs your own Python code once per row. Spark itself runs in the **JVM** (the Java process on each executor), so Spark must serialize every row, send the row to a separate Python process, and read the result back. This transfer often costs more than the function’s own work. Catalyst cannot optimize the code inside the function, and **Photon** cannot accelerate it.\n\nChoose in this order:\n\n• **Built-in functions** and **SQL UDFs**, which run inside the engine.\n• **Pandas UDFs**, which process rows in batches and transfer them in the efficient Apache Arrow format. Pandas UDFs can be up to 100 times faster than plain Python UDFs.\n• **Plain Python UDFs**, for logic that none of the others can express.',
      takeaways: [
        'A Python UDF sends every row from the JVM to a Python process and back.',
        'Neither Catalyst nor Photon can make the code inside a Python UDF faster.',
        'Prefer built-in functions and SQL UDFs, then pandas UDFs, then plain Python UDFs.',
      ],
    },
    {
      id: 'diagram-udf',
      type: 'diagram',
      title: 'Where built-in functions and Python UDFs run',
      spec: {
        kind: 'compare',
        left: {
          label: 'Built-in function or SQL UDF',
          sublabel: 'stays in the engine',
          tone: 'good',
          items: ['Optimized by Catalyst', 'Runs in the JVM or on Photon', 'No transfer to Python'],
        },
        right: {
          label: 'Python UDF',
          sublabel: 'leaves the engine for every row',
          tone: 'warn',
          items: ['Catalyst cannot see inside it', 'No Photon acceleration', 'Every row sent to a Python process and back'],
        },
      },
      caption: 'Both can give the same result, but the Python UDF adds a transfer to Python and back for every row.',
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
        a: '`SET` without `VARIABLE` is for Spark configuration properties. This statement does not create a variable that the `INSERT` statements can use.',
        b: 'The first statement creates a typed session variable, and the second fills it from the subquery. The three `INSERT` statements can then use `last_load` by name.',
        c: 'A view is a named query, not a single value. Each `INSERT` would have to query the view, and under the name `global_temp.last_load`.',
        d: 'This call stores the literal text "max(load_id)" as a Spark setting; nothing is computed.',
      },
      explanation:
        'Databricks SQL session variables are created with `DECLARE VARIABLE` and assigned with `SET VARIABLE` (or `SET VAR`). The value can come from a subquery that returns a single value. `SET key = value`, without `VARIABLE`, only sets Spark configuration properties.',
      examObjective:
        'Implement data cleaning by reading bronze tables with PySpark/SQL, cleaning nulls, standardizing data types, and writing to new silver tables.',
    },
    {
      id: 'mcq-udf',
      type: 'mcq',
      question:
        'A team wraps a simple string-normalization rule in a Python UDF used by a 2-billion-row silver job. The job is slow, and enabling Photon did not help. What is the best change?',
      options: [
        { id: 'a', text: 'Rewrite the rule with built-in functions or as a SQL UDF.' },
        { id: 'b', text: 'Increase `spark.sql.shuffle.partitions`.' },
        { id: 'c', text: 'Register the Python UDF with `spark.udf.register` so SQL can call it.' },
        { id: 'd', text: 'Cache the DataFrame before applying the UDF.' },
      ],
      correct: ['a'],
      optionFeedback: {
        a: 'Built-in functions and SQL UDFs send no rows to Python, can be optimized by Catalyst, and can run on Photon.',
        b: 'This setting changes the number of partitions after a shuffle. The slow part is sending every row to Python.',
        c: 'Registering the UDF makes it callable from SQL, but the UDF still runs in Python, row by row.',
        d: 'Caching can avoid reading the input again, but every row is still sent to Python.',
      },
      explanation:
        'A Python UDF makes Spark serialize every row, send it to a Python process, and read the result back. The Catalyst optimizer cannot see inside a Python UDF, and Photon cannot accelerate it. Built-in functions and SQL UDFs run inside the engine and are the most efficient choice.',
      examObjective:
        'Manipulate columns, rows, and table structures by adding, dropping, splitting, renaming column names, applying filters, and exploding arrays.',
    },
    {
      id: 'flash-views',
      type: 'flashcard',
      front: 'Who can see a temp view, a global temp view and a permanent view, and how long does each one last?',
      back: '**Temp view**: only its own Spark session (one notebook), until the session ends.\n**Global temp view**: any session on the same cluster, as `global_temp.name`, until the cluster restarts.\n**Permanent view**: anyone with privileges in Unity Catalog, until the view is dropped.',
    },
    {
      id: 'recap',
      type: 'recap',
      title: 'You can now move freely between SQL and Python',
      points: [
        '`spark.sql()` returns a DataFrame, and `createOrReplaceTempView` makes a DataFrame available to SQL. Both languages use the same engine.',
        'A temp view belongs to one session. A global temp view belongs to one cluster, lives in `global_temp`, and is not available on serverless. A permanent view is a Unity Catalog object.',
        'A CTE is a named subquery for one statement.',
        '`DECLARE VARIABLE` and `SET VARIABLE` handle SQL variables; `SET key = value` changes Spark configuration.',
        'Read notebook parameters with `dbutils.widgets.get` in Python and `:name` in SQL (`${name}` in legacy code).',
        'Built-in functions and SQL UDFs run inside the engine. Python UDFs are slow, and Photon cannot accelerate them.',
      ],
      closing: 'Next: combining tables with joins and unions. 🤝',
    },
  ],
}
