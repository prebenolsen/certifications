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
      body: 'A dashboard shows order counts per region. A batch job refreshes the counts every five minutes by re-reading the entire orders table. The table holds two billion rows and gains about 3,000 rows between refreshes, so each refresh scans two billion rows to add 3,000.\n\nA streaming query reads only the rows that arrived since its last run, and uses those rows to update a stored result. Auto Loader and streaming tables work this way, because both run on **Structured Streaming**, Spark’s streaming engine.',
      atWork:
        'Checkpoints, triggers, and output modes show up in exam questions about Auto Loader and pipelines, not only in questions labeled “streaming”.',
    },
    {
      id: 'concept-unbounded',
      type: 'concept',
      title: 'A stream is a table that keeps growing',
      body: '**Structured Streaming** uses the same DataFrame API and SQL as batch. Structured Streaming treats the stream as an **unbounded table** that only ever gets new rows appended. You write an ordinary query against that table, and Spark runs the query **incrementally**: each run processes only the rows that arrived since the last run, and updates the result.\n\nBy default Structured Streaming works in **micro-batches**. Spark collects the new rows, processes those rows as a small batch job, commits the result, and repeats. Micro-batches are why streaming latency on Databricks is usually seconds, not milliseconds.',
      takeaways: [
        'The query is the same DataFrame or SQL code as in batch; Spark runs the query incrementally.',
        'By default, a streaming query runs as a series of micro-batches.',
        'Sources: Delta tables, files via Auto Loader, Kafka, Kinesis and other message buses.',
      ],
    },
    {
      id: 'analogy-ledger',
      type: 'analogy',
      title: 'An accountant with a bookmark',
      body: 'An accountant keeps a running total of a ledger that clerks add lines to all day. Instead of re-adding the whole ledger every hour, the accountant puts a **bookmark** after the last line processed. Each round, the accountant totals only the lines below the bookmark, adds that sum to the running figure, and moves the bookmark. If the accountant goes home sick, the bookmark and the running figure tell the replacement where to continue.',
      mapping: [
        { from: 'Ledger that only grows', to: 'Unbounded input table' },
        { from: 'One round of totaling new lines', to: 'A micro-batch' },
        { from: 'Bookmark + running figure', to: 'Checkpoint: progress + state' },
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
        '`readStream` replaces `read`, and `writeStream` replaces `write`; the transformation in the middle is unchanged batch code. `toTable` starts the query.\n\n`checkpointLocation` is the folder where the query saves its progress, and every streaming write needs its own folder. `trigger(availableNow=True)` tells the query to process all waiting data and then stop. The next cards explain both settings.',
    },
    {
      id: 'concept-checkpoint',
      type: 'concept',
      title: 'The checkpoint: progress and state',
      body: 'A **checkpoint** is a directory (often in a volume) where a streaming query records two things after every micro-batch:\n\n• **Progress**: which input has been processed, such as Delta table versions, file names, or Kafka offsets (an offset is a message’s position in the Kafka log).\n• **State**: running results the query must remember, such as counts per window for an aggregation.\n\nOn restart, the query reads its checkpoint and continues where it stopped.\n\nThe **sink** is the destination a streaming query writes to. A Delta table used as a sink commits each micro-batch atomically. Together, the checkpoint and the Delta sink give **exactly-once** results: no row is lost, and no row is written twice.',
      takeaways: [
        'Every streaming query needs its own checkpoint; two queries must never share one.',
        'If the checkpoint is deleted, the query starts over from the beginning.',
        'A streaming checkpoint is not the checkpoint in a Delta table’s `_delta_log`, which only summarizes the log.',
        'A checkpoint and a Delta sink together give exactly-once results.',
      ],
    },
    {
      id: 'concept-triggers',
      type: 'concept',
      title: 'Triggers: when does a micro-batch run?',
      body: 'The **trigger** decides when a streaming query runs its next micro-batch, and whether the query ever stops.\n\n• **Default (no trigger set)**: run the next micro-batch as soon as the previous one finishes. This trigger gives the lowest latency of the three, but compute is always on.\n• **`processingTime="1 minute"`**: start a micro-batch at a fixed interval. Compute is still always on, but there are fewer, larger micro-batches.\n• **`availableNow=True`**: process **everything available now**, in as many micro-batches as needed, then **stop**. A streaming query that uses `availableNow` and runs from a scheduled job is an **incremental batch** job.\n\nOf these three triggers, serverless notebooks and jobs support only `availableNow`.',
      takeaways: [
        'Default: micro-batches run back to back, and the query never stops.',
        '`processingTime`: micro-batches run at a fixed interval, and the query never stops.',
        '`availableNow`: the query processes all waiting data, then stops; schedule the query with Lakeflow Jobs.',
      ],
    },
    {
      id: 'example-triggers',
      type: 'example',
      title: 'The same query with each trigger',
      code: {
        language: 'python',
        content:
          'q = df.writeStream.option("checkpointLocation", cp)   # cp = path to the checkpoint folder\n\n# Alternatives: start the query with ONE of these lines.\nq.toTable("t")                                        # default: micro-batches back to back\nq.trigger(processingTime="10 seconds").toTable("t")   # one micro-batch every 10 s\nq.trigger(availableNow=True).toTable("t")             # all new data, then stop\n\n# Legacy, still seen in old code and exam distractors:\nq.trigger(once=True).toTable("t")                     # deprecated: use availableNow',
      },
      explanation:
        'Only the trigger differs between these alternatives. A query can be stopped and restarted with a different trigger and the same checkpoint, without reprocessing data.',
    },
    {
      id: 'mistake-once-continuous',
      type: 'mistake',
      title: 'Two triggers to stop using',
      myth: '“For a nightly incremental job use `trigger(once=True)`; for sub-second latency use the `continuous` trigger.”',
      reality:
        '**`Trigger.Once` is deprecated** (Databricks Runtime 11.3 LTS and above). `Trigger.Once` processed everything in one huge micro-batch. **`availableNow`** does the same job in several right-sized batches and respects limits such as `maxFilesPerTrigger`, the maximum number of files in one micro-batch.\n\nSpark’s **continuous processing trigger is not supported on Databricks**. For sub-second latency Databricks offers **real-time mode** for Structured Streaming.',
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
      body: 'The **output mode** says which rows of the result are written to the sink after each micro-batch.\n\n• **Append** (the default): only **new rows**, each written once and never changed. Append suits ingestion and row-by-row transformations. An aggregation can use append only with a *watermark*, a limit on how late data may arrive, explained after the next question.\n• **Complete**: the **entire result table** is rewritten every micro-batch. Complete is allowed only for **aggregations**, and suits small results such as totals per region.\n• **Update**: only rows that **changed** since the last micro-batch.\n\nDelta table sinks support **append and complete, not update**. To upsert changed rows into a Delta table, use `foreachBatch`, which runs your own function on each micro-batch, and put a `MERGE` in that function.',
      takeaways: [
        'Append (default) writes new rows only.',
        'Complete rewrites the whole result each time; aggregations only.',
        'Update writes changed rows only; a Delta sink does not support update.',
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
        b: 'Update writes only changed rows, but a Delta sink does not support update mode (you would need `foreachBatch` with a `MERGE`).',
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
      body: 'Events carry an **event time** (when they happened), but they can arrive late: a phone offline for ten minutes uploads its events afterwards. A query that counts events per 5-minute window needs a rule for how long to keep each window open.\n\nA **watermark** sets that limit. `withWatermark("event_time", "10 minutes")` means: accept events whose event time is up to 10 minutes behind the latest event time seen so far. Those late events still update their window. Once a window has passed the limit, the window is final. Spark discards the window’s state, and events that arrive for that window afterwards are **dropped**. An event more than 10 minutes late can still be counted if its window is not final yet, but Spark does not guarantee it.\n\nWithout a watermark, Spark must keep every window’s state forever, so the state grows without limit.',
      takeaways: [
        'A watermark sets how late an event may be and still be counted.',
        'Events that arrive after their window is final are dropped.',
        'A watermark limits how much state Spark keeps, and lets windowed aggregations use append mode.',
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
        'A *tumbling* window has a fixed length and does not overlap the next window.\n\nThe watermark is the latest event time seen minus 10 minutes. The 12:00–12:05 window is therefore written after the latest event time seen reaches 12:15, which moves the watermark to 12:05. A click stamped 12:03 that arrives after the window is written is ignored.',
    },
    {
      id: 'concept-triggered-continuous',
      type: 'concept',
      title: 'Triggered vs continuous pipelines',
      body: '**Lakeflow pipelines** (the declarative pipeline product covered in Module 3) have a **pipeline mode** setting with the same trade-off between cost and latency, applied to the whole pipeline.\n\n**Triggered** (the default) runs an update that processes all available data, then stops its compute; run a triggered pipeline on a schedule. **Continuous** keeps compute running and processes data as it arrives.\n\nDo not confuse a *continuous pipeline* with Spark’s continuous processing trigger, which Databricks does not support. A continuous pipeline still processes data in micro-batches.',
      takeaways: [
        'Triggered (default): the pipeline processes the available data, then stops.',
        'Continuous: the pipeline is always on, with lower latency and higher cost.',
      ],
    },
    {
      id: 'diagram-triggered-continuous',
      type: 'diagram',
      title: 'Scheduled runs vs an always-on stream',
      spec: {
        kind: 'compare',
        left: {
          label: 'Triggered / availableNow',
          sublabel: 'incremental batch',
          tone: 'good',
          items: [
            'Processes what has arrived, then stops',
            'Compute starts and stops with each run',
            'Latency: the schedule interval (minutes to hours)',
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
            'Latency: usually seconds',
            'Costliest; live dashboards, alerting',
          ],
        },
      },
      caption: 'Choose by how fresh the business needs the data to be. The query code is the same in both cases.',
    },
    {
      id: 'mcq-trigger',
      type: 'mcq',
      question:
        'Files land in a volume throughout the day. The business needs each file in a bronze table within two hours, and cost must be minimized. The team already has an Auto Loader streaming query. What should they do?',
      options: [
        { id: 'a', text: 'Run the query continuously with `trigger(processingTime="1 hour")`.' },
        { id: 'b', text: 'Use `trigger(availableNow=True)` and run the query from a Lakeflow Job scheduled hourly.' },
        { id: 'c', text: 'Use `trigger(once=True)` with a new checkpoint location each hour.' },
        { id: 'd', text: 'Replace the query with an hourly CTAS over the whole folder.' },
      ],
      correct: ['b'],
      optionFeedback: {
        a: '`processingTime` keeps the query and its compute running between batches, so you pay for compute around the clock to run one batch an hour.',
        b: 'Correct: `availableNow` processes everything new and stops, so compute only runs while there is work.',
        c: '`once` is deprecated, and a new checkpoint each run makes the query forget what it already loaded, reloading everything.',
        d: 'A CTAS reloads every file on every run instead of only new ones.',
      },
      explanation:
        '**`trigger(availableNow=True)`** turns a streaming query into an **incremental batch**. The query processes all data available at start, in as many micro-batches as needed, commits progress to the checkpoint, and stops. Scheduled hourly, the query picks up every new file at the next run and uses compute only while there is work. `Trigger.Once` is deprecated in favor of `availableNow`.',
      examObjective:
        'Enable and detail data ingestion patterns, including batch, streaming, and incremental loading, and import data from sources such as local files, Lakeflow Connect standard connectors, and Lakeflow Connect managed connectors.',
    },
    {
      id: 'flash-watermark',
      type: 'flashcard',
      front: 'What does `withWatermark("event_time", "10 minutes")` do, and what happens to events that arrive later than the watermark allows?',
      back: '`withWatermark` tells Spark to accept events whose event time is up to **10 minutes behind** the latest event time seen. After that limit, Spark finalizes the window and discards its state. Events that arrive for a finalized window are **dropped**.',
    },
    {
      id: 'recap',
      type: 'recap',
      title: 'You now know the engine under every Databricks stream',
      points: [
        'Structured Streaming treats a stream as an unbounded table and processes it incrementally, in micro-batches.',
        '`readStream` reads, `writeStream` and `toTable` write, and the transformations between them are ordinary batch code.',
        'A checkpoint stores progress and state. Each query needs its own, and a query without its checkpoint starts over.',
        'Triggers: default (back to back), `processingTime`, `availableNow` (process everything waiting, then stop). `once` is deprecated, and the continuous trigger is not supported on Databricks.',
        'Output modes: append (default), complete (aggregations), update (not supported by Delta sinks).',
        'A watermark limits how late events may arrive. Events for a finalized window are dropped, so state stays limited.',
        'A Lakeflow pipeline runs in triggered mode (default) or continuous mode.',
      ],
      closing: 'Next: **Auto Loader**, the streaming source built for files. 🚚',
    },
  ],
}
