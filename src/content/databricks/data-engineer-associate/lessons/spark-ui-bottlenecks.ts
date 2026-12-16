import type { Lesson } from '@/types/content'

/**
 * Lesson: reading the Spark UI — skew, shuffle, spill — and the query profile
 * where there is no Spark UI (serverless, SQL warehouses).
 * Maps to exam Section 6 (identify common performance bottlenecks such as data
 * skew, shuffling, and disk spilling by interpreting stage-level metrics in
 * the Spark UI). Covers sample question 1.
 *
 * Builds on `how-spark-runs` (driver/executors, partitions, shuffle, job →
 * stage → task). v2 adds the UI tour, the summary-metrics table, spill
 * (memory) vs spill (disk), and the query profile.
 */
export const sparkUiBottlenecksLesson: Lesson = {
  id: 'spark-ui-bottlenecks',
  title: 'Reading the Spark UI: skew, shuffle & spill',
  summary:
    'Where the Spark UI lives, which tab answers which question, the stage metrics that expose skew, shuffle and spill, and the query profile you use when there is no Spark UI.',
  status: 'complete',
  cards: [
    {
      id: 'hook',
      type: 'scenario',
      eyebrow: 'Why this matters',
      title: 'One task is holding everyone hostage',
      body: 'A batch job’s runtime **doubled** after a new data source was onboarded. In the Spark UI, the longest stage tells the story: most tasks finish in under 30 seconds, but **one task runs for 10 minutes**. Min and median shuffle read are ~400 MB; **max is over 5 GB**.\n\nThe cluster isn’t slow. One task got 12× more data than its peers, and the whole stage waits for it.',
      atWork:
        'This pattern (max far above median in the task metrics) is both the official sample exam question and the most common real-world Spark diagnosis.',
    },
    {
      id: 'concept-where-ui',
      type: 'concept',
      title: 'Where the Spark UI lives',
      body: 'The **Spark UI** is the web interface Spark serves for every running application. The Spark UI records every job, stage and task from *how Spark runs your code*, with timings and data volumes.\n\nOn Databricks classic compute you reach the Spark UI three ways:\n\n• the **Spark UI** tab on the compute’s page;\n• the **Spark Jobs** link under a notebook cell that triggered work;\n• the **Spark UI** link on a job task run that used classic compute.\n\n**Serverless compute has no Spark UI.** Serverless notebooks, jobs and pipelines, and SQL warehouses, expose the **query profile** instead (later in this lesson).',
      takeaways: [
        'Classic compute: Spark UI tab, cell “Spark Jobs” link, or job task run.',
        'Serverless and SQL warehouses: no Spark UI → **query profile**.',
      ],
    },
    {
      id: 'concept-ui-tabs',
      type: 'concept',
      title: 'Which tab answers which question',
      body: '• **Jobs**: one row per action, with duration and its stages. Start here to find the slow job.\n• **Stages**: every stage with task counts, input, **shuffle read/write** and **spill**. Click a stage for its detail page.\n• **Storage**: DataFrames and tables you cached, with size in memory and on disk.\n• **Environment**: the Spark config values *in effect*. Check here that a setting you changed took.\n• **Executors**: per executor (and the driver): cores, memory used, GC time, failed tasks, shuffle totals.\n• **SQL / DataFrame**: each query’s plan as a graph with row counts, including the join strategy AQE finally chose.\n• **Structured Streaming**: appears only while a stream runs.',
      takeaways: [
        'Slow job → **Jobs** → **Stages** → stage detail.',
        'Is my config applied? → **Environment**.',
        'Is my cache there? → **Storage**.',
      ],
    },
    {
      id: 'diagram-drilldown',
      type: 'diagram',
      title: 'Drilling down to the cause',
      spec: {
        kind: 'flow',
        steps: [
          { label: 'Jobs tab', sublabel: 'which action was slow?', tone: 'brand' },
          { label: 'Stages tab', sublabel: 'which stage dominates?', tone: 'accent' },
          { label: 'Stage detail', sublabel: 'Summary Metrics: min … max', tone: 'warn' },
          { label: 'Tasks list', sublabel: 'the outlier task and its executor', tone: 'bad' },
        ],
        arrows: ['open job', 'open stage', 'sort by duration'],
      },
      caption:
        'The exam’s stage-level questions all live on the stage detail page: the **Summary Metrics** table.',
    },
    {
      id: 'concept-stage-page',
      type: 'concept',
      title: 'The Summary Metrics table',
      body: 'A stage’s detail page summarizes all its tasks as **Min / 25th percentile / Median / 75th percentile / Max** for each metric. The metrics are **duration**, **GC time**, **shuffle read** and **shuffle write** (size and records), **spill (memory)**, **spill (disk)** and **peak execution memory**.\n\nRead the table across a row. In a healthy stage, values grow gently from min to max. **Max far above the 75th percentile** means a few tasks do much more than the rest. Databricks’ own rule of thumb: if Max duration exceeds the 75th percentile by **50% or more**, the stage might have skew.',
      takeaways: [
        'Every task metric shown as min / 25th / median / 75th / max.',
        'Even spread = uniform work. Max ≫ 75th percentile = **skew**.',
      ],
    },
    {
      id: 'example-summary-metrics',
      type: 'example',
      title: 'Reading two stages',
      intro: 'Two stages from the same job, as their Summary Metrics rows would read:',
      code: {
        language: 'text',
        content:
          'Stage 4 (join)       Min     25th    Median  75th    Max\nDuration             12 s    18 s    21 s    25 s    10.4 min\nShuffle Read Size    380 MB  395 MB  400 MB  410 MB  5.2 GB\nSpill (disk)         0       0       0       0       3.1 GB\n\nStage 7 (aggregate)  Min     25th    Median  75th    Max\nDuration             3.8 min 4.0 min 4.1 min 4.3 min 4.6 min\nShuffle Read Size    2.0 GB  2.1 GB  2.1 GB  2.2 GB  2.3 GB\nSpill (disk)         1.2 GB  1.3 GB  1.3 GB  1.4 GB  1.5 GB',
      },
      explanation:
        '**Stage 4** is skew: one task holds 13× the median data and is the only one spilling. **Stage 7** is not skewed, but every task is too big: ~2 GB of shuffle input each, all spilling. Stage 4 needs the *uneven* split fixed; stage 7 needs *more partitions*.',
    },
    {
      id: 'concept-shuffle',
      type: 'concept',
      title: 'Shuffle: seeing the expensive step',
      body: 'A **shuffle** is the data movement every wide transformation (join, groupBy, distinct, orderBy) needs. Each task writes its rows grouped by key, and the next stage’s tasks fetch them over the network. Every shuffle creates a stage boundary.\n\nIn the UI, a stage’s **Shuffle Write** is what it handed on; the next stage’s **Shuffle Read** is what it pulled in. Gigabytes of shuffle on a job with small output mean too much data is traveling. The fixes shrink or avoid the shuffle: filter and select columns *before* the join or aggregation, and **broadcast** a small table so the big side never moves.',
      takeaways: [
        'Shuffle Write (sending stage) → Shuffle Read (receiving stage).',
        'Cost = disk + network + serialization of the moved rows.',
        'Fix by moving less: filter early, prune columns, broadcast small tables.',
      ],
    },
    {
      id: 'concept-skew',
      type: 'concept',
      title: 'Skew: when one key is a whale',
      body: 'After a shuffle, all rows with the same key go to the same task. If one key holds vastly more rows (one huge customer, `country = \'US\'`, or a pile of `NULL` keys), its task gets vastly more data. This imbalance is **data skew**.\n\nThe signature: **min, 25th and median look normal; max is enormous**, in both duration and shuffle read. The fixes split the whale. **Adaptive Query Execution (AQE)** is Spark’s runtime re-optimizer, on by default on Databricks. AQE detects oversized join partitions and splits them automatically. **Salting** is the manual fallback: add a random suffix to the hot key so it spreads over several tasks.',
      takeaways: [
        'Skew = a few tasks get most of the data.',
        'Signature: max ≫ median in duration and shuffle read.',
        'Fixes: AQE skew-join handling first; salting by hand if needed.',
      ],
    },
    {
      id: 'tf-uniform',
      type: 'truefalse',
      statement:
        'A stage in which every task takes about four minutes and the Summary Metrics show Min ≈ Median ≈ Max is suffering from data skew.',
      answer: false,
      explanation:
        'Skew means **uneven** work: a few tasks far above the rest (Max ≫ median or 75th percentile). When every task is equally slow, the data is spread evenly but each partition is large or the work is heavy. The usual fix is more partitions, or less data per task, not skew handling.',
    },
    {
      id: 'concept-spill',
      type: 'concept',
      title: 'Spill: when execution memory runs out',
      body: 'Each executor reserves **execution memory** for shuffles, joins, sorts and aggregations. When a task’s working set doesn’t fit, Spark **spills**: it writes part of the working set to local disk and reads that part back later, sometimes repeatedly. The task still succeeds, slowly.\n\nSpill is a symptom. The causes, most likely first: partitions too large (too few of them), skew concentrating data in one task, then truly undersized executor memory.',
      takeaways: [
        'Spill = disk I/O standing in for missing execution memory.',
        'Usually too-large partitions or skew, not “not enough RAM”.',
        'Fix the partitioning first; buy memory last.',
      ],
    },
    {
      id: 'concept-spill-metrics',
      type: 'concept',
      title: 'Spill (memory) vs spill (disk)',
      body: 'The UI shows spill twice, and both numbers describe **the same spilled data**:\n\n• **Spill (memory)**: the size of that data in its *deserialized* form, as it was in memory before being spilled.\n• **Spill (disk)**: the size of the same data in its *serialized*, compressed form on disk.\n\nSo Spill (memory) is normally the larger number. Neither means “stayed in memory, so fine”: any non-zero spill means data was written to disk and read back.',
      takeaways: [
        'Memory = deserialized size; disk = serialized size of the same data.',
        'Non-zero spill of either kind = the task overflowed to disk.',
      ],
    },
    {
      id: 'mistake-spill-memory',
      type: 'mistake',
      title: '“Spill (memory) means it stayed in memory”',
      myth: '“Spill (memory) is 8 GB but Spill (disk) is only 1 GB, so most of the data was kept in RAM and the stage is mostly fine.”',
      reality:
        'Both figures measure the **same** spilled data: 8 GB as it looked in memory, 1 GB once serialized and compressed on disk. All of the spilled data went to disk and came back. The stage needs smaller partitions or a skew fix. The ratio between the two numbers only measures compression.',
    },
    {
      id: 'concept-query-profile',
      type: 'concept',
      title: 'No Spark UI? The query profile',
      body: 'On **serverless compute** and **SQL warehouses** the diagnostic tool is the **query profile**: a graph of the query’s operators (scan, filter, join, aggregate, exchange). Each operator shows **time spent, rows in and out, and peak memory**. Scans also show **bytes read and the share of files pruned**.\n\nOpen the query profile from **Query History** (“See query profile”), from a serverless notebook cell (“See performance”), or from a pipeline or job run. The questions match the Spark UI: which operator dominates, did the scan prune files, did a join explode rows. A query answered from the result cache has no profile, because nothing ran.',
      takeaways: [
        'Serverless and SQL warehouses → query profile, not Spark UI.',
        'Look for the dominant operator, poor file pruning, row explosions.',
      ],
    },
    {
      id: 'tf-serverless',
      type: 'truefalse',
      statement:
        'A data engineer running a slow query in a serverless notebook should open the Spark UI’s Stages tab to check for skew.',
      answer: false,
      explanation:
        'Serverless compute does not expose the Spark UI; the Spark UI exists only on classic compute. For serverless notebooks, jobs and pipelines, and for SQL warehouses, use the **query profile**, which shows each operator’s time, rows, memory and file pruning.',
    },
    {
      id: 'diagram-triage',
      type: 'diagram',
      title: 'Stage-level triage',
      spec: {
        kind: 'flow',
        steps: [
          { label: 'Job slow', sublabel: 'find the longest stage', tone: 'bad' },
          { label: 'Summary Metrics', sublabel: 'min / median / 75th / max', tone: 'warn' },
          { label: 'Max ≫ the rest?', sublabel: 'skew → AQE skew join, salting', tone: 'accent' },
          { label: 'All tasks heavy?', sublabel: 'big shuffle / spill → more partitions, move less', tone: 'good' },
        ],
        arrows: ['open stage', 'uneven', 'even'],
      },
      caption:
        'The Summary Metrics table is the most diagnostic table in the Spark UI: its shape tells skew apart from oversized partitions.',
    },
    {
      id: 'mistake-moreexecutors',
      type: 'mistake',
      title: '“Scale it up”',
      myth: '“A task is slow, so add more executors and it will finish faster.”',
      reality:
        'A skewed task is **one task** on **one core**, however many executors exist. The new executors sit idle while the whale task grinds on: you pay more to wait the same. Skew is fixed by **splitting the data** (AQE skew handling, salting), never by adding machines.',
    },
    {
      id: 'mcq-skew',
      type: 'mcq',
      question:
        'A data engineer notices a batch job’s duration has doubled after a new data source was onboarded. In the Spark UI, the longest stage shows most tasks finishing in under 30 seconds, but one task takes over 10 minutes. The stage’s task summary shows Min/Median shuffle read near 400 MB while Max shuffle read exceeds 5 GB. Which solution reduces the job runtime?',
      options: [
        { id: 'a', text: 'Increase cluster size to add more executors so the slow task finishes faster.' },
        { id: 'b', text: 'Confirm adaptive query execution with skew join handling is active to automatically split the oversized partition at runtime.' },
        { id: 'c', text: 'Reduce spark.sql.shuffle.partitions to coalesce more work into fewer tasks.' },
        { id: 'd', text: 'Manually repartition the dataset using a salt key before the join to distribute skewed keys evenly.' },
      ],
      correct: ['b'],
      optionFeedback: {
        a: 'The slow work is one task on one core. Extra executors sit idle while it runs.',
        b: 'Max ≫ median is skew. AQE’s skew-join handling splits the oversized partition at runtime, and it is the built-in fix to confirm first.',
        c: 'Fewer partitions make each partition *bigger*, so the whale task gets worse.',
        d: 'Salting works, but it is the manual fallback when AQE’s automatic handling isn’t enough, not the first move.',
      },
      explanation:
        'Normal min/median with a huge max in duration and shuffle read is the signature of **data skew**: one key’s rows all landed in one task. Spark’s **Adaptive Query Execution** detects oversized join partitions at runtime and splits them. AQE is on by default on Databricks, so confirm it is active before hand-writing salt keys. More executors cannot speed up a single task, and fewer shuffle partitions make the oversized partition even bigger.',
      examObjective:
        'Identify common performance bottlenecks such as data skew, shuffling, and disk spilling by interpreting stage-level metrics in the Spark UI.',
    },
    {
      id: 'mcq-spill',
      type: 'mcq',
      question:
        'On classic compute, an aggregation stage has 20 tasks. Its Summary Metrics show every task with about 3 GB of shuffle read, durations between 6 and 7 minutes, and Spill (disk) between 1.5 and 1.8 GB. The notebook earlier ran `spark.conf.set("spark.sql.shuffle.partitions", "20")`. What is the most likely fix?',
      options: [
        { id: 'a', text: 'Salt the grouping key, because the stage is skewed.' },
        { id: 'b', text: 'Raise the number of shuffle partitions (or set it back to `auto`) so each task processes far less data.' },
        { id: 'c', text: 'Increase `spark.driver.memory`.' },
        { id: 'd', text: 'Cache the input DataFrame before the aggregation.' },
      ],
      correct: ['b'],
      optionFeedback: {
        a: 'There is no skew: every task carries about the same ~3 GB. Salting fixes unevenness, not uniform overload.',
        b: 'Twenty partitions of ~3 GB each are far too large to fit in execution memory, so every task spills. More, smaller partitions remove the spill.',
        c: 'The spill happens in executor tasks. The driver only coordinates.',
        d: 'Caching the input does not change how much data each post-shuffle task must aggregate.',
      },
      explanation:
        'Uniform metrics with spill in **every** task mean partitions are too big, not skewed. `spark.sql.shuffle.partitions` sets how many partitions a shuffle produces. At 20 partitions, each holds ~3 GB and overflows execution memory to disk. Raising the setting, or using `auto` so Databricks sizes partitions, gives each task a working set that fits in memory.',
      examObjective:
        'Identify common performance bottlenecks such as data skew, shuffling, and disk spilling by interpreting stage-level metrics in the Spark UI.',
    },
    {
      id: 'flash-signatures',
      type: 'flashcard',
      front: 'In stage metrics, what do (1) max ≫ median, (2) huge shuffle read/write, (3) spill bytes each indicate?',
      back: '(1) **Data skew** · (2) an expensive **shuffle**: too much data moving between stages · (3) **memory pressure**: partitions too big, or skewed.',
    },
    {
      id: 'flash-tabs',
      type: 'flashcard',
      front: 'Which Spark UI tab shows (1) the config values in effect, (2) cached data, (3) per-stage spill and shuffle?',
      back: '(1) **Environment** · (2) **Storage** · (3) **Stages** (and the stage detail page’s Summary Metrics).',
    },
    {
      id: 'recap',
      type: 'recap',
      title: 'You can now read a slow job’s vital signs',
      points: [
        'Spark UI on classic compute; **query profile** on serverless and SQL warehouses.',
        'Jobs → Stages → stage detail; Environment for config, Storage for caches, Executors per node.',
        'Summary Metrics: min / 25th / median / 75th / max for every task metric.',
        '**Skew**: max ≫ the rest; fix with AQE skew join first, salting second.',
        '**Shuffle**: big Shuffle Read/Write; fix by moving less data (filter early, broadcast).',
        '**Spill**: memory and disk figures describe the same overflow; fix partition size first.',
        'More executors never speed up a single slow task.',
      ],
      closing: 'Diagnosis done. Next: the tuning knobs themselves, and the runtime optimizer that turns many of them for you.',
    },
  ],
}
