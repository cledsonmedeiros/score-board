/**
 * Tokens de domínio do design system (classes Tailwind completas, para o
 * scanner do Tailwind encontrá-las). Tema e cores-base ficam em
 * app/app.config.ts e app/assets/css/main.css; o catálogo, em /design.
 */

/** Cores das equipes, na ordem do sorteio (1ª vermelha, 2ª azul, ...). */
export const TEAM_TONES = [
  {
    key: 'red',
    label: 'Vermelha',
    solid: 'bg-red-600 text-white',
    soft: 'bg-red-50',
    border: 'border-red-600',
    text: 'text-red-700',
    ring: 'ring-red-500',
  },
  {
    key: 'blue',
    label: 'Azul',
    solid: 'bg-blue-600 text-white',
    soft: 'bg-blue-50',
    border: 'border-blue-600',
    text: 'text-blue-700',
    ring: 'ring-blue-500',
  },
  {
    key: 'emerald',
    label: 'Verde',
    solid: 'bg-emerald-600 text-white',
    soft: 'bg-emerald-50',
    border: 'border-emerald-600',
    text: 'text-emerald-700',
    ring: 'ring-emerald-500',
  },
  {
    key: 'amber',
    label: 'Amarela',
    solid: 'bg-amber-500 text-zinc-950',
    soft: 'bg-amber-50',
    border: 'border-amber-500',
    text: 'text-amber-800',
    ring: 'ring-amber-500',
  },
  {
    key: 'violet',
    label: 'Roxa',
    solid: 'bg-violet-600 text-white',
    soft: 'bg-violet-50',
    border: 'border-violet-600',
    text: 'text-violet-700',
    ring: 'ring-violet-500',
  },
] as const

export type TeamTone = (typeof TEAM_TONES)[number]

/** Tom da equipe `index` (as cores se repetem em ciclo). */
export const teamTone = (index: number): TeamTone =>
  TEAM_TONES[index % TEAM_TONES.length]!

/** Placar: a cor fixa de cada lado da quadra. */
export const COURT_TONES = {
  red: TEAM_TONES[0],
  blue: TEAM_TONES[1],
} as const

/**
 * Etiquetas (chips) de jogador e equipe. Cada tipo tem um significado fixo;
 * não use a cor de um tipo para outro assunto.
 */
export const TAG_KINDS = {
  /** Nível de habilidade (número). */
  skill: 'bg-zinc-900 text-volt-300',
  /** Posição que o jogador sabe fazer (LEV/REC/ATA). */
  position: 'bg-emerald-100 text-emerald-800',
  /** Deficiência (SAQ/ALVO/MOB). */
  deficiency: 'bg-rose-100 text-rose-800',
  /** Cabeça de chave. */
  seed: 'bg-volt-300 text-zinc-950',
  /** Emprestado só nesta partida. */
  guest: 'border border-dashed border-current bg-transparent',
  /** Equipe incompleta, a completar. */
  incomplete: 'bg-amber-100 text-amber-900',
  /** Informação neutra. */
  neutral: 'bg-zinc-100 text-zinc-700',
} as const

export type TagKind = keyof typeof TAG_KINDS
