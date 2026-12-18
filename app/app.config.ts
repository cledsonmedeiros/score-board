/**
 * Tema do Nuxt UI (design system "esportivo vibrante").
 * Os tons e as regras de uso estão documentados na rota /design (só em dev).
 */
export default defineAppConfig({
  ui: {
    colors: {
      primary: 'indigo',
      // Gênero feminino (rosa), como no visual original.
      secondary: 'pink',
      success: 'emerald',
      info: 'sky',
      warning: 'amber',
      error: 'rose',
      neutral: 'zinc',
    },
  },
})
