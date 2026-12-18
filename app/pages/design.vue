<template>
  <div v-if="isDev" class="h-dvh overflow-y-auto bg-zinc-50 text-zinc-900">
    <header
      class="sticky top-0 z-10 bg-zinc-950 px-4 py-4 text-white"
      :style="{ backgroundImage: 'var(--stripes)' }"
    >
      <p class="font-headline text-xs text-volt-300">ScoreBoard</p>
      <h1 class="font-headline text-3xl">Design system</h1>
      <p class="text-sm text-zinc-300">
        Esportivo vibrante · só em desenvolvimento
      </p>
    </header>

    <main class="mx-auto flex max-w-3xl flex-col gap-10 px-4 py-6">
      <!-- Cores -->
      <section data-testid="ds-colors">
        <h2 class="mb-1 font-headline text-xl">Cores</h2>
        <p class="mb-3 text-sm text-zinc-600">
          Base neutra (zinc), ação em índigo, destaque em volt (sempre com texto
          escuro). Rosa só para o gênero feminino.
        </p>
        <div class="grid grid-cols-3 gap-2 sm:grid-cols-5">
          <div
            v-for="swatch in BRAND_SWATCHES"
            :key="swatch.name"
            class="overflow-hidden rounded-lg ring-1 ring-zinc-200"
          >
            <div class="h-14" :class="swatch.bg" />
            <p class="bg-white px-2 py-1 text-xs">
              <strong>{{ swatch.name }}</strong
              ><br /><span class="text-zinc-500">{{ swatch.use }}</span>
            </p>
          </div>
        </div>

        <h3 class="mt-4 mb-2 text-sm font-semibold">
          Equipes (ordem do sorteio)
        </h3>
        <div class="grid grid-cols-5 gap-2">
          <div
            v-for="(tone, index) in TEAM_TONES"
            :key="tone.key"
            class="flex h-16 flex-col justify-end rounded-lg p-2"
            :class="tone.solid"
            :style="{ backgroundImage: 'var(--stripes)' }"
          >
            <span class="font-headline text-sm leading-none"
              >Eq {{ index + 1 }}</span
            >
            <span class="text-[10px] opacity-80">{{ tone.label }}</span>
          </div>
        </div>
      </section>

      <!-- Tipografia -->
      <section data-testid="ds-type">
        <h2 class="mb-3 font-headline text-xl">Tipografia</h2>
        <div
          class="flex items-end gap-6 rounded-lg bg-white p-4 ring-1
            ring-zinc-200"
        >
          <span class="font-score text-8xl text-zinc-950">25</span>
          <div class="flex flex-col gap-1">
            <span class="font-headline text-2xl">Equipe 1</span>
            <span class="text-base font-semibold">Inter 600 — rótulos</span>
            <span class="text-sm text-zinc-600"
              >Inter 400 — texto corrido e ajuda.</span
            >
          </div>
        </div>
        <ul class="mt-2 list-disc pl-5 text-xs text-zinc-600">
          <li>
            <code>font-score</code>: placar e contadores (números tabulares).
          </li>
          <li>
            <code>font-headline</code>: nomes de equipe e títulos (caixa alta).
          </li>
          <li>Inter: todo o resto.</li>
        </ul>
      </section>

      <!-- Botões -->
      <section data-testid="ds-buttons">
        <h2 class="mb-3 font-headline text-xl">Botões</h2>
        <div class="flex flex-wrap gap-2">
          <UButton label="Sortear equipes" icon="i-heroicons-sparkles" />
          <UButton
            label="Próxima partida"
            color="success"
            icon="i-heroicons-check"
          />
          <UButton label="Cancelar" color="neutral" variant="outline" />
          <UButton label="Sortear de novo" color="neutral" variant="soft" />
          <UButton
            label="Remover"
            color="error"
            variant="ghost"
            icon="i-heroicons-trash"
          />
        </div>
        <p class="mt-2 text-xs text-zinc-600">
          Uma ação principal por tela (sólido). Secundárias em outline/soft.
          Destrutivas em vermelho, nunca sólidas fora de confirmação.
        </p>
      </section>

      <!-- Etiquetas -->
      <section data-testid="ds-tags">
        <h2 class="mb-3 font-headline text-xl">Etiquetas</h2>
        <div class="flex flex-wrap items-center gap-2">
          <AppTag kind="seed">★</AppTag>
          <AppTag kind="skill">8.5</AppTag>
          <AppTag kind="position">LEV</AppTag>
          <AppTag kind="position">ATA</AppTag>
          <AppTag kind="deficiency">SAQ</AppTag>
          <AppTag kind="deficiency">ALVO</AppTag>
          <AppTag kind="incomplete">Incompleta · +2</AppTag>
          <AppTag kind="guest" class="text-zinc-700">Emprestado</AppTag>
          <AppTag kind="neutral">4 jogadores</AppTag>
        </div>
        <p class="mt-2 text-xs text-zinc-600">
          Cada cor tem um significado fixo: verde = posição, rosa = deficiência,
          volt = cabeça de chave, âmbar = atenção, tracejado = emprestado.
        </p>

        <h3 class="mt-4 mb-2 text-sm font-semibold">Jogador</h3>
        <div class="grid grid-cols-2 gap-2">
          <PlayerBadge
            v-for="player in SAMPLE_PLAYERS"
            :key="player.id"
            :player="player"
            layout="vertical"
          />
        </div>
      </section>

      <!-- Avisos -->
      <section data-testid="ds-alerts">
        <h2 class="mb-3 font-headline text-xl">Avisos</h2>
        <div class="flex flex-col gap-2">
          <UAlert
            color="info"
            variant="soft"
            icon="i-heroicons-hand-raised"
            title="Arraste um jogador para outra equipe, ou toque em dois para trocá-los."
          />
          <UAlert
            color="success"
            variant="soft"
            icon="i-heroicons-light-bulb"
            title="Dividir em 4/3/3 ficou muito equilibrado."
          />
          <UAlert
            color="warning"
            variant="soft"
            icon="i-heroicons-user-plus"
            title="Completar EQUIPE 3 com 2 jogadores de EQUIPE 2"
            description="Só nesta partida."
          />
          <UAlert
            color="error"
            variant="soft"
            icon="i-heroicons-exclamation-triangle"
            title="Com 4 jogadores não dá para formar 2 equipes de 4."
          />
        </div>
      </section>

      <!-- Cartões -->
      <section data-testid="ds-cards">
        <h2 class="mb-3 font-headline text-xl">Cartões</h2>
        <h3 class="mb-2 text-sm font-semibold">Escolha (ex.: quem venceu)</h3>
        <div class="grid grid-cols-2 gap-2">
          <AppChoiceCard
            v-for="(side, index) in CHOICES"
            :key="side.name"
            :selected="winner === index"
            :tone="side.tone"
            selected-label="Venceu"
            @click="winner = index"
          >
            <span class="font-headline text-sm" :class="side.tone.text">{{
              side.name
            }}</span>
            <span class="block font-score text-5xl text-zinc-950">{{
              side.score
            }}</span>
          </AppChoiceCard>
        </div>

        <h3 class="mt-4 mb-2 text-sm font-semibold">Equipe</h3>
        <div class="grid gap-3 sm:grid-cols-2">
          <TeamCard
            v-for="(team, index) in SAMPLE_TEAMS"
            :key="team.name"
            :name="team.name"
            :tone="teamTone(index)"
            :highlighted="index === 0"
          >
            <template v-if="index === 2" #actions>
              <AppTag kind="incomplete" class="bg-white/90"
                >+2 do perdedor</AppTag
              >
            </template>
            <div class="grid grid-cols-2 gap-2">
              <PlayerBadge
                v-for="player in team.members"
                :key="player.id"
                :player="player"
                layout="vertical"
              />
            </div>
            <template #footer>
              <TeamSummaryLine :team="team" class="border-0 pt-0" />
            </template>
          </TeamCard>
        </div>
      </section>

      <!-- Painéis -->
      <section data-testid="ds-panels">
        <h2 class="mb-3 font-headline text-xl">Painéis</h2>
        <div class="flex flex-col gap-3">
          <AppPanel muted title="Colar Base64">
            <UTextarea
              aria-label="Exemplo"
              placeholder="Bloco principal da tela: fundo cinza claro"
              :rows="2"
              class="w-full"
            />
          </AppPanel>
          <AppPanel
            title="Importar via QR Code (imagem)"
            description="Blocos secundários ficam com fundo branco."
          >
            <UButton
              block
              label="Escolher imagem"
              color="neutral"
              variant="soft"
            />
          </AppPanel>
        </div>
        <p class="mt-2 text-xs text-zinc-600">
          Seções dentro de modais. Título em <code>font-headline</code>; avisos
          dentro do bloco com <code>UAlert</code>, nunca texto colorido solto.
        </p>
      </section>

      <!-- Placar -->
      <section data-testid="ds-scoreboard">
        <h2 class="mb-3 font-headline text-xl">Placar</h2>
        <div
          class="relative mx-auto flex h-[640px] w-[320px] flex-col
            overflow-hidden rounded-[2rem] border-8 border-zinc-950 shadow-xl"
        >
          <div class="flex-1">
            <ScorePanel
              name="Equipe 1"
              :score="24"
              :tone="COURT_TONES.red"
              :members="SAMPLE_TEAMS[0]!.members"
            />
          </div>
          <div class="flex-1">
            <ScorePanel
              name="Equipe 3"
              :score="22"
              :tone="COURT_TONES.blue"
              :members="SAMPLE_TEAMS[2]!.members"
              :guests="SAMPLE_GUESTS"
              name-position="bottom"
            />
          </div>
          <div
            class="absolute top-1/2 left-1/2 flex -translate-x-1/2
              -translate-y-1/2 items-center gap-2 rounded-full bg-zinc-950/85
              p-1.5 shadow-lg backdrop-blur"
          >
            <span
              class="grid size-10 place-items-center rounded-full bg-red-600
                font-score text-2xl text-white"
              >−</span
            >
            <span
              class="rounded-full bg-volt-300 px-3 py-1 font-headline text-xs
                whitespace-nowrap text-zinc-950"
              >Próxima: Eq 2</span
            >
            <span
              class="grid size-10 place-items-center rounded-full bg-blue-600
                font-score text-2xl text-white"
              >−</span
            >
          </div>
        </div>
        <p class="mt-2 text-center text-xs text-zinc-600">
          Toque na metade para pontuar. Emprestados com borda tracejada.
        </p>
      </section>
    </main>
  </div>
