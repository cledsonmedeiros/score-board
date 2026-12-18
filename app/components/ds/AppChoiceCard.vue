<template>
  <button
    type="button"
    class="relative w-full touch-manipulation overflow-hidden rounded-lg
      border-2 bg-white p-3 text-left transition-all active:scale-[0.98]"
    :class="
      selected
        ? [tone.border, tone.soft, 'shadow-md']
        : 'border-zinc-200 hover:border-zinc-300'
    "
    :aria-pressed="selected"
  >
    <span
      v-if="selected"
      class="absolute top-0 right-0 rounded-bl-lg px-2 py-0.5 font-headline
        text-[10px]"
      :class="tone.solid"
      >{{ selectedLabel }}</span
    >
    <slot />
  </button>
</template>

<script setup lang="ts">
import type { TeamTone } from '~/utils/designTokens'
import { TEAM_TONES } from '~/utils/designTokens'

/** Cartão selecionável (escolher vencedor, equipe, opção). */
withDefaults(
  defineProps<{
    selected?: boolean
    tone?: TeamTone
    selectedLabel?: string
  }>(),
  { selected: false, tone: () => TEAM_TONES[1], selectedLabel: 'Selecionado' },
)
</script>
