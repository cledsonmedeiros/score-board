<template>
  <FlagToggles
    :model-value="modelValue"
    :keys="DEFICIENCIES"
    :labels="DEFICIENCY_LABELS"
    group-label="Deficiências do jogador"
    active-color="error"
    :size="size"
    @update="onUpdate"
  />
</template>

<script setup lang="ts">
import {
  DEFICIENCIES,
  DEFICIENCY_LABELS,
  type PlayerDeficiencies,
} from '~/utils/playerProfile'

withDefaults(
  defineProps<{
    modelValue: PlayerDeficiencies
    size?: 'sm' | 'md'
  }>(),
  { size: 'md' },
)

const emit = defineEmits<{
  update: [value: PlayerDeficiencies]
}>()

// FlagToggles só devolve as mesmas chaves recebidas em `keys`.
const onUpdate = (value: Record<string, boolean>) =>
  emit('update', value as PlayerDeficiencies)
</script>
