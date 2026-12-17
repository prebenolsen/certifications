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
    'How Delta skips files, why the data layout decides how many files can be skipped, how partitioning, ZORDER and Liquid Clustering differ, and which maintenance Databricks runs for you.',
  status: 'complete',
  cards: [
    {
      id: 'hook',
      type: 'scenario',
      eyebrow: 'Why this matters',
      title: 'The partition column that no longer fits the queries',
      body: 'Two years ago, a team partitioned its events table by `country`, so the rows of each country are stored in a separate folder. Most queries filtered by country then, and each query read only one folder.\n\nToday, 80% of the queries filter by `event_date` instead. Every country folder contains every date, so these queries have to read from **all** the folders. The small countries have also left thousands of tiny files. Changing the partition column means **rewriting the whole table**.\n\nThe way a table’s rows are arranged in files is called its **layout**, and the layout decides how much data each query reads. With **Liquid Clustering**, a team can change the layout later without rewriting the whole table.',
      atWork: 'On a table that has been in use for years, the original partition column often no longer matches the way people query the table.',
    },
    {
      id: 'concept-data-skipping',
      type: 'concept',
      title: 'Data skipping: how Delta avoids reading files',
      body: 'For every data file it writes, Delta records **statistics** in the transaction log: the number of rows, plus the **minimum value**, **maximum value** and **null count** of each column. By default, Delta records the column statistics for the **first 32 columns** of the schema. The table properties `delta.dataSkippingNumIndexedCols` and `delta.dataSkippingStatsColumns` change which columns are included.\n\nA query with `WHERE event_date = \'2026-03-14\'` first compares that date with the minimum and maximum of each file. Delta **skips every file** whose range cannot contain the date, without opening the file.\n\nOn Unity Catalog managed tables, predictive optimization (automatic maintenance, covered later in this lesson) can also collect statistics on frequently filtered columns beyond the first 32.',
      takeaways: [
        'Delta stores the min, max and null count per file, for the first 32 columns by default.',
        'Files whose range cannot contain the filter value are never read.',
        'Place columns that are often used in filters among the first 32.',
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
      title: 'Bolted shelves and movable shelves',
      body: '**Partitioning** is like a supermarket with its shelves bolted to the floor. When customers start to shop differently, moving the shelves means closing the store for a rebuild.\n\n**Liquid Clustering** is like a supermarket with movable shelves. The staff can rearrange the shelves a few at a time while the store stays open.',
      mapping: [
        { from: 'Shelves bolted to the floor', to: 'Partitioning: one fixed folder per value' },
        { from: 'Moving shelves while the store is open', to: 'Changing clustering keys without rewriting the table' },
        { from: 'What customers shop for', to: 'The columns queries filter on' },
      ],
    },
    {
      id: 'concept-partitioning',
      type: 'concept',
      title: 'Partitioning: one folder per value',
      body: '`PARTITIONED BY (country)` stores the rows of each country in a separate folder (`country=NO/`, `country=SE/`). A filter on the partition column reads only the matching folders.\n\nPartitioning helps only in a narrow case. Databricks gives this guidance:\n\n• **Do not partition tables under 1 TB.** From 1 TB to 100 TB, use Liquid Clustering instead. Partitioning might help from 100 TB.\n• Make sure **each partition holds at least 1 GB**.\n• Partition only by columns with **low or known cardinality**. Cardinality is the number of distinct values in a column.\n\nPartitioning by a high-cardinality column, such as `customer_id` or a timestamp, creates thousands of folders with tiny files. Opening that many files makes queries slow. Changing the partition column means rewriting the table.',
      takeaways: [
        'A partition column needs low cardinality and at least 1 GB of data per partition.',
        'Do not partition tables under 1 TB.',
        'Changing the partition column requires a full rewrite of the table.',
      ],
    },
    {
      id: 'concept-zorder',
      type: 'concept',
      title: 'ZORDER: similar values in the same files',
      body: 'Module 1 introduced `OPTIMIZE events ZORDER BY (customer_id)`, which stores rows with similar `customer_id` values in the same files, so that data skipping works.\n\nZORDER suits **high-cardinality** filter columns, which are unsuitable for partitioning. Each extra column makes ZORDER less effective, so use only the columns that queries filter on most. A column without statistics gains nothing.\n\nZORDER has three weaknesses:\n\n• New data is not Z-ordered until `OPTIMIZE … ZORDER BY` runs again.\n• Predictive optimization does not run ZORDER, so you have to schedule the reruns yourself.\n• ZORDER **cannot be combined with Liquid Clustering**.',
      takeaways: [
        'Use ZORDER on a few high-cardinality filter columns. Each extra column makes ZORDER less effective.',
        'ZORDER runs as part of `OPTIMIZE`. New data stays unordered until the next run.',
        'ZORDER is the older approach. Databricks recommends Liquid Clustering instead.',
      ],
    },
    {
      id: 'mistake-cardinality',
      type: 'mistake',
      title: 'Mixing up high and low cardinality',
      myth: '“High cardinality means a value repeats a lot, so partition by `customer_id` and Z-order by `country`.”',
      reality: '**Cardinality** is the number of **distinct** values in a column. `country` has a few hundred distinct values, so its cardinality is **low**, and partitioning can use it. `customer_id` has millions of distinct values, so its cardinality is **high**. Partitioning by `customer_id` would create millions of tiny folders.\n\nIn the older approach, `customer_id` is a ZORDER column. Liquid Clustering handles both kinds of columns.',
    },
    {
      id: 'concept-liquid',
      type: 'concept',
      title: 'What Liquid Clustering does',
      body: '**Liquid Clustering** is the layout technique Databricks recommends **for all new tables**, including streaming tables and materialized views. You declare up to **four** clustering keys with `CLUSTER BY`. Databricks then stores rows with similar key values in the same files, so data skipping works on those columns.\n\nLiquid Clustering has three advantages over partitioning and ZORDER:\n\n• **Any cardinality**: there is no folder per value, so a high-cardinality key does not create thousands of tiny files.\n• **Keys can change**: `ALTER TABLE … CLUSTER BY (…)` does not rewrite existing data.\n• **Incremental work**: `OPTIMIZE` does not rewrite files that are already well clustered.\n\nA clustering key must be a column that has statistics. Liquid Clustering cannot be combined with partitioning or ZORDER on the same table.',
      takeaways: [
        '`CLUSTER BY` takes up to four keys of any cardinality.',
        'Clustering keys can change without rewriting the table.',
        'For new tables, Liquid Clustering replaces partitioning and ZORDER.',
      ],
    },
    {
      id: 'diagram-layouts',
      type: 'diagram',
      title: 'Partitioning and ZORDER vs Liquid Clustering',
      spec: {
        kind: 'compare',
        left: {
          label: 'Partitioning + ZORDER',
          sublabel: 'older approach',
          tone: 'neutral',
          items: [
            'Partition: low-cardinality column, at least 1 GB per partition, not under 1 TB',
            'ZORDER: high-cardinality columns, must be rerun to cover new data',
            'Changing the partition column means rewriting the table',
          ],
        },
        right: {
          label: 'Liquid Clustering',
          sublabel: 'recommended for new tables',
          tone: 'good',
          items: [
            'One mechanism, up to 4 keys, any cardinality',
            'Incremental: `OPTIMIZE` rewrites only the files that need it',
            'Keys change with `ALTER TABLE`, without a rewrite',
            '`CLUSTER BY AUTO` lets Databricks choose the keys',
          ],
        },
      },
      caption: 'Liquid Clustering cannot be combined with partitioning or ZORDER on the same table.',
    },
    {
      id: 'concept-optimize-clustering',
      type: 'concept',
      title: 'How clustering is applied to the data',
      body: 'Declaring clustering keys on an existing table does not move any rows. Rows are clustered in three ways:\n\n• **`OPTIMIZE table`** clusters the data on the declared keys. The work is **incremental**: files that are already well clustered are not rewritten.\n• **`OPTIMIZE table FULL`** (Databricks Runtime 16.0 and above) also reclusters existing data that does not follow the current keys. Use `FULL` after you enable clustering on an existing table or change the keys.\n• **Clustering on write**: inserts, appends and `CREATE TABLE … AS SELECT` (CTAS) cluster the data as they write it, but only when the amount of data exceeds a size threshold. Small writes wait for the next `OPTIMIZE`.\n\nOn a clustered table, `OPTIMIZE` still merges small files, as described in Module 1.',
      takeaways: [
        '`OPTIMIZE` clusters data incrementally and merges small files.',
        '`OPTIMIZE … FULL` also reclusters existing data. Run it after changing the keys.',
      ],
    },
    {
      id: 'example-liquid',
      type: 'example',
      title: 'Declaring, applying and changing clustering keys',
      intro: 'The clustering of one table over two years:',
      code: {
        language: 'sql',
        content:
          'CREATE TABLE main.web.events (\n  event_date DATE, country STRING, user_id BIGINT, payload STRING\n) CLUSTER BY (event_date, country);\n\nOPTIMIZE main.web.events;            -- incremental: clusters new data\n\n-- Two years later, queries filter by user_id instead of country:\nALTER TABLE main.web.events CLUSTER BY (event_date, user_id);\nOPTIMIZE main.web.events FULL;       -- recluster existing data on the new keys\n\nALTER TABLE main.web.events CLUSTER BY NONE;   -- turn clustering off (no rewrite)\n\n-- Or let Databricks choose the keys:\nCREATE TABLE main.web.events_v2 (...) CLUSTER BY AUTO;',
      },
      explanation: '`ALTER TABLE` changes only the table’s metadata. New data follows the new keys. Existing data keeps its old layout until `OPTIMIZE … FULL` reclusters it.',
    },
    {
      id: 'tf-rewrite',
      type: 'truefalse',
      statement:
        'Changing the clustering columns of a liquid-clustered table requires rewriting the entire table before the ALTER TABLE statement completes.',
      answer: false,
      explanation: '`ALTER TABLE … CLUSTER BY (…)` changes the keys **without** rewriting data. Later writes and `OPTIMIZE` runs use the new keys. Existing data keeps its old layout until `OPTIMIZE … FULL` reclusters it. Changing a **partition** column, by contrast, does require rewriting the table.',
    },
    {
      id: 'concept-auto',
      type: 'concept',
      title: 'Automatic liquid clustering: Databricks chooses the keys',
      body: 'With **automatic liquid clustering** (`CLUSTER BY AUTO`), Databricks chooses the clustering keys from the table’s **query history**, based on the columns that queries filter on. Databricks changes the keys only when the expected savings on queries are larger than the cost of reclustering.\n\nAutomatic liquid clustering requires a **Unity Catalog managed table** with **predictive optimization** enabled. The feature works for regular tables, materialized views and streaming tables.\n\nAutomatic liquid clustering is **opt-in**. A table created without a `CLUSTER BY` clause is not clustered automatically.',
      takeaways: [
        '`CLUSTER BY AUTO` chooses clustering keys from the table’s query history.',
        '`CLUSTER BY AUTO` requires a Unity Catalog managed table with predictive optimization.',
        'Automatic liquid clustering is opt-in, not the default.',
      ],
    },
    {
      id: 'concept-po',
      type: 'concept',
      title: 'Predictive optimization: automatic table maintenance',
      body: 'Delta tables need three kinds of regular maintenance:\n\n• **`OPTIMIZE`** merges small files and clusters the data.\n• **`VACUUM`** deletes data files that the table no longer uses, once they are older than the retention period.\n• **`ANALYZE`** updates statistics.\n\nA fixed schedule runs these operations too often on some tables, which wastes compute, and too rarely on others, which makes queries slow.\n\n**Predictive optimization** decides for each table when an operation is worth its cost, and runs it on serverless compute billed to your account. `system.storage.predictive_optimization_operations_history` lists the operations.\n\nPredictive optimization supports **Unity Catalog managed tables only**. The feature is **enabled by default**. A catalog, schema or table can override the setting, for example with `ALTER CATALOG … DISABLE PREDICTIVE OPTIMIZATION`.',
      takeaways: [
        'Predictive optimization runs `OPTIMIZE`, `VACUUM` and `ANALYZE` when a table needs them.',
        'Predictive optimization works on Unity Catalog managed tables only, and is on by default.',
        '`CLUSTER BY AUTO` depends on predictive optimization.',
      ],
    },
    {
      id: 'tf-po-external',
      type: 'truefalse',
      statement:
        'Predictive optimization automatically runs OPTIMIZE and VACUUM on both managed and external Unity Catalog tables.',
      answer: false,
      explanation: 'Predictive optimization supports **Unity Catalog managed tables only**. Databricks controls the files of a managed table, so it can safely compact, cluster, analyze and vacuum them. The owner of an external table has to schedule that maintenance.',
    },
    {
      id: 'mistake-partition-reflex',
      type: 'mistake',
      title: 'Choosing partition columns for every big table',
      myth: '“This new table will be big, so the first design decision is the partition columns.”',
      reality: 'For new tables, Databricks recommends **Liquid Clustering**, with keys you choose or with `CLUSTER BY AUTO`. Partitioning might help on tables of 100 TB or more, with a low-cardinality column and at least 1 GB per partition. Even for those tables, Databricks recommends trying Liquid Clustering first.',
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
        a: 'About 20 million distinct values would create millions of tiny folders, and changing the partition column later would mean rewriting the table.',
        b: 'Liquid Clustering handles high- and low-cardinality keys together, and keys can change later without rewriting the table.',
        c: 'Liquid Clustering cannot be combined with partitioning or ZORDER on the same table.',
        d: 'Every file has statistics, but without clustering most files contain a wide range of values, so few files can be skipped.',
      },
      explanation: '**Liquid Clustering** (`CLUSTER BY`) is the layout Databricks recommends for new tables. Rows with similar key values are stored in the same files, so queries that filter on `customer_id` or `order_date` can skip most files. Liquid Clustering takes up to four keys of any cardinality, and `ALTER TABLE … CLUSTER BY` changes the keys without a rewrite. Partitioning suits only low-cardinality columns, and cannot be combined with Liquid Clustering.',
      examObjective: 'Understand the features of Liquid Clustering and predictive optimization.',
    },
    {
      id: 'mcq-po',
      type: 'mcq',
      question: 'A team owns hundreds of Unity Catalog managed tables. Some are queried constantly, others rarely. The team wants small files merged, statistics updated and old files deleted with minimal engineering effort, and with compute spent only where it is worth the cost. What fits best?',
      options: [
        { id: 'a', text: 'A nightly job running OPTIMIZE and VACUUM on every table in a loop.' },
        { id: 'b', text: 'Rely on predictive optimization, which schedules OPTIMIZE, VACUUM and ANALYZE per table based on usage.' },
        { id: 'c', text: 'Document a runbook and have the on-call engineer run maintenance manually.' },
        { id: 'd', text: 'Disable VACUUM so no cleanup is ever needed.' },
      ],
      correct: ['b'],
      optionFeedback: {
        a: 'A nightly loop works, but it also spends compute on tables that nobody queries.',
        b: 'Predictive optimization decides per table when maintenance is worth its cost. It supports Unity Catalog managed tables and is on by default.',
        c: 'Running maintenance by hand on hundreds of tables takes a lot of engineering time, which the team wants to avoid.',
        d: 'Without `VACUUM`, unused data files are never deleted and storage costs keep growing.',
      },
      explanation: '**Predictive optimization** automatically runs `OPTIMIZE`, `VACUUM` and `ANALYZE` on Unity Catalog managed tables. Each table’s actual usage decides when maintenance is worth its cost, so the team does not have to build or run maintenance jobs. Predictive optimization is enabled by default.',
      examObjective: 'Understand the features of Liquid Clustering and predictive optimization.',
    },
    {
      id: 'flash-liquid',
      type: 'flashcard',
      front: 'A table’s queries start to filter on a different column. What does changing the layout require with partitioning, and with Liquid Clustering?',
      back: '**Partitioning**: a rewrite of the whole table.\n**Liquid Clustering**: `ALTER TABLE … CLUSTER BY` with the new keys. New data follows the new keys, and `OPTIMIZE … FULL` reclusters the existing data.',
    },
    {
      id: 'flash-cardinality',
      type: 'flashcard',
      front: 'Which layout technique fits a low-cardinality column, and which fits a high-cardinality column? Answer for the older approach and for today.',
      back: 'Older approach: **partition** by a low-cardinality column (such as `country`, with at least 1 GB per partition and no tables under 1 TB), and use **ZORDER** on a high-cardinality column (such as `customer_id`).\nToday: **Liquid Clustering** for both.',
    },
    {
      id: 'recap',
      type: 'recap',
      title: 'You can now choose a layout for a Delta table',
      points: [
        'Data skipping uses the min and max values of each file (first 32 columns by default) to avoid reading files.',
        'The layout decides how narrow each file’s range is, and so how many files a query can skip.',
        'Partitioning needs a low-cardinality column and at least 1 GB per partition. Do not partition tables under 1 TB, and use Liquid Clustering instead up to 100 TB. Changing the partition column means rewriting the table.',
        'ZORDER is the older approach for high-cardinality columns. Use few columns, and rerun ZORDER for new data.',
        'Liquid Clustering takes up to four keys of any cardinality, and the keys can change without a rewrite.',
        '`OPTIMIZE` clusters incrementally. `OPTIMIZE … FULL` also reclusters existing data.',
        '`CLUSTER BY AUTO` and predictive optimization work only on Unity Catalog managed tables.',
      ],
      closing: 'Next: what to do when the **compute itself** fails to start, loads the wrong library version, or runs out of memory.',
    },
  ],
}
