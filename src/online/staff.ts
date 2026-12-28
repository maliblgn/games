import { useEffect, useState } from 'react'
import { useAccount } from './AuthGate'
import { db } from './client'

let asked: { name: string, answer: Promise<boolean | null> } | null = null
// Once per account and visit. A failed question is not remembered.
function askStaff(name: string) {
  if (asked?.name === name) return asked.answer
  const answer = db(supabase => supabase.rpc('is_staff')).then(({ data, error }) => error ? null : data === true, () => null)
  const mine = asked = { name, answer }
  void answer.then(value => { if (value === null && asked === mine) asked = null })
  return answer
}

// undefined while asking, null when the question failed. Only decides what is shown: the server checks for itself.
export function useStaff(wanted = true) {
  const { status, username } = useAccount()
  const [staff, setStaff] = useState<boolean | null>()
  useEffect(() => {
    if (!wanted || status !== 'member') return
    let current = true
    void askStaff(username).then(value => { if (current) setStaff(value) })
    return () => { current = false }
  }, [wanted, status, username])
  return staff
}
