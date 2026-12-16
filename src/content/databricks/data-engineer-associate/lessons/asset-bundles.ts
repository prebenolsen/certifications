import type { Lesson } from '@/types/content'

/**
 * Lesson: Declarative Automation Bundles (formerly Databricks Asset Bundles) —
 * anatomy, resources, targets, variables, substitutions and target overrides.
 * Maps to exam Section 5 (environment-specific configuration with bundle
 * variables and overrides; deploy bundles to promote jobs, pipelines, and
 * assets across dev/test/prod). Covers sample question 5.
 *
 * v2 rebuild: the CLI, authentication, deployment modes and variable
 * precedence moved to `cli-and-cicd`; this lesson now goes deep on the
 * `databricks.yml` file itself.
 */
export const assetBundlesLesson: Lesson = {
  id: 'asset-bundles',
  title: 'Bundles: shipping pipelines like software',
  summary:
    'Code plus every job and pipeline it needs, declared in one versioned `databricks.yml` and promoted dev → test → prod with targets, variables and overrides.',
  status: 'complete',
  cards: [
    {
      id: 'hook',
      type: 'scenario',
      eyebrow: 'Why this matters',
      title: 'The hand-built production job',
      body: 'Deploy day: an engineer opens the prod workspace and *re-creates by hand* what worked in dev: a new job, 14 settings, the cluster config, the schedule, the permissions. The engineer misspells one table name. Prod breaks in a way dev never did, and nobody can diff "what dev has" against "what prod got".\n\nGit folders versioned the notebook, not the **job**. Bundles put the job, the pipeline and their settings in the repo, so deployment is a command instead of a transcription.',
      atWork:
        'If promoting to prod involves a checklist of UI clicks, every deploy is a fresh chance to introduce an error nobody can inspect.',
    },
    {
      id: 'analogy-container',
      type: 'analogy',
      title: 'A shipping container for pipelines',
      body: 'Before shipping containers, every dockyard loaded cargo differently, and things broke in transit. The container standardized the *package*, so any crane at any port handles it the same way.\n\nA **bundle** is the container for a data project: the code plus a **declaration of every resource it needs** (jobs, pipelines, schemas…) in one versioned box. Dev, test and prod all receive the *same box*, with a different label per destination.',
      mapping: [
        { from: 'The container', to: 'The bundle (`databricks.yml` + code)' },
        { from: 'Same crane, any port', to: 'Same deploy command, any workspace' },
        { from: 'Shipping label per destination', to: 'Target (`dev` / `test` / `prod`)' },
      ],
    },
    {
      id: 'concept-dab',
      type: 'concept',
      title: 'What a bundle is, and its two names',
      body: 'A **Declarative Automation Bundle**, formerly **Databricks Asset Bundle** (DAB), is a project folder in Git that contains:\n\n• **`databricks.yml`**: the manifest. `databricks.yml` names the bundle and declares its **resources** (Lakeflow Jobs, Lakeflow Spark Declarative Pipelines, dashboards…) and its **targets** (environments).\n• **The code**: notebooks, Python files, SQL files.\n\nThe docs shorten the name to "bundles". The exam guide uses both names, and the CLI command is still `databricks bundle`.\n\nDeploying a bundle makes a workspace match the declaration. Workspace state becomes the *output* of a deployment, never something edited by hand. Databricks recommends bundles for packaging and deploying CI/CD workflows.',
      takeaways: [
        'Bundle = code + YAML-declared resources, versioned together.',
        '"Declarative Automation Bundles" and "Databricks Asset Bundles" are the same thing.',
        'A bundle is infrastructure as code for the Databricks workspace.',
      ],
    },
    {
      id: 'concept-anatomy',
      type: 'concept',
      title: 'The top-level keys of databricks.yml',
      body: 'Only one key is required: **`bundle`**, with a **`name`**. The other keys are added as needed:\n\n• **`resources`**: the jobs, pipelines and other objects to deploy.\n• **`targets`**: the environments (`dev`, `test`, `prod`) and how each differs.\n• **`variables`**: named values that differ per environment.\n• **`workspace`**: which workspace (`host`) and where in that workspace files are uploaded.\n• **`include`**: other YAML files to merge in, so a large bundle can keep each job in its own file under `resources/`.\n• **`permissions`** and **`run_as`**: who can see or manage deployed resources, and which identity jobs run as.\n• **`artifacts`** and **`sync`**: what to build (e.g. a Python wheel) and which files to upload.',
      takeaways: [
        '`bundle.name` is the only required setting.',
        '`resources`, `targets` and `variables` do most of the work.',
        '`include` splits a bundle across files.',
      ],
    },
    {
      id: 'concept-resources',
      type: 'concept',
      title: 'Resources: everything the code needs to run',
      body: 'Under `resources`, each type has a map of **logical names** to definitions: `resources.jobs.nightly_etl`, `resources.pipelines.sales_pipeline`. The logical name is the bundle’s handle for the object; the `name` field inside is what the workspace shows.\n\nThe types a data engineer uses most: **`jobs`**, **`pipelines`**, **`dashboards`**, **`schemas`**, **`volumes`**, **`clusters`**, **`sql_warehouses`**, **`alerts`** and **`apps`**. Machine-learning types such as `registered_models`, `experiments` and `model_serving_endpoints` also exist.\n\nA definition uses the same fields as the matching REST API, so a job in YAML looks like the job’s JSON in the UI.',
      takeaways: [
        'Logical name (bundle handle) ≠ display `name` (what the workspace shows).',
        'Jobs, pipelines, schemas, volumes, dashboards… all deployable from one file.',
      ],
    },
    {
      id: 'example-bundle',
      type: 'example',
      title: 'A minimal databricks.yml',
      intro: 'One job, a variable, and two targets:',
      code: {
        language: 'yaml',
        content:
          'bundle:\n  name: sales_etl\n\nvariables:\n  catalog:\n    description: Catalog the job writes to\n    default: dev_catalog\n\nresources:\n  jobs:\n    nightly_etl:\n      name: nightly-etl-${bundle.target}\n      tasks:\n        - task_key: transform\n          notebook_task:\n            notebook_path: ./notebooks/transform.py\n            base_parameters:\n              catalog: ${var.catalog}\n\ntargets:\n  dev:\n    default: true\n    workspace:\n      host: https://dev.cloud.databricks.com\n  prod:\n    workspace:\n      host: https://prod.cloud.databricks.com\n    variables:\n      catalog: main',
      },
      explanation:
        'The job is written once. `${var.catalog}` resolves to `dev_catalog` in dev (the default) and `main` in prod (the target’s value). `${bundle.target}` makes the job’s name `nightly-etl-dev` or `nightly-etl-prod`, so the two deployments can never be confused.',
    },
    {
      id: 'concept-targets',
      type: 'concept',
      title: 'Targets: one codebase, several environments',
      body: 'Environments differ in details: workspace URL, catalog, cluster size, whether the schedule runs. A **target** names one environment and holds only its differences.\n\nEach command picks a target with **`-t`** (`databricks bundle deploy -t prod`). Exactly **one** target may be marked **`default: true`**; it is used when `-t` is omitted. Each target usually sets its own **`workspace.host`**, so dev and prod can be different workspaces.\n\nBy default each deployment goes to `/Workspace/Users/<you>/.bundle/<bundle name>/<target>`, so one person’s dev deployment never overwrites another’s.',
      takeaways: [
        'Same bundle, different targets; never a copy of the code per environment.',
        '`-t <target>` chooses the target; exactly one target can be `default: true`.',
        'A target can point at a different workspace via `workspace.host`.',
      ],
    },
    {
      id: 'concept-variables',
      type: 'concept',
      title: 'Variables: declare once, reference everywhere',
      body: 'A **bundle variable** is declared under the top-level `variables` key with an optional `description` and `default`. Reference the variable anywhere as **`${var.<name>}`**.\n\n• A variable with **no default** needs a value at each deployment, so a forgotten value fails loudly instead of silently using dev settings.\n• A target overrides a variable’s value under `targets.<name>.variables`, as `prod` does with `catalog: main`.\n• A **lookup** variable resolves a workspace object’s name to its ID at deploy time. `lookup: { cluster_policy: "Jobs policy" }` gives the policy’s ID, and the lookup fails if zero or several objects match.\n• `type: complex` allows a structured value, such as a whole cluster definition.',
      takeaways: [
        'Declare variables under `variables`, reference them as `${var.name}`.',
        'Override a variable’s value per environment under the target.',
        'Lookups turn names into IDs that differ between workspaces.',
      ],
    },
    {
      id: 'concept-substitutions',
      type: 'concept',
      title: 'Built-in substitutions',
      body: 'A bundle can also reference values Databricks fills in at deploy time:\n\n• **`${bundle.target}`**: the target being deployed (`dev`, `prod`). `${bundle.target}` replaces the older `${bundle.environment}`.\n• **`${bundle.name}`**: the bundle’s name.\n• **`${workspace.current_user.userName}`** and **`${workspace.current_user.short_name}`**: who is deploying.\n• **`${workspace.host}`**, **`${workspace.root_path}`**, **`${workspace.file_path}`**: where the bundle is going.\n• **`${resources.jobs.<name>.id}`**: the ID of another resource in the bundle, known only after deployment. With this reference, one job can trigger another job without a hard-coded ID.',
      takeaways: [
        '`${bundle.target}` is the standard way to keep names unique per environment.',
        '`${resources.…id}` links resources inside one bundle.',
      ],
    },
    {
      id: 'concept-target-overrides',
      type: 'concept',
      title: 'Overriding resource settings per target',
      body: 'Variables cover values. To change a resource **setting**, such as cluster size or schedule, a target declares part of the same resource under its own `resources` key.\n\nThe target’s settings are **merged** into the top-level definition. What the target specifies wins; what it leaves out falls back to the top level. So `prod` writes only the fields that differ, not the whole job.\n\nThe top-level `bundle`, `workspace`, `artifacts`, `permissions` and `resources` are all defaults that any target can override this way.',
      takeaways: [
        'Target-level `resources` are merged, not replaced.',
        'Write only the difference: e.g. `num_workers` for prod.',
      ],
    },
    {
      id: 'example-override',
      type: 'example',
      title: 'A bigger cluster only in prod',
      intro: 'The top level defines a small job cluster; the prod target overrides two fields:',
      code: {
        language: 'yaml',
        content:
          'resources:\n  jobs:\n    nightly_etl:\n      name: nightly-etl-${bundle.target}\n      job_clusters:\n        - job_cluster_key: main\n          new_cluster:\n            spark_version: 16.4.x-scala2.12\n            node_type_id: i3.xlarge\n            num_workers: 1\n\ntargets:\n  dev:\n    default: true\n  prod:\n    resources:\n      jobs:\n        nightly_etl:\n          job_clusters:\n            - job_cluster_key: main\n              new_cluster:\n                node_type_id: i3.2xlarge\n                num_workers: 8',
      },
      explanation:
        'In prod the job cluster gets `i3.2xlarge` × 8 workers; `spark_version`, the job name and the tasks come from the top level. Databricks matches job clusters by `job_cluster_key` and tasks by `task_key` to know which entry to merge into.',
    },
    {
      id: 'tf-merge',
      type: 'truefalse',
      statement:
        'To give the `prod` target a larger job cluster, the bundle must repeat the complete job definition, including all tasks, under `targets.prod.resources`.',
      answer: false,
      explanation:
        'Target-level settings are **merged** into the top-level resource definition. The target lists only the fields that change, such as `num_workers` on the job cluster with the matching `job_cluster_key`. Everything it omits falls back to the top-level definition.',
    },
    {
      id: 'mistake-runtime-vars',
      type: 'mistake',
      title: '“Bundle variables are job parameters”',
      myth: '“A bundle variable can carry a different value into each run, like today’s date.”',
      reality:
        'Bundle variables are **resolved at deployment time**, not at run time. After `deploy`, the job contains the literal value (`main`), and every run uses it until the next deployment. For values that change per run, use **job parameters** and dynamic value references such as `{{job.start_time.iso_date}}`. Bundle variables answer "which environment is this?"; job parameters answer "what is this run processing?".',
    },
    {
      id: 'concept-cli',
      type: 'concept',
      title: 'Deployment is a command',
      body: 'A bundle is deployed with the **Databricks CLI** (the `databricks` command-line tool):\n\n• **`databricks bundle validate`** checks the YAML and resolves variables without changing anything.\n• **`databricks bundle deploy -t prod`** uploads the code and creates or updates every declared resource in the prod workspace to match the bundle.\n• **`databricks bundle run nightly_etl -t prod`** triggers a deployed job or pipeline by its logical name.\n\nBecause validate, deploy and run are commands, a CI/CD system can run them on every merge. Authentication, deployment modes and the CI pipeline are the next lesson.',
      takeaways: [
        'validate → deploy -t <target> → run.',
        'Deploy is repeatable: run the same deploy twice and the second deploy changes nothing.',
      ],
    },
    {
      id: 'diagram-promotion',
      type: 'diagram',
      title: 'The promotion path',
      spec: {
        kind: 'flow',
        steps: [
          { label: 'Git repo', sublabel: 'bundle: code + databricks.yml', tone: 'brand' },
          { label: 'dev', sublabel: 'deploy -t dev · iterate', tone: 'accent' },
          { label: 'test', sublabel: 'deploy -t test · CI checks', tone: 'warn' },
          { label: 'prod', sublabel: 'deploy -t prod · on release', tone: 'good' },
        ],
        arrows: ['same bundle', 'same bundle', 'same bundle'],
      },
      caption:
        'One versioned definition moves through environments; only the target’s variables and overrides change.',
    },
    {
      id: 'mistake-code-only',
      type: 'mistake',
      title: '“Git already covers this”',
      myth: '“Our notebooks are in Git folders, so our deployment is versioned.”',
      reality:
        'Git folders version the **code**. A pipeline is also its **job definition**: schedule, cluster, task graph, parameters, permissions. Built by hand in the UI, those settings live outside version control and drift between environments. Bundles put the *whole* pipeline, code **and** resources, in Git and deploy it the same way everywhere.',
    },
    {
      id: 'mcq-target',
      type: 'mcq',
      question:
        'A bundle declares `variables: { catalog: { default: dev_catalog } }`, a job named `ingest-${bundle.target}` whose task receives `${var.catalog}`, and targets `dev` (`default: true`, no variables) and `prod` (`variables: { catalog: main }`). An engineer runs `databricks bundle deploy` with no `-t` flag. What is deployed?',
      options: [
        { id: 'a', text: 'A job named `ingest-prod` writing to `main`, because the most specific target wins.' },
        { id: 'b', text: 'A job named `ingest-dev` writing to `dev_catalog`.' },
        { id: 'c', text: 'Two jobs, `ingest-dev` and `ingest-prod`, one per target.' },
        { id: 'd', text: 'Nothing: the command fails because `-t` is required.' },
      ],
      correct: ['b'],
      optionFeedback: {
        a: 'Without `-t`, the CLI uses the target marked `default: true`, which is `dev`, not `prod`.',
        b: 'The default target is `dev`; it sets no variable, so `catalog` falls back to its default, `dev_catalog`.',
        c: 'A deploy targets one environment at a time. Each target is deployed by its own command.',
        d: '`-t` is optional when one target is marked `default: true`.',
      },
      explanation:
        'When `-t` is omitted, bundle commands use the target marked **`default: true`** (exactly one may be). `${bundle.target}` becomes `dev`, and because the `dev` target sets no value for `catalog`, `${var.catalog}` falls back to the variable’s top-level `default`, `dev_catalog`.',
      examObjective:
        'Understand environment-specific configuration using Automation Bundle (formerly Databricks Asset Bundles) variables and overrides while promoting the same codebase across dev, test, and prod targets.',
    },
    {
      id: 'mcq-dabs',
      type: 'mcq',
      question:
        'A team wants a modular way to deploy, version, and orchestrate ETL pipelines, enabling CI/CD and repeatability across environments. Which feature supports this?',
      options: [
        { id: 'a', text: 'Models in Unity Catalog representing ETL jobs, with CI/CD promoting versions via model aliases tied to job tasks.' },
        { id: 'b', text: 'Transformation logic packaged as wheel libraries in Unity Catalog Volumes, bound to job tasks.' },
        { id: 'c', text: 'API logic in a Volume-mounted notebook triggered via the Jobs API, using notebook revision history as versioning.' },
        { id: 'd', text: 'Declarative Automation Bundles (formerly Databricks Asset Bundles) defining resources and code, versioned in Git, promoted across environments through automated CI/CD.' },
      ],
      correct: ['d'],
      optionFeedback: {
        a: 'Unity Catalog models version *ML models*, not pipeline definitions; storing ETL jobs as models misuses the model registry.',
        b: 'A wheel versions a code library, but says nothing about jobs, schedules or environments.',
        c: 'Notebook revision history is not Git and not a deployment mechanism: no environments, no review, no rollback.',
        d: 'Bundles are built for exactly this: declared resources plus code, in Git, promoted by the CLI in CI/CD.',
      },
      explanation:
        'The keywords (*deploy, version, orchestrate, CI/CD, repeatability across environments*) describe bundles. A `databricks.yml` declares jobs and pipelines next to their code in Git, and targets describe each environment. The Databricks CLI deploys the same bundle to dev, test and prod from an automated pipeline.',
      examObjective:
        'Deploy Declarative Automation Bundles (formerly Databricks Asset Bundles) to package, configure, and promote Lakeflow Jobs, Lakeflow Spark Declarative Pipelines, and other workspace assets across dev, test, and prod environments.',
    },
    {
      id: 'flash-cli',
      type: 'flashcard',
      front: 'The three bundle CLI verbs, in lifecycle order?',
      back: '`databricks bundle **validate**` → `**deploy** -t <target>` → `**run** <resource> -t <target>`.',
    },
    {
      id: 'flash-vars',
      type: 'flashcard',
      front: 'In `databricks.yml`, how is a bundle variable declared, referenced, and given a per-environment value?',
      back: 'Declared under top-level `variables:` (optional `default`), referenced as `${var.<name>}`, and overridden under `targets.<target>.variables`. Resolved at **deploy** time.',
    },
    {
      id: 'recap',
      type: 'recap',
      title: 'You now deploy like an engineer, not a scribe',
      points: [
        '**Declarative Automation Bundle** = formerly Databricks Asset Bundle: code + `databricks.yml`, versioned together.',
        '`bundle.name` is required; `resources`, `targets`, `variables` do the work; `include` splits files.',
        '**Targets** hold only environment differences; `-t` selects a target, `default: true` marks the default target.',
        '`${var.x}` for your values, `${bundle.target}` and friends for built-ins; variables resolve at deploy time.',
        'Target-level `resources` are **merged** into the top level, so overrides list only what changes.',
        'Git folders version code; bundles version the *whole pipeline*.',
      ],
      closing: 'The bundle is the package. Next: the **Databricks CLI** that deploys the bundle, and the CI/CD pipeline that runs the CLI for you. ⚙️',
    },
  ],
}
