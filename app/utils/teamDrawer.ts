import type { Player, Team } from '../stores/scoreboard'
import {
  createMustGroupResolver,
  findContradictoryRule,
  type PairRule,
} from './pairRules'
import { POSITIONS, deficiencyCount, type Position } from './playerProfile'

export type DrawStrategy = 'balanced' | 'random'

/** Resumo do equilíbrio de um sorteio (diferença entre a equipe mais e a menos favorecida). */
export interface BalanceReport {
  seedSpread: number
  femaleSpread: number
  deficiencySpread: number
  /** Funções sem pessoa dedicada na equipe mais descoberta. */
  maxUncoveredRoles: number
  /** Diferença de força efetiva (soma dos níveis, com as compensações). */
  strengthSpread: number
}

export interface DrawResult {
  /** Equipes sorteadas; com sobra, a equipe incompleta é a última. */
  teams: Team[]
  balance: BalanceReport
}

export interface DrawOptions {
  /**
   * Diferença de força que ainda conta como empate na escolha final. Padrão:
   * a melhor encontrada + SKILL_SPREAD_TOLERANCE. Nunca fica abaixo da
   * melhor encontrada.
   */
  maxStrengthSpread?: number
}

/**
 * Bloco indivisível de jogadores distribuído no sorteio: um jogador sozinho
 * ou um grupo de jogadores ligados por regras de "deve jogar junto".
 */
interface PlayerUnit {
  members: Player[]
  size: number
  weight: number
  femaleCount: number
  seedCount: number
  deficiencyCount: number
  positionCounts: Record<Position, number>
  /** roleMaskCounts[máscara de posições] = jogadores do bloco com exatamente essas posições. */
  roleMaskCounts: number[]
}

/**
 * Custo de uma distribuição, em ordem de prioridade (comparado de forma
 * lexicográfica: o primeiro critério decide; os seguintes só desempatam).
 * Cada valor é a diferença entre a equipe "mais" e a "menos" favorecida.
 */
type Cost = number[]

/** Agregados por equipe, mantidos de forma incremental durante a busca local. */
interface TeamStats {
  sizes: number[]
  weights: number[]
  females: number[]
  seeds: number[]
  deficiencies: number[]
  /** positions[índice da posição em POSITIONS][equipe] */
  positions: number[][]
  /** roleMasks[máscara de posições][equipe] */
  roleMasks: number[][]
}

/**
 * Agregados "como a equipe vai jogar": a equipe incompleta é contada como se
 * as vagas que faltam fossem ocupadas por jogadores médios do grupo (é quem a
 * completa na hora de entrar). As demais equipes ficam como estão.
 */
interface ProjectedStats {
  sizes: number[]
  weights: number[]
  females: number[]
  seeds: number[]
  deficiencies: number[]
  positions: number[][]
  /** Funções sem pessoa dedicada, por equipe. */
  uncovered: number[]
}

type CostFunction = (stats: ProjectedStats) => Cost

/** Médias por jogador do grupo inteiro, usadas para projetar as vagas que faltam. */
interface PlayerAverages {
  weight: number
  female: number
  seed: number
  deficiency: number
  positions: number[]
}

/** Máscaras de bits das posições: bit `i` = POSITIONS[i]. */
const ROLE_MASK_COUNT = 1 << POSITIONS.length

function roleMaskOf(player: Player) {
  return POSITIONS.reduce(
    (mask, position, i) =>
      player.positions?.[position] ? mask | (1 << i) : mask,
    0,
  )
}

function popcount(value: number) {
  let count = 0
  for (let v = value; v > 0; v &= v - 1) count++
  return count
}

/**
 * Quando faltam levantadores/recepcionadores para todas as equipes, a equipe
 * com função descoberta recebe essa fração da habilidade média por função
 * faltante, em força total extra.
 */
const UNCOVERED_ROLE_COMPENSATION_RATIO = 0.5

/** Quantas reinicializações aleatórias o modo balanceado tenta antes de escolher a melhor. */
const BALANCED_RESTARTS = 30

/**
 * Diferença de força total, acima da melhor encontrada, que ainda conta como
 * "equilibrado". Dá variedade ao sorteio (ver `draw`).
 */
export const SKILL_SPREAD_TOLERANCE = 1.5

/** Posição do critério de força no vetor de custo de `balancedCost`. */
const STRENGTH_COST_INDEX = 4
/** Limite de passadas completas da busca local por tentativa (proteção contra laços longos). */
const MAX_IMPROVEMENT_ROUNDS = 500

