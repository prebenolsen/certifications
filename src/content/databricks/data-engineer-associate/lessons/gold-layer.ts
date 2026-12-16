import type { Lesson } from '@/types/content'

/**
 * Lesson: gold-layer objects — tables, the view family (standard, temporary,
 * dynamic, materialized, metric), materialized views and streaming tables
 * created in Databricks SQL, their refresh schedules, and fact/dimension
 * modeling. Maps to exam Section 3 (understand the difference between, and
 * how to build, gold layer objects for BI and analytics teams in Unity
 * Catalog).
 *
 * Verified (verify-ingestion-delta-pipelines.md §18, 2026-12-12): standalone
 * STs/MVs on Databricks SQL run on an automatically managed serverless
 * pipeline; SCHEDULE EVERY / CRON / TRIGGER ON UPDATE; MV incremental refresh
 * needs row tracking. Metric views (WITH METRICS LANGUAGE YAML, measure()) —
 * docs.databricks.com/aws/en/metric-views/create/sql and
 * /sql/language-manual/functions/measure.
 */
export const goldLayerLesson: Lesson = {
  id: 'gold-layer',
  title: 'Gold layer: tables, views, materialized views & streaming tables',
  summary:
    'Facts and dimensions, the five kinds of view, materialized views and streaming tables built straight from Databricks SQL with refresh schedules, and how to pick an object per consumer.',
  status: 'complete',
  cards: [
    {
      id: 'hook',
      type: 'scenario',
      eyebrow: 'Why this matters',
      title: 'Three consumers, three demands',
      body: 'The BI team wants a **fast, always-ready** revenue summary for their dashboard. The finance analyst wants numbers that are **always current** when she queries. The ops team wants order counts that update **as events stream in**. The CFO wants "revenue" to mean the same thing for all three teams.\n\nSame silver data, four different gold objects. Choosing between them is a design decision, not a default.',
      atWork:
        '"Just make it a table" is how you end up with either stale dashboards or a huge compute bill.',
    },
    {
      id: 'concept-facts-dims',
      type: 'concept',
      title: 'What gold is shaped like',
      body: 'Gold tables are modeled for consumption, usually as a **star schema**:\n\n• **Fact tables** hold events: one row per order line, payment or click, with numeric measures (amount, quantity) and keys to dimensions. Fact tables are long and grow constantly.\n• **Dimension tables** hold descriptive attributes: customer, product, store, date. Dimension tables are wide, comparatively small, and change slowly.\n• **Aggregate tables** pre-summarize facts for a specific dashboard (revenue per region per day).\n\nBI tools expect this shape: join a fact to its dimensions, group by attributes, sum the measures. A small dimension joined to a big fact is also the textbook broadcast join.',
      takeaways: [
        'Fact = events + measures + foreign keys.',
        'Dimension = descriptive attributes, slowly changing.',
        'Aggregates = pre-computed answers for one consumer.',
      ],
    },
    {
      id: 'concept-table-view',
      type: 'concept',
      title: 'Table vs view: stored vs computed',
      body: 'A **table** physically stores rows. Reading a table is fast; keeping a table current needs a job or pipeline to rewrite it.\n\nA **view** stores only a **query**; creating one processes no data. Every read re-runs the query, so results are always current. But you pay the computation on every read, and a slow query makes a slow dashboard.\n\nBoth are Unity Catalog objects with three-level names, governed by the same grants.',
      takeaways: [
        'Table = precomputed rows; fast reads, needs refreshing.',
        'View = saved query; always fresh, computed on every read.',
      ],
    },
    {
      id: 'concept-view-types',
      type: 'concept',
      title: 'Five kinds of view',
      body: '• **Standard view**: `CREATE VIEW cat.sch.v AS SELECT …`. A named query in Unity Catalog.\n• **Temporary view**: session-scoped, not registered in Unity Catalog (from the SQL-and-PySpark lesson).\n• **Dynamic view**: a standard view whose result depends on **who is asking**. Functions like `current_user()` or `is_account_group_member(\'hr\')` filter rows or mask columns. A security tool; Module 7 goes deeper.\n• **Materialized view**: the query’s result is **stored** and refreshed, incrementally where possible.\n• **Metric view**: a governed definition of **business metrics**. A metric view defines measures (revenue, order count) and the dimensions they can be sliced by (called *fields* in the definition) once, so every dashboard computes "revenue" identically.',
      takeaways: [
        'Standard and dynamic views compute on read.',
        'Materialized views store results.',
        'Metric views centralize metric definitions.',
      ],
    },
    {
      id: 'example-metric-view',
      type: 'example',
      title: 'A metric view, defined and queried',
      code: {
        language: 'sql',
        content:
          "CREATE OR REPLACE VIEW shop.gold.order_metrics\nWITH METRICS LANGUAGE YAML AS $$\n  version: 1.1\n  source: shop.silver.orders\n  fields:\n    - name: order_month\n      expr: DATE_TRUNC('MONTH', order_date)\n    - name: region\n      expr: region\n  measures:\n    - name: revenue\n      expr: SUM(amount)\n    - name: order_count\n      expr: COUNT(1)\n$$;\n\nSELECT region, measure(revenue) AS revenue\nFROM shop.gold.order_metrics\nGROUP BY ALL;",
      },
      explanation:
        'The aggregation lives in the definition; queries call `measure(revenue)` and choose only the grouping. Change the revenue formula once, and every dashboard, notebook and alert using the view follows.',
    },
    {
      id: 'concept-mv-st',
      type: 'concept',
      title: 'Materialized views & streaming tables',
      body: 'A **materialized view** stores its results like a table but is **defined by its query** and refreshed from it. Refreshes are **incremental** where possible: only what changed upstream is recomputed. Incremental refresh needs row tracking enabled on the Delta sources; otherwise the view recomputes fully. Ideal for aggregations serving BI.\n\nA **streaming table** is fed by a streaming read: each refresh **appends** only the records that arrived since the last refresh, processing each record exactly once. A streaming table is the standard object for incremental ingestion, such as files landing in a volume.',
      takeaways: [
        'Materialized view = stored result of a query, refreshed (incrementally if possible).',
        'Streaming table = incremental append from a streaming source.',
        'Materialized views and streaming tables are Unity Catalog objects governed like tables.',
      ],
    },
    {
      id: 'diagram-gold',
      type: 'diagram',
      title: 'Freshness vs read speed',
      spec: {
        kind: 'compare',
        left: {
          label: 'Computed on read',
          sublabel: 'always fresh',
          tone: 'accent',
          items: [
            '**View** / **dynamic view**: free to define, costs at query time',
            '**Metric view**: consistent definitions, computed per query',
            'Risk: slow dashboards on heavy queries',
          ],
        },
        right: {
          label: 'Precomputed',
          sublabel: 'instant reads',
          tone: 'good',
          items: [
            '**Table**: you refresh it with jobs',
            '**Materialized view**: refreshes itself, incrementally',
            '**Streaming table**: appends new records incrementally',
          ],
        },
      },
      caption:
        'Ask per consumer: how fresh must the data be, how fast must reads be, who pays the compute?',
    },
    {
      id: 'concept-standalone',
      type: 'concept',
      title: 'Materialized views and streaming tables straight from Databricks SQL',
      body: 'Materialized views and streaming tables don’t require you to build a pipeline. One statement on a **SQL warehouse** in a Unity Catalog workspace creates either object; on other compute the statement only parses.\n\nBehind the scenes, Databricks **creates and manages a serverless pipeline for each object**. Two consequences: refresh compute is **billed as serverless Lakeflow pipelines usage**, not warehouse time (the warehouse only issues and monitors the refresh). And each object comes with a pipeline you can inspect.\n\nThe syntax: `CREATE MATERIALIZED VIEW` (or `CREATE OR REPLACE`) and `CREATE OR REFRESH STREAMING TABLE … AS SELECT * FROM STREAM read_files(…)`.',
      takeaways: [
        'One SQL statement on a SQL warehouse; no pipeline to author.',
        'Each object gets its own managed serverless pipeline.',
        'Refreshes are billed as serverless pipeline DBUs.',
      ],
    },
    {
      id: 'concept-refresh',
      type: 'concept',
      title: 'When do materialized views and streaming tables refresh?',
      body: 'Four options, set on the object itself:\n\n• **Manually**: `REFRESH MATERIALIZED VIEW mv` or `REFRESH STREAMING TABLE st`. `REFRESH … FULL` on a streaming table reprocesses all source data from scratch.\n• **On a fixed schedule**: `SCHEDULE EVERY 1 HOUR` (hours, days or weeks).\n• **On a cron schedule**: `SCHEDULE CRON \'0 0 6 * * ?\' AT TIME ZONE \'Europe/Oslo\'` (Quartz cron: seconds first).\n• **When upstream data changes**: `TRIGGER ON UPDATE`, optionally `AT MOST EVERY INTERVAL 5 MINUTES`. Best when upstream timing is unpredictable.\n\nA Lakeflow job task can also run the refresh.',
      takeaways: [
        'REFRESH manually · SCHEDULE EVERY · SCHEDULE CRON · TRIGGER ON UPDATE.',
        'Or run the refresh from a job.',
      ],
    },
    {
      id: 'example-gold',
      type: 'example',
      title: 'Building each object in SQL',
      intro: 'Each gold object is one statement:',
      code: {
        language: 'sql',
        content:
          "-- Table: you own the refresh (a job re-runs this)\nCREATE OR REPLACE TABLE shop.gold.revenue_snapshot AS\nSELECT region, SUM(amount) AS revenue FROM shop.silver.orders GROUP BY region;\n\n-- View: computed on every read\nCREATE VIEW shop.gold.active_customers AS\nSELECT * FROM shop.silver.customers WHERE status = 'active';\n\n-- Materialized view: stored, refreshed hourly\nCREATE MATERIALIZED VIEW shop.gold.daily_revenue\nSCHEDULE EVERY 1 HOUR AS\nSELECT order_date, SUM(amount) AS revenue\nFROM shop.silver.orders GROUP BY order_date;\n\n-- Streaming table: appends new files when upstream changes\nCREATE OR REFRESH STREAMING TABLE shop.bronze.order_events\nTRIGGER ON UPDATE AS\nSELECT * FROM STREAM read_files('/Volumes/shop/landing/orders/', format => 'json');",
      },
      explanation:
        '`daily_revenue` stays precomputed and refreshes incrementally as `silver.orders` changes; `order_events` picks up only newly landed files on each refresh.',
    },
    {
      id: 'concept-mv-vs-job',
      type: 'concept',
      title: 'Materialized view or a table refreshed by a job?',
      body: 'A materialized view and a job-written table both give stored, fast-to-read results. The difference is who owns the refresh logic.\n\n**Materialized view**: you declare the query; Databricks works out what changed and refreshes incrementally where it can. No job, no MERGE logic, no checkpoint. Best when a query over the sources fully defines the result.\n\n**Delta table written by a job** (`CREATE OR REPLACE TABLE … AS`, `INSERT OVERWRITE`, or `MERGE`): you control every step and can run any logic, on any compute. That includes APIs, Python, complex upserts and SCD handling. Best when the result is not just a query, or you need precise control over when and how rows change.',
      takeaways: [
        'MV = declarative, engine-managed incremental refresh.',
        'Job-written table = full control, you maintain the logic.',
      ],
    },
    {
      id: 'mistake-view-cheap',
      type: 'mistake',
      title: '“Views are free”',
      myth: '“Make everything a view: no storage cost, always up to date, what’s not to like?”',
      reality:
        'A view’s cost is **deferred, not removed**: every dashboard tile, user and auto-refresh re-runs the full query. A heavy aggregation viewed by 200 people costs far more as a view than as a materialized view computed once per refresh. Views suit cheap transformations, security filtering (dynamic views), and shared definitions.',
    },
    {
      id: 'mcq-gold',
      type: 'mcq',
      question:
        'A BI dashboard shows revenue aggregated from a large silver table. The dashboard is viewed by hundreds of users all day; freshness within one hour is fine. Recomputing the aggregation on every view is too slow and expensive. Which gold object fits best?',
      options: [
        { id: 'a', text: 'A view over the silver table.' },
        { id: 'b', text: 'A materialized view with `SCHEDULE EVERY 1 HOUR`.' },
        { id: 'c', text: 'A streaming table reading from the silver table.' },
        { id: 'd', text: 'A global temporary view on the BI team’s cluster.' },
      ],
      correct: ['b'],
      optionFeedback: {
        a: 'A view re-runs the heavy aggregation for every one of those hundreds of reads.',
        b: 'Precomputed for instant reads, refreshed (incrementally where possible) within the freshness window: the textbook case.',
        c: 'Streaming tables append new records from an append-only source; they can’t keep a re-aggregated total correct.',
        d: 'A global temp view is still computed on read, disappears when the cluster restarts, and isn’t a Unity Catalog object.',
      },
      explanation:
        'Heavy aggregation + many readers + relaxed freshness = **materialized view**. The compute happens once per refresh instead of once per reader, and a schedule keeps it within the freshness requirement.',
      examObjective:
        'Understand the difference between, and how to build, Gold layer objects such as materialized views, views, streaming tables, and tables for BI and analytics teams in Unity Catalog.',
    },
    {
      id: 'mcq-view-type',
      type: 'mcq',
      question:
        'Finance and marketing dashboards report different "net revenue" figures because each team wrote its own SUM over `silver.orders`. Leadership wants one governed definition that every dashboard, notebook and alert reuses, sliceable by region and month. Which object is designed for this?',
      options: [
        { id: 'a', text: 'A metric view defining `net_revenue` as a measure with region and month as dimensions.' },
        { id: 'b', text: 'A dynamic view using `is_account_group_member()`.' },
        { id: 'c', text: 'A temporary view created at the start of each dashboard query.' },
        { id: 'd', text: 'A streaming table that appends each order’s revenue.' },
      ],
      correct: ['a'],
      optionFeedback: {
        a: 'Metric views define measures once in Unity Catalog; consumers pick the dimensions and call `measure()`, so the calculation can’t drift.',
        b: 'Dynamic views control **who** sees which rows or columns, not how a metric is calculated.',
        c: 'Temp views are session-scoped copies of logic, which is the duplication problem itself.',
        d: 'A streaming table stores rows; it doesn’t define how a metric aggregates across dimensions.',
      },
      explanation:
        'A **metric view** is a Unity Catalog view that defines business measures and their dimensions once (in YAML). Queries choose the grouping and call `measure(name)`, so every consumer computes the metric identically.',
      examObjective:
        'Understand the difference between, and how to build, Gold layer objects such as materialized views, views, streaming tables, and tables for BI and analytics teams in Unity Catalog.',
    },
    {
      id: 'tf-mv',
      type: 'truefalse',
      statement:
        'A materialized view must fully recompute all its data on every refresh.',
      answer: false,
      explanation:
        'Where the engine can, materialized view refreshes are **incremental**: only data affected by upstream changes is recomputed (the Delta sources need row tracking enabled). Incremental refresh is a key reason to prefer materialized views over hand-written full-rebuild jobs.',
    },
    {
      id: 'tf-billing',
      type: 'truefalse',
      statement:
        'Refreshing a materialized view created on a SQL warehouse runs on, and is billed as, that SQL warehouse’s compute.',
      answer: false,
      explanation:
        'Databricks automatically creates a **serverless pipeline** for each materialized view or streaming table created in Databricks SQL. The refresh runs on that pipeline and is billed as serverless Lakeflow pipelines usage; the warehouse only coordinates and monitors it.',
    },
    {
      id: 'flash-gold',
      type: 'flashcard',
      front: 'Row-level security filter · heavy BI aggregation · consistent KPI definitions · incremental file ingest: which gold object for each?',
      back: 'Security → **dynamic view** · BI aggregation → **materialized view** · KPI definitions → **metric view** · incremental ingest → **streaming table**.',
    },
    {
      id: 'recap',
      type: 'recap',
      title: 'You now design the serving layer',
      points: [
        'Gold = facts (events + measures), dimensions (attributes), and aggregates.',
        'Table: stored rows, you own the refresh. View: stored query, fresh but paid per read.',
        'View kinds: standard, temporary, dynamic (who is asking), materialized (stored), metric (governed measures, `measure()`).',
        'MVs and streaming tables can be created from Databricks SQL; each runs on a managed serverless pipeline.',
        'Refresh: REFRESH, SCHEDULE EVERY, SCHEDULE CRON, TRIGGER ON UPDATE, or a job.',
        'Pick per consumer: freshness × read volume × compute cost.',
      ],
      closing: 'Each standalone MV and streaming table is a tiny pipeline. Next: Lakeflow pipelines, where many are declared together and the engine wires them up. ♻️',
    },
  ],
}
