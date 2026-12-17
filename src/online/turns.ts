export type Turns<A> = { round: number, actions: A[] }

type Rules<A> = {
  legal: (actions: A[]) => boolean
  // Who is to move after these actions, or null once the game is decided.
  turn: (actions: A[]) => 0 | 1 | null
}

// Each side sends its whole history, so a lost message or a reload heals on the next one.
// A peer may only add its own move or start a rematch of a finished game, unless we have nothing yet.
export function merge<A>(local: Turns<A>, incoming: Turns<A>, peer: 0 | 1, { legal, turn }: Rules<A>) {
  const blank = local.round === 1 && !local.actions.length
  if (incoming.round < local.round || !legal(incoming.actions)) return local
  if (incoming.round > local.round) {
    const rematch = incoming.round === local.round + 1 && !incoming.actions.length && turn(local.actions) === null
    return blank || rematch ? incoming : local
  }
  if (incoming.actions.length <= local.actions.length) return local
  if (!local.actions.every((a, i) => JSON.stringify(a) === JSON.stringify(incoming.actions[i]))) return local
  const ownMove = incoming.actions.length === local.actions.length + 1 && turn(local.actions) === peer
  return !local.actions.length || ownMove ? incoming : local
}

export const isStale = <A>(local: Turns<A>, incoming: Turns<A>) =>
  incoming.round < local.round || (incoming.round === local.round && incoming.actions.length < local.actions.length)
