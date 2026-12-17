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
      title: 'A pipeline that needs a person to run it',
      body: 'Every morning someone on the team runs the ingest notebook, waits, runs two transform notebooks, waits, refreshes the dashboard, and posts “pipeline done” in Slack. When that person is on vacation, the pipeline does not run.\n\n**Lakeflow Jobs**, the orchestrator built into Databricks, starts each step when the steps before it have finished, runs independent steps in parallel, and gives each step the compute it needs. Lakeflow Jobs can also retry failed steps, and it keeps a history of every run.',
      atWork:
        'If a person starts each pipeline step by hand from a checklist, turn that checklist into a job first.',
    },
    {
      id: 'concept-job',
      type: 'concept',
      title: 'What a job is',
      body: '**Lakeflow Jobs** (formerly *Databricks Workflows*, and before that *Databricks Jobs*) is the orchestration part of Lakeflow. A **job** is a saved definition made of:\n\n• one or more **tasks**, each one unit of work, such as running a notebook, running a query or updating a pipeline;\n• the **dependencies** between those tasks;\n• the **compute** each task uses;\n• a **trigger**, which decides when the job runs, plus settings such as parameters, retries and notifications.\n\nEach execution of a job is a **job run**. Within a job run, each task gets a **task run** with its own status, logs and output. These are not the *jobs* and *tasks* in the Spark UI: one task run can start many Spark jobs.\n\nJobs live under **Jobs & Pipelines** in the sidebar. A notebook’s **Schedule** button creates a single-task job for that notebook in one step.',
      takeaways: [
        'A job defines tasks, their dependencies, the compute, a trigger and settings.',
        'A job run is one execution of the job. Each task in the job run gets its own task run.',
        'A notebook’s **Schedule** button is the quickest way to create a one-task job.',
      ],
    },
    {
      id: 'analogy-recipe',
      type: 'analogy',
      title: 'A job is a recipe with dependencies',
      body: 'Cooking dinner: the sauce and the pasta cook **in parallel**, but plating waits for **both**. So the recipe is a graph of steps, and each step has a “ready when” condition.\n\nA Lakeflow job is the same kind of graph. Each **task** is a step; each **dependency** says what must finish first. The scheduler works out what can run in parallel.',
      mapping: [
        { from: 'Recipe', to: 'Job' },
        { from: 'One step (boil pasta)', to: 'Task' },
        { from: '“Plate when the sauce and the pasta are both done”', to: 'Task with two dependencies' },
        { from: 'Cooking it tonight', to: 'Job run' },
      ],
    },
    {
      id: 'concept-tasks',
      type: 'concept',
      title: 'The four task types the exam names',
      body: '• **Notebook task**: runs a notebook (Python, SQL, Scala or R) on job compute or serverless.\n• **SQL task**: runs SQL on a **SQL warehouse** (serverless or pro). A SQL task runs one of three things: a saved **query**, a `.sql` **file** from the workspace or Git (several statements allowed), or an **alert**, which checks a query result against a condition.\n• **Dashboard task**: refreshes a **published** dashboard on a serverless or pro SQL warehouse, so the dashboard shows new data as soon as upstream tasks finish.\n• **Pipeline task**: triggers an update of a Lakeflow pipeline. The pipeline runs on its own compute; the job only starts it and waits.\n\nOne job can mix task types: a pipeline task for bronze to silver, a SQL task for a gold aggregate, and a dashboard task at the end.',
      takeaways: [
        'SQL and dashboard tasks need a **serverless or pro SQL warehouse**.',
        'A pipeline task starts a pipeline update; it does not run pipeline code itself.',
      ],
    },
    {
      id: 'concept-task-catalog',
      type: 'concept',
      title: 'The other task types',
      body: 'Lakeflow Jobs has more task types than those four. Recognizing the names helps on scenario questions:\n\n• **Code**: Python script, Python wheel, JAR, and Spark Submit (legacy; runs only on classic jobs compute).\n• **SQL and BI**: SQL Alert (Preview), a separate task type that evaluates an alert, and Power BI.\n• **Ingestion**: Ingestion pipeline, which runs a Lakeflow Connect managed connector.\n• **dbt**: dbt, which runs a project built with dbt (a SQL transformation tool), and dbt platform (Preview).\n• **Control flow**: **If/else** (branch), **For each** (loop) and **Run Job** (start another job). These tasks decide what runs next and do not process data. The control-flow lesson in this module covers all three.\n\nThe catalog also includes specialized types such as **Visual data prep**, which runs work built in Lakeflow Designer.',
      takeaways: [
        'The control-flow tasks are If/else, For each and Run Job.',
        'Spark Submit runs only on classic jobs compute.',
      ],
    },
    {
      id: 'concept-dag',
      type: 'concept',
      title: 'The DAG: dependencies drawn as a graph',
      body: 'Task dependencies form a **DAG**, a directed acyclic graph. *Directed* means each dependency points one way, from an **upstream** task to a **downstream** task that waits for it. *Acyclic* means no loops: a task cannot depend on itself, even indirectly.\n\nThe scheduler reads the DAG to decide what to run:\n\n• A task with no dependencies starts when the run starts.\n• Tasks that do not depend on each other run in parallel.\n• Any other task starts once its upstream tasks meet its condition. By default, all of them must have succeeded.\n• A failed task blocks only the tasks downstream of it. The blocked tasks are marked **Upstream failed**.\n\nIn the job editor, dependencies are set in the task’s **Depends on** field. In the Jobs API and in a bundle (files that define jobs as code, covered in Module 5), the field is `depends_on`.',
      takeaways: [
        'Dependencies decide when a task runs; the order in which tasks are listed does not.',
        'Independent branches run in parallel automatically.',
        'A failed task blocks only its downstream tasks, which are marked **Upstream failed**.',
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
          { label: 'Build gold', sublabel: 'SQL task, waits for both', tone: 'good' },
          { label: 'Refresh dashboard', sublabel: 'dashboard task', tone: 'neutral' },
        ],
        arrows: ['fan-out', 'fan-in', null],
      },
      caption:
        'Fan-out: several parallel tasks depend on one upstream task. Fan-in: one task waits for several upstream tasks.',
    },
    {
      id: 'example-job-json',
      type: 'example',
      title: 'The same job as JSON',
      intro:
        'This is the nightly job from the diagram, without the dashboard task. The UI creates this definition for you; with the Jobs API you write the definition yourself. `task_key` names a task, `depends_on` lists its upstream tasks, and `job_cluster_key` picks its cluster:',
      code: {
        language: 'json',
        content:
          '{\n  "name": "nightly_sales",\n  "job_clusters": [\n    { "job_cluster_key": "etl", "new_cluster": { "num_workers": 4 } }\n  ],\n  "tasks": [\n    { "task_key": "ingest",\n      "pipeline_task": { "pipeline_id": "1234-abcd" } },\n    { "task_key": "orders", "depends_on": [{ "task_key": "ingest" }],\n      "job_cluster_key": "etl",\n      "notebook_task": { "notebook_path": "/Workspace/etl/orders" } },\n    { "task_key": "customers", "depends_on": [{ "task_key": "ingest" }],\n      "job_cluster_key": "etl",\n      "notebook_task": { "notebook_path": "/Workspace/etl/customers" } },\n    { "task_key": "gold",\n      "depends_on": [{ "task_key": "orders" }, { "task_key": "customers" }],\n      "sql_task": { "warehouse_id": "abc123",\n                    "file": { "path": "/Workspace/etl/gold.sql" } } }\n  ]\n}',
      },
      explanation:
        '`orders` and `customers` depend only on `ingest`, so they run in parallel, both on the job cluster `etl`. `gold` lists two dependencies (fan-in) and runs on a SQL warehouse, not on the `etl` cluster. The cluster spec is shortened; a real cluster spec also names a runtime version and node type.',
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
        d: 'A failed task does not restart the job. Someone can later start a **repair run**, which reruns only B and D.',
      },
      explanation:
        'Lakeflow Jobs executes the DAG: each task waits only for its own upstream tasks. When B fails, its sibling C is unaffected, but D (which requires both B and C to succeed by default) does not run and is marked **Upstream failed**. A **repair run** can then rerun only the unsuccessful tasks, B and D.',
      examObjective: OBJ_TASKS,
    },
    {
      id: 'concept-compute',
      type: 'concept',
      title: 'Compute is chosen per task',
      body: 'Each task names its own compute, from these options:\n\n• **Serverless jobs compute**: Databricks provisions and scales the compute. Serverless is the default for the tasks that support it when the workspace has Unity Catalog and serverless enabled. Databricks recommends serverless for notebook, Python script, wheel, JAR and dbt tasks.\n• **Classic jobs compute** (formerly *job cluster*): a cluster defined in the job, created when the run needs it and terminated when the run no longer needs it. Classic jobs compute has the same settings as all-purpose compute and a lower DBU rate.\n• **Classic all-purpose compute**: allowed, but not recommended for production. All-purpose compute has a higher DBU rate and is shared with interactive users.\n• **SQL warehouse**: for SQL, dashboard and dbt tasks.\n• **Pipeline compute**: pipeline tasks use the pipeline’s own (serverless or classic) compute.',
      takeaways: [
        'For production jobs, use serverless jobs compute or classic jobs compute.',
        'A job can run on all-purpose compute, but all-purpose compute costs more and is not recommended for production.',
        'SQL and dashboard tasks run on a SQL warehouse.',
      ],
    },
    {
      id: 'concept-shared-cluster',
      type: 'concept',
      title: 'Sharing one job cluster across tasks',
      body: 'On classic compute, if each task has its own cluster, every task waits for a cluster to start. A **shared job cluster** avoids the repeated start-ups: define the cluster once under `job_clusters` with a `job_cluster_key`, and point several tasks at that key.\n\nThe shared cluster starts with the first task that uses the cluster and terminates after the last one. In between, the cluster stays on even while other tasks run elsewhere. The cluster is **scoped to a single job run**: other jobs, and even other runs of the same job, cannot use it. Libraries cannot be declared on the shared cluster; each task declares the libraries it needs.',
      takeaways: [
        'Tasks with the same `job_cluster_key` share one cluster and wait for only one start-up.',
        'A shared job cluster belongs to one run of one job. Other jobs and other runs cannot use the cluster.',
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
            'Each cluster can be sized for its task',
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
        'With serverless jobs compute this choice disappears: you have no cluster to configure or share.',
    },
    {
      id: 'tf-shared-cluster',
      type: 'truefalse',
      statement:
        'Job A defines a shared job cluster with `job_cluster_key: "etl"`. To avoid start-up time, job B can point its tasks at the same `etl` cluster while job A is running.',
      answer: false,
      explanation:
        'A shared job cluster is scoped to a **single job run**. Tasks in that run can share it; other jobs, and other runs of the same job, cannot. To shorten start-up for several jobs, use serverless jobs compute or an instance pool, which keeps idle VMs ready for new clusters.',
    },
    {
      id: 'mcq-compute',
      type: 'mcq',
      question:
        'A workspace without serverless compute runs a nightly job of five sequential PySpark notebook tasks. Each task currently has its own new cluster, and the run spends most of its time waiting for clusters to start. The team wants to cut run time and cost without using interactive clusters. What should they do?',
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
        c: 'One merged notebook would start only one cluster, but the job loses status, retries and repair per step. A shared job cluster gives the same saving and keeps the five tasks.',
        d: 'A SQL warehouse runs only SQL, so it cannot run PySpark notebooks.',
      },
      explanation:
        'On classic compute, each task with its own new cluster pays start-up time. With one **shared job cluster**, defined under `job_clusters` and referenced by `job_cluster_key`, several tasks of the same run use one cluster at the cheaper jobs compute rate. All-purpose clusters work but cost more and are not recommended for production.',
      examObjective: OBJ_TASKS,
    },
    {
      id: 'concept-run-as',
      type: 'concept',
      title: 'Owner and Run as: whose identity runs the job',
      body: 'Every job has two identities, set separately.\n\n• **Owner**: the one user or service principal with full control of the job. By default the owner is the creator, and only workspace admins can change the owner.\n• **Run as**: the identity whose permissions the tasks use to read and write data. By default Run as is also the creator.\n\nThe person who starts a run does not affect data access. If Ann starts a job whose Run as is Ben, the tasks use Ben’s permissions.\n\nDatabricks recommends changing Run as to a **service principal**, a non-human identity for automation. A service principal holds permissions like a user but belongs to no person, so the job does not depend on one employee’s account.',
      takeaways: [
        'Run as decides what data the job can access. The owner controls the job itself.',
        'Production jobs should run as a **service principal**.',
      ],
    },
    {
      id: 'concept-job-permissions',
      type: 'concept',
      title: 'Job permissions: who can view, run and edit a job',
      body: 'Job permissions decide what a person may do with the job itself. Run as decides what data the job can access. Each permission level includes the levels listed before it:\n\n• **CAN VIEW**: see run results, history and status.\n• **CAN MANAGE RUN**: start and cancel runs.\n• **CAN EDIT** (Beta): edit settings and tasks. Only for jobs stored in workspace folders.\n• **CAN MANAGE**: edit the job wherever it is stored, change permissions and Run as, pause the trigger, and delete the job.\n• **IS OWNER**: held by the job’s one owner.\n\nTo choose a service principal as Run as, a user also needs the **Service Principal User** role on that service principal. Run as can also be an account-level group assigned to the workspace, except the built-in groups `admins`, `users` and `account users`. Module 7 covers permissions in detail.',
      takeaways: [
        'Starting a run needs at least **CAN MANAGE RUN**. Changing Run as needs **CAN MANAGE** or **IS OWNER**.',
        'Setting Run as to a service principal also needs the **Service Principal User** role.',
      ],
    },
    {
      id: 'mistake-run-as-person',
      type: 'mistake',
      title: 'Production jobs running as a person',
      myth: '“The job runs as the engineer who created it. That is fine, because she has access to everything the job needs.”',
      reality:
        'The job breaks when the creator loses that access, for example because she changes teams or leaves the company. Until then, the job can read everything **she** can read, which is more than the pipeline needs. A **service principal** as Run as gives the job its own identity with only the grants the pipeline needs, independent of any employee.',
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
      title: 'Putting the whole pipeline in one notebook',
      myth: '“Simplest setup: put ingest, transform and reporting in one big notebook and schedule that.”',
      reality:
        'One notebook is one task, so the job has no dependencies to work with. The steps run one after another, even when some could run in parallel. All three steps share one status. A failure at minute 55 means rerunning the whole notebook, because Lakeflow Jobs cannot rerun part of a task.\n\nWith one task per step, independent steps run in parallel, and each step has its own retries and its own status.',
    },
    {
      id: 'flash-dag',
      type: 'flashcard',
      front: 'What does DAG stand for, and what does “acyclic” guarantee?',
      back: '**D**irected **A**cyclic **G**raph. “Acyclic” guarantees that a valid order to run the tasks always exists, because no task can end up waiting for itself.',
    },
    {
      id: 'recap',
      type: 'recap',
      title: 'You now understand jobs, tasks and the DAG',
      points: [
        'A job defines tasks, dependencies, compute and a trigger. Each execution of the job is a job run.',
        'The task types the exam names are notebook, SQL (query, file or alert), dashboard and pipeline. If/else, For each and Run Job control the flow.',
        'The DAG decides what runs when. Independent tasks run in parallel, and a failure blocks only downstream tasks, which are marked **Upstream failed**.',
        'Each task has its own compute setting: serverless or classic jobs compute for code, and a SQL warehouse for SQL and dashboards. Tasks in one run can share a classic cluster through `job_cluster_key`.',
        'Run as decides what data the job can access. Use a service principal for production jobs.',
      ],
      closing: 'Next: passing parameters and values into and between tasks. 🔗',
    },
  ],
}
