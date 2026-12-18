<template>
  <div
    v-if="matchHasScore || nextTeam"
    class="absolute top-1/2 left-1/2 z-10 flex -translate-x-1/2 -translate-y-1/2
      items-center gap-2 rounded-full bg-zinc-950/85 p-1.5 shadow-xl
      backdrop-blur-md"
    :class="isLandscape ? 'flex-col' : 'flex-row'"
  >
    <button
      :class="[BUTTON, 'bg-red-600 hover:bg-red-500']"
      :disabled="!redTeamHasScore"
      aria-label="Tirar um ponto da equipe vermelha"
      @click="store.decrementTeamScore('red')"
    >
      <Icon name="heroicons:minus-20-solid" class="size-6" />
    </button>

    <button
      v-if="matchHasScore"
      aria-label="Zerar placar"
      :class="[BUTTON, 'size-10 bg-zinc-800 hover:bg-zinc-700']"
      @click="handleResetScores()"
    >
      <Icon name="heroicons:arrow-path" class="size-5" />
    </button>

    <span
      v-if="nextTeam"
      class="rounded-full bg-volt-300 px-3 py-1.5 font-headline text-xs
        whitespace-nowrap text-zinc-950"
      data-testid="next-team"
      >Próxima: {{ nextTeam }}</span
    >

    <button
      :class="[BUTTON, 'bg-blue-600 hover:bg-blue-500']"
      :disabled="!blueTeamHasScore"
      aria-label="Tirar um ponto da equipe azul"
      @click="store.decrementTeamScore('blue')"
    >
      <Icon name="heroicons:minus-20-solid" class="size-6" />
    </button>
  </div>
</template>

<script setup lang="ts">
const store = useScoreboardStore()
const { askConfirm } = usePrompt()
const { isLandscape } = useOrientation()

const BUTTON =
  'grid size-12 shrink-0 cursor-pointer place-items-center rounded-full text-white transition-colors disabled:cursor-not-allowed disabled:opacity-40'

const redTeamHasScore = computed(() => store.redTeam?.score > 0)
const blueTeamHasScore = computed(() => store.blueTeam?.score > 0)
const matchHasScore = computed(
  () => redTeamHasScore.value || blueTeamHasScore.value,
)
/** Primeira equipe da fila (entra quando a partida acabar). */
const nextTeam = computed(() => store.queue[0] ?? '')

const handleResetScores = async () => {
  const confirmed = await askConfirm({
    title: 'Resetar placar?',
    confirmLabel: 'Resetar',
    cancelLabel: 'Cancelar',
    confirmTone: 'danger',
  })

  if (confirmed) {
    store.resetScores()
  }
}
</script>
