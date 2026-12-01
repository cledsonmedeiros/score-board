import { beforeEach, describe, expect, it } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { useScoreboardStore } from './scoreboard'

function seed(count = 14) {
  const store = useScoreboardStore()
  for (let i = 0; i < count; i++) {
    store.addPlayer(`Jogador ${i}`, 5).id = `p${i}`
  }
  return store
}

describe('equipes: sobra e ajustes', () => {
  beforeEach(() => setActivePinia(createPinia()))

  it('quem sobra vira uma equipe a mais', () => {
    const store = seed()
    store.drawTeams(3, 'random', 4)
    expect(store.allTeams.map((t) => t.members.length)).toEqual([4, 4, 4, 2])
    expect(store.allTeams[3]!.name).toBe('EQUIPE 4')
  })

  it('sem sobra não cria equipe extra', () => {
    const store = seed(12)
    store.drawTeams(3, 'random', 4)
    expect(store.allTeams).toHaveLength(3)
  })

  it('move um jogador e atualiza o placar mantendo os pontos', () => {
    const store = seed()
    store.drawTeams(3, 'random', 4)
    store.teams.red.score = 7
    const moved = store.allTeams[0]!.members[0]!.id
    expect(store.movePlayer(moved, 3)).toBe(true)
    expect(store.allTeams[0]!.members).toHaveLength(3)
    expect(store.allTeams[3]!.members.at(-1)!.id).toBe(moved)
    expect(store.teams.red.members.map((m) => m.id)).not.toContain(moved)
    expect(store.teams.red.score).toBe(7)
  })

  it('não move para a mesma equipe', () => {
    const store = seed()
    store.drawTeams(3, 'random', 4)
    expect(store.movePlayer(store.allTeams[1]!.members[0]!.id, 1)).toBe(false)
  })
})
