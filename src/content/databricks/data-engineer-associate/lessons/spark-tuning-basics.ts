import type { Lesson } from '@/types/content'

/**
 * Lesson: the basic Spark tuning parameters, Adaptive Query Execution, where
 * configs are set, and what serverless allows.
 * Maps to exam Section 3 (understand basic tuning parameters —
 * spark.sql.shuffle.partitions, spark.default.parallelism,
 * spark.executor/driver.memory, spark.sql.autoBroadcastJoinThreshold —
 * and re-measure performance).
 *
 * Builds on `how-spark-runs` (partitions, shuffle, stages) and
 * `spark-ui-bottlenecks` (the metrics that tell you which knob to touch).
 */
export const sparkTuningBasicsLesson: Lesson = {
  id: 'spark-tuning-basics',
  title: 'The four tuning parameters, AQE, and re-measuring',
  summary:
    'Shuffle partitions, default parallelism, executor and driver memory, and the broadcast threshold; how Adaptive Query Execution adjusts the plan at runtime; where settings are made; and what serverless lets you change.',
  status: 'complete',
  cards: [
    {
      id: 'hook',
      type: 'scenario',
      eyebrow: 'Why this matters',
      title: 'The same default for 10 MB and 10 TB',
      body: 'On classic compute, a shuffle produces **200** partitions by default, whether it moves 10 MB or 10 TB. Suppose nothing adjusts that number. With 10 MB, each partition holds about 50 KB, and starting the tasks costs more than the work. With 10 TB, each partition holds about 50 GB, far too much to fit in a task’s memory.\n\nThe exam lists four basic tuning parameters: shuffle partitions, default parallelism, executor and driver memory, and the broadcast threshold. For each one, learn what it **controls**, which symptom points to it, and what Databricks adjusts automatically.',
      atWork:
        'Before changing a setting, write down the current runtime and stage metrics. Without them, you cannot tell whether the change helped.',
    },
    {
      id: 'concept-where-set',
      type: 'concept',
      title: 'Where a Spark config is set',
      body: 'A **Spark config** is a named setting such as `spark.sql.shuffle.partitions`. A config can be set at two levels:\n\n• **Session level**, from code: `spark.conf.set("key", "value")` in Python or `SET key = value` in SQL. The setting applies only to the current Spark session (this notebook or this job task) and takes effect immediately. Use this level for SQL settings that can change at runtime, such as shuffle partitions and the broadcast threshold.\n• **Compute level**, in the compute’s **Advanced → Spark config** box. The setting applies to everything that runs on that compute, from startup. Settings that are fixed when Spark starts, such as executor and driver memory, can only be set at this level.',
      takeaways: [
        '`spark.conf.set` or `SET`: this session only, effective immediately.',
        'Compute-level Spark config: everything on the compute, applied at startup.',
        '`spark.conf.get("key")` returns the value in effect in your session.',
      ],
    },
    {
      id: 'example-setting',
      type: 'example',
      title: 'Setting and checking a config',
      intro: 'The same setting from Python, from SQL, and on the compute:',
      code: {
        language: 'python',
        content:
          '# Python: this session only\nspark.conf.set("spark.sql.shuffle.partitions", "400")\nspark.conf.get("spark.sql.shuffle.partitions")   # \'400\'\n\n# SQL cell: same effect\n# SET spark.sql.shuffle.partitions = 400;\n\n# Compute → Advanced → Spark config (one per line, applies at start):\n# spark.sql.shuffle.partitions 400',
      },
      explanation:
        'A session-level value overrides the compute-level value for that session only. Setting `spark.executor.memory` with `spark.conf.set` in a running notebook fails with an error, because executor memory is fixed when Spark starts.',
    },
    {
      id: 'concept-shuffle-partitions',
      type: 'concept',
      title: 'Shuffle partitions: spark.sql.shuffle.partitions',
      body: '`spark.sql.shuffle.partitions` sets how many partitions the data is split into **after a shuffle**, and so how many tasks the next stage runs. The default is **200** on classic compute and **`auto`** on serverless.\n\n• **Too few partitions**: each partition is very large, so tasks spill to disk, run slowly, or fail with an out-of-memory (OOM) error.\n• **Too many partitions**: thousands of tiny tasks, where scheduling takes longer than the work.\n\nAs a rule of thumb, keep each partition at a few hundred MB at most, and have at least as many partitions as cores.\n\nWith **`auto`**, Databricks chooses the number from the query plan and the size of the input. The feature is called *auto-optimized shuffle*. On classic compute, turn it on by setting the value to `auto`.',
      takeaways: [
        'The number of partitions after a shuffle is the number of tasks in the next stage.',
        'Default: 200 partitions on classic compute, `auto` on serverless.',
        'Too few partitions cause spill; too many cause scheduling overhead.',
      ],
    },
    {
      id: 'concept-default-parallelism',
      type: 'concept',
      title: 'Default parallelism: spark.default.parallelism',
      body: 'The exam lists `spark.default.parallelism` next to `spark.sql.shuffle.partitions`, and the two are easy to confuse. `spark.default.parallelism` is the default number of partitions for **RDD** operations, such as `parallelize` (which turns a local list into an RDD). If the parameter is not set, `parallelize` creates one partition per executor core in the cluster.\n\n`spark.default.parallelism` does **not** affect DataFrame or SQL shuffles; those use `spark.sql.shuffle.partitions`. RDDs are Spark’s older low-level API, which is unavailable on serverless compute and in standard access mode. DataFrame and SQL code therefore rarely needs this parameter.',
      takeaways: [
        '`spark.default.parallelism` is for RDD operations; the default is normally the total number of executor cores.',
        '`spark.sql.shuffle.partitions` is for DataFrame and SQL shuffles.',
      ],
    },
    {
      id: 'concept-memory',
      type: 'concept',
      title: 'Memory: spark.executor.memory and spark.driver.memory',
      body: '**Executor memory** holds the data that tasks work on: shuffles, joins, aggregations and cached data. When tasks need more than is available, you see spill and executor out-of-memory (OOM) errors.\n\n**Driver memory** holds what the driver needs to coordinate the work, plus any data brought *to* the driver. The driver usually runs out of memory because of `collect()`, a large `toPandas()`, or a broadcast of a table that is too large. Spark collects a table on the driver before broadcasting it.\n\nOn Databricks, the default executor and driver memory follow from the **instance type** you choose. To get more memory, choose a larger or memory-optimized instance type for the compute.',
      takeaways: [
        'Executor memory is for the tasks’ data; driver memory is for coordination and collected results.',
        'Driver OOM usually comes from `collect()`, `toPandas()` or a too-large broadcast.',
        'Fix the code, the partition size or the skew before paying for more memory.',
      ],
    },
    {
      id: 'concept-broadcast',
      type: 'concept',
      title: 'Broadcast threshold: when Spark copies the small table',
      body: 'When Spark plans a join and estimates that one side is **smaller than `spark.sql.autoBroadcastJoinThreshold`** (default **10 MB**), Spark **broadcasts** that side. Every executor gets a full copy of the small table, so the large table is joined where it is and is not shuffled.\n\nA higher threshold lets Spark broadcast larger dimension tables. If the threshold is too high, Spark may broadcast a table that does not fit in driver or executor memory. The value `-1` disables automatic broadcasting based on this threshold.\n\nTo broadcast in one specific join whatever the threshold, use a hint: `broadcast(dim_df)` in PySpark or `/*+ BROADCAST(d) */` in SQL.',
      takeaways: [
        'A table estimated below the threshold is broadcast, and the large table is not shuffled.',
        'Default 10 MB; `-1` turns the threshold off; a hint requests a broadcast for one join.',
        'A threshold that is too high risks out-of-memory errors.',
      ],
    },
    {
      id: 'concept-aqe',
      type: 'concept',
      title: 'Adaptive Query Execution: adjusting the plan at runtime',
      body: 'Catalyst, Spark’s query optimizer, plans a query *before* it runs, from estimated sizes. **Adaptive Query Execution (AQE)** adjusts the plan *while* the query runs. After each shuffle, AQE reads the **actual** size of the shuffled data and changes the remaining steps if a better plan exists.\n\nAQE is **on by default** on Databricks. AQE can merge small partitions, change the join strategy and split skewed join partitions, so these often need no manual tuning.',
      takeaways: [
        'Catalyst plans from estimates; AQE adjusts the plan from actual sizes.',
        'AQE can change the plan after each shuffle, between two stages.',
        'AQE is on by default on Databricks.',
      ],
    },
    {
      id: 'diagram-aqe',
      type: 'diagram',
      title: 'A query without AQE and with AQE',
      spec: {
        kind: 'compare',
        left: {
          label: 'Without AQE',
          sublabel: 'decided before running',
          tone: 'neutral',
          items: [
            'Partition count stays at the configured value',
            'Join strategy chosen from *estimated* sizes',
            'A skewed partition stays one giant task',
          ],
        },
        right: {
          label: 'With AQE (default)',
          sublabel: 'adjusted after each shuffle',
          tone: 'good',
          items: [
            'Small partitions after a shuffle are **merged**',
            'A join **switches to broadcast** if one side turns out small',
            'Skewed join partitions are **split** into several tasks',
          ],
        },
      },
      caption:
        'AQE changes the plan between stages, when the actual data sizes are known.',
    },
    {
      id: 'concept-aqe-features',
      type: 'concept',
      title: 'What AQE does, and at which sizes',
      body: '• **Coalesce (merge) partitions.** AQE merges small partitions after a shuffle into partitions of up to about **64 MB**. A shuffle partition count that is somewhat too high therefore costs little.\n• **Switch to a broadcast join.** The usual join for two large tables is a *sort-merge join*, which shuffles and sorts both sides. If the *actual* size of one side is below **30 MB**, AQE can use a broadcast join instead. The setting is `spark.databricks.adaptive.autoBroadcastJoinThreshold`. The switch helps when the size estimated during planning was wrong.\n• **Split skewed join partitions.** AQE splits a partition that is both larger than **5 times** the median partition and larger than **256 MB**.\n• **Skip empty inputs.** If part of a query returns no rows, AQE removes the steps that can no longer produce a result.',
      takeaways: [
        'AQE merges small partitions, switches to broadcast joins, splits skewed join partitions and skips empty inputs.',
        'AQE skew handling covers **joins**. For a skewed `groupBy`, salt the key and aggregate in two steps.',
      ],
    },
    {
      id: 'tf-aqe-broadcast',
      type: 'truefalse',
      statement:
        'On Databricks, a join against a dimension table whose actual size at runtime is 20 MB can be executed as a broadcast join even though `spark.sql.autoBroadcastJoinThreshold` is left at its 10 MB default.',
      answer: true,
      explanation:
        'Spark applies `spark.sql.autoBroadcastJoinThreshold` (10 MB) when it plans the query, using estimated sizes. **Adaptive Query Execution (AQE)**, on by default on Databricks, checks the actual sizes at runtime. If one side is below AQE’s own threshold of **30 MB**, AQE can replace the sort-merge join with a broadcast join.',
    },
    {
      id: 'concept-serverless-configs',
      type: 'concept',
      title: 'Serverless: only six Spark configs can be set',
      body: 'On **serverless compute**, Databricks manages the compute, so notebooks and jobs can set only these Spark configs:\n\n• `spark.sql.shuffle.partitions` (default **`auto`**)\n• `spark.sql.session.timeZone` (default `Etc/UTC`)\n• `spark.sql.ansi.enabled` (default `true`)\n• `spark.sql.legacy.timeParserPolicy` (how date and time strings are parsed)\n• `spark.sql.files.maxPartitionBytes` (the most file data read into one partition, default 128 MB)\n• `spark.databricks.execution.timeout` (how long a query may run)\n\nMemory, the broadcast threshold and default parallelism cannot be set. To speed up a serverless workload, improve the code and the table layout: filter early, use broadcast hints, and cluster large tables (covered later in this module).',
      takeaways: [
        'Of the four exam parameters, only `spark.sql.shuffle.partitions` can be set on serverless.',
        'On serverless, use a broadcast hint, because the broadcast threshold cannot be changed.',
      ],
    },
    {
      id: 'concept-photon',
      type: 'concept',
      title: 'Photon as a tuning choice',
      body: '**Photon**, Databricks’ own query engine from Module 1, is a checkbox on classic compute and is selected by default. On serverless compute and SQL warehouses, Photon is always on.\n\nPhoton speeds up scans, joins, aggregations, shuffles and writes on large data. It does **not** speed up UDFs, RDD code, or queries that normally finish in under two seconds.\n\nOn classic compute, Photon uses more DBUs per hour, so it saves money only when the job gets faster by more than the rate goes up. Run the job with and without Photon, and compare the total cost as well as the runtime.',
      takeaways: [
        'Photon speeds up large SQL and DataFrame work, not UDFs or RDD code.',
        'On classic compute, Photon uses more DBUs per hour.',
      ],
    },
    {
      id: 'diagram-knobs',
      type: 'diagram',
      title: 'Which setting for which symptom',
      spec: {
        kind: 'compare',
        left: {
          label: 'Symptom',
          tone: 'bad',
          items: [
            '1. Every task spills; partitions are few and very large',
            '2. Thousands of tasks that each take about 50 ms',
            '3. Executors run out of memory after a shuffle',
            '4. A join with a small table shuffles the large table',
            '5. The driver runs out of memory after `collect()` or `toPandas()`',
          ],
        },
        right: {
          label: 'First thing to change',
          tone: 'good',
          items: [
            '1. Raise `spark.sql.shuffle.partitions`, or set it to `auto`',
            '2. Lower `spark.sql.shuffle.partitions` (AQE usually merges small partitions already)',
            '3. Partition size and skew, then a larger instance type',
            '4. A broadcast hint, or a higher broadcast threshold',
            '5. The code: keep large results off the driver',
          ],
        },
      },
      caption:
        'Find the symptom first, then change the one setting that matches it.',
    },
    {
      id: 'concept-remeasure',
      type: 'concept',
      title: 'Change one setting, then measure again',
      body: 'Tune in four steps:\n\n• **Measure** the current runtime and stage metrics.\n• **Change one setting.** If you change two, you cannot tell which one made the difference.\n• **Run again** on a comparable amount of data.\n• **Compare**, and undo the change if it did not help.\n\nCompare two things. The first is the total runtime, from the job’s run history. The second is the metric that made you choose the setting, such as shuffle size, spill or the spread of task durations. Read that metric in the Spark UI, or in the query profile on serverless.',
      takeaways: [
        'Change one setting at a time, on comparable data.',
        'Compare the runtime and the metric you wanted to improve.',
      ],
    },
    {
      id: 'mistake-cargo-cult',
      type: 'mistake',
      title: 'Reusing another project’s settings',
      myth: '“Our last project ran much faster with `spark.sql.shuffle.partitions` set to 2000, so we should put that in every job’s config.”',
      reality:
        'The value 2000 fit **that** job’s data volume. On a small job, 2000 partitions add overhead, even though AQE merges many of the small partitions after the shuffle. On a much larger job, 2000 may be too few, and AQE splits only skewed join partitions. Setting the value to `auto` is safer than one fixed number, because Databricks then chooses the number for each query. If a job still needs tuning, tune that job separately, and measure before and after.',
    },
    {
      id: 'mcq-tuning',
      type: 'mcq',
      question:
        'A join between a large fact table and a 40 MB dimension table shuffles both sides (the Spark UI shows shuffle write for both). The team wants Spark to broadcast the dimension table instead. Which change does this directly?',
      options: [
        { id: 'a', text: 'Raise `spark.sql.autoBroadcastJoinThreshold` above 40 MB, or wrap the dimension in `broadcast()`.' },
        { id: 'b', text: 'Raise `spark.driver.memory` so the shuffle completes faster.' },
        { id: 'c', text: 'Set `spark.sql.shuffle.partitions` to 2000 so each shuffled partition is smaller.' },
        { id: 'd', text: 'Lower `spark.executor.memory` to force earlier spilling.' },
      ],
      correct: ['a'],
      optionFeedback: {
        a: '40 MB exceeds both the 10 MB plan-time threshold and AQE’s 30 MB runtime threshold. With a higher threshold or a broadcast hint, the fact table is no longer shuffled.',
        b: 'Driver memory does not affect how executors shuffle data.',
        c: 'More partitions change how the shuffled data is split, but both tables are still shuffled.',
        d: 'Less executor memory causes more spill, which slows the job. Both tables are still shuffled.',
      },
      explanation:
        '`spark.sql.autoBroadcastJoinThreshold` sets the largest table Spark broadcasts automatically when it plans a join. A 40 MB table is above the 10 MB default, and above the 30 MB threshold that Adaptive Query Execution uses at runtime, so both sides are shuffled. A threshold above the table’s size, or a `broadcast()` hint, makes Spark send the small table to every executor, and the large table is not shuffled.',
      examObjective:
        'Understand the basic tuning parameters (spark.sql.shuffle.partitions:, spark.default.parallelism, spark.executor/driver.memory, spark.sql.autoBroadcastJoinThreshold) and re-measure the performance.',
    },
    {
      id: 'mcq-serverless-conf',
      type: 'mcq',
      question:
        'A notebook moved from a classic all-purpose cluster to serverless compute. Its first cell sets four Spark configs with `spark.conf.set`. Which one can still be set on serverless?',
      options: [
        { id: 'a', text: '`spark.executor.memory`' },
        { id: 'b', text: '`spark.sql.autoBroadcastJoinThreshold`' },
        { id: 'c', text: '`spark.sql.shuffle.partitions`' },
        { id: 'd', text: '`spark.default.parallelism`' },
      ],
      correct: ['c'],
      optionFeedback: {
        a: 'On serverless, Databricks manages the executors and their memory. On classic compute, executor memory cannot be changed from a running session either.',
        b: 'The broadcast threshold cannot be set on serverless. Use a broadcast hint on the join instead.',
        c: 'The number of shuffle partitions is one of the few settings serverless allows. The default is `auto`.',
        d: 'Default parallelism applies to RDD operations. Serverless supports neither RDDs nor this setting.',
      },
      explanation:
        'Serverless compute allows only a few Spark configs: `spark.sql.shuffle.partitions` (default `auto`), the session time zone, ANSI mode, the legacy time-parser policy, `spark.sql.files.maxPartitionBytes` and the notebook execution timeout. Databricks manages memory, the broadcast threshold and default parallelism, so a notebook cannot set them.',
      examObjective:
        'Understand the basic tuning parameters (spark.sql.shuffle.partitions:, spark.default.parallelism, spark.executor/driver.memory, spark.sql.autoBroadcastJoinThreshold) and re-measure the performance.',
    },
    {
      id: 'flash-knobs',
      type: 'flashcard',
      front: 'Name the four basic tuning parameters on the exam and what each one controls.',
      back: '`spark.sql.shuffle.partitions`: the number of partitions after a DataFrame or SQL shuffle (default 200; `auto` on serverless).\n`spark.default.parallelism`: the default number of partitions for RDD operations (normally the total number of cores).\n`spark.executor.memory` and `spark.driver.memory`: the memory of each executor and of the driver.\n`spark.sql.autoBroadcastJoinThreshold`: the largest table Spark broadcasts automatically in a join (default 10 MB).',
    },
    {
      id: 'recap',
      type: 'recap',
      title: 'You can now choose a Spark setting and check its effect',
      points: [
        '`spark.conf.set` or `SET` changes a setting for this session. The compute’s Spark config applies to everything on that compute, from startup.',
        '`spark.sql.shuffle.partitions` is for DataFrame and SQL shuffles; `spark.default.parallelism` is for RDDs.',
        'Executor memory holds the tasks’ data. Driver OOM usually means too much data was brought to the driver.',
        'Spark broadcasts a table automatically when its estimated size is below 10 MB.',
        'AQE, on by default, merges small partitions, broadcasts join sides below 30 MB and splits skewed join partitions.',
        'Of the four parameters, only shuffle partitions can be set on serverless.',
        'Measure, change one setting, measure again, then keep or undo the change.',
      ],
      closing: 'Next: **caching**. Databricks has two different caches, and the exam expects you to tell them apart.',
    },
  ],
}