/**
 * Monta equipes a partir dos jogadores habilitados.
 *
 * Sem `playersPerTeam`, todos jogam em `numberOfTeams` equipes cujos tamanhos
 * diferem em no máximo 1 jogador. Com `playersPerTeam`, são `numberOfTeams`
 * equipes completas desse tamanho e, se sobrar alguém, uma equipe incompleta
 * a mais com quem sobrou (ela é completada pelo time que perder quando chegar
 * a vez dela de jogar).
 *
 * Regras rígidas (nunca violadas; se impossível, lança erro):
 * - os tamanhos acima;
 * - "não pode jogar junto": os dois nunca ficam na mesma equipe;
 * - "deve jogar junto": o grupo (inclusive por transitividade) fica inteiro
 *   em uma única equipe (inclusive na incompleta).
 *
 * Critérios de equilíbrio (otimizados, em ordem de prioridade):
 * 1. cabeças de chave — espalhados entre as equipes;
 * 2. mulheres — espalhadas entre as equipes;
 * 3. deficiências — espalhadas entre as equipes;
 * 4. cobertura de funções — levantador, recepção e ataque feitos por
 *    pessoas diferentes (um jogador completo cobre uma função por vez);
 * 5. habilidade — soma dos pesos (força total; a equipe menor tende a
 *    receber jogadores mais fortes para compensar, assim como a equipe que
 *    ficar com função descoberta — ver UNCOVERED_ROLE_COMPENSATION_RATIO).
 *    Diferenças até SKILL_SPREAD_TOLERANCE acima da melhor contam como
 *    empate, para o sorteio não repetir sempre as mesmas equipes;
 * 6. quantidade de cada posição por equipe;
 * 7. gênero — quantidade de homens e mulheres.
 *
 * A equipe incompleta entra em todos os critérios como se as vagas que faltam
 * fossem ocupadas por jogadores médios do grupo (ver ProjectedStats). Assim
 * ela recebe uma amostra parecida com o grupo, e não quem "sobra" do
 * equilíbrio das outras.
 *
 * No modo `random`, a habilidade é ignorada: a distribuição parte de uma
 * ordem aleatória e os demais critérios são equilibrados.
 *
 * A otimização é heurística (busca local com reinícios aleatórios): ela
 * busca a menor diferença possível, mas não prova que o resultado é o ótimo.
 */
export class TeamDrawer {
  private readonly slotCount: number
  private readonly minSizes: number[]
  private readonly maxSizes: number[]
  /** Vagas que faltam em cada equipe (só a incompleta tem valor > 0). */
  private readonly missing: number[]
  private readonly averages: PlayerAverages
  private readonly units: PlayerUnit[]
  /** conflicts[a][b] = true quando algum jogador do bloco `a` não pode jogar com algum do bloco `b`. */
  private readonly conflicts: boolean[][]
  private readonly hasCannotRules: boolean
  /** Força extra que uma equipe recebe por função descoberta (metade de um jogador médio). */
  private readonly uncoveredRoleCompensation: number

  constructor(
    players: Player[],
    numberOfTeams: number,
    pairRules: PairRule[] = [],
    playersPerTeam?: number,
  ) {
    if (players.length === 0) {
      throw new Error('Nenhum jogador habilitado para sorteio')
    }
    if (!Number.isInteger(numberOfTeams) || numberOfTeams < 1) {
      throw new Error(
        'A quantidade de equipes deve ser um número inteiro maior que 0',
      )
    }
    if (numberOfTeams > players.length) {
      throw new Error(
        `Não é possível formar ${numberOfTeams} equipes com ${players.length} jogadores.`,
      )
    }

    if (playersPerTeam !== undefined) {
      if (!Number.isInteger(playersPerTeam) || playersPerTeam < 1) {
        throw new Error(
          'A quantidade de jogadores por equipe deve ser um número inteiro maior que 0',
        )
      }
      if (playersPerTeam * numberOfTeams > players.length) {
        throw new Error(
          `${numberOfTeams} equipes de ${playersPerTeam} precisam de ${playersPerTeam * numberOfTeams} jogadores, mas há ${players.length} habilitados.`,
        )
      }
    }

    // Só valem as regras em que os dois jogadores participam deste sorteio.
    const playerIds = new Set(players.map((player) => player.id))
    const activeRules = pairRules.filter(
      (rule) => playerIds.has(rule.playerAId) && playerIds.has(rule.playerBId),
    )

    if (findContradictoryRule(activeRules)) {
      throw new Error(
        'Há regras contraditórias: jogadores que devem jogar juntos também estão marcados como "não pode jogar junto".',
      )
    }

    if (playersPerTeam === undefined) {
      const min = Math.floor(players.length / numberOfTeams)
      const max = Math.ceil(players.length / numberOfTeams)
      this.slotCount = numberOfTeams
      this.minSizes = Array.from({ length: numberOfTeams }, () => min)
      this.maxSizes = Array.from({ length: numberOfTeams }, () => max)
      this.missing = Array.from({ length: numberOfTeams }, () => 0)
    } else {
      const leftover = players.length - playersPerTeam * numberOfTeams
      const sizes = Array.from({ length: numberOfTeams }, () => playersPerTeam)
      if (leftover > 0) sizes.push(leftover)
      this.slotCount = sizes.length
      this.minSizes = sizes
      this.maxSizes = sizes
      this.missing = sizes.map((size) => playersPerTeam - size)
    }

    this.units = TeamDrawer.buildUnits(players, activeRules)
    this.conflicts = TeamDrawer.buildConflictMatrix(this.units, activeRules)
    this.hasCannotRules = activeRules.some((rule) => rule.type === 'cannot')
    this.averages = averagesOf(players)
    this.uncoveredRoleCompensation =
      this.averages.weight * UNCOVERED_ROLE_COMPENSATION_RATIO
    this.assertUnitsFitInTeams()
  }

