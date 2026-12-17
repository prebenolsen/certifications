import type { Certification } from '@/types/content'
import { whatIsDatabricksLesson } from './lessons/what-is-databricks'
import { howSparkRunsLesson } from './lessons/how-spark-runs'
import { lakehouseFoundationsLesson } from './lessons/lakehouse-foundations'
import { deltaHistoryMaintenanceLesson } from './lessons/delta-history-maintenance'
import { unityCatalogObjectsLesson } from './lessons/unity-catalog-objects'
import { lakeflowOverviewLesson } from './lessons/lakeflow-overview'
import { computeChoicesLesson } from './lessons/compute-choices'
import { clusterConfigurationLesson } from './lessons/cluster-configuration'
import { workspaceNotebooksLesson } from './lessons/workspace-notebooks'
import { ingestionPatternsLesson } from './lessons/ingestion-patterns'
import { readingFilesLesson } from './lessons/reading-files'
import { copyIntoLesson } from './lessons/copy-into'
import { streamingBasicsLesson } from './lessons/streaming-basics'
import { autoLoaderLesson } from './lessons/auto-loader'
import { lakeflowConnectLesson } from './lessons/lakeflow-connect'
import { jdbcRestIngestionLesson } from './lessons/jdbc-rest-ingestion'
import { bronzeToSilverLesson } from './lessons/bronze-to-silver'
import { sqlAndPysparkTogetherLesson } from './lessons/sql-and-pyspark-together'
import { joinsUnionsLesson } from './lessons/joins-unions'
import { reshapingDataLesson } from './lessons/reshaping-data'
import { nestedDataLesson } from './lessons/nested-data'
import { dedupAggregationLesson } from './lessons/dedup-aggregation'
import { deltaWritesMergeLesson } from './lessons/delta-writes-merge'
import { goldLayerLesson } from './lessons/gold-layer'
import { lakeflowPipelinesLesson } from './lessons/lakeflow-pipelines'
import { pipelinesInPracticeLesson } from './lessons/pipelines-in-practice'
import { jobsTasksDagLesson } from './lessons/jobs-tasks-dag'
import { jobParametersLesson } from './lessons/job-parameters'
import { controlFlowLesson } from './lessons/control-flow'
import { triggersSchedulingLesson } from './lessons/triggers-scheduling'
import { jobNotificationsLesson } from './lessons/job-notifications'
import { gitFoldersLesson } from './lessons/git-folders'
import { assetBundlesLesson } from './lessons/asset-bundles'
import { cliAndCicdLesson } from './lessons/cli-and-cicd'
import { sparkUiBottlenecksLesson } from './lessons/spark-ui-bottlenecks'
import { sparkTuningBasicsLesson } from './lessons/spark-tuning-basics'
import { cachingLesson } from './lessons/caching'
import { monitoringJobsLesson } from './lessons/monitoring-jobs'
import { liquidClusteringLesson } from './lessons/liquid-clustering'
import { clusterTroubleshootingLesson } from './lessons/cluster-troubleshooting'
import { managedExternalTablesLesson } from './lessons/managed-external-tables'
import { accessControlLesson } from './lessons/access-control'
import { fineGrainedSecurityLesson } from './lessons/fine-grained-security'
import { lineageAuditSharingLesson } from './lessons/lineage-audit-sharing'

/**
 * Databricks Certified Data Engineer Associate.
 *
 * Seven modules mirroring the seven official exam sections (already a natural
 * learning arc: platform → ingest → transform → orchestrate → ship → tune →
 * secure). Spark tuning belongs to exam Section 3 but is taught alongside the
 * Spark UI material in module 6, where it lands better.
 */
