<template>
  <div class="flex gap-1" role="group" :aria-label="groupLabel">
    <UButton
      v-for="key in keys"
      :key="key"
      :size="size"
      :color="modelValue[key] ? activeColor : 'neutral'"
      :variant="modelValue[key] ? 'subtle' : 'outline'"
      :aria-pressed="modelValue[key]"
      :title="labels[key]?.full"
      :label="labels[key]?.short"
      :class="modelValue[key] ? '' : 'text-dimmed'"
      @click="toggle(key)"
    />
  </div>
</template>

<script setup lang="ts">
/** Conjunto de marcações liga/desliga (posições, deficiências). */
const props = withDefaults(
  defineProps<{
    modelValue: Record<string, boolean>
    keys: readonly string[]
    labels: Record<string, { short: string; full: string }>
    /** Rótulo acessível do grupo. */
    groupLabel: string
    activeColor?: 'success' | 'error'
    size?: 'sm' | 'md'
  }>(),
  { activeColor: 'success', size: 'md' },
)

const emit = defineEmits<{
  update: [value: Record<string, boolean>]
}>()

const toggle = (key: string) => {
  emit('update', { ...props.modelValue, [key]: !props.modelValue[key] })
}
</script>