  /** Sorteia as equipes usando a estratégia informada. Cada chamada gera um novo sorteio. */
  draw(strategy: DrawStrategy, options: DrawOptions = {}): DrawResult {
    if (strategy === 'random') {
      return this.toResult(this.search(randomCost, 1).teamOf)
    }

    const compensation = this.uncoveredRoleCompensation

    // Fase 1: a menor diferença de força que a busca consegue alcançar.
    const strict = this.search(
      (stats) => balancedCost(stats, compensation, 0),
      BALANCED_RESTARTS,
    )
    const bestStrengthSpread = strict.cost[STRENGTH_COST_INDEX] ?? 0

    // Fase 2: qualquer diferença até `melhor + tolerância` conta como empate.
    // Sem isso, poucas divisões atingem o ótimo exato e o sorteio repete
    // sempre as mesmas equipes; dentro do empate, posições e gênero decidem.
    const allowance = Math.max(
      bestStrengthSpread,
      options.maxStrengthSpread ?? bestStrengthSpread + SKILL_SPREAD_TOLERANCE,
    )
    const relaxedCost: CostFunction = (stats) =>
      balancedCost(stats, compensation, allowance)

    return this.toResult(
      this.search(relaxedCost, BALANCED_RESTARTS, [strict.teamOf]).teamOf,
    )
  }

  /**
   * Roda `attempts` buscas locais a partir de distribuições aleatórias e
   * devolve uma das de menor custo, escolhida ao acaso entre as empatadas.
   * `seeds` entram como candidatas já prontas (ainda passam pela busca local).
   */
  private search(
    costOf: CostFunction,
    attempts: number,
    seeds: number[][] = [],
  ): { teamOf: number[]; cost: Cost } {
    let best: { teamOf: number[]; cost: Cost }[] = []

    const consider = (teamOf: number[]) => {
      const cost = this.improve(teamOf, costOf)
      const comparison = best.length ? compareCost(cost, best[0]!.cost) : -1
      if (comparison < 0) best = [{ teamOf, cost }]
      else if (comparison === 0) best.push({ teamOf, cost })
    }

    seeds.forEach((teamOf) => consider([...teamOf]))
    for (let attempt = 0; attempt < attempts; attempt++) {
      const teamOf = this.buildFeasibleAssignment()
      if (!teamOf) break // Sem solução viável: nenhuma outra tentativa vai achar.
      consider(teamOf)
    }

    const chosen = best[Math.floor(Math.random() * best.length)]
    if (!chosen) {
      throw new Error(
        'Não foi possível montar equipes com as restrições atuais. Revise as regras de "não pode jogar junto" e "deve jogar junto".',
      )
    }
    return chosen
  }

  // ---------------------------------------------------------------------------
  // Preparação
  // ---------------------------------------------------------------------------

