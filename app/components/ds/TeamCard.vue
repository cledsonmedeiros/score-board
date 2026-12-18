<template>
  <section
    class="flex flex-col overflow-hidden rounded-lg border-2 bg-white shadow-sm
      transition-shadow"
    :class="[
      tone.border,
      highlighted ? ['ring-2 ring-offset-2', tone.ring] : '',
    ]"
  >
    <header
      class="flex items-center justify-between gap-2 px-3 py-2"
      :class="tone.solid"
      :style="{ backgroundImage: 'var(--stripes)' }"
    >
      <h3 class="font-headline text-lg leading-none">{{ name }}</h3>
      <slot name="actions" />
    </header>
    <div class="flex flex-1 flex-col gap-2 p-3">
      <slot />
    </div>
    <footer v-if="$slots.footer" class="border-t border-zinc-100 px-3 py-2">
      <slot name="footer" />
    </footer>
  </section>
</template>

<script setup lang="ts">
import type { TeamTone } from '~/utils/designTokens'

/** Cartão de equipe: faixa com a cor da equipe, corpo e rodapé de resumo. */
withDefaults(
  defineProps<{
    name: string
    tone: TeamTone
    highlighted?: boolean
  }>(),
  { highlighted: false },
)
</script>
