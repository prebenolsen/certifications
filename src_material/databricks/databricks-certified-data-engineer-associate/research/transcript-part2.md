# Transcript notes — part 2 (lines 108–214)

Source: `course-transcript-exampro.txt` (ExamPro / Andrew Brown), lines 108–214.

## Topics covered (in order)
- (tail of previous lab) Account-level budget alerts and usage dashboard
- Lab: upgrading from Free tier/trial to Premium subscription
- Medallion (multi-hop) architecture: bronze / silver / gold
- Control plane vs data plane (incl. serverless compute plane)
- Clusters: definition, all-purpose vs job clusters, Databricks Runtime, cluster visibility, restart vs terminate
- Compute types / compute policies (Personal Compute, Power User, Shared, Unrestricted, Legacy Shared)
- Lab: creating classic all-purpose compute (Azure quota failure, then AWS Marketplace deployment), DBU cost, auto-termination, attaching a notebook, installing a PyPI library, event log / Spark UI / metrics
- Workspace (concept)
- Lab: creating a second workspace (region, serverless + default storage vs existing cloud account)
- Notebooks (concept)
- Lab: notebooks (create, default language, serverless connect, environment panel)
- Lab: notebook run on serverless compute
- Lakeflow Jobs ("Databricks Jobs") concept
- Lab: create a single-task job, notifications, retries, manual run, schedule trigger, trigger types
- Databricks Repos (concept) and rename Repos -> Git folders
- Lab: creating a Git folder linked to a private GitHub repo (Databricks GitHub App auth)

## Knowledge inventory

### Budgets and usage dashboard (account console)
- Budgets are created in the account console; scope can be "across all workspaces" (or restricted to specific workspaces); a monthly amount (e.g., 100 USD) is set.
- Budget alert emails: multiple recipients entered **comma-separated**.
- A budget only alerts; it does not cap spend (implied — "make sure we're not going over our limit" by being notified).
- "Setup usage dashboard": choose account-level usage or single-workspace usage, pick a workspace to import into. Databricks is steering users from the fixed "consumption"/usage page to an AI/BI **dashboard** built on usage data. Instructor believes setting up the dashboard is free.

### Plans / upgrading (lab)
- Free trial credits can run out; upgrade path in account settings ("unlock account") = add a credit card -> "Welcome to Databricks Premium".
- Alternatively subscribe through a cloud provider marketplace (AWS/Azure/GCP); billing then flows through that cloud's bill.
- Signal of being on a paid plan: account console allows creating **multiple workspaces** (button enabled).

