/**
 * Rodízio de quadra ("rei da quadra"): quem vence fica, quem perde vai para o
 * fim da fila e entra a primeira equipe da fila. As equipes são identificadas
 * pelo nome (o mesmo usado em `allTeams`).
 */

export type CourtColor = 'red' | 'blue'

export interface CourtState {
  red: string
  blue: string
  /** Equipes esperando, na ordem em que vão entrar. */
  queue: string[]
}

export interface Rotation extends CourtState {
  /** Cor que recebe a equipe que entra (a cor de quem perdeu). */
  incomingColor: CourtColor
  loser: string
  incoming: string
}

export const otherColor = (color: CourtColor): CourtColor =>
  color === 'red' ? 'blue' : 'red'

/**
 * Próximo estado da quadra depois que `winner` vence. Com só duas equipes, a
 * fila fica vazia e a perdedora volta para a revanche.
 */
export function rotateAfterMatch(
  state: CourtState,
  winner: CourtColor,
): Rotation {
  const incomingColor = otherColor(winner)
  const loser = state[incomingColor]
  const [incoming, ...rest] = [...state.queue, loser]

  return {
    ...state,
    [incomingColor]: incoming!,
    queue: rest,
    incomingColor,
    loser,
    incoming: incoming!,
  }
}

/**
 * Fila coerente com as equipes existentes: mantém a ordem atual de quem já
 * estava esperando, tira quem está em quadra ou não existe mais e põe no fim
 * quem ficou de fora da fila (na ordem de `teamNames`).
 */
export function syncQueue(
  teamNames: string[],
  onCourt: string[],
  queue: string[],
): string[] {
  const waiting = teamNames.filter((name) => !onCourt.includes(name))
  const kept = queue.filter(
    (name, index) => waiting.includes(name) && queue.indexOf(name) === index,
  )
  return [...kept, ...waiting.filter((name) => !kept.includes(name))]
}

/** Quantos jogadores faltam para a equipe chegar ao tamanho da partida. */
export function missingPlayers(ownSize: number, teamSize: number | null) {
  return teamSize === null ? 0 : Math.max(0, teamSize - ownSize)
}