  /** Agrupa os jogadores em blocos: cada grupo de "deve jogar junto" vira um bloco; os demais ficam sozinhos. */
  private static buildUnits(players: Player[], rules: PairRule[]) {
    const groupOf = createMustGroupResolver(rules)
    const unitsByGroup = new Map<string, PlayerUnit>()

    players.forEach((player) => {
      const groupId = groupOf(player.id)
      let unit = unitsByGroup.get(groupId)
      if (!unit) {
        unit = {
          members: [],
          size: 0,
          weight: 0,
          femaleCount: 0,
          seedCount: 0,
          deficiencyCount: 0,
          positionCounts: { setter: 0, receiver: 0, attacker: 0 },
          roleMaskCounts: Array.from({ length: ROLE_MASK_COUNT }, () => 0),
        }
        unitsByGroup.set(groupId, unit)
      }

      unit.members.push(player)
      unit.size++
      unit.weight += player.weight
      if (player.gender === 'F') unit.femaleCount++
      if (player.seed) unit.seedCount++
      unit.deficiencyCount += deficiencyCount(player)
      unit.roleMaskCounts[roleMaskOf(player)]!++
      POSITIONS.forEach((position) => {
        if (player.positions?.[position]) unit.positionCounts[position]++
      })
    })

    return [...unitsByGroup.values()]
  }

  private static buildConflictMatrix(units: PlayerUnit[], rules: PairRule[]) {
    const unitIndexByPlayer = new Map<string, number>()
    units.forEach((unit, index) => {
      unit.members.forEach((member) => unitIndexByPlayer.set(member.id, index))
    })

    const matrix = units.map(() => units.map(() => false))
    rules.forEach((rule) => {
      if (rule.type !== 'cannot') return
      const a = unitIndexByPlayer.get(rule.playerAId)
      const b = unitIndexByPlayer.get(rule.playerBId)
      if (a === undefined || b === undefined) return
      matrix[a]![b] = true
      matrix[b]![a] = true
    })
    return matrix
  }

  private assertUnitsFitInTeams() {
    const largestTeam = Math.max(...this.maxSizes)
    const oversized = this.units.find((unit) => unit.size > largestTeam)
    if (!oversized) return

    const names = oversized.members.map((member) => member.name).join(', ')
    throw new Error(
      `O grupo que deve jogar junto (${names}) tem ${oversized.size} jogadores, mais do que o limite de ${largestTeam} por equipe.`,
    )
  }

  // ---------------------------------------------------------------------------
  // Distribuição inicial viável (backtracking)
  // ---------------------------------------------------------------------------

  /**
   * Gera uma distribuição aleatória que respeita todas as regras rígidas.
   * Retorna `teamOf[unitIndex] = teamIndex`, ou `null` se não houver solução.
   */
  private buildFeasibleAssignment(): number[] | null {
    // Blocos maiores primeiro (mais difíceis de encaixar); empates em ordem aleatória.
    const order = shuffle(this.units.map((_, index) => index)).sort(
      (a, b) => this.units[b]!.size - this.units[a]!.size,
    )
    const teamOf = this.units.map(() => -1)
    const sizes = Array.from({ length: this.slotCount }, () => 0)
    // Quantas equipes podem passar do tamanho mínimo (só quando todos jogam e
    // a divisão não é exata; com tamanho fixo, mínimo = máximo).
    const totalPlayers = this.units.reduce((sum, unit) => sum + unit.size, 0)
    const minTotal = this.minSizes.reduce((sum, size) => sum + size, 0)
    const largeTeamsAllowed = totalPlayers - minTotal
    const largeTeamsCount = () =>
      sizes.filter((size, slot) => size > this.minSizes[slot]!).length

    const place = (position: number): boolean => {
      const unitIndex = order[position]
      if (unitIndex === undefined) return true
      const unit = this.units[unitIndex]!

      for (const team of shuffle(sizes.map((_, index) => index))) {
        const newSize = sizes[team]! + unit.size
        const min = this.minSizes[team]!
        if (newSize > this.maxSizes[team]!) continue
        if (
          newSize > min &&
          sizes[team]! <= min &&
          largeTeamsCount() >= largeTeamsAllowed
        ) {
          continue
        }
        if (this.hasConflictInTeam(unitIndex, team, teamOf, -1)) continue

        teamOf[unitIndex] = team
        sizes[team] = newSize
        if (place(position + 1)) return true
        teamOf[unitIndex] = -1
        sizes[team] = newSize - unit.size
      }
      return false
    }

    return place(0) ? teamOf : null
  }

