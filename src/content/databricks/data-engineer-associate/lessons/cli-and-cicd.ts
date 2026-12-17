import type { Lesson } from '@/types/content'

/**
 * Lesson: the Databricks CLI and CI/CD pipelines — install, authentication
 * (profiles, OAuth U2M/M2M, PATs), service principals, bundle templates and
 * commands, deployment modes, variable precedence, and the shape of an
 * automated pipeline.
 * Maps to exam Section 5 (use the Databricks CLI to validate, deploy, and
 * manage bundles and other workspace assets in automated CI/CD workflows).
 *
 * Added in the v2 rebuild: the course named `validate`/`deploy`/`run` and
 * nothing else about the CLI.
 */
export const cliAndCicdLesson: Lesson = {
  id: 'cli-and-cicd',
  title: 'The Databricks CLI and CI/CD pipelines',
  summary:
    'How the CLI authenticates, what each bundle command does, deployment modes, variable precedence, and the steps of an automated deployment pipeline.',
  status: 'complete',
  cards: [
    {
      id: 'hook',
      type: 'scenario',
      eyebrow: 'Why this matters',
      title: 'Production deploys from Priya’s laptop',
      body: 'The team deploys its bundle with one command. Priya runs the command from her laptop, logged in as herself. The prod jobs therefore run as Priya, and prod gets whatever code is on her laptop, even code that was never merged.\n\nThen Priya leaves the company. Her account is deactivated, and every prod job starts failing.\n\nTwo things must change:\n\n• **Who the prod jobs run as**: a non-human identity, called a **service principal**, instead of Priya. A service principal never leaves the company.\n• **Who deploys, and from what**: a CI/CD system runs the same deploy command, and only on merged code. Only merged code then reaches production.',
      atWork:
        'If prod jobs run as one person, they stop when that person’s account is closed. If prod is deployed from one person’s laptop, nobody else can be sure which version of the code is running.',
    },
    {
      id: 'concept-cli',
      type: 'concept',
      title: 'The Databricks CLI',
      body: 'The **Databricks CLI** is the `databricks` command-line tool. The CLI wraps the Databricks REST API in command groups: `databricks <group> <command>`, such as `databricks jobs list` or `databricks bundle deploy`. Scripts and CI systems usually reach a workspace through the CLI.\n\nThe CLI is a single program, installed with Homebrew, WinGet or an install script. Bundles need **version 0.218.0 or later**.\n\nThe old Python package (`pip install databricks-cli`, versions 0.18 and below) is the **legacy CLI**. The legacy CLI has no `bundle` command, so an error that `bundle` does not exist usually means that the terminal is running the legacy CLI.',
      takeaways: [
        'The CLI calls the Databricks REST API. Commands have the form `databricks <group> <command>`.',
        'Bundles need CLI version 0.218.0 or later. The pip package `databricks-cli` is the legacy CLI.',
      ],
    },
    {
      id: 'concept-profiles',
      type: 'concept',
      title: 'Profiles in .databrickscfg',
      body: 'The CLI stores connection settings in **`.databrickscfg`** in the home directory. Each named section is a **profile**: a workspace URL (`host`) plus the authentication settings for that workspace. A typical file has a `[DEFAULT]` section for dev and a `[prod]` section for prod. `databricks auth login` and `databricks configure` write these sections for you.\n\nCommands use the `DEFAULT` profile unless another profile is chosen, for example with **`--profile prod`** (or `-p prod`). `databricks auth profiles` lists all profiles. With bundles, the CLI picks the profile whose `host` matches the target’s `workspace.host`, and needs `--profile` only if several profiles match.\n\nEnvironment variables such as `DATABRICKS_HOST` override the values in `.databrickscfg`, so a CI system needs no such file.',
      takeaways: [
        'A profile is a named section with a workspace URL and authentication settings.',
        '`--profile`/`-p` chooses a profile; without the flag, the CLI uses `DEFAULT`.',
        'Environment variables override `.databrickscfg`.',
      ],
    },
    {
      id: 'concept-auth',
      type: 'concept',
      title: 'Three common ways to authenticate',
      body: '• **OAuth user-to-machine (U2M)**: for a **person**. `databricks auth login --host <url>` opens a browser, you sign in, and the CLI saves a profile. Access tokens expire after one hour, and the CLI refreshes them automatically.\n• **OAuth machine-to-machine (M2M)**: for **automation**. A service principal (next card) authenticates with a **client ID and client secret**. Set the host and credentials as `DATABRICKS_HOST`, `DATABRICKS_CLIENT_ID` and `DATABRICKS_CLIENT_SECRET`, or as `host`, `client_id`, `client_secret` in a profile.\n• **Personal access token (PAT)**: a secret string generated in Databricks, usually for a user. `databricks configure` asks for a PAT, or set `DATABRICKS_TOKEN`. Databricks recommends OAuth instead, because a leaked PAT works until the PAT expires or is revoked.',
      takeaways: [
        'People use OAuth U2M (`databricks auth login`).',
        'CI/CD uses OAuth M2M with a service principal.',
        'PATs are the older method and live longer than OAuth tokens. Avoid PATs in new setups.',
      ],
    },
    {
      id: 'concept-service-principal',
      type: 'concept',
      title: 'Service principals: an identity for automation',
      body: 'Module 4 introduced the **service principal**, a non-human identity, as the Run as setting of a production job. Like a user, a service principal can be granted permissions and given credentials. Unlike a user, a service principal belongs to no person and cannot sign in to the UI.\n\nCI/CD should deploy as a service principal, and production jobs should **run as** a service principal (the bundle’s `run_as` setting). Databricks recommends a service principal for production. The benefits are:\n\n• The jobs keep running when an employee leaves the company or changes teams.\n• The jobs get only the permissions they need. An engineer’s account usually has many more.\n• The audit logs, which record who did what, show that automation made a change. Module 7 covers audit logs.',
      takeaways: [
        'A service principal is an identity for scripts, jobs and pipelines.',
        'Deploy as a service principal (OAuth M2M) and run prod jobs as a service principal (`run_as`).',
      ],
    },
    {
      id: 'diagram-auth',
      type: 'diagram',
      title: 'OAuth for a person vs OAuth for a pipeline',
      spec: {
        kind: 'compare',
        left: {
          label: 'OAuth U2M',
          sublabel: 'a person at a terminal',
          tone: 'accent',
          items: [
            '`databricks auth login --host …`',
            'Browser sign-in, saved as a profile',
            'Short-lived tokens, auto-refreshed',
            'Development: deploy to `dev`, run, iterate',
          ],
        },
        right: {
          label: 'OAuth M2M',
          sublabel: 'a pipeline, no human present',
          tone: 'brand',
          items: [
            'Service principal client ID + secret',
            'Set as `DATABRICKS_CLIENT_ID` and `DATABRICKS_CLIENT_SECRET`',
            'Secret stored in the CI system’s secret store',
            'CI/CD: validate, deploy to test and prod',
          ],
        },
      },
      caption: 'A personal access token works in both situations, but a PAT lives longer than an OAuth token and usually belongs to one user.',
    },
    {
      id: 'concept-workload-identity',
      type: 'concept',
      title: 'Workload identity federation: CI/CD without a stored secret',
      body: 'With OAuth M2M, the CI system must store the service principal’s client secret. Someone has to protect the secret and replace it before it expires.\n\n**Workload identity federation** removes the secret. The CI system, such as GitHub Actions, issues a short-lived token that proves which pipeline is running. The Databricks CLI exchanges that token for a Databricks OAuth token. The pipeline still acts as a **service principal**, which is set up in advance to trust tokens from that CI system.\n\nDatabricks recommends workload identity federation for automated pipelines. OAuth M2M with a client secret remains the choice when the CI system cannot issue such tokens.',
      takeaways: [
        'Both methods authenticate the pipeline as a service principal.',
        'OAuth M2M needs a stored client secret; workload identity federation does not.',
      ],
    },
    {
      id: 'tf-env-precedence',
      type: 'truefalse',
      statement:
        'If `DATABRICKS_HOST`, `DATABRICKS_CLIENT_ID` and `DATABRICKS_CLIENT_SECRET` are set in the environment and `.databrickscfg` also has a `DEFAULT` profile for a different workspace, the CLI uses the `DEFAULT` profile.',
      answer: false,
      explanation:
        'For the Databricks CLI, **environment variables always take precedence** over values in `.databrickscfg`. The CLI therefore connects to the workspace in `DATABRICKS_HOST`, as the service principal whose client ID and secret are set. A CI system can authenticate this way without any configuration file.',
    },
    {
      id: 'concept-init',
      type: 'concept',
      title: 'Creating a bundle from a template',
      body: '`databricks bundle init` creates a bundle project from a **template** after a few questions (project name, serverless or not, sample code). Built-in templates:\n\n• **`default-python`**: a job plus an ETL pipeline, Python package layout and tests (uses `uv`)\n• **`default-sql`**: SQL files run by a job on a SQL warehouse\n• **`default-minimal`**: only the required files, with no sample code\n• **`dbt-sql`**, **`default-scala`** and **`mlops-stacks`**: projects for dbt, Scala and machine learning\n• **`pydabs`**: like `default-python`, with the bundle configuration written in Python instead of YAML\n\nThe **Databricks extension for VS Code** offers the same templates, and can deploy and run the bundle from the editor. The extension also includes **Databricks Connect** (Module 1), which runs code from the local editor on Databricks compute.',
      takeaways: [
        '`databricks bundle init` creates a bundle from a template, such as `default-python`.',
        'The VS Code extension creates bundle projects from the same templates.',
      ],
    },
    {
      id: 'concept-lifecycle',
      type: 'concept',
      title: 'What each bundle command does',
      body: '• **`validate`**: check the configuration, resolve variables and report errors. Changes nothing in the workspace.\n• **`plan`**: show what a deployment would create, update or delete, without deploying.\n• **`deploy -t <target>`**: upload files and create or update resources to match the bundle.\n• **`run <key> -t <target>`**: trigger a deployed job or pipeline by its logical name. `--only <task_keys>` runs selected tasks.\n• **`summary`**: list what is deployed for the target, with workspace URLs. **`open`** opens a deployed resource in the browser.\n• **`destroy -t <target>`**: permanently delete everything the bundle deployed to that target, e.g. to remove a dev copy that is no longer needed.',
      takeaways: [
        '`validate` and `plan` change nothing. `deploy` and `destroy` change the workspace.',
        '`run` takes the job’s logical name from the bundle, not a job ID.',
      ],
    },
    {
      id: 'example-session',
      type: 'example',
      title: 'Creating, deploying and running a bundle in dev',
      intro: 'A developer creates a bundle from a template and runs the template’s sample job in dev. When `init` asks for a project name, the developer answers `sales_etl`:',
      code: {
        language: 'bash',
        content:
          'databricks auth login --host https://dev.cloud.databricks.com   # OAuth U2M, saves a profile\ndatabricks bundle init default-python                              # create the project\ncd sales_etl\n\ndatabricks bundle validate                     # uses the default target (dev)\ndatabricks bundle deploy -t dev                # create/update dev resources\ndatabricks bundle run sample_job -t dev        # trigger the sample job, show its status\ndatabricks bundle summary -t dev               # list deployed resources + URLs\n\ndatabricks bundle destroy -t dev               # remove the dev deployment when done',
      },
      explanation:
        'A CI/CD pipeline uses the same `validate`, `deploy` and `run` commands. Two things differ: the pipeline authenticates as a service principal instead of using `auth login`, and the target is `test` or `prod` instead of `dev`.',
    },
    {
      id: 'concept-generate-bind',
      type: 'concept',
      title: 'Moving jobs built in the UI into a bundle',
      body: 'Many teams already have jobs that were built by hand in the UI. Two commands move such a job into a bundle:\n\n• **`databricks bundle generate job --existing-job-id <id>`** writes the job’s YAML into the bundle and downloads its notebooks. `generate job` supports only jobs with notebook tasks. `generate` also has commands for pipelines, dashboards and apps.\n• **`databricks bundle deployment bind <key> <id>`** links a bundle resource to that existing workspace object, so the next deploy **updates that object in place** instead of creating a duplicate. The job keeps its ID and run history. `unbind` removes the link.\n\nRun `generate` first, then `bind`, or do both at once with `generate job --bind`. After `generate` alone, the next deploy creates a second job.',
      takeaways: [
        '`generate` writes an existing job’s definition into the bundle as YAML.',
        '`deployment bind` makes the next deploy update the existing job instead of creating a duplicate.',
      ],
    },
    {
      id: 'concept-dev-mode',
      type: 'concept',
      title: 'Development mode: personal copies with paused schedules',
      body: 'A **deployment mode** is a target setting that switches on a group of default behaviors. **`mode: development`** lets many developers deploy to one workspace safely:\n\n• Resource names get the prefix **`[dev <your short name>]`**, so each developer’s copy is easy to recognize. Jobs and pipelines also get a `dev` tag.\n• **All schedules and triggers are paused**, so a dev copy does not start by itself. A job can opt out with `pause_status: UNPAUSED`.\n• Lakeflow pipelines are marked **`development: true`**, the pipeline’s own setting for testing.\n• A job can have several runs at the same time.\n• `deploy --cluster-id <id>` can replace the bundle’s clusters with one existing cluster.\n• The **deployment lock**, which stops two deployments to the same target at once, is turned off.',
      takeaways: [
        'Development mode gives each developer a copy with a name prefix and paused schedules.',
        'A schedule that never starts in dev is expected, because development mode pauses schedules.',
      ],
    },
    {
      id: 'concept-prod-mode',
      type: 'concept',
      title: 'Production mode: checks before deployment',
      body: '**`mode: production`** stops a deployment that has settings unsuitable for production:\n\n• Lakeflow pipelines must not be marked `development: true`.\n• If the target sets a **`git.branch`**, the deploy fails unless the current Git branch matches it. A feature branch therefore cannot reach prod by accident. `--force` skips this check.\n• **Cluster overrides are forbidden**, so `--cluster-id` does not work. Prod runs on the compute that the bundle declares.\n• Databricks recommends a **service principal** as `run_as`. Without one, production mode checks that `run_as` and `permissions` are set, and that the deployment paths are not set to a specific user’s folder.\n\nProduction mode adds no name prefix and leaves schedules as declared.',
      takeaways: [
        'Production mode checks the Git branch, if the target sets one, and forbids cluster overrides.',
        'Use a service principal as `run_as` in production.',
      ],
    },
    {
      id: 'concept-presets',
      type: 'concept',
      title: 'Presets: changing one behavior of a mode',
      body: 'A deployment mode switches on many behaviors at once. A **preset** sets one of those behaviors for a whole target. Three examples of keys under `targets.dev.presets`:\n\n• **`name_prefix`** sets the text in front of every resource name.\n• **`trigger_pause_status`** pauses or unpauses schedules and triggers.\n• **`jobs_max_concurrent_runs`** sets how many runs each job can have at the same time.\n\nWhen the same behavior is set in several places, the most specific setting wins. A setting on the resource itself overrides a preset, and a preset overrides the mode’s default. A job with `pause_status: UNPAUSED` therefore keeps its schedule active, even if the preset is `PAUSED`.',
      takeaways: [
        'A preset applies to the whole target.',
        'Resource settings override presets, and presets override the mode’s defaults.',
      ],
    },
    {
      id: 'diagram-modes',
      type: 'diagram',
      title: 'Development mode vs production mode',
      spec: {
        kind: 'compare',
        left: {
          label: 'mode: development',
          sublabel: 'for experimenting',
          tone: 'accent',
          items: [
            'Names prefixed `[dev <user>]`',
            'Schedules and triggers paused',
            'Pipelines marked `development: true`',
            'Cluster override allowed; no deployment lock',
          ],
        },
        right: {
          label: 'mode: production',
          sublabel: 'for the real jobs',
          tone: 'good',
          items: [
            'Names and schedules as declared',
            'Git branch must match `git.branch`, if set',
            'Cluster overrides forbidden',
            'Service principal recommended as `run_as`',
          ],
        },
      },
      caption: 'In a typical bundle, `dev` is the default target and uses development mode, and `prod` uses production mode.',
    },
    {
      id: 'mcq-modes',
      type: 'mcq',
      question:
        'A developer deploys a bundle with `databricks bundle deploy -t dev`. The `dev` target sets `mode: development`; the job in the bundle has a daily 02:00 schedule. The next morning the job, shown in the workspace as `[dev priya] nightly-etl`, has not run. Why?',
      options: [
        { id: 'a', text: 'Development mode pauses the schedules and triggers of deployed jobs.' },
        { id: 'b', text: 'The `[dev priya]` prefix makes the name invalid, so the scheduler skips the job.' },
        { id: 'c', text: 'Schedules only take effect after `databricks bundle run` has been called once.' },
        { id: 'd', text: 'The deployment lock was still held, which blocks scheduled runs.' },
      ],
      correct: ['a'],
      optionFeedback: {
        a: 'Development mode pauses schedules so that a developer’s copy does not start by itself. A job can opt out with `pause_status: UNPAUSED`.',
        b: 'The prefix is added by development mode to identify personal copies; the prefix does not affect scheduling.',
        c: 'An unpaused schedule works as soon as the job is deployed. `bundle run` starts one run on demand.',
        d: 'Development mode turns the deployment lock off. The lock also only prevents simultaneous deployments and has no effect on job runs.',
      },
      explanation:
        'A target with **`mode: development`** prefixes resource names with `[dev <user>]`, **pauses every schedule and trigger**, allows concurrent runs and deploys pipelines in development mode. A developer’s copy therefore does not start by itself. A job that needs its schedule in dev sets `pause_status: UNPAUSED`. Production targets (`mode: production`) leave schedules as declared.',
      examObjective:
        'Understand the Databricks CLI to validate, deploy, and manage Declarative Automation Bundles (formerly Databricks Asset Bundles) and other workspace assets in automated CI/CD workflows.',
    },
    {
      id: 'concept-var-precedence',
      type: 'concept',
      title: 'Which value a bundle variable gets',
      body: 'A bundle variable can be set in five places. The **first one that has a value wins**:\n\n1. **`--var="catalog=main"`** on the bundle command\n2. an environment variable **`BUNDLE_VAR_catalog`**\n3. the file **`.databricks/bundle/<target>/variable-overrides.json`**\n4. the target’s **`variables`** mapping in `databricks.yml`\n5. the variable’s top-level **`default`**\n\nThe most temporary setting comes first, and the most permanent comes last. A CI/CD pipeline can use `--var` or `BUNDLE_VAR_` to pass in a value, such as a build number, without editing the YAML.',
      takeaways: [
        'The order is: command line, `BUNDLE_VAR_` variable, overrides file, target, default.',
        'A variable with no value from any source fails the command.',
      ],
    },
    {
      id: 'mcq-precedence',
      type: 'mcq',
      question:
        'Variable `catalog` has `default: dev_catalog`. The `prod` target sets `catalog: main`. The CI runner has the environment variable `BUNDLE_VAR_catalog=staging`. CI runs:\n`databricks bundle deploy -t prod --var="catalog=prod_2026"`\nWhich value does the deployment use?',
      options: [
        { id: 'a', text: '`main`, because target settings override everything else for that target.' },
        { id: 'b', text: '`staging`, because environment variables always win.' },
        { id: 'c', text: '`prod_2026`, because `--var` on the command line has the highest precedence.' },
        { id: 'd', text: '`dev_catalog`, because the top-level default is used unless the target is the default target.' },
      ],
      correct: ['c'],
      optionFeedback: {
        a: 'The target’s mapping is fourth of the five sources; `--var`, `BUNDLE_VAR_` and the overrides file all come before the target’s mapping.',
        b: 'The `BUNDLE_VAR_` environment variable is second in the precedence order; `--var` on the command line is first.',
        c: 'Command-line `--var` is first in the precedence order.',
        d: 'The default is used only when no other source supplies a value, whichever target is deployed.',
      },
      explanation:
        'Bundle variable precedence, highest first: `--var` on the command line, then `BUNDLE_VAR_<name>` environment variables, then `.databricks/bundle/<target>/variable-overrides.json`, then the target’s `variables` mapping, then the top-level `default`. The first source with a value wins, so `prod_2026` is used.',
      examObjective:
        'Understand environment-specific configuration using Automation Bundle (formerly Databricks Asset Bundles) variables and overrides while promoting the same codebase across dev, test, and prod targets.',
    },
    {
      id: 'concept-ci-shape',
      type: 'concept',
      title: 'What a CI/CD pipeline runs, and when',
      body: 'The CI system (such as GitHub Actions, Azure Pipelines or GitLab CI) runs the CLI commands. A common setup has three moments:\n\n• **Pull request opened or updated**: `bundle validate` (and `plan`), plus unit tests. Broken YAML and failing code are found before the merge.\n• **Merged to `main`**: `bundle deploy -t test`, then `bundle run` to test the jobs on test data.\n• **Release** (a tag or manual approval): `bundle deploy -t prod`. The `prod` target uses production mode, and its `run_as` is a service principal.\n\nEach time, the CI system first installs the CLI (GitHub has a `databricks/setup-cli` action) and authenticates as a **service principal**. With OAuth M2M, the client secret comes from the CI system’s secret store.',
      takeaways: [
        'A pull request validates the bundle, a merge deploys to test and runs the jobs, and a release deploys to prod.',
        'Nobody deploys prod from a laptop.',
      ],
    },
    {
      id: 'diagram-ci',
      type: 'diagram',
      title: 'From pull request to production',
      spec: {
        kind: 'flow',
        steps: [
          { label: 'Pull request', sublabel: '`bundle validate` · unit tests', tone: 'accent' },
          { label: 'Merge to main', sublabel: '`deploy -t test` · `run` jobs', tone: 'warn' },
          { label: 'Release', sublabel: 'tag or approval', tone: 'brand' },
          { label: 'Production', sublabel: '`deploy -t prod` as service principal', tone: 'good' },
        ],
        arrows: ['review & merge', 'tests pass', null],
      },
      caption: 'People review the code and approve the release. The CI system runs every CLI command, so no deployment uses a person’s credentials.',
    },
    {
      id: 'mistake-laptop-pat',
      type: 'mistake',
      title: '“CI/CD can use an engineer’s personal access token”',
      myth: '“CI just needs to authenticate, so the lead engineer’s personal access token in the pipeline’s secrets is fine.”',
      reality:
        'The pipeline then acts **as that engineer**. The pipeline has all of the engineer’s permissions, and audit logs show the engineer’s name for every deployment. The pipeline stops working when the engineer leaves or the token expires. Instead, create a **service principal**, grant it only what deployment needs, and give it an OAuth secret. Set `DATABRICKS_HOST`, `DATABRICKS_CLIENT_ID` and `DATABRICKS_CLIENT_SECRET` in the CI system. Set `run_as` to a service principal too, so the prod jobs do not depend on the engineer either.',
    },
    {
      id: 'mcq-ci-auth',
      type: 'mcq',
      question:
        'A team is setting up a GitHub Actions workflow that runs `databricks bundle deploy -t prod` after each release. How should the workflow authenticate to Databricks?',
      options: [
        { id: 'a', text: 'Run `databricks auth login` as the first step so an engineer can complete the browser sign-in.' },
        { id: 'b', text: 'Commit a `.databrickscfg` with a team lead’s personal access token to the repository.' },
        { id: 'c', text: 'Use OAuth M2M with a service principal whose client secret is stored in GitHub secrets.' },
        { id: 'd', text: 'Use the legacy `pip install databricks-cli` package, which authenticates automatically inside CI systems.' },
      ],
      correct: ['c'],
      optionFeedback: {
        a: '`auth login` is OAuth U2M: an interactive browser flow for a person. An unattended pipeline cannot complete it.',
        b: 'Committing a secret to Git leaks it to everyone with repo access, and ties production to one person’s account.',
        c: 'OAuth M2M needs no person to sign in. The CLI reads the service principal’s credentials from environment variables.',
        d: 'The legacy CLI has no `bundle` command and no automatic authentication.',
      },
      explanation:
        'Automated pipelines should authenticate as a **service principal**, for example with **OAuth machine-to-machine (M2M)**. The client secret is kept in the CI system’s secret store. The CLI reads the workspace URL, client ID and client secret from the environment variables `DATABRICKS_HOST`, `DATABRICKS_CLIENT_ID` and `DATABRICKS_CLIENT_SECRET`. These variables take precedence over any `.databrickscfg`. OAuth U2M (`databricks auth login`) needs a person to sign in through a browser.',
      examObjective:
        'Understand the Databricks CLI to validate, deploy, and manage Declarative Automation Bundles (formerly Databricks Asset Bundles) and other workspace assets in automated CI/CD workflows.',
    },
    {
      id: 'concept-other-groups',
      type: 'concept',
      title: 'Other useful CLI command groups',
      body: 'The CLI does more than deploy bundles. These command groups are worth recognizing:\n\n• **`databricks workspace`**: list, import and export notebooks and files (`workspace export-dir` copies a folder out).\n• **`databricks jobs`** and **`databricks pipelines`**: list, get, trigger and manage jobs and pipelines directly.\n• **`databricks clusters`**: create, start, stop and list compute.\n• **`databricks fs`**: copy and list files in volumes (`databricks fs cp ./data.csv dbfs:/Volumes/main/raw/files/`).\n• **`databricks secrets`**: create secret scopes and store secrets in them, so credentials do not have to be written in notebooks.\n• **`databricks repos`**: manage Git folders, e.g. update a production Git folder to the latest `main` from CI.\n\n`databricks <group> --help` lists each group’s commands.',
      takeaways: [
        'Use `bundle` to deploy jobs and pipelines, and the other groups for single operations.',
        '`fs` for volume files, `secrets` for credentials, `repos` for Git folders.',
      ],
    },
    {
      id: 'flash-precedence',
      type: 'flashcard',
      front: 'Bundle variable precedence, highest first?',
      back: '1. `--var` on the command line\n2. `BUNDLE_VAR_<name>` environment variable\n3. `.databricks/bundle/<target>/variable-overrides.json`\n4. the target’s `variables` mapping\n5. the top-level `default`',
    },
    {
      id: 'recap',
      type: 'recap',
      title: 'You can now automate a deployment with the CLI',
      points: [
        'The **Databricks CLI** (version 0.218.0 or later for bundles) calls the REST API. Profiles are stored in `.databrickscfg`, and environment variables override them.',
        'People use **OAuth U2M** (`auth login`). CI/CD authenticates as a **service principal**, with **OAuth M2M** or with **workload identity federation**, which needs no stored secret.',
        '`bundle init` creates a bundle from a template such as `default-python`.',
        '`validate` and `plan` change nothing; `deploy`, `run` and `destroy` act on the workspace. `generate` and `deployment bind` move a job built in the UI into a bundle.',
        '**Development mode** prefixes names and pauses schedules. **Production mode** checks the Git branch and forbids cluster overrides.',
        'A bundle variable takes the first value found in this order: `--var`, `BUNDLE_VAR_`, overrides file, target, default.',
        'A pull request runs `validate`, a merge deploys to test, and a release deploys to prod.',
      ],
      closing:
        'Next module: how to use the **Spark UI** to find out why a job is slow or fails, and how to fix the cause. 🔬',
    },
  ],
}
