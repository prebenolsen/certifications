import type { Lesson } from '@/types/content'

/**
 * Lesson: diagnosing classic compute problems — startup failures (cloud
 * quota/capacity, init scripts, policies, Spark startup), library installs and
 * conflicts, restart vs terminate, and driver vs executor out-of-memory.
 * Maps to exam Section 6 (diagnose cluster startup failures, library
 * conflicts, and out-of-memory issues).
 */
export const clusterTroubleshootingLesson: Lesson = {
  id: 'cluster-troubleshooting',
  title: 'Cluster triage: startup, libraries & OOM',
  summary:
    'Where compute records what went wrong, the usual reasons a cluster won’t start, how libraries are installed and why they conflict, and driver vs executor out-of-memory.',
  status: 'complete',
  cards: [
    {
      id: 'hook',
      type: 'scenario',
      eyebrow: 'Why this matters',
      title: 'Three tickets, one morning',
      body: '09:02: “my cluster has been *Pending* for 20 minutes and then terminated.” 09:15: “pandas broke after I installed a package yesterday.” 09:31: “the job died with `java.lang.OutOfMemoryError`.”\n\nThree failures, three diagnosis paths, and none is fixed by “turn it off and on again”. This lesson is the triage guide for classic compute. Serverless removes most of the first two: Databricks provisions the machines, and there are no compute-scoped libraries or init scripts. Out-of-memory applies everywhere.',
      atWork:
        'Cluster triage is the unofficial exam of every data engineering on-call rotation.',
    },
    {
      id: 'concept-where-to-look',
      type: 'concept',
      title: 'Where compute records what went wrong',
      body: 'A classic compute resource’s page has tabs that each answer one kind of question:\n\n• **Event log**: the lifecycle (creating, starting, running, resizing, restarting, terminating), each with a timestamp. Terminations carry a **reason code** such as `Reason: CLOUD_PROVIDER_LAUNCH_FAILURE`. Start here when compute won’t start or dies.\n• **Driver logs**: the driver’s stdout, stderr and log4j output: your `print`s, stack traces, OOM messages.\n• **Metrics**: CPU, memory and network use over time, per node.\n• **Libraries**: each installed library and its status (installed, pending, failed).\n• **Spark UI**: jobs, stages and tasks, for performance.',
      takeaways: [
        'Won’t start / died → **Event log** (reason code).',
        'Code error / OOM → **Driver logs**.',
        'Package problem → **Libraries** tab status.',
      ],
    },
    {
      id: 'concept-startup',
      type: 'concept',
      title: 'Won’t start: usually the cloud, rarely Databricks',
      body: 'Classic compute runs on VMs in your own cloud account, so most launch failures are cloud limits. The event log’s termination code names the cause:\n\n• **Quota and capacity**: `CLOUD_PROVIDER_LAUNCH_FAILURE`, `AWS_RESOURCE_QUOTA_EXCEEDED`, `AWS_INSUFFICIENT_INSTANCE_CAPACITY_FAILURE`, a subnet out of IP addresses. The account hit a vCPU quota, or the region has no capacity for that instance type.\n• **Init scripts**: `INIT_SCRIPT_FAILURE`, `GLOBAL_INIT_SCRIPT_FAILURE`.\n• **Network**: `NETWORK_CONFIGURATION_FAILURE`, `INSTANCE_UNREACHABLE`, bootstrap timeouts.\n• **Spark itself**: `SPARK_STARTUP_FAILURE`, the driver not coming up, often from a bad Spark config or init script.\n• **Runtime**: `EOS_SPARK_IMAGE`, a Databricks Runtime past end of support.',
      takeaways: [
        'Read the termination **reason code** in the event log first.',
        'Quota/capacity → other instance type/region, or a quota increase.',
      ],
    },
    {
      id: 'scenario-quota',
      type: 'scenario',
      title: 'A quota you didn’t know you had',
      body: 'On Azure, an engineer creates a 4-worker cluster of `Standard_DS3_v2` VMs. The cluster fails to launch. The event log says the request would exceed the subscription’s **regional vCPU quota for the DSv2 family**: 4 more cores were needed, and 0 were available for that family.\n\nNothing is wrong with Databricks or the configuration. Cloud providers cap vCPUs per **region and VM family**, often low on new subscriptions. Options: request a quota increase, choose an instance type from a family with free quota, or use a region with capacity. Retrying the same request fails the same way.',
      atWork:
        'Quota errors look alarming and are entirely a cloud-account matter. AWS reports the equivalent as `AWS_RESOURCE_QUOTA_EXCEEDED`.',
    },
    {
      id: 'concept-init-scripts',
      type: 'concept',
      title: 'Init scripts: startup code that can block startup',
      body: 'An **init script** is a shell script that runs on **every node** of a classic compute resource during startup, before Spark starts. Typical uses: installing OS packages, setting environment variables, configuring agents. **Compute-scoped** scripts belong to one compute; **global** init scripts, set by admins, run on every compute in the workspace.\n\nIf a script exits non-zero on **any** node, the launch fails with `INIT_SCRIPT_FAILURE`. The event log shows `INIT_SCRIPTS_STARTED` and `INIT_SCRIPTS_FINISHED`. The script’s own output is in the init script logs, under `<log-delivery-path>/<cluster-id>/init_scripts` when compute log delivery is configured.\n\nStore scripts as **workspace files** or in **Unity Catalog volumes**. Serverless compute does not run init scripts.',
      takeaways: [
        'An init script runs on every node at startup; non-zero exit = launch fails.',
        'Event log for the failure, init script logs for the reason.',
      ],
    },
    {
      id: 'concept-policy-block',
      type: 'concept',
      title: 'Blocked before it starts: policies and pools',
      body: 'A **compute policy** is an admin-defined set of rules that limits what users can create: allowed instance types, worker counts, runtime versions, auto-termination, access mode. Users without unrestricted creation rights must pick a policy. A configuration outside the policy (a forbidden instance type, too many workers) is **rejected at creation or edit**, before anything launches. Choose an allowed value or request a different policy; retrying does nothing.\n\nSlow starts are a different problem: provisioning VMs takes minutes. An **instance pool** keeps idle VMs ready, so compute drawing from it starts and autoscales faster. Idle pool VMs cost no DBUs, though the cloud still bills them. Where the workload allows, Databricks recommends serverless, which starts in seconds.',
      takeaways: [
        'Policy violation → rejected up front; change the config or the policy.',
        'Slow startup → instance pool, or serverless.',
      ],
    },
    {
      id: 'mcq-startup',
      type: 'mcq',
      question:
        'A new all-purpose cluster stays in Pending and then terminates. The event log shows `Reason: AWS_RESOURCE_QUOTA_EXCEEDED`. Which action is most likely to fix it?',
      options: [
        { id: 'a', text: 'Restart the cluster until AWS frees up resources.' },
        { id: 'b', text: 'Request a quota increase from AWS, or choose an instance type in a family with available quota.' },
        { id: 'c', text: 'Install the missing libraries on the cluster’s Libraries tab.' },
        { id: 'd', text: 'Raise `spark.driver.memory` in the cluster’s Spark config.' },
      ],
      correct: ['b'],
      optionFeedback: {
        a: 'A quota is a fixed limit on the account. Repeating the same request hits the same limit.',
        b: 'The cloud account’s quota for that resource is exhausted. Raise it, or request instances that fit under a quota with room.',
        c: 'Libraries install after the cluster is running; they cannot cause a launch failure.',
        d: 'Spark configs apply once VMs exist. The VMs were never granted.',
      },
      explanation:
        'Classic compute launches VMs in the customer’s cloud account, so it is subject to that account’s quotas. A quota or capacity termination code in the compute **event log**, such as `AWS_RESOURCE_QUOTA_EXCEEDED` or a regional vCPU-family quota on Azure, is resolved on the cloud side. The options are a quota increase, a different instance family, or another region.',
      examObjective: 'Diagnose cluster startup failures, library conflicts, and out-of-memory issues.',
    },
    {
      id: 'concept-libraries',
      type: 'concept',
      title: 'Two scopes for a library',
      body: 'A **library** is third-party or custom code (a PyPI package, a JAR, a wheel) added on top of the packages the Databricks Runtime ships.\n\n• **Compute-scoped**: installed from the compute’s **Libraries** tab. Available to **every** notebook and job on that compute, and reinstalled at each start.\n• **Notebook-scoped**: `%pip install` in a notebook. Applies to **that notebook’s Python session only**, and is gone when the session ends. JARs cannot be notebook-scoped.\n\nThe runtime pins hundreds of package versions. Installing your own version can replace one that another package depends on, and the error shows up elsewhere: “pandas broke” because a dependency was upgraded underneath it. Notebook scope contains that damage.',
      takeaways: [
        '`%pip install` = this notebook only; Libraries tab = everyone on the compute.',
        'Pin versions; unpinned installs drift.',
        '“X broke after an install” → suspect a transitive upgrade.',
      ],
    },
    {
      id: 'concept-library-sources',
      type: 'concept',
      title: 'Where compute libraries come from',
      body: 'A compute-scoped library can be installed from **PyPI**, **Maven** (Java/Scala), **CRAN** (R), **workspace files**, **Unity Catalog volumes**, or cloud object storage. For your own wheels and JARs, Databricks recommends **workspace files** or **volumes**.\n\nTwo legacy patterns to recognize as wrong today:\n\n• storing library files in the **DBFS root**: deprecated, and disabled by default from Databricks Runtime 15.1;\n• the old *workspace library* object: deprecated (workspace *files* are fine).\n\nA library that fails to install does not stop the compute. The library’s status shows **failed** on the Libraries tab, and imports fail. **Serverless** has no compute-scoped libraries: use `%pip` or the notebook’s **environment** panel.',
      takeaways: [
        'Sources: PyPI, Maven, CRAN, workspace files, volumes, cloud storage.',
        'DBFS-root libraries: deprecated.',
        'Serverless → `%pip` or environment, no Libraries tab.',
      ],
    },
    {
      id: 'example-pip',
      type: 'example',
      title: 'Notebook-scoped install, done properly',
      intro: 'At the top of the notebook:',
      code: {
        language: 'python',
        content:
          '%pip install pandas==2.2.2 openpyxl==3.1.5\n# or from a pinned requirements file (DBR 15.0+):\n# %pip install -r /Workspace/Shared/etl/requirements.txt\n\n# Next cell: restart Python so the new versions are what gets imported\ndbutils.library.restartPython()',
      },
      explanation:
        '`%pip` does **not** restart the Python process. An already imported older version stays loaded until `dbutils.library.restartPython()`. The restart wipes Python variables, so installs go in the **first** cells.',
    },
    {
      id: 'tf-restartpython',
      type: 'truefalse',
      statement:
        'After `%pip install somepkg==2.0` in a notebook, the new version is always picked up immediately, because `%pip` restarts the Python process automatically.',
      answer: false,
      explanation:
        '`%pip` commands do not automatically restart Python. If the package (or a dependency) was already imported, the old version stays in memory until `dbutils.library.restartPython()` is called. Restarting clears Python state, so installs belong at the top of the notebook.',
    },
    {
      id: 'concept-conflicts',
      type: 'concept',
      title: 'Diagnosing a library conflict',
      body: 'When an import fails or the wrong version loads, work out **which copy wins**. Python resolves imports in this order:\n\n1. the current directory of a **Git folder** (a local `utils.py` beats an installed `utils`)\n2. **notebook-scoped** libraries\n3. **compute-scoped** libraries\n4. libraries built into the **Databricks Runtime**\n\nThen check what was installed: `%pip list` (or `pkg.__version__`), and the Libraries tab for failed installs. Typical fixes: pin the version you need, and restart Python after installing. Test before upgrading the runtime, since each runtime version changes the built-in baseline.',
      takeaways: [
        'Git folder > notebook-scoped > compute-scoped > runtime.',
        'Check versions, pin, restart Python.',
      ],
    },
    {
      id: 'concept-restart-terminate',
      type: 'concept',
      title: 'Restart vs terminate',
      body: '**Restart** stops and starts the compute with the same configuration. Driver and workers come back clean: **all state is lost**, including Python variables, temporary views, the Spark cache, and notebook-scoped libraries. Compute-scoped libraries reinstall. Restart fixes a wedged driver or a broken environment, and some configuration edits need a restart to take effect.\n\n**Terminate** stops the compute and releases the VMs, so **billing stops** (no DBUs, no VM cost). The configuration is kept, and the compute can be started again. Terminated compute is **permanently deleted 30 days** after termination unless an admin pins it.',
      takeaways: [
        'Restart = same compute, all in-memory state cleared.',
        'Terminate = stop paying; config kept; deleted after 30 days unless pinned.',
      ],
    },
    {
      id: 'diagram-triage',
      type: 'diagram',
      title: 'The triage map',
      spec: {
        kind: 'flow',
        steps: [
          { label: 'Won’t start', sublabel: 'event log reason: quota? init script? policy?', tone: 'warn' },
          { label: 'Import errors', sublabel: 'Libraries tab, %pip list → pin, restart Python', tone: 'accent' },
          { label: 'OOM', sublabel: 'driver (collect?) vs executor (skew, partitions?)', tone: 'bad' },
        ],
        arrows: ['then', 'then'],
      },
      caption: 'Three symptoms, three first places to look.',
    },
    {
      id: 'concept-oom',
      type: 'concept',
      title: 'Out of memory: driver or executor? It matters.',
      body: 'The stack trace or driver log says which process died. Driver OOM and executor OOM are different problems.\n\n• **Driver OOM**: the code pulled data *to* the driver. Typical causes are `collect()`, `toPandas()` on millions of rows, broadcasting a large table, or huge results sent to `display`. Fix the pattern: aggregate or limit in Spark first, and write results to a table instead of collecting them.\n• **Executor OOM**, often shown as “executor lost” or a container killed for exceeding memory: the distributed work doesn’t fit. Partitions are too large (too few of them), skew concentrates data in one task, or too much is cached. Fix partitions and skew first; a memory-optimized instance type is the last resort.',
      takeaways: [
        'Driver OOM → `collect()` / `toPandas()` / oversized broadcast.',
        'Executor OOM → partitions, skew, caching before instance size.',
      ],
    },
    {
      id: 'mistake-bigger',
      type: 'mistake',
      title: 'The memory reflex',
      myth: '“OutOfMemoryError means we need instances with more memory.”',
      reality:
        'Often the existing instance would have done. A `collect()` on a billion rows will exhaust *any* driver, and a skewed join puts one partition on one executor **whatever the executor’s size**. Doubling memory doubles cost and usually only delays the same crash. First find whether the driver or an executor ran out, and why that process held so much data.',
    },
    {
      id: 'mcq-oom',
      type: 'mcq',
      question:
        'A notebook aggregates a large DataFrame, then calls `.toPandas()` to hand the result to a plotting library, and the cluster fails with a driver OutOfMemoryError. The aggregation output is ~200 GB. What is the right fix?',
      options: [
        { id: 'a', text: 'Rework the flow so the 200 GB never reaches the driver: aggregate or sample further in Spark and convert only a small result to pandas.' },
        { id: 'b', text: 'Switch to a driver instance with 256 GB of RAM.' },
        { id: 'c', text: 'Increase spark.executor.memory.' },
        { id: 'd', text: 'Add retries to the job so it eventually succeeds.' },
      ],
      correct: ['a'],
      optionFeedback: {
        a: '`toPandas()` materializes everything on the driver. Keep big data distributed; convert only small final results.',
        b: 'Even if the result barely fits today, next month’s data won’t. The pattern is the bug.',
        c: 'The executors are fine; the driver is what died.',
        d: 'A deterministic OOM fails identically on every retry.',
      },
      explanation:
        '`toPandas()` and `collect()` copy every row of a DataFrame onto the **driver**, a single machine. The fix for a driver OutOfMemoryError after either call is to keep the data distributed and convert only small results. Aggregate, filter or sample in Spark, or write to a table. A bigger driver is not the fix.',
      examObjective: 'Diagnose cluster startup failures, library conflicts, and out-of-memory issues.',
    },
    {
      id: 'mcq-library',
      type: 'mcq',
      question:
        'In a notebook on classic compute, a data engineer imports pandas, notices a bug, then runs `%pip install pandas==2.2.2` in a later cell. `pandas.__version__` still reports the runtime’s older version. What should they do?',
      options: [
        { id: 'a', text: 'Run `dbutils.library.restartPython()` after the install (and move the install to the top of the notebook).' },
        { id: 'b', text: 'Terminate the compute and recreate it from scratch.' },
        { id: 'c', text: 'Install pandas again from the compute’s Libraries tab so it overrides the notebook install.' },
        { id: 'd', text: 'Run `CLEAR CACHE`.' },
      ],
      correct: ['a'],
      optionFeedback: {
        a: '`%pip` doesn’t restart Python, so the already imported old version stays loaded. Restarting Python makes the new version importable.',
        b: 'Recreating the compute is far heavier than needed, and the notebook-scoped install would be lost with the session anyway.',
        c: 'Compute-scoped libraries rank *below* notebook-scoped ones, and affect everyone on the compute.',
        d: '`CLEAR CACHE` clears the Spark cache of tables and views; it has nothing to do with Python packages.',
      },
      explanation:
        'Notebook-scoped `%pip` installs do not restart the Python process, so a module imported earlier stays loaded at its old version. `dbutils.library.restartPython()` restarts the process and clears Python state; imports then use the newly installed version. Installs in the first cells avoid the problem.',
      examObjective: 'Diagnose cluster startup failures, library conflicts, and out-of-memory issues.',
    },
    {
      id: 'flash-scoped',
      type: 'flashcard',
      front: 'You need a specific package version for one analysis without affecting teammates on the shared compute. What do you run?',
      back: 'A **notebook-scoped** install, `%pip install pkg==1.2.3`, then `dbutils.library.restartPython()`. The install applies to your notebook session only.',
    },
    {
      id: 'recap',
      type: 'recap',
      title: 'You are now the calm person on call',
      points: [
        'Event log = lifecycle and termination reason; driver logs = errors; Libraries tab = install status.',
        'Startup failures: cloud quota/capacity, init scripts, network, bad Spark config, end-of-support runtime.',
        'Policy violations are rejected up front; pools and serverless fix slow starts.',
        '`%pip` = notebook-scoped; then `dbutils.library.restartPython()`. DBFS-root libraries are deprecated.',
        'Import order: Git folder > notebook-scoped > compute-scoped > runtime.',
        'Restart clears all state; terminate stops billing and keeps the config.',
        'Driver OOM = data pulled to the driver; executor OOM = partitions/skew. Bigger hardware last.',
      ],
      closing: 'The platform is fast and running. The final module locks it down: **governance and security** with Unity Catalog.',
    },
  ],
}
