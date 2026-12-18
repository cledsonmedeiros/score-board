<template>
  <div>
    <!-- Divisão alternativa (todos jogam), só quando ficou muito equilibrada -->
    <UAlert
      v-if="alternativeLabel"
      class="mb-3"
      color="success"
      variant="soft"
      icon="i-heroicons-light-bulb"
      :title="`Dividir em ${alternativeLabel} (todos jogam) ficou muito equilibrado.`"
      description="Sem equipe incompleta para completar."
      :actions="[
        {
          label: `Usar ${alternativeLabel}`,
          color: 'success',
          variant: 'solid',
          onClick: () => store.useAlternativeDraw(),
        },
      ]"
      data-testid="alternative-draw"
    />

    <!-- Resultado do sorteio, já ajustável antes de confirmar -->
    <TeamsEditor class="mb-4" />
  </div>
</template>

<script setup lang="ts">
import { useScoreboardStore } from '~/stores/scoreboard'

const store = useScoreboardStore()

/** Ex.: "4/3/3". */
const alternativeLabel = computed(() =>
  store.alternativeDraw
    ? store.alternativeDraw.map((team) => team.members.length).join('/')
    : '',
)
</script>
