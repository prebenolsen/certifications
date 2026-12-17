import type { Lesson } from '@/types/content'

/**
 * Lesson: Git folders and the development workflow in the workspace.
 * Maps to exam Section 5 (manage code development workflow in the workspace
 * UI: branches, commits, pushes, and pull requests via Git integration).
 *
 * v2 rebuild: added creating a Git folder (URL, provider, sparse checkout),
 * Git credentials (GitHub App vs PAT, org repos), the full set of Git dialog
 * operations, version history vs Git, per-user folders, Git folders vs a local
 * Jupyter + Git workflow (an exam comparison), and jobs that run from a remote
 * repo. Git itself is assumed knowledge; only the Databricks workflow is taught.
 */
export const gitFoldersLesson: Lesson = {
  id: 'git-folders',
  title: 'Git folders: version control in the workspace',
  summary:
    'Clone a repo into the workspace, branch, commit and push from the Git dialog, and know what stays in the Git provider — pull requests, reviews, forks and issues.',
  status: 'complete',
  cards: [
    {
      id: 'hook',
      type: 'scenario',
      eyebrow: 'Why this matters',
      title: 'Five copies of one notebook',
      body: 'The workspace has five copies of the ETL notebook: `etl`, `etl_backup`, `etl_final`, `etl_final_v2` and `etl_test_DO_NOT_DELETE`. Nobody knows which copy production runs. Someone edits the wrong copy, nothing changes in production, and finding out why takes an hour.\n\nThe team already uses Git for all its other code. With **Git folders**, the team can version its notebooks in Git too, without leaving the Databricks workspace.',
      atWork:
        'Version numbers in file names are a sign that the notebooks are not under source control.',
    },
    {
      id: 'concept-gitfolders',
      type: 'concept',
      title: 'What a Git folder is',
      body: 'A **Git folder** (formerly **Databricks Repos**) is a workspace folder that is a clone of a remote Git repository. Notebooks and files inside a Git folder open and run like any other workspace file. The folder also has a checked-out **branch**, a list of uncommitted changes, and a remote repository to push to and pull from.\n\nGit is connected at the **folder** level, not per notebook. A notebook is under Git version control only if it is inside a Git folder.\n\nSupported providers include GitHub, GitLab, Azure DevOps, Bitbucket and AWS CodeCommit. Self-hosted servers such as GitHub Enterprise Server and GitLab Self-Managed are also supported.',
      takeaways: [
        'A Git folder is a clone of a remote repository in the workspace.',
        'The old name is **Repos**. Exam questions and older material may use either name.',
        'To version a notebook in Git, move the notebook into a Git folder, then commit and push it.',
      ],
    },
    {
      id: 'concept-create',
      type: 'concept',
      title: 'Creating a Git folder',
      body: 'In the workspace browser, choose **Create → Git folder**. The form asks for:\n\n• the repository’s **HTTPS URL** (for example `https://github.com/acme/sales-etl.git`);\n• the **Git provider**;\n• a **folder name**;\n• optionally, **sparse checkout mode**, which clones only the directories you list. Sparse checkout helps with a large repository when the data team needs only the `pipelines/` directory.\n\nDevelopers normally create their Git folder under their own user directory, `/Workspace/Users/<you>/`. After cloning, the folder has the repository’s default branch checked out.',
      takeaways: [
        'A Git folder is created from the repository’s HTTPS URL, not its SSH URL.',
        'Sparse checkout clones only selected directories.',
        'A new Git folder starts on the repository’s default branch, usually `main`.',
      ],
    },
    {
      id: 'concept-credentials',
      type: 'concept',
      title: 'Git credentials are per user',
      body: 'Commits are made in **your** name, so each user adds their own Git credential in **Settings → Linked accounts**. The type of credential depends on the provider:\n\n• **GitHub**: the **Databricks GitHub App** is recommended. You log in with OAuth, so there is no token to copy or renew by hand. The alternative is a **personal access token (PAT)**, a secret string generated in GitHub that Databricks uses in place of your password.\n• **GitLab** and **Azure DevOps**: a PAT.\n• **Bitbucket Cloud**: an API token. Bitbucket app passwords no longer work.\n• **AWS CodeCommit**: HTTPS Git credentials created in AWS.\n\nA public repository can be cloned without a credential. Cloning a private repository and pushing to any repository require one.',
      takeaways: [
        'Each user adds their own Git credential.',
        'For GitHub, the Databricks GitHub App is the recommended option.',
        'GitLab and Azure DevOps use a personal access token. Bitbucket Cloud uses an API token.',
      ],
    },
    {
      id: 'scenario-org-app',
      type: 'scenario',
      eyebrow: 'A common first-day error',
      title: 'The GitHub App must be installed on the organization',
      body: 'An engineer links her GitHub account with the Databricks GitHub App and installs the app on that account. Her personal repositories clone fine. Then she enters the URL of the team’s private repository in the `acme-data` organization and gets an access error.\n\n**Linking** an account lets Databricks act for her in GitHub. The app can still reach only the repositories it is **installed on**, and nobody has installed the app on the `acme-data` organization. An organization owner, or an admin of that repository, must install the app in GitHub. After that the clone works, with no change in Databricks.',
      atWork:
        'If personal repositories work and organization repositories do not, check the app installation in GitHub before checking Databricks permissions.',
    },
    {
      id: 'concept-version-history',
      type: 'concept',
      title: 'Notebook version history is not Git',
      body: 'Every workspace notebook, in a Git folder or not, has **version history**: Databricks saves snapshots automatically as you edit, and you can name or restore a version.\n\nThe snapshots are **not commits**. They exist only in that workspace, have no branches, cannot be reviewed in a pull request, and are never sent to a Git provider. A notebook outside a Git folder has only version history.\n\nA **pull** that changes a notebook in a Git folder replaces the notebook with the repository’s version. The notebook then loses its cell outputs, comments, widgets and version history. Use version history to undo recent edits, and Git for the lasting record.',
      takeaways: [
        'Saving a notebook does not commit it to Git.',
        'Version history exists per notebook in one workspace. Git history is shared and can be reviewed.',
        'A pull that changes a notebook clears its outputs, comments, widgets and version history.',
      ],
    },
    {
      id: 'diagram-history-vs-git',
      type: 'diagram',
      title: 'Version history and Git compared',
      spec: {
        kind: 'compare',
        left: {
          label: 'Notebook version history',
          sublabel: 'every notebook',
          tone: 'neutral',
          items: [
            'Automatic snapshots as you edit',
            'Lives only in this workspace',
            'No branches, no review, no remote',
            'Good for “undo what I did an hour ago”',
          ],
        },
        right: {
          label: 'Git (via a Git folder)',
          sublabel: 'only inside a Git folder',
          tone: 'brand',
          items: [
            'Explicit commits with a message',
            'Pushed to a remote provider',
            'Branches, pull requests, review',
            'Used by CI/CD and deployments',
          ],
        },
      },
      caption: 'Only Git counts as source control.',
    },
    {
      id: 'tf-history',
      type: 'truefalse',
      statement:
        'A notebook saved in a regular workspace folder (not a Git folder) is committed to the workspace’s Git repository each time a new version is saved.',
      answer: false,
      explanation:
        'A notebook outside a Git folder has only **notebook version history**: automatic snapshots stored in that workspace. The snapshots are not Git commits, have no branches and never reach a Git provider. To version a notebook in Git, put the notebook in a **Git folder**, then commit and push from the Git dialog.',
    },
    {
      id: 'concept-workflow',
      type: 'concept',
      title: 'The Git dialog: the everyday operations',
      body: 'To open the **Git dialog**, click the branch name next to the notebook’s name, or click **Git** next to the Git folder in the workspace browser. The dialog offers:\n\n• **Create branch** and **switch branch**: for example, start `feature/fix-null-handling` from `main`.\n• **Commit & Push**: the dialog lists the changed files and shows what changed in each. Select files and write a message. The dialog then commits and pushes in one step.\n• **Pull**: bring in commits from the remote repository, such as teammates’ merged work.\n• **History**: see earlier commits on the branch.',
      takeaways: [
        'The usual order is: create a branch, edit and run, then commit and push.',
        'The Git dialog commits and pushes in one step.',
        'Pull brings teammates’ commits into your Git folder.',
      ],
    },
    {
      id: 'concept-advanced-ops',
      type: 'concept',
      title: 'Merge, rebase, conflicts and reset',
      body: 'The Git dialog also covers less common operations:\n\n• **Merge** another branch into the current branch.\n• **Rebase** the current branch onto another branch. Rebasing rewrites history, so Databricks **force-pushes** the result.\n• **Resolve conflicts** from a pull, merge or rebase. Keep the current changes, take the incoming changes, edit by hand, or **abort**.\n• **Reset** a branch to the state of another branch. A reset is a hard reset plus a force push, so the branch’s own commits and uncommitted changes are lost, both in the folder and on the remote.\n\nWhen you switch branches, uncommitted changes move with you to the new branch if they don’t conflict with it.',
      takeaways: [
        'Merge, rebase, conflict resolution and reset are all available in the Git dialog.',
        'Rebase and reset force-push, so use them only on your own branch.',
      ],
    },
    {
      id: 'tf-branch',
      type: 'truefalse',
      statement:
        'Switching branches in a Git folder changes which version of the notebooks you see and run in the workspace.',
      answer: true,
      explanation:
        'A Git folder shows its checked-out branch, so switching branches updates the files in the folder. Uncommitted changes carry over if they don’t conflict. In a **shared** Git folder, one person who switches branches changes what everyone sees and runs, so each developer should have their own Git folder.',
    },
    {
      id: 'concept-per-user',
      type: 'concept',
      title: 'One Git folder per developer, plus one for production',
      body: 'Databricks recommends that **each developer work on their own branch in their own Git folder**, under their user directory. A personal Git folder works like a local clone on a laptop: changes there affect nobody else until they are pushed.\n\nA team can also keep a separate production Git folder that runs the released code. Such a folder should be **updated only by automation** when a pull request is merged, and most users should have run-only access. Nobody edits production code by hand.\n\nFor production jobs, Databricks recommends reading the code from the remote repository instead of a Git folder. A later card in this lesson covers that setup.',
      takeaways: [
        'Each developer works on their own branch in their own Git folder.',
        'Production code changes only through merged pull requests and automation.',
      ],
    },
    {
      id: 'diagram-gitflow',
      type: 'diagram',
      title: 'From a new branch to a pull request',
      spec: {
        kind: 'flow',
        steps: [
          { label: 'Branch', sublabel: 'in your own Git folder', tone: 'brand' },
          { label: 'Edit & run', sublabel: 'notebooks on workspace compute', tone: 'accent' },
          { label: 'Commit & push', sublabel: 'Git dialog in Databricks', tone: 'accent' },
          { label: 'Pull request', sublabel: 'opened, reviewed and merged in the Git provider', tone: 'good' },
        ],
        arrows: [null, null, null],
      },
      caption:
        'The first three steps happen in Databricks. The **pull request, review and merge happen in the Git provider** (GitHub, GitLab, Azure DevOps…).',
    },
    {
      id: 'mistake-pr',
      type: 'mistake',
      title: 'Pull requests happen in the Git provider',
      myth: '“Databricks has Git integration, so I create, review and merge pull requests inside the workspace.”',
      reality:
        'The Git dialog can branch, commit, push, pull, merge, rebase and reset, but it cannot open a pull request. Opening, reviewing, approving and merging a pull request happen in the **Git provider’s** own UI. When the exam says “create pull requests using Databricks Git integration”, the Databricks part is pushing the branch. The pull request is then opened from that branch in the provider.',
    },
    {
      id: 'concept-vs-local',
      type: 'concept',
      title: 'Git folders vs a local notebook with Git',
      body: 'The exam compares Git folders with “native notebook versioning”: notebooks such as Jupyter on your own machine, versioned with a Git client or JupyterLab’s Git extension.\n\nThe differences:\n\n• **Access**: Git folders open in any browser. A local setup exists on one machine.\n• **Compute**: notebooks in a Git folder run on Databricks compute, close to the data. Local notebooks run on the local machine.\n• **Integration**: Git folders are in the same workspace as jobs, pipelines and data, so code can be tested where it will run.\n• **Git features**: a local setup has the full Git command line. The Git dialog covers the common operations, and Git commands in Git folders are in Preview.\n\nBoth setups push to the same Git providers.',
      takeaways: [
        'Git folders work in any browser and run code on Databricks compute.',
        'Local notebooks are tied to one machine but have the full Git command line.',
      ],
    },
    {
      id: 'diagram-vs-local',
      type: 'diagram',
      title: 'Git folders and local notebooks compared',
      spec: {
        kind: 'compare',
        left: {
          label: 'Databricks Git folders',
          sublabel: 'in the workspace',
          tone: 'brand',
          items: [
            'Web UI, available from any browser',
            'Code runs on Databricks compute',
            'Clone, branch, commit & push, pull, merge, rebase, reset',
            'Same workspace as jobs, pipelines and data',
          ],
        },
        right: {
          label: 'Local notebooks + Git',
          sublabel: 'e.g. Jupyter on a laptop',
          tone: 'neutral',
          items: [
            'Desktop install, one machine',
            'Code runs locally',
            'Full Git CLI on a local copy',
            'No built-in link to Databricks jobs',
          ],
        },
      },
      caption:
        'Pull requests, reviews, forks, stars and issues are in neither column, because they are **Git provider** features.',
    },
    {
      id: 'mistake-provider-features',
      type: 'mistake',
      title: 'Forks, stars and issues are not Git folder features',
      myth: '“Git folders include collaboration features such as forking, starring and issues.”',
      reality:
        'Forks, stars and issues are features of **Git providers** such as GitHub and GitLab, just as pull requests are. Some study material wrongly lists them under Databricks Repos. A Git folder is a working copy of a repository: it can clone, branch, commit, push, pull, merge, rebase, resolve conflicts and reset.',
    },
    {
      id: 'concept-jobs-from-git',
      type: 'concept',
      title: 'Production jobs read code from the remote repository',
      body: 'A notebook, Python script, SQL file or dbt task can read its code directly from a **remote Git repository**, at one **branch, tag or commit**. When a run starts, Databricks takes a **snapshot** of that version. Every task in the run then uses the same code, even if someone pushes during the run.\n\nDatabricks recommends a remote Git source for **staging and production jobs**. A Git folder is less safe as a source, because someone can edit its files or switch its branch. With a fixed tag such as `v1.4.0`, every run uses the same released code.\n\nA **bundle**, the subject of the next lesson, goes further and deploys the job definition together with the code. Jobs deployed by a bundle need no Git source, because the bundle copies the files into the workspace.',
      takeaways: [
        'A job task can read code from a remote repository at one branch, tag or commit.',
        'Each run uses one snapshot, so all its tasks run the same code.',
        'Use Git folders for development. Use the remote repository, or a bundle, for production jobs.',
      ],
    },
    {
      id: 'mcq-gitfolders',
      type: 'mcq',
      question:
        'A data engineer must fix a transformation bug without risking the production code, get the fix reviewed, and only then have it land in `main`. Which sequence is correct?',
      options: [
        { id: 'a', text: 'Export the production notebook as a backup, edit it directly in the workspace, then ask a colleague to review the result.' },
        { id: 'b', text: 'Create a feature branch in a Git folder, commit and push the fix, then open and merge a pull request in the Git provider.' },
        { id: 'c', text: 'Create a feature branch in a Git folder, commit and push the fix, then open and merge a pull request in the Git dialog.' },
        { id: 'd', text: 'Commit and push the fix directly to `main` from a Git folder, then ask a colleague to review the commit history.' },
      ],
      correct: ['b'],
      optionFeedback: {
        a: 'Editing the production notebook directly puts production at risk before anyone has reviewed the fix.',
        b: 'The branch keeps the fix away from production code, and the pull request in the Git provider makes the review happen before the merge.',
        c: 'The branch and push are right, but the Git dialog cannot open or merge a pull request. Both happen in the Git provider.',
        d: 'The fix reaches `main` before the review, so nothing stops a broken change.',
      },
      explanation:
        'A feature **branch** isolates the change, and a **pull request** requires a review before the change reaches `main`. Creating the branch, committing and pushing happen in a Databricks Git folder. The pull request is opened, reviewed and merged in the **Git provider** (GitHub, GitLab, Azure DevOps).',
      examObjective:
        'Manage your code development workflow within the Databricks workspace UI, including creating and switching between branches in Databricks Git Folders (formerly Databricks Repos), committing and pushing changes, and creating pull requests using Databricks Git integration.',
    },
    {
      id: 'mcq-org-access',
      type: 'mcq',
      question:
        'An engineer linked her GitHub account to Databricks with the Databricks GitHub App. She can create Git folders from her personal repositories, but cloning a private repository in her company’s GitHub organization fails with an access error. What fixes the error?',
      options: [
        { id: 'a', text: 'A workspace admin grants her CAN MANAGE on the folder where she creates the Git folder.' },
        { id: 'b', text: 'An organization owner installs the Databricks GitHub App on the organization.' },
        { id: 'c', text: 'She uses the repository’s SSH URL instead of its HTTPS URL.' },
        { id: 'd', text: 'She turns on sparse checkout so that only the needed directories are cloned.' },
      ],
      correct: ['b'],
      optionFeedback: {
        a: 'Her personal repositories clone without errors, so workspace permissions are not the problem.',
        b: 'The app reaches only repositories it is installed on, so the organization must have the app installed.',
        c: 'Git folders are created from the HTTPS URL, and a different protocol would not grant access.',
        d: 'Sparse checkout limits which directories are cloned. It does not change who has access.',
      },
      explanation:
        'The **Databricks GitHub App** can access only the repositories it is **installed on**. Her personal repositories work because the app is installed on her own account. A repository in a GitHub organization needs the app installed on that organization or repository, which an organization owner or a repository admin does in GitHub.',
      examObjective:
        'Manage your code development workflow within the Databricks workspace UI, including creating and switching between branches in Databricks Git Folders (formerly Databricks Repos), committing and pushing changes, and creating pull requests using Databricks Git integration.',
    },
    {
      id: 'flash-ops',
      type: 'flashcard',
      front: 'Which Git operations happen in a Databricks Git folder, and which happen in the Git provider?',
      back: '**Git folder:** clone, create and switch branches, commit and push, pull, merge, rebase, resolve conflicts, reset.\n**Git provider:** pull requests (open, review, merge), forks, issues.',
    },
    {
      id: 'recap',
      type: 'recap',
      title: 'You can now version notebooks with Git folders',
      points: [
        'A **Git folder** (formerly Repos) is a clone of a remote repository in the workspace, created from an HTTPS URL.',
        'Each user adds their own Git credential. For GitHub, the **Databricks GitHub App** is recommended and must be installed on the organization to reach its repositories.',
        'Notebook **version history** is not Git, and saving a notebook does not commit it.',
        'The Git dialog can branch, commit and push, pull, merge, rebase, resolve conflicts and reset.',
        '**Pull requests** are opened, reviewed and merged in the **Git provider**.',
        'Each developer uses their own Git folder, and production jobs read code from the remote repository or are deployed by a bundle.',
      ],
      closing: 'The code is now versioned. The jobs and pipelines that run the code need versioning too, and the next lesson does that with **bundles**. 📦',
    },
  ],
}
