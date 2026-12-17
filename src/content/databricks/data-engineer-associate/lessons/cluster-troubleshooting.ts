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
  title: 'Cluster troubleshooting: startup, libraries & out-of-memory errors',
  summary:
    'Where a cluster records what went wrong, the usual reasons a cluster won’t start, how libraries are installed and why they conflict, and how driver and executor out-of-memory errors differ.',
  status: 'complete',
  cards: [
    {
      id: 'hook',
      type: 'scenario',
      eyebrow: 'Why this matters',
      title: 'Three cluster problems in one morning',
      body: 'A data engineer on call receives three messages in one morning:\n\n• “My cluster was *Pending* for 20 minutes and then terminated.”\n• “pandas stopped working after I installed a package yesterday.”\n• “The job died with `java.lang.OutOfMemoryError`.”\n\nEach problem has its own first place to look and its own fix. This lesson covers all three for classic compute.\n\nOn serverless compute, Databricks provisions the machines, so most startup problems disappear. Library conflicts and out-of-memory errors can still happen on serverless.',
      atWork: 'A cluster problem can stop a production job. Knowing which log to open first saves time.',
    },
    {
      id: 'concept-where-to-look',
      type: 'concept',
      title: 'Where a cluster records what went wrong',
      body: 'The page of a classic compute resource has tabs that each answer a different question:\n\n• **Event log**: when the compute was created, started, resized, restarted or terminated. A termination has a **reason code**, such as `Reason: CLOUD_PROVIDER_LAUNCH_FAILURE`. (A Lakeflow pipeline’s event log is a separate record.)\n• **Driver logs**: what the driver wrote while running, including `print` output, stack traces, out-of-memory errors and Spark’s own log messages.\n• **Metrics**: CPU, memory and network use over time.\n• **Libraries**: each library added to the compute, and whether its installation succeeded.\n• **Spark UI**: jobs, stages and tasks, for performance problems.',
      takeaways: [
        'If compute won’t start or stops unexpectedly, read the reason code in the **event log**.',
        'If code fails or runs out of memory, read the **driver logs**.',
        'If a package is missing, check its status on the **Libraries** tab.',
      ],
    },
    {
      id: 'concept-startup',
      type: 'concept',
      title: 'Startup failures: most causes are in the cloud account',
      body: 'Classic compute runs on virtual machines (VMs) in your own cloud account, so many startup failures come from limits or settings in that account. The reason code in the event log names the cause. The `AWS_` codes have counterparts on Azure and Google Cloud.\n\n• **Quota**: `AWS_RESOURCE_QUOTA_EXCEEDED`. The account has reached its limit for that kind of VM.\n• **Capacity**: `AWS_INSUFFICIENT_INSTANCE_CAPACITY_FAILURE`. The availability zone has too few free VMs of that type.\n• **Other cloud errors**: `CLOUD_PROVIDER_LAUNCH_FAILURE`.\n• **Network**: `NETWORK_CONFIGURATION_FAILURE` or `INSTANCE_UNREACHABLE`.\n• **Init scripts**: `INIT_SCRIPT_FAILURE`. A startup script failed.\n• **Spark**: `SPARK_STARTUP_FAILURE`. The driver did not start in time, often because of a bad Spark config or init script.\n• **Runtime**: `EOS_SPARK_IMAGE`. The Databricks Runtime version has reached end of support.',
      takeaways: [
        'Read the **reason code** in the event log first.',
        'For a quota error, request a higher quota or use an instance type that has quota left.',
        'For a capacity error, use another instance type, availability zone or region.',
      ],
    },
    {
      id: 'scenario-quota',
      type: 'scenario',
      title: 'A cluster that exceeds the cloud account’s vCPU quota',
      body: 'On Azure, an engineer creates a cluster with one driver and 4 workers. All five VMs are of type `Standard_DS3_v2`, which has 4 vCPUs, so the cluster needs 20 vCPUs. The cluster fails to launch. The event log says that the request exceeds the subscription’s **quota for the DSv2 family in that region**, which is 10 vCPUs.\n\nCloud providers limit the number of vCPUs per **region and VM family**, and the limit is often low on new subscriptions. Databricks cannot launch more VMs than the subscription allows.\n\nThe engineer can request a higher quota, choose an instance type from a family with enough quota left, or use a region with enough quota. Retrying the same request fails the same way.',
      atWork: 'A quota increase is requested from the cloud provider, not from Databricks. On AWS, the event log reports this problem as `AWS_RESOURCE_QUOTA_EXCEEDED`.',
    },
    {
      id: 'concept-init-scripts',
      type: 'concept',
      title: 'Init scripts: a failing script stops the launch',
      body: 'An **init script** is a shell script that runs on **every node** of a classic compute resource during startup, before Spark starts. Typical uses are installing operating system packages and setting up monitoring agents.\n\n• **Compute-scoped** init scripts belong to one compute resource. Databricks recommends this kind.\n• **Global** init scripts, set by workspace admins, run on all compute in the workspace that uses dedicated or no-isolation access mode.\n\nIf a script returns a non-zero exit code, the launch fails with `INIT_SCRIPT_FAILURE` (or `GLOBAL_INIT_SCRIPT_FAILURE`). The script’s own output is in the init script logs. With log delivery configured, those logs are copied to `<log-delivery-path>/<cluster-id>/init_scripts`.\n\nStore init scripts in **Unity Catalog volumes**, or as **workspace files** on compute without Unity Catalog. Serverless compute does not run init scripts.',
      takeaways: [
        'An init script runs on every node at startup. A non-zero exit code makes the launch fail.',
        'The event log shows that the script failed. The init script logs show why.',
      ],
    },
    {
      id: 'concept-policy-block',
      type: 'concept',
      title: 'Compute policies reject a configuration before launch',
      body: 'A **compute policy** (Module 1) limits the compute that users can create, for example which instance types they may choose and how many workers.\n\nA configuration that breaks the policy, such as a forbidden instance type, is **rejected when you create or edit the compute**. No VM is requested, so there is no reason code in the event log. Choose a value that the policy allows, or ask an admin for a different policy.',
      takeaways: [
        'A configuration that breaks a policy is rejected before launch. Change the configuration or the policy.',
      ],
    },
    {
      id: 'concept-slow-start',
      type: 'concept',
      title: 'Slow startup: instance pools and serverless compute',
      body: 'Classic compute that starts after several minutes has not failed. The cloud provider needs that time to create the VMs. Two options shorten the wait:\n\n• **Serverless compute** starts in seconds. Databricks recommends serverless where the workload can run on it.\n• An **instance pool** (Module 1) keeps idle VMs ready, so classic compute that uses the pool starts and autoscales faster. Idle VMs in the pool cost no DBUs, but the cloud provider still bills them.',
      takeaways: [
        'If startup is slow, use serverless compute or an instance pool.',
      ],
    },
    {
      id: 'mcq-startup',
      type: 'mcq',
      question: 'A new all-purpose cluster stays in Pending and then terminates. The event log shows `Reason: AWS_RESOURCE_QUOTA_EXCEEDED`. Which action is most likely to fix the problem?',
      options: [
        { id: 'a', text: 'Restart the cluster until AWS frees up resources.' },
        { id: 'b', text: 'Request a quota increase from AWS, or use an instance type with quota left.' },
        { id: 'c', text: 'Install the missing libraries on the cluster’s Libraries tab.' },
        { id: 'd', text: 'Raise `spark.driver.memory` in the cluster’s Spark config.' },
      ],
      correct: ['b'],
      optionFeedback: {
        a: 'A quota is a fixed limit on the account. Restarting sends the same request and reaches the same limit.',
        b: 'The AWS account has reached its quota for this kind of VM. The quota must be raised, or the cluster must use VMs that fit within another quota.',
        c: 'Libraries are installed after the cluster has started, so a missing library cannot prevent the launch.',
        d: 'A Spark config takes effect only after the VMs exist. Here, AWS refused to create the VMs.',
      },
      explanation: 'Classic compute launches VMs in the customer’s cloud account, so the launch is limited by that account’s quotas. The reason code `AWS_RESOURCE_QUOTA_EXCEEDED` in the compute **event log** means that the request exceeds a quota. The fix is on the cloud side: request a quota increase, use an instance type with quota left, or use another region.',
      examObjective: 'Diagnose cluster startup failures, library conflicts, and out-of-memory issues.',
    },
    {
      id: 'concept-libraries',
      type: 'concept',
      title: 'Compute-scoped and notebook-scoped libraries',
      body: 'A **library** is third-party or custom code (a PyPI package, a JAR, a wheel) that you add to the packages already in the Databricks Runtime.\n\n• **Compute-scoped** libraries are installed from the compute’s **Libraries** tab. **Every** notebook and job on that compute can use them. They are reinstalled each time the compute starts.\n• **Notebook-scoped** libraries are installed with `%pip install` in a notebook. Only **that notebook’s session** can use them, and they are gone when the session ends. JARs cannot be notebook-scoped.\n\nEach Databricks Runtime version includes fixed versions of many packages. Installing one package can also change the version of packages it depends on. If pandas needs the old version of such a package, pandas stops working. A notebook-scoped install limits the conflict to one notebook.',
      takeaways: [
        '`%pip install` affects one notebook. The Libraries tab affects everyone on the compute.',
        'Pin exact versions (`pandas==2.2.2`), so that every install gives the same version.',
        'If a package breaks after an install, check whether the install changed one of its dependencies.',
      ],
    },
    {
      id: 'concept-library-sources',
      type: 'concept',
      title: 'Where to install compute-scoped libraries from',
      body: 'A compute-scoped library can come from **PyPI** (Python), **Maven** (Java and Scala), **CRAN** (R), **workspace files**, **Unity Catalog volumes** or cloud object storage. Databricks recommends storing your own wheels and JARs in workspace files or volumes.\n\nTwo older methods are deprecated:\n\n• Storing library files in the **DBFS root**. This method is disabled by default from Databricks Runtime 15.1.\n• *Workspace libraries*, an old object type. Workspace *files* are still supported.\n\nIf a library fails to install, the compute still starts. The Libraries tab shows the status **failed**, and code that imports the library fails.\n\n**Serverless** compute has no compute-scoped libraries. Use `%pip` or the notebook’s **Environment** panel instead.',
      takeaways: [
        'Sources: PyPI, Maven, CRAN, workspace files, volumes and cloud object storage.',
        'Storing libraries in the DBFS root is deprecated.',
        'On serverless, use `%pip` or the Environment panel.',
      ],
    },
    {
      id: 'example-pip',
      type: 'example',
      title: 'Installing a notebook-scoped library',
      intro: 'At the top of the notebook:',
      code: {
        language: 'python',
        content:
          '%pip install pandas==2.2.2 openpyxl==3.1.5\n# or from a pinned requirements file (Databricks Runtime 15.0 and above):\n# %pip install -r /Workspace/Shared/etl/requirements.txt\n\n# Next cell: restart Python so the new versions are what gets imported\ndbutils.library.restartPython()',
      },
      explanation: '`%pip` does **not** restart the Python process. If an older version of the package was already imported, Python keeps using the older version until `dbutils.library.restartPython()` runs. The restart deletes all Python variables, so put installs in the **first** cells of the notebook.',
    },
    {
      id: 'tf-restartpython',
      type: 'truefalse',
      statement:
        'After `%pip install somepkg==2.0` in a notebook, the new version is always picked up immediately, because `%pip` restarts the Python process automatically.',
      answer: false,
      explanation: '`%pip` does not restart the Python process automatically. If the package, or one of its dependencies, was already imported, the old version stays in memory until `dbutils.library.restartPython()` runs. The restart deletes all Python variables, so installs belong at the top of the notebook.',
    },
    {
      id: 'concept-conflicts',
      type: 'concept',
      title: 'Library conflicts: which version Python loads',
      body: 'The same package can be installed in several places, in different versions. Python uses the first one it finds, in this order:\n\n1. the notebook’s own directory and the root directory, when the notebook is in a **Git folder**. A local `utils.py` is therefore used before an installed `utils` package.\n2. **notebook-scoped** libraries\n3. **compute-scoped** libraries\n4. libraries included in the **Databricks Runtime**\n\nTo see which version is installed, run `%pip list`. To see which version is loaded, print `pkg.__version__`. Check the Libraries tab for failed installs.\n\nThe usual fix is to pin the version you need and restart Python after the install. Each Databricks Runtime version includes different package versions, so test your code before you upgrade the runtime.',
      takeaways: [
        'Search order: Git folder, notebook-scoped, compute-scoped, Databricks Runtime.',
        'Check which version is loaded, pin the version you need, and restart Python.',
      ],
    },
    {
      id: 'concept-restart-terminate',
      type: 'concept',
      title: 'Restarting and terminating compute',
      body: '**Restart** stops the compute and starts it again with the same configuration. **Everything in memory is lost**: Python variables, temporary views, the Spark cache and notebook-scoped libraries. Compute-scoped libraries are installed again. A restart helps when the driver no longer responds. A restart is also required after you uninstall a compute-scoped library, because the library stays in use until then.\n\n**Terminate** stops the compute and its DBU and VM costs, but keeps the configuration. As Module 1 explained, Databricks deletes terminated compute after **30 days**, unless an admin pins it.',
      takeaways: [
        'Restart keeps the configuration and clears everything in memory.',
        'An uninstalled compute-scoped library is removed only at the next restart.',
        'Terminate stops the cost. The configuration is kept for 30 days, or longer if an admin pins the compute.',
      ],
    },
    {
      id: 'diagram-triage',
      type: 'diagram',
      title: 'Where to look first, by symptom',
      spec: {
        kind: 'flow',
        steps: [
          { label: 'Won’t start', sublabel: 'event log: quota, capacity, network or init script?', tone: 'warn' },
          { label: 'Imports fail', sublabel: 'Libraries tab and `%pip list`: which version is installed?', tone: 'accent' },
          { label: 'Out of memory', sublabel: 'driver logs: did the driver or an executor fail?', tone: 'bad' },
        ],
        arrows: ['compute starts', 'imports work'],
      },
      caption: 'Find the symptom you see, and start with the check below it.',
    },
    {
      id: 'concept-oom',
      type: 'concept',
      title: 'Out of memory: find out whether the driver or an executor failed',
      body: 'The stack trace or the driver logs show which process ran out of memory (OOM). The two cases have different causes and fixes.\n\n• **Driver OOM**: the code moved too much data *to* the driver. Typical causes are `collect()`, `toPandas()` on millions of rows, and broadcasting a large table. Aggregate or filter the data in Spark first, and write large results to a table instead of collecting them.\n• **Executor OOM**: the tasks on one executor needed more memory than it has. The error often says “executor lost”, or that a container was killed for exceeding its memory limit. Typical causes are partitions that are too large, skew that puts most of the data in one task, and too much cached data. Fix the partitions and the skew first. If the executors still run out of memory, choose an instance type with more memory.',
      takeaways: [
        'Driver OOM: look for `collect()`, `toPandas()` or a broadcast of a large table.',
        'Executor OOM: check partition size, skew and caching before you choose larger instances.',
      ],
    },
    {
      id: 'mistake-bigger',
      type: 'mistake',
      title: 'Adding memory before finding the cause',
      myth: '“OutOfMemoryError means we need instances with more memory.”',
      reality: 'More memory often does not solve the problem. `collect()` on a billion rows can fill *any* driver. A skewed join can send most of the data to one task, **whatever the size of the executor**. Larger instances cost more, and the same error can return when the data grows. First find out whether the driver or an executor ran out of memory, and why that process held so much data.',
    },
    {
      id: 'mcq-oom',
      type: 'mcq',
      question: 'A notebook aggregates a large DataFrame, then calls `.toPandas()` to pass the result to a plotting library. The cluster fails with a driver OutOfMemoryError. The aggregated result is about 200 GB. What is the right fix?',
      options: [
        { id: 'a', text: 'Aggregate or sample further in Spark, and convert only a small result to pandas.' },
        { id: 'b', text: 'Switch to a driver instance with 256 GB of RAM.' },
        { id: 'c', text: 'Increase `spark.executor.memory`.' },
        { id: 'd', text: 'Add retries to the job so it eventually succeeds.' },
      ],
      correct: ['a'],
      optionFeedback: {
        a: '`toPandas()` copies the whole result to the driver. Keep the large data in Spark and convert only a small final result.',
        b: 'Converting data to pandas can need more memory than the size of the data, so 256 GB may not be enough. The result can also grow.',
        c: 'The driver ran out of memory. More executor memory does not help the driver.',
        d: 'Every retry copies the same 200 GB to the driver and fails the same way.',
      },
      explanation: '`toPandas()` and `collect()` copy every row of a DataFrame to the **driver**, which is a single machine. When one of them causes a driver OutOfMemoryError, the fix is to send less data to the driver. Aggregate, filter or sample in Spark and convert only a small result, or write the full result to a table.',
      examObjective: 'Diagnose cluster startup failures, library conflicts, and out-of-memory issues.',
    },
    {
      id: 'mcq-library',
      type: 'mcq',
      question: 'In a notebook on classic compute, a data engineer imports pandas, notices a bug, then runs `%pip install pandas==2.2.2` in a later cell. `pandas.__version__` still reports the older version from the Databricks Runtime. What should the engineer do?',
      options: [
        { id: 'a', text: 'Run `dbutils.library.restartPython()` after the install, then import pandas again.' },
        { id: 'b', text: 'Terminate the compute and recreate it from scratch.' },
        { id: 'c', text: 'Install pandas again from the compute’s Libraries tab so it overrides the notebook install.' },
        { id: 'd', text: 'Run `CLEAR CACHE`.' },
      ],
      correct: ['a'],
      optionFeedback: {
        a: '`%pip` does not restart Python, so the older version stays in memory. After a restart, the import loads the new version.',
        b: 'Recreating the compute takes much longer than restarting Python, and the notebook-scoped install would be lost.',
        c: 'Python uses notebook-scoped libraries *before* compute-scoped ones, so this overrides nothing. It also affects everyone on the compute.',
        d: '`CLEAR CACHE` clears tables and query results from the Spark cache. It does not affect Python packages.',
      },
      explanation: 'A notebook-scoped `%pip` install does not restart the Python process, so a module that was already imported keeps its old version. `dbutils.library.restartPython()` restarts the process and deletes all Python variables. The next import loads the newly installed version. Installing packages in the first cells of the notebook avoids the problem.',
      examObjective: 'Diagnose cluster startup failures, library conflicts, and out-of-memory issues.',
    },
    {
      id: 'flash-scoped',
      type: 'flashcard',
      front: 'You need a specific package version for one analysis without affecting teammates on the shared compute. What do you run?',
      back: 'A **notebook-scoped** install: `%pip install pkg==1.2.3`, then `dbutils.library.restartPython()`. The install affects only your notebook’s session.',
    },
    {
      id: 'recap',
      type: 'recap',
      title: 'You can now troubleshoot a failing cluster',
      points: [
        'The event log shows why compute did not start or was terminated. The driver logs show code errors. The Libraries tab shows failed installs.',
        'Common causes of startup failures are cloud quota or capacity, network settings, init scripts, a bad Spark config and an unsupported runtime version.',
        'A configuration that breaks a compute policy is rejected before launch. Instance pools and serverless make startup faster.',
        '`%pip` installs a library for one notebook. Run `dbutils.library.restartPython()` afterward.',
        'Python searches the Git folder first, then notebook-scoped, compute-scoped and Databricks Runtime libraries.',
        'Restart clears everything in memory. Terminate stops the cost and keeps the configuration.',
        'A driver runs out of memory when too much data is moved to it. An executor runs out of memory because of large partitions, skew or too much cached data.',
      ],
      closing: 'Next is the final module, **governance and security**: who can access which data, and how Unity Catalog controls that access.',
    },
  ],
}
