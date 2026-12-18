<template>
  <div
    v-if="layout === 'vertical'"
    class="flex flex-col items-center gap-1 rounded-md bg-white px-2 py-1.5
      shadow-xs ring-1 ring-zinc-200"
  >
    <span
      class="flex max-w-full items-center gap-1 truncate text-sm font-semibold
        text-zinc-900"
      :title="player.name"
    >
      <span :class="genderColor" class="font-bold" :title="genderTitle">{{
        genderSymbol
      }}</span>
      <span class="truncate">{{ player.name }}</span>
    </span>
    <PlayerTags :player="player" />
  </div>

  <span
    v-else
    class="inline-flex items-center gap-1.5 rounded-full bg-zinc-100 py-1 pr-1.5
      pl-2.5 text-xs md:text-sm"
  >
    <span
      class="flex max-w-[120px] items-center gap-1 truncate font-semibold
        text-zinc-900"
      :title="player.name"
    >
      <span :class="genderColor" class="font-bold" :title="genderTitle">{{
        genderSymbol
      }}</span>
      <span class="truncate">{{ player.name }}</span>
    </span>
    <PlayerTags :player="player" />
  </span>
</template>

<script setup lang="ts">
import type { Player } from '~/stores/scoreboard'

const props = defineProps<{
  player: Player
  layout?: 'horizontal' | 'vertical'
}>()

const genderSymbol = computed(() => (props.player.gender === 'F' ? '♀' : '♂'))
const genderTitle = computed(() =>
  props.player.gender === 'F' ? 'Feminino' : 'Masculino',
)
const genderColor = computed(() =>
  props.player.gender === 'F' ? 'text-pink-500' : 'text-blue-600',
)
</script>
