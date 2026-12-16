import type { Lesson } from '@/types/content'

/**
 * Lesson: configuring classic compute — runtime, access modes, policies,
 * sizing, autoscaling, auto-termination, Photon, pools, spot, lifecycle.
 * Maps to exam Section 1 (compute services: characteristics, limitations,
 * cost models).
 *
 * Added in the v2 rebuild. Facts: research/verify-platform-governance.md §1,
 * §4 and the policy-family docs check in research/author-report-platform.md.
 */
export const clusterConfigurationLesson: Lesson = {
  id: 'cluster-configuration',
  title: 'Configuring classic compute',
  summary:
    'Runtimes, access modes, compute policies, autoscaling, auto-termination, Photon, pools and spot — every setting on the create-compute form, and why it exists.',
  status: 'complete',
  cards: [
    {
      id: 'hook',
      type: 'scenario',
      eyebrow: 'Why this matters',
      title: 'Same form, two very different bills',
      body: 'Two engineers fill in the same **Create compute** form. One picks the Personal Compute policy, a current LTS runtime, single node, 30-minute auto-termination. The other picks Unrestricted, 20 large workers with no autoscaling, and never sets auto-termination.\n\nBoth clusters run the same notebook. The first cluster costs a few dollars a day; the second runs all weekend. Serverless hides these choices. On classic compute each choice is yours, and the exam asks what each setting does.',
      atWork:
        'Most "why is this so expensive" and "why can’t I use RDDs here" questions are answered by one field on this form.',
    },
    {
      id: 'concept-anatomy',
      type: 'concept',
      title: 'Driver and workers',
      body: 'A classic cluster is a set of cloud VMs: one **driver** node and zero or more **worker** nodes. The driver runs your notebook and the Spark planner. Each worker hosts an executor that runs tasks: the Spark lesson’s model, made physical.\n\nOn the form you choose a **worker type** and a **driver type**: cloud instance types such as `i3.xlarge` on AWS or `Standard_DS3_v2` on Azure. The driver type defaults to **Auto** (formerly "same as worker"). The form shows an estimated **DBU/hour**; your cloud provider bills the VMs separately.',
      takeaways: [
        'Driver = coordination and collected results; workers = parallel work.',
        'Bigger driver when you collect large results; more/bigger workers for more data.',
      ],
    },
    {
      id: 'concept-single-node',
      type: 'concept',
      title: 'Single node vs multi-node',
      body: '**Multi-node** (the default) is a driver plus workers: real distributed Spark.\n\n**Single node** has **no workers**; the driver does all the work. Single node is for small data, non-distributed code such as pandas or scikit-learn, and cheap personal development. Spark still runs, on the driver’s cores. A single-node cluster cannot be converted to multi-node later; create a new cluster.',
      takeaways: [
        'Single node = driver only. Good for small data and single-machine libraries.',
        'Distributed processing of large data needs multi-node.',
      ],
    },
    {
      id: 'concept-runtime',
      type: 'concept',
      title: 'Databricks Runtime: the software on the machines',
      body: '**Databricks Runtime** (DBR) is the versioned set of software installed on every node. A runtime bundles a specific Apache Spark version, Scala, Python, Java, Delta Lake and a curated set of libraries, plus Databricks’ own performance work. A version looks like `17.3 LTS`.\n\n• **LTS** (*Long Term Support*) versions get fixes for years. Use LTS versions for production so jobs do not shift under you.\n• **Databricks Runtime for Machine Learning** (the *ML* checkbox) adds ML libraries such as PyTorch, TensorFlow, XGBoost and MLflow.\n\nPinning one runtime across development and production makes results reproducible. (Serverless has no runtime choice: it is versionless.)',
      takeaways: [
        'Runtime version = Spark version + libraries; choose an **LTS** for production.',
        'ML runtime = standard runtime + ML libraries.',
        'Many features state a minimum runtime ("requires DBR 15.4 LTS or above").',
      ],
    },
    {
      id: 'concept-access-modes',
      type: 'concept',
      title: 'Access modes: who can share this cluster',
      body: 'The **access mode** decides who can use the cluster, how they are isolated, and so what code may run:\n\n• **Standard** (formerly **Shared**) — many users share one cluster, isolated from each other by **Lakeguard**, Databricks’ user-isolation layer. The recommended mode. The price of isolation: **no RDD API, no R**, no ML runtime, no GPUs; cloud storage only through Unity Catalog.\n• **Dedicated** (formerly **Single user**) — assigned to **one user or one group**. Full Spark: RDDs, R, ML runtime, GPUs.\n• **Auto** (the default) — Databricks picks: Standard, unless you chose an ML runtime, a GPU type or an old runtime, in which case it picks Dedicated.\n\n**No isolation shared** is legacy, not Unity Catalog-capable, and should not be chosen.',
      takeaways: [
        'Standard = shared + isolated + some APIs blocked.',
        'Dedicated = one user/group, everything allowed.',
        'Standard and Dedicated both work with Unity Catalog; "no isolation" does not.',
      ],
    },
    {
      id: 'diagram-access-modes',
      type: 'diagram',
      title: 'Standard vs Dedicated',
      spec: {
        kind: 'compare',
        left: {
          label: 'Standard',
          sublabel: 'formerly Shared',
          tone: 'good',
          items: [
            'Many users, isolated by Lakeguard',
            'Python, SQL, Scala (Spark Connect)',
            'No RDDs, no R, no ML runtime, no GPU',
            'Databricks’ recommended default',
          ],
        },
        right: {
          label: 'Dedicated',
          sublabel: 'formerly Single user',
          tone: 'brand',
          items: [
            'One user or one group',
            'Full Spark API incl. RDDs and `sparkContext`',
            'R, ML runtime, GPUs supported',
            'Use when Standard’s limits block you',
          ],
        },
      },
      caption:
        'Exam stems hint at the mode: "team shares one cluster" → Standard; "needs RDDs / R / ML runtime" → Dedicated.',
    },
    {
      id: 'concept-policies',
      type: 'concept',
      title: 'Compute policies: guardrails on the form',
      body: 'A **compute policy** is a set of rules that fixes, limits or hides fields on the create-compute form. A policy can set allowed instance types, maximum workers, required auto-termination, permitted runtimes, mandatory cost tags and access mode. Think of a policy as an IAM policy for clusters. Admins decide **who may use which policy**. Users without the *Unrestricted cluster creation* entitlement can only create compute through policies granted to them.\n\nDefault policies every workspace has:\n• **Personal Compute** — single-node, minimal options; **all users have it by default**.\n• **Shared Compute** — multi-node, Standard access mode, for teams.\n• **Power User Compute** — multi-node, ML runtime, for data scientists.\n• **Job Compute** — for jobs only.\n\n**Unrestricted** is not a policy; it means no policy, every field open.',
      takeaways: [
        'Policies cap cost and enforce standards before a cluster exists.',
        'Personal Compute is available to everyone by default.',
        'Policies do not apply to serverless.',
      ],
    },
    {
      id: 'concept-autoscaling',
      type: 'concept',
      title: 'Autoscaling: a range, not a number',
      body: 'Instead of a fixed worker count, **autoscaling** takes a **minimum and maximum**. Databricks adds workers when tasks queue and removes them when they sit idle. On the Premium plan, Databricks uses *optimized autoscaling*, which can jump from min to max quickly and scales down faster on job compute than on all-purpose compute.\n\nAutoscaling fits workloads whose size varies: interactive clusters, jobs with a heavy and a light phase. For a steady batch job, a fixed size can be just as cheap and avoids scaling delays. Autoscaling changes the number of workers, never the driver.',
      takeaways: [
        'Autoscaling = min/max workers, scaled on load.',
        'Autoscaling helps variable workloads; a fixed size suits steady ones.',
      ],
    },
    {
      id: 'concept-autotermination',
      type: 'concept',
      title: 'Auto-termination: the most important cost field',
      body: '"**Terminate after N minutes of inactivity**" stops an all-purpose cluster when nothing has run for N minutes (allowed range 10 to 10,000). A running cluster bills DBUs **and** VMs even when idle; a terminated one bills nothing.\n\nJob compute does not need auto-termination, because job compute terminates when its run ends. Neither does serverless, which releases capacity on its own.',
      takeaways: [
        'Idle running cluster = full price. Terminated = free.',
        'Set auto-termination on every all-purpose cluster (a policy can enforce it).',
      ],
    },
    {
      id: 'concept-photon',
      type: 'concept',
      title: 'Photon: faster engine, higher rate',
      body: '**Photon** (formerly *Delta Engine*) is Databricks’ native, vectorized query engine, written in C++. Photon replaces Spark’s JVM execution for supported SQL and DataFrame operators and falls back to normal Spark for the rest, so results never change.\n\nPhoton speeds up scans, joins, aggregations and Delta/Parquet writes on large data, but does **not** help Python/Scala **UDFs**, RDD code, stateful streaming, or queries that already take a second or two.\n\nPhoton is always on for SQL warehouses and serverless, and a checkbox (on by default) for classic compute. The catch: Photon burns **DBUs at a higher rate**. Photon saves money only when the speed-up outweighs the rate increase, which is typical for heavy SQL/DataFrame ETL.',
      takeaways: [
        'Photon = vectorized C++ engine for SQL and DataFrames.',
        'Photon is no help for UDF-heavy or RDD code; costs more per DBU.',
      ],
    },
    {
      id: 'concept-pools',
      type: 'concept',
      title: 'Instance pools: warm machines on standby',
      body: 'Cluster start is slow mostly because the cloud has to provision VMs. An **instance pool** keeps a set of **idle, ready-to-use instances**. Clusters attached to the pool take machines from it, so they **start and autoscale faster**, and return the machines when the clusters terminate. An empty pool requests new instances from the cloud.\n\nBilling: instances idle in the pool cost **no DBUs**, but your **cloud provider still bills the VMs**. Pools are a classic-compute feature that serverless cannot use. Where a workload can run serverless, Databricks recommends serverless instead.',
      takeaways: [
        'Pool = idle VMs kept warm → faster cluster start.',
        'Idle pool instances: no DBUs, but cloud VM cost.',
      ],
    },
    {
      id: 'concept-spot',
      type: 'concept',
      title: 'Spot instances: cheap workers that can vanish',
      body: '**Spot instances** are spare cloud capacity sold at a deep discount, which the cloud can take back at short notice. The *Use spot instances* option applies them to **workers**. The **driver is always on-demand**, because losing it kills the whole cluster. If a spot worker is reclaimed, Spark reruns its tasks elsewhere: the job slows down but survives.\n\nSpot instances are good for fault-tolerant batch ETL; a poor fit for tight deadlines.',
    },
    {
      id: 'concept-lifecycle',
      type: 'concept',
      title: 'Restart vs terminate vs delete',
      body: 'Three buttons that are easy to confuse:\n\n• **Restart** — stops and starts the same cluster. Clears all in-memory state: variables, cached data, Python processes. Use Restart after installing libraries or to fix a stuck environment. Configuration is unchanged.\n• **Terminate** — stops the cluster and **all billing**. The configuration is kept, so **Start** brings the cluster back later. Terminated compute is deleted automatically after 30 days unless an admin **pins** it.\n• **Delete** — removes the cluster and its configuration permanently.',
      takeaways: [
        'Restart = fresh state, same cluster. Terminate = stop paying, keep config. Delete = gone.',
      ],
    },
    {
      id: 'concept-permissions',
      type: 'concept',
      title: 'Who can see and use a cluster',
      body: 'Clusters are workspace objects with their own permissions:\n\n• **Can Attach To** — attach notebooks and run code.\n• **Can Restart** — everything Can Attach To allows, plus start, restart and terminate.\n• **Can Manage** — everything Can Restart allows, plus edit the configuration, change permissions, delete.\n\nThe Compute page only lists clusters you have some permission on, which is why colleagues often "can’t see" a cluster. Separately, a **Dedicated** cluster runs code only for its assigned user or group, whatever the permissions say.',
    },
    {
      id: 'tf-pool',
      type: 'truefalse',
      statement:
        'Idle instances waiting in an instance pool incur Databricks DBU charges as well as cloud VM charges.',
      answer: false,
      explanation:
        'Databricks does **not** charge DBUs for instances idle in a pool; the cloud provider still bills for the running VMs. Pools trade that VM cost for faster cluster start and autoscaling on classic compute.',
    },
    {
      id: 'mcq-access-mode',
      type: 'mcq',
      question:
        'Five analysts want to share one all-purpose cluster for Python and SQL notebooks on Unity Catalog data, with each user’s permissions enforced. One data scientist separately needs the ML runtime and RDD-based legacy code. Which configuration is correct?',
      options: [
        { id: 'a', text: 'One cluster in No isolation shared mode for everyone.' },
        { id: 'b', text: 'A Standard access mode cluster for the analysts; a Dedicated access mode cluster for the data scientist.' },
        { id: 'c', text: 'A Dedicated cluster assigned to the analysts’ group for both workloads, with the ML runtime.' },
        { id: 'd', text: 'A Standard access mode cluster with the ML runtime for everyone.' },
      ],
      correct: ['b'],
      optionFeedback: {
        a: 'No isolation shared is legacy and not Unity Catalog-capable.',
        b: 'Standard isolates shared users; Dedicated allows the ML runtime and RDDs that Standard blocks.',
        c: 'Assigning to the analysts’ group would exclude the data scientist, and one cluster for both needs gives up Standard’s per-user isolation for no reason.',
        d: 'Standard access mode does not support the ML runtime or the RDD API.',
      },
      explanation:
        '**Standard** access mode (formerly Shared) lets many users share compute with Lakeguard isolation, but blocks RDDs, R, the ML runtime and GPUs. **Dedicated** (formerly Single user) is assigned to one user or group and supports all four of those features.',
      examObjective:
        'Understand Databricks Data Intelligence Platform’s compute services, including their characteristics, limitations, and cost models, and select the most suitable option for each workload use case.',
    },
    {
      id: 'mcq-cost-controls',
      type: 'mcq',
      question:
        'A platform team wants every non-admin user’s all-purpose compute to use approved instance types, at most 4 workers, a cost-center tag, and auto-termination of 60 minutes or less. What should the team use?',
      options: [
        { id: 'a', text: 'An account-level budget with a monthly threshold.' },
        { id: 'b', text: 'A custom compute policy enforcing those settings, granted to the users’ group, with unrestricted cluster creation not granted.' },
        { id: 'c', text: 'An instance pool with 4 idle instances.' },
        { id: 'd', text: 'Photon enabled on every cluster.' },
      ],
      correct: ['b'],
      optionFeedback: {
        a: 'Budgets alert by email after spend happens; they cannot restrict how compute is configured.',
        b: 'Compute policies fix and limit form fields; users without unrestricted creation must use the policies granted to them.',
        c: 'Pools speed up start times; they do not limit configuration or require tags.',
        d: 'Photon changes the execution engine (and the DBU rate), not who can create what.',
      },
      explanation:
        'A **compute policy** restricts configuration at creation time: instance types, worker limits, required tags, auto-termination, runtimes, access modes. Admins grant policies to users and groups. Users without the *Unrestricted cluster creation* entitlement can only create compute through the policies granted to them.',
      examObjective:
        'Understand Databricks Data Intelligence Platform’s compute services, including their characteristics, limitations, and cost models, and select the most suitable option for each workload use case.',
    },
    {
      id: 'flash-lifecycle',
      type: 'flashcard',
      front: 'Restart vs terminate: what does each do to state, configuration and billing?',
      back: '**Restart**: same cluster, in-memory state cleared, config kept, keeps billing once running. **Terminate**: stops all billing, state lost, config kept so the cluster can be started again (auto-deleted after 30 days unless pinned).',
    },
    {
      id: 'recap',
      type: 'recap',
      title: 'You can now read the create-compute form',
      points: [
        'Driver + workers; **single node** = driver only, for small or non-distributed work.',
        '**Databricks Runtime** = Spark + libraries, versioned; **LTS** for production; **ML runtime** adds ML libraries.',
        'Access modes: **Standard** (shared, isolated, no RDD/R/ML runtime), **Dedicated** (one user/group, everything), **Auto** default.',
        '**Compute policies** limit the form; Personal Compute is open to all by default.',
        'Autoscaling = min/max workers; **auto-termination** stops idle billing.',
        '**Photon**: faster SQL/DataFrame, higher DBU rate, no help for UDFs.',
        '**Pools**: warm VMs, no DBUs while idle; **spot** workers are cheap but reclaimable; driver stays on-demand.',
        'Restart clears state; terminate stops billing and keeps config; delete removes the cluster and its config.',
      ],
      closing:
        'The machines are configured. Last stop in this module: working in the workspace itself — notebooks and the tools built into them. 📓',
    },
  ],
}
