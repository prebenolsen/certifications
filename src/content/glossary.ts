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
      'A **cloud platform** for storing and processing very large amounts of data, and for building analytics and AI on top of it. It runs on AWS, Azure, or Google Cloud and rents you compute by the second.',
    note: 'You never load data *into* Databricks — your data stays in **your** cloud storage in open formats, and Databricks reads it where it lies.',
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
      "Databricks' name for the product as a whole. The claim behind the name: data engineering, analytics, and AI belong on **one** platform over **one** copy of the data.",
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
      'The open-source engine that does the processing. Its trick is **splitting one big job across many machines**: the work is broken into pieces, the pieces run in parallel, and the results are combined.',
    note: 'Databricks was founded by Spark’s creators. You write Spark code in Python (**PySpark**) or SQL; Databricks runs it.',
    seeAlso: ['databricks', 'data-intelligence-platform'],
    introducedIn: ['what-is-databricks-intro', 'what-is-databricks', 'photon', 'platform-components'],
  },
  {
    id: 'lakehouse',
    term: 'lakehouse',
    definition:
      'Cheap, open, hold-anything cloud storage **plus** the discipline that made data warehouses trustworthy — transactions, quality rules, governance, and a full record of what changed.',
    note: 'The point is **one copy of the data** serving BI and AI alike, instead of a warehouse and a lake with jobs copying between them and drifting apart.',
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
      'A **Databricks Unit** — the unit compute is billed in, roughly "how much processing did that consume". Bigger or longer-running clusters burn more.',
    note: 'Every cluster decision is therefore a cost decision.',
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
      "Databricks' unified data engineering solution — one product family covering **ingestion**, **transformation**, and **orchestration**. It is an umbrella name, not a single tool.",
    note: 'Four components sit under it: **Lakeflow Connect** (get data in), **Lakeflow Pipelines** (transform it), **Lakeflow Designer** (build visually), and **Lakeflow Jobs** (schedule and orchestrate). Whenever you see "Lakeflow *something*", it is one of these four.',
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
    note: '**Managed connectors** are fully hosted — point one at Salesforce or SQL Server and it ingests, including incremental change capture. **Standard connectors** cover files and message buses, where you configure more yourself.',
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
      'The **transformation** component of Lakeflow. You declare *what each table should contain* as a query; the engine derives the dependency graph, runs it incrementally, retries failures, and enforces data-quality rules.',
    note: 'Built on **Apache Spark Declarative Pipelines**. Formerly **Delta Live Tables (DLT)**, then **Lakeflow Spark Declarative Pipelines** — the exam guide still uses the longer name; the product now says *Lakeflow pipelines*.',
    seeAlso: ['lakeflow', 'streaming-table', 'materialized-view', 'lakeflow-jobs'],
    introducedIn: ['lakeflow-intro', 'lakeflow-overview', 'lakeflow-pipelines', 'declarative-pipelines', 'platform-components', 'what-is-databricks'],
    source: 'https://docs.databricks.com/aws/en/ldp/concepts',
  },
  {
    id: 'lakeflow-designer',
    term: 'Lakeflow Designer',
    definition:
      'The **visual** component of Lakeflow: a drag-and-drop (or natural-language) surface for building data preparation flows, which generates production-grade pipeline code governed by Unity Catalog.',
    note: 'It is a front end onto Lakeflow Pipelines, not a separate engine — the output is a real pipeline.',
    seeAlso: ['lakeflow', 'lakeflow-pipelines'],
    introducedIn: ['lakeflow-intro', 'lakeflow-overview'],
    source: 'https://docs.databricks.com/aws/en/data-engineering/',
  },
  {
    id: 'lakeflow-jobs',
    term: 'Lakeflow Jobs',
    aliases: ['Lakeflow Job'],
    definition:
      'The **orchestration** component of Lakeflow: runs your work on a schedule or a trigger, respects dependencies between tasks, retries failures, and keeps the run history.',
    note: 'A job is a graph (DAG) of **tasks** — notebook, SQL, dashboard, pipeline, plus control-flow tasks. Formerly called **Databricks Workflows**.',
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
      'A managed table fed by an append-only source, where **each incoming record is processed exactly once**. Use it when new rows arrive and old rows never change.',
    seeAlso: ['materialized-view', 'lakeflow-pipelines'],
    introducedIn: ['gold-layer', 'lakeflow-pipelines', 'streaming-tables-vs-mvs', 'auto-loader', 'unity-catalog-objects', 'declarative-pipelines'],
    source: 'https://docs.databricks.com/aws/en/ldp/concepts',
  },
  {
    id: 'materialized-view',
    term: 'materialized view',
    aliases: ['materialized views'],
    definition:
      'A managed table whose contents are defined by a query and **recomputed as needed** so they reflect the current state of the source data. Use it when upstream rows can change.',
    note: 'The trade-off against a **streaming table**: a materialized view can absorb updates and deletes, but may have to recompute rather than just append.',
    seeAlso: ['streaming-table', 'lakeflow-pipelines'],
    introducedIn: ['gold-layer', 'lakeflow-pipelines', 'streaming-tables-vs-mvs', 'views-mv-streaming', 'unity-catalog-objects', 'declarative-pipelines'],
    source: 'https://docs.databricks.com/aws/en/ldp/concepts',
  },
  {
    id: 'expectation',
    term: 'pipeline expectation',
    aliases: ['pipeline expectations'],
    definition:
      'A declarative data-quality rule attached to a dataset in a Lakeflow pipeline: a SQL boolean condition plus what to do when a row fails it — **warn** (count it), **drop** it, or **fail** the run.',
    note: 'The point is that quality becomes *measurable per run*, not just enforced. Table `CHECK` constraints reject bad writes; expectations report on them.',
    seeAlso: ['lakeflow-pipelines'],
    introducedIn: ['bronze-to-silver', 'lakeflow-pipelines', 'declarative-pipelines'],
    source: 'https://docs.databricks.com/aws/en/ldp/concepts',
  },
  {
    id: 'auto-cdc',
    term: 'AUTO CDC',
    aliases: ['APPLY CHANGES'],
    definition:
      'A pipeline flow that applies **change data capture** feeds to a target table: it handles out-of-order events and supports both **SCD Type 1** (overwrite) and **SCD Type 2** (keep history).',
    note: 'Formerly written as `APPLY CHANGES INTO`.',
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
      'The open storage format underneath every Databricks table: Parquet data files plus a **transaction log** that gives them ACID transactions, versioning (time travel), and safe concurrent reads and writes.',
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
      'The data governance layer for the whole platform: one place that names, secures, and tracks the lineage of every table, volume, model, and function, across all workspaces.',
    note: 'Its three-level namespace is `catalog.schema.object` — that extra top level is what lets one metastore serve many workspaces.',
    seeAlso: ['data-governance', 'delta-lake', 'lakehouse'],
    introducedIn: ['unity-catalog-intro', 'lakehouse-foundations', 'unity-namespace', 'mosaic-ai-stack', 'unity-catalog-explained', 'what-is-databricks-analyst', 'what-is-databricks'],
  },
  {
    id: 'auto-loader',
    term: 'Auto Loader',
    definition:
      'Incremental file ingestion at scale: it discovers new files as they land in cloud storage and loads only those, tracking what it has already seen so re-runs never double-load.',
    note: 'Invoked as `cloudFiles` in Spark. Reach for it over `COPY INTO` when files arrive continuously or number in the millions.',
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
    note: 'It is a naming discipline, not a feature — nothing enforces it. Its value is that anyone can tell how trustworthy a table is from where it sits.',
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
      'A project folder that describes your Databricks resources as code — a `databricks.yml` manifest naming the jobs, pipelines and dashboards, plus the notebooks and source files themselves — so a workspace becomes the *product of a deployment* rather than something hand-edited.',
    note: 'Renamed **Declarative Automation Bundles** in current docs; the exam guide uses both names, and the CLI command is still `databricks bundle`.',
    seeAlso: ['lakeflow-jobs', 'git-folder'],
    introducedIn: ['lakeflow-pipelines', 'asset-bundles', 'cicd-asset-bundles', 'lakeflow-connect', 'python-project-structure'],
  },
  {
    id: 'git-folder',
    term: 'Git folder',
    aliases: ['Git folders', 'Databricks Repos'],
    definition:
      'A workspace folder backed by a real Git repository, so notebooks can be branched, committed, and pushed from inside Databricks.',
    note: 'Formerly **Databricks Repos**.',
    seeAlso: ['asset-bundle'],
    introducedIn: ['git-folders', 'what-is-databricks'],
  },
  {
    id: 'liquid-clustering',
    term: 'Liquid Clustering',
    definition:
      'A Delta table layout that keeps related rows physically close so queries can skip files, and which you can **re-key without rewriting the table** — unlike partitioning, whose layout is fixed at creation.',
    seeAlso: ['delta-lake'],
    introducedIn: ['liquid-clustering', 'delta-history-maintenance', 'dimensional-modeling'],
  },
  {
    id: 'predictive-optimization',
    term: 'predictive optimization',
    definition:
      'A Unity Catalog feature that decides for itself when to run maintenance on your tables — compaction, statistics, vacuum — based on how they are actually queried, instead of you scheduling it.',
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
    note: 'Renamed **Databricks AI Search** in current docs; the exam guide still says *Mosaic AI Vector Search*. It uses **HNSW with L2 distance**, so cosine behavior requires normalizing embeddings first.',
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
    note: 'The fix for *missing knowledge*. It does not change how the model behaves or writes — that is what fine-tuning and system prompts are for.',
    seeAlso: ['embedding', 'vector-search'],
    introducedIn: ['rag-vs-alternatives', 'llm-basics'],
  },
  {
    id: 'foundation-model-apis',
    term: 'Foundation Model APIs',
    definition:
      'Pay-per-token access to hosted foundation models on Databricks, with no endpoint to provision. Three modes: **pay-per-token**, **provisioned throughput**, and **AI Functions optimized models** for batch inference.',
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
      'The service that puts a model or a chain behind a REST endpoint — handling scaling, versioning, and request logging so an application can just call it.',
    seeAlso: ['foundation-model-apis', 'mlflow'],
    introducedIn: ['analytics-ai-intro', 'mosaic-ai-stack'],
  },
  {
    id: 'mlflow',
    term: 'MLflow',
    definition:
      'The tracking and packaging layer for models: it records experiments, versions models in Unity Catalog, and wraps a model plus its dependencies into something deployable.',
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
      'The analyst-facing half of the platform: the SQL editor, the SQL warehouses that run queries, AI/BI dashboards, alerts, and query history.',
    seeAlso: ['sql-warehouse', 'aibi-dashboard'],
    introducedIn: ['analytics-ai-intro', 'platform-components', 'query-profiling', 'what-is-databricks', 'what-is-databricks-analyst'],
  },
  {
    id: 'sql-warehouse',
    term: 'SQL warehouse',
    aliases: ['SQL warehouses', 'SQL Warehouse', 'SQL Warehouses'],
    definition:
      'The compute that executes SQL queries. It stores nothing — tables live in cloud storage under Unity Catalog — so the warehouse affects only speed, concurrency, and cost.',
    note: 'Size makes one heavy query faster; scaling out serves more concurrent users. **Serverless** warehouses start in seconds; **auto-stop** prevents idle billing.',
    seeAlso: ['databricks-sql', 'dbu', 'photon'],
    introducedIn: ['compute-intro', 'compute-choices', 'sql-warehouses', 'what-is-databricks-analyst', 'what-is-databricks'],
  },
  {
    id: 'photon',
    term: 'Photon',
    definition:
      'Databricks’ native query engine, written in C++, that executes queries on columnar batches instead of row by row. It is API-compatible with Apache Spark, so the same SQL returns the same results — faster.',
    note: 'On by default for SQL warehouses and serverless compute; a checkbox on classic compute. Queries already finishing in under ~2 seconds gain little, and Photon compute consumes DBUs at a different rate.',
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
    note: 'Captured from queries as they run; nobody maintains it by hand. Upstream answers "where did this come from?"; downstream answers "what breaks if I change it?".',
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
    id: 'query-profile',
    term: 'query profile',
    aliases: ['Query Profiler', 'query profiler'],
    definition:
      'The per-stage breakdown of one executed query: bytes and rows read, the join strategy chosen, data shuffled, and any spill to disk.',
    note: 'Query **history** finds which query was slow and since when; the **profile** explains why that execution was slow.',
    seeAlso: ['sql-warehouse'],
    introducedIn: ['query-profiling', 'query-insights-history', 'spark-ui-bottlenecks', 'compute-choices', 'photon'],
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
    note: 'Databricks-to-Databricks recipients see the share as a catalog; anyone else uses the open protocol with a credential file. Renamed **OpenSharing** in 2026 docs; the exam guide says Delta Sharing.',
    seeAlso: ['marketplace', 'unity-catalog'],
    introducedIn: ['delta-sharing', 'ingestion-methods', 'unity-catalog-explained', 'lineage-audit-sharing', 'unity-catalog-objects', 'managed-tables-overhead'],
  },
  {
    id: 'marketplace',
    term: 'Databricks Marketplace',
    aliases: ['Marketplace'],
    definition:
      'An open exchange where providers publish data products — datasets, notebooks, models — that you browse from your workspace and receive as a catalog you query live.',
    note: 'Built on the open sharing protocol, so nothing is copied. Public listings can grant instant access.',
    seeAlso: ['delta-sharing'],
    introducedIn: ['platform-components'],
    source: 'https://docs.databricks.com/aws/en/marketplace/',
  },
  {
    id: 'lakehouse-federation',
    term: 'Lakehouse Federation',
    aliases: ['foreign catalog'],
    definition:
      'Querying an external database (PostgreSQL, Snowflake, BigQuery and others) **in place** by registering it as a foreign catalog in Unity Catalog — no ingestion, no copy.',
    note: 'Best for small, occasionally-queried reference data: every query hits the source system, and Unity Catalog governance still applies.',
    seeAlso: ['unity-catalog'],
    introducedIn: ['lakehouse-federation', 'joins-and-sets', 'lakeflow-connect', 'lineage-audit-sharing', 'unity-catalog-objects', 'delta-sharing'],
  },
  {
    id: 'aibi-dashboard',
    term: 'AI/BI dashboard',
    aliases: ['AI/BI dashboards', 'AI/BI Dashboards'],
    definition:
      'The dashboard product: a **Data tab** holding datasets (tables, views, or SQL) and a **Canvas tab** holding the widgets — visualizations, text, and images — arranged on pages.',
    note: 'Viewers see the **published** version; it refreshes on a schedule, and runs either with the publisher’s credentials or with each viewer’s own permissions.',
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
      'A SQL query reviewed and approved by a human that a Genie space uses for known questions instead of generating its own — so important metrics are always computed the agreed way.',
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
      'The layer that learns the semantics of your organization’s data — what your table and column names actually mean — so the platform can answer natural-language questions about it.',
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
      'Spark’s query optimizer. Because transformations are lazy, it sees the whole plan before anything runs and rewrites it: pushing filters down to the scan, pruning columns, choosing join strategies.',
    note: '`df.explain()` prints the plan it chose. Applies to DataFrames and SQL, not to hand-written RDD code.',
    seeAlso: ['apache-spark', 'aqe'],
    introducedIn: ['how-spark-runs'],
  },
  {
    id: 'aqe',
    term: 'Adaptive Query Execution',
    aliases: ['AQE'],
    definition:
      'Spark’s runtime re-optimizer: at each shuffle boundary it looks at the real data sizes and re-plans — coalescing small partitions, switching to a broadcast join, splitting skewed partitions.',
    note: 'On by default on Databricks. It fixes many problems the static plan could not foresee.',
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
    note: 'Limited by retention: once `VACUUM` has removed a version’s data files (7 days by default), that version can no longer be read.',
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
      'The legacy way to co-locate related values across several columns, applied with `OPTIMIZE table ZORDER BY (cols)`; best on high-cardinality filter columns.',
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
    introducedIn: ['cluster-configuration'],
  },
  {
    id: 'access-mode',
    term: 'access mode',
    aliases: ['access modes'],
    definition:
      'The compute setting that decides who may share a cluster and which APIs it allows: **Standard** (formerly Shared — many users, isolated from each other) or **Dedicated** (formerly Single user — one user or group).',
    note: 'Both work with Unity Catalog. Standard mode restricts some low-level APIs such as RDDs.',
    seeAlso: ['unity-catalog'],
    introducedIn: ['cluster-configuration', 'how-spark-runs'],
    source: 'https://docs.databricks.com/aws/en/compute/access-mode-limitations',
  },
  {
    id: 'compute-policy',
    term: 'compute policy',
    aliases: ['compute policies', 'cluster policy', 'cluster policies'],
    definition:
      'An admin-defined rule set that fixes, limits or hides fields on the create-compute form — instance types, worker counts, runtime, auto-termination — and controls who may use it.',
    note: 'Built-in families include **Personal Compute**, **Power User Compute** and **Shared Compute**; *Unrestricted* means no policy.',
    introducedIn: ['cluster-configuration', 'what-is-databricks'],
  },
  {
    id: 'instance-pool',
    term: 'instance pool',
    aliases: ['instance pools'],
    definition:
      'A set of idle, ready-to-start cloud instances that classic clusters draw from, cutting cluster start and autoscaling time.',
    note: 'Idle pool instances cost cloud-provider VM charges but **no DBUs**.',
    introducedIn: ['cluster-configuration', 'compute-choices'],
  },
  {
    id: 'serverless-compute',
    term: 'serverless compute',
    definition:
      'Compute that Databricks runs and scales in its own account for notebooks, jobs and pipelines: starts in seconds, needs no configuration, and is billed in DBUs only.',
    note: 'Limits worth knowing: Python and SQL only (no Scala or R), no RDD APIs, a small allow-list of Spark configs, and no Spark UI.',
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
      'Unity Catalog’s top-level container for metadata and permissions. An account-level object, one per region; workspaces attach to it, and everything they govern lives inside it.',
    seeAlso: ['unity-catalog'],
    introducedIn: ['unity-catalog-intro', 'unity-catalog-explained', 'unity-catalog-objects', 'what-is-databricks'],
  },
  {
    id: 'uc-volume',
    term: 'Unity Catalog volume',
    aliases: ['managed volume', 'external volume', 'managed volumes', 'external volumes'],
    definition:
      'A governed folder for **files** (not rows), addressed as `/Volumes/<catalog>/<schema>/<volume>/<path>` and secured with `READ VOLUME` / `WRITE VOLUME`. Managed volumes’ files are deleted on `DROP`; external volumes’ are not.',
    note: 'The replacement for the legacy DBFS root and mounts.',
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
    note: 'On its own it is not used to read data: pair it with a path as an **external location**.',
    seeAlso: ['external-location'],
    introducedIn: ['unity-catalog-objects'],
  },
  {
    id: 'external-location',
    term: 'external location',
    aliases: ['external locations'],
    definition:
      'A Unity Catalog object pairing a cloud storage path with a storage credential. Privileges such as `READ FILES` and `CREATE EXTERNAL TABLE` are granted on it. Locations may not overlap.',
    seeAlso: ['storage-credential', 'uc-volume'],
    introducedIn: ['ingestion-methods', 'unity-catalog-objects'],
  },
  {
    id: 'hive-metastore',
    term: 'hive_metastore',
    aliases: ['Hive metastore'],
    definition:
      'The legacy, per-workspace catalog that held tables before Unity Catalog. Deprecated; its privilege model (legacy table access control) is the only place the SQL `DENY` statement applies.',
    seeAlso: ['unity-catalog'],
    introducedIn: ['unity-catalog-objects', 'access-control', 'unity-namespace'],
  },
  {
    id: 'undrop',
    term: 'UNDROP',
    definition:
      'Restores a dropped Unity Catalog managed table — data, history and grants — within its retention window (7 days by default).',
    introducedIn: ['managed-external-tables'],
  },
  {
    id: 'service-principal',
    term: 'service principal',
    aliases: ['service principals'],
    definition:
      'A non-human Databricks identity for automation — jobs, CI/CD, external tools. It holds privileges and credentials like a user but belongs to no person.',
    note: 'Production jobs should *run as* one, and CI/CD should deploy as one (OAuth machine-to-machine). Users need the **Service Principal User** role to run jobs as it.',
    introducedIn: ['jobs-tasks-dag', 'access-control', 'cli-and-cicd', 'what-is-databricks', 'sharing-scheduling'],
  },
  {
    id: 'metastore-admin',
    term: 'metastore admin',
    definition:
      'An optional Unity Catalog role that can manage privileges and ownership on every securable in the metastore.',
    seeAlso: ['metastore'],
    introducedIn: ['access-control'],
  },
  {
    id: 'abac',
    term: 'ABAC',
    aliases: ['attribute-based access control'],
    definition:
      'Unity Catalog policies, attached to a catalog, schema or table, that apply row filters or column masks to every column carrying a matching **governed tag** — including tables created later.',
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
      'The directory where a streaming query (Auto Loader included) records what it has processed and its state. A restart resumes from it; deleting it makes the query start over.',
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
      'File notification set up once on a Unity Catalog external location, so Auto Loader learns about new files from storage events instead of listing directories. The recommended discovery mode.',
    seeAlso: ['auto-loader', 'external-location'],
    introducedIn: ['auto-loader', 'ingestion-patterns'],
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
      'A workspace feature that sets up a technology partner (for example an ingestion vendor such as Fivetran) and connects it to Databricks in a few clicks.',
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
      'Small values one job task sets (`dbutils.jobs.taskValues.set`) for downstream tasks to read — a row count, a status flag — never datasets, which go through tables.',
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
      'Re-running only the unsuccessful tasks of a job run (and what depends on them), keeping the successful tasks’ work.',
    seeAlso: ['lakeflow-jobs'],
    introducedIn: ['control-flow', 'monitoring-jobs', 'jobs-tasks-dag'],
  },
  {
    id: 'file-arrival-trigger',
    term: 'file arrival trigger',
    aliases: ['file arrival triggers'],
    definition:
      'A job trigger that starts a run when new files land in a Unity Catalog volume or external location — data-driven instead of clock-driven.',
    seeAlso: ['table-update-trigger'],
    introducedIn: ['triggers-scheduling'],
    source: 'https://docs.databricks.com/aws/en/jobs/file-arrival-triggers',
  },
  {
    id: 'table-update-trigger',
    term: 'table update trigger',
    aliases: ['table update triggers'],
    definition:
      'A job trigger that starts a run when any, or all, of a set of watched Unity Catalog tables receive new commits.',
    seeAlso: ['file-arrival-trigger'],
    introducedIn: ['triggers-scheduling'],
    source: 'https://docs.databricks.com/aws/en/jobs/trigger-table-update',
  },
  {
    id: 'quartz-cron',
    term: 'Quartz cron',
    definition:
      'The cron dialect used by Databricks job, alert and dashboard schedules: it starts with a **seconds** field and uses `?` for "no specific value", e.g. `0 30 2 * * ?` = 02:30 daily.',
    introducedIn: ['triggers-scheduling', 'gold-layer'],
    source: 'https://docs.databricks.com/aws/en/jobs/scheduled',
  },
  {
    id: 'sql-alert',
    term: 'SQL alert',
    aliases: ['SQL alerts', 'Databricks SQL alert'],
    definition:
      'A scheduled query plus a condition: when the condition is met, Databricks notifies recipients (email, Slack, webhook…), and can notify again when it returns to normal.',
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
      'The `databricks` command-line tool wrapping the Databricks REST API — including `databricks bundle validate`, `deploy` and `run` for bundles, the core of CI/CD automation.',
    seeAlso: ['asset-bundle'],
    introducedIn: ['cli-and-cicd', 'asset-bundles'],
    source: 'https://docs.databricks.com/aws/en/dev-tools/cli/',
  },
  {
    id: 'deployment-mode',
    term: 'deployment mode',
    definition:
      'A bundle target setting. `mode: development` prefixes resource names with `[dev <user>]` and pauses schedules; `mode: production` adds safety checks for real deployments.',
    seeAlso: ['asset-bundle'],
    introducedIn: ['cli-and-cicd'],
    source: 'https://docs.databricks.com/aws/en/dev-tools/bundles/deployment-modes',
  },
  {
    id: 'disk-cache',
    term: 'disk cache',
    aliases: ['Delta cache'],
    definition:
      'Databricks’ automatic cache of remote Parquet/Delta data on the workers’ local SSDs. It needs no code and stays consistent because it notices when source files change.',
    seeAlso: ['spark-cache'],
    introducedIn: ['query-insights-history', 'caching'],
    source: 'https://docs.databricks.com/aws/en/optimizations/disk-cache',
  },
  {
    id: 'spark-cache',
    term: 'Spark cache',
    definition:
      'An explicit cache of a DataFrame or query result (`df.cache()`, `persist()`, `CACHE TABLE`) in executor memory or disk. Filled lazily, and it does not track changes to the source.',
    seeAlso: ['disk-cache'],
    introducedIn: ['caching'],
  },
]

/** Lookup by id, for `seeAlso` resolution. */
export const glossaryById = new Map(glossary.map((t) => [t.id, t]))
