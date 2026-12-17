import { useCallback, useState } from 'react'
import { useProgress } from '@/context/ProgressContext'
import { useActiveSeconds } from '@/hooks/useActiveSeconds'
import { useModuleTime } from '@/hooks/useStats'
import { formatMinutes, lessonMinutes } from '@/lib/courseTime'
import type { Lesson, Module } from '@/types/content'

const HIDDEN_KEY = 'certifications.timer.hidden'

function loadHidden(): boolean {
  try {
    return localStorage.getItem(HIDDEN_KEY) === '1'
  } catch {
    return false
  }
}

function saveHidden(hidden: boolean) {
  try {
    localStorage.setItem(HIDDEN_KEY, hidden ? '1' : '0')
  } catch {
    // The choice just is not remembered.
  }
}

function clock(seconds: number): string {
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`
}

/**
 * Time spent compared with the estimate, for this lesson and for the module so
 * far. Hiding the timer only hides it: the time is still measured, so the
 * result at the end of the module stays complete.
 */
export function ModuleTimer({
  certId,
  module,
  lesson,
  timed,
  paused,
  onReset,
}: {
  certId: string
  module: Module
  lesson: Lesson
  /** False when the lesson was completed on an earlier visit and not reset since. */
  timed: boolean
  paused: boolean
  /** The lesson's time was set to zero, so the lesson is timed from here. */
  onReset: () => void
}) {
  const { getLessonSeconds, addLessonSeconds, resetLessonSeconds } = useProgress()
  const [hidden, setHidden] = useState(loadHidden)
  const onSave = useCallback(
    (seconds: number) => addLessonSeconds(certId, lesson.id, seconds),
    [addLessonSeconds, certId, lesson.id],
  )
  const { unsaved, discard } = useActiveSeconds(timed && !paused, onSave)
  const moduleTime = useModuleTime(certId, module)

  const toggle = () => {
    setHidden(!hidden)
    saveHidden(!hidden)
  }

  const saved = getLessonSeconds(certId, lesson.id)
  const spent = (saved ?? 0) + unsaved

  const reset = () => {
    const message =
      `Reset the time for "${lesson.title}" to 0:00? ` +
      'Your progress and answers are not affected.'
    if (spent > 0 && !window.confirm(message)) return
    discard()
    resetLessonSeconds(certId, lesson.id)
    onReset()
  }

  const count = moduleTime.lessons.length

  return (
    <div className="flex items-center justify-between gap-3 border-b border-slate-200 bg-surface px-4 py-1.5 text-xs text-ink-faint">
      {hidden ? (
        <span />
      ) : (
        <div className="flex min-w-0 flex-wrap gap-x-4 gap-y-0.5 tabular-nums">
          <span>
            {timed || saved !== undefined ? (
              <>
                This lesson:{' '}
                <span className="font-semibold text-ink-soft">
                  {clock(spent)}
                </span>{' '}
                spent, {formatMinutes(lessonMinutes(lesson))} estimated
                {!timed && ' (completed, timer stopped)'}
              </>
            ) : (
              'This lesson was completed without a timer'
            )}{' '}
            <button
              type="button"
              onClick={reset}
              className="rounded px-1 font-medium text-ink-soft underline hover:bg-slate-100"
            >
              {timed ? 'Reset' : 'Time again'}
            </button>
          </span>
          {count > 0 && (
            <span>
              {count} completed lesson{count === 1 ? '' : 's'} in this module:{' '}
              <span className="font-semibold text-ink-soft">
                {formatMinutes(moduleTime.spent)}
              </span>{' '}
              spent, {formatMinutes(moduleTime.estimated)} estimated
            </span>
          )}
        </div>
      )}
      <button
        type="button"
        onClick={toggle}
        className="flex-none rounded-lg px-2 py-0.5 font-medium text-ink-soft hover:bg-slate-100"
      >
        {hidden ? 'Show timer' : 'Hide timer'}
      </button>
    </div>
  )
}
