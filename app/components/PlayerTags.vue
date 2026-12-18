<template>
  <span class="flex flex-wrap items-center justify-center gap-0.5">
    <AppTag v-if="player.seed" kind="seed" title="Cabeça de chave">★</AppTag>
    <AppTag kind="skill" :title="`Habilidade ${skill} de ${SKILL_MAX}`">{{
      skill
    }}</AppTag>
    <AppTag
      v-for="position in positions"
      :key="position"
      kind="position"
      :title="POSITION_LABELS[position].full"
      >{{ POSITION_LABELS[position].short }}</AppTag
    >
    <AppTag
      v-for="deficiency in deficiencies"
      :key="deficiency"
      kind="deficiency"
      :title="DEFICIENCY_LABELS[deficiency].full"
      >{{ DEFICIENCY_LABELS[deficiency].short }}</AppTag
    >
  </span>
</template>

<script setup lang="ts">
import type { Player } from '~/stores/scoreboard'
import {
  DEFICIENCIES,
  DEFICIENCY_LABELS,
  POSITIONS,
  POSITION_LABELS,
  SKILL_MAX,
} from '~/utils/playerProfile'

/** Etiquetas do jogador: cabeça de chave, nível, posições e deficiências. */
const props = defineProps<{ player: Player }>()

const skill = computed(() => props.player.weight.toFixed(1))
const positions = computed(() =>
  POSITIONS.filter((position) => props.player.positions?.[position]),
)
const deficiencies = computed(() =>
  DEFICIENCIES.filter((deficiency) => props.player.deficiencies?.[deficiency]),
)
</script>
