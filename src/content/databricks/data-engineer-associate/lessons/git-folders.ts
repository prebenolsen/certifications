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
      title: 'notebook_final_v3_REAL_fixed',
      body: 'The workspace has five copies of the ETL notebook: `etl`, `etl_backup`, `etl_final`, `etl_final_v2`, `etl_test_DO_NOT_DELETE`. Nobody knows which copy production runs. Someone edits the wrong copy, nothing changes in prod, and an hour goes into finding out why.\n\nThe team already uses Git for everything else. **Git folders** are how the notebooks join Git too, without anyone leaving the browser.',
      atWork:
        'Filename-based versioning is the smoke; no source control is the fire.',
    },
    {
      id: 'concept-gitfolders',
      type: 'concept',
      title: 'What a Git folder is',
      body: 'A **Git folder** (formerly **Databricks Repos**) is a folder in the workspace that is a clone of a remote Git repository. Notebooks and files inside it open and run like any other workspace asset. The folder also carries Git state: a checked-out **branch**, uncommitted changes, and a remote to push to and pull from.\n\nGit is attached at the **folder** level. There is no per-notebook "connect to Git" setting: a notebook is under version control only if it lives inside a Git folder.\n\nSupported providers include GitHub, GitLab, Azure DevOps, Bitbucket Cloud and AWS CodeCommit, plus self-hosted servers such as GitHub Enterprise Server and GitLab Self-Managed.',
      takeaways: [
        'Git folder = a remote repo cloned into the workspace.',
        'Old name: **Repos**. Exam questions and older material may use either.',
        'To version a notebook, move it into a Git folder and commit it.',
      ],
    },
    {
      id: 'concept-create',
      type: 'concept',
      title: 'Creating a Git folder',
      body: 'In the workspace browser: **Create → Git folder**. The form asks for:\n\n• the repository’s **HTTPS clone URL** (e.g. `https://github.com/acme/sales-etl.git`)\n• the **Git provider** (usually detected from the URL)\n• a **folder name**\n• optionally **sparse checkout mode**, which clones only the subdirectories you list. Useful in a monorepo where the data team needs `pipelines/` and not the other 2 GB.\n\nDatabricks clones the repo’s default branch into the folder. Most developers create their Git folder under `/Workspace/Users/<you>/`.',
      takeaways: [
        'A Git folder is created from the repo’s HTTPS URL, not SSH.',
        'Sparse checkout = clone only selected directories.',
        'A new Git folder starts on the repo’s default branch (usually `main`).',
      ],
    },
    {
      id: 'concept-credentials',
      type: 'concept',
      title: 'Git credentials are per user',
      body: 'Every commit is made as **you**, so each user links their own Git credential in **Settings → Linked accounts**. The credential depends on the provider:\n\n• **GitHub**: the **Databricks GitHub App**, recommended because it is an OAuth login with no token to copy or rotate. The alternative is a classic or fine-grained **personal access token (PAT)**, a secret string generated in GitHub that acts as your password.\n• **GitLab** and **Azure DevOps**: a PAT.\n• **Bitbucket Cloud**: an API token (Bitbucket app passwords no longer work).\n\nA public repo can be cloned without credentials, but pushing always needs them.',
      takeaways: [
        'Git credentials belong to the user, not the workspace.',
        'GitHub: the Databricks GitHub App is the recommended option.',
        'Other providers: personal access tokens.',
      ],
    },
    {
      id: 'scenario-org-app',
      type: 'scenario',
      eyebrow: 'A classic first-day error',
      title: '“Your GitHub account does not have access”',
      body: 'An engineer links GitHub through the Databricks GitHub App, pastes the URL of the team’s private repo in the `acme-data` organization, and gets an access error. Her own personal repos clone fine.\n\nThe GitHub App only sees repositories it is **installed on**. Linking her account authorized the app for her personal repos, but the **organization** has not installed the app. Once an org owner or repo admin installs the app on the org or that repo, the clone succeeds with no change in Databricks.',
      atWork:
        'If personal repos work and org repos do not, the problem is the app installation in GitHub, not Databricks permissions.',
    },
    {
      id: 'concept-version-history',
      type: 'concept',
      title: 'Notebook version history is not Git',
      body: 'Every workspace notebook, in a Git folder or not, has **version history**: Databricks snapshots it automatically as you edit, and you can name or restore a version.\n\nThose snapshots are **not commits**. The snapshots live only in that workspace, have no branches, cannot be reviewed, and never reach a Git provider. A notebook outside a Git folder has version history and nothing else.\n\nA **pull** in a Git folder replaces notebooks with the repo’s version, which drops the notebooks’ outputs, comments, widgets and version history. Git is the record; version history is an undo buffer.',
      takeaways: [
        'Saving a notebook ≠ committing it.',
        'Version history is per notebook and per workspace; Git is shared and reviewable.',
        'Pulls reset notebook state (outputs, comments, version history).',
      ],
    },
    {
      id: 'diagram-history-vs-git',
      type: 'diagram',
      title: 'Two kinds of “versions”',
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
            'What CI/CD and deployment read from',
          ],
        },
      },
      caption: 'Only the right-hand side counts as source control.',
    },
    {
      id: 'tf-history',
      type: 'truefalse',
      statement:
        'A notebook saved in a regular workspace folder (not a Git folder) is committed to the workspace’s Git repository each time a new version is saved.',
      answer: false,
      explanation:
        'Outside a Git folder a notebook has only **notebook version history**: automatic snapshots stored in that workspace. The snapshots are not Git commits, have no branches and never reach a Git provider. To version a notebook in Git, it must live in a **Git folder** and be committed and pushed from the Git dialog.',
    },
    {
      id: 'concept-workflow',
      type: 'concept',
      title: 'The Git dialog: the everyday operations',
      body: 'Click the **branch name** shown next to the Git folder (or at the top of a notebook inside it) to open the **Git dialog**. From the dialog:\n\n• **Create branch** / **switch branch**: start `feature/fix-null-handling` from `main`.\n• **Commit & push**: the dialog lists changed files with a diff. Select files, write a message, and the dialog commits and pushes in one step, with no separate staging.\n• **Pull**: bring in commits from the remote, such as teammates’ merged work.\n• **History**: browse previous commits.',
      takeaways: [
        'Branch → edit and run → commit & push → pull to sync.',
        'Commit and push happen together from the dialog.',
        'No terminal needed; everything is in the workspace UI.',
      ],
    },
    {
      id: 'concept-advanced-ops',
      type: 'concept',
      title: 'Merge, rebase, conflicts and reset',
      body: 'The Git dialog also covers the rarer operations:\n\n• **Merge** another branch into the current one.\n• **Rebase** the current branch onto another. Rebasing rewrites history, so Databricks **force-pushes** the result.\n• **Resolve conflicts**: the dialog shows each conflict from a pull, merge or rebase. Keep the current or incoming change, edit by hand, or **abort**.\n• **Reset**: discard local work and match the remote branch. Reset is a hard reset plus a force push, so commits never pushed elsewhere are lost.\n\nSwitching branches carries uncommitted changes over to the new branch if they don’t conflict.',
      takeaways: [
        'Merge, rebase, conflict resolution and reset are all in the UI.',
        'Rebase and reset force-push: use them on your own branch.',
      ],
    },
    {
      id: 'tf-branch',
      type: 'truefalse',
      statement:
        'Switching branches in a Git folder changes which version of the notebooks you see and run in the workspace.',
      answer: true,
      explanation:
        'A Git folder shows its checked-out branch, so switching branches updates the files in place (uncommitted changes carry over if they don’t conflict). That is why a **shared** Git folder is risky: one person switching branches changes what everyone using it sees and runs. Each developer normally has their own Git folder.',
    },
    {
      id: 'concept-per-user',
      type: 'concept',
      title: 'One Git folder per developer, plus one for production',
      body: 'Databricks recommends that **each developer work on their own branch in their own Git folder**, under their user directory. Treat that folder like a local checkout on a laptop: yours to branch, break and reset.\n\nA production Git folder, if there is one, is **updated only by automation** when a pull request is merged. Most users get run-only access. Nobody edits production code by hand.\n\nFor jobs, the stronger pattern skips the production Git folder entirely (next cards).',
      takeaways: [
        'Personal Git folder per developer = the local-checkout pattern.',
        'Production code changes only through merged PRs and automation.',
      ],
    },
    {
      id: 'diagram-gitflow',
      type: 'diagram',
      title: 'From idea to merged',
      spec: {
        kind: 'flow',
        steps: [
          { label: 'Branch', sublabel: 'in your own Git folder', tone: 'brand' },
          { label: 'Edit & run', sublabel: 'notebooks on workspace compute', tone: 'accent' },
          { label: 'Commit & push', sublabel: 'Git dialog in Databricks', tone: 'accent' },
          { label: 'Pull request', sublabel: 'opened in the Git provider', tone: 'good' },
        ],
        arrows: [null, null, 'review & merge'],
      },
      caption:
        'The first three steps happen in Databricks. The **pull request, review and merge happen in the Git provider** (GitHub, GitLab, Azure DevOps…).',
    },
    {
      id: 'mistake-pr',
      type: 'mistake',
      title: 'Where does the PR live?',
      myth: '“Databricks has Git integration, so I create, review and merge pull requests inside the workspace.”',
      reality:
        'Pull requests are **not created in Databricks**. The workspace does branch, commit, push, pull, merge, rebase and reset. Opening, reviewing, approving and merging the PR into `main` happen in the **Git provider’s** UI. When the exam says "create pull requests using Databricks Git integration", the Databricks part is pushing the branch the PR is opened from.',
    },
    {
      id: 'concept-vs-local',
      type: 'concept',
      title: 'Git folders vs a local notebook with Git',
      body: 'The exam compares Git folders with "native notebook versioning": notebooks such as Jupyter on your own machine, with a Git client or JupyterLab’s Git sidebar.\n\nThe differences:\n\n• **Where the tool runs**: Git folders are web-based and reachable from any browser. A local setup exists only on one machine.\n• **Where the code runs**: notebooks in a Git folder run on Databricks compute, next to the data. Local notebooks run locally.\n• **Integration**: Git folders sit in the same workspace as jobs and bundles, so the committed code is what CI/CD deploys.\n\nBoth setups use the same Git and push to the same provider.',
      takeaways: [
        'Git folders: browser-based, available anywhere, run on Databricks compute.',
        'Local notebooks: tied to one machine, but full Git CLI.',
      ],
    },
    {
      id: 'diagram-vs-local',
      type: 'diagram',
      title: 'The comparison the exam asks about',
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
            'Same workspace as jobs, bundles and CI/CD deploys',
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
            'Deployment is a separate step',
          ],
        },
      },
      caption:
        'PRs, reviews, forks, stars and issues are in neither column: they are **Git provider** features.',
    },
    {
      id: 'mistake-provider-features',
      type: 'mistake',
      title: '“Git folders let me fork repos and manage issues”',
      myth: '“Git folders include collaboration features such as forking, starring, issues and pull requests.”',
      reality:
        'Forks, stars, issues and pull requests are features of the **Git provider** (GitHub, GitLab, Azure DevOps). Some study material lists them under Databricks Repos, which is inaccurate. A Git folder is a working copy that can clone, branch, commit, push, pull, merge, rebase, resolve conflicts and reset. Collaboration (PRs, review, issues, forks) stays in the provider, which remains the source of truth.',
    },
    {
      id: 'concept-jobs-from-git',
      type: 'concept',
      title: 'Production jobs read from the remote repo, not a Git folder',
      body: 'A job task (notebook, Python script, SQL file or dbt) can point straight at a **remote Git repository**, with exactly one of a **branch, tag or commit**. At the start of each run Databricks takes a **snapshot** of that version, so every task in the run uses the same code, even if someone pushes mid-run.\n\nDatabricks recommends a remote Git source for **staging and production jobs**, rather than a Git folder that someone can edit or switch branches in. Pinning a tag (`v1.4.0`) makes a deployment exactly reproducible.\n\nThe most complete option packages the job definition with the code as a bundle, the next lesson.',
      takeaways: [
        'Job task source = remote Git + branch, tag or commit.',
        'Snapshot per run: all tasks see one consistent version.',
        'Git folders are for development; production reads from Git directly.',
      ],
    },
    {
      id: 'mcq-gitfolders',
      type: 'mcq',
      question:
        'A data engineer must fix a transformation bug without risking the production code, get the fix reviewed, and only then have it land in `main`. Which sequence is correct?',
      options: [
        { id: 'a', text: 'Edit the production notebook directly in the workspace after exporting a backup copy.' },
        { id: 'b', text: 'Create a feature branch in their Git folder, fix and test the notebook, commit and push from the Git dialog, then open a pull request in the Git provider for review and merge.' },
        { id: 'c', text: 'Create a feature branch in their Git folder, commit and push, then open, review and merge the pull request from the Git dialog in Databricks.' },
        { id: 'd', text: 'Commit directly to `main` from the workspace; Git keeps the history, so a review is unnecessary.' },
      ],
      correct: ['b'],
      optionFeedback: {
        a: 'Editing production directly is the risk to avoid, and a backup copy is filename versioning again.',
        b: 'Branch, edit, commit and push in Databricks; the pull request is opened, reviewed and merged in the Git provider.',
        c: 'Close, but pull requests are not created or merged in Databricks. Creating and merging happen in the Git provider.',
        d: 'History is not review. Without a PR, nothing stops a broken change from reaching `main`.',
      },
      explanation:
        'A feature **branch** isolates the change and a **pull request** gates it behind review. Databricks Git folders handle branching, committing and pushing. The pull request is opened, reviewed and merged in the **Git provider** (GitHub, GitLab, Azure DevOps).',
      examObjective:
        'Manage your code development workflow within the Databricks workspace UI, including creating and switching between branches in Databricks Git Folders (formerly Databricks Repos), committing and pushing changes, and creating pull requests using Databricks Git integration.',
    },
    {
      id: 'mcq-org-access',
      type: 'mcq',
      question:
        'An engineer linked her GitHub account to Databricks with the Databricks GitHub App. She can create Git folders from her personal repositories, but cloning a private repository owned by her company’s GitHub organization fails with an access error. What fixes it?',
      options: [
        { id: 'a', text: 'A workspace admin grants her CAN MANAGE on the workspace folder where she is creating the Git folder.' },
        { id: 'b', text: 'An owner of the GitHub organization installs the Databricks GitHub App on the organization or on that repository.' },
        { id: 'c', text: 'She switches the clone URL from HTTPS to SSH.' },
        { id: 'd', text: 'She enables sparse checkout so only the needed directories are cloned.' },
      ],
      correct: ['b'],
      optionFeedback: {
        a: 'Her personal repos clone fine into the same place, so workspace permissions are not the problem.',
        b: 'The GitHub App only reaches repositories it is installed on; the organization has to install it.',
        c: 'Git folders are created from the HTTPS clone URL; switching protocol does not grant access.',
        d: 'Sparse checkout limits which directories are cloned. It does not affect authorization.',
      },
      explanation:
        'The **Databricks GitHub App** can only access repositories it is **installed on**. Linking a personal account covers personal repositories. A repository owned by a GitHub organization also needs the app installed on that organization or repository, which an org owner or repo admin does in GitHub.',
      examObjective:
        'Manage your code development workflow within the Databricks workspace UI, including creating and switching between branches in Databricks Git Folders (formerly Databricks Repos), committing and pushing changes, and creating pull requests using Databricks Git integration.',
    },
    {
      id: 'flash-ops',
      type: 'flashcard',
      front: 'Which Git operations happen in a Databricks Git folder, and which happen in the Git provider?',
      back: '**Git folder:** clone, create/switch branch, commit & push, pull, merge, rebase, resolve conflicts, reset.\n**Git provider:** pull requests (open, review, merge), forks, issues.',
    },
    {
      id: 'recap',
      type: 'recap',
      title: 'Your notebooks are now software',
      points: [
        '**Git folder** (formerly Repos) = a remote repo cloned into the workspace; created from an HTTPS URL, optionally with sparse checkout.',
        'Credentials are per user; for GitHub the **Databricks GitHub App** is recommended, and org repos need it installed on the org.',
        'Notebook **version history** is not Git: saves are not commits.',
        'The Git dialog does branch, commit & push, pull, merge, rebase, conflicts and reset.',
        '**Pull requests** are opened, reviewed and merged in the **Git provider**.',
        'One Git folder per developer; production jobs read code from the remote repo.',
      ],
      closing: 'Code is versioned. The jobs and pipelines that run the code need versioning too, and **bundles** provide it. 📦',
    },
  ],
}
