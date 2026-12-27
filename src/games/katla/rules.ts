import type { Random } from '../../shared/seed'
export type Direction = 'left' | 'right' | 'up' | 'down'
export function slide(board: number[], dir: Direction) {
  const cells = Array<number>(16).fill(0),
    paths: { from: number; to: number }[] = [],
    merged: number[] = []
  let points = 0
  for (let line = 0; line < 4; line++) {
    const at = (i: number) => {
      const offset = dir === 'right' || dir === 'down' ? 3 - i : i
      return dir === 'left' || dir === 'right' ? line * 4 + offset : line + 4 * offset
    }
    let used = 0
    for (let i = 0; i < 4; i++) {
      const from = at(i),
        value = board[from]
      if (!value) continue
      const prev = at(used - 1)
      const join = used > 0 && cells[prev] === value && !merged.includes(prev)
      const to = join ? prev : at(used++)
      paths.push({ from, to })
      cells[to] += value
      if (join) {
        points += cells[to]
        merged.push(to)
      }
    }
  }
  return { cells, paths, points, merged, changed: paths.some((p) => p.from !== p.to) }
}
export function spawn(board: number[], random: Random) {
  const free = board.flatMap((v, i) => (v ? [] : [i]))
  const cells = board.slice()
  if (free.length) cells[free[Math.floor(random() * free.length)]] = random() < 0.9 ? 2 : 4
  return cells
}
export const stuck = (cells: number[]) => !cells.includes(0) && !slide(cells, 'up').changed && !slide(cells, 'left').changed
export function rescue(cells: number[]) {
  const next = cells.map((v) => (v <= 4 ? 0 : v))
  if (stuck(next)) next[next.indexOf(Math.min(...next))] = 0
  return next
}
export const curtain = (cells: number[]) => Math.max(1, Math.log2(Math.max(...cells)) - 4)
