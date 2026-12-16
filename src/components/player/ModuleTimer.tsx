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
}: {
  certId: string
  module: Module
  lesson: Lesson
  /** False when the lesson was completed on an earlier visit. */
  timed: boolean
  paused: boolean
}) {
  const { getLessonSeconds, addLessonSeconds } = useProgress()
  const [hidden, setHidden] = useState(loadHidden)
  const onSave = useCallback(
    (seconds: number) => addLessonSeconds(certId, lesson.id, seconds),
    [addLessonSeconds, certId, lesson.id],
  )
  const unsaved = useActiveSeconds(timed && !paused, onSave)
  const moduleTime = useModuleTime(certId, module)

  const toggle = () => {
    setHidden(!hidden)
    saveHidden(!hidden)
  }

  const count = moduleTime.lessons.length

  return (
    <div className="flex items-center justify-between gap-3 border-b border-slate-200 bg-surface px-4 py-1.5 text-xs text-ink-faint">
      {hidden ? (
        <span />
      ) : (
        <div className="flex min-w-0 flex-wrap gap-x-4 gap-y-0.5 tabular-nums">
          <span>
            {timed ? (
              <>
                This lesson:{' '}
                <span className="font-semibold text-ink-soft">
                  {clock((getLessonSeconds(certId, lesson.id) ?? 0) + unsaved)}
                </span>{' '}
                spent, {formatMinutes(lessonMinutes(lesson))} estimated
              </>
            ) : (
              'This lesson is already completed, so it is not timed again'
            )}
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
