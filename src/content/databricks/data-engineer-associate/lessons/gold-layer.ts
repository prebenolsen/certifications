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
 * pipeline; SCHEDULE EVERY / CRON / TRIGGER ON UPDATE (Delta sources only, not
 * files); many incremental MV refreshes need row tracking. Metric views (WITH METRICS LANGUAGE YAML, measure()) —
 * docs.databricks.com/aws/en/metric-views/create/sql and
 * /sql/language-manual/functions/measure. Where the CREATE statement can run
 * (SQL warehouse or serverless notebook, 2026-12-16) — /sql/mv-st/compute.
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
      title: 'Four consumers, four demands',
      body: 'Four consumers want order data from the gold layer:\n\n• The BI team wants a revenue summary that **loads fast** in a dashboard.\n• A finance analyst wants numbers that are **current at the moment she queries**.\n• The operations team wants a table that **grows as new orders arrive**.\n• The CFO wants "revenue" to **mean the same thing** in every report.\n\nAll four demands start from the same silver data, but each one calls for a different kind of gold object. This lesson explains the kinds and how to choose between them.',
      atWork:
        'If every gold object is a plain table, a job must rebuild each one. Rebuilding too rarely gives stale dashboards. Rebuilding too often gives a high compute bill.',
    },
    {
      id: 'concept-facts-dims',
      type: 'concept',
      title: 'Gold tables: facts, dimensions and aggregates',
      body: 'Gold tables are modeled for the people and tools that read them, usually as a **star schema**:\n\n• **Fact tables** hold events: one row per order line, payment or click. Each row has numeric measures (amount, quantity) and keys that point to dimensions. Fact tables are long and grow constantly.\n• **Dimension tables** hold descriptive attributes of a customer, product, store or date. Dimension tables are wide, comparatively small, and change slowly.\n\nGold often also holds **aggregate tables**, which summarize facts in advance for one dashboard, such as revenue per region per day.\n\nBI tools expect a star schema: they join a fact table to its dimensions, group by attributes, and sum the measures. Joining a small dimension to a large fact table is also the typical case for a broadcast join.',
      takeaways: [
        'A fact table holds events: numeric measures plus keys to dimensions.',
        'A dimension table holds descriptive attributes that change slowly.',
        'An aggregate table holds results computed in advance for one consumer.',
      ],
    },
    {
      id: 'concept-table-view',
      type: 'concept',
      title: 'Table vs view: stored vs computed',
      body: 'A **table** stores rows. Reading a table is fast, but a job or pipeline must update the table to keep it current.\n\nA **view** stores only a **query**, so creating a view processes no data. Every read runs the query again. The result is therefore always current, but you pay for the computation on every read, and a slow query makes a slow dashboard.\n\nTables and permanent views are both Unity Catalog objects with three-level names, and access to both is controlled with grants.',
      takeaways: [
        'Table: stored rows. Reads are fast, but the table must be refreshed.',
        'View: stored query. Results are always current, but computed on every read.',
      ],
    },
    {
      id: 'concept-view-types',
      type: 'concept',
      title: 'Five kinds of view',
      body: '• **Standard view**: a named query in Unity Catalog, created with `CREATE VIEW cat.sch.v AS SELECT …`.\n• **Temporary view**: a view that exists only in your session and is not registered in Unity Catalog.\n• **Dynamic view**: a standard view whose result depends on **who runs the query**. Functions such as `current_user()` or `is_account_group_member(\'hr\')` filter rows or mask columns. Module 7 covers dynamic views in detail.\n• **Materialized view**: a view whose result is **stored** and then refreshed, incrementally where possible.\n• **Metric view**: a shared definition of **business metrics**. A metric view defines measures (revenue, order count) and the dimensions you can group them by. The definition calls these dimensions *fields*. Every dashboard that uses the metric view computes "revenue" the same way.',
      takeaways: [
        'Standard, temporary, dynamic and metric views are computed when they are read.',
        'A materialized view stores its result.',
        'A metric view defines a business metric once for all consumers.',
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
        'The formula for revenue is in the view’s definition. A query calls `measure(revenue)` and chooses only how to group the result. If the revenue formula changes, you edit the metric view once, and every dashboard, notebook and alert that uses the view gets the new formula.',
    },
    {
      id: 'concept-mv-st',
      type: 'concept',
      title: 'Materialized views and streaming tables',
      body: 'A **materialized view** stores rows like a table, but a query defines its content. A refresh updates the stored result to match the current source data. Databricks refreshes **incrementally**, recomputing only what changed, when the query supports it and it is cheaper than a full recompute. Many queries also need **row tracking** on the source Delta tables. Row tracking is a table property that gives every row a stable ID. Materialized views suit joins and aggregations for BI.\n\nA **streaming table** is filled by a streaming read. Each refresh processes only the records that arrived since the last refresh and **appends** the results. Each record is processed exactly once. Streaming tables suit incremental ingestion, such as loading new files from a volume.',
      takeaways: [
        'A materialized view stores the result of a query and is refreshed, incrementally where possible.',
        'A streaming table processes each new source record once and appends the result.',
        'Both are Unity Catalog objects, with access controlled like any other table.',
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
          sublabel: 'always current, compute on every read',
          tone: 'accent',
          items: [
            '**Standard and dynamic views**: need no refresh',
            '**Metric view**: one shared definition of each metric',
            'Risk: heavy queries make dashboards slow',
          ],
        },
        right: {
          label: 'Stored',
          sublabel: 'fast reads, as fresh as the last refresh',
          tone: 'good',
          items: [
            '**Table**: your job updates it',
            '**Materialized view**: Databricks refreshes it, incrementally where possible',
            '**Streaming table**: each refresh appends only new records',
          ],
        },
      },
      caption:
        'For each consumer, ask three questions. How fresh must the data be? How fast must reads be? How often will the result be read?',
    },
    {
      id: 'concept-standalone',
      type: 'concept',
      title: 'Creating materialized views and streaming tables in Databricks SQL',
      body: 'You can create a materialized view or streaming table without writing a pipeline. In a Unity Catalog workspace, one SQL statement is enough:\n\n• `CREATE OR REPLACE MATERIALIZED VIEW … AS SELECT …`\n• `CREATE OR REFRESH STREAMING TABLE … AS SELECT * FROM STREAM read_files(…)`\n\nRun the statement on a **SQL warehouse** or in a notebook on **serverless compute**. A materialized view needs a pro or serverless warehouse. A classic cluster cannot create either object outside a pipeline.\n\nDatabricks automatically **creates and manages a serverless pipeline for each object**. That pipeline does the refresh work, so refreshes are **billed as serverless Lakeflow pipelines usage**. The warehouse or notebook only starts and monitors the refresh.',
      takeaways: [
        'One SQL statement, on a SQL warehouse or in a serverless notebook, creates the object. You write no pipeline.',
        'Each object gets its own serverless pipeline, managed by Databricks.',
        'Refreshes are billed as serverless pipeline DBUs, not as warehouse time.',
      ],
    },
    {
      id: 'concept-refresh',
      type: 'concept',
      title: 'When do materialized views and streaming tables refresh?',
      body: 'You can refresh a materialized view or streaming table in four ways:\n\n• **Manually**: `REFRESH MATERIALIZED VIEW mv` or `REFRESH STREAMING TABLE st`. Adding `FULL` at the end reprocesses all source data.\n• **At a fixed interval**: `SCHEDULE EVERY 1 HOUR`. The unit can be hours, days or weeks.\n• **On a cron schedule**: `SCHEDULE CRON \'0 0 6 * * ?\' AT TIME ZONE \'Europe/Oslo\'` refreshes every day at 06:00. Databricks uses Quartz cron, where the first field is seconds.\n• **When source data changes**: `TRIGGER ON UPDATE`, optionally with `AT MOST EVERY INTERVAL 5 MINUTES`. This option suits sources that change at unpredictable times. The sources must be Delta tables or views on them, so new files do not trigger a refresh.\n\nThe last three are part of the object’s definition. A SQL task in a Lakeflow job can also run `REFRESH`.',
      takeaways: [
        'The four options: `REFRESH`, `SCHEDULE EVERY`, `SCHEDULE CRON` and `TRIGGER ON UPDATE`.',
        '`TRIGGER ON UPDATE` reacts to changes in Delta tables, not to new files.',
        'A Lakeflow job can run `REFRESH` as one of its tasks.',
      ],
    },
    {
      id: 'example-gold',
      type: 'example',
      title: 'Creating each object in SQL',
      intro: 'One statement creates each object. The streaming table is in bronze, because it loads raw files:',
      code: {
        language: 'sql',
        content:
          "-- Table: a job must run this again to refresh it\nCREATE OR REPLACE TABLE shop.gold.revenue_snapshot AS\nSELECT region, SUM(amount) AS revenue FROM shop.silver.orders GROUP BY region;\n\n-- View: computed on every read\nCREATE VIEW shop.gold.active_customers AS\nSELECT * FROM shop.silver.customers WHERE status = 'active';\n\n-- Materialized view: stored, refreshed hourly\nCREATE MATERIALIZED VIEW shop.gold.daily_revenue\nSCHEDULE EVERY 1 HOUR AS\nSELECT order_date, SUM(amount) AS revenue\nFROM shop.silver.orders GROUP BY order_date;\n\n-- Streaming table: loads only new files, every hour\nCREATE OR REFRESH STREAMING TABLE shop.bronze.order_events\nSCHEDULE EVERY 1 HOUR AS\nSELECT * FROM STREAM read_files('/Volumes/shop/landing/orders/', format => 'json');",
      },
      explanation:
        'A job must run the first statement again whenever `revenue_snapshot` should be updated. `active_customers` needs no refresh. Databricks refreshes `daily_revenue` and `order_events` every hour, and each refresh of `order_events` loads only the files that are new.',
    },
    {
      id: 'concept-mv-vs-job',
      type: 'concept',
      title: 'Materialized view or a table refreshed by a job?',
      body: 'A materialized view and a table written by a job both store results that are fast to read. The difference is who handles the refresh logic.\n\n**Materialized view**: you write the query. Databricks works out what changed and refreshes incrementally where it can. You write no `MERGE` and manage no checkpoint. Choose a materialized view when one query over the sources fully defines the result.\n\n**Delta table written by a job**: your code updates the table with `CREATE OR REPLACE TABLE … AS`, `INSERT OVERWRITE` or `MERGE`. The code can run any logic on any compute, including API calls and Python libraries. Choose a job when a query alone cannot produce the result, or when you need precise control over when and how rows change.',
      takeaways: [
        'Materialized view: you write the query, and Databricks manages the refresh.',
        'Table written by a job: you control every step, and you maintain the code.',
      ],
    },
    {
      id: 'mistake-view-cheap',
      type: 'mistake',
      title: 'A view is not free: every read costs compute',
      myth: '"Make everything a view. Views need no storage and are always up to date, so they are the cheapest option."',
      reality:
        'Creating a view costs almost nothing, but **every read runs the full query**. Each dashboard tile, user and automatic refresh is a read. If 200 people open a dashboard with a heavy aggregation, a view can run that aggregation 200 times. A materialized view computes the aggregation once per refresh.\n\nViews suit cheap transformations, row and column security (dynamic views), and definitions that several teams share.',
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
        a: 'A view runs the heavy aggregation again for each of the hundreds of users.',
        b: 'The result is stored, so reads are fast. The hourly refresh meets the freshness requirement.',
        c: 'A streaming table processes each new record once and appends the result. It does not suit a total that must be recomputed when new orders arrive.',
        d: 'A global temporary view is also computed on every read. It disappears when the cluster restarts, and it is not a Unity Catalog object.',
      },
      explanation:
        'A **materialized view** fits a heavy aggregation with many readers and a relaxed freshness requirement. The aggregation runs once per refresh instead of once per reader, and an hourly schedule keeps the result fresh enough.',
      examObjective:
        'Understand the difference between, and how to build, Gold layer objects such as materialized views, views, streaming tables, and tables for BI and analytics teams in Unity Catalog.',
    },
    {
      id: 'mcq-view-type',
      type: 'mcq',
      question:
        'Finance and marketing dashboards report different "net revenue" figures because each team wrote its own SUM over `silver.orders`. Leadership wants one governed definition that every dashboard, notebook and alert reuses, sliceable by region and month. Which object is designed for this?',
      options: [
        { id: 'a', text: 'A metric view that defines `net_revenue` as a measure.' },
        { id: 'b', text: 'A dynamic view using `is_account_group_member()`.' },
        { id: 'c', text: 'A temporary view created at the start of each dashboard query.' },
        { id: 'd', text: 'A streaming table that appends each order’s revenue.' },
      ],
      correct: ['a'],
      optionFeedback: {
        a: 'A metric view defines a measure once in Unity Catalog. Each consumer chooses the dimensions and calls `measure()`, so all consumers use the same calculation.',
        b: 'A dynamic view controls **who** sees which rows or columns. It does not standardize how a metric is calculated.',
        c: 'A temporary view exists only in one session, so each dashboard would still have its own copy of the formula.',
        d: 'A streaming table stores rows. It does not define how a metric is aggregated across dimensions.',
      },
      explanation:
        'A **metric view** is a Unity Catalog view that defines business measures, and the dimensions they can be grouped by, once in YAML. Queries choose the grouping and call `measure(name)`, so every consumer computes the metric the same way.',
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
        'Databricks can refresh a materialized view **incrementally**: it recomputes only the data affected by changes in the sources. Databricks does this when the query supports incremental refresh and it is cheaper than a full recompute. Many queries also need row tracking enabled on the source Delta tables. Otherwise, the refresh recomputes the full result.',
    },
    {
      id: 'tf-billing',
      type: 'truefalse',
      statement:
        'Refreshing a materialized view created on a SQL warehouse runs on, and is billed as, that SQL warehouse’s compute.',
      answer: false,
      explanation:
        'Databricks automatically creates a **serverless pipeline** for each materialized view or streaming table created in Databricks SQL. The refresh runs on that pipeline and is billed as serverless Lakeflow pipelines usage. The SQL warehouse only coordinates and monitors the refresh.',
    },
    {
      id: 'flash-gold',
      type: 'flashcard',
      front: 'Which object fits each need?\n• Show each user only the rows they may see\n• Serve a heavy aggregation to a BI dashboard\n• Define a KPI once for all teams\n• Load new files incrementally',
      back: '• Rows per user: **dynamic view**\n• Heavy BI aggregation: **materialized view**\n• Shared KPI definition: **metric view**\n• Incremental file loading: **streaming table**',
    },
    {
      id: 'recap',
      type: 'recap',
      title: 'You can now choose the right gold object',
      points: [
        'Gold tables are facts (events with measures), dimensions (descriptive attributes) and aggregates (results computed in advance).',
        'A table stores rows and must be refreshed. A view stores a query, so it is always current but computed on every read.',
        'The five kinds of view are standard, temporary, dynamic (depends on who runs the query), materialized (stored result) and metric (shared measures, queried with `measure()`).',
        'Materialized views and streaming tables can be created in Databricks SQL. Each one runs on its own serverless pipeline, managed by Databricks.',
        'The refresh options are `REFRESH`, `SCHEDULE EVERY`, `SCHEDULE CRON` and `TRIGGER ON UPDATE`. A job can also run `REFRESH`.',
        'Choose an object by how fresh the data must be, how often it is read, and what the compute costs.',
      ],
      closing: 'Next: Lakeflow pipelines, where you define many streaming tables and materialized views together and the engine runs them in the right order. ♻️',
    },
  ],
}
