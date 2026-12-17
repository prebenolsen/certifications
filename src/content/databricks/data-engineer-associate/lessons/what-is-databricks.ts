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
  title: 'What Databricks is',
  summary:
    'What the product is, who built it, how accounts and workspaces fit together, where to find things in the UI, and how compute is billed and monitored.',
  status: 'complete',
  cards: [
    {
      id: 'hook',
      type: 'scenario',
      eyebrow: 'Start here',
      title: 'Start with what Databricks is',
      body: 'Most Databricks training starts with individual features and assumes you already know what the product is. This lesson starts one step earlier and explains what Databricks is, who built it, how it is organized, and how you pay for it.\n\nYou already know data engineering, so the lesson explains only what is specific to Databricks. Few of these facts are exam questions by themselves, but every exam question assumes that you know them.',
      atWork: 'Colleagues, documentation and exam questions use Databricks words such as “workspace” and “DBU” without explaining them. This lesson defines those words.',
    },
    {
      id: 'concept-databricks',
      type: 'concept',
      title: 'Databricks is a cloud platform for data, analytics and AI',
      body: '**Databricks** is a cloud platform for storing and processing very large amounts of data, and for building analytics and AI on top of that data.\n\nThere is nothing to install. You use Databricks in a browser, and it runs on top of one of three cloud providers:\n\n• **AWS** — data is stored in S3, and the machines are EC2 instances.\n• **Microsoft Azure** — data is stored in ADLS, and the machines are Azure VMs. Here the product is called **Azure Databricks**. It is a Microsoft service that you create in the Azure portal and pay for on the Azure invoice.\n• **Google Cloud** — data is stored in GCS, and the machines are Compute Engine VMs.\n\nDatabricks works almost the same way on all three clouds, although some features reach one cloud before another.',
      takeaways: [
        'Databricks is a **cloud platform**, not software you install.',
        'Databricks runs on AWS, Azure (as Azure Databricks) and Google Cloud.',
      ],
    },
    {
      id: 'concept-founders',
      type: 'concept',
      title: 'Databricks is built on open-source projects',
      body: 'Databricks was founded by the team that created **Apache Spark** at UC Berkeley. The company later created Delta Lake and MLflow. All three are open-source projects, and all three are central to the platform:\n\n• **Apache Spark** — an engine that processes data on many machines at once.\n• **Delta Lake** — a table format that makes files in cloud storage behave like reliable tables.\n• **MLflow** — a tool for tracking machine-learning experiments and models.\n\nDatabricks sells a managed platform built around these projects. Because the Delta Lake format is open, other engines can also read tables that Databricks writes.',
      takeaways: [
        'Spark, Delta Lake and MLflow are open source, and all three come from Databricks or its founders.',
        'Databricks sells the managed platform around these projects.',
      ],
    },
    {
      id: 'analogy-power',
      type: 'analogy',
      title: 'Compute is metered, like electricity',
      body: 'You pay for compute on Databricks the way you pay for electricity: for what is switched on, for as long as it is on.\n\nSome compute switches itself off when the work ends, such as the machines started for a scheduled job. Other compute stays on until somebody stops it or until it has been idle for a set time. A machine that is on costs money even when nobody is using it.\n\nFor this reason, many design choices in this certification are also cost choices.',
      mapping: [
        { from: 'A light left on in an empty room', to: 'A running cluster that nobody is using: you still pay for it' },
        { from: 'A light that switches itself off', to: 'Auto-termination: Databricks stops the cluster after a set idle time' },
        { from: 'Kilowatt-hours on the bill', to: '**DBUs** (Databricks Units), the unit in which Databricks measures compute' },
      ],
    },
    {
      id: 'concept-spark',
      type: 'concept',
      title: 'Databricks is a managed platform around Apache Spark',
      body: 'Spark is the engine under almost everything in this certification. Notebooks, SQL queries, pipelines and jobs all end up as Spark work.\n\nSpark by itself is only the engine. Databricks adds the parts you would otherwise have to build and run yourself: machines that start on demand, access control for data, scheduling, and faster execution. One example of faster execution is **Photon**, Databricks’ own query engine, which runs SQL and DataFrame work faster than standard Spark. The lesson on configuring classic compute covers Photon.\n\nThe next lesson shows how Spark executes your code.',
      takeaways: [
        'Databricks is **managed Spark plus a platform** around it.',
        'PySpark and Spark SQL skills from elsewhere transfer directly to Databricks.',
        'Tuning a job on Databricks mostly means tuning Spark.',
      ],
    },
    {
      id: 'concept-data-governance',
      type: 'concept',
      title: 'Data governance: who may use which data',
      body: '**Data governance** means controlling who can access which data, and keeping a record of where the data came from and who used it.\n\nA company needs data governance as soon as several teams share data. An analyst may need the sales table but must not see customer emails, and an auditor may ask who read those emails last month.\n\nOn Databricks, data governance is the job of **Unity Catalog**. The lakehouse lesson in this module introduces Unity Catalog, and Module 7 covers data governance in detail: granting permissions, hiding rows and columns, and reading audit logs.',
      takeaways: [
        'Data governance means controlling access to data and recording where data came from and who used it.',
        'Unity Catalog is the Databricks component that handles data governance.',
        'When these lessons call data "governed", Unity Catalog controls and records access to that data.',
      ],
    },
    {
      id: 'concept-account-workspace',
      type: 'concept',
      title: 'Account and workspace: two levels',
      body: 'A company has one Databricks **account**, the top-level container. Administrators manage the account in a web page called the **account console**. The account holds:\n\n• users, groups, and service principals (non-human identities used by automation)\n• single sign-on and billing\n• the company’s workspaces\n\nA **workspace** is where the work happens: the web app that contains notebooks, jobs, pipelines and compute. Each workspace sits in one cloud region. One account usually has **several workspaces**: one per environment (dev, test, prod), one per team, or one per region when data must stay in that region.',
      takeaways: [
        'The **account** holds identities, billing and workspaces. Administrators manage the account in the account console.',
        'A **workspace** is where you build and run things. A company usually has several.',
      ],
    },
    {
      id: 'concept-metastore-intro',
      type: 'concept',
      title: 'Metastore: how workspaces share the same tables',
      body: 'Several workspaces often need the same tables. A **metastore** makes that possible. A metastore is the top-level container in Unity Catalog, and it records which tables exist in a region and who may use them.\n\nAn account has one metastore per region, and each workspace is **attached** to the metastore of its own region. Workspaces attached to the same metastore can use the same tables, under the same permissions.\n\nThe Unity Catalog lesson in this module covers metastores in detail.',
      takeaways: [
        'An account has one metastore per region.',
        'One metastore can serve many workspaces in the same region.',
      ],
    },
    {
      id: 'diagram-account',
      type: 'diagram',
      title: 'How the account, metastore and workspaces fit together',
      spec: {
        kind: 'layers',
        layers: [
          { label: 'Account', sublabel: 'users, groups, billing; managed in the account console', tone: 'brand' },
          { label: 'Cloud region', sublabel: 'one Unity Catalog metastore, shared by the workspaces in the region', tone: 'accent' },
          { label: 'Workspaces', sublabel: 'dev, test and prod, each attached to that metastore', tone: 'good' },
          { label: 'Your work', sublabel: 'notebooks, jobs, pipelines, compute', tone: 'neutral' },
        ],
      },
      caption: 'Users and groups are defined once, in the account, and then assigned to workspaces. The same person therefore has one identity in every workspace.',
    },
    {
      id: 'concept-vocabulary',
      type: 'concept',
      title: 'Notebooks, clusters and serverless compute',
      body: 'You already know notebooks and clusters. These are the details specific to Databricks:\n\n• **Notebook** — cells of Python, SQL, Scala or R. A notebook cannot run anything until it is **attached** to compute.\n• **Cluster** — a group of machines that runs your code. The UI now calls a cluster **compute**, and the next two bullets are the two kinds.\n• **All-purpose compute** — created by a person and shared for interactive work. All-purpose compute runs until somebody stops it or it has been idle for a set time.\n• **Job compute** — created for one job run and deleted when the run ends. Job compute has a lower price per DBU (the billing unit, explained below).\n• **Serverless compute** — machines that Databricks runs for you, so there is no cluster to configure.',
      takeaways: [
        'All-purpose compute is for interactive work. Job compute is for scheduled runs, and it is cheaper.',
      ],
    },
    {
      id: 'concept-ui-tour',
      type: 'concept',
      title: 'Where to find things in the workspace',
      body: 'The main items in the left sidebar of a workspace:\n\n• **Workspace** — your notebooks, files and **Git folders** (workspace folders connected to a Git repository). Your own files are under `/Workspace/Users/<you>`.\n• **Catalog** — **Catalog Explorer**, where you browse catalogs, schemas, tables and volumes (folders of files), and manage permissions.\n• **Jobs & Pipelines** — two members of **Lakeflow**, Databricks’ product family for data engineering. **Lakeflow Jobs** runs work on a schedule. **Lakeflow pipelines** build tables from the definitions you declare. A later lesson in this module introduces Lakeflow.\n• **Compute** — clusters and SQL warehouses.\n• **SQL Editor**, **Queries**, **Dashboards** and **Alerts** — the tools of **Databricks SQL**, the part of the platform for SQL analytics. They run on **SQL warehouses**, which are compute dedicated to SQL.',
      takeaways: [
        'Workspace holds files. Catalog holds data. Jobs & Pipelines holds automation. Compute holds machines.',
        'Queries in the SQL Editor run on a SQL warehouse, not on an all-purpose cluster.',
      ],
    },
    {
      id: 'concept-dbu',
      type: 'concept',
      title: 'DBU: the unit Databricks bills in',
      body: 'A **DBU** (*Databricks Unit*) is the unit in which Databricks measures compute, billed per second. Two things decide the cost:\n\n• **Machine size** — a bigger machine uses more DBUs per hour.\n• **Workload type** — the **price per DBU** depends on what the compute is for. Starting list prices are lowest for scheduled jobs, higher for SQL warehouses, and highest for interactive all-purpose compute.\n\nOn **classic compute** (machines in your own cloud account) you pay **two charges**: one for the DBUs, and one for the cloud provider’s virtual machines. On **serverless compute** you pay only for DBUs. The price per DBU is higher because it includes the machines.',
      takeaways: [
        'Cost = number of DBUs used × price per DBU.',
        'Classic compute: DBUs plus the cloud provider’s VM bill. Serverless compute: DBUs only.',
        'When several compute types can run a workload, the exam often expects the cheapest one that fits.',
      ],
    },
    {
      id: 'concept-budgets',
      type: 'concept',
      title: 'Watching spend: budgets alert, they do not cap',
      body: 'Two tools in the account console show how much you spend on DBUs:\n\n• The **usage dashboard** — a ready-made AI/BI dashboard (AI/BI is Databricks’ built-in BI tool) that breaks usage down by product and tag. The underlying data is in `system.billing.usage`. That table is one of the **system tables**: read-only tables that Databricks maintains in the `system` catalog.\n• **Budgets** — a monthly spending threshold in USD. Databricks **emails** a list of recipients when spend crosses the threshold. A budget covers all workspaces or selected ones, and can be narrowed to custom **tags**.\n\nA compute budget **sends an alert but does not stop anything**. Compute keeps running and costing money. To limit spend, use compute policies (admin rules for what compute users may create), auto-termination, and the right compute type. Later lessons in this module cover all three.',
      takeaways: [
        'A budget sends an email at a threshold. It is **not a cap**.',
        'The usage dashboard and `system.billing.usage` show where DBUs were spent.',
        'Tag compute by team or project so that each cost can be traced to its owner.',
      ],
    },
    {
      id: 'diagram-shape',
      type: 'diagram',
      title: 'From cloud storage to what you build',
      spec: {
        kind: 'flow',
        steps: [
          { label: 'Cloud storage', sublabel: 'your data, as files in open formats', tone: 'accent' },
          { label: 'Databricks platform', sublabel: 'Spark compute, governance, pipelines, AI', tone: 'brand' },
          { label: 'What you build', sublabel: 'tables, dashboards, models', tone: 'good' },
        ],
      },
      caption:
        'The data usually sits in your own cloud account, and Databricks reads and writes it there. The lakehouse lesson explains which parts run in your account and which run in Databricks’ account.',
    },
    {
      id: 'mistake-database',
      type: 'mistake',
      title: 'Databricks is not a database you load data into',
      myth: '"Databricks is a database. I load my data *into* a proprietary store and it lives there."',
      reality: 'Data on Databricks is stored as files in **cloud object storage**, normally a bucket or container in your own cloud account. The files are Parquet files plus a Delta Lake log that records every change. Databricks reads and writes those files in place.\n\nThe file format is open, so other engines can read the same files. Databricks provides the engine that processes the files and the rules for who may access them.',
    },
    {
      id: 'concept-dip',
      type: 'concept',
      title: '“Data Intelligence Platform” is the name of the whole product',
      body: '**Data Intelligence Platform** is the name of the whole product, and the name the exam guide uses. The newest Databricks documentation calls the same product the **Data + AI Platform**.\n\nThe idea behind the name is that data engineering, analytics and AI share **one** platform and **one** copy of the data. “Intelligence” refers to AI features, such as code generation and questions in plain English, that use what the platform knows about your data.\n\nThe alternative is a warehouse for analysts, a data lake for data scientists, and pipelines that copy data between them. The lakehouse lesson explains the problem with that setup.',
      takeaways: [
        'The exam says “Data Intelligence Platform”. The newest docs say “Data + AI Platform”. Both mean the whole product.',
        'Data engineering, BI and AI share one platform and one copy of the data.',
      ],
    },
    {
      id: 'check-storage',
      type: 'truefalse',
      statement:
        'To use Databricks you must first migrate your data into a proprietary Databricks database format.',
      answer: false,
      explanation:
        'Data on Databricks is stored as open-format files (Parquet with a Delta Lake transaction log) in cloud object storage, normally in the customer’s own cloud account. Databricks reads those files in place, so there is no migration into a proprietary format, and other engines can still read the files.',
    },
    {
      id: 'tf-budget',
      type: 'truefalse',
      statement:
        'A Databricks budget set at 5,000 USD per month stops running compute once spend reaches 5,000 USD.',
      answer: false,
      explanation:
        'A budget for compute spend **sends email alerts** when spend crosses the threshold, but compute keeps running. To limit spend, use compute policies (admin rules for what compute users may create), auto-termination, and cheaper compute types, such as job compute for scheduled work.',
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
          text: 'Databricks is a managed platform that runs Apache Spark on many machines, over governed data in cloud storage.',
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
        a: 'Databricks does not speed up single-machine Python code. Spark splits one job across many machines.',
        b: 'Databricks combines managed Spark compute with governance and tooling, and the data stays in cloud storage.',
        c: 'Data on Databricks stays in cloud storage in open formats. There is no proprietary database to migrate into.',
        d: 'Databricks has dashboards, but dashboards are only one feature of the platform.',
      },
      explanation:
        'A single VM is no longer enough when the data outgrows one machine. Databricks starts **Spark compute on many machines** and bills it per second. The platform also provides governance (Unity Catalog), scheduling and development tools, and the data stays in cloud storage in open formats.',
      examObjective:
        'Understand the core components of the Databricks Data Intelligence Platform, such as its architecture, Delta Lake, and Unity Catalog.',
    },
    {
      id: 'flash-dbu',
      type: 'flashcard',
      front: 'What is a **DBU**, and what do you pay on classic vs serverless compute?',
      back: 'A **Databricks Unit**: the unit in which Databricks measures compute, billed per second. The price per DBU depends on the workload type. On classic compute you pay for DBUs **plus** the cloud provider’s VMs. On serverless compute you pay only for DBUs, and the price includes the machines.',
    },
    {
      id: 'recap',
      type: 'recap',
      title: 'You now know what Databricks is and how it is organized',
      points: [
        'Databricks is a **cloud platform** for data processing, analytics and AI. It runs on AWS, Azure (as Azure Databricks) and Google Cloud.',
        '**Spark, Delta Lake and MLflow** are open source, and all three come from Databricks or its founders.',
        'An **account** holds identities, billing and metastores. It contains several **workspaces**, where the work happens.',
        '**Unity Catalog** handles data governance: who can access data, where the data came from, and who used it.',
        'Compute is measured in **DBUs**. Classic compute adds a VM bill from the cloud provider; serverless compute does not.',
        '**Budgets** send email alerts. They do not cap compute spend.',
        'Data stays in cloud storage, in open formats.',
      ],
      closing: 'Next: how **Spark**, the engine under the platform, runs your code. ⚙️',
    },
  ],
}
