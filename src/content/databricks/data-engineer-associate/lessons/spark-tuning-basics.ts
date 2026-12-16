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
  title: 'The four tuning knobs, AQE, and the golden rule',
  summary:
    'shuffle.partitions, default.parallelism, executor/driver memory and the broadcast threshold; how Adaptive Query Execution adjusts them at runtime; where configs are set; and what serverless lets you change.',
  status: 'complete',
  cards: [
    {
      id: 'hook',
      type: 'scenario',
      eyebrow: 'Why this matters',
      title: 'Tuned for somebody else’s job',
      body: 'Spark’s defaults are compromises for an imaginary average workload. On classic compute, `spark.sql.shuffle.partitions` is **200** whether a shuffle moves 10 MB or 10 TB. Tiny jobs fragment into confetti; huge jobs choke on oversized partitions.\n\nFour parameters cover what the exam calls basic tuning. What matters is what each parameter **controls**, which symptom points at it, and how much Databricks now adjusts automatically. Memorized values matter less.',
      atWork:
        'Before touching any knob, capture the current runtime and stage metrics. Untracked tuning is just superstition.',
    },
    {
      id: 'concept-where-set',
      type: 'concept',
      title: 'Where a Spark config is set',
      body: 'A **Spark config** is a named setting such as `spark.sql.shuffle.partitions`. A config can be set at two levels:\n\n• **Session level**, from code: `spark.conf.set("key", "value")` in Python or `SET key = value` in SQL. A session-level setting applies to the current Spark session only (this notebook, this job task) and takes effect immediately. Session level works for SQL settings that can change at runtime, such as shuffle partitions and the broadcast threshold.\n• **Compute level**, in the compute’s **Advanced → Spark config** box. A compute-level setting applies to everything on that compute, from startup. Settings fixed at process launch, such as executor and driver memory, can only be set at compute level.',
      takeaways: [
        '`spark.conf.set` / `SET`: this session, immediately.',
        'Compute Spark config: everyone on the compute, at start.',
        '`spark.conf.get("key")` or the Spark UI **Environment** tab shows the value in effect.',
      ],
    },
    {
      id: 'example-setting',
      type: 'example',
      title: 'Setting and checking a config',
      intro: 'The same knob from Python, from SQL, and on the compute:',
      code: {
        language: 'python',
        content:
          '# Python: this session only\nspark.conf.set("spark.sql.shuffle.partitions", "400")\nspark.conf.get("spark.sql.shuffle.partitions")   # \'400\'\n\n# SQL cell: same effect\n# SET spark.sql.shuffle.partitions = 400;\n\n# Compute → Advanced → Spark config (one per line, applies at start):\n# spark.sql.shuffle.partitions 400',
      },
      explanation:
        'Session settings beat the compute default for that session only. Setting `spark.executor.memory` with `spark.conf.set` in a running notebook changes nothing, because the executors already exist.',
    },
    {
      id: 'concept-shuffle-partitions',
      type: 'concept',
      title: 'spark.sql.shuffle.partitions',
      body: '`spark.sql.shuffle.partitions` sets how many partitions the data is split into **after a shuffle**, which is how many tasks the next stage runs. The default is **200** on classic compute; **`auto`** on serverless.\n\nToo **few** → each partition is huge → spill, slow stragglers, executor OOM. Too **many** → thousands of tiny tasks whose scheduling overhead outweighs the work. Aim for partitions of a few hundred MB at most, and at least as many partitions as cores.\n\nOn classic compute, **`auto`** turns on Databricks’ auto-optimized shuffle, which picks the count from the data.',
      takeaways: [
        'Post-shuffle partition count = tasks in the next stage.',
        'Default 200 partitions (classic), `auto` (serverless).',
        'Too few partitions = spill; too many = overhead.',
      ],
    },
    {
      id: 'concept-default-parallelism',
      type: 'concept',
      title: 'spark.default.parallelism',
      body: 'The exam lists this parameter next to `spark.sql.shuffle.partitions`, and the two are easy to confuse. **`spark.default.parallelism`** is the default number of partitions for **RDD** operations (`parallelize`, `reduceByKey` on an RDD). That number defaults to the total number of executor cores.\n\n`spark.default.parallelism` does **not** affect DataFrame or SQL shuffles; those use `spark.sql.shuffle.partitions`. RDDs are the legacy low-level API, unavailable on serverless and standard access mode, so this knob rarely matters in modern Databricks code.',
      takeaways: [
        '`default.parallelism` → RDD operations; default = total cores.',
        '`sql.shuffle.partitions` → DataFrame/SQL shuffles.',
      ],
    },
    {
      id: 'concept-memory',
      type: 'concept',
      title: 'spark.executor.memory & spark.driver.memory',
      body: '**Executor memory** is where tasks hold their working data: shuffles, joins, aggregations, cached data. Undersized or overloaded executor memory shows up as spill and executor out-of-memory (OOM) errors.\n\n**Driver memory** is the coordinator’s budget. Driver memory becomes the bottleneck only when data is pulled *to* the driver: `collect()`, a big `toPandas()`, or broadcasting a table that is too large.\n\nOn Databricks, executor and driver memory both come from the **instance type** you choose. To change memory, pick a different node type (for example memory-optimized) at compute level, never from a running notebook.',
      takeaways: [
        'Executor memory serves the distributed work.',
        'Driver memory serves coordination, and `collect()` misuse.',
        'Fix the access pattern before buying memory.',
      ],
    },
    {
      id: 'concept-broadcast',
      type: 'concept',
      title: 'spark.sql.autoBroadcastJoinThreshold',
      body: 'When the planner estimates that one side of a join is **smaller than `spark.sql.autoBroadcastJoinThreshold`** (default **10 MB**), it **broadcasts** that side. A full copy goes to every executor, so the large side is joined where it sits and never shuffles.\n\nRaising the threshold lets bigger dimension tables skip the shuffle. Raising the threshold too far broadcasts something huge and blows up executor or driver memory. A value of `-1` disables automatic broadcasting. To force one join regardless of the threshold, use a hint: `broadcast(dim_df)` in PySpark or `/*+ BROADCAST(d) */` in SQL.',
      takeaways: [
        'Table below the threshold → broadcast join, no shuffle of the big side.',
        'Default 10 MB; `-1` disables automatic broadcasting; hints force a broadcast per join.',
        'Threshold too high → broadcasting a big table → OOM.',
      ],
    },
    {
      id: 'concept-aqe',
      type: 'concept',
      title: 'Adaptive Query Execution: tuning at runtime',
      body: 'Catalyst plans a query *before* it runs, from estimates. **Adaptive Query Execution (AQE)** re-plans it *while* it runs. At every shuffle boundary, once the previous stage finishes, AQE reads the **actual** shuffle output sizes and adjusts the rest of the plan.\n\nAQE is **on by default** on Databricks. So the knobs above are starting points that AQE refines, not final answers. AQE now does much former hand-tuning (partition counts, join strategy, skew) by itself.',
      takeaways: [
        'Catalyst = plan from estimates; AQE = re-plan from real sizes.',
        'AQE re-optimizes at each shuffle (stage) boundary.',
        'AQE is on by default on Databricks.',
      ],
    },
    {
      id: 'diagram-aqe',
      type: 'diagram',
      title: 'Static plan vs adaptive plan',
      spec: {
        kind: 'compare',
        left: {
          label: 'Without AQE',
          sublabel: 'decided before running',
          tone: 'neutral',
          items: [
            'Partition count = the fixed config value',
            'Join strategy from size *estimates*',
            'A skewed partition stays one giant task',
          ],
        },
        right: {
          label: 'With AQE (default)',
          sublabel: 'adjusted after each shuffle',
          tone: 'good',
          items: [
            'Small post-shuffle partitions **coalesced**',
            'Sort-merge join **switched to broadcast** if a side turns out small',
            'Skewed join partitions **split** into several tasks',
          ],
        },
      },
      caption: 'AQE also detects empty results and skips the work that depends on them.',
    },
    {
      id: 'concept-aqe-features',
      type: 'concept',
      title: 'AQE’s features, with Databricks’ numbers',
      body: '• **Coalesce partitions.** After a shuffle, AQE merges small partitions toward an advisory size (**64 MB**), so an over-high partition count costs little.\n• **Switch to broadcast at runtime.** If a join side’s *actual* size is under **30 MB** (`spark.databricks.adaptive.autoBroadcastJoinThreshold`), a planned sort-merge join becomes a broadcast hash join. The runtime switch catches tables the plan-time estimate (10 MB threshold) misjudged.\n• **Skew join handling.** A partition larger than **5×** the median partition size and over **256 MB** is split into smaller tasks, in sort-merge and shuffle-hash joins.\n• **Empty relations.** A join side that turns out empty short-circuits the work above it.',
      takeaways: [
        'Coalesce · runtime broadcast · skew split · empty-relation pruning.',
        'Skew handling covers **joins**; a skewed `groupBy` still needs care.',
      ],
    },
    {
      id: 'tf-aqe-broadcast',
      type: 'truefalse',
      statement:
        'On Databricks, a join against a dimension table whose actual size at runtime is 20 MB can be executed as a broadcast join even though `spark.sql.autoBroadcastJoinThreshold` is left at its 10 MB default.',
      answer: true,
      explanation:
        '`spark.sql.autoBroadcastJoinThreshold` (10 MB) is applied at planning time, using size estimates. **Adaptive Query Execution**, on by default, re-checks at runtime with actual sizes. If a side is under AQE’s own threshold, **30 MB** on Databricks, AQE switches the sort-merge join to a broadcast hash join.',
    },
    {
      id: 'concept-serverless-configs',
      type: 'concept',
      title: 'Serverless: most knobs are not yours',
      body: 'On **serverless compute** Databricks manages the cluster, so most Spark configs are not settable. The allowed list is short:\n\n• `spark.sql.shuffle.partitions` (default **`auto`**)\n• `spark.sql.session.timeZone`\n• `spark.sql.ansi.enabled` (default true)\n• `spark.sql.legacy.timeParserPolicy`\n• `spark.sql.files.maxPartitionBytes` (default 128 MB)\n• `spark.databricks.execution.timeout` (notebooks)\n\nMemory, the broadcast threshold and parallelism cannot be set. Tuning on serverless means better code and better data layout: filter early, broadcast hints, clustered tables.',
      takeaways: [
        'Serverless: only an allow-list of configs; memory is not one of them.',
        'On serverless, shuffle partitions default to `auto`.',
      ],
    },
    {
      id: 'concept-photon',
      type: 'concept',
      title: 'Photon: the knob that is a checkbox',
      body: '**Photon** is Databricks’ native vectorized query engine, written in C++. Photon runs supported SQL and DataFrame operators instead of the JVM-based Spark engine. Unsupported operators fall back to Spark automatically, with correct results.\n\nPhoton speeds up scans, joins, aggregations, shuffles and Delta/Parquet writes on large data. Photon does **not** speed up Python UDFs, RDD code, or queries that already finish in a couple of seconds. Photon is on by default on serverless and SQL warehouses. On classic compute Photon is a checkbox that bills DBUs at a higher rate, worth it when the job is SQL/DataFrame-heavy.',
      takeaways: [
        'Photon = vectorized C++ engine for SQL/DataFrame operators.',
        'Photon does not help UDFs or RDDs, and has a higher DBU rate on classic.',
      ],
    },
    {
      id: 'diagram-knobs',
      type: 'diagram',
      title: 'Which knob for which pain',
      spec: {
        kind: 'compare',
        left: {
          label: 'Symptom in the Spark UI',
          tone: 'bad',
          items: [
            'Every task spills; few, huge partitions',
            'Thousands of 50 ms tasks',
            'Executor OOM in wide stages',
            'Big-table join shuffles a small lookup table',
            'Driver OOM after `collect()` / `toPandas()`',
          ],
        },
        right: {
          label: 'First thing to change',
          tone: 'good',
          items: [
            'Raise `shuffle.partitions` (or `auto`)',
            'Lower `shuffle.partitions` (AQE usually coalesces)',
            'Partitions and skew first, then node memory',
            '`autoBroadcastJoinThreshold`, or a broadcast hint',
            'The code, not `driver.memory`',
          ],
        },
      },
      caption: 'Start from the metric, not from the config file.',
    },
    {
      id: 'concept-remeasure',
      type: 'concept',
      title: 'The golden rule: re-measure',
      body: 'Tuning is an experiment: **baseline → change one parameter → re-run on comparable data → compare**. Change two knobs at once and the result can’t be attributed; skip the re-measure and there’s no evidence the change helped.\n\nCompare the same two things before and after. First, total runtime, from the job’s run history. Second, the stage metrics that pointed at the knob: shuffle size, spill or task-time spread in the Spark UI, or operator times in the query profile. A change without a measured win gets reverted.',
      takeaways: [
        'One change at a time, on comparable data.',
        'Compare runtime and the stage metric you targeted.',
        'No measured win → revert.',
      ],
    },
    {
      id: 'mistake-cargo-cult',
      type: 'mistake',
      title: 'Cargo-cult configs',
      myth: '“Our last project set shuffle.partitions to 2000 and it flew. Put that in every job’s config.”',
      reality:
        'That value fit *that* job’s data volume. On a small job, 2000 partitions is pure scheduling overhead; on a bigger job, 2000 may still be too few. With AQE coalescing and `auto` available, a hard-coded value often does worse than the default. Tune per workload, keep the evidence.',
    },
    {
      id: 'mcq-tuning',
      type: 'mcq',
      question:
        'A join between a large fact table and a 40 MB dimension table shuffles both sides (the Spark UI shows shuffle write on both). The team wants the dimension broadcast instead. Which change targets this directly?',
      options: [
        { id: 'a', text: 'Raise spark.sql.autoBroadcastJoinThreshold above 40 MB, or wrap the dimension in broadcast().' },
        { id: 'b', text: 'Raise spark.driver.memory so the shuffle completes faster.' },
        { id: 'c', text: 'Set spark.sql.shuffle.partitions to 2000 so each shuffled partition is smaller.' },
        { id: 'd', text: 'Lower spark.executor.memory to force earlier spilling.' },
      ],
      correct: ['a'],
      optionFeedback: {
        a: '40 MB exceeds both the 10 MB plan-time threshold and AQE’s 30 MB runtime threshold. Raise the threshold or force it with a hint and the fact side no longer shuffles.',
        b: 'Driver memory does not affect how executors shuffle data.',
        c: 'More partitions reshape the shuffle; the goal was to eliminate the shuffle.',
        d: 'Deliberately causing spill only slows the job.',
      },
      explanation:
        '`spark.sql.autoBroadcastJoinThreshold` decides whether a join broadcasts the small side instead of shuffling both. A 40 MB table is above the 10 MB default (and above AQE’s 30 MB runtime threshold), so both sides shuffle. Raising the threshold above the table’s size, or a `broadcast()` hint, removes the shuffle of the large table.',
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
        a: 'Serverless manages executors itself. Memory is not settable, and on classic compute it can’t be changed from a running session either.',
        b: 'The broadcast threshold is not on the serverless allow-list. Use a broadcast hint on the join instead.',
        c: 'Shuffle partitions is on the serverless allow-list, with a default of `auto`.',
        d: 'Default parallelism is an RDD-era setting. RDDs are not supported on serverless, and the config is not settable.',
      },
      explanation:
        'Serverless compute supports only a short allow-list of Spark configs: `spark.sql.shuffle.partitions` (default `auto`), the session time zone, ANSI mode, the legacy time-parser policy, `spark.sql.files.maxPartitionBytes`, and the notebook execution timeout. Memory, broadcast threshold and default parallelism are managed by Databricks.',
      examObjective:
        'Understand the basic tuning parameters (spark.sql.shuffle.partitions:, spark.default.parallelism, spark.executor/driver.memory, spark.sql.autoBroadcastJoinThreshold) and re-measure the performance.',
    },
    {
      id: 'flash-knobs',
      type: 'flashcard',
      front: 'Name the four associate-level tuning parameters and what each controls.',
      back: '`sql.shuffle.partitions`: partitions after a DataFrame/SQL shuffle (default 200; `auto` on serverless) · `default.parallelism`: partitions for RDD operations (default = total cores) · `executor/driver.memory`: memory per process · `autoBroadcastJoinThreshold`: max size to auto-broadcast in a join (10 MB).',
    },
    {
      id: 'recap',
      type: 'recap',
      title: 'You now tune with evidence',
      points: [
        '`spark.conf.set` / `SET` = this session; compute Spark config = everyone, at start.',
        '`shuffle.partitions` sets post-shuffle granularity; `default.parallelism` is its RDD counterpart.',
        'Executor memory serves tasks; driver OOM usually means data pulled to the driver.',
        'The broadcast threshold (10 MB) decides whether a small-table join shuffles.',
        'AQE (on by default) coalesces partitions, switches to broadcast for a join side under 30 MB, splits skewed joins.',
        'Serverless allows only a few configs; shuffle partitions defaults to `auto`.',
        'Golden rule: baseline, one change, re-measure, keep or revert.',
      ],
      closing: 'One more performance lever before monitoring: **caching**, and the two very different things Databricks means by it.',
    },
  ],
}
