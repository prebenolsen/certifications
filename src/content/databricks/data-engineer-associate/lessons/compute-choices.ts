import type { Lesson } from '@/types/content'

/**
 * Lesson: the compute menu and picking the right one per workload.
 * Maps to exam Section 1 (compute services: characteristics, limitations,
 * cost models). Covers sample question 4.
 *
 * v2: adds serverless compute for notebooks/jobs/pipelines and its limits,
 * the three SQL warehouse types, the two-meter cost model, and the SQL editor
 * running only on warehouses. Configuring classic compute is the next lesson.
 * Facts: research/verify-platform-governance.md §2, §3, §5.
 */
export const computeChoicesLesson: Lesson = {
  id: 'compute-choices',
  title: 'Picking the right compute (without overpaying)',
  summary:
    'All-purpose compute, job compute, SQL warehouses and serverless — what each is for, what each costs, what each cannot do, and how the exam tests the choice.',
  status: 'complete',
  cards: [
    {
      id: 'hook',
      type: 'scenario',
      eyebrow: 'Why this matters',
      title: 'A nightly job on the wrong compute',
      body: 'Finance flags your team’s Databricks spend: it has tripled. The cause is a large **all-purpose cluster** someone created for a demo months ago. That cluster now runs the nightly ETL at the all-purpose rate, which is much higher than the rate for job compute. Nobody turned on auto-termination, the setting that stops an idle cluster, so the cluster also bills when nothing is running.\n\nEach compute type is made for a specific kind of work. Work on the wrong compute type often still runs, but costs more or takes longer. Section 1 of the exam asks you to pick the right compute for a given workload.',
      atWork: 'A common and expensive mistake is running production jobs on all-purpose clusters that never terminate.',
    },
    {
      id: 'diagram-menu',
      type: 'diagram',
      title: 'The compute types, and who runs the machines',
      spec: {
        kind: 'compare',
        left: {
          label: 'Classic compute',
          sublabel: 'VMs in your cloud account',
          tone: 'brand',
          items: [
            'You choose VM types, runtime version and size',
            '**All-purpose compute**: people working in notebooks',
            '**Job compute**: one scheduled run',
            '**SQL warehouse** (classic or pro type): SQL only',
          ],
        },
        right: {
          label: 'Serverless compute',
          sublabel: 'machines in Databricks’ account',
          tone: 'accent',
          items: [
            'No VM types or runtime version to choose',
            '**Serverless for notebooks**',
            '**Serverless for jobs and pipelines**',
            '**SQL warehouse** (serverless type): SQL only',
          ],
        },
      },
      caption: 'Two questions narrow down almost every scenario: **who starts the work** (a person exploring data, or a schedule) and **which language** the work uses (SQL only, or also Python or Scala).',
    },
    {
      id: 'concept-allpurpose-job',
      type: 'concept',
      title: 'All-purpose vs job compute',
      body: '**All-purpose compute** (formerly *interactive cluster*) is for people. You create the cluster, attach notebooks, and share the cluster with teammates. The cluster keeps running between commands so each cell answers quickly, until someone stops it or it auto-terminates when idle.\n\n**Job compute** (formerly *automated cluster*) is for schedules. Lakeflow Jobs creates job compute when a run starts and **terminates it when the run ends**. A job can run a notebook, but nobody can attach a notebook to job compute and work in it interactively. The price per DBU is **much lower** on job compute than on all-purpose compute. A job *can* run on an all-purpose cluster, but the job then pays the all-purpose rate.',
      takeaways: [
        'People working interactively use all-purpose compute.',
        'Scheduled production runs use job compute, which is created per run, terminated afterwards, and cheaper.',
        'The same work costs more on all-purpose compute, because the DBU price follows the compute type.',
      ],
    },
    {
      id: 'diagram-compute',
      type: 'diagram',
      title: 'All-purpose vs job, side by side',
      spec: {
        kind: 'compare',
        left: {
          label: 'All-purpose compute',
          sublabel: 'interactive development',
          tone: 'brand',
          items: [
            'Notebooks, exploration, debugging',
            'Shared by a team',
            'Runs until stopped, or until auto-termination when idle',
            'Highest DBU rate on classic compute',
          ],
        },
        right: {
          label: 'Job compute',
          sublabel: 'scheduled production',
          tone: 'good',
          items: [
            'Created per job run, terminated after',
            'No interactive access',
            'Lowest DBU rate on classic compute',
            'Fresh, identical environment for each run',
          ],
        },
      },
      caption: 'Serverless jobs are also created per run, but need no cluster definition.',
    },
    {
      id: 'concept-serverless',
      type: 'concept',
      title: 'Serverless compute for notebooks, jobs and pipelines',
      body: 'With **serverless compute**, you do not choose VM types, a worker count or a runtime version. Databricks keeps machines ready in its own account. When your work starts, Databricks connects some of these machines to your notebook, job or Lakeflow pipeline. Databricks then adds machines when needed and releases them when the work ends. Serverless compute is on by default in Unity Catalog workspaces.\n\nThe runtime is **versionless**: Databricks upgrades the runtime automatically. You choose an **environment version** (the set of Python libraries) in the notebook’s Environment panel, where you also add `pip` packages.\n\nScheduled jobs and pipelines have two **performance modes**:\n• *Performance optimized*: the default. Usually starts in under a minute.\n• *Standard*: takes about 4 to 6 minutes to start and uses fewer DBUs. Suits batch work that is not time-critical.',
      takeaways: [
        'Serverless compute needs no cluster configuration, starts fast, scales automatically, and bills per second.',
        'The runtime is versionless; you choose an environment version.',
        'Databricks recommends serverless compute wherever the workload fits its limits.',
      ],
    },
    {
      id: 'concept-serverless-limits',
      type: 'concept',
      title: 'What serverless cannot do',
      body: 'Serverless compute gives you less control than classic compute. The exam tests these limits:\n\n• **Languages:** notebooks run **Python and SQL only**. A `%scala` or `%r` cell fails.\n• **APIs:** **no RDD API** and no `sparkContext`. Serverless accepts only **Spark Connect** APIs. Spark Connect is the Spark interface that sends DataFrame and SQL plans to a remote cluster.\n• **Spark settings:** only a short list can be changed.\n• **Streaming** in notebooks and jobs: only the `availableNow` trigger (process the available data, then stop) and the deprecated `once` trigger. Module 2 covers triggers.\n• **Caching and views:** no `CACHE TABLE` and no global temporary views.\n• **No Spark UI.** Use the **query profile** instead, which shows the time and rows for each step of a query. Module 6 covers the query profile.',
      takeaways: [
        'A notebook that needs Scala, R, RDDs or custom Spark settings needs classic compute.',
      ],
    },
    {
      id: 'concept-serverless-unsupported',
      type: 'concept',
      title: 'Cluster features that serverless does not have',
      body: 'Four features belong to classic compute only, because each one controls a cluster that you configure yourself:\n\n• **Compute policies**: admin rules for what compute users may create.\n• **Instance pools**: VMs kept ready so that clusters start faster.\n• **Init scripts**: shell scripts that run on every node while a cluster starts. Module 6 covers init scripts.\n• **Compute-scoped libraries**: libraries installed on a whole cluster. On serverless compute, install libraries in the notebook’s Environment panel or with `%pip`.\n\nThe next lesson covers compute policies and instance pools in detail.',
      takeaways: [
        'Compute policies, instance pools, init scripts and compute-scoped libraries all require classic compute.',
      ],
    },
    {
      id: 'concept-warehouse',
      type: 'concept',
      title: 'SQL warehouses: compute for SQL',
      body: 'A **SQL warehouse** (formerly *SQL endpoint*) is compute that runs **only SQL**. SQL warehouses serve the SQL editor, dashboards, alerts, and external BI tools such as Power BI. **Photon**, Databricks’ faster query engine, is always on.\n\nA SQL warehouse is built for **many simultaneous users**. A warehouse consists of one or more identical clusters. When too many queries arrive at once, the warehouse puts queries in a queue and **adds clusters**. When demand drops, the warehouse removes clusters again.\n\nThe SQL editor and dashboards **cannot** use an all-purpose cluster; they always run on a warehouse. A notebook can attach to a warehouse too, but then only SQL and Markdown cells run.',
      takeaways: [
        'The SQL editor, dashboards and BI tools run on a SQL warehouse.',
        'For more simultaneous users, a warehouse adds clusters. For faster single queries, choose a larger warehouse size.',
        'Warehouse sizes have names from 2X-Small to 4X-Large; you do not choose VM types. (5X-Large is in preview.)',
      ],
    },
    {
      id: 'diagram-warehouse-types',
      type: 'diagram',
      title: 'Three warehouse types',
      spec: {
        kind: 'flow',
        steps: [
          { label: 'Classic', sublabel: 'your cloud account · starts in about 4 minutes · Photon', tone: 'neutral' },
          { label: 'Pro', sublabel: 'your cloud account · starts in about 4 minutes · adds Predictive I/O', tone: 'accent' },
          { label: 'Serverless', sublabel: 'Databricks’ account · starts in seconds · adds Intelligent Workload Management', tone: 'good' },
        ],
        arrows: ['faster scans', 'faster start and scaling'],
      },
      caption: 'Each type has all the performance features of the type before it. The next card explains the two added features.',
    },
    {
      id: 'concept-warehouse-types',
      type: 'concept',
      title: 'Choosing a warehouse type',
      body: '• **Serverless** is the default in the UI where it is available. A serverless warehouse starts in 2 to 6 seconds. Serverless includes **Intelligent Workload Management**, which predicts how much compute the queries need and adds clusters quickly when queries wait.\n• **Pro** runs in your own cloud account. Choose pro when serverless is not available in your region, or when the warehouse must reach databases inside your private network. Pro includes **Predictive I/O**, which speeds up queries that read a small part of a large table.\n• **Classic** also runs in your own cloud account. Classic has Photon but neither of the other two features, so it gives entry-level performance.\n\nAll three types have an **Auto Stop** setting, which stops the warehouse after a number of idle minutes. The default is 10 minutes for serverless and 45 minutes for pro and classic.',
      takeaways: [
        'Fast startup and demand that comes and goes point to a serverless warehouse.',
        'Compute that must run in the customer’s own network points to a pro warehouse.',
      ],
    },
    {
      id: 'concept-cost',
      type: 'concept',
      title: 'What you pay for: DBUs and VMs',
      body: 'On **classic compute** you pay two charges:\n\n• **DBUs**, for the Databricks platform. The price per DBU depends on the **compute type**. Starting list prices are lowest for job compute, higher for SQL warehouses, and highest for all-purpose compute.\n• **Cloud infrastructure** (VMs, disks, network), charged by your cloud provider.\n\nOn **serverless compute** you pay **only DBUs**, at a higher price per DBU that includes the machines.\n\nIdle time costs money on compute that keeps running:\n• An idle classic cluster costs both DBUs and VMs until auto-termination stops the cluster.\n• An idle SQL warehouse, including a serverless one, costs money until Auto Stop stops the warehouse.\n• Serverless notebooks, jobs and pipelines have no cluster to leave running, because Databricks releases the machines when the work ends.',
      takeaways: [
        'Classic compute costs DBUs **plus** the cloud provider’s VM bill.',
        'Serverless compute costs DBUs only; the machines are included in the price.',
        'Set auto-termination on clusters and Auto Stop on warehouses, so that idle compute stops billing.',
      ],
    },
    {
      id: 'mistake-bigger',
      type: 'mistake',
      title: 'Queued queries need more clusters, not a larger one',
      myth: '“Analysts’ queries are waiting in a queue, so we need a much larger cluster.”',
      reality: 'A queue means too many queries at the same time, and one larger cluster is the wrong fix. A SQL warehouse solves the problem by **adding clusters** when many users run queries, and removing clusters when the users leave. The cost then follows the demand.\n\nA larger warehouse **size** helps with a different problem: a single query that is slow because it processes a lot of data.',
    },
    {
      id: 'tf-jobcluster',
      type: 'truefalse',
      statement: 'A job cluster keeps running after its job finishes so the next scheduled run starts faster.',
      answer: false,
      explanation: 'Job compute is created when the run starts and terminated when the run ends, so a job cluster never costs money between runs. To start scheduled runs quickly without a running cluster, use **serverless** compute for the job.',
    },
    {
      id: 'mcq-compute',
      type: 'mcq',
      question:
        'Business analysts run ad hoc SQL queries on curated Delta tables throughout the day. You need efficient query performance, fast startup, support for many simultaneous users, and cost control (no permanently oversized clusters). Which configuration fits best?',
      options: [
        { id: 'a', text: 'A job cluster with autoscaling designed for scheduled ETL workflows.' },
        { id: 'b', text: 'An all-purpose cluster with a fixed number of worker nodes.' },
        { id: 'c', text: 'A high-concurrency SQL compute resource with autoscaling enabled.' },
        { id: 'd', text: 'A single-node cluster for lightweight development tasks.' },
      ],
      correct: ['c'],
      optionFeedback: {
        a: 'A job cluster exists only for one scheduled run. Analysts who run ad hoc queries all day need shared compute that is available when they need it.',
        b: 'A fixed-size all-purpose cluster is too large when few analysts are working and too small at peak, and all-purpose compute has a higher DBU rate than a classic SQL warehouse.',
        c: 'This describes a SQL warehouse: it adds clusters for many simultaneous users and removes them when demand drops.',
        d: 'A single node cannot serve a whole team of analysts.',
      },
      explanation: 'Many users running SQL throughout the day need a **SQL warehouse**. A warehouse adds clusters when many queries arrive at once and removes clusters when demand drops, so cost follows demand. A serverless warehouse also starts in seconds. Job clusters are for scheduled runs, and all-purpose clusters are for interactive development in notebooks.',
      examObjective:
        'Understand Databricks Data Intelligence Platform’s compute services, including their characteristics, limitations, and cost models, and select the most suitable option for each workload use case.',
    },
    {
      id: 'mcq-serverless-limit',
      type: 'mcq',
      question:
        'A nightly job runs a notebook that mixes Python cells with a `%scala` cell calling an in-house Scala library, and uses the RDD API in one step. The team wants to move the job to serverless job compute to avoid managing clusters. What happens?',
      options: [
        { id: 'a', text: 'The job runs unchanged, because serverless supports the same languages and APIs as classic compute.' },
        { id: 'b', text: 'The job fails, because serverless notebooks support neither Scala cells nor the RDD API.' },
        { id: 'c', text: 'The job runs, but serverless skips the Scala cell and converts the RDD step to a DataFrame.' },
        { id: 'd', text: 'The job runs only after the team attaches an instance pool to the serverless job.' },
      ],
      correct: ['b'],
      optionFeedback: {
        a: 'Serverless notebooks do not support Scala or R, and only Spark Connect APIs are available.',
        b: 'Serverless supports neither the Scala cell nor the RDD call. The job runs unchanged on classic job compute in dedicated access mode, the cluster setting that allows RDDs.',
        c: 'An unsupported cell fails with an error; serverless does not skip or convert code.',
        d: 'Instance pools are a classic-compute feature and cannot be used with serverless.',
      },
      explanation: 'Notebooks on serverless compute run **Python and SQL only**, and the RDD API is not available. The job therefore needs a rewrite or **classic** compute. For a scheduled job, choose classic **job** compute, because its DBU rate is lower than the all-purpose rate.',
      examObjective:
        'Understand Databricks Data Intelligence Platform’s compute services, including their characteristics, limitations, and cost models, and select the most suitable option for each workload use case.',
    },
    {
      id: 'flash-compute',
      type: 'flashcard',
      front: 'Which compute fits each workload: interactive development, a scheduled pipeline, BI dashboards?',
      back: 'Interactive development: **all-purpose** compute or a serverless notebook.\nScheduled pipeline: **job compute** or a serverless job.\nBI dashboards: a **SQL warehouse**, with the serverless type for the fastest start.',
    },
    {
      id: 'recap',
      type: 'recap',
      title: 'You can now pick the right compute for a workload',
      points: [
        'All-purpose compute is for people working interactively and has the highest DBU rate on classic compute, so keep auto-termination on.',
        'Job compute is created and terminated for each scheduled run, and has the lowest DBU rate on classic compute.',
        'Serverless compute for notebooks, jobs and pipelines needs no configuration and starts fast. Notebooks run Python and SQL only, without RDDs.',
        'SQL warehouses run only SQL and add clusters for many simultaneous users. The types are serverless, pro and classic.',
        'The SQL editor and dashboards always need a SQL warehouse.',
        'Classic compute costs DBUs plus the cloud VM bill; serverless compute costs DBUs only.',
      ],
      closing: 'You know which compute to pick. Next: the settings on the form that creates classic compute, and why each setting exists. 🛠️',
    },
  ],
}
