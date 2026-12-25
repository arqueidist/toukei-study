import { useEffect, useState } from 'react'
import { nextFsrsDueTimestamp, type FsrsCardMap } from './fsrs'

const MAX_WAKEUP_MS = 60_000
const WAKEUP_BUFFER_MS = 200

export function useFsrsNow(cards: FsrsCardMap | undefined): number {
  const [tick, setTick] = useState(() => Date.now())

  useEffect(() => {
    const refresh = () => setTick(Date.now())
    const onVisibility = () => {
      if (typeof document !== 'undefined' && document.visibilityState === 'visible') refresh()
    }
    window.addEventListener('focus', refresh)
    document.addEventListener('visibilitychange', onVisibility)

    const current = Date.now()
    const nextDue = nextFsrsDueTimestamp(cards, current)
    let timer: number | undefined
    if (nextDue !== null) {
      const delay = Math.max(0, nextDue - current)
      timer = window.setTimeout(refresh, Math.min(delay + WAKEUP_BUFFER_MS, MAX_WAKEUP_MS))
    }

    return () => {
      window.removeEventListener('focus', refresh)
      document.removeEventListener('visibilitychange', onVisibility)
      if (timer !== undefined) window.clearTimeout(timer)
    }
  }, [cards, tick])

  return tick
}
