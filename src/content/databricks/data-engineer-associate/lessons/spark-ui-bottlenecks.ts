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
      title: 'One slow task makes the whole stage wait',
      body: 'A batch job’s runtime **doubled** after a new data source was onboarded. In the Spark UI, the longest stage shows most tasks finishing in under 30 seconds, but **one task runs for 10 minutes**. The amount of shuffled data each task reads (its *shuffle read*) is about 400 MB for the smallest and the median task. The **largest is over 5 GB**.\n\nThe slow task got about 12 times more data than a typical task. The stage is not finished until its slowest task is, so the whole job waits.',
      atWork:
        'The official sample exam question describes this pattern: in the task metrics, the maximum is far above the median. This lesson shows how to find the pattern and what it means.',
    },
    {
      id: 'concept-where-ui',
      type: 'concept',
      title: 'Where the Spark UI lives',
      body: 'The **Spark UI** is the web interface of a Spark application, and it lists every job, stage and task with timings and data volumes.\n\nOn Databricks classic compute you reach the Spark UI three ways:\n\n• the **Spark UI** tab on the compute’s page;\n• the **Spark Jobs** link under a notebook cell that triggered work;\n• the **Spark UI** link on a job task run that used classic compute.\n\n**Serverless compute and SQL warehouses have no Spark UI.** They offer the **query profile** instead, which is covered later in this lesson.',
      takeaways: [
        'Classic compute: open the Spark UI from the compute page, a notebook cell, or a job task run.',
        'Serverless compute and SQL warehouses: no Spark UI; use the **query profile**.',
      ],
    },
    {
      id: 'concept-ui-tabs',
      type: 'concept',
      title: 'Which tab answers which question',
      body: '• **Jobs**: every Spark job with its duration and stages. Start here to find the slow job.\n• **Stages**: every stage with its task count, input, **shuffle read/write** and **spill** (data written to disk because memory ran out). Click a stage for its detail page.\n• **Storage**: DataFrames and tables you cached, with their size in memory and on disk.\n• **Environment**: the Spark configuration the compute **started** with. Changes made later with `spark.conf.set` do not appear here.\n• **Executors**: one row per executor, plus the driver, with cores, memory used, garbage-collection (GC) time, failed tasks and shuffle totals.\n• **SQL / DataFrame**: each query’s plan as a graph, with row counts and the join strategy that was used.\n• **Structured Streaming**: appears only when the application runs a stream.',
      takeaways: [
        'To find a slow step: **Jobs**, then **Stages**, then the stage’s detail page.',
        'To see the configuration the compute started with: **Environment**.',
        'To see whether a DataFrame or table is cached: **Storage**.',
      ],
    },
    {
      id: 'diagram-drilldown',
      type: 'diagram',
      title: 'From slow job to slow task',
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
        'Exam questions about stage-level metrics use the numbers in the **Summary Metrics** table on the stage detail page.',
    },
    {
      id: 'concept-stage-page',
      type: 'concept',
      title: 'The Summary Metrics table',
      body: 'A stage’s detail page summarizes all its tasks in one table. Each row is a metric, and the columns are **Min, 25th percentile, Median, 75th percentile and Max**. The metrics include **duration**, **GC time** (time the JVM spends freeing memory), **shuffle read** and **shuffle write**, **spill (memory)**, **spill (disk)** and **peak execution memory**.\n\nRead the table across a row. In a healthy stage, values grow gently from Min to Max. A **Max far above the 75th percentile** means a few tasks do much more work than the rest, which is called **skew**. Databricks’ rule of thumb: if the Max duration exceeds the 75th percentile by **50% or more**, the stage might have skew.',
      takeaways: [
        'Similar values from Min to Max mean the work is spread evenly.',
        'Max far above the 75th percentile points to **skew**.',
      ],
    },
    {
      id: 'example-summary-metrics',
      type: 'example',
      title: 'Reading two stages',
      intro: 'Two stages from the same job, with three rows from each Summary Metrics table:',
      code: {
        language: 'text',
        content:
          'Stage 4 (join)       Min     25th    Median  75th    Max\nDuration             12 s    18 s    21 s    25 s    10.4 min\nShuffle Read Size    380 MB  395 MB  400 MB  410 MB  5.2 GB\nSpill (disk)         0       0       0       0       3.1 GB\n\nStage 7 (aggregate)  Min     25th    Median  75th    Max\nDuration             3.8 min 4.0 min 4.1 min 4.3 min 4.6 min\nShuffle Read Size    2.0 GB  2.1 GB  2.1 GB  2.2 GB  2.3 GB\nSpill (disk)         1.2 GB  1.3 GB  1.3 GB  1.4 GB  1.5 GB',
      },
      explanation:
        '**Stage 4 is skewed.** The largest task reads 13 times the median amount of data, while at least 75% of the tasks do not spill at all. The fix is to split the oversized partition.\n\n**Stage 7 is not skewed**, but every task is too big. Each task reads about 2 GB of shuffled data, and every task spills. The fix is **more partitions**, so that each task gets less data.',
    },
    {
      id: 'concept-shuffle',
      type: 'concept',
      title: 'Shuffle: how the cost shows up in the UI',
      body: 'A **shuffle** is the data movement that every wide transformation (`groupBy`, `distinct`, `orderBy` and most joins) needs. Each task writes its rows grouped by key, and the tasks of the next stage fetch those rows over the network.\n\nIn the UI, a stage’s **Shuffle Write** is the data the stage wrote for the next stage. A stage’s **Shuffle Read** is the data it fetched from an earlier stage. Many gigabytes of shuffle in a job with a small output often mean that more data is moved than the result needs.\n\nTo reduce the shuffle, filter rows and select columns *before* the join or aggregation. In a join with a small table, **broadcast** the small table: every executor gets a full copy, so the large table is not shuffled.',
      takeaways: [
        'Shuffle Write belongs to the sending stage, Shuffle Read to the receiving stage.',
        'Shuffled rows cost disk, network and serialization.',
        'Move less data: filter early, select only needed columns, broadcast small tables.',
      ],
    },
    {
      id: 'concept-skew',
      type: 'concept',
      title: 'Skew: one key has far more rows than the others',
      body: 'After a shuffle, all rows with the same key go to the same task. If one key has far more rows than the others (one huge customer, or many `NULL` keys), its task gets far more data. This imbalance is **data skew**.\n\nIn the metrics, **Min and Median look normal, while Max is very large**, in both duration and shuffle read. The fix is to split the oversized partition:\n\n• **Adaptive Query Execution (AQE)** is the Spark feature that adjusts a query’s plan while the query runs. AQE splits oversized **join** partitions automatically, and is on by default on Databricks. The next lesson covers AQE in detail.\n• **Salting** is the manual alternative: add a random suffix to the skewed key, so its rows spread over several tasks. In a join, the matching rows of the other table must be repeated once per suffix, so that the keys still match.',
      takeaways: [
        'Skew: a few tasks get most of the data.',
        'In the metrics: Max far above Median in duration and shuffle read.',
        'Fix: AQE skew-join handling first, salting by hand if AQE is not enough.',
      ],
    },
    {
      id: 'tf-uniform',
      type: 'truefalse',
      statement:
        'A stage in which every task takes about four minutes, with nearly the same Min, Median and Max in the Summary Metrics, is suffering from data skew.',
      answer: false,
      explanation:
        'Skew means **uneven** work: a few tasks take far longer than the rest, so Max is far above the median and the 75th percentile. When every task is equally slow, the data is spread evenly, but each partition is large or the work is heavy. The usual fix is more partitions or less data, not skew handling.',
    },
    {
      id: 'concept-spill',
      type: 'concept',
      title: 'Spill: when execution memory runs out',
      body: '**Execution memory** is the part of an executor’s memory used for shuffles, joins, sorts and aggregations. When the data a task is working on does not fit, Spark **spills**: it writes part of the data to local disk and reads that part back later. The task can still succeed, but the extra disk reads and writes make the task slower.\n\nCheck the possible causes in this order:\n\n• **Partitions are too large**, because there are too few of them.\n• **Skew** concentrates the data in one task.\n• **Executor memory is too small** for the work, even with well-sized partitions.',
      takeaways: [
        'Spill: data goes to local disk because execution memory is full.',
        'Look for too-large partitions and skew before adding memory.',
      ],
    },
    {
      id: 'concept-spill-metrics',
      type: 'concept',
      title: 'Spill (memory) vs spill (disk)',
      body: 'The UI shows spill as two numbers, and both describe **the same spilled data**:\n\n• **Spill (memory)**: the size of the data in its *deserialized* form, as it was in memory before it was spilled.\n• **Spill (disk)**: the size of the same data in its *serialized* form, as it was written to disk.\n\nSerialized data is more compact, so Spill (memory) is normally the larger number.',
      takeaways: [
        'Spill (memory) is the deserialized size; Spill (disk) is the serialized size.',
        'A non-zero value in either metric means the task wrote data to disk.',
      ],
    },
    {
      id: 'mistake-spill-memory',
      type: 'mistake',
      title: '“Spill (memory) means it stayed in memory”',
      myth: '“Spill (memory) is 8 GB but Spill (disk) is only 1 GB, so most of the data was kept in RAM and the stage is mostly fine.”',
      reality:
        'Both numbers measure the **same** spilled data: 8 GB as it was in memory, 1 GB after it was serialized for disk. All of that data was written to disk and read back. The stage needs smaller partitions or a skew fix. The gap between the two numbers only shows how much more compact the data is on disk.',
    },
    {
      id: 'concept-query-profile',
      type: 'concept',
      title: 'The query profile: for serverless and SQL warehouses',
      body: 'On **serverless compute** and **SQL warehouses**, the diagnostic tool is the **query profile**: a graph of the query’s operators, such as scan, filter, join and aggregate. The profile shows **time spent, rows and peak memory** per operator. For scans, the profile also shows **how many files were read and how many were pruned** (skipped without being read).\n\nOpen the query profile from **Query History**, from a serverless notebook cell (“See performance”), or from a job or pipeline run.\n\nLook for three things: the operator that takes the most time, a scan that prunes few files, and a join that returns far more rows than it received. A query answered from the result cache (the saved result of an identical earlier query) has no profile, because nothing was executed.',
      takeaways: [
        'Serverless compute and SQL warehouses: use the query profile, not the Spark UI.',
        'Look for the slowest operator, poor file pruning, and joins that multiply rows.',
      ],
    },
    {
      id: 'tf-serverless',
      type: 'truefalse',
      statement:
        'A data engineer running a slow query in a serverless notebook should open the Spark UI’s Stages tab to check for skew.',
      answer: false,
      explanation:
        'Serverless compute has no Spark UI; the Spark UI is available only on classic compute. For serverless notebooks, jobs and pipelines, and for SQL warehouses, use the **query profile**, which shows each operator’s time, rows and memory, and how many files a scan skipped.',
    },
    {
      id: 'diagram-triage',
      type: 'diagram',
      title: 'Telling skew from oversized partitions',
      spec: {
        kind: 'flow',
        steps: [
          { label: 'Job slow', sublabel: 'find the longest stage', tone: 'bad' },
          { label: 'Summary Metrics', sublabel: 'min / median / 75th / max', tone: 'warn' },
          { label: 'Max far above the rest?', sublabel: 'skew: AQE skew join, then salting', tone: 'accent' },
          { label: 'All tasks heavy?', sublabel: 'large shuffle or spill: more partitions, less data', tone: 'good' },
        ],
        arrows: ['open stage', 'compare tasks', 'if not'],
      },
      caption:
        'One slow task and many slow tasks need different fixes, so compare Max with the other columns first.',
    },
    {
      id: 'mistake-moreexecutors',
      type: 'mistake',
      title: 'Adding executors to fix a skewed task',
      myth: '“A task is slow, so add more executors and it will finish faster.”',
      reality:
        'A skewed task is **one task** running on **one core**, however many executors exist. The extra executors sit idle while the task finishes, so the job costs more and takes just as long. The fix for skew is to **split the data**, with AQE skew handling or salting.',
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
        b: 'A Max far above the median is skew. AQE’s skew-join handling splits the oversized partition at runtime, and it is the built-in fix to confirm first.',
        c: 'Fewer partitions make each partition *bigger*, so the oversized task gets even more data.',
        d: 'Salting works, but it is the manual fallback when AQE’s automatic handling isn’t enough, not the first move.',
      },
      explanation:
        'A normal Min and Median with a very large Max, in both duration and shuffle read, is the sign of **data skew**: one task got far more data than the others. Spark’s **Adaptive Query Execution (AQE)** detects oversized join partitions at runtime and splits them. AQE is on by default on Databricks, so confirm it is active before adding salt keys by hand. More executors cannot speed up a single task, and fewer shuffle partitions make the oversized partition even bigger.',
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
        'When **every** task has similar metrics and every task spills, the partitions are too big; there is no skew. `spark.sql.shuffle.partitions` sets how many partitions a shuffle produces. With 20 partitions, each task reads about 3 GB, which does not fit in execution memory and spills to disk. Raising the setting, or using `auto` so that Databricks chooses the number, gives each task less data.',
      examObjective:
        'Identify common performance bottlenecks such as data skew, shuffling, and disk spilling by interpreting stage-level metrics in the Spark UI.',
    },
    {
      id: 'flash-signatures',
      type: 'flashcard',
      front: 'In stage metrics, what does each of these indicate: (1) Max far above Median, (2) very large shuffle read and write, (3) non-zero spill?',
      back: '(1) **Data skew**: one or a few tasks got far more data. (2) An expensive **shuffle**: much data moves between stages. (3) **Too little execution memory for the task’s data**: partitions are too big, or skewed.',
    },
    {
      id: 'flash-tabs',
      type: 'flashcard',
      front: 'Which Spark UI tab shows (1) the configuration the compute started with, (2) cached data, (3) spill and shuffle per stage?',
      back: '(1) **Environment**. (2) **Storage**. (3) **Stages**, with details in the Summary Metrics table on each stage’s page.',
    },
    {
      id: 'recap',
      type: 'recap',
      title: 'You can now find out why a Spark job is slow',
      points: [
        'Classic compute has the Spark UI. Serverless compute and SQL warehouses have the **query profile**.',
        'Find the slow job in Jobs and the slow stage in Stages, then open the stage’s detail page.',
        'Summary Metrics compares tasks by Min, 25th percentile, Median, 75th percentile and Max.',
        '**Skew**: Max is far above the rest. Use AQE skew-join handling first, salting second.',
        '**Shuffle**: large Shuffle Read and Write. Move less data: filter early, broadcast small tables.',
        '**Spill**: the memory and disk numbers describe the same data. Fix partition size and skew before adding memory.',
        'More executors do not speed up a single slow task.',
      ],
      closing: 'Next: the Spark settings that control partitions, memory and broadcasts, and how AQE adjusts the plan at runtime.',
    },
  ],
}
