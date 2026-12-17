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
  title: 'How Spark runs your code',
  summary:
    'Driver and executors, partitions, lazy evaluation, and why some operations move data between machines. Tuning and troubleshooting questions build on all of this.',
  status: 'complete',
  cards: [
    {
      id: 'hook',
      type: 'scenario',
      eyebrow: 'Why this matters',
      title: 'Why one line returns instantly and the next takes ten minutes',
      body: 'In a notebook you run `df = spark.read.table("sales").filter(...).groupBy("region").sum("amount")`. The cell returns **instantly**. The next cell is `display(df)`, and that cell runs for ten minutes.\n\nNothing is broken. On the first line Spark only recorded a plan; `display(df)` made Spark carry it out.\n\nThis lesson explains **when** Spark does work, **where** the work happens, and **why some steps cost far more than others**. Exam questions about tuning, out-of-memory errors and the **Spark UI** (Spark’s web page for inspecting running and finished work) assume that you know all three.',
      atWork: 'When a job is slow, this knowledge tells you where to look: at the driver, at one oversized piece of data, or at a step that moves data between machines.',
    },
    {
      id: 'concept-spark',
      type: 'concept',
      title: 'What Apache Spark is',
      body: '**Apache Spark** is an open-source engine that splits one large data job across many machines and runs the pieces in parallel. You describe the work with **DataFrames** (Spark’s table-like objects, with named and typed columns) or with **Spark SQL**. Spark decides how to split and run the work.\n\nYou write Spark code in Python (**PySpark**, Spark’s Python API), SQL, Scala, or R. DataFrame code and SQL go through the same optimizer, so a PySpark `filter()` and a SQL `WHERE` perform the same. In a Databricks notebook, the starting point is a ready-made object called **`spark`** (a *SparkSession*). You never create `spark` yourself.',
      takeaways: [
        'SQL and PySpark DataFrame code get the same optimization.',
        '`spark` already exists in every Databricks notebook.',
        '`spark.sql("SELECT …")` runs SQL from Python and returns a DataFrame.',
      ],
    },
    {
      id: 'analogy-kitchen',
      type: 'analogy',
      title: 'A head chef and a line of cooks',
      body: 'A restaurant kitchen has one **head chef** who reads the orders, plans who cooks what, and checks the results, but doesn’t cook. A line of **cooks** work at their own stations, in parallel, on their share of the ingredients.\n\nSpark works the same way. One **driver** plans and coordinates. Many **executors** do the work, each on its own slice of the data.\n\nThere is only one head chef. If the head chef had to taste *every* dish, the kitchen would stop. The same happens when all the data is sent to the driver.',
      mapping: [
        { from: 'Head chef — plans, assigns, never cooks', to: 'Driver — builds the plan, schedules tasks' },
        { from: 'Cooks at their stations', to: 'Executors running on worker nodes' },
        { from: 'Each cook’s burners', to: 'Cores — each core runs one task (one piece of work) at a time' },
        { from: 'A tray of ingredients handed to one cook', to: 'A partition (one slice of the data) handed to one task' },
        { from: 'Chef tasting every dish personally', to: '`collect()`, which pulls all the data to the driver' },
      ],
    },
    {
      id: 'concept-driver-executors',
      type: 'concept',
      title: 'Driver and executors',
      body: 'A Spark cluster has one **driver** and a set of **executors**.\n\nThe **driver** runs your notebook code, turns your DataFrame operations into a plan, breaks the plan into tasks, and sends the tasks to the executors. The results you ask for come back to the driver, for example with `collect()`, `toPandas()` or `display()`.\n\nEach **executor** is a process on a worker node. The executor runs tasks, holds data in memory while working on it, and writes intermediate files to local disk. An executor with 8 **cores** runs 8 tasks at the same time. A cluster can therefore run as many tasks at once as its executors have cores in total.',
      takeaways: [
        'The driver plans and coordinates. A cluster has one driver.',
        'The executors do the work. The total number of executor cores sets how many tasks run at once.',
        'Pulling a large result back to the driver can cause a **driver** out-of-memory (OOM) error.',
      ],
    },
    {
      id: 'concept-partitions',
      type: 'concept',
      title: 'Partitions: the unit of parallel work',
      body: 'Spark splits the data into **partitions**: chunks of rows, each processed by one task. When Spark reads a table, each partition holds up to about 128 MB of file data by default.\n\n**One task processes one partition**, so the number of partitions decides how parallel a job can be. Take a cluster with 100 cores:\n\n• **1,000 partitions** run in about ten rounds of 100 tasks.\n• **4 partitions** keep 4 cores busy and leave 96 cores idle.\n• **One partition far larger than the rest** means one slow task that everything else waits for. This uneven distribution is called **skew**.',
      takeaways: [
        'A partition is a chunk of rows. A task is the work on one partition.',
        'Too few partitions leave cores idle and make each task large. A large task may not fit in memory: Spark then **spills** (writes the overflow to disk) or fails with an OOM error.',
        'Too many tiny partitions waste time, because starting each task has a fixed cost.',
      ],
    },
    {
      id: 'concept-lazy',
      type: 'concept',
      title: 'Transformations are lazy; actions trigger work',
      body: 'DataFrame operations come in two kinds.\n\n**Transformations** (`select`, `filter`, `withColumn`, `join`, `groupBy`) describe a new DataFrame. A transformation processes **no data**. Spark only adds a step to the plan.\n\n**Actions** need a result, so an action runs the whole plan up to that point. Examples are `count()`, `show()`, `display()`, `collect()`, and writes such as `saveAsTable()`.\n\nWaiting for an action before doing any work is called **lazy evaluation**. Lazy evaluation explains the opening example: the chain of transformations returned instantly, and `display()` was the first action.',
      takeaways: [
        'A transformation adds to the plan. An action runs the plan.',
        'A mistake in a transformation, such as a failing cast, often shows up only at the next action.',
        'Each action runs its plan again from the source, unless the data is cached.',
      ],
    },
    {
      id: 'concept-catalyst',
      type: 'concept',
      title: 'Lazy evaluation lets Catalyst optimize the whole plan',
      body: 'Because nothing runs until an action, Spark sees your **whole** chain of steps before it executes any of them. Spark’s query optimizer, **Catalyst**, then improves the plan:\n\n• Catalyst moves filters down to the file scan, so fewer rows are read (**filter pushdown**).\n• Catalyst reads only the columns you use (**column pruning**).\n• Catalyst chooses the order and the method for joins.\n\nYou can therefore write the steps in the most readable order. `df.explain()` prints the plan Catalyst chose.\n\nTwo more features can speed up the plan when it runs. **Photon** is Databricks’ own faster query engine, covered later in this module. **Adaptive Query Execution (AQE)** adjusts the plan while the query is running, based on the real data sizes. Module 6 covers AQE.',
      takeaways: [
        'Catalyst optimizes the whole plan before execution.',
        'Filter pushdown and column pruning reduce how much data is read.',
        '`explain()` shows the plan. AQE can still change the plan while the query runs.',
      ],
    },
    {
      id: 'example-lazy',
      type: 'example',
      title: 'Which lines make Spark do work?',
      intro: 'The comment on each line says whether Spark processes any data:',
      code: {
        language: 'python',
        content:
          'orders = spark.read.table("main.sales.orders")      # plan only\nbig = orders.filter("amount > 100")                  # plan only\nby_region = big.groupBy("region").sum("amount")      # plan only\n\nby_region.explain()     # prints the optimized plan — still no data read\nby_region.count()       # ACTION: reads, filters, groups → returns a number\ndisplay(by_region)      # ACTION: runs the whole plan AGAIN from the source',
      },
      explanation: 'Both actions execute the full plan. If you use `by_region` many times, caching it avoids the repeated work; Module 6 covers caching. If you use `by_region` only once or twice, running the plan again is usually fine.',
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
      title: 'Narrow and wide: which transformations cause a shuffle',
      body: 'In some transformations, each task needs only its own partition. A `filter` on row 5 does not need row 5,000,000. Such transformations are **narrow**: no data moves between executors.\n\nOther transformations must bring together rows from *different* partitions. `groupBy` needs all rows of one region in the same place, and `join` needs matching keys in the same place. Such transformations are **wide**.\n\nTo run a wide transformation, Spark performs a **shuffle**. Every executor writes its rows to disk, grouped by key. Each executor then fetches the keys it is responsible for over the network. Because a shuffle uses both disk and network, it is usually the most expensive step in a query.',
      takeaways: [
        'Narrow (`filter`, `select`, `withColumn`): no data moves between executors.',
        'Wide (`groupBy`, `join`, `distinct`, `orderBy`): normally needs a **shuffle**.',
        'Much performance work is about shuffling less data, or spreading the shuffled data evenly.',
      ],
    },
    {
      id: 'diagram-narrow-wide',
      type: 'diagram',
      title: 'Narrow vs wide transformations',
      spec: {
        kind: 'compare',
        left: {
          label: 'Narrow transformation',
          sublabel: 'each partition handled alone',
          tone: 'good',
          items: [
            '`filter`, `select`, `withColumn`, `cast`',
            'No network traffic between executors',
            'Several narrow steps in a row run in a single pass',
          ],
        },
        right: {
          label: 'Wide transformation',
          sublabel: 'rows must meet by key',
          tone: 'warn',
          items: [
            '`groupBy`, `join`, `distinct`, `orderBy`',
            '**Shuffle**: rows are written to disk and sent over the network',
            'Starts a new stage (explained on the next card)',
          ],
        },
      },
      caption: 'One exception is a **broadcast join**. It copies a small table to every executor, so the large table does not have to be shuffled. The joins lesson in Module 3 covers broadcast joins.',
    },
    {
      id: 'concept-job-stage-task',
      type: 'concept',
      title: 'Job, stage and task: how the Spark UI describes work',
      body: 'The Spark UI describes work with three words:\n\n• A **job** is work triggered by an action. The Spark UI can show more than one job for a single action.\n• A job is divided into **stages**, with a new stage after every shuffle. The narrow steps between two shuffles belong to the same stage.\n• A stage consists of **tasks**, one per partition. All tasks in a stage do the same work on different data.\n\nTake a query that reads, filters, groups and writes. The query has two stages. Stage 1 reads, filters and writes the shuffle files. Stage 2 reads the shuffle files, aggregates and writes the output.\n\nStage 2 cannot start until every task in stage 1 has finished. One slow task, for example because of skew, therefore delays everything after it.',
      takeaways: [
        'An action triggers a job. A shuffle starts a new stage. Each partition gets one task.',
        'A stage is only as fast as its slowest task.',
        'More stages in a query mean more shuffles.',
      ],
    },
    {
      id: 'diagram-job',
      type: 'diagram',
      title: 'One action, two stages',
      spec: {
        kind: 'flow',
        steps: [
          { label: 'Action', sublabel: '`display(by_region)` starts the work', tone: 'brand' },
          { label: 'Stage 1', sublabel: 'read and filter: one task per input partition', tone: 'accent' },
          { label: 'Shuffle', sublabel: 'rows regrouped by region', tone: 'warn' },
          { label: 'Stage 2', sublabel: 'sum per region: one task per shuffle partition', tone: 'good' },
        ],
        arrows: ['plan', 'shuffle write', 'shuffle read'],
      },
      caption: 'The setting `spark.sql.shuffle.partitions` decides how many tasks stage 2 has, and AQE can adjust that number while the query runs. The tuning lesson in Module 6 covers this setting.',
    },
    {
      id: 'mistake-collect',
      type: 'mistake',
      title: 'collect() on a large DataFrame can crash the driver',
      myth: '“`collect()` and `toPandas()` are a convenient way to look at results, whatever the size.”',
      reality: '`collect()` and `toPandas()` both pull **every row** of the DataFrame into the memory of one machine, the **driver**. If the DataFrame is too large for that memory, the driver fails with an out-of-memory error, however large the executors are.\n\nTo look at data, use `display()` or `show()`, which return a limited number of rows. To get a result into Python, aggregate first and collect only the small result.',
    },
    {
      id: 'concept-rdd',
      type: 'concept',
      title: 'RDDs: Spark’s older, low-level API',
      body: 'Older material starts with **RDDs** (*Resilient Distributed Datasets*), Spark’s original low-level API. With RDDs you call functions such as `map`, `flatMap` and `reduceByKey` on plain objects.\n\nDataFrames are built on top of RDDs and add a schema. The schema lets Catalyst optimize DataFrame code. Catalyst cannot see inside RDD code, so RDD code is not optimized.\n\nOn Databricks today you write DataFrames and SQL. The RDD API is **not available on serverless compute**, or on a cluster in **standard access mode** (the setting that lets several users share one cluster safely).',
      takeaways: [
        'Catalyst optimizes DataFrame and SQL code. It does not optimize RDD code.',
        'RDDs are not supported on serverless compute or in standard access mode.',
        'In an exam answer, RDDs are usually the outdated option.',
      ],
    },
    {
      id: 'mcq-stages',
      type: 'mcq',
      question:
        'A notebook reads a Delta table, filters it, adds two columns with `withColumn`, groups by `customer_id` to sum spend, and writes the result with `saveAsTable`. Which statement about the notebook’s execution is correct?',
      options: [
        { id: 'a', text: 'Each of the five operations runs as soon as its line executes, producing five jobs.' },
        { id: 'b', text: 'Nothing runs until `saveAsTable`; the `groupBy` then causes a shuffle, which starts a new stage.' },
        { id: 'c', text: 'The filter causes a shuffle because rows must be compared across partitions.' },
        { id: 'd', text: 'All work runs on the driver, which then sends the finished table to the executors to write.' },
      ],
      correct: ['b'],
      optionFeedback: {
        a: 'Transformations are lazy; only the action (`saveAsTable`) triggers execution.',
        b: '`saveAsTable` is the only action. The read, filter and `withColumn` steps share a stage, and the shuffle for `groupBy` starts the next one.',
        c: 'A filter is narrow: each partition is filtered independently, with no data movement.',
        d: 'The driver plans and schedules; executors do the reading, computing and writing in parallel.',
      },
      explanation:
        'Transformations build a plan; an **action** runs it. Narrow transformations (filter, withColumn) run together in one stage. A **wide** transformation (groupBy) needs a **shuffle**, and a new stage starts after every shuffle. The executors do the work; the driver coordinates.',
      examObjective:
        'Understand the core components of the Databricks Data Intelligence Platform, such as its architecture, Delta Lake, and Unity Catalog.',
    },
    {
      id: 'flash-action',
      type: 'flashcard',
      front: 'Name four Spark **actions**, and say what they have in common.',
      back: '`count()`, `show()` or `display()`, `collect()`, and any write, such as `saveAsTable()`. Each action needs a result, so it **triggers execution** of the plan that the transformations built.',
    },
    {
      id: 'recap',
      type: 'recap',
      title: 'You now know how Spark runs your code',
      points: [
        'The **driver** plans and coordinates. The **executors** run the tasks, one task per core at a time.',
        'A **partition** is a chunk of rows, and each partition is processed by one task.',
        '**Transformations** are lazy. An **action** runs the whole plan.',
        '**Catalyst** optimizes the full plan before it runs, and `explain()` shows the result.',
        '**Wide** transformations (`groupBy`, `join`, `distinct`, `orderBy`) normally **shuffle** data, and every shuffle starts a new **stage**.',
        '`collect()` and `toPandas()` bring every row to the driver and can cause an OOM error.',
        'Use DataFrames and SQL instead of RDDs. RDDs are not available on serverless compute.',
      ],
      closing: 'Next: how the data that Spark reads and writes is stored, in a **lakehouse** built on **Delta Lake**. 🏠',
    },
  ],
}
