import { expect, type Page } from '@playwright/test'

type Flags = Partial<Record<'s' | 'r' | 'm', boolean>>

/** Jogador no formato salvo no localStorage (ver app/stores/scoreboard.ts). */
function player(
  id: string,
  name: string,
  weight: number,
  gender: 'M' | 'F',
  positions: string,
  seed = false,
  deficiencies: Flags = {},
) {
  return {
    id,
    name,
    weight,
    gender,
    positions: {
      setter: positions.includes('L'),
      receiver: positions.includes('R'),
      attacker: positions.includes('A'),
    },
    deficiencies: {
      noServe: !!deficiencies.s,
      receiveTarget: !!deficiencies.r,
      lowMobility: !!deficiencies.m,
    },
    seed,
    enabled: true,
    createdAt: 0,
  }
}

/** Os 10 jogadores do caso real (2 equipes de 4 + 1 incompleta de 2). */
export const ROSTER = [
  player('p0', 'Fagner', 8.5, 'M', 'LRA', true),
  player('p1', 'Kel', 8, 'M', 'LRA', true),
  player('p2', 'Lu', 7, 'F', 'A'),
  player('p3', 'Mercia', 6.5, 'F', ''),
  player('p4', 'Betinho', 7.5, 'M', 'A'),
  player('p5', 'Karol', 5, 'F', ''),
  player('p6', 'Frank', 7.5, 'M', 'A'),
  player('p7', 'Emanuel', 4.5, 'M', '', false, { s: true }),
  player('p8', 'Binho', 8, 'M', 'LA'),
  player('p9', 'Victoria', 4, 'F', '', false, { r: true }),
]

/** Começa com o elenco salvo e o tamanho preferido de 4 por equipe. */
export async function seedRoster(page: Page) {
  await page.goto('/manage')
  await page.evaluate((players) => {
    localStorage.clear()
    // Sem a versão, a migração trataria os níveis como escala antiga (1–5).
    localStorage.setItem('scoreboard-schema-version', '2')
    localStorage.setItem('scoreboard-players', JSON.stringify(players))
    localStorage.setItem(
      'scoreboard-settings',
      JSON.stringify({ preferredTeamSize: 4 }),
    )
  }, ROSTER)
  await page.reload()
  // Na primeira visita o servidor de dev ainda compila e pode recarregar a
  // página sozinho (pré-otimização do Vite): espera a tela pronta.
  await expect(
    page.getByRole('heading', { name: 'Gerenciamento de Equipes' }),
  ).toBeVisible({ timeout: 60_000 })
  await expect(
    page.getByRole('button', { name: 'Sortear Equipes (10 jogadores)' }),
  ).toBeVisible()
}
