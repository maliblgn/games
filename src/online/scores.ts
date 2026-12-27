import { onScore } from '../shared/records'
import { supabase } from './client'

const games = {
  'gravity-type:record': 'gravity-type',
  'glitch-matrix:classic': 'glitch-matrix-classic',
  'glitch-matrix:ordered': 'glitch-matrix-ordered',
  'orbit-pulse:record': 'orbit-pulse',
  'atilim:record': 'atilim',
  'yanki:record': 'yanki',
  'balyoz:record': 'balyoz',
  'ayna:record': 'ayna',
  'kutup:record': 'kutup',
  'kule:record': 'kule',
  'topak:record': 'topak',
  'seksek:record': 'seksek',
  'tugla:record': 'tugla',
  'kivrim:record': 'kivrim',
  'yerlestir:record': 'yerlestir',
  'katla:record': 'katla',
  'mayin:record': 'mayin',
  'sise:record': 'sise',
  'bes-harf:record': 'bes-harf',
} as const

export function reportScores() {
  onScore((key, score) => {
    const points = Math.floor(score)
    if (!(points > 0)) return
    // The request is only sent once awaited or chained; a lost score is not worth interrupting play.
    supabase.rpc('submit_score', { p_game: games[key], p_score: points }).then(({ error }) => {
      if (error) console.warn('score not saved:', error.message)
    })
  })
}
