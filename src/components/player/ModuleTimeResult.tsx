import { useModuleStats, useModuleTime } from '@/hooks/useStats'
import { formatMinutes } from '@/lib/courseTime'
import type { Module } from '@/types/content'

function difference(spent: number, estimated: number): string {
  if (spent === estimated) return 'same as estimated'
  return spent < estimated
    ? `${formatMinutes(estimated - spent)} less than estimated`
    : `${formatMinutes(spent - estimated)} more than estimated`
}

/**
 * Shown once every lesson in a module is completed: time spent compared with the
 * estimate. The wording and colors stay neutral, because slower is not worse.
 */
export function ModuleTimeResult({ certId, module }: { certId: string; module: Module }) {
  const stats = useModuleStats(certId, module)
  const time = useModuleTime(certId, module)

  const finished = stats.totalPlayable > 0 && stats.completedLessons >= stats.totalPlayable
  if (!finished || time.lessons.length === 0) return null

  return (
    <section className="rounded-2xl border border-slate-200 bg-surface p-5 shadow-sm">
      <p className="text-xs font-semibold uppercase tracking-wide text-good">
        Module completed
      </p>
      <h2 className="mt-1 text-lg font-bold text-ink">
        {module.title}: {formatMinutes(time.spent)} spent, {formatMinutes(time.estimated)}{' '}
        estimated
      </h2>
      <p className="mt-1 text-sm text-ink-soft">
        That is {difference(time.spent, time.estimated)}. The estimate is a guide, not a
        target: understanding matters more than speed.
      </p>
      {time.lessons.length < stats.totalPlayable && (
        <p className="mt-1 text-sm text-ink-faint">
          {time.lessons.length} of {stats.totalPlayable} lessons were timed. The other lessons
          are not included in these times.
        </p>
      )}
      <table className="mt-4 w-full text-left text-sm">
        <thead className="text-[11px] uppercase tracking-wide text-ink-faint">
          <tr>
            <th className="py-1 font-medium">Lesson</th>
            <th className="py-1 pl-3 text-right font-medium">Spent</th>
            <th className="py-1 pl-3 text-right font-medium">Estimated</th>
          </tr>
        </thead>
        <tbody className="tabular-nums text-ink-soft">
          {time.lessons.map((lesson) => (
            <tr key={lesson.id} className="border-t border-slate-100">
              <td className="py-1.5">{lesson.title}</td>
              <td className="whitespace-nowrap py-1.5 pl-3 text-right">
                {formatMinutes(lesson.spent)}
              </td>
              <td className="whitespace-nowrap py-1.5 pl-3 text-right">
                {formatMinutes(lesson.estimated)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  )
}
