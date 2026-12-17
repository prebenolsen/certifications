import { useCallback, useEffect, useRef, useState } from 'react'

/** No input for this long means the learner is away, not reading. */
const IDLE_AFTER_MS = 2 * 60 * 1000
/** How often the counted time is handed over to be saved. */
const SAVE_EVERY_SECONDS = 15
/** A longer gap between two ticks means the computer slept. */
const MAX_TICK_MS = 5000

const ACTIVITY_EVENTS = ['pointerdown', 'pointermove', 'keydown', 'wheel', 'touchmove'] as const

/**
 * Counts seconds of active time while `running`. Pauses when the tab is hidden
 * or the learner has been inactive for two minutes.
 *
 * `unsaved` is the seconds not yet passed to `onSave`, so the caller can add them
 * to the saved total for a live display. `discard` throws those seconds away.
 */
export function useActiveSeconds(
  running: boolean,
  onSave: (seconds: number) => void,
): { unsaved: number; discard: () => void } {
  const [unsaved, setUnsaved] = useState(0)
  const countedMsRef = useRef(0)
  const onSaveRef = useRef(onSave)
  onSaveRef.current = onSave

  useEffect(() => {
    if (!running) return
    countedMsRef.current = 0
    let lastTick = Date.now()
    let lastActivity = Date.now()

    const onActivity = () => {
      lastActivity = Date.now()
    }
    const save = () => {
      const seconds = Math.floor(countedMsRef.current / 1000)
      if (seconds === 0) return
      countedMsRef.current -= seconds * 1000
      setUnsaved(0)
      onSaveRef.current(seconds)
    }
    const tick = () => {
      const now = Date.now()
      const elapsed = now - lastTick
      lastTick = now
      const active =
        !document.hidden && now - lastActivity < IDLE_AFTER_MS && elapsed < MAX_TICK_MS
      if (!active) return
      countedMsRef.current += elapsed
      if (countedMsRef.current >= SAVE_EVERY_SECONDS * 1000) save()
      else setUnsaved(Math.floor(countedMsRef.current / 1000))
    }
    const onVisibility = () => {
      if (document.hidden) save()
      else onActivity()
    }

    const timer = window.setInterval(tick, 1000)
    for (const name of ACTIVITY_EVENTS) window.addEventListener(name, onActivity, { passive: true })
    document.addEventListener('visibilitychange', onVisibility)
    return () => {
      window.clearInterval(timer)
      for (const name of ACTIVITY_EVENTS) window.removeEventListener(name, onActivity)
      document.removeEventListener('visibilitychange', onVisibility)
      save()
    }
  }, [running])

  const discard = useCallback(() => {
    countedMsRef.current = 0
    setUnsaved(0)
  }, [])

  return { unsaved, discard }
}
