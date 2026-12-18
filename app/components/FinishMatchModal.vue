<template>
  <AppSheet
    ref="sheet"
    title="Finalizar Partida"
    size="md"
    @close="emit('close')"
  >
    <!-- Quem venceu -->
    <p class="mb-2 font-headline text-sm text-zinc-700">Quem venceu?</p>
    <div class="mb-4 grid grid-cols-2 gap-2">
      <AppChoiceCard
        v-for="color in COLORS"
        :key="color"
        :selected="winner === color"
        :tone="COURT_TONES[color]"
        selected-label="Venceu"
        :data-testid="`winner-${color}`"
        @click="chooseWinner(color)"
      >
        <span
          class="block font-headline text-sm"
          :class="COURT_TONES[color].text"
          >{{ store.teams[color].name }}</span
        >
        <span class="block font-score text-5xl text-zinc-950">{{
          store.teams[color].score
        }}</span>
      </AppChoiceCard>
    </div>

    <template v-if="plan">
      <!-- Rodízio -->
      <div
        class="mb-4 space-y-1 rounded-lg bg-zinc-100 p-3 text-sm text-zinc-800"
      >
        <p>
          🏆 <strong>{{ store.teams[winner!].name }}</strong> fica na quadra.
        </p>
        <p v-if="isRematch">
          🔁 Só há duas equipes: <strong>{{ plan.rotation.loser }}</strong>
          joga de novo.
        </p>
        <template v-else>
          <p>
            ⬇️ <strong>{{ plan.rotation.loser }}</strong> vai para o fim da
            fila.
          </p>
          <p>
            ⬆️ Entra <strong>{{ plan.rotation.incoming }}</strong
            >.
          </p>
          <p v-if="plan.rotation.queue.length" class="text-xs text-zinc-500">
            Fila depois: {{ plan.rotation.queue.join(' → ') }}
          </p>
        </template>
      </div>

      <!-- Completar equipe incompleta com jogadores do perdedor -->
      <div
        v-for="color in colorsNeedingGuests"
        :key="color"
        class="mb-4 rounded-lg border border-amber-200 bg-amber-50 p-3"
        :data-testid="`guests-${color}`"
      >
        <p class="mb-1 font-headline text-sm text-amber-900">
          Completar {{ lineupName(color) }} com {{ plan.needed[color] }}
          {{ plan.needed[color] === 1 ? 'jogador' : 'jogadores' }} de
          {{ plan.rotation.loser }}
        </p>
        <p class="mb-2 text-xs text-amber-800">
          Só nesta partida. A sugestão equilibra contra o adversário; toque para
          trocar.
          <span class="font-semibold"
            >({{ selected[color].length }}/{{ plan.needed[color] }})</span
          >
        </p>
        <div class="grid grid-cols-2 gap-2">
          <button
            v-for="donor in plan.donors"
            :key="donor.id"
            type="button"
            class="rounded-lg text-left transition-transform"
            :class="[
              selected[color].includes(donor.id)
                ? 'scale-[1.02] ring-2 ring-amber-500 ring-offset-1'
                : 'opacity-60',
              isTakenByOther(color, donor.id)
                ? 'pointer-events-none opacity-30'
                : '',
            ]"
            :aria-pressed="selected[color].includes(donor.id)"
            @click="toggleGuest(color, donor.id)"
          >
            <PlayerBadge :player="donor" layout="vertical" />
          </button>
        </div>
        <button
          type="button"
          class="mt-2 text-xs font-semibold text-amber-900 underline"
          @click="resetToSuggestion"
        >
          Voltar para a sugestão
        </button>
      </div>

      <p
        v-if="colorsNeedingGuests.length && !plan.donors.length"
        class="mb-4 text-xs text-zinc-500"
      >
        Não há ninguém de fora para completar a equipe; ela joga incompleta.
      </p>
    </template>

    <template #footer>
      <div class="flex w-full gap-2">
        <UButton
          class="flex-1 justify-center"
          color="neutral"
          variant="outline"
          size="lg"
          label="Cancelar"
          @click="sheet?.close()"
        />
        <UButton
          class="flex-1 justify-center"
          color="success"
          size="lg"
          icon="i-heroicons-check"
          label="Próxima partida"
          :disabled="!canConfirm"
          data-testid="confirm-next-match"
          @click="handleConfirm"
        />
      </div>
    </template>
  </AppSheet>
</template>

<script setup lang="ts">
import type { Player, TeamColor } from '~/stores/scoreboard'
import { COURT_TONES } from '~/utils/designTokens'

const COLORS: TeamColor[] = ['red', 'blue']

const store = useScoreboardStore()
const sheet = useTemplateRef('sheet')

const emit = defineEmits<{
  close: []
}>()

// Pré-seleciona quem está na frente no placar (empate: ninguém).
const { red, blue } = store.teams
const winner = ref<TeamColor | null>(
  red.score === blue.score ? null : red.score > blue.score ? 'red' : 'blue',
)

type Plan = ReturnType<typeof store.planNextMatch>
const plan = ref<Plan | null>(null)
const selected = ref<Record<TeamColor, string[]>>({ red: [], blue: [] })

const isRematch = computed(
  () =>
    !!plan.value && plan.value.rotation.incoming === plan.value.rotation.loser,
)

const colorsNeedingGuests = computed(() =>
  plan.value ? COLORS.filter((color) => plan.value!.needed[color] > 0) : [],
)

/** Nome de quem vai jogar com essa cor na próxima partida. */
const lineupName = (color: TeamColor) =>
  color === winner.value
    ? store.teams[color].name
    : (plan.value?.rotation.incoming ?? '')

const ids = (players: Player[]) => players.map((player) => player.id)

const resetToSuggestion = () => {
  if (!plan.value) return
  selected.value = {
    red: ids(plan.value.guests.red),
    blue: ids(plan.value.guests.blue),
  }
}

const chooseWinner = (color: TeamColor) => {
  winner.value = color
  plan.value = store.planNextMatch(color)
  resetToSuggestion()
}

if (winner.value) chooseWinner(winner.value)

const isTakenByOther = (color: TeamColor, playerId: string) =>
  selected.value[color === 'red' ? 'blue' : 'red'].includes(playerId)

const toggleGuest = (color: TeamColor, playerId: string) => {
  const current = selected.value[color]
  if (current.includes(playerId)) {
    selected.value[color] = current.filter((id) => id !== playerId)
  } else if (plan.value && current.length < plan.value.needed[color]) {
    selected.value[color] = [...current, playerId]
  }
}

/** Com gente de fora disponível, cada equipe incompleta precisa estar completa. */
const canConfirm = computed(() => {
  if (!plan.value || !winner.value) return false
  if (!plan.value.donors.length) return true
  return colorsNeedingGuests.value.every(
    (color) =>
      selected.value[color].length ===
      Math.min(plan.value!.needed[color], plan.value!.donors.length),
  )
})

const handleConfirm = () => {
  if (!plan.value || !winner.value) return
  const donorsById = new Map(
    plan.value.donors.map((player) => [player.id, player]),
  )
  const guestsOf = (color: TeamColor) =>
    selected.value[color].map((id) => donorsById.get(id)!).filter(Boolean)

  store.finishMatch(winner.value, {
    red: guestsOf('red'),
    blue: guestsOf('blue'),
  })
  sheet.value?.close()
}
</script>