export const dataEngineerAssociate: Certification = {
  id: 'databricks-data-engineer-associate',
  title: 'Databricks Certified Data Engineer Associate',
  provider: 'Databricks',
  summary:
    'Build production data pipelines on the Databricks Data Intelligence Platform: ingestion with Auto Loader and Lakeflow Connect, PySpark transformations, Lakeflow Jobs orchestration, CI/CD with Asset Bundles, performance tuning, and Unity Catalog governance.',
  officialUrl:
    'https://www.databricks.com/learn/certification/data-engineer-associate',
  examFacts: {
    questions: 45,
    minutes: 90,
    passingNote: 'Multiple-choice, online or test-center proctored. USD 200.',
    validityYears: 2,
  },
  modules: [
    {
      id: 'platform',
      order: 1,
      title: 'The Data Intelligence Platform',
      summary:
        'What Databricks is and how Spark runs your code; the lakehouse, Delta Lake history and maintenance, and Unity Catalog’s object model; what Lakeflow is; choosing and configuring compute; and working in notebooks.',
      examSections: ['Section 1'],
      icon: '🧠',
      lessons: [
        whatIsDatabricksLesson,
        howSparkRunsLesson,
        lakehouseFoundationsLesson,
        deltaHistoryMaintenanceLesson,
        unityCatalogObjectsLesson,
        lakeflowOverviewLesson,
        computeChoicesLesson,
        clusterConfigurationLesson,
        workspaceNotebooksLesson,
      ],
    },
    {
      id: 'ingestion',
      order: 2,
      title: 'Ingesting Data',
      summary:
        'Batch, streaming and incremental patterns: reading files, COPY INTO, Structured Streaming basics, Auto Loader, Lakeflow Connect, and custom code that pulls data over JDBC or from REST APIs.',
      examSections: ['Section 2'],
      icon: '📥',
      lessons: [
        ingestionPatternsLesson,
        readingFilesLesson,
        copyIntoLesson,
        streamingBasicsLesson,
        autoLoaderLesson,
        lakeflowConnectLesson,
        jdbcRestIngestionLesson,
      ],
    },
    {
      id: 'transformation',
      order: 3,
      title: 'Transforming with PySpark & SQL',
      summary:
        'Bronze to silver to gold: cleaning, SQL and PySpark side by side, joins, reshaping and nested data, deduplication and aggregation, Delta writes and MERGE, the gold tables and views that serve BI, and building and running Lakeflow pipelines.',
      examSections: ['Section 3'],
      icon: '🔄',
      lessons: [
        bronzeToSilverLesson,
        sqlAndPysparkTogetherLesson,
        joinsUnionsLesson,
        reshapingDataLesson,
        nestedDataLesson,
        dedupAggregationLesson,
        deltaWritesMergeLesson,
        goldLayerLesson,
        lakeflowPipelinesLesson,
        pipelinesInPracticeLesson,
      ],
    },
    {
      id: 'orchestration',
      order: 4,
      title: 'Orchestrating with Lakeflow Jobs',
      summary:
        'Jobs, tasks and the DAG; parameters and task values; retries, branching and loops; triggers and schedules; and notifications and alerts.',
      examSections: ['Section 4'],
      icon: '🗓️',
      lessons: [
        jobsTasksDagLesson,
        jobParametersLesson,
        controlFlowLesson,
        triggersSchedulingLesson,
        jobNotificationsLesson,
      ],
    },
    {
      id: 'cicd',
      order: 5,
      title: 'CI/CD & Asset Bundles',
      summary:
        'Git folders for versioned notebooks, bundles to package and promote whole pipelines across dev, test and prod, and the Databricks CLI, which deploys bundles from a CI/CD pipeline.',
      examSections: ['Section 5'],
      icon: '🚀',
      lessons: [
        gitFoldersLesson,
        assetBundlesLesson,
        cliAndCicdLesson,
      ],
    },
    {
      id: 'optimization',
      order: 6,
      title: 'Optimization & Troubleshooting',
      summary:
        'Finding bottlenecks in the Spark UI and query profile, the main Spark settings and Adaptive Query Execution, caching, monitoring jobs, data layout with Liquid Clustering, and fixing clusters that fail to start, have library conflicts or run out of memory.',
      examSections: ['Section 3', 'Section 6'],
      icon: '🔬',
      lessons: [
        sparkUiBottlenecksLesson,
        sparkTuningBasicsLesson,
        cachingLesson,
        monitoringJobsLesson,
        liquidClusteringLesson,
        clusterTroubleshootingLesson,
      ],
    },
    {
      id: 'governance',
      order: 7,
      title: 'Governance & Security',
      summary:
        'Managed and external tables, granting privileges and how objects inherit them, limiting access to rows and columns with row filters, column masks and tag-based policies (ABAC), and lineage, audit logs and data sharing.',
      examSections: ['Section 7'],
      icon: '🔐',
      lessons: [
        managedExternalTablesLesson,
        accessControlLesson,
        fineGrainedSecurityLesson,
        lineageAuditSharingLesson,
      ],
    },
  ],
}
