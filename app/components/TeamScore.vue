<template>
  <!-- div (e não button): o painel tem um título <h2>, que não pode ficar dentro de <button>. -->
  <div
    class="relative flex flex-1 cursor-pointer touch-manipulation"
    :data-testid="`score-${color}`"
    @click="store.incrementTeamScore(color)"
  >
    <ScorePanel
      :name="team.name"
      :score="team.score"
      :tone="COURT_TONES[color]"
      :members="team.members ?? []"
      :guests="team.guests ?? []"
      :name-position="namePosition"
      :compact="isLandscape"
    />
  </div>
</template>

<script setup lang="ts">
import type { TeamColor } from '~/stores/scoreboard'
import { COURT_TONES } from '~/utils/designTokens'

/** Metade do placar ligada à store: tocar soma um ponto para a equipe. */
const props = defineProps<{ color: TeamColor }>()

const store = useScoreboardStore()
const { isLandscape } = useOrientation()

const team = computed(() => store.teams[props.color])

// Em retrato, o nome da equipe de baixo fica na borda de baixo (longe da
// barra do meio); deitado, os dois ficam no topo.
const namePosition = computed(() =>
  props.color === 'blue' && !isLandscape.value ? 'bottom' : 'top',
)
</script>