  /** Indica se o bloco teria conflito com alguém da equipe (ignorando o bloco `except`). */
  private hasConflictInTeam(
    unitIndex: number,
    team: number,
    teamOf: number[],
    except: number,
  ) {
    if (!this.hasCannotRules) return false

    const row = this.conflicts[unitIndex]!
    return teamOf.some(
      (otherTeam, other) =>
        otherTeam === team &&
        other !== unitIndex &&
        other !== except &&
        row[other],
    )
  }

  // ---------------------------------------------------------------------------
  // Busca local
  // ---------------------------------------------------------------------------

  /**
   * Busca local: percorre os blocos aplicando a primeira movimentação que
   * reduz o custo — mover um bloco para outra equipe ou trocar dois blocos de
   * equipe — até uma passada inteira não encontrar melhoria. Só aceita
   * movimentações que mantêm as regras rígidas. Retorna o custo final.
   */
  private improve(teamOf: number[], costOf: CostFunction): Cost {
    const stats = this.computeStats(teamOf)
    let currentCost = costOf(this.project(stats))

    for (let round = 0; round < MAX_IMPROVEMENT_ROUNDS; round++) {
      let improved = false

      for (let u = 0; u < this.units.length; u++) {
        if (this.tryImproveUnit(u, teamOf, stats, costOf, currentCost)) {
          currentCost = costOf(this.project(stats))
          improved = true
        }
      }

      if (!improved) break
    }

    return currentCost
  }

  /** Tenta mover/trocar o bloco `u`; aplica e retorna `true` na primeira melhoria encontrada. */
  private tryImproveUnit(
    u: number,
    teamOf: number[],
    stats: TeamStats,
    costOf: CostFunction,
    currentCost: Cost,
  ) {
    const fromTeam = teamOf[u]!

    for (let toTeam = 0; toTeam < this.slotCount; toTeam++) {
      if (toTeam === fromTeam) continue

      // `v = -1` representa mover o bloco `u` sem troca.
      for (let v = -1; v < this.units.length; v++) {
        if (v !== -1 && teamOf[v] !== toTeam) continue
        if (!this.isValidMove(teamOf, stats.sizes, u, toTeam, v)) continue

        this.applyMove(teamOf, stats, u, toTeam, v)
        if (compareCost(costOf(this.project(stats)), currentCost) < 0) {
          return true
        }
        this.applyMove(teamOf, stats, u, fromTeam, v) // desfaz
      }
    }
    return false
  }

  private isValidMove(
    teamOf: number[],
    sizes: number[],
    u: number,
    toTeam: number,
    v: number,
  ) {
    const fromTeam = teamOf[u]!
    const sizeU = this.units[u]!.size
    const sizeV = v === -1 ? 0 : this.units[v]!.size
    const newFromSize = sizes[fromTeam]! - sizeU + sizeV
    const newToSize = sizes[toTeam]! - sizeV + sizeU

    // Com a soma fixa, manter todas as equipes entre o mínimo e o máximo
    // preserva automaticamente a quantidade de equipes de cada tamanho.
    const withinBounds = (slot: number, size: number) =>
      size >= this.minSizes[slot]! && size <= this.maxSizes[slot]!
    if (
      !withinBounds(fromTeam, newFromSize) ||
      !withinBounds(toTeam, newToSize)
    ) {
      return false
    }

    if (this.hasConflictInTeam(u, toTeam, teamOf, v)) return false
    if (v !== -1 && this.hasConflictInTeam(v, fromTeam, teamOf, u)) return false
    return true
  }

  /** Move o bloco `u` para `toTeam` e, se `v !== -1`, leva `v` para a equipe de origem de `u`. */
  private applyMove(
    teamOf: number[],
    stats: TeamStats,
    u: number,
    toTeam: number,
    v: number,
  ) {
    const fromTeam = teamOf[u]!
    this.moveUnit(teamOf, stats, u, toTeam)
    if (v !== -1) this.moveUnit(teamOf, stats, v, fromTeam)
  }

  private moveUnit(
    teamOf: number[],
    stats: TeamStats,
    unitIndex: number,
    toTeam: number,
  ) {
    const fromTeam = teamOf[unitIndex]!
    addUnitToStats(stats, this.units[unitIndex]!, fromTeam, -1)
    addUnitToStats(stats, this.units[unitIndex]!, toTeam, 1)
    teamOf[unitIndex] = toTeam
  }

  private computeStats(teamOf: number[]): TeamStats {
    const stats = emptyStats(this.slotCount)
    teamOf.forEach((team, unitIndex) =>
      addUnitToStats(stats, this.units[unitIndex]!, team, 1),
    )
    return stats
  }

