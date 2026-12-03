/**
 * События для Google Analytics. Вне боевого домена и на сервере ничего не делает
 * (см. plugins/analytics.client.ts).
 *
 * События сайта:
 * - `contact` — посетитель пошёл на связь. `method`: email, copy_email
 *   или id соцсети; `location`: hero или contact. Отмечено ключевым событием.
 * - `theme_change` — переключили тему, `theme`: light или dark.
 */
export function useAnalytics() {
  const nuxtApp = useNuxtApp()

  function track(event: string, params?: Record<string, string | number | boolean | undefined>) {
    nuxtApp.$track?.(event, params)
  }

  return { track }
}
