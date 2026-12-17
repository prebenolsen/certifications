/**
 * The glossary — every term the platform expects a learner to know, defined
 * once, in one place.
 *
 * Why this file exists: content that name-drops a term it never defined is the
 * single easiest way to lose a learner. "Lakeflow Jobs" appeared 51 times
 * across the content before **Lakeflow** itself was ever explained. This file
 * is the fix and the guard rail:
 *
 * - <RichText /> underlines these terms wherever they appear in card text, so a
 *   learner who has forgotten one can click and read the definition in place.
 * - `npm run glossary` walks every card in reading order, per certification,
 *   and reports terms used *before* the lesson that introduces them — plus
 *   terms nothing introduces at all.
 *
 * Rules for adding a term:
 *
 * 1. **Vendor- and platform-specific terms only.** The learner is a data
 *    engineer: they know data, warehouses, SQL, compute, clusters, schemas,
 *    joins — and they know what Git is. Glossing those is condescending and it
 *    buries the entries that mattered. Define **Lakeflow**, **Unity Catalog**,
 *    **DBU**, **Liquid Clustering**; assume the rest.
 *    *Exception:* when the certification is **about** the thing (Git in a GitHub
 *    cert), it stops being background and gets taught properly.
 *    *Also in scope:* a generic word the platform gives a **specific** meaning —
 *    a *materialized view* in a Lakeflow pipeline is a particular managed
 *    dataset, not the textbook SQL object.
 * 2. **Proper nouns and distinctive phrases only.** "Lakeflow Pipelines", yes.
 *    "flow", "view", "sink" — no: they match ordinary prose and turn the card
 *    into a field of underlines. Define those inside the lesson that needs them.
 * 3. **Definition, not description.** One or two sentences a learner could
 *    repeat back. If it needs three, the second one belongs in `note`.
 * 4. **Cite volatile facts.** Product names drift (see the Lakeflow entries).
 *    `source` is what lets us re-verify instead of re-guessing.
 * 5. **Set `introducedIn` honestly.** A lesson that mentions the term does not
 *    introduce it. Leave it off and let the report tell the truth.
 */
import type { GlossaryTerm } from '@/types/content'

