import { Link, useParams } from 'react-router-dom'
import {
  certContentCounts,
  certificationStatus,
  explainersForCert,
  getCertification,
  moduleStatus,
} from '@/content/registry'
import { useCertStats, useModuleStats } from '@/hooks/useStats'
import { useProgress } from '@/context/ProgressContext'
import { formatMinutes, moduleMinutes } from '@/lib/courseTime'
import { ProgressBar } from '@/components/layout/ProgressBar'
import { StatusBadge } from '@/components/layout/StatusBadge'
import { ExplainerCard } from '@/components/layout/ExplainerCard'
import { NotFound } from './NotFound'
import type { Certification, Module } from '@/types/content'

export function CertificationPage() {
  const { certId = '' } = useParams()
  const cert = getCertification(certId)
  if (!cert) return <NotFound />
  return <CertificationView cert={cert} />
}

function CertificationView({ cert }: { cert: Certification }) {
  const stats = useCertStats(cert)
  const status = certificationStatus(cert)
  const content = certContentCounts(cert)
  return (
    <div className="space-y-8">
      <nav className="text-sm">
        <Link to="/" className="text-accent hover:underline">
          ← All certifications
        </Link>
      </nav>

      <header>
        <div className="flex flex-wrap items-center gap-2">
          <p className="text-xs font-semibold uppercase tracking-wide text-ink-faint">
            {cert.provider}
          </p>
          {status !== 'complete' && <StatusBadge status={status} />}
        </div>
        <h1 className="mt-1 text-2xl font-extrabold text-ink sm:text-3xl">
          {cert.title}
        </h1>
        <p className="mt-3 max-w-2xl text-base text-ink-soft">{cert.summary}</p>
        <a
          href={cert.officialUrl}
          target="_blank"
          rel="noreferrer"
          className="mt-2 inline-block text-sm font-medium text-accent hover:underline"
        >
          {cert.examFacts ? 'Official exam guide ↗' : 'Official documentation ↗'}
        </a>
        {status !== 'complete' && (
          <p className="mt-3 max-w-2xl rounded-xl bg-warn-soft px-4 py-3 text-sm text-ink-soft">
            This track is still being written — {content.authored} of{' '}
            {content.total} lessons are ready. The rest arrives a module at a
            time; everything below marked <em>Coming soon</em> is scoped but not
            yet authored.
          </p>
        )}
        <div className="mt-5 max-w-md">
          <div className="mb-1.5 flex justify-between text-xs text-ink-faint">
            <span>Overall progress</span>
            <span>
              {stats.completedLessons}/{stats.totalPlayable} lessons complete
            </span>
          </div>
          <ProgressBar value={stats.progress} tone="good" />
        </div>
      </header>

      <StrugglesBanner certId={cert.id} />

      <section className="grid gap-4 sm:grid-cols-2">
        {cert.modules.map((module) => (
          <ModuleCard key={module.id} certId={cert.id} module={module} />
        ))}
      </section>

      <Explainers certId={cert.id} />
    </div>
  )
}

/**
 * Visual explainers attached to this track. Placed after the modules: it is a
 * companion to the lessons, not a step in them.
 */
function Explainers({ certId }: { certId: string }) {
  const found = explainersForCert(certId)
  if (found.length === 0) return null
  return (
    <section className="space-y-3">
      <div>
        <h2 className="text-lg font-bold text-ink">
          {found.length === 1 ? 'Visual explainer' : 'Visual explainers'}
        </h2>
        <p className="mt-1 max-w-2xl text-sm text-ink-soft">
          Not part of the track — no progress, no questions. Worth twenty
          minutes if the shape of the platform has not clicked yet.
        </p>
      </div>
      {found.map((explainer) => (
        <ExplainerCard key={explainer.id} explainer={explainer} />
      ))}
    </section>
  )
}

function ModuleCard({ certId, module }: { certId: string; module: Module }) {
  const stats = useModuleStats(certId, module)
  const hasContent = stats.totalPlayable > 0

  return (
    <Link
      to={`/cert/${certId}/module/${module.id}`}
      className="flex flex-col rounded-2xl border border-slate-200 bg-surface p-5 shadow-sm transition hover:border-brand hover:shadow-md"
    >
      <div className="flex items-start justify-between gap-3">
        <span className="text-3xl" aria-hidden>
          {module.icon}
        </span>
        <StatusBadge status={moduleStatus(module)} />
      </div>
      <h3 className="mt-3 text-base font-bold text-ink">
        <span className="text-ink-faint">Module {module.order}.</span>{' '}
        {module.title}
      </h3>
      <p className="mt-1.5 flex-1 text-sm text-ink-soft">{module.summary}</p>
      <div className="mt-4">
        <div className="mb-1 flex justify-between text-[11px] text-ink-faint">
          {hasContent && (
            <>
              <span>Estimated time {formatMinutes(moduleMinutes(module))}</span>
              <span>
                {stats.completedLessons}/{stats.totalPlayable} lessons
              </span>
            </>
          )}
        </div>
        {hasContent ? (
          <ProgressBar value={stats.progress} />
        ) : (
          <p className="text-[11px] italic text-ink-faint">Content coming soon</p>
        )}
      </div>
    </Link>
  )
}

/**
 * Only shown once there is something to review. An empty targeted-review link
 * teaches the learner that the feature is decorative.
 */
function StrugglesBanner({ certId }: { certId: string }) {
  const { getStruggleQuestions } = useProgress()
  const missed = getStruggleQuestions(certId).length
  if (missed === 0) return null

  return (
    <Link
      to={`/cert/${certId}/quiz/struggles`}
      className="block rounded-2xl border border-accent/30 bg-accent-soft p-5 transition hover:border-accent"
    >
      <p className="text-xs font-semibold uppercase tracking-wide text-accent">
        Targeted review
      </p>
      <h2 className="mt-1 text-lg font-bold text-ink">Learn what you struggle with</h2>
      <p className="mt-1 text-sm text-ink-soft">
        {missed} question{missed === 1 ? '' : 's'} you have missed, worst first.
      </p>
    </Link>
  )
}