</template>

<script setup lang="ts">
import type { Player, Team } from '~/stores/scoreboard'
import { COURT_TONES, TEAM_TONES, teamTone } from '~/utils/designTokens'
import { emptyDeficiencies, emptyPositions } from '~/utils/playerProfile'

/** Catálogo do design system: existe só em desenvolvimento. */
const isDev = import.meta.dev
if (!isDev) await navigateTo('/', { replace: true })

useHead({ title: 'Design system · ScoreBoard' })

const BRAND_SWATCHES = [
  { name: 'Índigo 600', bg: 'bg-indigo-600', use: 'Ação principal' },
  { name: 'Volt 300', bg: 'bg-volt-300', use: 'Destaque' },
  { name: 'Zinc 950', bg: 'bg-zinc-950', use: 'Texto, faixas' },
  { name: 'Rosa 500', bg: 'bg-pink-500', use: 'Feminino' },
  { name: 'Esmeralda', bg: 'bg-emerald-600', use: 'Sucesso, posição' },
  { name: 'Âmbar', bg: 'bg-amber-500', use: 'Atenção' },
  { name: 'Rosa forte', bg: 'bg-rose-600', use: 'Erro, deficiência' },
  { name: 'Céu', bg: 'bg-sky-500', use: 'Informação' },
] as const