  private project(stats: TeamStats): ProjectedStats {
    return projectStats(stats, this.missing, this.averages)
  }

  // ---------------------------------------------------------------------------
  // Resultado
  // ---------------------------------------------------------------------------

  private toResult(teamOf: number[]): DrawResult {
    const teams: Team[] = Array.from({ length: this.slotCount }, (_, i) => ({
      name: `EQUIPE ${i + 1}`,
      score: 0,
      members: [],
    }))

    teamOf.forEach((team, unitIndex) => {
      teams[team]!.members.push(
        ...this.units[unitIndex]!.members.map(copyPlayer),
      )
    })

    const projected = this.project(this.computeStats(teamOf))
    return {
      teams,
      balance: balanceReport(projected, this.uncoveredRoleCompensation),
    }
  }
}

/**
 * Escolhe `count` jogadores de `donors` para completar `incoming` contra
 * `opponent`, nesta ordem de prioridade:
 * 1. regras de dupla — não juntar quem "não pode jogar junto" e não separar
 *    quem "deve jogar junto" (emprestar um sem o parceiro que está entre os
 *    doadores);
 * 2. força — só valem as combinações até SKILL_SPREAD_TOLERANCE acima da
 *    menor diferença possível (num confronto de 2 equipes, com poucas
 *    combinações, os demais critérios não podem custar a partida);
 * 3. os mesmos critérios do sorteio balanceado.
 * Empates são decididos ao acaso.
 */
export function suggestGuests(
  incoming: Player[],
  opponent: Player[],
  donors: Player[],
  count: number,
  pairRules: PairRule[] = [],
): Player[] {
  const take = Math.max(0, Math.min(count, donors.length))
  if (take === 0) return []

  const averages = averagesOf([...incoming, ...opponent, ...donors])
  const compensation = averages.weight * UNCOVERED_ROLE_COMPENSATION_RATIO
  const noMissing = [0, 0]
  const ruleBreaks = pairRuleBreaker(incoming, donors, pairRules)

  const candidates = combinations(donors, take).map((guests) => {
    const stats = projectStats(
      statsOfLineups([[...incoming, ...guests], opponent]),
      noMissing,
      averages,
    )
    return {
      guests,
      broken: ruleBreaks(guests),
      strength: spread(effectiveStrength(stats, compensation)),
      cost: balancedCost(stats, compensation, Number.POSITIVE_INFINITY),
    }
  })

  const fewestBroken = Math.min(...candidates.map((c) => c.broken))
  const lawful = candidates.filter((c) => c.broken === fewestBroken)
  const bestStrength = Math.min(...lawful.map((c) => c.strength))
  const close = lawful.filter(
    (c) => c.strength <= bestStrength + SKILL_SPREAD_TOLERANCE,
  )

  let best: typeof close = []
  close.forEach((candidate) => {
    const comparison = best.length
      ? compareCost(candidate.cost, best[0]!.cost)
      : -1
    if (comparison < 0) best = [candidate]
    else if (comparison === 0) best.push(candidate)
  })
  return best[Math.floor(Math.random() * best.length)]!.guests
}

/**
 * Conta quantas regras de dupla uma escolha de emprestados quebra: "não pode"
 * entre um emprestado e alguém da equipe que ele completa (ou outro
 * emprestado), e "deve" entre um emprestado e um parceiro que fica de fora.
 */
function pairRuleBreaker(
  incoming: Player[],
  donors: Player[],
  pairRules: PairRule[],
) {
  const incomingIds = new Set(incoming.map((player) => player.id))
  const donorIds = new Set(donors.map((player) => player.id))

  return (guests: Player[]) => {
    const guestIds = new Set(guests.map((player) => player.id))
    const inLineup = (id: string) => incomingIds.has(id) || guestIds.has(id)

    return pairRules.filter((rule) => {
      const { playerAId: a, playerBId: b } = rule
      if (!guestIds.has(a) && !guestIds.has(b)) return false
      if (rule.type === 'cannot') return inLineup(a) && inLineup(b)
      // "deve": o parceiro do emprestado é doador e não foi junto.
      const partner = guestIds.has(a) ? b : a
      return donorIds.has(partner) && !guestIds.has(partner)
    }).length
  }
}

/** Diferença de força máxima para sugerir a divisão alternativa (ver `isVeryBalancedAlternative`). */
export const ALTERNATIVE_MAX_STRENGTH_SPREAD = 1

