import type { Reason } from '../online/client'
import { problems } from './api'

export function Problem({ why, onRetry }: { why: Reason, onRetry: () => void }) {
  return <div className="admin-problem" role="alert"><p>{problems[why]}</p>
    {why === 'failed' && <button className="btn" onClick={onRetry}>Tekrar dene</button>}</div>
}
