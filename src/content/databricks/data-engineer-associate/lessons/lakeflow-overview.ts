import type { Lesson } from '@/types/content'

/**
 * Lesson: what Lakeflow actually is, and its four components.
 * Maps to exam Section 1 (core components of the Data Intelligence Platform).
 *
 * Written because the rest of the certification says "Lakeflow Jobs",
 * "Lakeflow Connect" and "Lakeflow pipelines" dozens of times without ever
 * saying what **Lakeflow** is. This lesson is the definition those mentions
 * point back to. See docs/GLOSSARY.md.
 */
export const lakeflowOverviewLesson: Lesson = {
  id: 'lakeflow-overview',
  title: 'Lakeflow: the product family for data engineering',
  summary:
    'Lakeflow is the family name for the Databricks tools that ingest, transform and orchestrate data. This lesson introduces its four members: Connect, Pipelines, Designer and Jobs.',
  status: 'complete',
  cards: [
    {
      id: 'hook',
      type: 'scenario',
      eyebrow: 'Why this matters',
      title: 'Several product names start with "Lakeflow"',
      body: 'The Databricks UI and documentation mention **Lakeflow Jobs**, **Lakeflow Connect** and **Lakeflow pipelines**. If nobody explains the shared first word, the three names look like unrelated features.\n\nThe three names belong to one product family, and each member handles a different stage of data engineering. This lesson explains what each member does, so that the later modules on ingestion, pipelines and jobs fit together.',
      atWork:
        'The exam guide names Lakeflow Connect, Lakeflow Jobs and Lakeflow Spark Declarative Pipelines. You are expected to know which one fits a task.',
    },
    {
      id: 'analogy-suite',
      type: 'analogy',
      title: 'Lakeflow is a family name, like Microsoft Office',
      body: '*Office* is a family name. You do not open "Office" to write a letter; you open Word, Excel or PowerPoint. The shared name tells you that the programs belong together.\n\n**Lakeflow** is the same kind of name. You work with one of its four members: Connect, Pipelines, Designer or Jobs. The shared name tells you that the members are designed to work together.',
      mapping: [
        { from: 'Office (the suite)', to: 'Lakeflow (the family)' },
        { from: 'Word, Excel, PowerPoint', to: 'Connect, Pipelines, Designer, Jobs' },
        { from: 'Office programs open each other’s content', to: 'Lakeflow members use the same Unity Catalog tables' },
      ],
    },
    {
      id: 'concept-lakeflow',
      type: 'concept',
      title: 'What Lakeflow is',
      body: '**Lakeflow** is Databricks’ product family for data engineering. Lakeflow covers three kinds of work:\n\n• **Ingestion**: getting data in from other systems.\n• **Transformation**: turning raw data into clean, useful tables.\n• **Orchestration**: running the work at the right time and in the right order.\n\nCompanies often use a separate tool for each kind of work and have to connect the tools themselves. With Lakeflow, all three run on Databricks, and Unity Catalog controls access to the tables.',
      takeaways: [
        'Lakeflow covers **ingestion, transformation and orchestration**.',
        'Lakeflow is an umbrella name for four components, not a single service.',
        'The tables that Lakeflow creates are governed by **Unity Catalog**.',
      ],
    },
    {
      id: 'diagram-family',
      type: 'diagram',
      title: 'How the four members fit together',
      spec: {
        kind: 'flow',
        steps: [
          { label: 'Sources', sublabel: 'files, databases, SaaS apps, events', tone: 'neutral' },
          { label: 'Lakeflow Connect', sublabel: 'get the data in', tone: 'brand' },
          { label: 'Lakeflow Pipelines', sublabel: 'clean and combine the data', tone: 'brand' },
          { label: 'Governed tables', sublabel: 'in Unity Catalog', tone: 'good' },
        ],
        arrows: ['ingest', 'transform', 'publish'],
      },
      caption:
        '**Lakeflow Jobs** is not a step in the flow. Lakeflow Jobs decides when the steps run and what happens when a step fails. **Lakeflow Designer** is a visual way to build transformations without writing code.',
    },
    {
      id: 'concept-connect',
      type: 'concept',
      title: 'Lakeflow Connect: getting data in',
      body: 'Lakeflow Connect is the **ingestion** member. Its connectors bring data from databases, business applications, files and message buses into Unity Catalog tables.\n\n**Managed connectors** are run by Databricks. You choose a source such as Salesforce or SQL Server and provide credentials. The first run loads all the data into streaming tables, and later runs load only the changes.\n\n**Standard connectors** (the exam guide’s term) are for files and streams, and you configure the read yourself. The main tools are:\n\n• **Auto Loader**, which detects and loads new files as they arrive.\n• `COPY INTO`, a SQL command that loads files into a table.\n• **Structured Streaming**, Spark’s engine for processing streams.',
      takeaways: [
        'Databricks runs a managed connector for you. With a standard connector, you configure the read yourself.',
        'Module 2 covers ingestion, including both kinds of connector.',
      ],
    },
    {
      id: 'concept-pipelines',
      type: 'concept',
      title: 'Lakeflow Pipelines: transforming the data',
      body: 'Lakeflow Pipelines is the **transformation** member. You write a query for each table that declares **what the table should contain**. You do not write the order of the steps.\n\nDatabricks works out which tables depend on which and runs them in the right order. Databricks also processes only new data where possible, retries failures and applies the data-quality rules you define.\n\nLakeflow Pipelines is built on the open-source **Apache Spark Declarative Pipelines**. That is why the exam guide calls the product *Lakeflow Spark Declarative Pipelines*.',
      takeaways: [
        'You declare what each table contains. Databricks decides the order and handles retries.',
        'Module 3 covers Lakeflow Pipelines in detail.',
      ],
    },
    {
      id: 'mistake-names',
      type: 'mistake',
      title: 'Lakeflow Pipelines has had four names',
      myth: '"Delta Live Tables, Lakeflow Declarative Pipelines, Lakeflow Spark Declarative Pipelines and Lakeflow pipelines are four different products."',
      reality:
        'All four names mean the **same product**. Databricks has renamed the product several times since 2025:\n\n• **Delta Live Tables (DLT)**: the original name, still common in older blog posts and courses.\n• **Lakeflow Declarative Pipelines**: the first new name.\n• **Lakeflow Spark Declarative Pipelines**: the name in the exam guide.\n• **Lakeflow pipelines**: the name in today’s documentation.',
    },
    {
      id: 'concept-jobs',
      type: 'concept',
      title: 'Lakeflow Jobs: running the work',
      body: 'Lakeflow Jobs is the **orchestration** member. A **job** consists of one or more **tasks**, and dependencies between the tasks decide which must finish first. A task can run a notebook, run a SQL query, refresh a dashboard or start a pipeline.\n\nLakeflow Jobs also handles the schedule, retries, alerts and run history. The earlier names of Lakeflow Jobs are **Databricks Workflows** and Databricks Jobs, and older material still uses both.',
      takeaways: [
        'A job is a set of tasks with dependencies, a schedule and rules for failures.',
        'Module 4 covers Lakeflow Jobs in detail.',
      ],
    },
    {
      id: 'concept-designer',
      type: 'concept',
      title: 'Lakeflow Designer: building transformations visually',
      body: 'Lakeflow Designer is the **visual** member, aimed at analysts. You drag steps such as filter, join and aggregate onto a canvas and connect them. You can also describe a change in plain language.\n\nDatabricks saves the result as a file called a *visual data prep* and generates the code behind the file. The file is stored as a notebook, so you can version the file in Git and schedule it as a task in Lakeflow Jobs.\n\nDesigner and Lakeflow Pipelines both transform data, but a visual data prep is not a pipeline.',
    },
    {
      id: 'mistake-jobs-vs-pipelines',
      type: 'mistake',
      title: 'Lakeflow Jobs and Lakeflow Pipelines do different work',
      myth: '"Lakeflow Jobs and Lakeflow Pipelines both run my data pipelines, so they are basically the same thing."',
      reality:
        'Pipelines and Jobs answer **different questions**:\n\n• **Lakeflow Pipelines** answers *what should these tables contain?*\n• **Lakeflow Jobs** answers *when does the work run, in what order, and what happens if something fails?*\n\nPipelines and Jobs are often used together: a job can contain a **pipeline task** that starts a pipeline. Pipelines also orders its own tables, but only inside one pipeline. Jobs orders different kinds of tasks, such as a notebook, then a pipeline, then a dashboard refresh.',
    },
    {
      id: 'check-umbrella',
      type: 'truefalse',
      statement: 'Lakeflow is a single service you configure and run.',
      answer: false,
      explanation:
        'Lakeflow is an **umbrella name** for four components: Connect (ingestion), Pipelines (transformation), Designer (visual building) and Jobs (orchestration). You configure and run one of the components, never "Lakeflow" itself.',
    },
    {
      id: 'mcq-which-member',
      type: 'mcq',
      question:
        'A team ingests Salesforce data with a managed connector and refines the data into silver and gold tables with data-quality rules. The whole process must run every day at 6 a.m., retry twice on failure, and alert the on-call engineer if it still fails. Which Lakeflow component handles each part?',
      options: [
        {
          id: 'a',
          text: 'Lakeflow Connect ingests. Lakeflow Pipelines refines. Lakeflow Jobs schedules, retries and alerts.',
        },
        {
          id: 'b',
          text: 'Lakeflow Jobs ingests and refines. Lakeflow Connect schedules, retries and alerts.',
        },
        {
          id: 'c',
          text: 'Lakeflow Pipelines ingests, refines, schedules, retries and alerts on its own.',
        },
        {
          id: 'd',
          text: 'Lakeflow Designer ingests and refines. Lakeflow Pipelines schedules, retries and alerts.',
        },
      ],
      correct: ['a'],
      optionFeedback: {
        a: 'Connect loads the data, Pipelines builds the tables, and Jobs runs the whole process.',
        b: 'The roles are reversed. Connect ingests data, and Jobs schedules and alerts.',
        c: 'Pipelines builds the tables. The managed Salesforce connector belongs to Connect, and the schedule, retries and alerts for the whole process belong to Jobs.',
        d: 'Designer is a visual tool for building transformations, and scheduling the whole process is the work of Jobs, not Pipelines.',
      },
      explanation:
        'Match each requirement to a component. Loading data from Salesforce is ingestion, so it belongs to **Lakeflow Connect**. Building silver and gold tables with quality rules is transformation, so it belongs to **Lakeflow Pipelines**. The 6 a.m. schedule, the retries and the alert are orchestration, so they belong to **Lakeflow Jobs**.',
      examObjective:
        'Understand the core components of the Databricks Data Intelligence Platform, such as its architecture, Delta Lake, and Unity Catalog.',
    },
    {
      id: 'flash-four',
      type: 'flashcard',
      front: 'What are the four members of Lakeflow, and what does each one do?',
      back: '**Connect**: ingestion.\n**Pipelines**: transformation.\n**Designer**: building transformations visually.\n**Jobs**: orchestration.',
    },
    {
      id: 'recap',
      type: 'recap',
      title: 'You now know what Lakeflow is',
      points: [
        'Lakeflow is the **family name** for Databricks’ ingestion, transformation and orchestration tools.',
        '**Connect** gets data in, with managed or standard connectors.',
        '**Pipelines** builds tables from queries that declare their contents. The original name was *Delta Live Tables*.',
        '**Designer** builds transformations visually and generates the code.',
        '**Jobs** decides when work runs, in what order, and what happens on failure.',
        'A job can start a pipeline, so Jobs and Pipelines are often used together.',
      ],
      closing:
        'Next: the types of **compute** that run all this work, and how to choose between them. 💸',
    },
  ],
}
