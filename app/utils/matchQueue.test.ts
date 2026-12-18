import { describe, expect, it } from 'vitest'
import { missingPlayers, rotateAfterMatch, syncQueue } from './matchQueue'

describe('rotateAfterMatch', () => {
  it('quem perde vai para o fim da fila e entra a primeira', () => {
    const rotation = rotateAfterMatch(
      { red: 'A', blue: 'B', queue: ['C', 'D'] },
      'red',
    )
    expect(rotation).toMatchObject({
      red: 'A',
      blue: 'C',
      queue: ['D', 'B'],
      incomingColor: 'blue',
      loser: 'B',
      incoming: 'C',
    })
  })

  it('a equipe que entra fica com a cor de quem perdeu', () => {
    const rotation = rotateAfterMatch(
      { red: 'A', blue: 'B', queue: ['C'] },
      'blue',
    )
    expect(rotation).toMatchObject({ red: 'C', blue: 'B', queue: ['A'] })
  })

  it('com 2 equipes, a perdedora volta (revanche)', () => {
    const rotation = rotateAfterMatch({ red: 'A', blue: 'B', queue: [] }, 'red')
    expect(rotation).toMatchObject({ blue: 'B', queue: [], incoming: 'B' })
  })
})

describe('syncQueue', () => {
  it('mantém a ordem, tira quem está em quadra e põe no fim quem faltava', () => {
    expect(
      syncQueue(['A', 'B', 'C', 'D', 'E'], ['A', 'C'], ['D', 'C', 'X']),
    ).toEqual(['D', 'B', 'E'])
  })

  it('sem fila anterior, segue a ordem das equipes', () => {
    expect(syncQueue(['A', 'B', 'C', 'D'], ['A', 'B'], [])).toEqual(['C', 'D'])
  })
})

describe('missingPlayers', () => {
  it('conta as vagas que faltam, ou 0 quando não se completa', () => {
    expect(missingPlayers(2, 4)).toBe(2)
    expect(missingPlayers(5, 4)).toBe(0)
    expect(missingPlayers(2, null)).toBe(0)
  })
})
