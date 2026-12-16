import type { Lesson } from '@/types/content'

const OBJ_TASKS =
  'Configure common tasks (notebook, SQL query, dashboard, and pipeline tasks) and their dependencies using Lakeflow Jobs and its DAG‑based task graph'

/**
 * Lesson: Lakeflow Jobs fundamentals — jobs, tasks, the DAG, compute per task,
 * and Run as.
 * Maps to exam Section 4 (configure common tasks — notebook, SQL query,
 * dashboard, pipeline — and their dependencies using the DAG-based task graph).
 *
 * v2: full task-type catalog, per-task compute (serverless jobs compute,
 * classic jobs compute, shared job clusters via job_cluster_key, SQL
 * warehouses), owner vs Run as, and the notebook Schedule button.
 */
export const jobsTasksDagLesson: Lesson = {
  id: 'jobs-tasks-dag',
  title: 'Jobs, tasks & the DAG',
  summary:
    'How Lakeflow Jobs turns notebooks, queries, pipelines and dashboards into one orchestrated graph: task types, dependencies, compute per task, and whose identity the job runs as.',
  status: 'complete',
  cards: [
    {
      id: 'hook',
      type: 'scenario',
      eyebrow: 'Why this matters',
      title: 'The 6am human scheduler',
      body: 'Every morning someone on the team runs the ingest notebook, waits, runs two transform notebooks, waits, refreshes the dashboard, and posts “pipeline done” in Slack. When that person is on vacation, the pipeline is too.\n\n**Lakeflow Jobs** is the orchestrator built into Databricks. The orchestrator runs the steps in order, in parallel where possible, on the right compute. It also retries failures and keeps the history. No human scheduler required.',
      atWork:
        'If a pipeline’s “orchestrator” is a person with a checklist, the checklist is the first thing to automate.',
    },
    {
      id: 'concept-job',
      type: 'concept',
      title: 'What a job is',
      body: '**Lakeflow Jobs** (formerly *Databricks Workflows*, and before that *Databricks Jobs*) is the orchestration part of Lakeflow. A **job** is a saved definition made of:\n\n• one or more **tasks**, each a unit of work (run a notebook, run a query, update a pipeline…);\n• the **dependencies** between those tasks;\n• the **compute** each task uses;\n• a **trigger** (when to run), plus settings such as parameters, retries and notifications.\n\nEach execution of a job is a **job run**; each task in it gets a **task run** with its own status, logs and output. Jobs live under **Jobs & Pipelines** in the sidebar. A notebook’s **Schedule** button creates a single-task job for that notebook in one step.',
      takeaways: [
        'Job = tasks + dependencies + compute + trigger + settings.',
        'Job run = one execution; each task gets its own task run.',
        'Notebook **Schedule** button = quickest way to a one-task job.',
      ],
    },
    {
      id: 'analogy-recipe',
      type: 'analogy',
      title: 'A job is a recipe with dependencies',
      body: 'Cooking dinner: the sauce and the pasta cook **in parallel**, but plating waits for **both**. A recipe is not a straight list; it is a graph of steps with “ready when” conditions.\n\nA Lakeflow job is that graph. Each **task** is a step; each **dependency** says what must finish first. The scheduler works out what can run in parallel.',
      mapping: [
        { from: 'Recipe', to: 'Job' },
        { from: 'One step (boil pasta)', to: 'Task' },
        { from: '“Plate when sauce AND pasta are done”', to: 'Task dependency (fan-in)' },
        { from: 'Cooking it tonight', to: 'Job run' },
      ],
    },
    {
      id: 'concept-tasks',
      type: 'concept',
      title: 'The four task types the exam names',
      body: '• **Notebook task**: runs a notebook (Python, SQL, Scala or R) on job compute or serverless.\n• **SQL task**: runs SQL on a **SQL warehouse** (serverless or pro). Three flavours: a saved **query**, a `.sql` **file** (workspace or Git, several statements allowed), or an **alert** evaluation.\n• **Dashboard task**: refreshes a **published** dashboard on a serverless or pro SQL warehouse, so the dashboard shows new data as soon as upstream tasks finish.\n• **Pipeline task**: triggers an update of a Lakeflow pipeline. The pipeline runs on its own compute; the job only starts it and waits.\n\nOne job freely mixes types: a pipeline task for bronze-to-silver, a SQL task for a gold rollup, a dashboard task at the end.',
      takeaways: [
        'SQL and dashboard tasks need a **serverless or pro SQL warehouse**.',
        'A pipeline task starts a pipeline update; it does not run pipeline code itself.',
        'Mixing task types in one job is normal.',
      ],
    },
    {
      id: 'concept-task-catalog',
      type: 'concept',
      title: 'The rest of the task menu',
      body: 'The full list of task types is longer; recognizing the names helps on scenario questions:\n\n• **Code**: Notebook, Python script, Python wheel, JAR, Spark Submit (legacy; classic jobs compute only).\n• **SQL & BI**: SQL, Dashboard, SQL Alert (Preview; a query plus a condition that notifies people), Power BI.\n• **Data movement**: Pipeline, Ingestion pipeline (a Lakeflow Connect managed connector), Database Table Sync pipeline.\n• **dbt**: dbt (runs a dbt project), dbt platform (Preview).\n• **Control flow**: **If/else**, **For each**, **Run Job** (start another job). Control-flow tasks steer the graph instead of processing data; see the control-flow lesson.\n\nA few others (Clean Room notebook, Visual data prep, AI Function tasks) exist for specialized features.',
      takeaways: [
        'Control-flow tasks: If/else, For each, Run Job.',
        'Spark Submit runs only on classic jobs compute.',
      ],
    },
    {
      id: 'concept-dag',
      type: 'concept',
      title: 'The DAG: dependencies drawn as a graph',
      body: 'Task dependencies form a **DAG**, a directed acyclic graph. *Directed*: arrows point downstream. *Acyclic*: no loops; a task cannot depend on itself, even indirectly.\n\nThe DAG is not documentation; the scheduler **derives execution** from it. A task with no dependencies starts when the run starts. Independent branches run in parallel. Each task starts once its upstreams meet its condition (by default: all succeeded). A failed task blocks only the tasks that depend on it, and the blocked tasks are marked **Upstream failed**.\n\nIn the job editor a dependency is the task’s **Depends on** field; in the API or a bundle the field is `depends_on`.',
      takeaways: [
        'Dependencies, not order in a list, define execution.',
        'Independent branches parallelize automatically.',
        'A failed task blocks only its downstream tasks (**Upstream failed**).',
      ],
    },
    {
      id: 'diagram-dag',
      type: 'diagram',
      title: 'A typical nightly job',
      spec: {
        kind: 'flow',
        steps: [
          { label: 'Ingest', sublabel: 'pipeline task', tone: 'brand' },
          { label: 'Orders ∥ customers', sublabel: 'two notebook tasks in parallel', tone: 'accent' },
          { label: 'Build gold', sublabel: 'SQL task — waits for both', tone: 'good' },
          { label: 'Refresh dashboard', sublabel: 'dashboard task', tone: 'neutral' },
        ],
        arrows: ['fan-out', 'fan-in', null],
      },
      caption:
        'Fan-out: one upstream feeds several parallel tasks. Fan-in: a task waits for several upstreams.',
    },
    {
      id: 'example-job-json',
      type: 'example',
      title: 'The same job as a definition',
      intro:
        'The UI writes this job definition for you; bundles and the Jobs API use the definition directly. Note `task_key`, `depends_on` and `job_cluster_key`:',
      code: {
        language: 'json',
        content:
          '{\n  "name": "nightly_sales",\n  "job_clusters": [\n    { "job_cluster_key": "etl", "new_cluster": { "num_workers": 4 } }\n  ],\n  "tasks": [\n    { "task_key": "ingest",\n      "pipeline_task": { "pipeline_id": "1234-abcd" } },\n    { "task_key": "orders", "depends_on": [{ "task_key": "ingest" }],\n      "job_cluster_key": "etl",\n      "notebook_task": { "notebook_path": "/Workspace/etl/orders" } },\n    { "task_key": "customers", "depends_on": [{ "task_key": "ingest" }],\n      "job_cluster_key": "etl",\n      "notebook_task": { "notebook_path": "/Workspace/etl/customers" } },\n    { "task_key": "gold",\n      "depends_on": [{ "task_key": "orders" }, { "task_key": "customers" }],\n      "sql_task": { "warehouse_id": "abc123",\n                    "file": { "path": "/Workspace/etl/gold.sql" } } }\n  ]\n}',
      },
      explanation:
        '`orders` and `customers` depend only on `ingest`, so they run in parallel, both on the job cluster `etl`. `gold` lists two dependencies (fan-in) and runs on a SQL warehouse, not the `etl` cluster. The cluster spec is trimmed; a real cluster spec also names a runtime version and node type.',
    },
    {
      id: 'mcq-dag',
      type: 'mcq',
      question:
        'A job has tasks A (ingest), B and C (transforms, each depending only on A), and D (report, depending on B and C). All dependencies use the default settings. B fails. What happens?',
      options: [
        { id: 'a', text: 'C is canceled immediately because a task in the job failed.' },
        { id: 'b', text: 'C runs to completion; D does not run and is marked Upstream failed.' },
        { id: 'c', text: 'D runs using only C’s output.' },
        { id: 'd', text: 'The whole job automatically restarts from A.' },
      ],
      correct: ['b'],
      optionFeedback: {
        a: 'A failure blocks only *downstream* tasks. C depends on A, not on B, so it keeps running.',
        b: 'Independent branches finish; D’s default condition (all upstreams succeeded) is not met, so D is marked Upstream failed.',
        c: 'D’s default dependency condition is “all succeeded”. With B failed, the scheduler does not run D.',
        d: 'Nothing restarts on its own. A **repair run** can later rerun just B and D.',
      },
      explanation:
        'Lakeflow Jobs executes the DAG: each task waits only for its own upstream tasks. When B fails, its sibling C is unaffected, but D (which requires both B and C to succeed by default) does not run and is marked **Upstream failed**. A repair run can then rerun only the unsuccessful tasks.',
      examObjective: OBJ_TASKS,
    },
    {
      id: 'concept-compute',
      type: 'concept',
      title: 'Compute is chosen per task',
      body: 'Each task names its own compute, from these options:\n\n• **Serverless jobs compute**: Databricks provisions and scales the compute. Serverless is the default for supported tasks when the workspace has Unity Catalog and serverless enabled. Serverless is recommended for notebook, Python script, wheel, JAR and dbt tasks.\n• **Classic jobs compute** (formerly *job cluster*): a cluster defined in the job, created when the run needs it and terminated when the run ends. Same settings as all-purpose compute, lower DBU rate.\n• **Classic all-purpose compute**: allowed, but not recommended for production. All-purpose compute has a higher DBU rate and is shared with interactive users.\n• **SQL warehouse**: for SQL, dashboard and dbt tasks.\n• **Pipeline compute**: pipeline tasks use the pipeline’s own (serverless or classic) compute.',
      takeaways: [
        'Production default: serverless jobs compute, or classic jobs compute.',
        'All-purpose compute for jobs works but costs more and is not recommended.',
        'SQL and dashboard tasks run on a SQL warehouse.',
      ],
    },
    {
      id: 'concept-shared-cluster',
      type: 'concept',
      title: 'Sharing one job cluster across tasks',
      body: 'On classic compute, a cluster per task means every task waits for its own cluster to start. A **shared job cluster** avoids the repeated start-ups: define the cluster once under `job_clusters` with a `job_cluster_key`, and point several tasks at that key.\n\nThe shared cluster starts with the first task that uses it and terminates after the last one. The cluster is **scoped to a single job run**: other jobs, and even other runs of the same job, cannot use it. Libraries cannot be declared on the shared cluster; each task declares the libraries it needs.',
      takeaways: [
        '`job_cluster_key` = several tasks, one cluster, one start-up.',
        'A shared job cluster is scoped to one run of one job; never shared across jobs.',
      ],
    },
    {
      id: 'diagram-compute',
      type: 'diagram',
      title: 'Cluster per task vs shared job cluster',
      spec: {
        kind: 'compare',
        left: {
          label: 'Cluster per task',
          tone: 'accent',
          items: [
            'Each task starts its own cluster',
            'Start-up time paid per task',
            'Right-size each task separately',
          ],
        },
        right: {
          label: 'Shared job cluster',
          sublabel: '`job_cluster_key`',
          tone: 'good',
          items: [
            'Tasks reuse one cluster',
            'Start-up paid once per run',
            'Cluster ends after the last task using it',
          ],
        },
      },
      caption:
        'Serverless jobs compute removes the trade-off: there is no cluster to start or size.',
    },
    {
      id: 'tf-shared-cluster',
      type: 'truefalse',
      statement:
        'Job A defines a shared job cluster with `job_cluster_key: "etl"`. To avoid start-up time, job B can point its tasks at the same `etl` cluster while job A is running.',
      answer: false,
      explanation:
        'A shared job cluster is scoped to a **single job run**. Tasks in that run can share it; other jobs, and other runs of the same job, cannot. To reuse warm compute across jobs, use instance pools, serverless jobs compute, or all-purpose compute (not recommended for production).',
    },
    {
      id: 'mcq-compute',
      type: 'mcq',
      question:
        'A workspace without serverless compute runs a nightly job of five sequential notebook tasks. Each task currently has its own new cluster, and the run spends most of its time waiting for clusters to start. The team wants to cut run time and cost without using interactive clusters. What should they do?',
      options: [
        { id: 'a', text: 'Run all five tasks on the team’s all-purpose cluster.' },
        { id: 'b', text: 'Define one cluster under `job_clusters` and give all five tasks the same `job_cluster_key`.' },
        { id: 'c', text: 'Merge the five notebooks into one notebook task.' },
        { id: 'd', text: 'Move the tasks to a SQL warehouse.' },
      ],
      correct: ['b'],
      optionFeedback: {
        a: 'An all-purpose cluster removes start-up time, but all-purpose compute has a higher DBU rate, is shared with interactive users, and is not recommended for production jobs.',
        b: 'A shared job cluster starts once, serves every task that references its key, and terminates after the last one, at the jobs compute rate.',
        c: 'One merged notebook loses per-task status, retries, repair and parallelism, for a saving a shared job cluster gives without those costs.',
        d: 'SQL warehouses run SQL, dashboard and dbt tasks, not arbitrary notebooks.',
      },
      explanation:
        'On classic compute, each task with its own new cluster pays start-up time. One **shared job cluster** (`job_clusters` + `job_cluster_key`) lets several tasks of the same run reuse it, at the cheaper jobs compute rate. All-purpose clusters work but cost more and are not recommended for production.',
      examObjective: OBJ_TASKS,
    },
    {
      id: 'concept-run-as',
      type: 'concept',
      title: 'Owner and Run as: whose identity runs the job',
      body: 'Every job has two identities, set separately.\n\n• **Owner**: exactly one user or service principal (never a group). By default the owner is the creator; only workspace admins can change it.\n• **Run as**: the identity whose permissions the tasks use, for every table read and written. By default Run as is also the creator.\n\nA **service principal** is a non-human identity for automation: it holds permissions like a user but belongs to no person. Databricks recommends a service principal as Run as. To choose one, a user needs the **Service Principal User** role on that service principal. Run as can also be an account group assigned to the workspace (not `admins`, `users` or `account users`). Changing Run as needs **CAN MANAGE** or **IS OWNER** on the job.',
      takeaways: [
        'Run as decides data access; Owner decides who controls the job.',
        'Production jobs: Run as a **service principal**.',
        'Job permissions: CAN VIEW · CAN MANAGE RUN · CAN MANAGE · IS OWNER.',
      ],
    },
    {
      id: 'mistake-run-as-person',
      type: 'mistake',
      title: 'Production jobs running as a person',
      myth: '“The job runs as whoever created it. That is fine; she has access to everything it needs.”',
      reality:
        'The job then breaks when its creator changes teams or leaves and her account is deactivated. Until then the job can read anything **the creator** can read, not just what the pipeline needs. A **service principal** as Run as gives the job its own identity with exactly the grants it needs, independent of any employee.',
    },
    {
      id: 'tf-owner-runas',
      type: 'truefalse',
      statement:
        'A job’s owner and its Run as identity are always the same principal.',
      answer: false,
      explanation:
        'Owner and Run as start out the same (the creator) but are separate settings. **Owner** controls the job and must be a single user or service principal. **Run as** is the identity whose permissions the tasks use, and Databricks recommends a service principal for Run as.',
    },
    {
      id: 'mistake-onenotebook',
      type: 'mistake',
      title: 'The mega-notebook',
      myth: '“Simplest setup: put ingest, transform and reporting in one big notebook and schedule that.”',
      reality:
        'One notebook = one task = **no DAG**. Everything runs serially. A failure at minute 55 means rerunning the whole notebook, since a repair run cannot rerun “half a task”. And five logical steps share one status. Split steps into tasks and let the DAG supply parallelism, per-step retries and per-step status.',
    },
    {
      id: 'flash-dag',
      type: 'flashcard',
      front: 'What does DAG stand for, and what does “acyclic” guarantee?',
      back: '**D**irected **A**cyclic **G**raph. No cycles means there is always a valid order to run the tasks, so every run can finish.',
    },
    {
      id: 'recap',
      type: 'recap',
      title: 'You now think in DAGs',
      points: [
        'A job = tasks + dependencies + compute + trigger; each execution is a job run.',
        'Exam task types: notebook, SQL (query/file/alert), dashboard, pipeline; control flow via If/else, For each, Run Job.',
        'The DAG drives execution: parallel branches, fan-in, failures block only downstream (**Upstream failed**).',
        'Compute per task: serverless jobs compute, classic jobs compute (shareable via `job_cluster_key` within one run), SQL warehouses for SQL and dashboards.',
        'Run as decides data access; use a service principal for production.',
      ],
      closing: 'Tasks rarely work in isolation. Next: passing parameters and values into and between tasks. 🔗',
    },
  ],
}
