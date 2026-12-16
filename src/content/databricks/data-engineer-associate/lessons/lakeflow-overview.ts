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
  title: 'Lakeflow: the word in front of everything',
  summary:
    'Lakeflow is not one tool — it is the family name for how you ingest, transform, and orchestrate data on Databricks. Meet all four members before you meet them individually.',
  status: 'complete',
  cards: [
    {
      id: 'hook',
      type: 'scenario',
      eyebrow: 'Why this matters',
      title: 'The prefix nobody explained',
      body: 'You open the Databricks console and start reading. **Lakeflow Jobs.** **Lakeflow Connect.** **Lakeflow pipelines.** The docs use the word *Lakeflow* constantly and never say what it means.\n\nSo you guess, and every one of those pages reads like a list of unrelated features instead of one product with four parts.',
      atWork:
        'Half of "I find the Databricks docs confusing" is really "nobody told me the shape of the product."',
    },
    {
      id: 'analogy-suite',
      type: 'analogy',
      title: 'A family name, not a tool',
      body: '**Lakeflow** works like *Office*. Nobody opens "Office"; you open Word, Excel or PowerPoint. *Office* is the family name that says those three belong and work together.\n\nLakeflow is the same. You never run "Lakeflow". You run one of the four Lakeflow members, and the family name tells you they are designed to hand work to each other.',
      mapping: [
        { from: 'Office (the suite)', to: 'Lakeflow (the family)' },
        { from: 'Word, Excel, PowerPoint', to: 'Connect, Pipelines, Designer, Jobs' },
        { from: 'Office apps share files and formats', to: 'Lakeflow members share Unity Catalog and hand off to each other' },
      ],
    },
    {
      id: 'concept-lakeflow',
      type: 'concept',
      title: 'What Lakeflow is',
      body: "**Lakeflow is Databricks' unified data engineering solution — one product family covering ingestion, transformation, and orchestration.**\n\nGetting data in, shaping it, and running it on a schedule used to mean three separate tools bolted together. Lakeflow puts all three jobs under one roof, on one governance layer.",
      takeaways: [
        'Lakeflow = **ingestion + transformation + orchestration**, as one family.',
        'Lakeflow is an umbrella name. There is no single "Lakeflow" button.',
        'Everything Lakeflow produces is governed by **Unity Catalog**.',
      ],
    },
    {
      id: 'diagram-family',
      type: 'diagram',
      title: 'The four members, and where each one sits',
      spec: {
        kind: 'flow',
        steps: [
          { label: 'Sources', sublabel: 'files, databases, SaaS apps, events', tone: 'neutral' },
          { label: 'Lakeflow Connect', sublabel: 'get the data in', tone: 'brand' },
          { label: 'Lakeflow Pipelines', sublabel: 'shape the data into trustworthy tables', tone: 'brand' },
          { label: 'Governed tables', sublabel: 'in Unity Catalog', tone: 'good' },
        ],
        arrows: ['ingest', 'transform', 'publish'],
      },
      caption:
        '**Lakeflow Jobs** is not a step in this line — it is the scheduler *around* it, deciding when each part runs and what happens when something fails. **Lakeflow Designer** is a visual way to build the middle step without writing the code yourself.',
    },
    {
      id: 'concept-connect',
      type: 'concept',
      title: 'Lakeflow Connect — getting data in',
      body: 'The **ingestion** member: built-in connectors that pull data from databases, enterprise SaaS applications, files and message buses into Unity Catalog tables.\n\n**Managed connectors** are fully hosted. Point a managed connector at Salesforce or SQL Server, give it credentials, and it ingests into streaming tables. After a first full load the connector picks up changes incrementally. **Standard connectors** (the exam guide’s term) are the customizable layer for files and streams, where you configure more yourself. The standard connectors are Auto Loader, `COPY INTO` (a SQL command that loads files into a table) and Structured Streaming (Spark’s streaming engine).',
      takeaways: [
        'Managed = Databricks runs the connector end to end. Standard = you configure the read.',
        'Module 2 is all about Lakeflow Connect.',
      ],
    },
    {
      id: 'concept-pipelines',
      type: 'concept',
      title: 'Lakeflow Pipelines — shaping the data',
      body: 'The **transformation** member. Instead of writing the steps in order, you declare **what each table should contain** as a query. The engine works out the dependency graph, processes only what is new, retries failures, and enforces your data-quality rules.\n\nLakeflow Pipelines is built on **Apache Spark Declarative Pipelines**, so you will also see it called *Lakeflow Spark Declarative Pipelines*.',
      takeaways: [
        'You describe the **destination**, not the procedure.',
        'The engine derives the order, the incremental reads, and the retries.',
      ],
    },
    {
      id: 'mistake-names',
      type: 'mistake',
      title: 'Lakeflow Pipelines has had four names',
      myth: '"Delta Live Tables, Lakeflow Spark Declarative Pipelines and Lakeflow pipelines are different products — I need to learn all three."',
      reality:
        'All three names mean the **same product**, renamed several times in 2025.\n\n**Delta Live Tables (DLT)** → **Lakeflow Declarative Pipelines** → **Lakeflow Spark Declarative Pipelines** → today’s docs say **Lakeflow pipelines**.\n\nOlder blog posts and courses say *DLT*. The exam guide says *Lakeflow Spark Declarative Pipelines*. Recognize all four names; the concept underneath never changed.',
    },
    {
      id: 'concept-jobs',
      type: 'concept',
      title: 'Lakeflow Jobs — running it all',
      body: 'The **orchestration** member. A **job** is a graph of **tasks**, with dependencies saying what must finish before what. A task can run a notebook, run a SQL query, refresh a dashboard or trigger a pipeline.\n\nJobs handles the schedule, retries, alerts and run history. Lakeflow Jobs was formerly called **Databricks Workflows** (and before that, Databricks Jobs).',
      takeaways: ['Module 4 is all about Lakeflow Jobs.'],
    },
    {
      id: 'concept-designer',
      type: 'concept',
      title: 'Lakeflow Designer — building it visually',
      body: 'The **visual** member: a drag-and-drop surface for building data preparation flows. You can also describe changes in plain language.\n\nDesigner is not a separate engine and not a toy. Designer produces a real Lakeflow pipeline, governed by Unity Catalog like any other; it only spares you writing the code.',
    },
    {
      id: 'mistake-jobs-vs-pipelines',
      type: 'mistake',
      title: 'The confusion that costs exam marks',
      myth: '"Lakeflow Jobs and Lakeflow Pipelines both run my data pipelines, so they are basically the same thing."',
      reality:
        'Pipelines and Jobs answer **different questions**.\n\n• **Lakeflow Pipelines** answers *what should these tables contain?*\n• **Lakeflow Jobs** answers *when does this run, in what order, and what happens if it fails?*\n\nPipelines and Jobs compose rather than compete: a job can contain a **pipeline task** that triggers a pipeline. Exam questions hinge on exactly this split.',
    },
    {
      id: 'check-umbrella',
      type: 'truefalse',
      statement: 'Lakeflow is a single service you configure and run.',
      answer: false,
      explanation:
        'Lakeflow is an **umbrella name** for four services: Connect, Pipelines, Designer and Jobs. You always work with one of the members; "Lakeflow" says they belong to the same family.',
    },
    {
      id: 'mcq-which-member',
      type: 'mcq',
      question:
        'A team ingests Salesforce data hourly with a managed connector and refines it into silver and gold tables with data-quality rules. The whole process must run at 6am, retry twice on failure, and alert on-call if it still fails. Which Lakeflow components are doing which part?',
      options: [
        {
          id: 'a',
          text: 'Lakeflow Connect ingests · Lakeflow Pipelines refines · Lakeflow Jobs schedules, retries, and alerts.',
        },
        {
          id: 'b',
          text: 'Lakeflow Jobs ingests and refines · Lakeflow Connect schedules and alerts.',
        },
        {
          id: 'c',
          text: 'Lakeflow Pipelines does all three — ingestion, refinement, and scheduling.',
        },
        {
          id: 'd',
          text: 'Lakeflow Designer ingests and refines · Lakeflow Pipelines schedules and alerts.',
        },
      ],
      correct: ['a'],
      optionFeedback: {
        a: 'Each requirement lands on the member built for it: Connect gets the data in, Pipelines shapes the data, Jobs runs the whole process.',
        b: 'Backwards. Connect ingests; Jobs orchestrates.',
        c: 'Pipelines shapes tables, but it does not own the schedule, the retry policy, or the alerting — those belong to Jobs.',
        d: 'Designer is a visual way to *author* a pipeline, not a scheduler.',
      },
      explanation:
        'Map the verbs: **get the data in** → Connect. **Shape the data** → Pipelines. **Decide when the work runs and what happens on failure** → Jobs.',
      examObjective:
        'Understand the core components of the Databricks Data Intelligence Platform, such as its architecture, Delta Lake, and Unity Catalog.',
    },
    {
      id: 'flash-four',
      type: 'flashcard',
      front: 'Name the four members of Lakeflow and the job each one does.',
      back: '**Connect** — ingestion.\n**Pipelines** — transformation.\n**Designer** — visual authoring.\n**Jobs** — orchestration.',
    },
    {
      id: 'recap',
      type: 'recap',
      title: 'You now know what the word means',
      points: [
        'Lakeflow is a **family name**: ingestion, transformation, orchestration.',
        '**Connect** gets data in — managed and standard connectors.',
        '**Pipelines** declares what tables should contain; formerly *Delta Live Tables*.',
        '**Designer** builds pipelines visually; the output is a real pipeline.',
        '**Jobs** decides when things run, in what order, and what happens on failure.',
        'Pipelines answers *what*; Jobs answers *when*. The two compose.',
      ],
      closing:
        'Every "Lakeflow ___" you meet from here is one of these four members. Next: the machines that actually do the work. 💸',
    },
  ],
}
