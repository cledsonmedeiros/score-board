import { beforeEach, describe, expect, it } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { useScoreboardStore } from './scoreboard'

function seed(count = 14, weight: (i: number) => number = () => 5) {
  const store = useScoreboardStore()
  for (let i = 0; i < count; i++) {
    store.addPlayer(`Jogador ${i}`, weight(i)).id = `p${i}`
  }
  return store
}

const sizes = (teams: { members: unknown[] }[]) =>
  teams.map((team) => team.members.length)

describe('equipes: sobra e ajustes', () => {
  beforeEach(() => setActivePinia(createPinia()))

  it('quem sobra vira uma equipe incompleta a mais', () => {
    const store = seed()
    store.drawTeams(4, 'random')
    expect(sizes(store.allTeams)).toEqual([4, 4, 4, 2])
    expect(store.allTeams[3]!.name).toBe('EQUIPE 4')
    expect(store.matchTeamSize).toBe(4)
  })

  it('sem sobra não cria equipe extra', () => {
    const store = seed(12)
    store.drawTeams(4, 'random')
    expect(store.allTeams).toHaveLength(3)
  })

  it('lança erro quando não dá para formar 2 equipes', () => {
    const store = seed(4)
    expect(() => store.drawTeams(4)).toThrow(
      'Com 4 jogadores não dá para formar 2 equipes de 4.',
    )
  })

  it('move um jogador e atualiza o placar mantendo os pontos', () => {
    const store = seed()
    store.drawTeams(4, 'random')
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
    store.drawTeams(4, 'random')
    expect(store.movePlayer(store.allTeams[1]!.members[0]!.id, 1)).toBe(false)
  })
})

describe('divisão alternativa (todos jogam)', () => {
  beforeEach(() => setActivePinia(createPinia()))

  it('sugere 4/3/3 quando ela fica muito equilibrada', () => {
    // 4 jogadores de nível 3 e 6 de nível 4: 3+3+3+3 = 4+4+4 = 12.
    const store = seed(10, (i) => (i < 4 ? 3 : 4))
    store.drawTeams(4, 'balanced')
    expect(store.alternativeDraw).not.toBeNull()
    expect(sizes(store.alternativeDraw!).sort()).toEqual([3, 3, 4])

    expect(store.useAlternativeDraw()).toBe(true)
    expect(sizes(store.allTeams).sort()).toEqual([3, 3, 4])
    expect(store.matchTeamSize).toBeNull()
    expect(store.alternativeDraw).toBeNull()
  })

  it('não sugere quando a equipe de 3 ficaria mais fraca', () => {
    const store = seed(10)
    store.drawTeams(4, 'balanced')
    expect(store.alternativeDraw).toBeNull()
  })

  it('não sugere quando não há sobra', () => {
    const store = seed(12, (i) => (i < 4 ? 3 : 4))
    store.drawTeams(4, 'balanced')
    expect(store.alternativeDraw).toBeNull()
  })
})

