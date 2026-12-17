export type Turns<A> = { round: number, actions: A[] }

// Each side sends its whole history, so a lost message or a reload heals on the next one.
export function merge<A>(local: Turns<A>, incoming: Turns<A>, accepts: (actions: A[]) => boolean) {
  if (incoming.round > local.round) return accepts(incoming.actions) ? incoming : local
  if (incoming.round < local.round || incoming.actions.length <= local.actions.length) return local
  const extends_ = local.actions.every((a, i) => JSON.stringify(a) === JSON.stringify(incoming.actions[i]))
  return extends_ && accepts(incoming.actions) ? incoming : local
}

export const isStale = <A>(local: Turns<A>, incoming: Turns<A>) =>
  incoming.round < local.round || (incoming.round === local.round && incoming.actions.length < local.actions.length)
