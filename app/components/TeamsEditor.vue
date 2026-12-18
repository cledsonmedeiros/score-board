<template>
  <div>
    <!-- Dica de uso / estado da seleção -->
    <div
      class="mb-3 flex items-center justify-between gap-2 rounded-lg p-3 text-xs
        transition-colors"
      :class="
        selected || dragging
          ? 'bg-zinc-950 text-white'
          : 'bg-indigo-50 text-indigo-900'
      "
      aria-live="polite"
    >
      <p class="flex items-center gap-2">
        <Icon
          :name="
            dragging
              ? 'heroicons:arrows-pointing-out'
              : selected
                ? 'heroicons:arrows-right-left'
                : 'heroicons:hand-raised'
          "
          class="h-4 w-4 shrink-0"
        />
        <span v-if="dragging">Solte em outra equipe para mover.</span>
        <span v-else-if="selected">
          <strong>{{ selected.player.name }}</strong> selecionado. Toque em um
          jogador de outra equipe para trocar, ou em “Mover para cá”.
        </span>
        <span v-else>
          Arraste um jogador para outra equipe, ou toque em dois jogadores para
          trocá-los.
        </span>
      </p>
      <button
        v-if="selected"
        type="button"
        class="shrink-0 rounded-full bg-white/20 px-2 py-1 font-semibold
          hover:bg-white/30"
        @click="selected = null"
      >
        Cancelar
      </button>
    </div>

    <div class="grid gap-3 md:grid-cols-2">
      <TeamCard
        v-for="(team, teamIndex) in teams"
        :key="team.name"
        :name="team.name"
        :tone="teamTone(teamIndex)"
        :highlighted="isTarget(teamIndex)"
        class="min-h-40"
        :data-testid="`team-card-${teamIndex}`"
      >
        <template #actions>
          <Transition name="fade" mode="out-in">
            <button
              v-if="selected && selected.teamIndex !== teamIndex"
              type="button"
              class="rounded-full bg-white px-2 py-1 font-headline text-xs
                text-zinc-950 shadow-sm hover:bg-volt-300"
              @click="moveSelectedTo(teamIndex)"
            >
              Mover para cá
            </button>
            <AppTag
              v-else-if="missingOf(team.members.length)"
              kind="incomplete"
              size="md"
              title="Quando entrar, é completada por jogadores do time que perder"
            >
              Incompleta · +{{ missingOf(team.members.length) }} do perdedor
            </AppTag>
          </Transition>
        </template>

        <VueDraggable
          v-model="team.members"
          group="teams"
          :animation="200"
          :delay="120"
          :delay-on-touch-only="true"
          ghost-class="drag-ghost"
          chosen-class="drag-chosen"
          drag-class="drag-active"
          class="grid min-h-16 flex-1 grid-cols-2 content-start gap-2 rounded-md
            transition-colors"
          :class="
            dragging
              ? 'bg-white/60 outline-2 outline-indigo-300 outline-dashed'
              : ''
          "
          @start="onDragStart"
          @end="onDragEnd"
        >
          <button
            v-for="member in team.members"
            :key="member.id"
            type="button"
            data-testid="team-member"
            class="cursor-grab touch-manipulation rounded-lg text-left
              transition-transform duration-150 select-none
              active:cursor-grabbing"
            :class="
              selected?.player.id === member.id
                ? 'scale-105 ring-2 ring-indigo-500 ring-offset-1'
                : 'hover:scale-[1.03]'
            "
            @click="handlePlayerClick(teamIndex, member)"
          >
            <PlayerBadge :player="member" layout="vertical" />
          </button>
        </VueDraggable>

        <template #footer>
          <TeamSummaryLine :team="team" class="border-0 pt-0" />
        </template>
      </TeamCard>
    </div>
  </div>
</template>

<script setup lang="ts">
import { VueDraggable } from 'vue-draggable-plus'
import type { Player } from '~/stores/scoreboard'
import { teamTone } from '~/utils/designTokens'
import { missingPlayers } from '~/utils/matchQueue'

/**
 * Ajuste das equipes já formadas: arrastar e soltar move um jogador para outra
 * equipe; tocar em dois jogadores de equipes diferentes os troca.
 * Edita `store.allTeams` diretamente e persiste via `commitTeamEdits`.
 */
const store = useScoreboardStore()
const teams = computed(() => store.allTeams)

const selected = ref<{ teamIndex: number; player: Player } | null>(null)
const dragging = ref(false)

const missingOf = (size: number) => missingPlayers(size, store.matchTeamSize)

const isTarget = (teamIndex: number) =>
  !!selected.value && selected.value.teamIndex !== teamIndex

const handlePlayerClick = (teamIndex: number, player: Player) => {
  const current = selected.value
  if (!current || current.teamIndex === teamIndex) {
    selected.value =
      current?.player.id === player.id ? null : { teamIndex, player }
    return
  }
  store.swapPlayers(current.player.id, player.id)
  selected.value = null
}

const moveSelectedTo = (teamIndex: number) => {
  const current = selected.value
  if (!current) return
  store.movePlayer(current.player.id, teamIndex)
  selected.value = null
}

const onDragStart = () => {
  selected.value = null
  dragging.value = true
}

const onDragEnd = () => {
  dragging.value = false
  store.commitTeamEdits()
}
</script>

<style scoped>
:deep(.drag-ghost) {
  opacity: 0.35;
  transform: scale(0.95);
}
:deep(.drag-chosen) {
  box-shadow: 0 8px 20px rgb(79 70 229 / 0.35);
}
:deep(.drag-active) {
  transform: rotate(3deg) scale(1.05);
}
.fade-enter-active,
.fade-leave-active {
  transition:
    opacity 0.15s ease,
    transform 0.15s ease;
}
.fade-enter-from,
.fade-leave-to {
  opacity: 0;
  transform: scale(0.9);
}
</style>