export const glossary: GlossaryTerm[] = [
  /* ---------------------------------------------------------------- */
  /* The ground floor — assume nothing                                 */
  /* ---------------------------------------------------------------- */
  {
    id: 'databricks',
    term: 'Databricks',
    definition:
      'A **cloud platform** for storing and processing very large amounts of data, and for building analytics and AI on top of that data. Databricks runs on AWS, Azure, or Google Cloud, and bills compute by the second.',
    note: 'Data on Databricks is stored as open-format files in cloud storage, normally in your own cloud account. Databricks reads and writes those files in place.',
    seeAlso: ['lakehouse', 'apache-spark', 'data-intelligence-platform'],
    introducedIn: [
      'what-is-databricks-intro',
      'what-is-databricks',
      'what-is-databricks-analyst', 'llm-basics',
    ],
  },
  {
    id: 'data-intelligence-platform',
    term: 'Data Intelligence Platform',
    definition:
      'Databricks’ name for the whole product. The name stands for one idea: data engineering, analytics, and AI share **one** platform and **one** copy of the data.',
    note: 'The newest Databricks docs say **Data + AI Platform**. Both names mean the same product.',
    seeAlso: ['databricks', 'lakehouse'],
    introducedIn: [
      'what-is-databricks-intro',
      'what-is-databricks',
      'what-is-databricks-analyst',
    ],
  },
  {
    id: 'apache-spark',
    term: 'Apache Spark',
    aliases: ['Spark'],
    definition:
      'The open-source engine that processes data on Databricks. Spark splits one large job into pieces, runs the pieces **in parallel on many machines**, and combines the results.',
    note: 'Databricks was founded by the creators of Spark. You write Spark code mainly in Python (**PySpark**) or SQL.',
    seeAlso: ['databricks', 'data-intelligence-platform'],
    introducedIn: ['what-is-databricks-intro', 'what-is-databricks', 'photon', 'platform-components'],
  },
  {
    id: 'lakehouse',
    term: 'lakehouse',
    definition:
      'A data architecture that keeps data in cheap, open cloud storage and adds what makes data warehouses reliable: transactions, quality rules, data governance, and a history of every change.',
    note: '**One copy of the data** serves both BI and AI. The older setup needs a data lake and a data warehouse, with jobs copying data between them, and the two copies drift apart.',
    seeAlso: ['delta-lake', 'unity-catalog', 'data-intelligence-platform'],
    introducedIn: [
      'lakehouse-intro',
      'what-is-databricks',
      'lakehouse-foundations',
      'what-is-databricks-analyst',
    ],
  },
  {
    id: 'dbu',
    term: 'DBU',
    aliases: ['Databricks Unit', 'DBUs'],
    definition:
      'A **Databricks Unit**: the unit in which Databricks measures and bills compute. A larger cluster uses more DBUs per hour, and a longer run uses more DBUs in total.',
    note: 'The price per DBU depends on the type of work: scheduled jobs pay less per DBU than interactive all-purpose compute. On classic compute, the cloud provider also bills you for the virtual machines.',
    seeAlso: ['databricks'],
    introducedIn: [
      'compute-intro',
      'what-is-databricks',
      'what-is-databricks-analyst',
    ],
  },

  /* ---------------------------------------------------------------- */
  /* Lakeflow — the umbrella and its four components                   */
  /* ---------------------------------------------------------------- */
  {
    id: 'lakeflow',
    term: 'Lakeflow',
    definition:
      'Databricks’ product family for data engineering, covering **ingestion**, **transformation**, and **orchestration**. Lakeflow is an umbrella name, not a single tool.',
    note: 'The four components are **Lakeflow Connect** (brings data in), **Lakeflow Pipelines** (transforms data), **Lakeflow Designer** (prepares data visually), and **Lakeflow Jobs** (schedules and runs the work).',
    seeAlso: [
      'lakeflow-connect',
      'lakeflow-pipelines',
      'lakeflow-designer',
      'lakeflow-jobs',
    ],
    introducedIn: [
      'lakeflow-intro',
      'what-is-databricks',
      'lakeflow-overview',
      'platform-components',
    ],
    source: 'https://docs.databricks.com/aws/en/data-engineering/',
  },
  {
    id: 'lakeflow-connect',
    term: 'Lakeflow Connect',
    definition:
      'The **ingestion** component of Lakeflow: built-in connectors that pull data in from databases, enterprise SaaS applications, files, and streaming sources.',
    note: '**Managed connectors** are run by Databricks. You choose a source such as Salesforce or SQL Server, and the connector loads the data once, then keeps loading only the changes. **Standard connectors** cover files and message buses such as Kafka, and you configure more yourself.',
    seeAlso: ['lakeflow', 'auto-loader'],
    introducedIn: ['lakeflow-intro', 'lakeflow-overview', 'lakeflow-connect'],
    source: 'https://docs.databricks.com/aws/en/data-engineering/',
  },
  {
    id: 'lakeflow-pipelines',
    term: 'Lakeflow Pipelines',
    aliases: [
      'Lakeflow Spark Declarative Pipelines',
      'Lakeflow Spark Declarative Pipeline',
      'Lakeflow declarative pipelines',
      'Lakeflow declarative pipeline',
      'Lakeflow pipeline',
      'declarative pipelines',
      'declarative pipeline',
    ],
    definition:
      'The **transformation** component of Lakeflow. You write a query that declares *what each table should contain*. The pipeline works out the order of the steps, processes only new or changed data where possible, retries failures, and applies data-quality rules.',
    note: 'Built on the open-source **Apache Spark Declarative Pipelines**. Earlier names are **Delta Live Tables (DLT)** and **Lakeflow Spark Declarative Pipelines**. Exam guides may use an earlier name; current docs say *Lakeflow pipelines*.',
    seeAlso: ['lakeflow', 'streaming-table', 'materialized-view', 'lakeflow-jobs'],
    introducedIn: ['lakeflow-intro', 'lakeflow-overview', 'lakeflow-pipelines', 'declarative-pipelines', 'platform-components', 'what-is-databricks'],
    source: 'https://docs.databricks.com/aws/en/ldp/concepts',
  },
  {
    id: 'lakeflow-designer',
    term: 'Lakeflow Designer',
    definition:
      'The **visual** component of Lakeflow: a drag-and-drop canvas for preparing data, which also accepts instructions in plain language. Designer generates the code behind the canvas, and Unity Catalog governs the data.',
    note: 'A workflow built in Designer is called a *visual data prep*. Databricks stores it as a notebook, and **Lakeflow Jobs** can run it on a schedule.',
    seeAlso: ['lakeflow', 'lakeflow-pipelines'],
    introducedIn: ['lakeflow-intro', 'lakeflow-overview'],
    source: 'https://docs.databricks.com/aws/en/designer/production',
  },
  {
    id: 'lakeflow-jobs',
    term: 'Lakeflow Jobs',
    aliases: ['Lakeflow Job'],
    definition:
      'The **orchestration** component of Lakeflow. Lakeflow Jobs runs your work on a schedule or a trigger, follows the dependencies between tasks, can retry failed tasks, and keeps the run history.',
    note: 'A job is a graph (DAG) of **tasks**. A task can run a notebook, a SQL query, or a pipeline, refresh a dashboard, or control the flow of the job. Formerly called **Databricks Workflows**.',
    seeAlso: ['lakeflow', 'lakeflow-pipelines'],
    introducedIn: ['lakeflow-intro', 'lakeflow-overview', 'jobs-tasks-dag', 'platform-components', 'what-is-databricks'],
    source: 'https://docs.databricks.com/aws/en/data-engineering/',
  },

  /* ---------------------------------------------------------------- */
  /* Pipeline vocabulary                                               */
  /* ---------------------------------------------------------------- */
  {
    id: 'streaming-table',
    term: 'streaming table',
    aliases: ['streaming tables'],
    definition:
      'A managed table that is filled from a source where rows are only added. **Each incoming row is processed exactly once**. Use a streaming table when new rows arrive and old rows never change.',
    seeAlso: ['materialized-view', 'lakeflow-pipelines'],
    introducedIn: ['gold-layer', 'lakeflow-pipelines', 'streaming-tables-vs-mvs', 'auto-loader', 'unity-catalog-objects', 'declarative-pipelines'],
    source: 'https://docs.databricks.com/aws/en/ldp/concepts',
  },
  {
    id: 'materialized-view',
    term: 'materialized view',
    aliases: ['materialized views'],
    definition:
      'A managed table whose contents are defined by a query. Each refresh updates the stored result to match the current source data. Use a materialized view when source rows can change.',
    note: 'A materialized view handles updates and deletes in its source, but a refresh may have to recompute old results. A **streaming table** only processes the new rows.',
    seeAlso: ['streaming-table', 'lakeflow-pipelines'],
    introducedIn: ['gold-layer', 'lakeflow-pipelines', 'streaming-tables-vs-mvs', 'views-mv-streaming', 'unity-catalog-objects', 'declarative-pipelines'],
    source: 'https://docs.databricks.com/aws/en/ldp/concepts',
  },
  {
    id: 'expectation',
    term: 'pipeline expectation',
    aliases: ['pipeline expectations'],
    definition:
      'A data-quality rule on a dataset in a Lakeflow pipeline: a SQL condition, plus what to do when a row fails it. **Warn** keeps the row and counts it, **drop** removes the row, and **fail** stops the run.',
    note: 'With warn and drop, each run records how many rows passed and failed. A `CHECK` constraint on a Delta table is different: one bad row makes the whole write fail.',
    seeAlso: ['lakeflow-pipelines'],
    introducedIn: ['bronze-to-silver', 'lakeflow-pipelines', 'declarative-pipelines'],
    source: 'https://docs.databricks.com/aws/en/ldp/concepts',
  },
  {
    id: 'auto-cdc',
    term: 'AUTO CDC',
    aliases: ['APPLY CHANGES'],
    definition:
      'A flow in a Lakeflow pipeline that applies **change data capture (CDC)** data, meaning the inserts, updates, and deletes from a source, to a target table. AUTO CDC handles changes that arrive out of order, and supports **SCD type 1** (overwrite the old value) and **SCD type 2** (keep history).',
    note: 'Replaces the `APPLY CHANGES` syntax, which still works.',
    seeAlso: ['lakeflow-pipelines'],
    introducedIn: ['apply-changes-cdc', 'pipelines-in-practice', 'delta-writes-merge', 'streaming-tables-vs-mvs'],
    source: 'https://docs.databricks.com/aws/en/ldp/concepts',
  },

  /* ---------------------------------------------------------------- */
  /* Platform foundations                                              */
  /* ---------------------------------------------------------------- */
  {
    id: 'delta-lake',
    term: 'Delta Lake',
    definition:
      'The open table format that Databricks uses by default: Parquet data files plus a **transaction log**. The log gives a table ACID transactions, a version history (time travel), and safe concurrent reads and writes.',
    seeAlso: ['unity-catalog'],
    introducedIn: ['delta-lake-intro', 'lakehouse-foundations', 'platform-components', 'what-is-databricks-analyst', 'what-is-databricks'],
  },
  {
    // In scope although the term is not Databricks-specific: governance is an
    // exam section of its own, and lessons rely on the term from Module 1.
    // No bare "governance" alias: the GitHub certs use that word differently.
    id: 'data-governance',
    term: 'data governance',
    definition:
      'Controlling **who can access which data**, and keeping a record of where the data came from and who used it.',
    note: 'On Databricks, data governance is the job of **Unity Catalog**: permissions, lineage, and audit logs.',
    seeAlso: ['unity-catalog'],
    introducedIn: ['what-is-databricks', 'lakehouse-intro', 'what-is-databricks-analyst', 'mosaic-ai-stack'],
  },
  {
    id: 'unity-catalog',
    term: 'Unity Catalog',
    aliases: ['UC'],
    definition:
      'The data governance layer for the whole platform. Unity Catalog names tables, volumes, models, and functions, controls who can use them, and records their lineage, for every workspace attached to the same metastore.',
    note: 'Every object has a three-level name: `catalog.schema.object`. The catalog level often separates environments (dev, test, prod) or business units.',
    seeAlso: ['data-governance', 'delta-lake', 'lakehouse'],
    introducedIn: ['unity-catalog-intro', 'lakehouse-foundations', 'unity-namespace', 'mosaic-ai-stack', 'unity-catalog-explained', 'what-is-databricks-analyst', 'what-is-databricks'],
  },
  {
    id: 'auto-loader',
    term: 'Auto Loader',
    definition:
      'A Databricks feature that loads files incrementally. Auto Loader finds new files as they arrive in cloud storage and loads only those. It records which files it has processed, so a restart never loads a file twice.',
    note: 'In Spark code, Auto Loader is the `cloudFiles` source. Choose Auto Loader over `COPY INTO` when files arrive continuously or in very large numbers.',
    seeAlso: ['lakeflow-connect'],
    introducedIn: [
      'lakeflow-intro',
      'what-is-databricks',
      'auto-loader',
      'ingestion-methods',
    ],
  },
  {
    id: 'medallion',
    term: 'medallion architecture',
    aliases: ['medallion'],
    definition:
      'The convention of refining data through named layers: **bronze** (raw, as ingested), **silver** (cleaned and conformed), **gold** (aggregated and business-ready).',
    note: 'The layers are a convention: Databricks does not enforce them. The layer tells a reader how far the data in a table has been cleaned.',
    introducedIn: ['medallion-intro', 'lakehouse-foundations', 'medallion'],
  },
  {
    id: 'asset-bundle',
    term: 'Databricks Asset Bundle',
    aliases: [
      'Databricks Asset Bundles',
      'Asset Bundle',
      'Asset Bundles',
      'Declarative Automation Bundle',
      'Declarative Automation Bundles',
      'DAB',
    ],
    definition:
      'A project folder that describes Databricks resources as code. Its `databricks.yml` file declares the jobs, pipelines, and dashboards, and the folder also holds their notebooks and source files. One command deploys everything to a workspace.',
    note: 'Renamed **Declarative Automation Bundles** in current docs. Exam guides may use either name, and the CLI command is still `databricks bundle`.',
    seeAlso: ['lakeflow-jobs', 'git-folder'],
    introducedIn: ['lakeflow-pipelines', 'asset-bundles', 'cicd-asset-bundles', 'lakeflow-connect', 'python-project-structure'],
  },
  {
    id: 'git-folder',
    term: 'Git folder',
    aliases: ['Git folders', 'Databricks Repos'],
    definition:
      'A workspace folder connected to a Git repository, so notebooks and files can be branched, committed, and pushed from inside Databricks.',
    note: 'Formerly **Databricks Repos**.',
    seeAlso: ['asset-bundle'],
    introducedIn: ['git-folders', 'what-is-databricks'],
  },
  {
    id: 'liquid-clustering',
    term: 'Liquid Clustering',
    definition:
      'A layout for Delta tables that stores rows with similar key values in the same files, so queries can skip files. You can change the clustering keys **without rewriting existing data**. Changing a partition column means rewriting the table.',
    seeAlso: ['delta-lake'],
    introducedIn: ['liquid-clustering', 'delta-history-maintenance', 'dimensional-modeling'],
  },
  {
    id: 'predictive-optimization',
    term: 'predictive optimization',
    definition:
      'A Unity Catalog feature that maintains managed tables automatically. Databricks decides from each table’s usage when to compact files (`OPTIMIZE`), delete unused files (`VACUUM`), and update statistics (`ANALYZE`).',
    seeAlso: ['liquid-clustering', 'unity-catalog'],
    introducedIn: ['liquid-clustering', 'delta-history-maintenance'],
  },

  /* ---------------------------------------------------------------- */
  /* Generative AI                                                     */
  /* ---------------------------------------------------------------- */
  {
    id: 'vector-search',
    term: 'Mosaic AI Vector Search',
    aliases: ['Databricks AI Search', 'Vector Search'],
    definition:
      'The managed vector database on Databricks: it indexes embeddings and answers **nearest-neighbor** queries — "which chunks are closest in meaning to this question?"',
    note: 'Renamed **Databricks AI Search** in current docs; the exam guide still says *Mosaic AI Vector Search*. The index uses **HNSW**, an approximate nearest-neighbor algorithm, with **L2 distance**. To rank by cosine similarity, normalize the embeddings first.',
    seeAlso: ['embedding', 'rag'],
    introducedIn: ['mosaic-ai-stack', 'embeddings-vectors'],
    source:
      'src_material/databricks/databricks-certified-generative-ai-engineer-associate/research/foundations.md',
  },
  {
    id: 'embedding',
    term: 'embedding',
    aliases: ['embeddings'],
    definition:
      'A list of numbers representing a piece of text, positioned so that **similar meanings sit close together**. Comparing meanings becomes measuring distance.',
    seeAlso: ['vector-search', 'rag'],
    introducedIn: ['embeddings-vectors', 'llm-basics'],
  },
  {
    id: 'rag',
    term: 'RAG',
    aliases: ['Retrieval-Augmented Generation', 'retrieval-augmented generation'],
    definition:
      '**R**etrieval-**A**ugmented **G**eneration: before answering, retrieve the relevant documents and paste them into the prompt, so the model answers from supplied facts rather than memory.',
    note: 'RAG solves *missing knowledge*. RAG does not change how the model behaves or writes; fine-tuning and system prompts do that.',
    seeAlso: ['embedding', 'vector-search'],
    introducedIn: ['rag-vs-alternatives', 'llm-basics'],
  },
  {
    id: 'foundation-model-apis',
    term: 'Foundation Model APIs',
    definition:
      'APIs for calling foundation models that Databricks hosts. There are three modes: **pay-per-token** (ready-made endpoints, the easiest start), **provisioned throughput** (dedicated capacity for production), and **AI Functions optimized models** (batch inference).',
    seeAlso: ['model-serving'],
    introducedIn: ['mosaic-ai-stack', 'embeddings-vectors'],
    source:
      'src_material/databricks/databricks-certified-generative-ai-engineer-associate/research/foundations.md',
  },
  {
    id: 'model-serving',
    term: 'Mosaic AI Model Serving',
    aliases: ['Model Serving'],
    definition:
      'The service that puts a model, or a chain of model steps, behind a REST endpoint so that an application can call it. Model Serving handles scaling, versioning, and request logging.',
    seeAlso: ['foundation-model-apis', 'mlflow'],
    introducedIn: ['analytics-ai-intro', 'mosaic-ai-stack'],
  },
  {
    id: 'mlflow',
    term: 'MLflow',
    definition:
      'An open-source tool for managing machine-learning models. MLflow records experiments, keeps model versions in Unity Catalog, and packages a model with its dependencies so that the model can be deployed.',
    seeAlso: ['model-serving', 'unity-catalog'],
    introducedIn: ['analytics-ai-intro', 'mosaic-ai-stack', 'what-is-databricks'],
  },
  /* ---------------------------------------------------------------- */
  /* Databricks SQL - the analyst's surface                            */
  /* ---------------------------------------------------------------- */
  {
    id: 'databricks-sql',
    term: 'Databricks SQL',
    definition:
      'The part of the platform for SQL analytics: the SQL editor, the SQL warehouses that run queries, AI/BI dashboards, alerts, and query history.',
    seeAlso: ['sql-warehouse', 'aibi-dashboard'],
    introducedIn: ['analytics-ai-intro', 'platform-components', 'query-profiling', 'what-is-databricks', 'what-is-databricks-analyst'],
  },
  {
    id: 'sql-warehouse',
    term: 'SQL warehouse',
    aliases: ['SQL warehouses', 'SQL Warehouse', 'SQL Warehouses'],
    definition:
      'The compute that runs SQL queries in Databricks. A SQL warehouse stores no data, because tables live in cloud storage. The choice of warehouse affects only speed, concurrency, and cost.',
    note: 'A larger size makes a heavy query faster. More clusters serve more queries at the same time. **Serverless** warehouses start in seconds, and **auto-stop** shuts down an idle warehouse so that it stops costing money.',
    seeAlso: ['databricks-sql', 'dbu', 'photon'],
    introducedIn: ['compute-intro', 'compute-choices', 'sql-warehouses', 'what-is-databricks-analyst', 'what-is-databricks'],
  },
  {
    id: 'photon',
    term: 'Photon',
    definition:
      'Databricks’ query engine, written in C++, which processes data in batches of column values instead of row by row. Photon runs the same SQL and DataFrame code as Apache Spark and returns the same results, usually faster.',
    note: 'On by default on SQL warehouses, on serverless compute, and on classic compute created in the UI, where a checkbox turns Photon off. Queries that already finish in under two seconds gain little. Photon uses DBUs at a different, usually higher, rate.',
    seeAlso: ['sql-warehouse', 'apache-spark'],
    introducedIn: ['photon', 'what-is-databricks', 'cluster-configuration'],
    source: 'https://docs.databricks.com/aws/en/compute/photon',
  },
  {
    id: 'catalog-explorer',
    term: 'Catalog Explorer',
    definition:
      'The UI for browsing everything Unity Catalog governs — catalogs, schemas, tables, views, volumes — and for reading an object’s details, permissions, and lineage.',
    seeAlso: ['unity-catalog', 'data-lineage'],
    introducedIn: ['catalog-explorer-lineage', 'access-control', 'governance-discoverability', 'what-is-databricks'],
  },
  {
    id: 'data-lineage',
    term: 'data lineage',
    definition:
      'The automatically captured graph of where a table’s data came from and what is built on it — down to column level, and including dashboards, notebooks, and jobs.',
    note: 'Databricks captures lineage from queries as they run. Upstream lineage shows where a table’s data came from. Downstream lineage shows what a change to the table could break.',
    seeAlso: ['unity-catalog', 'catalog-explorer'],
    introducedIn: [
      'unity-catalog-intro',
      'catalog-explorer-lineage',
      'governance-discoverability',
      'lineage-audit-sharing',
    ],
  },
  {
    id: 'dynamic-view',
    term: 'dynamic view',
    aliases: ['dynamic views'],
    definition:
      'A view whose results depend on **who is querying it**, branching on functions like `is_account_group_member()` or `session_user()` to filter rows or redact column values.',
    note: 'Contrast with a materialized view, which is about *when* results are computed rather than *who* may see them.',
    seeAlso: ['materialized-view', 'unity-catalog'],
    introducedIn: ['row-filters-column-masks', 'views-mv-streaming', 'unity-catalog-objects', 'fine-grained-security'],
    source: 'https://docs.databricks.com/aws/en/views/dynamic',
  },
  {
    id: 'predictive-io',
    term: 'Predictive I/O',
    definition:
      'A Photon feature that uses machine learning to read less data and to speed up updates. Predictive I/O is available on serverless and pro SQL warehouses.',
    seeAlso: ['photon', 'sql-warehouse'],
    introducedIn: ['compute-choices'],
  },
  {
    id: 'intelligent-workload-management',
    term: 'Intelligent Workload Management',
    aliases: ['IWM'],
    definition:
      'The feature of serverless SQL warehouses that predicts how much compute the incoming queries need and adds or removes clusters to match.',
    seeAlso: ['sql-warehouse'],
    introducedIn: ['compute-choices'],
  },
  {
    id: 'spark-connect',
    term: 'Spark Connect',
    definition:
      'The way a client program sends DataFrame and SQL operations to a remote Spark cluster over the network. The client does not run Spark itself, so low-level APIs such as RDDs are not available.',
    introducedIn: ['compute-choices'],
  },
  {
    id: 'init-script',
    term: 'init script',
    aliases: ['init scripts', 'cluster-scoped init script', 'global init script'],
    definition:
      'A shell script that runs on every node of a cluster while the cluster starts, before Spark starts. Teams use init scripts to install software or change system settings.',
    introducedIn: ['compute-choices', 'cluster-troubleshooting'],
    source: 'https://docs.databricks.com/aws/en/init-scripts/',
  },
  {
    id: 'workload-identity-federation',
    term: 'workload identity federation',
    definition:
      'A way for an automated pipeline to sign in to Databricks as a service principal without a stored secret. The CI system issues a short-lived token, which is exchanged for a Databricks token.',
    introducedIn: ['cli-and-cicd'],
    source: 'https://docs.databricks.com/aws/en/dev-tools/auth/oauth-federation',
  },
  {
    id: 'session-variable',
    term: 'session variable',
    aliases: ['session variables'],
    definition:
      'A typed SQL variable that exists until the session ends. `DECLARE VARIABLE` creates a session variable, and `SET VAR` changes its value.',
    introducedIn: ['sql-and-pyspark-together'],
  },
  {
    id: 'query-profile',
    term: 'query profile',
    aliases: ['Query Profiler', 'query profiler'],
    definition:
      'The breakdown of one executed query, operator by operator (scan, join, shuffle, and so on), with the time, rows, and memory each one used. The profile shows which step made the query slow.',
    note: 'Query **history** finds which query was slow and since when; the **profile** explains why that execution was slow.',
    seeAlso: ['sql-warehouse'],
    introducedIn: ['query-profiling', 'query-insights-history', 'spark-ui-bottlenecks', 'compute-choices', 'photon'],
    source: 'https://docs.databricks.com/aws/en/sql/user/queries/query-profile',
  },
  /* ---------------------------------------------------------------- */
  /* Sharing, discovery and the AI surfaces                            */
  /* ---------------------------------------------------------------- */
  {
    id: 'delta-sharing',
    term: 'Delta Sharing',
    aliases: ['OpenSharing'],
    definition:
      'An open protocol for sharing live tables with another organization without copying them: a provider grants a **share**, and the recipient queries the provider’s current data.',
    note: 'A recipient on Databricks sees the share as a catalog. A recipient on another platform connects with a credential file. Renamed **OpenSharing** in 2026 docs; exam guides say Delta Sharing.',
    seeAlso: ['marketplace', 'unity-catalog'],
    introducedIn: ['delta-sharing', 'ingestion-methods', 'unity-catalog-explained', 'lineage-audit-sharing', 'unity-catalog-objects', 'managed-tables-overhead'],
  },
  {
    id: 'marketplace',
    term: 'Databricks Marketplace',
    aliases: ['Marketplace'],
    definition:
      'An open exchange where providers publish data products such as datasets, notebooks, and models. You browse the listings from your workspace, and a shared dataset appears as a catalog that you query live.',
    note: 'Built on **Delta Sharing** (now OpenSharing), so shared datasets are not copied. Some listings give access immediately; others need the provider’s approval.',
    seeAlso: ['delta-sharing'],
    introducedIn: ['platform-components'],
    source: 'https://docs.databricks.com/aws/en/marketplace/',
  },
  {
    id: 'lakehouse-federation',
    term: 'Lakehouse Federation',
    aliases: ['foreign catalog'],
    definition:
      'Querying an external database (PostgreSQL, Snowflake, BigQuery, and others) **in place**, without copying its data. The database is registered in Unity Catalog as a *foreign catalog*, and access is read-only.',
    note: 'Best for occasional queries on modest amounts of data, because every query reads from the source system. Unity Catalog permissions still apply.',
    seeAlso: ['unity-catalog'],
    introducedIn: ['lakehouse-federation', 'joins-and-sets', 'lakeflow-connect', 'lineage-audit-sharing', 'unity-catalog-objects', 'delta-sharing'],
  },
  {
    id: 'aibi-dashboard',
    term: 'AI/BI dashboard',
    aliases: ['AI/BI dashboards', 'AI/BI Dashboards'],
    definition:
      'Databricks’ built-in dashboard product. A dashboard has a **Data tab** for its datasets (tables, views, or SQL queries) and a **Canvas tab**, where visualizations, text, and images are arranged on pages.',
    note: 'Viewers see the **published** version, which can refresh on a schedule. Its queries run either with the publisher’s credentials or with each viewer’s own permissions.',
    seeAlso: ['databricks-sql', 'genie-space'],
    introducedIn: ['analytics-ai-intro', 'aibi-dashboards', 'what-is-databricks'],
  },
  {
    id: 'genie-space',
    term: 'Genie space',
    aliases: ['Genie spaces', 'Genie Agent', 'Genie Agents', 'AI/BI Genie'],
    definition:
      'A curated area where users ask questions in plain language about a chosen set of Unity Catalog tables, and get answers back as data with the generated SQL shown.',
    note: 'Current docs call these **Genie Agents** ("formerly known as Genie Spaces"). Queries run with the asking user’s own permissions, so masks and row filters still apply.',
    seeAlso: ['trusted-asset', 'databricks-assistant'],
    introducedIn: ['analytics-ai-intro', 'genie-intro'],
    source: 'https://docs.databricks.com/aws/en/genie/set-up',
  },
  {
    id: 'trusted-asset',
    term: 'trusted asset',
    aliases: ['trusted assets', 'Trusted Assets'],
    definition:
      'A SQL query or SQL function, reviewed and approved by a person, that a Genie space uses to answer known questions. Genie then does not write its own SQL, so important metrics are always calculated the agreed way.',
    seeAlso: ['genie-space'],
    introducedIn: ['genie-build-optimize', 'genie-intro'],
  },
  {
    id: 'databricks-assistant',
    term: 'Databricks Assistant',
    aliases: ['Genie Code'],
    definition:
      'The AI assistant inside the SQL editor and notebooks that writes, explains, fixes, and optimizes queries with knowledge of your Unity Catalog tables.',
    note: 'Driven by slash commands — `/explain`, `/fix`, `/doc`, `/optimize`. Current docs call it **Genie Code**; the exam guide says Databricks Assistant.',
    seeAlso: ['genie-space', 'databricks-sql'],
    introducedIn: ['sql-warehouses', 'workspace-notebooks'],
  },
  {
    id: 'data-intelligence-engine',
    term: 'Data Intelligence Engine',
    definition:
      'The layer that learns what your organization’s data means, including its table and column names, so that the platform can answer questions asked in plain language.',
    seeAlso: ['data-intelligence-platform', 'genie-space'],
    introducedIn: ['platform-components'],
  },

  /* ---------------------------------------------------------------- */
  /* Data Engineer Associate v2 — platform, Spark, Delta              */
  /* ---------------------------------------------------------------- */
  {
    id: 'account-console',
    term: 'account console',
    definition:
      'The account-level admin UI, above any single workspace: users and groups, workspaces, Unity Catalog metastores, billing, usage dashboards and budgets.',
    introducedIn: ['what-is-databricks'],
  },
  {
    id: 'catalyst',
    term: 'Catalyst',
    aliases: ['Catalyst optimizer'],
    definition:
      'Spark’s query optimizer. Transformations are lazy, so Catalyst sees the whole plan before anything runs. Catalyst then improves the plan: it filters rows as early as possible, reads only the needed columns, and chooses join strategies.',
    note: '`df.explain()` prints the plan Catalyst chose. Catalyst optimizes DataFrame and SQL code, but not RDD code.',
    seeAlso: ['apache-spark', 'aqe'],
    introducedIn: ['how-spark-runs'],
  },
  {
    id: 'aqe',
    term: 'Adaptive Query Execution',
    aliases: ['AQE'],
    definition:
      'A Spark feature that improves the query plan while the query runs. After each shuffle, AQE checks the real data sizes and adjusts the rest of the plan: merging small partitions, switching to a broadcast join, or splitting skewed partitions.',
    note: 'On by default on Databricks. The plan made before the query starts relies on estimates, and AQE corrects that plan with measured sizes.',
    seeAlso: ['catalyst', 'spark-ui'],
    introducedIn: ['spark-tuning-basics', 'how-spark-runs'],
    source: 'https://docs.databricks.com/aws/en/optimizations/aqe',
  },
  {
    id: 'spark-ui',
    term: 'Spark UI',
    definition:
      'Spark’s web interface showing every job, stage and task of a running or finished application, with timings, shuffle sizes and spill — the place to diagnose skew and shuffle problems.',
    note: 'Available on classic compute. Serverless compute and SQL warehouses have no Spark UI; use the **query profile** there.',
    seeAlso: ['query-profile', 'aqe'],
    introducedIn: ['spark-ui-bottlenecks', 'how-spark-runs'],
  },
  {
    id: 'time-travel',
    term: 'time travel',
    definition:
      'Querying or restoring a Delta table as it was at an earlier version, with `VERSION AS OF n` or `TIMESTAMP AS OF` (and `RESTORE TABLE` to roll back).',
    note: 'Limited by retention. By default, the data files of old versions are kept for 7 days. After that, `VACUUM` can delete the files, and those versions can no longer be read.',
    seeAlso: ['delta-lake'],
    introducedIn: ['delta-lake-intro', 'lakehouse-foundations', 'delta-history-maintenance', 'platform-components', 'time-travel'],
  },
  {
    id: 'deletion-vectors',
    term: 'deletion vectors',
    aliases: ['deletion vector'],
    definition:
      'A Delta feature that records deleted or updated rows in a small side file instead of rewriting the whole data file, making `DELETE`, `UPDATE` and `MERGE` much cheaper.',
    note: 'The rows are physically removed later, when files are rewritten (for example by `OPTIMIZE` or `REORG TABLE … APPLY (PURGE)`).',
    seeAlso: ['delta-lake'],
    introducedIn: ['delta-history-maintenance'],
    source: 'https://docs.databricks.com/aws/en/delta/deletion-vectors',
  },
  {
    id: 'data-skipping',
    term: 'data skipping',
    definition:
      'Delta’s use of per-file statistics (min, max, null count — on the first 32 columns by default) to skip files that cannot contain rows matching a query’s filter.',
    note: 'Clustering (Liquid Clustering, or legacy Z-ordering) makes skipping effective by keeping similar values in the same files.',
    seeAlso: ['liquid-clustering'],
    introducedIn: ['liquid-clustering', 'delta-history-maintenance', 'query-insights-history', 'ingestion-formats'],
    source: 'https://docs.databricks.com/aws/en/delta/data-skipping',
  },
  {
    id: 'z-ordering',
    term: 'Z-ordering',
    aliases: ['ZORDER BY', 'Z-order', 'ZORDER'],
    definition:
      'The older way to store rows with similar values in the same files, applied with `OPTIMIZE table ZORDER BY (cols)`. Z-ordering works best on filter columns with many distinct values (high cardinality).',
    note: 'Not compatible with Liquid Clustering, which Databricks recommends for new tables instead of partitioning plus Z-ordering.',
    seeAlso: ['liquid-clustering', 'data-skipping'],
    introducedIn: ['delta-history-maintenance', 'liquid-clustering'],
  },
  {
    id: 'control-plane',
    term: 'control plane',
    aliases: ['compute plane', 'classic compute plane', 'serverless compute plane'],
    definition:
      'Databricks’ split of the platform: the **control plane** (web app, job scheduler, metadata) runs in Databricks’ account; the **compute plane** is where data is processed — your cloud account for classic compute, Databricks’ account for serverless.',
    note: 'Older material says *data plane* for the classic compute plane.',
    seeAlso: ['serverless-compute'],
    introducedIn: ['lakehouse-foundations'],
  },
  {
    id: 'databricks-runtime',
    term: 'Databricks Runtime',
    aliases: ['DBR'],
    definition:
      'The versioned software image on classic compute: a specific Spark version plus Databricks’ libraries and optimizations. **LTS** versions get long-term support; **ML** variants add machine-learning libraries.',
    note: 'Serverless compute is versionless: you pick an *environment version* instead.',
    seeAlso: ['photon'],
    introducedIn: ['delta-history-maintenance', 'cluster-configuration'],
  },
  {
    id: 'access-mode',
    term: 'access mode',
    aliases: ['access modes'],
    definition:
      'The compute setting that decides who may share a cluster and what code may run on it. **Standard** (formerly Shared) serves many users, isolated from each other. **Dedicated** (formerly Single user) serves one user or one group. **Auto**, the default, chooses between the two.',
    note: 'Both modes work with Unity Catalog. Standard mode does not support RDD APIs, R, or the machine-learning runtime.',
    seeAlso: ['unity-catalog'],
    introducedIn: ['cluster-configuration', 'how-spark-runs'],
    source: 'https://docs.databricks.com/aws/en/compute/access-mode-limitations',
  },
  {
    id: 'compute-policy',
    term: 'compute policy',
    aliases: ['compute policies', 'cluster policy', 'cluster policies'],
    definition:
      'A set of rules that admins define for creating compute. A policy can fix, limit, or hide settings such as instance type, number of workers, runtime, and auto-termination. Only users who are granted the policy can use it.',
    note: 'Built-in families include **Personal Compute**, **Power User Compute** and **Shared Compute**; *Unrestricted* means no policy.',
    introducedIn: ['cluster-configuration', 'what-is-databricks'],
  },
  {
    id: 'instance-pool',
    term: 'instance pool',
    aliases: ['instance pools'],
    definition:
      'A set of idle, ready-to-start cloud instances that classic clusters draw from, cutting cluster start and autoscaling time.',
    note: 'For idle instances in a pool, you pay the cloud provider for the virtual machines, but **no DBUs**.',
    introducedIn: ['cluster-configuration', 'compute-choices'],
  },
  {
    id: 'serverless-compute',
    term: 'serverless compute',
    definition:
      'Compute that Databricks runs and scales in its own account, for notebooks, jobs, and pipelines. Serverless compute starts quickly, needs no cluster configuration, and is billed in DBUs only.',
    note: 'Limits: notebooks support only Python and SQL, RDD APIs are not available, only a few Spark settings can be changed, and there is no Spark UI.',
    seeAlso: ['sql-warehouse', 'control-plane'],
    introducedIn: ['compute-choices', 'what-is-databricks', 'auto-loader'],
  },
  {
    id: 'magic-command',
    term: 'magic command',
    aliases: ['magic commands'],
    definition:
      'A `%` keyword on the first line of a notebook cell that changes how the cell runs: `%sql`, `%python`, `%md`, `%sh` (shell on the driver), `%fs` (file system), `%run` (run another notebook inline), `%pip`.',
    introducedIn: ['workspace-notebooks'],
  },
  {
    id: 'dbutils',
    term: 'dbutils',
    aliases: ['Databricks Utilities'],
    definition:
      'An object pre-loaded in every notebook with utilities for files (`dbutils.fs`), widgets, secrets, running other notebooks, and passing task values between job tasks.',
    introducedIn: ['workspace-notebooks'],
  },
  {
    id: 'secret-scope',
    term: 'secret scope',
    aliases: ['secret scopes'],
    definition:
      'A named, access-controlled store of credentials in a workspace, read with `dbutils.secrets.get(scope, key)` or the SQL `secret()` function, so passwords never appear in code. Printed values are redacted.',
    seeAlso: ['dbutils'],
    introducedIn: ['workspace-notebooks', 'jdbc-rest-ingestion'],
  },
  {
    id: 'databricks-connect',
    term: 'Databricks Connect',
    definition:
      'A client library, built on Spark Connect, that runs Spark code written in a local IDE (VS Code, PyCharm) on Databricks compute.',
    introducedIn: ['workspace-notebooks'],
    source: 'https://docs.databricks.com/aws/en/dev-tools/databricks-connect/',
  },

  /* ---------------------------------------------------------------- */
  /* Unity Catalog objects and security                               */
  /* ---------------------------------------------------------------- */
  {
    id: 'metastore',
    term: 'metastore',
    aliases: ['Unity Catalog metastore'],
    definition:
      'Unity Catalog’s top-level container for metadata and permissions. An account has one metastore per region, and the workspaces in that region attach to it. Every catalog belongs to a metastore.',
    seeAlso: ['unity-catalog'],
    introducedIn: ['unity-catalog-intro', 'unity-catalog-explained', 'unity-catalog-objects', 'what-is-databricks'],
  },
  {
    id: 'uc-volume',
    term: 'Unity Catalog volume',
    aliases: ['managed volume', 'external volume', 'managed volumes', 'external volumes'],
    definition:
      'A governed folder for **files** (not rows), addressed as `/Volumes/<catalog>/<schema>/<volume>/<path>` and secured with `READ VOLUME` and `WRITE VOLUME`. Dropping a managed volume deletes its files; dropping an external volume keeps them.',
    note: 'Volumes replace the legacy DBFS root and DBFS mounts.',
    seeAlso: ['unity-catalog', 'external-location'],
    introducedIn: ['unity-catalog-objects'],
    source: 'https://docs.databricks.com/aws/en/volumes/',
  },
  {
    id: 'storage-credential',
    term: 'storage credential',
    aliases: ['storage credentials'],
    definition:
      'A Unity Catalog object wrapping a cloud identity (an AWS IAM role, an Azure managed identity) that Databricks uses to reach cloud storage.',
    note: 'Users do not read files through a storage credential directly. An **external location** combines the credential with a storage path, and users get privileges on that location.',
    seeAlso: ['external-location'],
    introducedIn: ['unity-catalog-objects'],
  },
  {
    id: 'external-location',
    term: 'external location',
    aliases: ['external locations'],
    definition:
      'A Unity Catalog object that combines a cloud storage path with a storage credential. Privileges such as `READ FILES` and `CREATE EXTERNAL TABLE` are granted on the external location. The paths of two external locations cannot overlap.',
    seeAlso: ['storage-credential', 'uc-volume'],
    introducedIn: ['ingestion-methods', 'unity-catalog-objects'],
  },
  {
    id: 'hive-metastore',
    term: 'hive_metastore',
    aliases: ['Hive metastore'],
    definition:
      'The legacy catalog, one per workspace, that held tables before Unity Catalog. `hive_metastore` is deprecated. The SQL `DENY` statement works only there, as part of the old table access control.',
    seeAlso: ['unity-catalog'],
    introducedIn: ['unity-catalog-objects', 'access-control', 'unity-namespace'],
  },
  {
    id: 'undrop',
    term: 'UNDROP',
    definition:
      'A SQL command, `UNDROP TABLE`, that restores a dropped Unity Catalog table with its data, history, and grants. The command works within a retention window, 7 days by default.',
    introducedIn: ['unity-catalog-objects', 'managed-external-tables'],
  },
  {
    id: 'service-principal',
    term: 'service principal',
    aliases: ['service principals'],
    definition:
      'A non-human Databricks identity for automation — jobs, CI/CD, external tools. It holds privileges and credentials like a user but belongs to no person.',
    note: 'Production jobs should run as a service principal, and CI/CD should deploy as one, signing in with OAuth machine-to-machine. To make a job run as a service principal, a user needs the **Service Principal User** role on it.',
    introducedIn: ['jobs-tasks-dag', 'access-control', 'cli-and-cicd', 'what-is-databricks', 'sharing-scheduling'],
  },
  {
    id: 'metastore-admin',
    term: 'metastore admin',
    definition:
      'An optional Unity Catalog role that can manage privileges and ownership on every object in the metastore.',
    seeAlso: ['metastore'],
    introducedIn: ['access-control'],
  },
  {
    id: 'abac',
    term: 'ABAC',
    aliases: ['attribute-based access control'],
    definition:
      'Access control in Unity Catalog based on tags. A policy attached to a catalog, schema, or table applies a row filter or column mask wherever the matching **governed tag** is set, including on tables created later.',
    seeAlso: ['governed-tag', 'dynamic-view'],
    introducedIn: ['fine-grained-security', 'access-control'],
  },
  {
    id: 'governed-tag',
    term: 'governed tag',
    aliases: ['governed tags'],
    definition:
      'An account-level tag with a fixed key, allowed values and controlled assignment. ABAC policies match on them, so tagging a column is what brings it under a policy.',
    seeAlso: ['abac'],
    introducedIn: ['fine-grained-security'],
  },
  {
    id: 'system-tables',
    term: 'system tables',
    aliases: ['system table'],
    definition:
      'Read-only tables Databricks maintains in the `system` catalog, recording audit events (`system.access.audit`), billing (`system.billing.usage`), jobs (`system.lakeflow.*`), lineage, compute and query history.',
    introducedIn: ['monitoring-jobs', 'lineage-audit-sharing', 'what-is-databricks'],
  },
  {
    id: 'workspace-catalog-binding',
    term: 'workspace-catalog binding',
    aliases: ['catalog binding'],
    definition:
      'Restricting a catalog to named workspaces (optionally read-only). By default every catalog in a metastore is reachable from every attached workspace.',
    introducedIn: ['lineage-audit-sharing', 'unity-catalog-objects'],
  },

  /* ---------------------------------------------------------------- */
  /* Ingestion and streaming                                          */
  /* ---------------------------------------------------------------- */
  {
    id: 'structured-streaming',
    term: 'Structured Streaming',
    definition:
      'Spark’s streaming engine. It treats a stream as an ever-growing table and runs ordinary DataFrame or SQL queries on it incrementally, in micro-batches, tracking progress in a checkpoint.',
    seeAlso: ['auto-loader', 'checkpoint-location'],
    introducedIn: ['streaming-basics', 'lakeflow-overview'],
  },
  {
    id: 'checkpoint-location',
    term: 'checkpoint location',
    aliases: ['checkpointLocation'],
    definition:
      'The directory where a streaming query (Auto Loader included) records its state and what it has processed. A restarted query continues from the checkpoint. Deleting the checkpoint makes the query start again from the beginning.',
    seeAlso: ['structured-streaming'],
    introducedIn: ['streaming-basics', 'auto-loader'],
  },
  {
    id: 'available-now',
    term: 'availableNow',
    aliases: ['Trigger.AvailableNow'],
    definition:
      'A streaming trigger that processes everything available when it starts, then stops — streaming code run as an incremental batch job. Replaces the deprecated `trigger(once=True)`.',
    seeAlso: ['structured-streaming'],
    introducedIn: ['streaming-basics', 'compute-choices'],
  },
  {
    id: 'read-files',
    term: 'read_files',
    definition:
      'A Databricks SQL table-valued function that reads files under a path into rows, with format options as arguments. `STREAM read_files(...)` reads incrementally with Auto Loader.',
    introducedIn: ['ingestion-methods', 'reading-files', 'ingestion-patterns'],
    source: 'https://docs.databricks.com/aws/en/sql/language-manual/functions/read_files',
  },
  {
    id: 'copy-into',
    term: 'COPY INTO',
    definition:
      'An idempotent SQL command that loads files from cloud storage or a volume into a Delta table, skipping files already loaded into that table.',
    introducedIn: ['copy-into', 'lakeflow-overview'],
    source: 'https://docs.databricks.com/aws/en/sql/language-manual/delta-copy-into',
  },
  {
    id: 'rescued-data',
    term: 'rescued data column',
    aliases: ['_rescued_data'],
    definition:
      'A column added by Auto Loader and `read_files` that keeps, as JSON, any values that did not fit the schema (wrong type, unexpected field) — so nothing is silently dropped.',
    seeAlso: ['auto-loader'],
    introducedIn: ['reading-files', 'auto-loader'],
  },
  {
    id: 'file-events',
    term: 'file events',
    aliases: ['managed file events'],
    definition:
      'A Unity Catalog setting, turned on once per external location, that lets Auto Loader learn about new files from cloud storage notifications instead of listing directories. Databricks recommends file events for most workloads.',
    seeAlso: ['auto-loader', 'external-location'],
    introducedIn: ['auto-loader'],
    source: 'https://docs.databricks.com/aws/en/ingestion/cloud-object-storage/auto-loader/file-notification-mode',
  },
  {
    id: 'managed-connector',
    term: 'managed connector',
    aliases: ['managed connectors'],
    definition:
      'A Lakeflow Connect connector that Databricks hosts and runs: point it at a SaaS app or database and it ingests a snapshot, then incremental changes, into streaming tables — no pipeline code.',
    seeAlso: ['lakeflow-connect', 'standard-connector'],
    introducedIn: ['ingestion-patterns', 'lakeflow-connect', 'lakeflow-overview'],
  },
  {
    id: 'standard-connector',
    term: 'standard connector',
    aliases: ['standard connectors'],
    definition:
      'The exam guide’s name for Lakeflow Connect’s customizable layer: Auto Loader for cloud storage, plus Structured Streaming sources such as Kafka, where you write and own the ingestion code.',
    seeAlso: ['managed-connector', 'auto-loader'],
    introducedIn: ['ingestion-patterns', 'lakeflow-connect', 'lakeflow-overview'],
  },
  {
    id: 'ingestion-gateway',
    term: 'ingestion gateway',
    definition:
      'The always-on part of a Lakeflow Connect database connector: it extracts snapshots and change data from the source into staging, for the ingestion pipeline to apply.',
    seeAlso: ['managed-connector'],
    introducedIn: ['lakeflow-connect'],
  },
  {
    id: 'partner-connect',
    term: 'Partner Connect',
    definition:
      'A workspace feature that creates a trial account with a technology partner (for example, the ingestion vendor Fivetran) and connects the partner’s tool to Databricks.',
    introducedIn: ['lakeflow-connect'],
  },

  /* ---------------------------------------------------------------- */
  /* Lakeflow Jobs                                                    */
  /* ---------------------------------------------------------------- */
  {
    id: 'job-cluster',
    term: 'job cluster',
    aliases: ['job clusters'],
    definition:
      'Classic compute defined inside a job: created when a run starts, terminated when it ends, and billed at the cheaper jobs rate. Tasks can share one within a run.',
    seeAlso: ['lakeflow-jobs', 'serverless-compute'],
    introducedIn: ['what-is-databricks', 'compute-choices', 'jobs-tasks-dag', 'compute-intro'],
  },
  {
    id: 'task-values',
    term: 'task values',
    aliases: ['task value', 'dbutils.jobs.taskValues'],
    definition:
      'Small values, such as a row count or a status flag, that one job task sets with `dbutils.jobs.taskValues.set` and later tasks read. A task value can hold at most 48 KiB; pass datasets through tables instead.',
    seeAlso: ['dynamic-value-reference'],
    introducedIn: ['job-parameters', 'workspace-notebooks'],
    source: 'https://docs.databricks.com/aws/en/jobs/task-values',
  },
  {
    id: 'dynamic-value-reference',
    term: 'dynamic value reference',
    aliases: ['dynamic value references'],
    definition:
      '`{{…}}` placeholders in job and task settings that resolve when the run starts, such as `{{job.run_id}}`, `{{job.start_time.iso_date}}` or `{{tasks.ingest.values.row_count}}`.',
    seeAlso: ['task-values'],
    introducedIn: ['job-parameters'],
    source: 'https://docs.databricks.com/aws/en/jobs/dynamic-value-references',
  },
  {
    id: 'repair-run',
    term: 'repair run',
    aliases: ['repair runs'],
    definition:
      'Rerunning only the unsuccessful tasks of a job run and the tasks that depend on them. Successful tasks keep their results.',
    seeAlso: ['lakeflow-jobs'],
    introducedIn: ['control-flow', 'monitoring-jobs', 'jobs-tasks-dag'],
  },
  {
    id: 'file-arrival-trigger',
    term: 'file arrival trigger',
    aliases: ['file arrival triggers'],
    definition:
      'A job trigger that starts a run when new files land in a Unity Catalog volume or external location.',
    seeAlso: ['table-update-trigger'],
    introducedIn: ['triggers-scheduling'],
    source: 'https://docs.databricks.com/aws/en/jobs/file-arrival-triggers',
  },
  {
    id: 'table-update-trigger',
    term: 'table update trigger',
    aliases: ['table update triggers'],
    definition:
      'A job trigger that starts a run when the Unity Catalog tables it watches are updated. You choose whether one updated table is enough or all of them must be updated.',
    seeAlso: ['file-arrival-trigger'],
    introducedIn: ['triggers-scheduling'],
    source: 'https://docs.databricks.com/aws/en/jobs/trigger-table-update',
  },
  {
    id: 'quartz-cron',
    term: 'Quartz cron',
    definition:
      'The cron format used by Databricks job, alert, and dashboard schedules. It starts with a **seconds** field and uses `?` for "no specific value". For example, `0 30 2 * * ?` means 02:30 every day.',
    introducedIn: ['triggers-scheduling', 'gold-layer'],
    source: 'https://docs.databricks.com/aws/en/jobs/scheduled',
  },
  {
    id: 'sql-alert',
    term: 'SQL alert',
    aliases: ['SQL alerts', 'Databricks SQL alert'],
    definition:
      'A scheduled SQL query with a condition. When the query result meets the condition, Databricks notifies the recipients (by email, Slack, or webhook). It can notify them again when the result returns to normal.',
    introducedIn: ['alerts', 'job-notifications', 'jobs-tasks-dag'],
    source: 'https://docs.databricks.com/aws/en/sql/user/alerts/',
  },
  {
    id: 'notification-destination',
    term: 'notification destination',
    aliases: ['notification destinations'],
    definition:
      'An admin-configured Slack, Microsoft Teams, PagerDuty or webhook target that jobs, alerts and dashboards can send notifications to. Email needs no destination.',
    introducedIn: ['job-notifications'],
  },

  /* ---------------------------------------------------------------- */
  /* CI/CD and optimization                                           */
  /* ---------------------------------------------------------------- */
  {
    id: 'databricks-cli',
    term: 'Databricks CLI',
    definition:
      'The command-line tool `databricks`, which calls the Databricks REST API. CI/CD pipelines use its bundle commands, `databricks bundle validate`, `deploy`, and `run`, to check, deploy, and run a project.',
    seeAlso: ['asset-bundle'],
    introducedIn: ['cli-and-cicd', 'asset-bundles'],
    source: 'https://docs.databricks.com/aws/en/dev-tools/cli/',
  },
  {
    id: 'deployment-mode',
    term: 'deployment mode',
    definition:
      'A setting on a bundle target. `mode: development` adds `[dev <user>]` to resource names and pauses schedules and triggers. `mode: production` adds checks, for example that the deployment comes from the configured Git branch.',
    seeAlso: ['asset-bundle'],
    introducedIn: ['cli-and-cicd'],
    source: 'https://docs.databricks.com/aws/en/dev-tools/bundles/deployment-modes',
  },
  {
    id: 'disk-cache',
    term: 'disk cache',
    aliases: ['Delta cache'],
    definition:
      'An automatic cache on Databricks that keeps copies of remote Parquet files, including Delta data, on the workers’ local SSDs. The disk cache needs no code and never returns outdated data, because it detects changed source files.',
    seeAlso: ['spark-cache'],
    introducedIn: ['query-insights-history', 'caching'],
    source: 'https://docs.databricks.com/aws/en/optimizations/disk-cache',
  },
  {
    id: 'spark-cache',
    term: 'Spark cache',
    definition:
      'A DataFrame or query result that you choose to keep in executor memory or on disk, with `df.cache()`, `persist()`, or `CACHE TABLE`. The DataFrame methods fill the cache when an action first runs. The Spark cache does not update when the source data changes.',
    seeAlso: ['disk-cache'],
    introducedIn: ['caching'],
  },
]

/** Lookup by id, for `seeAlso` resolution. */
export const glossaryById = new Map(glossary.map((t) => [t.id, t]))
