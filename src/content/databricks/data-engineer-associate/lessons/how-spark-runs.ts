import type { Lesson } from '@/types/content'

/**
 * Lesson: how Apache Spark executes code — driver, executors, partitions, lazy
 * evaluation, shuffles, jobs/stages/tasks.
 * Maps to exam Section 1 (core components of the platform) and underpins
 * Section 3 (tuning parameters) and Section 6 (Spark UI bottlenecks).
 *
 * Added in the v2 rebuild: the course taught shuffles, skew and spill in
 * module 6 without ever explaining what a stage or a partition is. Everything
 * in the transformation and optimization modules reads differently once this
 * model is in place, so it sits in module 1.
 */
export const howSparkRunsLesson: Lesson = {
  id: 'how-spark-runs',
  title: 'How Spark actually runs your code',
  summary:
    'Driver and executors, partitions, lazy evaluation, and why some operations shuffle — the mental model every tuning and troubleshooting question assumes.',
  status: 'complete',
  cards: [
    {
      id: 'hook',
      type: 'scenario',
      eyebrow: 'Why this matters',
      title: 'The line that took no time, and the line that took ten minutes',
      body: 'In a notebook you run `df = spark.read.table("sales").filter(...).groupBy("region").sum("amount")`. The cell returns **instantly**. The next cell is `display(df)`, and that cell runs for ten minutes.\n\nNothing is broken. Spark did no work on the first line; it wrote down a plan. Exam questions on tuning, out-of-memory errors, skew and the Spark UI (Spark’s web page of jobs, stages and tasks) all assume this model. You need to know **when** Spark does work, **where** the work happens, and **why some steps cost far more than others**.',
      atWork:
        'Engineers who skip this model tune by trial and error. Engineers who know the model read a slow job like a receipt.',
    },
    {
      id: 'concept-spark',
      type: 'concept',
      title: 'Spark in one paragraph',
      body: '**Apache Spark** is an open-source engine that splits one large data job across many machines and runs the pieces in parallel. You describe the work with **DataFrames** (tables in memory, with named columns and types) or with **Spark SQL**; Spark decides how to split and run it.\n\nYou write Spark code in Python (**PySpark**, Spark’s Python API), SQL, Scala, or R. All four languages compile to the same execution plan, so a PySpark `filter()` and a SQL `WHERE` perform identically. In a Databricks notebook the entry point is a ready-made object called **`spark`** (a *SparkSession*); you never create it yourself.',
      takeaways: [
        'One engine, many languages: SQL and PySpark produce the same plan.',
        '`spark` is pre-created in every Databricks notebook.',
        '`spark.sql("SELECT …")` runs SQL from Python and returns a DataFrame.',
      ],
    },
    {
      id: 'analogy-kitchen',
      type: 'analogy',
      title: 'A head chef and a line of cooks',
      body: 'A restaurant kitchen has one **head chef** who reads the orders, plans who cooks what, and checks the results, but doesn’t cook. A line of **cooks** work at their own stations, in parallel, on their share of the ingredients.\n\nSpark works the same way. One **driver** plans and coordinates. Many **executors** do the work, each on its own slice of the data. Like the head chef, the driver is a single point: ask it to taste *every* dish personally and the kitchen stops.',
      mapping: [
        { from: 'Head chef — plans, assigns, never cooks', to: 'Driver — builds the plan, schedules tasks' },
        { from: 'Cooks at their stations', to: 'Executors running on worker nodes' },
        { from: 'Each cook’s burners', to: 'Cores — one task per core at a time' },
        { from: 'A tray of ingredients handed to one cook', to: 'A partition handed to one task' },
        { from: 'Chef tasting every dish personally', to: '`collect()` pulling all the data to the driver' },
      ],
    },
    {
      id: 'concept-driver-executors',
      type: 'concept',
      title: 'Driver and executors',
      body: 'A Spark cluster has one **driver** and a set of **executors**.\n\nThe **driver** runs your notebook code, turns your DataFrame operations into a plan, breaks the plan into tasks, and sends them out. Results you ask for come back *to the driver*: `collect()`, `toPandas()`, `display()`.\n\nEach **executor** is a process on a worker node. The executor runs tasks, holds data in memory while working on it, and writes shuffle files to local disk. An executor with 8 **cores** runs 8 tasks at the same time. Cluster parallelism = total executor cores.',
      takeaways: [
        'Driver = plans and coordinates; one per cluster (or per serverless session).',
        'Executors = do the work; parallelism = number of cores.',
        'Big results pulled back to the driver are what cause **driver** out-of-memory errors.',
      ],
    },
    {
      id: 'concept-partitions',
      type: 'concept',
      title: 'Partitions: the unit of parallel work',
      body: 'Spark never processes a table as one lump. It splits the data into **partitions**: chunks of rows, each small enough for one task. Reading a table usually gives one partition per chunk of files (roughly 128 MB each by default).\n\n**One task processes one partition**, so partitions decide how parallel a job can be. 1,000 partitions on a 100-core cluster run in about ten waves. 4 partitions on the same cluster leave 96 cores idle. One enormous partition means one slow task that everyone waits for.',
      takeaways: [
        'Partition = a chunk of rows; task = the work on one partition.',
        'Too few partitions → idle cores and huge tasks (spill, OOM).',
        'Too many tiny partitions → scheduling overhead dominates.',
      ],
    },
    {
      id: 'concept-lazy',
      type: 'concept',
      title: 'Transformations are lazy; actions trigger work',
      body: 'DataFrame operations come in two kinds.\n\n**Transformations** (`select`, `filter`, `withColumn`, `join`, `groupBy`…) return a new DataFrame *description*. Transformations run **nothing**; Spark adds a step to the plan.\n\n**Actions** need an actual answer, so they run the whole plan up to that point: `count()`, `show()`, `display()`, `collect()`, `write…`/`saveAsTable`.\n\nWaiting for an action is called **lazy evaluation**, and it explains the opening scenario: the long chain returned instantly; `display()` was the first action.',
      takeaways: [
        'Transformation = add to the plan. Action = run the plan.',
        'An error in a transformation often surfaces only at the next action.',
        'Each action re-runs its plan from the source unless data is cached.',
      ],
    },
    {
      id: 'concept-catalyst',
      type: 'concept',
      title: 'Why laziness pays: the optimizer sees everything first',
      body: 'Because nothing runs until an action, Spark sees your **whole** chain before executing any of it. Spark’s query optimizer, **Catalyst**, rewrites the plan. Catalyst pushes filters down to the file scan so fewer rows are read, and reads only the columns you use. Catalyst also reorders and picks join strategies, and merges steps.\n\nSo you can write steps in the most readable order and let Catalyst find the efficient one. `df.explain()` prints the plan Catalyst chose. On Databricks the plan may then run on **Photon** (a faster native engine, covered with compute). **Adaptive Query Execution (AQE)**, covered with tuning, can adjust the plan mid-flight.',
      takeaways: [
        'Catalyst optimizes the whole plan before execution.',
        'Filter pushdown and column pruning mean less data is read.',
        '`explain()` shows the plan; AQE re-optimizes it at runtime.',
      ],
    },
    {
      id: 'example-lazy',
      type: 'example',
      title: 'Watching laziness happen',
      intro: 'Each line below is annotated with whether Spark does any work:',
      code: {
        language: 'python',
        content:
          'orders = spark.read.table("main.sales.orders")      # plan only\nbig = orders.filter("amount > 100")                  # plan only\nby_region = big.groupBy("region").sum("amount")      # plan only\n\nby_region.explain()     # prints the optimized plan — still no data read\nby_region.count()       # ACTION: reads, filters, groups → returns a number\ndisplay(by_region)      # ACTION: runs the whole plan AGAIN from the source',
      },
      explanation:
        'The two actions each execute the full plan. If you reuse `by_region` many times, caching it (a later lesson) avoids recomputation. Otherwise, re-running is normal and usually fine.',
    },
    {
      id: 'tf-lazy',
      type: 'truefalse',
      statement:
        'In PySpark, `df2 = df.filter("country = \'NO\'")` reads the table and filters it immediately, storing the filtered rows in `df2`.',
      answer: false,
      explanation:
        '`filter` is a **transformation**, so it is lazy: `df2` holds a plan, not rows. Spark reads and filters only when an **action** such as `count()`, `display()` or a write is called. Waiting for an action lets the Catalyst optimizer see the whole chain first.',
    },
    {
      id: 'concept-narrow-wide',
      type: 'concept',
      title: 'Narrow vs wide: the shuffle line',
      body: 'Some transformations can be done by each task on its own partition. A `filter` or `withColumn` on row 5 does not need row 5,000,000. Transformations like these are **narrow**: no data moves between executors.\n\nOther transformations need rows that live in *different* partitions to meet: `groupBy` (all rows of one region together), `join` (matching keys together), `distinct`, `orderBy`. Transformations like these are **wide**. To run them, Spark performs a **shuffle**: every executor writes its rows out grouped by key, then fetches its share over the network. Shuffles cost disk, network and serialization, so they are the most expensive thing Spark does.',
      takeaways: [
        'Narrow (filter, select, withColumn): no data movement.',
        'Wide (groupBy, join, distinct, orderBy): requires a **shuffle**.',
        'Most performance work is about shuffling less, or shuffling evenly.',
      ],
    },
    {
      id: 'diagram-narrow-wide',
      type: 'diagram',
      title: 'What moves and what doesn’t',
      spec: {
        kind: 'compare',
        left: {
          label: 'Narrow transformation',
          sublabel: 'each partition handled alone',
          tone: 'good',
          items: [
            '`filter`, `select`, `withColumn`, `cast`',
            'No network traffic between executors',
            'Chained narrow steps run in a single pass',
          ],
        },
        right: {
          label: 'Wide transformation',
          sublabel: 'rows must meet by key',
          tone: 'warn',
          items: [
            '`groupBy`, `join`, `distinct`, `orderBy`',
            '**Shuffle**: write to disk, send over network',
            'Starts a new stage',
          ],
        },
      },
      caption:
        'A broadcast join (joins lesson) avoids the shuffle by copying a small table to every executor instead.',
    },
    {
      id: 'concept-job-stage-task',
      type: 'concept',
      title: 'Job → stage → task',
      body: 'The Spark UI describes work with three words:\n\n• A **job** is the work triggered by one action.\n• A job is cut into **stages** at every shuffle. Everything between two shuffles (a run of narrow steps) is one stage.\n• A stage runs as many **tasks** as it has partitions, all doing the same work on different data.\n\nSo a job that reads, filters, groups and writes has two stages: *read + filter + write shuffle files*, then *read shuffle files + aggregate + write output*. The second stage can’t start until every task of the first has finished, so one slow task (skew) holds up a whole stage.',
      takeaways: [
        'Action → job. Shuffle → stage boundary. Partition → task.',
        'A stage waits for its slowest task.',
        'Stage count tells you how many shuffles a query does.',
      ],
    },
    {
      id: 'diagram-job',
      type: 'diagram',
      title: 'One action, two stages',
      spec: {
        kind: 'flow',
        steps: [
          { label: 'Action', sublabel: '`display(by_region)` → one job', tone: 'brand' },
          { label: 'Stage 1', sublabel: 'read · filter — 200 tasks', tone: 'accent' },
          { label: 'Shuffle', sublabel: 'rows regrouped by region', tone: 'warn' },
          { label: 'Stage 2', sublabel: 'sum per region — N tasks', tone: 'good' },
        ],
        arrows: ['plan', 'shuffle write', 'shuffle read'],
      },
      caption:
        'The number of tasks in stage 2 is set by `spark.sql.shuffle.partitions` (and adjusted by AQE). That knob appears again in the tuning lesson.',
    },
    {
      id: 'mistake-collect',
      type: 'mistake',
      title: '“collect() just shows me the data”',
      myth: '“`collect()` and `toPandas()` are a convenient way to look at results, whatever the size.”',
      reality:
        '`collect()` and `toPandas()` both pull **every row** of the DataFrame onto the **driver**: one machine, one memory budget. On a large DataFrame, pulling every row crashes the driver with out-of-memory, however big the executors are. Look at data with `display()` or `show()`, which fetch a limited number of rows. Or aggregate first and collect only small results.',
    },
    {
      id: 'concept-rdd',
      type: 'concept',
      title: 'RDDs: the layer underneath',
      body: 'Older material leads with **RDDs** (*Resilient Distributed Datasets*): Spark’s original low-level API of `map`, `flatMap`, `reduceByKey` over untyped objects. DataFrames are built on RDDs but have a schema, which lets Catalyst optimize DataFrame code. RDD code is opaque to the optimizer.\n\nOn Databricks today you write DataFrames and SQL. The RDD API is **not available on serverless compute** or on **standard access mode** (the setting that lets several users share one cluster safely). For the exam, read RDD as "legacy, low-level, unoptimized".',
      takeaways: [
        'DataFrame/SQL = optimized by Catalyst; RDD = hand-written, not optimized.',
        'RDDs are unsupported on serverless and standard access mode.',
      ],
    },
    {
      id: 'mcq-stages',
      type: 'mcq',
      question:
        'A notebook reads a Delta table, filters it, adds two columns with `withColumn`, groups by `customer_id` to sum spend, and writes the result with `saveAsTable`. Which statement about the notebook’s execution is correct?',
      options: [
        { id: 'a', text: 'Each of the five operations runs as soon as its line executes, producing five jobs.' },
        { id: 'b', text: 'Nothing runs until `saveAsTable`; the read, filter and `withColumn` steps run in one stage, and the `groupBy` adds a shuffle that starts a second stage.' },
        { id: 'c', text: 'The filter causes a shuffle because rows must be compared across partitions.' },
        { id: 'd', text: 'All work runs on the driver, which then sends the finished table to the executors to write.' },
      ],
      correct: ['b'],
      optionFeedback: {
        a: 'Transformations are lazy; only the action (`saveAsTable`) triggers execution.',
        b: 'Lazy until the action; narrow steps share a stage; the wide `groupBy` shuffles and so begins a new stage.',
        c: 'A filter is narrow: each partition is filtered independently, with no data movement.',
        d: 'The driver plans and schedules; executors do the reading, computing and writing in parallel.',
      },
      explanation:
        'Transformations build a plan; an **action** runs it. Narrow transformations (filter, withColumn) run together in one stage. A **wide** transformation (groupBy) needs a **shuffle**, and every shuffle is a stage boundary. The executors do the work; the driver coordinates.',
      examObjective:
        'Understand the core components of the Databricks Data Intelligence Platform, such as its architecture, Delta Lake, and Unity Catalog.',
    },
    {
      id: 'flash-action',
      type: 'flashcard',
      front: 'Name four Spark **actions**, and say what they have in common.',
      back: '`count()`, `show()`/`display()`, `collect()`, and any write (`saveAsTable`, `write.save`). Each action needs a concrete result, so it **triggers execution** of the lazily built plan.',
    },
    {
      id: 'recap',
      type: 'recap',
      title: 'You now have Spark’s mental model',
      points: [
        '**Driver** plans and coordinates; **executors** run tasks; parallelism = cores.',
        '**Partitions** are the unit of parallel work: one task per partition.',
        '**Transformations** are lazy; **actions** trigger the whole plan.',
        '**Catalyst** optimizes the full plan before running it (`explain()` shows the plan).',
        '**Wide** transformations (groupBy, join, distinct) **shuffle**; every shuffle starts a new **stage**.',
        '`collect()`/`toPandas()` bring all rows to the driver, so beware driver OOM.',
        'DataFrames and SQL over RDDs; RDDs are unavailable on serverless.',
      ],
      closing:
        'Spark is the engine. Next: the storage layer Spark reads and writes, which is the **lakehouse** and **Delta Lake**. 🏠',
    },
  ],
}
