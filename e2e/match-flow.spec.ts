import { expect, test } from '@playwright/test'
import { seedRoster } from './fixtures'

test.beforeEach(async ({ page }) => {
  await seedRoster(page)
})

async function drawAndConfirm(page: import('@playwright/test').Page) {
  await page
    .getByRole('button', { name: 'Sortear Equipes (10 jogadores)' })
    .click()
  await expect(
    page.getByText('2 equipes de 4 jogadores + 1 incompleta de 2'),
  ).toBeVisible()
  await page
    .getByRole('button', { name: 'Sortear Equipes', exact: true })
    .click()
}

test('sorteio com sobra: 2 equipes de 4 e 1 incompleta de 2', async ({
  page,
}) => {
  await drawAndConfirm(page)

  const cards = page.locator('[data-testid^="team-card-"]')
  await expect(cards).toHaveCount(3)
  await expect(cards.nth(0).getByTestId('team-member')).toHaveCount(4)
  await expect(cards.nth(1).getByTestId('team-member')).toHaveCount(4)
  await expect(cards.nth(2).getByTestId('team-member')).toHaveCount(2)
  await expect(cards.nth(2)).toContainText('Incompleta · +2 do perdedor')
})

test('fim de partida: a incompleta entra completada pelo perdedor', async ({
  page,
}) => {
  await drawAndConfirm(page)
  await page.getByRole('button', { name: 'Confirmar' }).click()
  await page.goto('/')

  const red = page.getByTestId('score-red')
  for (let i = 0; i < 3; i++) await red.click()
  await expect(red).toContainText('3')
  await expect(page.getByTestId('next-team')).toHaveText('Próxima: EQUIPE 3')

  await page.getByRole('button', { name: 'Abrir menu' }).click()
  await page.getByRole('menuitem', { name: 'Finalizar partida' }).click()

  // Vermelha na frente: já vem marcada como vencedora.
  await expect(page.getByTestId('winner-red')).toHaveAttribute(
    'aria-pressed',
    'true',
  )
  const guests = page.getByTestId('guests-blue')
  await expect(guests).toContainText(
    'Completar EQUIPE 3 com 2 jogadores de EQUIPE 2',
  )
  await expect(guests).toContainText('(2/2)')

  // Desmarcar um emprestado bloqueia a confirmação até completar de novo.
  const confirm = page.getByTestId('confirm-next-match')
  const firstPicked = guests.locator('button[aria-pressed="true"]').first()
  await firstPicked.click()
  await expect(confirm).toBeDisabled()
  await guests.getByRole('button', { name: 'Voltar para a sugestão' }).click()
  await expect(confirm).toBeEnabled()
  await confirm.click()

  const blue = page.getByTestId('score-blue')
  await expect(blue).toContainText('EQUIPE 3')
  await expect(
    blue.locator('[title="Emprestado(a) só nesta partida"]'),
  ).toHaveCount(2)
  await expect(red).toContainText('0')
})

test('catálogo /design renderiza as seções (dev)', async ({ page }) => {
  await page.goto('/design')
  for (const section of [
    'colors',
    'type',
    'buttons',
    'tags',
    'alerts',
    'cards',
    'panels',
    'scoreboard',
  ]) {
    await expect(page.getByTestId(`ds-${section}`)).toBeVisible()
  }
})
