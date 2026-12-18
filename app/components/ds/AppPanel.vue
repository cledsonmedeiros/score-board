<template>
  <section
    class="rounded-lg border border-zinc-200 p-3"
    :class="muted ? 'bg-zinc-50' : 'bg-white'"
  >
    <h3 v-if="title" class="mb-2 font-headline text-sm text-zinc-800">
      {{ title }}
    </h3>
    <p v-if="description" class="mb-2 text-xs text-zinc-500">
      {{ description }}
    </p>
    <slot />
  </section>
</template>

<script setup lang="ts">
/**
 * Bloco de seção dentro de painéis e modais (ex.: "Colar Base64",
 * "QR Code"). `muted` destaca o bloco principal com fundo cinza claro.
 */
withDefaults(
  defineProps<{
    title?: string
    description?: string
    muted?: boolean
  }>(),
  { title: undefined, description: undefined, muted: false },
)
</script>
