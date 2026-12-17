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
    'Runtimes, access modes, compute policies, autoscaling, auto-termination, Photon, instance pools and spot instances: the main settings on the create-compute form, and why each one exists.',
  status: 'complete',
  cards: [
    {
      id: 'hook',
      type: 'scenario',
      eyebrow: 'Why this matters',
      title: 'Same form, two very different costs',
      body: 'Two engineers fill in the same **Create compute** form. The first engineer picks a single small machine that shuts down after 30 idle minutes. The second engineer picks 20 large workers and no automatic shutdown.\n\nBoth clusters run the same notebook on a Friday afternoon. The first cluster stops half an hour after the work ends. The second cluster keeps all 20 workers running, and billing, through the weekend.\n\nServerless compute makes these choices for you. On classic compute you make each choice yourself, and the exam asks what each setting does.',
      atWork: '“Why is this cluster so expensive?” and “Why can’t I use RDDs here?” are common questions. One field on this form often holds the answer.',
    },
    {
      id: 'concept-anatomy',
      type: 'concept',
      title: 'Driver and workers',
      body: 'A classic cluster is a set of cloud VMs: one **driver** node and zero or more **worker** nodes. The driver node runs your notebook code and plans the Spark work. Each worker node runs one Spark executor, which carries out the tasks.\n\nOn the form you choose a **worker type** and a **driver type**. Both are cloud instance types, such as `i3.xlarge` on AWS or `Standard_DS3_v2` on Azure. The driver type defaults to **Auto** (formerly "Same as worker").\n\nThe form shows an estimate of the **DBUs per hour**. The estimate does not include the VMs, which your cloud provider bills separately.',
      takeaways: [
        'Choose a larger driver when you collect large results to the driver.',
        'Choose more or larger workers when you process more data.',
      ],
    },
    {
      id: 'concept-single-node',
      type: 'concept',
      title: 'Single node vs multi-node',
      body: '**Multi-node** (the default) has a driver and workers, so Spark spreads the work across several machines.\n\n**Single node** has **no workers**; the driver does all the work. Single node is for small data, non-distributed code such as pandas or scikit-learn, and cheap personal development. Spark code still runs, but only on the driver’s cores. A single-node cluster cannot be converted to multi-node later; create a new cluster.',
      takeaways: [
        'A single-node cluster has only a driver, and suits small data and single-machine libraries.',
        'Processing large data needs a multi-node cluster.',
      ],
    },
    {
      id: 'concept-runtime',
      type: 'concept',
      title: 'Databricks Runtime: the software on the machines',
      body: '**Databricks Runtime** (DBR) is the versioned set of software installed on every node. A runtime contains a specific version of Apache Spark, plus Scala, Python, Java, Delta Lake and common libraries. A runtime version looks like `17.3 LTS`.\n\n• **LTS** (*Long Term Support*) versions get stability and security fixes for three years. Use an LTS version for production, so that jobs do not need frequent upgrades.\n• **Databricks Runtime for Machine Learning** (the *Machine learning* checkbox, often called the **ML runtime**) adds libraries such as PyTorch, TensorFlow and XGBoost.\n\nUse the same runtime version in development and production, so that code behaves the same in both. Serverless compute has no runtime choice, because Databricks upgrades the serverless runtime automatically.',
      takeaways: [
        'The runtime version decides the Spark version and the installed libraries. Choose an **LTS** version for production.',
        'The ML runtime is the standard runtime plus machine-learning libraries.',
        'Many features require a minimum runtime, such as "DBR 15.4 LTS or above".',
      ],
    },
    {
      id: 'concept-access-modes',
      type: 'concept',
      title: 'Access modes: who can use the cluster, and which code runs',
      body: 'The **access mode** decides who can use a cluster and which code the cluster can run:\n\n• **Standard** (formerly **Shared**): many users share one cluster. **Lakeguard**, Databricks’ isolation layer, keeps each user’s code and data separate. Because of that isolation, Standard supports **no RDD API, no R, no ML runtime and no GPUs**.\n• **Dedicated** (formerly **Single user**): the cluster is assigned to **one user or one group**. Dedicated supports RDDs, R, the ML runtime and GPUs.\n\nThe form defaults to **Auto**, which picks one of these two modes for you. Auto picks Standard, unless you chose an ML runtime, a GPU instance type or a runtime older than 14.3. In those cases Auto picks Dedicated.\n\nA legacy mode, **No isolation shared**, does not work with Unity Catalog. Do not choose No isolation shared for new clusters.',
      takeaways: [
        'Standard: many users, isolated from each other, with some APIs blocked.',
        'Dedicated: one user or one group, with RDDs, R, the ML runtime and GPUs.',
        'Databricks recommends Standard unless the work needs something Standard blocks.',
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
            'No RDDs, no R, no ML runtime, no GPUs',
            'Recommended by Databricks',
          ],
        },
        right: {
          label: 'Dedicated',
          sublabel: 'formerly Single user',
          tone: 'brand',
          items: [
            'One user or one group',
            'RDDs and `sparkContext` supported',
            'R, ML runtime, GPUs supported',
            'Use when the work needs something Standard blocks',
          ],
        },
      },
      caption: 'Exam questions hint at the mode. A team that shares one cluster points to Standard. A need for RDDs, R or the ML runtime points to Dedicated.',
    },
    {
      id: 'concept-policies',
      type: 'concept',
      title: 'Compute policies: limits on what users can create',
      body: 'A **compute policy** is a set of rules that fixes, limits or hides fields on the create-compute form. A policy can set:\n\n• which instance types and runtimes are allowed\n• the maximum number of workers\n• a required auto-termination time\n• required cost tags, such as the team name\n• the access mode\n\nAdmins decide **which users and groups may use which policy**. Users without the *Unrestricted cluster creation* entitlement can create compute only through the policies granted to them.\n\nWith that entitlement, a user can also choose **Unrestricted** in the policy field. Unrestricted means that no policy applies and every field is open.',
      takeaways: [
        'A policy limits cost and enforces standards before a cluster is created.',
        'Policies do not apply to serverless compute.',
      ],
    },
    {
      id: 'concept-default-policies',
      type: 'concept',
      title: 'The four default policies',
      body: 'Every workspace starts with four policies:\n\n• **Personal Compute**: a single-node cluster for one person, with few options.\n• **Shared Compute**: a multi-node cluster in Standard access mode, for teams.\n• **Power User Compute**: a multi-node cluster in Dedicated access mode with the ML runtime, for larger data-science work.\n• **Job Compute**: compute for jobs.\n\nAll users can use **Personal Compute** by default. The other three policies are only for workspace admins until an admin grants them to more users.',
      takeaways: [
        'Personal Compute is the only policy that all users have by default.',
      ],
    },
    {
      id: 'concept-autoscaling',
      type: 'concept',
      title: 'Autoscaling: a minimum and maximum number of workers',
      body: 'With **autoscaling**, you set a **minimum and a maximum** number of workers instead of a fixed number. Databricks adds workers when tasks wait, and removes workers that are idle. Autoscaling changes only the number of workers; the driver stays the same.\n\nWorkspaces on the Premium plan or above use *optimized autoscaling*, which goes from the minimum to the maximum in at most two steps. Optimized autoscaling removes underused workers after 40 seconds on job compute and after 150 seconds on all-purpose compute.\n\nAutoscaling suits work whose size varies, such as interactive clusters, or jobs with a heavy phase and a light phase. For a steady batch job, a fixed size can be just as cheap and avoids waiting for new workers.',
      takeaways: [
        'Autoscaling keeps the number of workers between a minimum and a maximum, based on load.',
        'Autoscaling suits variable work; a fixed size suits steady work.',
      ],
    },
    {
      id: 'concept-autotermination',
      type: 'concept',
      title: 'Auto-termination: stop paying for an idle cluster',
      body: 'The setting **"Terminate after N minutes of inactivity"** stops an all-purpose cluster when nothing has run for N minutes. The allowed range is 10 to 10,000 minutes. A running cluster costs DBUs **and** VMs even when idle. A terminated cluster costs neither.\n\nJob compute does not need auto-termination, because job compute terminates when its run ends. Serverless compute does not need auto-termination either, because Databricks releases the machines automatically.',
      takeaways: [
        'A running cluster costs money even when nobody uses the cluster.',
        'Set auto-termination on every all-purpose cluster. A compute policy can require the setting.',
      ],
    },
    {
      id: 'concept-photon',
      type: 'concept',
      title: 'Photon: a faster engine that uses more DBUs per hour',
      body: '**Photon** (formerly *Delta Engine*) is Databricks’ own query engine, written in C++. Photon is *vectorized*: it processes values in batches instead of one row at a time. Photon runs the SQL and DataFrame operations it supports, and standard Spark runs the rest. The results are the same.\n\nPhoton speeds up scans, joins, aggregations and writes on large data. Photon does **not** speed up:\n• user-defined functions (**UDFs**) and RDD code\n• streaming queries that keep state, such as running totals\n• queries that already finish in under two seconds\n\nPhoton is always on for SQL warehouses and serverless compute. On classic compute, Photon is a checkbox that is on by default.\n\nThe catch: a cluster with Photon uses **more DBUs per hour**. Photon saves money only when the work finishes enough faster, which is typical for heavy SQL and DataFrame work.',
      takeaways: [
        'Photon speeds up large SQL and DataFrame work, but not UDFs or RDD code.',
        'Photon uses more DBUs per hour, so it must shorten the run enough to save money.',
      ],
    },
    {
      id: 'concept-pools',
      type: 'concept',
      title: 'Instance pools: VMs kept ready for faster starts',
      body: 'A classic cluster starts slowly, mostly because the cloud provider has to create the VMs. An **instance pool** is a set of **idle VMs that are ready to use**. A cluster attached to the pool takes VMs from the pool, so the cluster **starts and adds workers faster**. When the cluster terminates, the VMs go back to the pool. If the pool has no idle VM, the pool requests a new one from the cloud provider.\n\nWhile a VM is idle in the pool, Databricks charges **no DBUs**, but your **cloud provider still bills the VM**.\n\nServerless compute cannot use pools. Databricks recommends serverless compute instead of pools where the workload can run on serverless.',
      takeaways: [
        'An instance pool keeps idle VMs ready, so clusters start faster.',
        'An idle VM in a pool costs no DBUs, but the cloud provider still bills the VM.',
      ],
    },
    {
      id: 'concept-spot',
      type: 'concept',
      title: 'Spot instances: cheap workers that the cloud can take back',
      body: '**Spot instances** are spare VMs that the cloud provider sells at a large discount. The provider can take a spot instance back at short notice.\n\nThe *Use spot instances* option applies to **workers**. The **driver always runs on a regular (on-demand) VM**, because losing the driver stops the whole cluster. If the cloud takes back a spot worker, Spark reruns the lost tasks on other workers. The job gets slower but can still finish.\n\nSpot instances suit batch jobs that can tolerate delays. Avoid spot instances for jobs with a tight deadline.',
    },
    {
      id: 'concept-lifecycle',
      type: 'concept',
      title: 'Restart, terminate and delete',
      body: 'A cluster has three actions that are easy to confuse:\n\n• **Restart** stops and starts the same cluster. A restart clears everything in memory: variables, cached data and Python processes. The configuration stays the same. Restart after editing the configuration or uninstalling a library, or to fix a stuck cluster.\n• **Terminate** stops the cluster and **its DBU and VM costs**. The configuration is kept, so **Start** brings the cluster back later. Databricks deletes a terminated cluster after 30 days, unless an admin **pins** the cluster.\n• **Delete** permanently removes the cluster and its configuration.',
      takeaways: [
        'Restart clears memory. Terminate stops the costs but keeps the configuration. Delete removes the configuration too.',
      ],
    },
    {
      id: 'concept-permissions',
      type: 'concept',
      title: 'Permissions on a cluster',
      body: 'A cluster has four permission levels. Each level includes the levels above it in this list:\n\n• **Can View**: see the cluster’s Spark UI and metrics.\n• **Can Attach To**: attach notebooks and run code.\n• **Can Restart**: start, restart and terminate the cluster.\n• **Can Manage**: edit the configuration, change permissions and delete the cluster.\n\nThe Compute page lists only clusters that you have some permission on. A colleague who cannot find a cluster there usually lacks permission.\n\nA **Dedicated** cluster also checks its assignment: only the assigned user or group can run code, even if someone else has Can Attach To.',
    },
    {
      id: 'tf-pool',
      type: 'truefalse',
      statement:
        'Idle instances waiting in an instance pool incur Databricks DBU charges as well as cloud VM charges.',
      answer: false,
      explanation: 'Databricks does **not** charge DBUs while an instance is idle in a pool, but the cloud provider still bills the VM. You pay for idle VMs so that classic clusters start and add workers faster.',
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
        a: 'No isolation shared is a legacy mode that does not work with Unity Catalog.',
        b: 'Standard lets the analysts share a cluster with their own permissions. Dedicated supports the ML runtime and RDDs, which Standard blocks.',
        c: 'The data scientist is not in the analysts’ group and could not use the cluster. Also, code on a group’s cluster runs with the group’s permissions, not with each user’s own permissions.',
        d: 'Standard access mode does not support the ML runtime or the RDD API.',
      },
      explanation: '**Standard** access mode (formerly Shared) lets many users share a cluster and enforces each user’s own permissions. Standard blocks RDDs, R, the ML runtime and GPUs. **Dedicated** access mode (formerly Single user) is assigned to one user or one group, and supports all four.',
      examObjective:
        'Understand Databricks Data Intelligence Platform’s compute services, including their characteristics, limitations, and cost models, and select the most suitable option for each workload use case.',
    },
    {
      id: 'mcq-cost-controls',
      type: 'mcq',
      question:
        'A platform team wants every non-admin user’s all-purpose compute to use approved instance types, at most 4 workers, a cost-center tag, and auto-termination of 60 minutes or less. These users do not have the *Unrestricted cluster creation* entitlement. What should the team use?',
      options: [
        { id: 'a', text: 'An account-level budget with a monthly threshold and email alerts.' },
        { id: 'b', text: 'A custom compute policy with those rules, granted to the users’ group.' },
        { id: 'c', text: 'An instance pool with 4 idle instances of an approved type.' },
        { id: 'd', text: 'Photon enabled on every cluster, so that work finishes sooner.' },
      ],
      correct: ['b'],
      optionFeedback: {
        a: 'A budget sends an email when spend passes a threshold; a budget cannot limit how compute is configured.',
        b: 'A compute policy fixes and limits the fields on the form, and these users can create compute only through policies granted to them.',
        c: 'A pool makes clusters start faster; a pool does not limit the number of workers or require auto-termination.',
        d: 'Photon changes the query engine and the DBU use; Photon does not limit what users can create.',
      },
      explanation:
        'A **compute policy** limits how users can configure compute: instance types, number of workers, required tags, auto-termination, runtimes and access modes. Admins grant policies to users and groups. Users without the *Unrestricted cluster creation* entitlement can only create compute through the policies granted to them.',
      examObjective:
        'Understand Databricks Data Intelligence Platform’s compute services, including their characteristics, limitations, and cost models, and select the most suitable option for each workload use case.',
    },
    {
      id: 'flash-lifecycle',
      type: 'flashcard',
      front: 'What do restart and terminate each do to a cluster’s memory, configuration and billing?',
      back: '**Restart**: memory is cleared, the configuration is kept, and billing continues once the cluster runs again.\n**Terminate**: memory is cleared, the configuration is kept, and billing stops. The cluster can be started again, but is deleted after 30 days unless pinned.',
    },
    {
      id: 'recap',
      type: 'recap',
      title: 'You can now read the create-compute form',
      points: [
        'A cluster has one driver and zero or more workers. A **single-node** cluster has only a driver, for small or non-distributed work.',
        '**Databricks Runtime** is Spark plus libraries in one version. Use **LTS** for production; the **ML runtime** adds machine-learning libraries.',
        '**Standard** access mode: many isolated users, but no RDDs, R, ML runtime or GPUs. **Dedicated**: one user or group, with all four supported.',
        '**Compute policies** limit what users can create. All users have Personal Compute by default.',
        'Autoscaling sets a minimum and maximum number of workers. **Auto-termination** stops the cost of an idle cluster.',
        '**Photon** speeds up SQL and DataFrame work, uses more DBUs per hour, and does not help UDFs.',
        '**Instance pools** make clusters start faster; idle VMs in a pool cost no DBUs.',
        '**Spot** workers are cheap, but the cloud can take them back. The driver is always on-demand.',
        'Restart clears memory; terminate stops the costs and keeps the configuration; delete removes the cluster permanently.',
      ],
      closing: 'You can now configure the machines. The last lesson in this module covers the workspace itself: notebooks and the tools built into them. 📓',
    },
  ],
}