let id = 0
function sample(
  name: string,
  weight: number,
  gender: 'M' | 'F',
  extra: Partial<Player> = {},
): Player {
  return {
    id: `ds-${id++}`,
    name,
    weight,
    gender,
    positions: emptyPositions(),
    deficiencies: emptyDeficiencies(),
    seed: false,
    enabled: true,
    createdAt: 0,
    ...extra,
  }
}
const all = { setter: true, receiver: true, attacker: true }
const atk = { setter: false, receiver: false, attacker: true }

const SAMPLE_PLAYERS = [
  sample('Fagner', 8.5, 'M', { seed: true, positions: all }),
  sample('Victoria', 4, 'F', {
    deficiencies: { ...emptyDeficiencies(), receiveTarget: true },
  }),
]

const SAMPLE_TEAMS: Team[] = [
  {
    name: 'EQUIPE 1',
    score: 0,
    members: [
      SAMPLE_PLAYERS[0]!,
      sample('Karol', 5, 'F'),
      sample('Frank', 7.5, 'M', { positions: atk }),
      sample('Emanuel', 4.5, 'M', {
        deficiencies: { ...emptyDeficiencies(), noServe: true },
      }),
    ],
  },
  {
    name: 'EQUIPE 2',
    score: 0,
    members: [
      sample('Kel', 8, 'M', { seed: true, positions: all }),
      sample('Lu', 7, 'F', { positions: atk }),
      sample('Binho', 8, 'M', { positions: { ...atk, setter: true } }),
      SAMPLE_PLAYERS[1]!,
    ],
  },
  {
    name: 'EQUIPE 3',
    score: 0,
    members: [
      sample('Mercia', 6.5, 'F'),
      sample('Betinho', 7.5, 'M', { positions: atk }),
    ],
  },
]
const SAMPLE_GUESTS = [SAMPLE_TEAMS[1]!.members[2]!, SAMPLE_PLAYERS[1]!]

const CHOICES = [
  { name: 'EQUIPE 1', score: 25, tone: COURT_TONES.red },
  { name: 'EQUIPE 2', score: 18, tone: COURT_TONES.blue },
]
const winner = ref(0)
</script>
