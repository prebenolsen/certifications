import type { Lesson } from '@/types/content'

/**
 * Lesson: what Databricks is, before anything else.
 * Maps to exam Section 1 (core components of the Data Intelligence Platform).
 *
 * The orientation lesson. Every certification should open with one: nothing
 * here is on the exam by itself, but a learner who does not know what the
 * product *is* reads every later lesson as a list of features. Starts from
 * genuinely zero — including the word "Databricks" itself.
 *
 * v2: adds the founders' open-source projects, account vs workspace, the three
 * clouds, a tour of the workspace UI, and budgets/usage as cost visibility.
 */
export const whatIsDatabricksLesson: Lesson = {
  id: 'what-is-databricks',
  title: 'What Databricks actually is',
  summary:
    'Before the exam topics: what the product is, who built it, how accounts and workspaces fit together, where things live in the UI, and how compute is metered and watched.',
  status: 'complete',
  cards: [
    {
      id: 'hook',
      type: 'scenario',
      eyebrow: 'Start here',
      title: 'The tour that skips the introduction',
      body: 'Most Databricks material starts at full speed: catalogs, **Lakeflow** (Databricks’ data-engineering product family), Delta, DBUs. Such material assumes you know what the product **is**.\n\nYou know data engineering. What you may not know is **this vendor**, and that is all this lesson covers. Little of this lesson is an exam question by itself; every exam question assumes you know it.',
      atWork:
        'The fastest way to feel lost in a familiar field is a vendor word nobody defined.',
    },
    {
      id: 'concept-databricks',
      type: 'concept',
      title: 'Databricks, in one sentence',
      body: '**Databricks is a cloud platform for storing and processing very large amounts of data, and for building analytics and AI on top of it.**\n\nThere is nothing to install. Databricks runs in a browser, on top of a cloud provider: **AWS**, **Microsoft Azure**, or **Google Cloud**. On Azure, Databricks is a first-party Microsoft service called **Azure Databricks**, created from the Azure portal and billed on the Azure invoice. The product is the same on all three clouds. Only the storage and machines underneath differ: S3, ADLS or GCS; EC2, Azure or GCE VMs.',
      takeaways: [
        'A **cloud platform**, not software you install.',
        'Runs on AWS, Azure (as Azure Databricks), and GCP with the same UI.',
        'The job of Databricks: **big data** processing, analytics, and AI in one place.',
      ],
    },
    {
      id: 'concept-founders',
      type: 'concept',
      title: 'Built by the people who wrote the open-source tools',
      body: 'Databricks was founded by the team that created **Apache Spark** at UC Berkeley. The company then created two more open-source projects at the center of the platform:\n\n• **Apache Spark** — the distributed processing engine.\n• **Delta Lake** — the table format that makes files in cloud storage behave like reliable tables.\n• **MLflow** — the open-source tool for tracking machine-learning experiments and models.\n\nThe core pieces are **open source**, and Databricks sells the managed platform around them. Open source is also why data on Databricks stays in open formats other engines can read.',
      takeaways: [
        'Spark, Delta Lake, MLflow: all created by Databricks’ founders, all open source.',
        'Databricks = managed, tuned versions of open technology.',
      ],
    },
    {
      id: 'analogy-power',
      type: 'analogy',
      title: 'Metered, not owned',
      body: 'Compute here is metered like electricity: you describe the work, the platform starts machines, runs the work, and **switches the machines off**. There is no idle fleet you have already paid for, so "just leave it running" is a cost decision, not a convenience. That model shapes most design choices in this certification.',
      mapping: [
        { from: 'Owning a generator', to: 'A cluster you provisioned and pay for whether or not it is busy' },
        { from: 'Metered supply from the grid', to: 'Compute started on demand and auto-terminated' },
        { from: 'Kilowatt-hours on the bill', to: '**DBUs**, the unit Databricks meters you in' },
      ],
    },
    {
      id: 'concept-spark',
      type: 'concept',
      title: 'How Databricks relates to Apache Spark',
      body: 'Spark is the engine under almost everything in this certification: notebooks, SQL queries, pipelines and jobs all end up as Spark work.\n\nSo Databricks is not an alternative to Spark, and not a wrapper you could swap out. It is the managed platform *around* Spark: compute, access control for data, orchestration, and performance work (such as the **Photon** engine) that you would otherwise assemble yourself. The next lesson shows how Spark executes your code.',
      takeaways: [
        'Databricks is **managed Spark plus a platform**, not a replacement for Spark.',
        'Your PySpark and SQL skills transfer directly.',
        'When you tune a job on Databricks, you are tuning Spark.',
      ],
    },
    {
      id: 'concept-data-governance',
      type: 'concept',
      title: 'Data governance: who may use which data',
      body: '**Data governance** means controlling who can access which data, and keeping a record of where the data came from and who used it.\n\nA company needs data governance as soon as several teams share data. An analyst may need the sales table but must not see customer emails, and an auditor may ask who read those emails last month.\n\nOn Databricks, data governance is the job of **Unity Catalog**. This lesson only needs the idea. The lakehouse lesson in this module introduces Unity Catalog, and Module 7 returns to data governance in detail: granting permissions, hiding rows and columns, and reading audit logs.',
      takeaways: [
        'Data governance = access control plus a record of data origin and data use.',
        'Unity Catalog is the Databricks component that handles data governance.',
        'When these lessons call data "governed", Unity Catalog controls and records access to that data.',
      ],
    },
    {
      id: 'concept-account-workspace',
      type: 'concept',
      title: 'Account and workspace: two levels',
      body: 'A company has one Databricks **account**: the top-level container, managed in the **account console**. The account holds users, groups and service principals (non-human identities used by automation), single sign-on and billing. In the account console you also create workspaces and **Unity Catalog metastores**. A metastore is the top-level container that records a region’s tables and the permissions on them; a later lesson in this module covers metastores in detail.\n\nA **workspace** is where the work happens: the web app where notebooks, jobs, pipelines and compute live. One account usually has **several workspaces**: one per environment (dev, test, prod), per team, or per region for data residency. Each workspace sits in one cloud region and is **attached to the metastore** for that region. Workspaces attached to the same metastore can use the same tables, under the same permissions.',
      takeaways: [
        'Account = identities, billing, workspaces, metastores (account console).',
        'Workspace = where you build and run things; usually several per account.',
        'A metastore can serve many workspaces in the same region.',
      ],
    },
    {
      id: 'diagram-account',
      type: 'diagram',
      title: 'How the levels nest',
      spec: {
        kind: 'layers',
        layers: [
          { label: 'Account', sublabel: 'account console: users, groups, billing, budgets', tone: 'brand' },
          { label: 'Metastore (one per region)', sublabel: 'Unity Catalog: the governed data', tone: 'accent' },
          { label: 'Workspaces', sublabel: 'dev · test · prod, all attached to that metastore', tone: 'good' },
          { label: 'Your work', sublabel: 'notebooks, jobs, pipelines, compute', tone: 'neutral' },
        ],
      },
      caption:
        'Identities are defined once at the account level and assigned to workspaces, so the same person or group exists everywhere.',
    },
    {
      id: 'concept-vocabulary',
      type: 'concept',
      title: 'The local names for things you already know',
      body: 'Cluster and notebook mean what they usually mean. Here is the translation, plus the Databricks-specific details:\n\n• **Workspace** — the environment you log into (above).\n• **Notebook** — as expected: cells of Python, SQL, Scala or R. A notebook does nothing until it is **attached** to compute.\n• **Cluster** (the UI now says **compute**) — comes in two kinds. **All-purpose**: created by a person, shared for interactive work, runs until stopped. **Job**: created for one scheduled run, deleted at the end, billed at a cheaper rate.\n• **Serverless** — compute Databricks runs for you, with no cluster to configure.',
      takeaways: [
        'The all-purpose/job split is a **billing** distinction as much as a technical one.',
      ],
    },
    {
      id: 'concept-ui-tour',
      type: 'concept',
      title: 'Where things live in the workspace',
      body: 'The workspace’s left sidebar maps almost one-to-one onto the exam sections:\n\n• **Workspace** — the file browser: your notebooks, files and **Git folders** (workspace folders backed by a Git repository), under `/Workspace/Users/<you>`.\n• **Catalog** — **Catalog Explorer**, for browsing and permissioning catalogs, schemas, tables and volumes.\n• **Jobs & Pipelines** — **Lakeflow Jobs** (orchestration) and **Lakeflow pipelines** (declarative transformation) in one list.\n• **Compute** — all-purpose compute, SQL warehouses, policies and pools.\n• **SQL Editor**, **Queries**, **Dashboards**, **Alerts** — the **Databricks SQL** area, which runs on **SQL warehouses** (compute dedicated to SQL).',
      takeaways: [
        'Workspace = files; Catalog = data; Jobs & Pipelines = automation; Compute = machines.',
        'The SQL editor runs on a SQL warehouse, not on an all-purpose cluster.',
      ],
    },
    {
      id: 'concept-dbu',
      type: 'concept',
      title: 'DBU: the one genuinely new unit',
      body: 'A **DBU** (*Databricks Unit*) is the normalized unit Databricks meters compute in, billed per second. A DBU is not a machine-hour: a bigger machine burns DBUs faster, and the **price per DBU** depends on the workload type. Scheduled job compute is the cheapest rate, SQL warehouses sit in the middle, and interactive all-purpose compute is the most expensive.\n\nOn classic compute you pay **two bills**: DBUs to Databricks, and the virtual machines to your cloud provider. On serverless you pay DBUs only, at a higher rate that includes the machines.',
      takeaways: [
        'DBUs, not hours. Machine size and workload type set the burn rate.',
        'Classic = DBUs + cloud VM bill. Serverless = DBUs only.',
        'Exam questions present compute choices as technical and grade them as **cost** choices.',
      ],
    },
    {
      id: 'concept-budgets',
      type: 'concept',
      title: 'Watching spend: usage dashboards and budgets',
      body: 'Two account-console tools make DBU spend visible:\n\n• The **usage dashboard** — a ready-made AI/BI dashboard (Databricks’ built-in BI tool) over billing data, by workspace, product and tag. The raw data is `system.billing.usage`, one of the **system tables**: read-only tables Databricks maintains in the `system` catalog.\n• **Budgets** (account console → Usage → Budgets) — a monthly USD threshold that **emails** a list of recipients when spend crosses it. Scope a budget to all or some workspaces, and optionally to custom **tags**.\n\nThe trap: a budget **alerts; it does not stop anything**. Compute keeps running and billing. To cap spend, use compute policies (admin rules on what compute users may create), auto-termination and the right compute type, all covered later in this module.',
      takeaways: [
        'Budget = email alert at a threshold, **not a cap**.',
        'Usage dashboard and `system.billing.usage` show where DBUs went.',
        'Tag compute (team, project) so spend can be attributed.',
      ],
    },
    {
      id: 'diagram-shape',
      type: 'diagram',
      title: 'The shape of the platform',
      spec: {
        kind: 'layers',
        layers: [
          {
            label: 'Your cloud account (AWS / Azure / GCP)',
            sublabel: 'your storage, and classic compute machines',
            tone: 'neutral',
          },
          {
            label: 'Data in cloud storage',
            sublabel: 'files, in open formats',
            tone: 'accent',
          },
          {
            label: 'Databricks platform',
            sublabel: 'Spark compute · governance · pipelines · AI',
            tone: 'brand',
          },
          {
            label: 'What you build',
            sublabel: 'notebooks, pipelines, dashboards, models',
            tone: 'good',
          },
        ],
      },
      caption:
        'Data lives in cloud storage in **open formats**, usually in your own account. Databricks provides the interface, the governance and the engine. (Serverless compute and fully managed "default storage" run in Databricks’ account instead; the lakehouse lesson draws that line exactly.)',
    },
    {
      id: 'mistake-database',
      type: 'mistake',
      title: 'The most common first assumption',
      myth: '"Databricks is a database. I load my data *into* a proprietary store and it lives there."',
      reality:
        'Data on Databricks is ordinary files (Parquet plus a Delta log) in **cloud object storage**, normally a bucket or container in your own cloud account. Databricks reads and writes those files in place.\n\nSo there is no proprietary format to get locked into, and other engines can read the same files. "Databricks the database" is the wrong mental model; **"Databricks the engine and the rulebook over cloud storage"** is the right one.',
    },
    {
      id: 'concept-dip',
      type: 'concept',
      title: 'Why they call it a "Data Intelligence Platform"',
      body: '**Data Intelligence Platform** is the name for the whole product, and the one the exam guide uses (Section 1). The name makes a claim: data engineering, analytics and AI belong on **one** platform over **one** copy of the data. AI features (code generation, natural-language queries) build on the platform’s knowledge of your data.\n\nDatabricks renames products often. The newest Databricks docs call the whole product the **Data + AI Platform**; the exam says Data Intelligence Platform. Both names mean the same product.\n\nThe alternative is a warehouse for analysts, a lake for data scientists, and pipelines copying between them. The lakehouse lesson explains the problem with that alternative.',
      takeaways: [
        '"Data Intelligence Platform" = the product as a whole (newest docs: "Data + AI Platform").',
        'The claim behind the name: engineering + BI + AI, one platform, one copy of the data.',
      ],
    },
    {
      id: 'check-storage',
      type: 'truefalse',
      statement:
        'To use Databricks you must first migrate your data into a proprietary Databricks database format.',
      answer: false,
      explanation:
        'Data on Databricks is stored as open-format files (Parquet with a Delta Lake transaction log) in cloud object storage, normally in the customer’s own cloud account. Databricks reads those files in place, so adoption needs no proprietary migration and other engines can still read the files.',
    },
    {
      id: 'tf-budget',
      type: 'truefalse',
      statement:
        'A Databricks budget set at 5,000 USD per month stops running compute once spend reaches 5,000 USD.',
      answer: false,
      explanation:
        'Budgets in the account console **send email alerts** when spend crosses the threshold; they do not stop or cap compute. Limiting spend takes compute policies, auto-termination and choosing cheaper compute types such as job compute or serverless.',
    },
    {
      id: 'mcq-role',
      type: 'mcq',
      question:
        'A new engineer asks why the company uses Databricks rather than just running Python on a large virtual machine. Which answer best describes what Databricks provides?',
      options: [
        {
          id: 'a',
          text: 'Databricks is a faster version of Python that runs the same single-machine code more quickly.',
        },
        {
          id: 'b',
          text: 'Databricks is a managed platform that runs Apache Spark to split work across many machines on demand, with governance and tooling over open-format data in cloud storage.',
        },
        {
          id: 'c',
          text: 'Databricks is a proprietary database you migrate your data into so the data can be queried with SQL.',
        },
        {
          id: 'd',
          text: 'Databricks is a dashboarding tool that connects to an existing data warehouse.',
        },
      ],
      correct: ['b'],
      optionFeedback: {
        a: 'Spark is not faster Python. It is a different execution model that spreads one job over many machines.',
        b: 'Managed Spark compute, on demand, governed, over open-format data in cloud storage.',
        c: 'The opposite of how Databricks works: data stays in cloud storage in open formats.',
        d: 'Databricks has dashboards, but dashboards are one feature, not the point of the platform.',
      },
      explanation:
        'A single VM runs out of road when data outgrows one machine. Databricks provides **distributed Spark compute billed per second**, plus governance (Unity Catalog), orchestration and tooling, over open-format data in cloud storage.',
      examObjective:
        'Understand the core components of the Databricks Data Intelligence Platform, such as its architecture, Delta Lake, and Unity Catalog.',
    },
    {
      id: 'flash-dbu',
      type: 'flashcard',
      front: 'What is a **DBU**, and what do you pay on classic vs serverless compute?',
      back: 'A **Databricks Unit**: the normalized unit compute is metered in, per second, at a rate that depends on workload type. Classic compute = DBUs **plus** the cloud provider’s VM bill. Serverless = DBUs only (infrastructure bundled into the rate).',
    },
    {
      id: 'recap',
      type: 'recap',
      title: 'You now have the vocabulary',
      points: [
        'Databricks = a **cloud platform** for big-data processing, analytics and AI, on AWS, Azure (Azure Databricks) or GCP.',
        'Databricks’ founders created **Spark, Delta Lake and MLflow**, all open source.',
        '**Account** (account console: identities, billing, metastores) contains several **workspaces** (where work happens).',
        'Sidebar: Workspace (files) · Catalog (data) · Jobs & Pipelines · Compute · SQL.',
        '**DBUs** are the meter; classic compute adds a cloud VM bill, serverless does not.',
        '**Budgets** alert by email; they never cap spend.',
        'Data stays in cloud storage in open formats; nothing is loaded "into" a proprietary store.',
      ],
      closing:
        'That is the ground floor. Next: the engine under everything, and how **Spark** actually runs your code. ⚙️',
    },
  ],
}