/**
 * Diz se uma divisão alternativa (ex.: 4/3/3, todos jogam) está equilibrada o
 * bastante para ser sugerida: força quase igual, cabeças/mulheres/deficiências
 * com diferença de no máximo 1 e nenhuma equipe com menos funções cobertas
 * que a equipe mais descoberta do sorteio principal.
 */
export function isVeryBalancedAlternative(
  alternative: BalanceReport,
  main: BalanceReport,
) {
  return (
    alternative.strengthSpread <= ALTERNATIVE_MAX_STRENGTH_SPREAD &&
    alternative.seedSpread <= 1 &&
    alternative.femaleSpread <= 1 &&
    alternative.deficiencySpread <= 1 &&
    alternative.maxUncoveredRoles <= main.maxUncoveredRoles
  )
}

// -----------------------------------------------------------------------------
// Agregados
// -----------------------------------------------------------------------------

function copyPlayer(player: Player): Player {
  return {
    ...player,
    positions: { ...player.positions },
    deficiencies: { ...player.deficiencies },
  }
}

function emptyStats(slotCount: number): TeamStats {
  const emptyRow = () => Array.from({ length: slotCount }, () => 0)
  return {
    sizes: emptyRow(),
    weights: emptyRow(),
    females: emptyRow(),
    seeds: emptyRow(),
    deficiencies: emptyRow(),
    positions: POSITIONS.map(emptyRow),
    roleMasks: Array.from({ length: ROLE_MASK_COUNT }, emptyRow),
  }
}

function addUnitToStats(
  stats: TeamStats,
  unit: PlayerUnit,
  team: number,
  sign: 1 | -1,
) {
  stats.sizes[team]! += sign * unit.size
  stats.weights[team]! += sign * unit.weight
  stats.females[team]! += sign * unit.femaleCount
  stats.seeds[team]! += sign * unit.seedCount
  stats.deficiencies[team]! += sign * unit.deficiencyCount
  POSITIONS.forEach((position, p) => {
    stats.positions[p]![team]! += sign * unit.positionCounts[position]
  })
  unit.roleMaskCounts.forEach((count, mask) => {
    if (count) stats.roleMasks[mask]![team]! += sign * count
  })
}

/** Agregados de equipes já montadas (uma lista de jogadores por equipe). */
function statsOfLineups(lineups: Player[][]): TeamStats {
  const stats = emptyStats(lineups.length)
  lineups.forEach((members, team) => {
    members.forEach((player) => {
      stats.sizes[team]!++
      stats.weights[team]! += player.weight
      if (player.gender === 'F') stats.females[team]!++
      if (player.seed) stats.seeds[team]!++
      stats.deficiencies[team]! += deficiencyCount(player)
      stats.roleMasks[roleMaskOf(player)]![team]!++
      POSITIONS.forEach((position, p) => {
        if (player.positions?.[position]) stats.positions[p]![team]!++
      })
    })
  })
  return stats
}

function averagesOf(players: Player[]): PlayerAverages {
  const count = players.length || 1
  const share = (predicate: (player: Player) => boolean) =>
    players.filter(predicate).length / count
  return {
    weight: players.reduce((sum, player) => sum + player.weight, 0) / count,
    female: share((player) => player.gender === 'F'),
    seed: share((player) => player.seed),
    deficiency:
      players.reduce((sum, player) => sum + deficiencyCount(player), 0) / count,
    positions: POSITIONS.map((position) =>
      share((player) => !!player.positions?.[position]),
    ),
  }
}

/**
 * Soma às equipes incompletas `missing[equipe]` jogadores médios. Cada vaga
 * que falta também pode cobrir uma função descoberta.
 */
function projectStats(
  stats: TeamStats,
  missing: number[],
  averages: PlayerAverages,
): ProjectedStats {
  const add = (row: number[], perPlayer: number) =>
    row.map((value, team) => value + missing[team]! * perPlayer)

  return {
    sizes: add(stats.sizes, 1),
    weights: add(stats.weights, averages.weight),
    females: add(stats.females, averages.female),
    seeds: add(stats.seeds, averages.seed),
    deficiencies: add(stats.deficiencies, averages.deficiency),
    positions: stats.positions.map((row, p) =>
      add(row, averages.positions[p]!),
    ),
    uncovered: stats.sizes.map((_, team) =>
      Math.max(0, teamUncoveredRoles(stats, team) - missing[team]!),
    ),
  }
}

// -----------------------------------------------------------------------------
// Custos
// -----------------------------------------------------------------------------