### Medallion architecture
- Also called **multi-hop architecture**; a "lakehouse architecture" — a design pattern to **logically organize data in a lakehouse** into layers named after medals (bronze, silver, gold).
- Inputs: batch and streaming data. Data quality and refinement increase at each layer, for analytics, reporting, ML.
- Diagram captions (Databricks' own): Bronze = "landing zone for raw data, no schema needed"; Silver = "define structure, enforce schema, evolve schema as needed"; Gold = "deliver continuously updated, clean data to downstream users and apps".
- **Bronze** (raw integration):
  - Raw data ingested directly from source systems in original form; often semi-structured or unclean.
  - Typically loaded via **Auto Loader** (also Kafka, or file formats).
  - Used for **archiving, reprocessing, and validation**.
  - Often includes **metadata such as ingestion timestamps**.
- **Silver** (filtered, cleaned, augmented):
  - Data transformed, filtered, standardized for analytics or modeling.
  - Data is cleaned, **deduplicated, joined**; business rules / filtering logic applied.
  - Easier to query and more performant than bronze.
  - Often consumed by analyst dashboards or ML pipelines.
- **Gold** (business-level aggregates):
  - Aggregated or modeled for consumption by business users.
  - KPI summaries, metrics for dashboards, reports, stakeholders.
  - Often has **dimension and fact tables** for BI tools; optimized for performance and clarity. "Trusted, high-performance data for business decisions."
- Key point the instructor stresses: **all three layers are persisted tables** — the data is stored three times at three levels of refinement, not merely passed through. Bronze = least refined, gold = most refined for specific use cases, silver = most flexible.

### Control plane vs data plane
- Databricks separates architecture into two planes to improve **security, scalability, isolation**. You interact via the control plane; data processing runs in the data plane (in your cloud).
- **Control plane** (managed by Databricks, in Databricks' account): web UI / web application, workspace, **job scheduling logic**, notebooks (definitions), APIs, compute orchestration (deciding what to run, not running it), **Unity Catalog**, queries and code; orchestrates workflows and configuration.
- **Data plane / classic compute plane** (runs **in your cloud account**): clusters (actual compute), Spark jobs, code execution, cloud storage — Amazon S3, Azure Data Lake Storage (ADLS), Google Cloud Storage (GCS). Executes actual data operations privately.
- Relationship: control plane = management; data plane = execution. "Control plane runs the interface; data plane runs your data."
- Claim: Databricks (the company) does not access your data — processing and storage remain in your cloud account.
- Databricks is multi-cloud: same UI on any cloud; what differs is what backs compute and where data is stored.
- Diagram also shows a **serverless compute plane**: compute managed by Databricks in Databricks' own cloud account (the "fully managed" sign-up option uses this; underlying cloud not visible to the user).
- Your cloud account: storage + compute; data is generally connected/governed through Unity Catalog.

### Clusters
- A cluster = a collection of VMs that run Spark; distributes work using **one driver and multiple workers**.
- Powers notebooks, jobs, pipelines.
- Two main types: **all-purpose** (interactive development) and **job** (automated tasks).
- Clusters can **autoscale** and **auto-terminate when idle**.
- **All-purpose cluster**: shared, always-on environment; multiple users simultaneously; used for notebooks, SQL editor (per slide), data exploration; stays running to reduce latency between commands; ideal for iterative work and testing.
- **Job cluster**: temporary, created to run automated tasks (production jobs, ETL pipelines, scheduled notebooks); provisioned and runs only during the job; **shuts down automatically when the job completes**.
- Exam-style distinction: interactive/collaborative -> all-purpose; scheduled/production/automated -> job cluster (cheaper, ephemeral).

### Databricks Runtime
- A **versioned environment** defining the core Spark engine, libraries, and ML stack used by a cluster.
- Selected when creating a cluster (e.g., version 17.1 in lab).
- Special variants exist: **ML runtime** (Databricks Runtime for Machine Learning), genomics (slide mention).
- Affects performance, compatibility, features; using the same runtime gives **reproducibility** across jobs and clusters.
- Includes Spark, Scala, Python (and libraries).

### Cluster visibility
- In the Compute (clusters) tab, not all clusters are visible to all users; visibility depends on **permissions and ownership**, workspace role, and group membership.
- Filters: all clusters, created by me, running/terminated.
- Cluster access settings (single user vs shared) also affect who sees/uses a cluster.

### Restart vs terminate
- **Restart**: resets the environment **without deleting the cluster**; clears cached state and in-memory variables; fixes broken libraries / runtime errors; keeps cluster configuration; reboots driver and workers.
- **Terminate**: fully stops the cluster, **frees resources and stops billing**; ends all active sessions and computations; used when work is done or cluster idle; must be **restarted (or recreated)** to use again. Terminated cluster config is retained.
- Slide note: "modifying the path incorrectly may break commands" (context unclear — likely about library/init paths).

### Compute types and compute policies
- All-purpose "Create compute" dropdown shows **Personal Compute, Power User Compute, Shared Compute** (plus Unrestricted, Legacy Shared Compute).
- Slide definitions:
  - **Personal compute**: single-node resource for individual use, minimal configuration; personal development, testing, small data tasks. Policy text: "use with small to medium data or libraries like pandas and scikit-learn".
  - **Shared compute**: multi-node, larger resources shared by multiple users in a workspace; scalable processing for collaborative workloads and distributed jobs.
- Key point: these are just **compute policies**. You can create custom policies.
- A compute policy constrains what users can launch: allowed node/instance types, Spark/runtime versions, number of workers (Personal: workers fixed at 0 = single node), security/access mode, instance pool ID (forbidden in Personal), cluster type, plus attached libraries and permissions (who may use the policy). Policy page also lists compute and jobs using it.
- Analogy: compute policy is like an AWS IAM policy for compute.
- **Unrestricted** = no policy limits; exposes all options (worker type, min/max workers, single node toggle, autoscaling, etc.). Personal policy hardcodes many of these.

### Creating classic compute (lab facts)
- Classic (non-serverless) all-purpose compute requires a workspace deployed on a cloud account (Azure/AWS/GCP); the instructor's serverless-only Databricks-hosted workspace couldn't create it.
- Form fields: name, policy, runtime version, **single node vs multi-node**, worker/driver node type (cloud SKUs, e.g., Azure Standard_DS3_v2; AWS i3.xlarge / rd-fleet types), **autoscaling (min/max workers)**, **"Terminate after X minutes of inactivity"** (auto-termination), **access mode** (default "Auto"), advanced: logging path, **init scripts**, tags.
- Form shows a **DBU/hour** estimate (e.g., 0.75 DBU/h for DS3_v2; 1 DBU/h for i3.xlarge). DBU cost is separate from and in addition to the cloud VM cost (VM ~0.28 USD/h on Azure shown separately).
- A **JSON view** of the compute config exists; showed `data_security_mode: "DATA_SECURITY_MODE_AUTO"`, `cluster_name`, `kind: CLASSIC_PREVIEW`, and Photon enabled (`runtime_engine: PHOTON`).
- **Photon** is on by default; instructor: "no case where you wouldn't want to use Photon" — it accelerates Spark workloads (covered on a separate slide).
- Azure failure: "VM size not available" / **quota exceeded** (regional vCPU quota; needed 4 cores, had 0 available for that family) — a cloud-provider limit, not a Databricks issue. Later retry succeeded.
- AWS Marketplace deployment: Databricks listed at "$1 per DBU" (public offer, pay-as-you-go, no upfront charge); must link/create a Databricks account; choose region; it provisions resources in your AWS account (~27 resources, e.g., VPC, S3 bucket) — illustrating the data plane living in your cloud account.
- Auto-terminated cluster: event log showed "cluster was automatically terminated after 20 minutes of inactivity". A **terminated cluster does not incur VM or DBU charges**; only running clusters cost (charged for allocated VMs + DBUs, even if idle — hence enable auto-termination).
- Compute page tabs: **Event log** (start, healthy, terminated events), **Spark UI** (Spark jobs), **Metrics** (CPU, memory utilization), **Libraries**, notebooks attached.
- **Cluster libraries**: install from PyPI, Maven, workspace, volumes (sources listed: Workspace, Volumes, PyPI, Maven, ...). Lab: `from faker import Faker` failed until installing package `faker` from PyPI on the cluster's Libraries tab; then the notebook cell worked. Instructor says installing cluster libraries "was never asked on the exam".
- Attaching a notebook to classic compute: via the compute selector dropdown at top of notebook.
- **SQL editor cannot use an all-purpose cluster** in his test — it runs on a **SQL warehouse** (e.g., "Serverless Starter Warehouse").
- **Databricks Connect** mentioned: lets an IDE like VS Code run code on a Databricks cluster.

### Workspace (concept)
- Workspace = where users interact with the Databricks web app; central UI environment for data engineers to build, test, manage pipelines and collaborate.
- Contains clusters (compute), notebooks, jobs, repos (Git folders).
- Use cases: developing and running ETL pipelines, data exploration / ad hoc analysis, scheduling production jobs, collaborating on version-controlled code.
- Notebooks are Jupyter-like but not Jupyter.

### Creating multiple workspaces (lab)
- Account console (top-right workspace menu -> **Manage account**) -> **Workspaces** -> Create workspace.
- Set name and **region** (e.g., Tokyo). Reasons for multiple workspaces: environment separation (prod vs dev), regional workloads / **data sovereignty**.
- Two storage/compute options when creating: **use an existing cloud account** (link) or **use serverless compute with default storage**.
- Workspace details show region, status, **metastore** assignment, pricing tier (Premium), credential (e.g., "serverless only").
- Workspaces themselves don't cost money; compute does. Switch between workspaces via the workspace dropdown.

### Notebooks (concept + lab)
- Combine code, documentation (Markdown), and visualizations interactively.
- Languages: **Python, SQL, Scala, R** (instructor unsure about R; it is supported). Default language set per notebook; can change.
- Output as tables and charts; Markdown cells.
- Ideal for ETL workflows, experiments, analysis.
- **Git integration** for version control.
- Multi-language support enables end-to-end workflows.
- Lab: create via Workspace -> Create -> Notebook (or "+ New"); rename at top; run with Shift+Enter (runs cell, creates new cell); interrupt running cells; compute selector "Connect" -> serverless (took ~30s to connect).
- **Environment side panel** (serverless): environment version (message "Environment 3 is now the default"), memory, accelerator, dependencies (add pip dependencies for serverless notebooks).
- Notebook has a **Schedule** button to create a job from the notebook.
- Tip: put imports in a separate cell.
- Code can also be developed locally in VS Code with the Databricks extension.

### Jobs (Lakeflow Jobs; called "Databricks Jobs" in the course)
- Automate and schedule workloads: notebooks, scripts (and pipelines, etc.).
- Multi-task orchestration with **dependencies** (DAG of tasks).
- Can run on **job clusters, all-purpose clusters** (and serverless).
- Triggered **manually, on a schedule (cron), or via API**; also file arrival / continuous triggers (lab).
- Supports **retry policies** and **email alerts on failure**.
- Tracks job run statuses and execution history.

### Job creation (lab)
- UI: **Jobs & Pipelines** -> Create job.
- Task types include Notebook, Python script, etc. Selected a notebook from the workspace; compute = Serverless.
- Task **parameters** can be added.
- **Notifications**: per task/job on Start, Success, Failure (and others); destinations: **email, Microsoft Teams, Slack, webhook, etc.** Non-email destinations require an admin to configure **system notification destinations** (Settings -> notification destinations). Instructor: notifications may appear on the exam.
- **Retries**: number of retry attempts, wait between retries (default: no retries).
- **Metric thresholds** (duration / streaming backlog warnings) — instructor didn't explain.
- "Run now" for manual run; a run page shows output (hello world) and status; "Repair run" re-runs failed tasks (nothing to repair here).
- Started-email received: "job was started manually".
- Serverless job took ~6–7 min (waiting for compute); instructor says warm dedicated compute would be faster.
- **Trigger types**: **Scheduled**, **File arrival**, **Continuous** (plus manual). Continuous = keeps running repeatedly.
- Schedule UI has **Simple** and **Advanced (cron)** modes; time zone selectable (default UTC). Scheduled run executed as expected.
- Jobs list shows the schedule/trigger and recent runs; run history shows start time and duration.
- Trigger can be **Active or Paused**.
- Lab observation: a job can only have **one trigger** at a time (he couldn't add a second).
- Adding more tasks with dependencies turns the job into a multi-task workflow ("basically a pipeline").

### Repos / Git folders
- Databricks Repos integrate Git for version control directly in the workspace.
- Supported providers: GitHub, GitLab, Azure DevOps, Bitbucket (plus others).
- Syncs notebooks and scripts and tracks changes.
- Git ops in UI: **clone, commit, push, pull**; view diffs, commit history; resolve conflicts; work with multiple branches (create/switch).
- Supports CI/CD workflows.
- **Renamed: Repos -> Git folders.** Exam guide (at recording time) still says "Repos". When you hear Repos, think Git folders.

### Creating a Git folder (lab)
- Create via Workspace -> Create -> **Git folder** (also under "+ New / More").
- Inputs: Git repository URL (**HTTPS** clone URL), provider (GitHub, etc.), folder name, optional **sparse checkout mode** (clone only specific subdirectories).
- Authentication for private repos: GitHub "simple setup in a few clicks" = link GitHub account via the **Databricks GitHub App** (OAuth). Alternative is a personal access token (not shown).
- Error: "GitHub account does not have access" for an org-owned repo -> the **Databricks GitHub App must be installed** on that org/repo (requires the repo/org admin). After installing the app on the repo, clone succeeded and files appeared.

## Lab-derived facts
- Classic compute requires a cloud-deployed workspace; a Databricks-hosted serverless-only workspace exposes only serverless compute and SQL warehouses.
- DBU/hour figure shown on the create-compute form is the Databricks charge; the VM cost is billed separately by the cloud provider (VM ~0.28 USD/h vs 0.75 DBU/h for DS3_v2).
- AWS Marketplace public offer priced at "$1 per DBU" (rate depends on SKU/tier/workload).
- Cloud quota errors (vCPU family quota) block cluster creation — a cloud-provider limit.
- Auto-termination works (20 min idle -> terminated). Terminated clusters cost nothing; their config persists and they can be restarted.
- Idle but running clusters still cost (VMs + DBUs).
- Cluster-installed PyPI libraries become available to attached notebooks.
- SQL editor runs on SQL warehouses, not all-purpose clusters; notebooks can attach to all-purpose clusters or serverless.
- Serverless notebook connect ~30 s; serverless job runs in his test took ~6–7 min each.
- Jobs: one trigger at a time; triggers can be paused; schedule time zone selectable; email notification fires on start/success when configured.
- Git folder creation fails for org repos until the Databricks GitHub App is installed on the org/repo.
- New workspaces can be created in other regions; workspace has a metastore assignment.

## Suspect or possibly outdated claims
- **"Databricks Jobs" / "Repos"**: current names are **Lakeflow Jobs** (formerly Workflows/Databricks Jobs) and **Git folders** (formerly Repos). The instructor flags Repos -> Git folders himself.
- **"Unity Catalog in the control plane"**: Unity Catalog metadata/governance services run in the control plane, but the data stays in customer storage — fine, but learners should not conclude UC stores data in the control plane.
- **"Databricks can't access your data"**: oversimplified; with serverless compute, processing happens in Databricks' serverless compute plane (in Databricks' account), with security isolation. Classic compute plane is in the customer account.
- **Control plane / data plane terminology**: Databricks now says "classic compute plane" and "serverless compute plane" rather than "data plane"; older term still on exams.
- **All-purpose cluster used for SQL editor** (slide) contradicts his lab finding: SQL editor uses SQL warehouses.
- **"Personal compute = single node; Shared = multi-node"** and "two/three options": these are default **compute policies**, which he corrects himself. "Shared"/"Legacy Shared" policies relate to access modes; access modes are now "Standard" (formerly Shared) and "Dedicated" (formerly Single user), with "Auto" option.
- **"No case where you wouldn't want Photon"**: overstated — Photon increases DBU rate and doesn't accelerate all workloads (e.g., Python UDF-heavy code).
- **"Only one trigger per job"**: correct for current UI as observed, but not authoritative.
- **"File arrival trigger is for file archival"**: he misread; **file arrival triggers** start a job when new files land in a Unity Catalog volume/external location — exactly what he wanted.
- **Notebook languages**: R is supported (Python, SQL, Scala, R).
- **Runtime genomics variant**: Databricks Runtime for Genomics is deprecated/retired; ML runtime remains.
- **Job clusters "cheaper"**: implied; correct (jobs compute DBU rate lower than all-purpose).
- **Restart "clears cache variables"** fine; the "modifying the path incorrectly may break commands" note is unexplained/unclear.
- **"Workspaces don't cost money"**: workspace itself has no charge, but cloud resources it creates (e.g., NAT gateway, storage in customer account) can incur cloud costs.
- **Pricing**: "$1 per DBU" and "0.75 DBU" figures are lab-specific, not exam facts.
