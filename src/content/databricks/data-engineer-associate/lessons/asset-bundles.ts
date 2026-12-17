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
    'A bundle keeps code and the jobs and pipelines that run the code in one Git project, described in `databricks.yml`. Targets, variables and overrides adapt the same bundle to dev, test and prod.',
  status: 'complete',
  cards: [
    {
      id: 'hook',
      type: 'scenario',
      eyebrow: 'Why this matters',
      title: 'A production job rebuilt by hand',
      body: 'A job works in dev and must now go to prod. An engineer opens the prod workspace and re-creates the job by hand: 14 settings, the cluster configuration, the schedule and the permissions. The engineer misspells one table name, and the prod job fails. Finding the mistake is slow, because no file shows how the prod job differs from the dev job.\n\nThe team’s Git folder versions the notebook, but not the **job** that runs the notebook. A **bundle** puts the job, its settings and the code in the same Git repository. One command then deploys all of them to any environment.',
      atWork:
        'When a team promotes jobs to prod by clicking through the UI, every deployment can introduce a new mistake, and no review or Git history shows what changed.',
    },
    {
      id: 'analogy-container',
      type: 'analogy',
      title: 'A shipping container for pipelines',
      body: 'Before shipping containers, every port loaded cargo differently, and goods were damaged on the way. The container standardized the package, so any crane at any port can handle any container the same way.\n\nA **bundle** is the container for a data project. The bundle holds the code plus a declaration of every **resource** the code needs, such as jobs, pipelines and schemas. Dev, test and prod all receive the same bundle, and a label states the destination.',
      mapping: [
        { from: 'The container', to: 'The bundle (`databricks.yml` + code)' },
        { from: 'The same crane at any port', to: 'The same deploy command for any workspace' },
        { from: 'The label with the destination', to: 'The target (`dev`, `test` or `prod`)' },
      ],
    },
    {
      id: 'concept-dab',
      type: 'concept',
      title: 'What a bundle is, and its two names',
      body: 'A **Declarative Automation Bundle**, formerly **Databricks Asset Bundle** (DAB), is a project folder in Git that contains:\n\n• **`databricks.yml`**: the manifest. `databricks.yml` names the bundle and declares its **resources** (Lakeflow Jobs, Lakeflow Spark Declarative Pipelines, dashboards…) and its **targets** (environments).\n• **The code**: notebooks, Python files, SQL files.\n\nThe docs shorten the name to "bundles". The exam guide uses both names, and the CLI command is still `databricks bundle`.\n\nDeploying a bundle makes the bundle’s resources in a workspace match `databricks.yml`. Databricks locks a deployed job against editing in the UI. To change the job, edit the bundle and deploy again, so every change is recorded in Git. Databricks recommends bundles for CI/CD.',
      takeaways: [
        'A bundle is code plus the resources that run the code, declared in YAML and versioned together.',
        '"Declarative Automation Bundles" and "Databricks Asset Bundles" are the same thing.',
        'Bundles are infrastructure as code for jobs, pipelines and other workspace objects.',
      ],
    },
    {
      id: 'example-bundle',
      type: 'example',
      title: 'A minimal databricks.yml',
      intro: 'This bundle deploys one job to two environments, `dev` and `prod`. The next cards explain each part of the file.',
      code: {
        language: 'yaml',
        content:
          'bundle:\n  name: sales_etl\n\nvariables:\n  catalog:\n    description: Catalog the job writes to\n    default: dev_catalog\n\nresources:\n  jobs:\n    nightly_etl:\n      name: nightly-etl-${bundle.target}\n      tasks:\n        - task_key: transform\n          notebook_task:\n            notebook_path: ./notebooks/transform.py\n            base_parameters:\n              catalog: ${var.catalog}\n\ntargets:\n  dev:\n    default: true\n    workspace:\n      host: https://dev.cloud.databricks.com\n  prod:\n    workspace:\n      host: https://prod.cloud.databricks.com\n    variables:\n      catalog: main',
      },
      explanation:
        'The job is written once. `${var.catalog}` resolves to `dev_catalog` in dev (the default) and `main` in prod (the target’s value). `${bundle.target}` makes the job’s name `nightly-etl-dev` or `nightly-etl-prod`, so the two jobs are easy to tell apart. The job names no cluster, so the notebook runs on serverless compute.',
    },
    {
      id: 'concept-anatomy',
      type: 'concept',
      title: 'The top-level keys of databricks.yml',
      body: 'Only one key is required: **`bundle`**, with a **`name`**. The other keys are added as needed:\n\n• **`resources`**: the jobs, pipelines and other objects to deploy.\n• **`targets`**: the environments (`dev`, `test`, `prod`) and how each differs.\n• **`variables`**: named values that differ per environment.\n• **`workspace`**: which workspace (`host`) and the folder in that workspace where files are uploaded.\n• **`include`**: other YAML files to merge in, so a large bundle can keep each job in its own file under `resources/`.\n• **`permissions`** and **`run_as`**: who can view or manage the deployed resources, and whose identity the jobs and pipelines use when they run.\n• **`artifacts`** and **`sync`**: what to build (e.g. a Python wheel) and which files to upload.',
      takeaways: [
        '`bundle.name` is the only required setting.',
        '`resources` says what to deploy, `targets` says where, and `variables` holds the values that differ.',
        '`include` lets a bundle be split across several YAML files.',
      ],
    },
    {
      id: 'concept-resources',
      type: 'concept',
      title: 'Resources: everything the code needs to run',
      body: 'Under `resources`, each type has a map of **logical names** to definitions: `resources.jobs.nightly_etl`, `resources.pipelines.sales_pipeline`. The logical name identifies the resource inside the bundle and in CLI commands. The `name` field inside the definition is the name shown in the workspace.\n\nThe types a data engineer uses most: **`jobs`**, **`pipelines`**, **`dashboards`**, **`schemas`**, **`volumes`**, **`clusters`**, **`sql_warehouses`**, **`alerts`** and **`apps`**. Machine-learning types such as `registered_models`, `experiments` and `model_serving_endpoints` also exist.\n\nA definition uses the same fields as the matching REST API, so a job in YAML looks like the job’s JSON in the UI.',
      takeaways: [
        'The logical name is used in the bundle and the CLI; the `name` field is shown in the workspace.',
        'One bundle can deploy jobs, pipelines, schemas, volumes, dashboards and more.',
      ],
    },
    {
      id: 'concept-targets',
      type: 'concept',
      title: 'Targets: one codebase, several environments',
      body: 'Environments differ in a few settings: the workspace URL, the catalog, the cluster size, whether the schedule runs. A **target** names one environment and holds only the settings that differ there.\n\nEach command picks a target with **`-t`** (`databricks bundle deploy -t prod`). Only **one** target can be marked **`default: true`**, and the CLI uses that target when `-t` is omitted. Each target usually sets its own **`workspace.host`**, so dev and prod can be different workspaces.\n\nBy default, the bundle’s files are uploaded to a folder under `/Workspace/Users/<you>/.bundle/<bundle name>/<target>`. Each developer’s files therefore stay separate, even when several developers deploy the same target.',
      takeaways: [
        'All environments use the same bundle; the code is never copied per environment.',
        '`-t <target>` chooses the target; only one target can be `default: true`.',
        'A target can point at a different workspace via `workspace.host`.',
      ],
    },
    {
      id: 'concept-variables',
      type: 'concept',
      title: 'Variables: declare once, reference everywhere',
      body: 'A **bundle variable** is declared under the top-level `variables` key with an optional `description` and `default`. Reference the variable anywhere as **`${var.<name>}`**.\n\n• A variable with **no default** needs a value at each deployment. If the value is missing, the deployment fails, which is safer than deploying to prod with a dev value.\n• A target overrides a variable’s value under `targets.<name>.variables`, as `prod` does with `catalog: main`.\n• A **lookup** variable finds the ID of a workspace object from the object’s name. `lookup: { cluster_policy: "Jobs policy" }` gives that policy’s ID. The lookup fails if no object, or more than one, has the name.\n• `type: complex` allows a structured value, such as a whole cluster definition.',
      takeaways: [
        'Declare variables under `variables`, reference them as `${var.name}`.',
        'Override a variable’s value per environment under the target.',
        'An object’s ID differs between workspaces; a lookup finds the ID from the name.',
      ],
    },
    {
      id: 'concept-substitutions',
      type: 'concept',
      title: 'Built-in substitutions',
      body: 'A **substitution** is a `${...}` reference that the CLI replaces with a value at deployment. `${var.<name>}` is one. Other substitutions are built in and need no declaration:\n\n• **`${bundle.target}`**: the target being deployed (`dev`, `prod`). `${bundle.target}` replaces the older `${bundle.environment}`.\n• **`${bundle.name}`**: the bundle’s name.\n• **`${workspace.current_user.userName}`** and **`${workspace.current_user.short_name}`**: the user name and short name of whoever is deploying.\n• **`${workspace.host}`**, **`${workspace.root_path}`**, **`${workspace.file_path}`**: the workspace URL, the bundle’s folder in the workspace, and the folder for its uploaded files.\n• **`${resources.jobs.<name>.id}`**: the ID of another job in the bundle. Databricks assigns the ID at deployment, so this reference lets one job trigger another without a hard-coded ID.',
      takeaways: [
        '`${bundle.target}` is the standard way to keep names unique per environment.',
        '`${resources.jobs.<name>.id}` lets one resource in a bundle refer to another.',
      ],
    },
    {
      id: 'concept-target-overrides',
      type: 'concept',
      title: 'Overriding resource settings per target',
      body: 'A variable supplies a single value that the definition refers to. A target can also change a resource’s **settings** directly, such as the cluster size or the schedule. The target declares the same resource under its own `resources` key, with only the settings that differ.\n\nThe target’s settings are **merged** into the top-level definition. A setting in the target wins over the same setting at the top level. A setting that the target leaves out keeps its top-level value.\n\nThe top-level `bundle`, `workspace`, `artifacts`, `permissions` and `resources` are all defaults that any target can override this way.',
      takeaways: [
        'Target-level `resources` are merged into the top-level definition; they do not replace the whole definition.',
        'A target lists only the settings that differ, such as `num_workers` for prod.',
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
        'In prod the job cluster has 8 workers of type `i3.2xlarge`. The `spark_version`, the job name and the tasks (left out here to keep the example short) come from the top level. To know which entries to merge, the CLI matches job clusters by `job_cluster_key` and tasks by `task_key`.',
    },
    {
      id: 'tf-merge',
      type: 'truefalse',
      statement:
        'To give the `prod` target a larger job cluster, the bundle must repeat the complete job definition, including all tasks, under `targets.prod.resources`.',
      answer: false,
      explanation:
        'Target-level settings are **merged** into the top-level resource definition. The target lists only the fields that change, such as `num_workers` on the job cluster with the matching `job_cluster_key`. Every setting the target leaves out keeps its top-level value.',
    },
    {
      id: 'mistake-runtime-vars',
      type: 'mistake',
      title: '“Bundle variables are job parameters”',
      myth: '“A bundle variable can carry a different value into each run, like today’s date.”',
      reality:
        'Bundle variables are **resolved at deployment time**, not at run time. After `deploy`, the job contains the fixed value, for example `main`, and every run uses that value until the next deployment. For values that change per run, use **job parameters** and dynamic value references such as `{{job.start_time.iso_date}}`. Bundle variables answer "which environment is this?"; job parameters answer "what is this run processing?".',
    },
    {
      id: 'concept-cli',
      type: 'concept',
      title: 'Validate, deploy and run a bundle',
      body: 'The main way to deploy a bundle is the **Databricks CLI** (the `databricks` command-line tool):\n\n• **`databricks bundle validate`** checks the YAML and resolves variables without changing anything.\n• **`databricks bundle deploy -t prod`** uploads the code and creates or updates every declared resource in the prod workspace to match the bundle.\n• **`databricks bundle run nightly_etl -t prod`** triggers a deployed job or pipeline by its logical name.\n\nA bundle in a Git folder can also be deployed from the workspace UI. A CI/CD system uses the CLI and can run the same commands after every merge. The next lesson covers authentication, deployment modes and the CI/CD pipeline.',
      takeaways: [
        'The order is `validate`, then `deploy -t <target>`, then `run`.',
        'Deploying is repeatable: deploying an unchanged bundle a second time leaves the resources as they are.',
      ],
    },
    {
      id: 'diagram-promotion',
      type: 'diagram',
      title: 'One bundle moves from dev to test to prod',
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
        'Every environment gets the same bundle. Only the target’s settings, variables and overrides differ.',
    },
    {
      id: 'mistake-code-only',
      type: 'mistake',
      title: '“Git already covers this”',
      myth: '“Our notebooks are in Git folders, so our deployment is versioned.”',
      reality:
        'Git folders version the **code**. Running the code in production also needs a **job definition**: the schedule, cluster, task dependencies, parameters and permissions. When those settings are entered by hand in the UI, they are not in Git, and dev and prod slowly become different. A bundle keeps both the code and the job definition in Git and deploys them together.',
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
        'When `-t` is omitted, bundle commands use the target marked **`default: true`** (only one target can be). `${bundle.target}` becomes `dev`, and because the `dev` target sets no value for `catalog`, `${var.catalog}` falls back to the variable’s top-level `default`, `dev_catalog`.',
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
        a: 'Models in Unity Catalog are machine-learning models. The model registry does not version or deploy jobs and pipelines.',
        b: 'A wheel packages a code library. A wheel does not define jobs, schedules or environments.',
        c: 'Notebook revision history exists only in one workspace. Revision history has no code review and cannot deploy to other environments.',
        d: 'A bundle declares the resources next to the code in Git, and CI/CD deploys the same bundle to each environment.',
      },
      explanation:
        'The requirements (deploy, version, orchestrate, CI/CD, repeatability across environments) describe **Declarative Automation Bundles**, formerly Databricks Asset Bundles. A `databricks.yml` declares jobs and pipelines next to their code in Git, and targets describe each environment. The Databricks CLI deploys the same bundle to dev, test and prod from an automated pipeline.',
      examObjective:
        'Deploy Declarative Automation Bundles (formerly Databricks Asset Bundles) to package, configure, and promote Lakeflow Jobs, Lakeflow Spark Declarative Pipelines, and other workspace assets across dev, test, and prod environments.',
    },
    {
      id: 'flash-cli',
      type: 'flashcard',
      front: 'Which three CLI commands check a bundle, deploy it, and start one of its jobs?',
      back: '1. `databricks bundle validate`\n2. `databricks bundle deploy -t <target>`\n3. `databricks bundle run <logical name> -t <target>`',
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
      title: 'You can now describe and deploy a project as a bundle',
      points: [
        'A **Declarative Automation Bundle** (formerly Databricks Asset Bundle) is code plus a `databricks.yml` file, versioned together in Git.',
        '`bundle.name` is the only required setting. `resources`, `targets` and `variables` describe what to deploy, where, and with which values.',
        'A **target** holds only the settings that differ in one environment. `-t` selects a target, and `default: true` marks the one used without `-t`.',
        '`${var.<name>}` inserts a bundle variable, and `${bundle.target}` inserts the target’s name. Both get their value at deployment, not at run time.',
        'A target’s `resources` are **merged** into the top-level definition, so an override lists only the settings that change.',
        'Git folders version code. Bundles version the code and the jobs and pipelines that run the code.',
      ],
      closing: 'Next: the **Databricks CLI** that deploys a bundle, and the CI/CD pipeline that runs the CLI automatically. ⚙️',
    },
  ],
}
