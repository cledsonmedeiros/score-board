import { beforeEach, describe, expect, it } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { useScoreboardStore } from './scoreboard'

describe('bench (quem fica de fora)', () => {
  beforeEach(() => setActivePinia(createPinia()))

  it('keeps the bench in the store after a draw with 3 teams', () => {
    const store = useScoreboardStore()
    for (let i = 0; i < 14; i++) store.addPlayer(`Jogador ${i}`, 5).id = `p${i}`
    store.drawTeams(3, 'random', 4)
    expect(store.allTeams).toHaveLength(3)
    expect(store.bench).toHaveLength(2)
  })

  it('clears the bench on manual teams', () => {
    const store = useScoreboardStore()
    for (let i = 0; i < 14; i++) store.addPlayer(`Jogador ${i}`, 5).id = `p${i}`
    store.drawTeams(3, 'random', 4)
    store.saveManualTeams(store.allTeams)
    expect(store.bench).toEqual([])
  })
})
