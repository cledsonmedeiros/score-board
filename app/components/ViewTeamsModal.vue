<template>
  <AppSheet
    ref="sheet"
    title="Equipes Atuais"
    size="2xl"
    @close="$emit('close')"
  >
    <TeamsEditor v-if="teams.some((t) => t.members.length > 0)" class="mb-4" />

    <!-- Aviso se não houver equipes -->
    <div v-else class="rounded-lg bg-yellow-50 p-8 text-center">
      <Icon
        name="heroicons:user-group"
        class="mx-auto mb-3 h-12 w-12 text-yellow-600"
      />
      <p class="mb-2 text-lg font-semibold text-yellow-800">
        Nenhuma equipe sorteada ainda
      </p>
      <p class="text-sm text-yellow-700">
        Vá para a página de gerenciamento para sortear equipes.
      </p>
    </div>

    <template #footer>
      <div class="flex w-full gap-3">
        <UButton
          v-if="teams.some((t) => t.members.length > 0)"
          class="flex-1 justify-center"
          size="lg"
          icon="i-heroicons-share"
          label="Compartilhar"
          @click="shareTeams"
        />
        <UButton
          class="flex-1 justify-center"
          color="neutral"
          variant="outline"
          size="lg"
          label="Fechar"
          @click="sheet?.close()"
        />
      </div>
    </template>
  </AppSheet>
</template>

<script setup lang="ts">
import type { Team } from '~/stores/scoreboard'

const notify = useNotify()
const sheet = useTemplateRef('sheet')

defineEmits<{
  close: []
}>()

const props = defineProps<{
  teams: Team[]
}>()

const shareTeams = async () => {
  const teamsWithMembers = props.teams.filter((t) => t.members.length > 0)

  if (teamsWithMembers.length === 0) return

  // Criar texto formatado com as equipes
  let shareText = '🏆 Equipes Sorteadas - ScoreBoard\n\n'

  teamsWithMembers.forEach((team, index) => {
    // const totalWeight = team.members.reduce((sum, m) => sum + m.weight, 0)

    shareText += `${team.name} · ${team.members.length} jogador${team.members.length > 1 ? 'es' : ''}\n`

    team.members.forEach((member) => {
      // const stars = '⭐'.repeat(member.weight)
      // shareText += `  • ${member.name} ${stars}\n`
      shareText += `• ${member.name}\n`
    })

    // if (team.score > 0) {
    //   shareText += `🏆 Pontos: ${team.score}\n`
    // }

    shareText += '\n'
  })

  // Usar Web Share API se disponível
  if (navigator.share) {
    try {
      await navigator.share({
        title: 'Equipes Sorteadas - ScoreBoard',
        text: shareText,
      })
    } catch (error) {
      // Usuário cancelou o compartilhamento ou erro
      if (error instanceof Error && error.name !== 'AbortError') {
        console.error('Erro ao compartilhar:', error)
        fallbackShare(shareText)
      }
    }
  } else {
    // Fallback: copiar para clipboard
    fallbackShare(shareText)
  }
}

const fallbackShare = async (text: string) => {
  try {
    await navigator.clipboard.writeText(text)
    notify.success('Texto copiado para a área de transferência!')
  } catch (error) {
    console.error('Erro ao copiar:', error)
    notify.error('Não foi possível compartilhar. Tente novamente.')
  }
}
</script>
