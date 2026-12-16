import type { Lesson } from '@/types/content'

/**
 * Lesson: data layout — data skipping, partitioning vs ZORDER vs Liquid
 * Clustering, how OPTIMIZE applies clustering, CLUSTER BY AUTO, and
 * predictive optimization.
 * Maps to exam Section 6 (understand the features of Liquid Clustering and
 * predictive optimization).
 *
 * v2 adds the data-skipping mechanism every layout technique relies on, the
 * partitioning / ZORDER guidance (with the cardinality rule stated correctly —
 * the course transcript garbles it), OPTIMIZE FULL, key limits, and the
 * predictive-optimization operations and scope.
 */
export const liquidClusteringLesson: Lesson = {
  id: 'liquid-clustering',
  title: 'Liquid Clustering & predictive optimization',
  summary:
    'How Delta skips files, why layout decides how much it can skip, partitioning vs ZORDER vs Liquid Clustering, and the maintenance Databricks now runs for you.',
  status: 'complete',
  cards: [
    {
      id: 'hook',
      type: 'scenario',
      eyebrow: 'Why this matters',
      title: 'The partition scheme that aged badly',
      body: 'Two years ago someone partitioned the events table by `country`. Sensible then. Today 80% of queries filter by `event_date` and scan **every** country folder, and small countries have left thousands of tiny files. Changing the partitioning means **rewriting the whole table** and every pipeline that writes it.\n\nHow a table’s rows are arranged in files decides how much data each query reads. **Liquid Clustering** keeps a layout chosen on day one from becoming a renovation project in year two.',
      atWork:
        'Ask any long-lived data team about their partition columns and someone will sigh. That sigh is this lesson.',
    },
    {
      id: 'concept-data-skipping',
      type: 'concept',
      title: 'Data skipping: how Delta avoids reading files',
      body: 'For every data file it writes, Delta records **statistics** in the transaction log: per column, the **minimum and maximum** value and the **null count**, plus the file’s row count. By default Delta records statistics for the **first 32 columns** of the schema. The `delta.dataSkippingNumIndexedCols` or `delta.dataSkippingStatsColumns` table properties change that.\n\nA query with `WHERE event_date = \'2026-03-14\'` first checks those min–max ranges and **skips every file** whose range cannot contain that date, without opening any file.\n\nOn Unity Catalog managed tables, predictive optimization can also collect statistics on frequently filtered columns beyond the first 32.',
      takeaways: [
        'Per-file min/max/null-count stats, first 32 columns by default.',
        'Files whose range excludes the filter value are never read.',
        'Put commonly filtered columns early in the schema.',
      ],
    },
    {
      id: 'diagram-skipping',
      type: 'diagram',
      title: 'Why layout decides what can be skipped',
      spec: {
        kind: 'compare',
        left: {
          label: 'Rows in arrival order',
          sublabel: 'every file holds every date',
          tone: 'bad',
          items: [
            'File 1: event_date Jan 1 … Dec 31',
            'File 2: event_date Jan 1 … Dec 31',
            'Filter on one date → no file can be skipped',
          ],
        },
        right: {
          label: 'Rows clustered by date',
          sublabel: 'each file holds a narrow range',
          tone: 'good',
          items: [
            'File 1: Jan 1 … Jan 3',
            'File 2: Jan 4 … Jan 6',
            'Filter on one date → read 1 file, skip the rest',
          ],
        },
      },
      caption:
        'Statistics only help when similar values sit in the same files. Partitioning, ZORDER and Liquid Clustering are three ways of putting similar values in the same files.',
    },
    {
      id: 'analogy-shelves',
      type: 'analogy',
      title: 'A supermarket that re-shelves itself',
      body: '**Partitioning** is like bolting the shelves to the floor according to how customers shopped in 2023. Habits change; the shelves don’t, until the store closes for a rebuild.\n\n**Liquid Clustering** is a store that keeps similar products together and rearranges its shelves toward what people look for *now*, a little at a time, while staying open.',
      mapping: [
        { from: 'Bolted-down shelves', to: 'Partitioning: one fixed folder per value' },
        { from: 'Rearranging while open', to: 'Changing clustering keys without rewriting the table' },
        { from: 'What customers look for', to: 'The columns queries filter on' },
      ],
    },
    {
      id: 'concept-partitioning',
      type: 'concept',
      title: 'Partitioning: folders per value',
      body: '`PARTITIONED BY (country)` stores each value’s rows in its own folder (`country=NO/`, `country=SE/`). A filter on the partition column reads only the matching folders.\n\nPartitioning works only in a narrow case. Databricks’ guidance:\n\n• **don’t partition tables under 1 TB**;\n• make sure **each partition holds at least 1 GB**;\n• use only **low- or known-cardinality** columns (few distinct values).\n\nPartitioning on a high-cardinality column such as `customer_id` or a timestamp creates thousands of folders of tiny files: the small-file problem. Changing the partition column means rewriting the table.',
      takeaways: [
        'Partition column = low cardinality; ≥ 1 GB per partition.',
        'Tables under 1 TB: don’t partition.',
        'Changing the partition column = full rewrite.',
      ],
    },
    {
      id: 'concept-zorder',
      type: 'concept',
      title: 'ZORDER: co-locating values inside files',
      body: '`OPTIMIZE events ZORDER BY (customer_id)` rewrites a table’s files so rows with similar values of the chosen columns land in the same files. The files’ min–max ranges become narrow, and skipping works.\n\nZORDER suits **high-cardinality** filter columns, with **many distinct values**, such as `customer_id`: exactly the columns that are wrong for partitioning. ZORDER loses effect beyond about **four** columns, and a column without statistics gains nothing.\n\nZORDER’s weaknesses: new data is not Z-ordered until `OPTIMIZE … ZORDER BY` runs again, each run rewrites a lot of data, and ZORDER **cannot be combined with Liquid Clustering**.',
      takeaways: [
        'ZORDER = high-cardinality filter columns, at most about 4 columns.',
        'ZORDER runs as part of OPTIMIZE; new data stays unordered until rerun.',
        'ZORDER is a legacy approach; not compatible with Liquid Clustering.',
      ],
    },
    {
      id: 'mistake-cardinality',
      type: 'mistake',
      title: 'Getting cardinality backwards',
      myth: '“High cardinality means a value repeats a lot, so partition by `customer_id` and Z-order by `country`.”',
      reality:
        '**Cardinality** is the number of **distinct** values. `country` (a few hundred values) is **low** cardinality and is the kind of column partitioning can use. `customer_id` (millions of values) is **high** cardinality. Partitioning by `customer_id` would create millions of tiny folders, so that column belongs in ZORDER or, today, in Liquid Clustering keys, which handle both kinds.',
    },
    {
      id: 'concept-liquid',
      type: 'concept',
      title: 'What Liquid Clustering does',
      body: '**Liquid Clustering** is Delta’s current layout technique. Declare up to **four** clustering keys with `CLUSTER BY`, and Databricks arranges data files so rows with similar key values sit together. File statistics become narrow and skipping works on those columns.\n\nWhy Liquid Clustering beats partitioning and ZORDER:\n\n• **No folders**, so Liquid Clustering works for **low and high cardinality** keys alike, with no small-file explosion.\n• **Keys can change** with `ALTER TABLE … CLUSTER BY (…)` without rewriting existing data.\n• **Incremental**: new data is clustered as it is optimized; already-clustered files are left alone.\n\nDatabricks recommends Liquid Clustering **for all new tables**, including streaming tables and materialized views. Liquid Clustering cannot be combined with partitioning or ZORDER.',
      takeaways: [
        '`CLUSTER BY` up to 4 keys, any cardinality.',
        'Keys change without a rewrite.',
        'Liquid Clustering replaces partitioning and ZORDER for new tables.',
      ],
    },
    {
      id: 'diagram-layouts',
      type: 'diagram',
      title: 'The old toolkit vs Liquid Clustering',
      spec: {
        kind: 'compare',
        left: {
          label: 'Partitioning + ZORDER',
          sublabel: 'legacy layout',
          tone: 'neutral',
          items: [
            'Partition: low-cardinality column, ≥ 1 GB per partition, tables ≥ 1 TB',
            'ZORDER: high-cardinality columns, rerun to cover new data',
            'Changing partition or ZORDER columns = rewriting the table',
          ],
        },
        right: {
          label: 'Liquid Clustering',
          sublabel: 'recommended for new tables',
          tone: 'good',
          items: [
            'One mechanism, up to 4 keys, any cardinality',
            'Incremental: OPTIMIZE only rewrites files that need it',
            'Keys change via ALTER TABLE, no rewrite',
            '`CLUSTER BY AUTO` lets Databricks choose keys',
          ],
        },
      },
      caption: 'Liquid Clustering cannot be combined with partitioning or ZORDER on the same table.',
    },
    {
      id: 'concept-optimize-clustering',
      type: 'concept',
      title: 'How clustering actually gets applied',
      body: 'Declaring keys reorganizes nothing by itself. Clustering is applied by:\n\n• **`OPTIMIZE table`**: on a clustered table, `OPTIMIZE` *is* clustering. The work is **incremental**, rewriting only files not yet well clustered, so running `OPTIMIZE` often is cheap.\n• **`OPTIMIZE table FULL`**: reclusters **all** existing data. Use `FULL` after first enabling clustering on an existing table, or after changing keys.\n• **Clustering on write**: inserts, CTAS and appends cluster data as they write, but only above a per-transaction size threshold. Small writes still need OPTIMIZE.\n\nOPTIMIZE also compacts small files. The target file size is autotuned with table size, from 256 MB up to 1 GB; older material quotes a flat “about 1 GB”.',
      takeaways: [
        '`OPTIMIZE` = incremental clustering + compaction.',
        '`OPTIMIZE … FULL` = recluster everything (after key changes).',
      ],
    },
    {
      id: 'example-liquid',
      type: 'example',
      title: 'Declaring, applying and evolving clustering',
      intro: 'A table’s layout over its lifetime:',
      code: {
        language: 'sql',
        content:
          'CREATE TABLE main.web.events (\n  event_date DATE, country STRING, user_id BIGINT, payload STRING\n) CLUSTER BY (event_date, country);\n\nOPTIMIZE main.web.events;            -- incremental: clusters new data\n\n-- Two years later, queries filter by user_id instead of country:\nALTER TABLE main.web.events CLUSTER BY (event_date, user_id);\nOPTIMIZE main.web.events FULL;       -- recluster existing data on the new keys\n\nALTER TABLE main.web.events CLUSTER BY NONE;   -- turn clustering off (no rewrite)\n\n-- Or let Databricks choose the keys:\nCREATE TABLE main.web.events_v2 (...) CLUSTER BY AUTO;',
      },
      explanation:
        'Key changes are metadata operations. New data follows the new keys immediately; existing data is reorganized when OPTIMIZE (or `OPTIMIZE FULL`) runs, not by the ALTER.',
    },
    {
      id: 'tf-rewrite',
      type: 'truefalse',
      statement:
        'Changing the clustering columns of a liquid-clustered table requires rewriting the entire table before the ALTER TABLE statement completes.',
      answer: false,
      explanation:
        '`ALTER TABLE … CLUSTER BY (…)` changes the keys **without** rewriting data. Newly written and newly optimized data follows the new keys; existing data is reclustered when `OPTIMIZE` runs, or all at once with `OPTIMIZE … FULL`. Changing a **partition** column, by contrast, does require a full rewrite.',
    },
    {
      id: 'concept-auto',
      type: 'concept',
      title: '`CLUSTER BY AUTO`: keys chosen from real queries',
      body: 'With **automatic liquid clustering** (`CLUSTER BY AUTO`), Databricks picks the clustering keys from the table’s **historical query workload**: which columns queries actually filter on. Databricks changes keys only when the expected query savings outweigh the cost of reclustering.\n\nRequirements: a **Unity Catalog managed table** with **predictive optimization** enabled. Automatic clustering works for regular tables, materialized views and streaming tables. Automatic clustering is **opt-in**: a table without a `CLUSTER BY` clause is not automatically clustered.',
      takeaways: [
        '`CLUSTER BY AUTO` = keys chosen from query history.',
        '`CLUSTER BY AUTO` needs a UC managed table + predictive optimization.',
        '`CLUSTER BY AUTO` is opt-in, not the default.',
      ],
    },
    {
      id: 'concept-po',
      type: 'concept',
      title: 'Predictive optimization: maintenance on autopilot',
      body: 'Delta tables need housekeeping:\n\n• **`OPTIMIZE`**: compaction and clustering.\n• **`VACUUM`**: deletes data files no longer referenced and older than the retention period.\n• **`ANALYZE`**: refreshes statistics.\n\nTeams used to schedule these operations by hand, too often (wasted compute) or too rarely (slow tables, growing storage).\n\n**Predictive optimization** has Databricks run these operations automatically, deciding per table from its usage when each operation pays off. Predictive optimization runs on serverless jobs compute, billed to the account, with a history in `system.storage.predictive_optimization_operations_history`.\n\nPredictive optimization supports **Unity Catalog managed tables only**, not external tables. The feature is **enabled by default**, and can be enabled, disabled or inherited per catalog, schema or table (`ALTER CATALOG … ENABLE PREDICTIVE OPTIMIZATION`).',
      takeaways: [
        'Predictive optimization runs OPTIMIZE, VACUUM, ANALYZE automatically, per table.',
        'UC managed tables only; on by default.',
        'Predictive optimization also drives `CLUSTER BY AUTO`.',
      ],
    },
    {
      id: 'tf-po-external',
      type: 'truefalse',
      statement:
        'Predictive optimization automatically runs OPTIMIZE and VACUUM on both managed and external Unity Catalog tables.',
      answer: false,
      explanation:
        'Predictive optimization supports **Unity Catalog managed tables only**. For a managed table Databricks controls the storage location and the files, so it can safely compact, cluster, analyze and vacuum. External tables keep their own maintenance schedule.',
    },
    {
      id: 'mistake-partition-reflex',
      type: 'mistake',
      title: 'The partitioning reflex',
      myth: '“New big table? First decide the partition columns. That’s table design 101.”',
      reality:
        'On current Databricks the default answer is **Liquid Clustering** (or `CLUSTER BY AUTO`), not partitioning. Partitioning is worth considering only for very large tables (well over 1 TB) with a low-cardinality column and at least 1 GB per partition. Even then, Databricks suggests trying clustering first.',
    },
    {
      id: 'mcq-layout',
      type: 'mcq',
      question:
        'A new 3 TB Unity Catalog managed table of orders will be queried mostly with filters on `customer_id` (about 20 million distinct values) and `order_date`. The analysts expect their query patterns to change over the next year. Which layout should the data engineer choose?',
      options: [
        { id: 'a', text: '`PARTITIONED BY (customer_id)` so each customer’s orders are in their own folder.' },
        { id: 'b', text: '`CLUSTER BY (customer_id, order_date)`, changing the keys later with `ALTER TABLE` if patterns shift.' },
        { id: 'c', text: '`PARTITIONED BY (order_date)` plus a nightly `OPTIMIZE … ZORDER BY (customer_id)`, combined with `CLUSTER BY (customer_id)`.' },
        { id: 'd', text: 'No layout at all, since data skipping works on any table.' },
      ],
      correct: ['b'],
      optionFeedback: {
        a: '20 million distinct values would create millions of tiny folders: the small-file problem, and a full rewrite to change the partition column later.',
        b: 'Liquid Clustering handles high- and low-cardinality keys together, and keys can change later without rewriting the table.',
        c: 'Liquid Clustering cannot be combined with partitioning or ZORDER, and partition-plus-ZORDER is the rigid legacy approach.',
        d: 'Statistics exist, but on an unclustered table every file spans most values, so little can be skipped.',
      },
      explanation:
        '**Liquid Clustering** (`CLUSTER BY`) is Databricks’ recommended layout for new tables. It co-locates rows by up to four keys of any cardinality, so file statistics are narrow enough to skip files on `customer_id` and `order_date`. Keys can be changed with `ALTER TABLE … CLUSTER BY` without a rewrite. Partitioning suits only low-cardinality columns, and clustering cannot be combined with partitioning or ZORDER.',
      examObjective: 'Understand the features of Liquid Clustering and predictive optimization.',
    },
    {
      id: 'mcq-po',
      type: 'mcq',
      question:
        'A team owns hundreds of Unity Catalog managed tables. Some are queried constantly, others rarely. They want small-file compaction, statistics and old-file cleanup handled with minimal engineering effort, with compute spent where it pays off. What fits best?',
      options: [
        { id: 'a', text: 'A nightly job running OPTIMIZE and VACUUM on every table in a loop.' },
        { id: 'b', text: 'Rely on predictive optimization, which schedules OPTIMIZE, VACUUM and ANALYZE per table based on usage.' },
        { id: 'c', text: 'Document a runbook and have the on-call engineer run maintenance manually.' },
        { id: 'd', text: 'Disable VACUUM so no cleanup is ever needed.' },
      ],
      correct: ['b'],
      optionFeedback: {
        a: 'A nightly loop works, but spends compute optimizing tables nobody queries, which per-table usage awareness avoids.',
        b: 'Predictive optimization runs the right maintenance per table, automatically, on UC managed tables, and is on by default.',
        c: 'Manual maintenance across hundreds of tables is a full-time job.',
        d: 'Without VACUUM, unreferenced files accumulate and storage grows without bound.',
      },
      explanation:
        '**Predictive optimization** automatically runs `OPTIMIZE`, `VACUUM` and `ANALYZE` on Unity Catalog managed tables, choosing per table from actual usage when maintenance is worthwhile. Predictive optimization replaces hand-built maintenance schedules and is enabled by default.',
      examObjective: 'Understand the features of Liquid Clustering and predictive optimization.',
    },
    {
      id: 'flash-liquid',
      type: 'flashcard',
      front: 'Liquid Clustering vs partitioning: the two-word advantage?',
      back: '**It adapts.** Keys change with `ALTER TABLE … CLUSTER BY` (no rewrite), work at any cardinality, and `OPTIMIZE` applies them incrementally.',
    },
    {
      id: 'flash-cardinality',
      type: 'flashcard',
      front: 'Which layout fits a low-cardinality column, and which a high-cardinality column, in the legacy approach? And today?',
      back: 'Legacy: **partition** by low cardinality (e.g. `country`, ≥ 1 GB per partition, tables > 1 TB); **ZORDER** by high cardinality (e.g. `customer_id`). Today: **Liquid Clustering** for both.',
    },
    {
      id: 'recap',
      type: 'recap',
      title: 'Your tables now lay themselves out',
      points: [
        'Data skipping uses per-file min/max stats (first 32 columns) to avoid reading files.',
        'Layout decides how narrow the files’ min/max ranges are, so how much gets skipped.',
        'Partitioning: low cardinality, ≥ 1 GB partitions, no tables under 1 TB; changing the column = rewrite.',
        'ZORDER: high-cardinality columns, at most about 4 columns, rerun for new data; legacy.',
        'Liquid Clustering: `CLUSTER BY` up to 4 keys, any cardinality, keys change without rewrite.',
        '`OPTIMIZE` clusters incrementally; `OPTIMIZE FULL` reclusters everything.',
        '`CLUSTER BY AUTO` and predictive optimization (OPTIMIZE, VACUUM, ANALYZE): UC managed tables only.',
      ],
      closing: 'One more operations skill: what to do when the **compute itself** fails to start, loads the wrong library, or runs out of memory.',
    },
  ],
}
