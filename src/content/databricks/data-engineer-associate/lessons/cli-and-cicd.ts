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
    'Authentication, bundle commands, deployment modes, variable precedence, and the shape of an automated pipeline.',
  status: 'complete',
  cards: [
    {
      id: 'hook',
      type: 'scenario',
      eyebrow: 'Why this matters',
      title: 'Production deploys from Priya’s laptop',
      body: 'The team has a bundle, and deploying it is one command. Priya runs the command from her laptop, logged in as herself. The prod jobs run as Priya, and the prod deployment is whatever was on her disk that afternoon, merged or not.\n\nThen Priya leaves the company. Her account is deactivated, and every prod job starts failing.\n\nThe fix is not a better command. What must change is **who runs the deploy, and when**: a CI/CD system running the same CLI as a non-human identity, only after code is merged.',
      atWork:
        'A deployment that depends on one person’s machine or account is a single point of failure with a name.',
    },
    {
      id: 'concept-cli',
      type: 'concept',
      title: 'The Databricks CLI',
      body: 'The **Databricks CLI** is the `databricks` command-line tool. The CLI wraps the Databricks REST API in command groups: `databricks <group> <command>`, such as `databricks jobs list` or `databricks bundle deploy`. Scripts and CI systems usually reach a workspace through the CLI.\n\nThe CLI is a single binary, installed with Homebrew, WinGet or an install script. Bundles need **version 0.218.0 or later**.\n\nThe old Python package (`pip install databricks-cli`, versions 0.18 and below) is the **legacy CLI**. The legacy CLI has no `bundle` command, so a "command not found" for `bundle` usually means the legacy CLI is first on the path.',
      takeaways: [
        'CLI = REST API in command form; `databricks <group> <command>`.',
        'Bundles need CLI v0.218.0+; the pip `databricks-cli` is legacy.',
      ],
    },
    {
      id: 'concept-profiles',
      type: 'concept',
      title: 'Profiles in .databrickscfg',
      body: 'The CLI stores connection settings in **`.databrickscfg`** in the home directory. Each named section is a **profile**: a workspace URL (`host`) plus how to authenticate. A typical file has a `[DEFAULT]` section for dev and a `[prod]` section for prod. `databricks auth login` and `databricks configure` write these sections for you.\n\nCommands use `DEFAULT` unless given **`--profile prod`** (or `-p prod`). `databricks auth profiles` lists all profiles. With bundles, the CLI picks the profile whose `host` matches the target’s `workspace.host`, and needs `--profile` only if several match.',
      takeaways: [
        'Profile = host + credentials, one section per workspace.',
        '`--profile`/`-p` chooses a profile; without the flag, the CLI uses `DEFAULT`.',
        'Environment variables override `.databrickscfg`.',
      ],
    },
    {
      id: 'concept-auth',
      type: 'concept',
      title: 'Three ways to authenticate',
      body: '• **OAuth user-to-machine (U2M)**: for a **person**. `databricks auth login --host <url>` opens a browser, you sign in, and the CLI saves a profile. Access tokens last an hour and are refreshed automatically, so nothing long-lived sits on disk.\n• **OAuth machine-to-machine (M2M)**: for **automation**. A service principal (next card) authenticates with a **client ID and client secret**. Set the host and credentials as `DATABRICKS_HOST`, `DATABRICKS_CLIENT_ID` and `DATABRICKS_CLIENT_SECRET`, or as `host`, `client_id`, `client_secret` in a profile.\n• **Personal access token (PAT)**: a long-lived secret string generated for a user. `databricks configure` prompts for a PAT, or set `DATABRICKS_TOKEN`. A PAT still works, but Databricks recommends OAuth: a leaked PAT stays valid until it expires or is revoked.',
      takeaways: [
        'Humans: OAuth U2M (`databricks auth login`).',
        'CI/CD: OAuth M2M with a service principal.',
        'PATs: older, long-lived, avoid for new setups.',
      ],
    },
    {
      id: 'concept-service-principal',
      type: 'concept',
      title: 'Service principals: an identity for automation',
      body: 'A **service principal** is a non-human identity in the Databricks account. Like a user, it can be granted permissions and given credentials. Unlike a user, it belongs to no person and cannot sign in to the UI.\n\nCI/CD should deploy as a service principal, and production jobs should **run as** one (the bundle’s `run_as` setting), because:\n\n• a service principal does not leave the company, go on holiday or change teams;\n• a service principal’s permissions are exactly what the pipeline needs, not everything a senior engineer can reach;\n• audit logs show "the deployment pipeline did this", not a person.\n\nDatabricks recommends a service principal as the `run_as` identity for production.',
      takeaways: [
        'Service principal = identity for scripts and pipelines, not people.',
        'Deploy as a service principal (OAuth M2M) and run prod jobs as a service principal (`run_as`).',
      ],
    },
    {
      id: 'diagram-auth',
      type: 'diagram',
      title: 'Who is calling the API?',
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
            '`DATABRICKS_CLIENT_ID` / `_SECRET` env vars',
            'Secret stored in the CI system’s secret store',
            'CI/CD: validate, deploy to test and prod',
          ],
        },
      },
      caption: 'Personal access tokens can do either job, which is exactly the problem: PATs are long-lived and tied to a user.',
    },
    {
      id: 'tf-env-precedence',
      type: 'truefalse',
      statement:
        'If `DATABRICKS_HOST`, `DATABRICKS_CLIENT_ID` and `DATABRICKS_CLIENT_SECRET` are set in the environment and `.databrickscfg` also has a `DEFAULT` profile for a different workspace, the CLI uses the `DEFAULT` profile.',
      answer: false,
      explanation:
        'For the Databricks CLI, **environment variables always take precedence** over values in `.databrickscfg`. This precedence lets a CI runner authenticate purely through environment variables (here, OAuth M2M as a service principal), whatever config file is on the machine.',
    },
    {
      id: 'concept-init',
      type: 'concept',
      title: 'Starting a bundle: templates',
      body: '`databricks bundle init` creates a bundle project from a **template** after a few questions (project name, serverless or not, sample code). Built-in templates:\n\n• **`default-python`**: a job plus an ETL pipeline, Python package layout and tests (uses `uv`)\n• **`default-sql`**: SQL files run by a job on a SQL warehouse\n• **`default-minimal`**: just the `databricks.yml` skeleton\n• **`dbt-sql`**, **`default-scala`**, **`mlops-stacks`**, and **`pydabs`** (bundle configuration written in Python rather than YAML)\n\nThe **Databricks extension for VS Code** offers the same templates. The extension deploys and runs the bundle from the editor, and includes **Databricks Connect**, which runs code from the local editor on Databricks compute.',
      takeaways: [
        '`bundle init` = scaffold from a template; `default-python` is the common one.',
        'The VS Code extension creates bundle projects from the same templates.',
      ],
    },
    {
      id: 'concept-lifecycle',
      type: 'concept',
      title: 'The bundle commands, by job',
      body: '• **`validate`**: check syntax, resolve variables, report errors. Changes nothing.\n• **`plan`**: show what a deploy *would* create, update or delete, without deploying.\n• **`deploy -t <target>`**: upload files and create or update resources to match the bundle.\n• **`run <key> -t <target>`**: trigger a deployed job or pipeline by its logical name. `--only <task_keys>` runs selected tasks.\n• **`summary`**: list what is deployed for the target, with workspace URLs. **`open`** opens a deployed resource in the browser.\n• **`destroy -t <target>`**: delete everything the bundle deployed to that target, e.g. to clean up a feature-branch deployment.',
      takeaways: [
        'validate / plan are safe; deploy / destroy change the workspace.',
        '`run` uses the bundle’s logical name, not a job ID.',
      ],
    },
    {
      id: 'example-session',
      type: 'example',
      title: 'A developer’s session',
      intro: 'From scaffold to a running job in the developer’s own dev deployment:',
      code: {
        language: 'bash',
        content:
          'databricks auth login --host https://dev.cloud.databricks.com   # OAuth U2M, saves a profile\ndatabricks bundle init default-python                              # scaffold the project\ncd sales_etl\n\ndatabricks bundle validate                     # uses the default target (dev)\ndatabricks bundle deploy -t dev                # create/update dev resources\ndatabricks bundle run sales_etl_job -t dev     # trigger the job, stream its status\ndatabricks bundle summary -t dev               # list deployed resources + URLs\n\ndatabricks bundle destroy -t dev               # remove the dev deployment when done',
      },
      explanation:
        'Nothing here was clicked in the UI, so the same sequence runs in a CI pipeline. Only two things change: OAuth M2M environment variables replace `auth login`, and `-t prod` replaces `-t dev`.',
    },
    {
      id: 'concept-generate-bind',
      type: 'concept',
      title: 'Adopting jobs that were built in the UI',
      body: 'Most teams start with jobs built by hand. Two commands bring them under a bundle:\n\n• **`databricks bundle generate job --existing-job-id <id>`** writes the job’s YAML into the bundle and downloads its notebooks. (`generate job` supports jobs with notebook tasks; `generate` also covers pipelines, dashboards and apps.)\n• **`databricks bundle deployment bind <key> <id>`** links a bundle resource to that existing workspace object, so the next deploy **updates that object in place** instead of creating a duplicate. The object keeps its ID, run history and anything that references it. `unbind` reverses the link.\n\nGenerate copies the definition; bind takes over the live object.',
      takeaways: [
        '`generate` = existing job → YAML in the bundle.',
        '`deployment bind` = deploy updates the existing job, no duplicate.',
      ],
    },
    {
      id: 'concept-dev-mode',
      type: 'concept',
      title: 'Deployment mode: development',
      body: 'A target can set **`mode: development`**, which lets many developers share a workspace safely:\n\n• Resource names get a prefix, **`[dev <your short name>]`**, and a `dev` tag, so everyone’s copies are distinguishable.\n• **All schedules and triggers are paused**, so a dev copy never runs on its own (a job can opt back in with `pause_status: UNPAUSED`).\n• Pipelines deploy in **development** mode.\n• Jobs allow **concurrent runs**.\n• A `--cluster-id` override is allowed, to run everything on an existing interactive cluster.\n• The **deployment lock**, which stops two deployments to the same target at once, is turned off.',
      takeaways: [
        'Development mode = personal, prefixed, paused copies.',
        'A dev job whose schedule "never fires" is usually working as designed.',
      ],
    },
    {
      id: 'concept-prod-mode',
      type: 'concept',
      title: 'Deployment mode: production',
      body: '**`mode: production`** adds guardrails instead of conveniences:\n\n• Pipelines must not be in development mode.\n• If the target sets a **`git.branch`**, the deploy fails unless the current Git branch matches it. A feature branch cannot reach prod by accident (`--force` overrides).\n• **Cluster overrides are forbidden**: prod runs on the compute the bundle declares.\n• Unless `run_as` is a **service principal**, production mode rejects deployments into a user’s personal folder and requires `run_as` and `permissions` to be set explicitly.\n\nNames are not prefixed and schedules stay as declared. **Presets** (e.g. `name_prefix`, `trigger_pause_status`) set finer-grained behavior. Resource settings override presets, which override the mode’s defaults.',
      takeaways: [
        'Production mode checks the branch, forbids cluster overrides, and pushes toward a service principal.',
        'Precedence: resource settings > presets > mode defaults.',
      ],
    },
    {
      id: 'diagram-modes',
      type: 'diagram',
      title: 'What each mode does to a deployment',
      spec: {
        kind: 'compare',
        left: {
          label: 'mode: development',
          sublabel: 'safe to experiment',
          tone: 'accent',
          items: [
            'Names prefixed `[dev <user>]`',
            'Schedules and triggers paused',
            'Concurrent runs, dev pipelines',
            'Cluster override allowed; no deployment lock',
          ],
        },
        right: {
          label: 'mode: production',
          sublabel: 'safe to rely on',
          tone: 'good',
          items: [
            'Names and schedules as declared',
            'Git branch must match `git.branch`',
            'Cluster overrides forbidden',
            'Expects a service principal `run_as`',
          ],
        },
      },
      caption: 'Typical bundle: `dev` uses development mode (and is the default target); `prod` uses production mode.',
    },
    {
      id: 'mcq-modes',
      type: 'mcq',
      question:
        'A developer deploys a bundle with `databricks bundle deploy -t dev`. The `dev` target sets `mode: development`; the job in the bundle has a daily 02:00 schedule. The next morning the job, shown in the workspace as `[dev priya] nightly-etl`, has not run. Why?',
      options: [
        { id: 'a', text: 'Development mode pauses all schedules and triggers of deployed jobs, unless a job explicitly sets `pause_status: UNPAUSED`.' },
        { id: 'b', text: 'The `[dev priya]` prefix makes the name invalid, so the scheduler skips the job.' },
        { id: 'c', text: 'Schedules only take effect after `databricks bundle run` has been called once.' },
        { id: 'd', text: 'The deployment lock was still held, which blocks scheduled runs.' },
      ],
      correct: ['a'],
      optionFeedback: {
        a: 'Pausing schedules is a documented effect of development mode, so personal copies never run on their own.',
        b: 'The prefix is added by development mode to identify personal copies; it does not affect scheduling.',
        c: 'A deployed, unpaused schedule fires on its own. `bundle run` is for triggering a run on demand.',
        d: 'Development mode actually disables the deployment lock, and the lock concerns concurrent deployments, not job runs.',
      },
      explanation:
        'A target with **`mode: development`** prefixes resource names with `[dev <user>]`, **pauses every schedule and trigger**, allows concurrent runs and deploys pipelines in development mode. Each developer’s copy never runs on its own. A job that needs its schedule in dev sets `pause_status: UNPAUSED`. Production targets (`mode: production`) leave schedules as declared.',
      examObjective:
        'Understand the Databricks CLI to validate, deploy, and manage Declarative Automation Bundles (formerly Databricks Asset Bundles) and other workspace assets in automated CI/CD workflows.',
    },
    {
      id: 'concept-var-precedence',
      type: 'concept',
      title: 'Where a variable’s value comes from',
      body: 'A bundle variable can be set in five places. The **first one that has a value wins**:\n\n1. **`--var="catalog=main"`** on the bundle command\n2. an environment variable **`BUNDLE_VAR_catalog`**\n3. the file **`.databricks/bundle/<target>/variable-overrides.json`**\n4. the target’s **`variables`** mapping in `databricks.yml`\n5. the variable’s top-level **`default`**\n\nThe order runs from "this one command" to "the bundle’s permanent setting". CI pipelines mostly use `--var` and `BUNDLE_VAR_` to inject a value, such as a build number, without editing the YAML.',
      takeaways: [
        'Command line > `BUNDLE_VAR_` env var > overrides file > target > default.',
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
        a: 'The target’s mapping is fourth of the five sources; `--var`, `BUNDLE_VAR_` and the overrides file all beat the target’s mapping.',
        b: 'The `BUNDLE_VAR_` environment variable is second in the precedence order; `--var` on the command line outranks it.',
        c: 'Command-line `--var` is first in the precedence order.',
        d: 'The default is the last resort, used only when no other source supplies a value.',
      },
      explanation:
        'Bundle variable precedence, highest first: `--var` on the command line, then `BUNDLE_VAR_<name>` environment variables, then `.databricks/bundle/<target>/variable-overrides.json`, then the target’s `variables` mapping, then the top-level `default`. The first source with a value wins, so `prod_2026` is used.',
      examObjective:
        'Understand environment-specific configuration using Automation Bundle (formerly Databricks Asset Bundles) variables and overrides while promoting the same codebase across dev, test, and prod targets.',
    },
    {
      id: 'concept-ci-shape',
      type: 'concept',
      title: 'The shape of a CI/CD pipeline',
      body: 'The CI system (GitHub Actions, Azure Pipelines, GitLab CI…) runs the same CLI commands at three moments:\n\n• **Pull request opened or updated**: `bundle validate` (and `plan`), plus unit tests. These checks catch broken YAML and code before review ends.\n• **Merged to `main`**: `bundle deploy -t test`, then `bundle run` of the jobs as integration tests on test data.\n• **Release** (a tag or manual approval): `bundle deploy -t prod`, authenticated as a **service principal** with OAuth M2M. The `prod` target uses production mode and `run_as` that service principal.\n\nEach step installs the CLI first (GitHub has a `databricks/setup-cli` action) and reads the client secret from the CI secret store.',
      takeaways: [
        'PR → validate. Merge → deploy test + run. Release → deploy prod.',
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
        arrows: ['review & merge', 'tests pass', 'OAuth M2M'],
      },
      caption: 'Every arrow is the CI system running the Databricks CLI; no step needs a person’s credentials.',
    },
    {
      id: 'mistake-laptop-pat',
      type: 'mistake',
      title: '“Store my PAT in the CI secrets and we’re done”',
      myth: '“CI just needs to authenticate, so the lead engineer’s personal access token in the pipeline’s secrets is fine.”',
      reality:
        'The pipeline then acts **as that person**. The pipeline has all that person’s permissions, stops when they leave or the token expires, and shows their name in every audit record. Instead, create a **service principal**, grant it only what deployment needs, and give it an OAuth secret. Set `DATABRICKS_HOST`, `DATABRICKS_CLIENT_ID` and `DATABRICKS_CLIENT_SECRET` in the CI system. Prod jobs then `run_as` that service principal too.',
    },
    {
      id: 'mcq-ci-auth',
      type: 'mcq',
      question:
        'A team is setting up a GitHub Actions workflow that runs `databricks bundle deploy -t prod` after each release. How should the workflow authenticate to Databricks?',
      options: [
        { id: 'a', text: 'Run `databricks auth login` as the first step so an engineer can complete the browser sign-in.' },
        { id: 'b', text: 'Commit a `.databrickscfg` with a team lead’s personal access token to the repository.' },
        { id: 'c', text: 'Use OAuth M2M: store a service principal’s client secret in GitHub secrets and expose `DATABRICKS_HOST`, `DATABRICKS_CLIENT_ID` and `DATABRICKS_CLIENT_SECRET` to the job.' },
        { id: 'd', text: 'Use the legacy `pip install databricks-cli` package, which authenticates automatically inside CI systems.' },
      ],
      correct: ['c'],
      optionFeedback: {
        a: '`auth login` is OAuth U2M: an interactive browser flow for a person. An unattended pipeline cannot complete it.',
        b: 'Committing a secret to Git leaks it to everyone with repo access, and ties production to one person’s account.',
        c: 'OAuth M2M with a service principal is the recommended unattended authentication; the CLI reads the credentials from environment variables.',
        d: 'The legacy CLI has no `bundle` command and no automatic authentication.',
      },
      explanation:
        'Automated pipelines should authenticate as a **service principal** using **OAuth machine-to-machine (M2M)**. The client ID and secret come from the CI system’s secret store as `DATABRICKS_HOST`, `DATABRICKS_CLIENT_ID` and `DATABRICKS_CLIENT_SECRET`. These variables take precedence over any `.databrickscfg`. OAuth U2M (`databricks auth login`) is for people at a terminal.',
      examObjective:
        'Understand the Databricks CLI to validate, deploy, and manage Declarative Automation Bundles (formerly Databricks Asset Bundles) and other workspace assets in automated CI/CD workflows.',
    },
    {
      id: 'concept-other-groups',
      type: 'concept',
      title: 'Beyond bundles: other command groups',
      body: 'The CLI covers the whole REST API. The groups worth recognizing:\n\n• **`databricks workspace`**: list, import and export notebooks and files (`workspace export-dir` copies a folder out).\n• **`databricks jobs`** and **`databricks pipelines`**: list, get, trigger and manage jobs and pipelines directly.\n• **`databricks clusters`**: create, start, stop and list compute.\n• **`databricks fs`**: copy and list files in volumes (`databricks fs cp ./data.csv dbfs:/Volumes/main/raw/files/`).\n• **`databricks secrets`**: create secret scopes and put secrets in them, so credentials never appear in notebooks.\n• **`databricks repos`**: manage Git folders, e.g. update a production Git folder to the latest `main` from CI.\n\n`databricks <group> --help` lists each group’s commands.',
      takeaways: [
        'Bundles for deploying declared resources; other groups for one-off operations.',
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
      title: 'Your deployments now run themselves',
      points: [
        'The **Databricks CLI** (v0.218.0+ for bundles) wraps the REST API. Profiles live in `.databrickscfg`; env vars override them.',
        'Humans use **OAuth U2M** (`auth login`). CI uses **OAuth M2M** as a **service principal**. PATs are the older fallback.',
        '`bundle init` scaffolds from templates such as `default-python`; the VS Code extension uses the same templates.',
        'validate · plan · deploy · run · summary · destroy; `generate` and `deployment bind` adopt UI-built jobs.',
        '**Development mode**: prefixed names, paused schedules. **Production mode**: branch check, no cluster overrides, service principal.',
        'Variable precedence: `--var` > `BUNDLE_VAR_` > overrides file > target > default.',
        'PR → validate; merge → deploy test; release → deploy prod.',
      ],
      closing:
        'Code ships itself now. Next module: when deployed code still runs slowly or fails, how to read the **Spark UI**, tune, and troubleshoot. 🔬',
    },
  ],
}
