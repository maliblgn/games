import { useEffect, useRef } from 'react'
import { isTouch } from '../shared/device'
import { createPulse } from '../shared/pulse'
import { useAccount } from './AuthGate'
import { db, reason } from './client'

// Tells the server where a member is: on arrival, on every move and once a minute while the page is in view.
export function useSeen(place: string) {
  const { status, username } = useAccount()
  const here = useRef(place)
  here.current = place
  const pulse = useRef<ReturnType<typeof createPulse>>(undefined)
  useEffect(() => {
    if (status !== 'member') return
    const mine = pulse.current = createPulse(() => {
      void db(supabase => supabase.rpc('seen', { p_place: here.current, p_touch: isTouch() })).then(({ error }) => {
        // A server without the function will not grow one while this page is open.
        if (reason(error) === 'missing') mine.stop()
      }, () => {})
    }, 60_000)
    return () => {
      mine.stop()
      pulse.current = undefined
    }
  }, [status, username])
  useEffect(() => pulse.current?.beat(), [place, status, username])
}
