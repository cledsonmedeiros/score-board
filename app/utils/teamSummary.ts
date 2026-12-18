import type { Team } from '~/stores/scoreboard'
import {
  DEFICIENCIES,
  DEFICIENCY_LABELS,
  POSITIONS,
  POSITION_LABELS,
  deficiencyCount,
} from './playerProfile'

/** Dica (title) que explica as siglas de `positionSummary`. */
export const POSITION_SUMMARY_TITLE = POSITIONS.map(
  (position) => POSITION_LABELS[position].full,
).join(' · ')

/** Ex.: "LEV 1 · REC 0 · ATA 4". */
export const positionSummary = (team: Team) =>
  POSITIONS.map(
    (position) =>
      `${POSITION_LABELS[position].short} ${
        team.members.filter((member) => member.positions?.[position]).length
      }`,
  ).join(' · ')

/** Ex.: "♂ 3 · ♀ 1". */
export const genderSummary = (team: Team) => {
  const femaleCount = team.members.filter((m) => m.gender === 'F').length
  return `♂ ${team.members.length - femaleCount} · ♀ ${femaleCount}`
}

/** Soma dos níveis da equipe, com uma casa decimal. */
export const teamWeight = (team: Team) =>
  team.members.reduce((sum, member) => sum + member.weight, 0).toFixed(1)

/** Dica (title) do total de deficiências da equipe. */
export const DEFICIENCY_SUMMARY_TITLE = `Deficiências na equipe (${DEFICIENCIES.map(
  (deficiency) => DEFICIENCY_LABELS[deficiency].full,
).join(', ')})`

/** Total de deficiências marcadas nos jogadores da equipe. */
export const deficiencyTotal = (team: Team) =>
  team.members.reduce((sum, member) => sum + deficiencyCount(member), 0)
