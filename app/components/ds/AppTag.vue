<template>
  <span
    class="inline-flex items-center gap-0.5 rounded-sm font-headline
      leading-none whitespace-nowrap"
    :class="[
      TAG_KINDS[kind],
      size === 'sm' ? 'px-1 py-0.5 text-[10px]' : 'px-1.5 py-1 text-xs',
    ]"
    :title="title"
  >
    <slot />
  </span>
</template>

<script setup lang="ts">
import { TAG_KINDS, type TagKind } from '~/utils/designTokens'

/** Etiqueta curta de jogador/equipe. O significado vem de `kind` (ver TAG_KINDS). */
withDefaults(
  defineProps<{
    kind?: TagKind
    size?: 'sm' | 'md'
    title?: string
  }>(),
  { kind: 'neutral', size: 'sm', title: undefined },
)
</script>
