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
      title: 'The bill nobody can explain',
      body: 'Finance flags your team’s Databricks spend: it has tripled. The cause is a large **all-purpose cluster** someone created for a demo months ago. That cluster now runs the nightly ETL at interactive prices, with auto-termination switched off.\n\nEach compute type exists for a specific shape of work. The wrong compute type still works; it just wastes money or time. Section 1 of the exam is largely "pick the right compute for this workload".',
      atWork:
        'The most common real-world compute mistake is running production jobs on all-purpose clusters that never terminate.',
    },
    {
      id: 'diagram-menu',
      type: 'diagram',
      title: 'The whole menu',
      spec: {
        kind: 'layers',
        layers: [
          { label: 'Classic compute (your cloud account)', sublabel: 'you choose VMs, runtime, size', tone: 'neutral' },
          { label: 'All-purpose compute', sublabel: 'interactive notebooks · highest DBU rate', tone: 'brand' },
          { label: 'Job compute', sublabel: 'one scheduled run · cheapest DBU rate', tone: 'good' },
          { label: 'Serverless compute (Databricks’ account)', sublabel: 'notebooks · jobs · pipelines · no configuration', tone: 'accent' },
          { label: 'SQL warehouses', sublabel: 'SQL editor, dashboards, BI tools · serverless / pro / classic', tone: 'warn' },
        ],
      },
      caption:
        'Two questions sort almost every scenario: **who is running the work** (a person exploring, or a schedule) and **what language** (SQL only, or Python/Scala too).',
    },
    {
      id: 'concept-allpurpose-job',
      type: 'concept',
      title: 'All-purpose vs job compute',
      body: '**All-purpose compute** (formerly *interactive cluster*) is for people. You create the cluster, attach notebooks, iterate, and share it with teammates. The cluster keeps running between commands so each cell answers quickly, until someone stops it or it auto-terminates when idle.\n\n**Job compute** (formerly *automated cluster*) is for schedules. Lakeflow Jobs creates job compute when a run starts and **terminates it when the run ends**. Nobody can attach a notebook to job compute, and its DBU rate is **much lower** than the all-purpose rate. A job *can* run on an all-purpose cluster, but then it pays the interactive rate.',
      takeaways: [
        'People iterating → all-purpose.',
        'Scheduled production runs → job compute (created per run, then terminated, cheaper).',
        'Same work, different price: the rate follows the compute type.',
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
            'Runs until stopped / idle auto-termination',
            'Highest DBU rate',
          ],
        },
        right: {
          label: 'Job compute',
          sublabel: 'scheduled production',
          tone: 'good',
          items: [
            'Created per job run, terminated after',
            'No interactive access',
            'Lowest DBU rate',
            'Fresh, reproducible environment each run',
          ],
        },
      },
      caption:
        'Serverless jobs take the job-compute idea further: no cluster definition at all.',
    },
    {
      id: 'concept-serverless',
      type: 'concept',
      title: 'Serverless compute for notebooks, jobs and pipelines',
      body: 'With **serverless compute**, you pick nothing: no VM types, no worker count, no runtime version. Databricks keeps a warm fleet in its own account. Databricks attaches capacity to your notebook, job or Lakeflow pipeline in seconds, scales it, and releases it. Serverless compute is on by default in Unity Catalog workspaces.\n\nThe runtime is **versionless**: Databricks upgrades it automatically. Instead you choose an **environment version** (the Python library set) in the notebook’s Environment panel, where you also add `pip` dependencies.\n\nScheduled jobs and pipelines have two **performance modes**:\n• *Performance optimized* — the default; starts fast.\n• *Standard* — starts several minutes slower and uses fewer DBUs; for batch that is not time-critical.',
      takeaways: [
        'Serverless = no cluster configuration, fast start, autoscaling, billed per second with no idle charge.',
        'Versionless runtime; you choose an environment version.',
        'Serverless is the recommended default wherever its limits are acceptable.',
      ],
    },
    {
      id: 'concept-serverless-limits',
      type: 'concept',
      title: 'What serverless cannot do',
      body: 'Serverless trades control for convenience. The exam tests the edges:\n\n• **Languages:** notebooks run **Python and SQL only**. No Scala, no R. A `%scala` cell fails with "not supported by serverless compute".\n• **APIs:** only Spark Connect APIs; **no RDD API**, no `sc`/`sparkContext`.\n• **Spark configs:** most cannot be set; only a short allow-list works.\n• **No** compute policies, instance pools (pre-started VMs that speed up cluster start), init scripts or cluster-scoped libraries (use the environment or `%pip`).\n• **Streaming:** only the `availableNow` trigger (process what is there, then stop) and the deprecated `once`.\n• **No Spark UI** (use the query profile, Databricks’ per-query breakdown of time and rows), no `CACHE TABLE`, no global temp views.\n\nAny of these needs → classic compute.',
      takeaways: [
        'Need Scala, R, RDDs, custom Spark configs, init scripts or GPUs → classic compute.',
      ],
    },
    {
      id: 'concept-warehouse',
      type: 'concept',
      title: 'SQL warehouses: compute for SQL',
      body: 'A **SQL warehouse** (formerly *SQL endpoint*) is compute that runs **only SQL**: the SQL editor, dashboards, alerts, and external BI tools such as Power BI over JDBC/ODBC. Photon is always on. A SQL warehouse is built for **many simultaneous users**. The warehouse queues queries and **scales out by adding clusters** as concurrency rises, then removes them when demand drops.\n\nThe SQL editor and dashboards **cannot** use an all-purpose cluster; they always run on a warehouse. Notebooks can attach to a warehouse too, but only for SQL cells.',
      takeaways: [
        'BI / SQL editor / dashboards → SQL warehouse.',
        'A warehouse scales by adding clusters for **concurrency**, not by making one cluster huge.',
        'Warehouse sizes are T-shirt sizes (2X-Small … 4X-Large), not VM types.',
      ],
    },
    {
      id: 'diagram-warehouse-types',
      type: 'diagram',
      title: 'Three warehouse types',
      spec: {
        kind: 'flow',
        steps: [
          { label: 'Classic', sublabel: 'your account · ~4 min start · entry-level · Photon', tone: 'neutral' },
          { label: 'Pro', sublabel: 'your account · ~4 min start · + Predictive I/O', tone: 'accent' },
          { label: 'Serverless', sublabel: 'Databricks’ account · seconds to start · + Intelligent Workload Management', tone: 'good' },
        ],
        arrows: ['more features', 'instant & managed'],
      },
      caption:
        'The UI defaults to **serverless** where it is available. Serverless is the answer when a question stresses fast startup and idle analysts; pro or classic when compute must stay in the customer’s network.',
    },
    {
      id: 'concept-cost',
      type: 'concept',
      title: 'How the money works',
      body: 'Cost has up to two meters:\n\n• **DBUs** to Databricks, at a price per DBU set by the **workload type**. Jobs compute has the lowest list rate, SQL warehouses are in the middle, all-purpose (interactive) is the highest.\n• **Cloud infrastructure** (VMs, disks, network) to your cloud provider, **for classic compute only**.\n\nServerless has **one** meter: a higher DBU rate that includes the machines. There is no idle charge, because capacity is released when work ends.\n\nSo the same query costs different amounts on all-purpose, job, warehouse or serverless compute. **Autoscaling** and **auto-termination** are the levers on classic compute.',
      takeaways: [
        'Classic = DBUs × rate for that compute type **+** cloud VM bill.',
        'Serverless = DBUs only (infrastructure bundled), no idle cost.',
        'Idle classic clusters bill both meters: set auto-termination.',
      ],
    },
    {
      id: 'mistake-bigger',
      type: 'mistake',
      title: '“Just make the cluster bigger”',
      myth: '“Queries are slow and analysts are queuing, so we need a much larger cluster.”',
      reality:
        'For **many concurrent SQL users**, one giant cluster does not help: the bottleneck is concurrency, not raw size. A SQL warehouse **scales out**, adding clusters when users pile in and removing clusters when users leave, so cost follows demand. Size (T-shirt size) is for single-query speed; cluster count is for concurrency.',
    },
    {
      id: 'tf-jobcluster',
      type: 'truefalse',
      statement: 'A job cluster keeps running after its job finishes so the next scheduled run starts faster.',
      answer: false,
      explanation:
        'Job compute is **ephemeral**: created when the run starts, terminated when it ends. Stopping with the run is why job compute is cheap. Fast startup without a running cluster is what **serverless** compute provides.',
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
        a: 'Job clusters exist per scheduled run. Analysts firing ad hoc queries all day need something persistent and shared.',
        b: 'A fixed-size all-purpose cluster either wastes money at night or queues users at peak, at the most expensive DBU rate.',
        c: 'Concurrency-oriented SQL compute (a SQL warehouse) with autoscaling handles many users and scales cost with demand.',
        d: 'A single node cannot serve a whole team of analysts.',
      },
      explanation:
        'Match the workload’s shape: **many users + SQL + all day** → a SQL warehouse. A warehouse scales out by adding clusters as concurrency rises (serverless for fast startup). The other options are built for other shapes of work.',
      examObjective:
        'Understand Databricks Data Intelligence Platform’s compute services, including their characteristics, limitations, and cost models, and select the most suitable option for each workload use case.',
    },
    {
      id: 'mcq-serverless-limit',
      type: 'mcq',
      question:
        'A nightly job runs a notebook that mixes Python cells with a `%scala` cell calling an in-house Scala library, and uses the RDD API in one step. The team wants to move the job to serverless job compute to avoid managing clusters. What happens?',
      options: [
        { id: 'a', text: 'The job runs unchanged; serverless supports every language that classic compute supports.' },
        { id: 'b', text: 'The job fails: serverless notebooks support Python and SQL only, and the RDD API is not available. The job needs classic job compute or a rewrite.' },
        { id: 'c', text: 'The job runs, but the Scala cell is silently skipped.' },
        { id: 'd', text: 'The job runs once an instance pool is attached to the serverless job.' },
      ],
      correct: ['b'],
      optionFeedback: {
        a: 'Serverless notebooks do not support Scala or R, and only Spark Connect APIs are available.',
        b: 'Both the Scala cell and the RDD call are serverless limitations. Classic job compute (dedicated access mode for RDDs) runs the job as is.',
        c: 'Unsupported cells fail with an error; nothing is skipped silently.',
        d: 'Instance pools are a classic-compute feature and cannot be used with serverless.',
      },
      explanation:
        'Serverless compute runs **Python and SQL** notebooks through **Spark Connect**. No Scala or R cells, no RDD API, most Spark configs locked, no pools, policies or init scripts. Workloads needing those features stay on **classic** compute; scheduled ones belong on classic **job** compute for the lower rate.',
      examObjective:
        'Understand Databricks Data Intelligence Platform’s compute services, including their characteristics, limitations, and cost models, and select the most suitable option for each workload use case.',
    },
    {
      id: 'flash-compute',
      type: 'flashcard',
      front: 'Interactive development · scheduled pipeline · BI dashboards — which compute for each?',
      back: 'Development → **all-purpose** or serverless notebook.\nScheduled pipeline → **job compute** or serverless job.\nBI/SQL → **SQL warehouse**; serverless for instant startup.',
    },
    {
      id: 'recap',
      type: 'recap',
      title: 'You can now pick compute like an engineer',
      points: [
        'All-purpose: people iterating; highest DBU rate; keep auto-termination on.',
        'Job compute: created and terminated per scheduled run; lowest rate.',
        'Serverless (notebooks, jobs, pipelines): no configuration, fast start, versionless, Python/SQL only, no RDDs.',
        'SQL warehouses: SQL only, scale out for concurrency; serverless / pro / classic. The SQL editor needs a warehouse.',
        'Classic = DBUs + cloud VM bill; serverless = DBUs only.',
      ],
      closing:
        'You know which compute to pick. Next: every setting on the classic create-compute form, and why it exists. 🛠️',
    },
  ],
}
