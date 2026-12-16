import type { Lesson } from '@/types/content'

/**
 * Lesson: Structured Streaming — unbounded-table model, readStream/writeStream,
 * checkpoints, triggers, output modes, watermarks, and triggered vs continuous
 * pipelines.
 * Maps to exam Section 2 (batch, streaming, and incremental loading).
 *
 * Added in the v2 rebuild: Auto Loader, streaming tables and Lakeflow
 * pipelines are all Structured Streaming underneath, and the course used the
 * words checkpoint, trigger and micro-batch without ever teaching them.
 */
export const streamingBasicsLesson: Lesson = {
  id: 'streaming-basics',
  title: 'Structured Streaming in one lesson',
  summary:
    'The unbounded-table model, checkpoints, triggers, output modes and watermarks: the engine underneath Auto Loader and streaming tables.',
  status: 'complete',
  cards: [
    {
      id: 'hook',
      type: 'scenario',
      eyebrow: 'Why this matters',
      title: 'Reprocessing the whole table to add five minutes of data',
      body: 'A dashboard shows order counts per region. A batch job refreshes it every five minutes by re-reading the entire orders table. The table holds two billion rows and grows by a few thousand per refresh, so each refresh scans two billion rows to learn about three thousand new ones.\n\nA streaming query asks a different question each run: *what arrived since last time?* The query processes only the new rows and keeps a running result. Auto Loader, streaming tables and Lakeflow pipelines all work this way, because they all run on **Structured Streaming**.',
      atWork:
        'Checkpoints, triggers, and output modes show up in exam questions about Auto Loader and pipelines, not only in questions labeled “streaming”.',
    },
    {
      id: 'concept-unbounded',
      type: 'concept',
      title: 'A stream is a table that keeps growing',
      body: '**Structured Streaming** is Spark’s streaming engine. It uses the same DataFrame API and SQL as batch. Structured Streaming treats the stream as an **unbounded table** that only ever gets new rows appended. You write an ordinary query against that table, and Spark runs the query **incrementally**: each run processes only the rows that arrived since the last run, and updates the result.\n\nBy default Structured Streaming works in **micro-batches**: collect the new rows, process them as a small batch job, commit, repeat. Micro-batches are why streaming latency on Databricks is usually seconds, not milliseconds.',
      takeaways: [
        'Same DataFrame/SQL code as batch; Spark makes the query incremental.',
        'Execution = a series of micro-batches.',
        'Sources: Delta tables, files via Auto Loader, Kafka, Kinesis and other message buses.',
      ],
    },
    {
      id: 'analogy-ledger',
      type: 'analogy',
      title: 'An accountant with a bookmark',
      body: 'An accountant keeps a running total of a ledger that clerks add lines to all day. The accountant doesn’t re-add the whole ledger every hour, but puts a **bookmark** after the last line processed. Each round, the accountant totals only the lines below the bookmark, adds that sum to the running figure, and moves the bookmark. If the accountant goes home sick, the bookmark and running figure tell the replacement exactly where to carry on.',
      mapping: [
        { from: 'Ledger that only grows', to: 'Unbounded input table' },
        { from: 'One round of totaling new lines', to: 'A micro-batch' },
        { from: 'Bookmark + running figure', to: 'Checkpoint: offsets + state' },
        { from: 'How often the accountant does a round', to: 'Trigger' },
      ],
    },
    {
      id: 'example-stream',
      type: 'example',
      title: 'readStream → transform → writeStream',
      code: {
        language: 'python',
        content:
          'from pyspark.sql import functions as F\n\nraw = spark.readStream.table("main.bronze.orders")      # stream FROM a Delta table\n\nclean = (raw.filter("amount > 0")\n            .withColumn("order_date", F.to_date("ts")))\n\n(clean.writeStream\n   .option("checkpointLocation", "/Volumes/main/bronze/_checkpoints/orders_clean")\n   .trigger(availableNow=True)\n   .toTable("main.silver.orders"))                    # stream INTO a Delta table',
      },
      explanation:
        '`readStream` replaces `read`, and `writeStream` replaces `write`; the transformation in the middle is unchanged batch code. `toTable` starts the query. Every streaming write needs its own `checkpointLocation`.',
    },
    {
      id: 'concept-checkpoint',
      type: 'concept',
      title: 'The checkpoint: progress and state',
      body: 'A **checkpoint** is a directory (often in a volume) where a streaming query records two things after every micro-batch:\n\n• **Progress**: which input has been processed (Delta table versions, Kafka offsets, file names).\n• **State**: running results the query must remember, such as counts per window for an aggregation.\n\nOn restart, the query reads its checkpoint and continues exactly where it stopped. A Delta sink commits each micro-batch atomically. Together, the checkpoint and the Delta sink give **exactly-once** results: no row lost, none written twice.',
      takeaways: [
        'One checkpoint per streaming query; never shared between two queries.',
        'Delete the checkpoint and the query starts over from the beginning.',
        'Checkpoint + Delta sink = exactly-once.',
      ],
    },
    {
      id: 'concept-triggers',
      type: 'concept',
      title: 'Triggers: when does a micro-batch run?',
      body: 'The **trigger** sets the rhythm of a streaming query.\n\n• **Default (no trigger set)**: run the next micro-batch as soon as the previous one finishes. Lowest latency, compute always on.\n• **`processingTime="1 minute"`**: start a micro-batch at a fixed interval. Compute is always on, but there are fewer, larger batches.\n• **`availableNow=True`**: process **everything available now**, in as many micro-batches as needed, then **stop**. Run the query from a scheduled job with this trigger and a streaming query becomes an **incremental batch** job.\n\nOf these triggers, serverless compute supports only `availableNow`. That limit is one reason scheduled incremental batch is the most common pattern.',
      takeaways: [
        'Default = back-to-back micro-batches.',
        '`processingTime` = fixed interval, still always running.',
        '`availableNow` = drain new data, stop; schedule it with Lakeflow Jobs.',
      ],
    },
    {
      id: 'example-triggers',
      type: 'example',
      title: 'Same query, three rhythms',
      code: {
        language: 'python',
        content:
          'q = df.writeStream.option("checkpointLocation", cp)\n\nq.toTable("t")                                        # default: micro-batches back to back\nq.trigger(processingTime="10 seconds").toTable("t")   # one micro-batch every 10 s\nq.trigger(availableNow=True).toTable("t")             # all new data, then stop\n\n# Legacy, still seen in old code and exam distractors:\nq.trigger(once=True).toTable("t")                     # deprecated: use availableNow',
      },
      explanation:
        'Switching from always-on to scheduled is one line of code. The checkpoint is the same, so a query can change rhythm without reprocessing data.',
    },
    {
      id: 'mistake-once-continuous',
      type: 'mistake',
      title: 'Two triggers to stop using',
      myth: '“For a nightly incremental job use `trigger(once=True)`; for sub-second latency use the `continuous` trigger.”',
      reality:
        '**`Trigger.Once` is deprecated** (Databricks Runtime 11.3 LTS and above). `Trigger.Once` processed everything in one huge micro-batch. **`availableNow`** does the same job in several right-sized batches and respects rate limits such as `maxFilesPerTrigger`.\n\nSpark’s **continuous processing trigger is not supported on Databricks**. For sub-second latency Databricks offers **real-time mode** for Structured Streaming. Very few ingestion workloads need real-time mode.',
    },
    {
      id: 'tf-availablenow',
      type: 'truefalse',
      statement:
        'A streaming query started with `.trigger(availableNow=True)` keeps running after it catches up, waiting for new data to arrive.',
      answer: false,
      explanation:
        '`availableNow` processes **all data available when the query starts**, in one or more micro-batches, then **stops**. Scheduled with a Lakeflow Job, `availableNow` gives cheap incremental batch processing. Without a trigger, or with `processingTime`, the query keeps running and waits for new data.',
    },
    {
      id: 'concept-output-modes',
      type: 'concept',
      title: 'Output modes: what gets written each micro-batch',
      body: 'The **output mode** says which rows of the result go to the sink after each micro-batch.\n\n• **Append** (the default): only **new rows**, each written once and never changed. Right for ingestion and row-by-row transforms. Aggregations can use append only with a watermark, which emits a row once its window is final.\n• **Complete**: the **entire result table** is rewritten every micro-batch. Allowed only for **aggregations**; fine for small results such as totals per region.\n• **Update**: only rows that **changed** since the last micro-batch.\n\nDelta table sinks support **append and complete, not update**. To upsert changed rows into Delta, use `foreachBatch` with a `MERGE` inside.',
      takeaways: [
        'Append = new rows only (default).',
        'Complete = whole result each time; aggregations only.',
        'Update = changed rows; not supported by a Delta sink.',
      ],
    },
    {
      id: 'mcq-outputmode',
      type: 'mcq',
      question:
        'A streaming query computes `groupBy("country").count()` over all orders and writes to a Delta table that a dashboard reads. After every micro-batch, the table must hold the correct current count for every country. There is no watermark. Which output mode should be used?',
      options: [
        { id: 'a', text: 'Append' },
        { id: 'b', text: 'Update' },
        { id: 'c', text: 'Complete' },
        { id: 'd', text: 'Overwrite' },
      ],
      correct: ['c'],
      optionFeedback: {
        a: 'Append writes each row once and never changes it, so a running count can’t be expressed; an aggregation without a watermark is rejected in append mode.',
        b: 'Update writes only changed rows, but a Delta sink does not support update mode (you would need `foreachBatch` + `MERGE`).',
        c: 'Correct: complete rewrites the whole (small) aggregate result each micro-batch, and Delta sinks support it.',
        d: '“Overwrite” is a batch save mode, not a streaming output mode.',
      },
      explanation:
        'Structured Streaming has three output modes. **Append** (default) emits only new, final rows. **Complete** rewrites the entire result table each micro-batch and is allowed only for aggregations. **Update** emits only changed rows. Delta sinks support append and complete, so a continuously correct per-country count into Delta uses **complete**.',
      examObjective:
        'Enable and detail data ingestion patterns, including batch, streaming, and incremental loading, and import data from sources such as local files, Lakeflow Connect standard connectors, and Lakeflow Connect managed connectors.',
    },
    {
      id: 'concept-watermark',
      type: 'concept',
      title: 'Late data and watermarks',
      body: 'Events carry an **event time** (when they happened), but they can arrive late: a phone offline for ten minutes uploads its events afterwards. A query that counts events per 5-minute window must decide how long to keep each window open.\n\nA **watermark** sets that limit. `withWatermark("event_time", "10 minutes")` means “accept events up to 10 minutes later than the latest event time seen”. Late events within the limit update their window. Later events are **dropped**, and the window’s state is **discarded**.\n\nWithout a watermark, Spark must keep every window’s state forever, and memory grows without bound. The watermark trades a little accuracy for bounded state.',
      takeaways: [
        'Watermark = how late an event may be and still count.',
        'Later than the watermark → dropped.',
        'A watermark bounds state and lets windowed aggregations use append mode.',
      ],
    },
    {
      id: 'example-watermark',
      type: 'example',
      title: 'A windowed count with a watermark',
      code: {
        language: 'python',
        content:
          'from pyspark.sql import functions as F\n\ncounts = (spark.readStream.table("main.bronze.clicks")\n    .withWatermark("event_time", "10 minutes")           # tolerate 10 min lateness\n    .groupBy(F.window("event_time", "5 minutes"), "page")  # 5-minute tumbling windows\n    .count())\n\n(counts.writeStream\n   .outputMode("append")              # each window written once, when final\n   .option("checkpointLocation", cp)\n   .toTable("main.silver.clicks_5min"))',
      },
      explanation:
        'A 12:00–12:05 window is written once the watermark passes 12:05, when the latest event time seen reaches 12:15. A click stamped 12:03 that arrives after the window is written is ignored.',
    },
    {
      id: 'concept-triggered-continuous',
      type: 'concept',
      title: 'Triggered vs continuous pipelines',
      body: '**Lakeflow pipelines** (the declarative pipeline product covered in Module 3) have a **pipeline mode** setting with the same trade-off, one level up.\n\n**Triggered** (the default) runs an update that processes all available data, then stops its compute; run a triggered pipeline on a schedule. **Continuous** keeps compute running and processes data as it arrives.\n\nPipeline mode is a pipeline setting, not the Structured Streaming continuous trigger. A *continuous pipeline* still runs micro-batches underneath.',
      takeaways: [
        'Triggered = run, process what’s there, stop (default).',
        'Continuous = always on, lowest latency, highest cost.',
      ],
    },
    {
      id: 'diagram-triggered-continuous',
      type: 'diagram',
      title: 'Choosing the rhythm',
      spec: {
        kind: 'compare',
        left: {
          label: 'Triggered / availableNow',
          sublabel: 'incremental batch',
          tone: 'good',
          items: [
            'Processes what has arrived, then stops',
            'Compute starts and stops with each run',
            'Latency = schedule interval (minutes–hours)',
            'Cheapest; reports, periodic loads',
          ],
        },
        right: {
          label: 'Continuous / always-on stream',
          sublabel: 'default or processingTime trigger',
          tone: 'accent',
          items: [
            'Runs all the time, waiting for data',
            'Compute never stops',
            'Latency = seconds',
            'Costliest; live dashboards, alerting',
          ],
        },
      },
      caption: 'Both rhythms use the same code and the same checkpoint. The business’s real freshness requirement picks the column.',
    },
    {
      id: 'mcq-trigger',
      type: 'mcq',
      question:
        'Files land in a volume throughout the day. The business needs them in a bronze table within an hour, and cost must be minimized. The team already has an Auto Loader streaming query. What should they do?',
      options: [
        { id: 'a', text: 'Run the query continuously with `trigger(processingTime="1 hour")`.' },
        { id: 'b', text: 'Use `trigger(availableNow=True)` and run the query from a Lakeflow Job scheduled hourly.' },
        { id: 'c', text: 'Use `trigger(once=True)` with a new checkpoint location each hour.' },
        { id: 'd', text: 'Replace it with a CTAS over the folder that runs hourly.' },
      ],
      correct: ['b'],
      optionFeedback: {
        a: '`processingTime` keeps the query and its compute running all day between batches: you pay 24/7 for one batch an hour.',
        b: 'Correct: `availableNow` processes everything new and stops, so compute only runs while there is work.',
        c: '`once` is deprecated, and a new checkpoint each run makes the query forget what it already loaded, reloading everything.',
        d: 'A CTAS reloads every file on every run instead of only new ones.',
      },
      explanation:
        '**`trigger(availableNow=True)`** turns a streaming query into an **incremental batch**. The query processes all data available at start, in as many micro-batches as needed, commits progress to the checkpoint, and stops. Scheduled hourly, the query meets an hourly freshness target and runs compute only while working. `Trigger.Once` is deprecated in favor of `availableNow`.',
      examObjective:
        'Enable and detail data ingestion patterns, including batch, streaming, and incremental loading, and import data from sources such as local files, Lakeflow Connect standard connectors, and Lakeflow Connect managed connectors.',
    },
    {
      id: 'flash-watermark',
      type: 'flashcard',
      front: 'What does `withWatermark("event_time", "10 minutes")` do, and what happens to events that arrive later than the watermark allows?',
      back: '`withWatermark` tells Spark to accept events up to **10 minutes later** than the latest event time seen, so windowed state can be finalized and discarded. Events arriving later than the watermark are **dropped**.',
    },
    {
      id: 'recap',
      type: 'recap',
      title: 'You now know the engine under every Databricks stream',
      points: [
        'Structured Streaming = an unbounded table processed incrementally in micro-batches.',
        '`readStream` / `writeStream` / `toTable`; the transforms are batch code.',
        'Checkpoint = progress + state; one checkpoint per query; delete the checkpoint and the query starts over.',
        'Triggers: default (back to back), `processingTime`, `availableNow` (drain and stop). `once` is deprecated; continuous trigger unsupported (use real-time mode).',
        'Output modes: append (default), complete (aggregations), update (not into Delta).',
        'Watermark = lateness limit; later events are dropped; state stays bounded.',
        'Pipelines: triggered (default) vs continuous.',
      ],
      closing: 'Now the streaming source built for files: **Auto Loader**. 🚚',
    },
  ],
}