describe('fim de partida: fila e equipe incompleta', () => {
  beforeEach(() => setActivePinia(createPinia()))

  it('após o sorteio, as 2 primeiras jogam e as demais formam a fila', () => {
    const store = seed()
    store.drawTeams(4, 'random')
    expect(store.teams.red.name).toBe('EQUIPE 1')
    expect(store.teams.blue.name).toBe('EQUIPE 2')
    expect(store.queue).toEqual(['EQUIPE 3', 'EQUIPE 4'])
  })

  it('com 4 equipes: quem perde vai para o fim da fila e a incompleta é completada pelo perdedor', () => {
    const store = seed()
    store.drawTeams(4, 'random')
    store.teams.red.score = 3

    // 1ª partida: EQUIPE 1 vence a EQUIPE 2.
    expect(store.planNextMatch('red').needed).toEqual({ red: 0, blue: 0 })
    store.finishMatch('red')
    expect(store.teams.blue.name).toBe('EQUIPE 3')
    expect(store.queue).toEqual(['EQUIPE 4', 'EQUIPE 2'])
    expect(store.teams.red.score).toBe(0)

    // 2ª partida: EQUIPE 1 vence a EQUIPE 3; entra a EQUIPE 4 (de 2).
    const plan = store.planNextMatch('red')
    expect(plan.rotation.incoming).toBe('EQUIPE 4')
    expect(plan.needed).toEqual({ red: 0, blue: 2 })
    const equipe3 = store.allTeams[2]!.members.map((m) => m.id)
    expect(plan.donors.map((m) => m.id)).toEqual(equipe3)
    expect(plan.guests.blue).toHaveLength(2)
    plan.guests.blue.forEach((guest) => expect(equipe3).toContain(guest.id))

    store.finishMatch('red', { blue: plan.guests.blue })
    expect(store.teams.blue.name).toBe('EQUIPE 4')
    expect(store.teams.blue.members).toHaveLength(2)
    expect(store.teams.blue.guests).toHaveLength(2)
    expect(store.queue).toEqual(['EQUIPE 2', 'EQUIPE 3'])
    // A equipe de origem dos emprestados não muda.
    expect(store.allTeams[2]!.members).toHaveLength(4)
    expect(store.allTeams[3]!.members).toHaveLength(2)

    // 3ª partida: a incompleta vence e fica; agora completa com quem perdeu (EQUIPE 1).
    const next = store.planNextMatch('blue')
    expect(next.rotation.incoming).toBe('EQUIPE 2')
    expect(next.needed).toEqual({ red: 0, blue: 2 })
    const equipe1 = store.allTeams[0]!.members.map((m) => m.id)
    next.guests.blue.forEach((guest) => expect(equipe1).toContain(guest.id))

    store.finishMatch('blue', { blue: next.guests.blue })
    expect(store.teams.red.name).toBe('EQUIPE 2')
    expect(store.teams.blue.guests!.map((g) => g.id)).toEqual(
      next.guests.blue.map((g) => g.id),
    )
    expect(store.queue).toEqual(['EQUIPE 3', 'EQUIPE 1'])
  })

  it('com só 2 equipes, a perdedora volta (revanche) e não há quem empreste', () => {
    const store = seed(7)
    store.drawTeams(4, 'random')
    expect(sizes(store.allTeams)).toEqual([4, 3])

    const plan = store.planNextMatch('red')
    expect(plan.rotation.incoming).toBe('EQUIPE 2')
    expect(plan.donors).toEqual([])
    expect(plan.guests.blue).toEqual([])
    store.finishMatch('red')
    expect(store.queue).toEqual([])
    expect(store.teams.blue.name).toBe('EQUIPE 2')
  })

  it('equipes montadas à mão não são completadas', () => {
    const store = seed(10)
    store.drawTeams(4, 'random')
    store.saveManualTeams(store.allTeams.map((team) => ({ ...team })))
    expect(store.matchTeamSize).toBeNull()
    store.finishMatch('red')
    expect(store.planNextMatch('red').needed).toEqual({ red: 0, blue: 0 })
  })

  it('a escolha manual das equipes em quadra ajusta a fila e tira os emprestados', () => {
    const store = seed()
    store.drawTeams(4, 'random')
    store.teams.blue.guests = [store.allTeams[2]!.members[0]!]

    store.setSelectedTeam('blue', store.allTeams[3]!)
    expect(store.teams.blue.name).toBe('EQUIPE 4')
    expect(store.teams.blue.guests).toEqual([])
    expect(store.queue).toEqual(['EQUIPE 3', 'EQUIPE 2'])
  })
})

describe('deficiências na transferência', () => {
  beforeEach(() => setActivePinia(createPinia()))

  it('exporta e importa as deficiências', () => {
    const store = seed(1)
    store.updatePlayer('p0', {
      deficiencies: { noServe: true, receiveTarget: false, lowMobility: true },
    })
    const { players } = store.decodePlayersBase64(store.exportPlayersBase64())
    const imported = store.buildImportedPlayer(players[0]!, 'x')
    expect(imported!.deficiencies).toEqual({
      noServe: true,
      receiveTarget: false,
      lowMobility: true,
    })
  })

  it('dados antigos, sem o campo, ficam sem deficiências', () => {
    const store = useScoreboardStore()
    const imported = store.buildImportedPlayer(
      { name: 'Antigo', weight: 5 },
      'x',
    )
    expect(imported!.deficiencies).toEqual({
      noServe: false,
      receiveTarget: false,
      lowMobility: false,
    })
  })
})
