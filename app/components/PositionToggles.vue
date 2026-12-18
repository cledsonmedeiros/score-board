<template>
  <FlagToggles
    :model-value="modelValue"
    :keys="POSITIONS"
    :labels="POSITION_LABELS"
    group-label="Posições do jogador"
    :size="size"
    @update="onUpdate"
  />
</template>

<script setup lang="ts">
import {
  POSITIONS,
  POSITION_LABELS,
  type PlayerPositions,
} from '~/utils/playerProfile'

withDefaults(
  defineProps<{
    modelValue: PlayerPositions
    size?: 'sm' | 'md'
  }>(),
  { size: 'md' },
)

const emit = defineEmits<{
  update: [value: PlayerPositions]
}>()

// FlagToggles só devolve as mesmas chaves recebidas em `keys`.
const onUpdate = (value: Record<string, boolean>) =>
  emit('update', value as PlayerPositions)
</script>
