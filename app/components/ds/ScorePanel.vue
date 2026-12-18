<template>
  <div
    class="relative flex h-full w-full flex-col items-center justify-center
      overflow-hidden select-none"
    :class="tone.solid"
    :style="{ backgroundImage: 'var(--stripes)' }"
  >
    <!-- Nome e escalação -->
    <div
      class="absolute inset-x-0 flex flex-col items-center gap-1.5 px-4"
      :class="
        namePosition === 'top'
          ? 'top-[max(0.75rem,env(safe-area-inset-top))]'
          : 'bottom-3 flex-col-reverse'
      "
    >
      <h2 class="font-headline text-xl sm:text-2xl md:text-3xl">{{ name }}</h2>
      <div
        v-if="members.length || guests.length"
        class="flex max-h-[14dvh] max-w-xl flex-wrap justify-center gap-1
          overflow-hidden"
      >
        <span
          v-for="member in members"
          :key="member.id"
          class="max-w-24 truncate rounded-full bg-black/15 px-2 py-0.5
            text-[11px] font-semibold sm:max-w-36 sm:text-sm"
          >{{ member.name }}</span
        >
        <span
          v-for="guest in guests"
          :key="guest.id"
          class="max-w-24 truncate rounded-full border border-dashed
            border-current px-2 py-0.5 text-[11px] font-semibold opacity-90
            sm:max-w-36 sm:text-sm"
          title="Emprestado(a) só nesta partida"
          >{{ guest.name }}</span
        >
      </div>
    </div>

    <!-- Pontuação -->
    <Transition name="score-change" mode="out-in">
      <span
        :key="score"
        class="font-score drop-shadow-[0_6px_0_rgb(0_0_0/0.18)]"
        :class="compact ? 'text-[min(24vw,48dvh)]' : 'text-[min(46vw,27dvh)]'"
        :aria-label="`${name}: ${score} pontos`"
        >{{ score }}</span
      >
    </Transition>
  </div>
</template>

<script setup lang="ts">
import type { TeamTone } from '~/utils/designTokens'

interface Named {
  id: string
  name: string
}

/**
 * Metade do placar: cor da equipe com textura de quadra e número gigante.
 * `compact` é para o celular deitado (painel baixo e largo).
 */
withDefaults(
  defineProps<{
    name: string
    score: number
    tone: TeamTone
    members?: Named[]
    guests?: Named[]
    namePosition?: 'top' | 'bottom'
    compact?: boolean
  }>(),
  { members: () => [], guests: () => [], namePosition: 'top', compact: false },
)
</script>

<style scoped>
.score-change-enter-active {
  transition: all 0.1s cubic-bezier(0.34, 1.56, 0.64, 1);
}
.score-change-leave-active {
  transition: all 0.1s ease-in;
}
.score-change-enter-from {
  transform: scale(0.5);
  opacity: 0;
}
.score-change-leave-to {
  transform: scale(1.5);
  opacity: 0;
}
</style>
