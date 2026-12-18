<template>
  <AppSheet
    ref="sheet"
    title="Selecionar Equipes"
    size="md"
    @close="emit('close')"
  >
    <!-- Aviso se não houver equipes -->
    <UAlert
      v-if="store.availableTeams.length === 0"
      color="warning"
      variant="soft"
      icon="i-heroicons-exclamation-triangle"
      title="Nenhuma equipe disponível. Sorteie as equipes primeiro."
    />

    <!-- Lista de Times -->
    <div v-else>
      <p class="mb-3 text-sm text-zinc-600">
        Toque em um time para selecionar. Toque novamente para alternar a cor.
      </p>
      <div>
        <div class="grid gap-2">
          <AppChoiceCard
            v-for="(team, index) in store.availableTeams"
            :key="index"
            :selected="!!getTeamColor(team)"
            :tone="COURT_TONES[getTeamColor(team) ?? 'blue']"
            :selected-label="getTeamColor(team) === 'red' ? 'Vermelho' : 'Azul'"
            @click="handleTeamClick(team)"
          >
            <!-- Nome e contagem -->
            <div class="mb-2 flex items-baseline gap-2 pr-20">
              <span
                class="font-headline text-base"
                :class="
                  getTeamColor(team)
                    ? COURT_TONES[getTeamColor(team)!].text
                    : 'text-zinc-900'
                "
                >{{ team.name }}</span
              >
              <span class="text-xs text-zinc-500">
                {{ team.members.length }}
                {{ team.members.length === 1 ? 'jogador' : 'jogadores' }}
              </span>
            </div>

            <!-- Membros -->
            <div class="flex flex-wrap gap-1.5">
              <PlayerBadge
                v-for="member in team.members"
                :key="member.id"
                :player="member"
              />
            </div>
          </AppChoiceCard>
        </div>
      </div>
    </div>

    <template #footer>
      <div class="flex w-full gap-3">
        <UButton
          class="flex-1 justify-center"
          color="neutral"
          variant="outline"
          size="lg"
          label="Cancelar"
          @click="sheet?.close()"
        />
        <UButton
          class="flex-1 justify-center"
          size="lg"
          label="Confirmar"
          :disabled="store.availableTeams.length === 0"
          @click="handleConfirm"
        />
      </div>
    </template>
  </AppSheet>
</template>

<script setup lang="ts">
import type { Team, TeamColor } from '~/stores/scoreboard'
import { COURT_TONES } from '~/utils/designTokens'

const store = useScoreboardStore()
const sheet = useTemplateRef('sheet')

const emit = defineEmits<{
  close: []
}>()

const localRedTeam = ref<Team | null>(null)
const localBlueTeam = ref<Team | null>(null)

// Inicializar com os times atuais comparando pelo nome
onMounted(() => {
  const currentRed = store.teams.red
  const currentBlue = store.teams.blue

  // Encontrar os times correspondentes em allTeams
  localRedTeam.value =
    store.allTeams.find((t) => t.name === currentRed.name) || null
  localBlueTeam.value =
    store.allTeams.find((t) => t.name === currentBlue.name) || null
})

// Retorna a cor do time comparando pelo nome
const getTeamColor = (team: Team): TeamColor | null => {
  if (localRedTeam.value && team.name === localRedTeam.value.name) return 'red'
  if (localBlueTeam.value && team.name === localBlueTeam.value.name)
    return 'blue'
  return null
}

const handleTeamClick = (team: Team) => {
  // Se o time clicado já é vermelho, troca para azul
  if (localRedTeam.value && team.name === localRedTeam.value.name) {
    const temp = localRedTeam.value
    localRedTeam.value = localBlueTeam.value
    localBlueTeam.value = temp
  }
  // Se o time clicado já é azul, troca para vermelho
  else if (localBlueTeam.value && team.name === localBlueTeam.value.name) {
    const temp = localBlueTeam.value
    localBlueTeam.value = localRedTeam.value
    localRedTeam.value = temp
  }
  // Se o time não está selecionado, seleciona como vermelho
  else {
    localRedTeam.value = team
  }
}

const handleConfirm = () => {
  if (localRedTeam.value) store.setSelectedTeam('red', localRedTeam.value)
  if (localBlueTeam.value) store.setSelectedTeam('blue', localBlueTeam.value)
  store.resetScores()
  sheet.value?.close()
}
</script>