/** Força de cada equipe, descontando as funções descobertas (ver UNCOVERED_ROLE_COMPENSATION_RATIO). */
function effectiveStrength(stats: ProjectedStats, compensation: number) {
  return stats.weights.map(
    (weight, team) => weight - compensation * stats.uncovered[team]!,
  )
}

/**
 * Cabeças de chave > Mulheres > Deficiências > Cobertura de funções >
 * Habilidade > Quantidade por posição > Gênero.
 *
 * Na habilidade, cada função descoberta "vale" `compensation` pontos a menos
 * de força: a busca então tende a dar jogadores mais fortes para essa equipe.
 */
function balancedCost(
  stats: ProjectedStats,
  compensation: number,
  allowedStrengthSpread: number,
): Cost {
  // Só o que passa da diferença permitida conta (0 = critério estrito).
  const strengthExcess = Math.max(
    0,
    spread(effectiveStrength(stats, compensation)) - allowedStrengthSpread,
  )
  return [
    spread(stats.seeds),
    spread(stats.females),
    spread(stats.deficiencies),
    sum(stats.uncovered),
    roundCost(strengthExcess),
    positionSpread(stats),
    genderSpread(stats),
  ]
}

/** Igual ao balanceado, sem habilidade. */
function randomCost(stats: ProjectedStats): Cost {
  return [
    spread(stats.seeds),
    spread(stats.females),
    spread(stats.deficiencies),
    sum(stats.uncovered),
    positionSpread(stats),
    genderSpread(stats),
  ]
}

function balanceReport(
  stats: ProjectedStats,
  compensation: number,
): BalanceReport {
  return {
    seedSpread: spread(stats.seeds),
    femaleSpread: spread(stats.females),
    deficiencySpread: spread(stats.deficiencies),
    maxUncoveredRoles: Math.max(...stats.uncovered),
    strengthSpread: spread(effectiveStrength(stats, compensation)),
  }
}

/**
 * Funções que ficam sem uma pessoa dedicada na equipe.
 *
 * É um emparelhamento máximo entre funções e jogadores (cada jogador assume
 * no máximo uma função). Pelo teorema de Hall, as funções descobertas são
 * `max(|S| - |N(S)|)` sobre os subconjuntos `S` de funções, onde `N(S)` são
 * os jogadores que sabem fazer alguma função de `S`. Com 3 posições são só 7
 * subconjuntos, então a conta é direta.
 */
function teamUncoveredRoles(stats: TeamStats, team: number) {
  let worstDeficit = 0
  for (let subset = 1; subset < ROLE_MASK_COUNT; subset++) {
    let neighbours = 0
    for (let mask = 1; mask < ROLE_MASK_COUNT; mask++) {
      if (mask & subset) neighbours += stats.roleMasks[mask]![team]!
    }
    worstDeficit = Math.max(worstDeficit, popcount(subset) - neighbours)
  }
  return worstDeficit
}

function positionSpread(stats: ProjectedStats) {
  return roundCost(
    stats.positions.reduce((total, row) => total + spread(row), 0),
  )
}

function genderSpread(stats: ProjectedStats) {
  const males = stats.sizes.map((size, team) => size - stats.females[team]!)
  return roundCost(spread(stats.females) + spread(males))
}

/** Diferença entre o maior e o menor valor, sem ruído de ponto flutuante. */
function spread(values: number[]) {
  return roundCost(Math.max(...values) - Math.min(...values))
}

function sum(values: number[]) {
  return values.reduce((total, value) => total + value, 0)
}

/** Evita que ruído de ponto flutuante seja tratado como melhoria. */
function roundCost(value: number) {
  return Math.round(value * 1000) / 1000
}

function compareCost(a: Cost, b: Cost) {
  for (let i = 0; i < a.length; i++) {
    const difference = (a[i] ?? 0) - (b[i] ?? 0)
    if (difference !== 0) return difference
  }
  return 0
}

/** Todas as combinações de `size` itens de `items` (ordem preservada). */
function combinations<T>(items: T[], size: number): T[][] {
  if (size === 0) return [[]]
  const result: T[][] = []
  items.forEach((item, index) => {
    combinations(items.slice(index + 1), size - 1).forEach((rest) =>
      result.push([item, ...rest]),
    )
  })
  return result
}

/** Fisher–Yates: embaralhamento uniforme (o `sort(() => Math.random() - 0.5)` anterior é enviesado). */
function shuffle<T>(items: T[]): T[] {
  const result = [...items]
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[result[i], result[j]] = [result[j]!, result[i]!]
  }
  return result
}
