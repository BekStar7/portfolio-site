/**
 * Google Analytics 4 (gtag.js).
 *
 * Работает только на боевом домене: в dev, preview, тестах и на чужих
 * зеркалах счётчик не грузится, и данные не засоряются.
 *
 * Скрипт gtag подключается после загрузки страницы, когда браузер простаивает:
 * он не конкурирует с отрисовкой и не трогает LCP. Вызовы `track()` до этого
 * момента копятся в dataLayer и уходят, когда скрипт загрузится.
 *
 * Первый просмотр страницы gtag отправляет сам при загрузке. Дальше просмотр
 * отправляем мы, только при смене пути (/ ↔ /ru). Автоматическое отслеживание
 * истории в GA выключено в настройках потока: на одностраничнике оно считало бы
 * просмотром каждый переход по якорю (#contact, #projects).
 */
type GtagParams = Record<string, string | number | boolean | undefined>

declare global {
  interface Window {
    dataLayer?: unknown[]
  }
}

export default defineNuxtPlugin((nuxtApp) => {
  const { gaId, gaHost } = useRuntimeConfig().public
  const host = window.location.hostname
  const enabled = Boolean(gaId) && (host === gaHost || host === `www.${gaHost}`)

  if (!enabled) {
    return { provide: { track: (_event: string, _params?: GtagParams) => {} } }
  }

  window.dataLayer = window.dataLayer || []
  // gtag обязан класть в dataLayer именно объект arguments, а не массив
  function gtag(..._args: unknown[]) {
    // eslint-disable-next-line prefer-rest-params
    window.dataLayer!.push(arguments)
  }

  gtag('js', new Date())
  gtag('config', gaId, {
    // Без рекламных функций: сайту не нужны ремаркетинг и демография Google
    allow_google_signals: false,
    allow_ad_personalization_signals: false,
  })

  function pageView() {
    gtag('event', 'page_view', {
      page_location: window.location.origin + window.location.pathname,
      page_title: document.title,
    })
  }

  // Сначала скрипт с нашего домена (server/routes/scripts/ga.js.ts): в части
  // сетей googletagmanager.com недоступен. Если прокси не ответил — напрямую.
  function loadScript(src = '/scripts/ga.js', fallback = true) {
    const script = document.createElement('script')
    script.async = true
    script.src = src
    if (fallback) {
      script.onerror = () => {
        script.remove()
        loadScript(`https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(gaId)}`, false)
      }
    }
    document.head.appendChild(script)
  }

  const whenIdle = (fn: () => void) =>
    'requestIdleCallback' in window ? window.requestIdleCallback(fn, { timeout: 4000 }) : setTimeout(fn, 1500)

  // Путь первой загрузки уже посчитан самим gtag
  let lastPath = window.location.pathname
  nuxtApp.hook('page:finish', () => {
    const path = window.location.pathname
    if (path === lastPath) return
    lastPath = path
    // Заголовок страницы unhead обновляет на следующем тике
    nextTick(pageView)
  })

  if (document.readyState === 'complete') whenIdle(() => loadScript())
  else window.addEventListener('load', () => whenIdle(() => loadScript()), { once: true })

  return {
    provide: {
      track: (event: string, params?: GtagParams) => gtag('event', event, params),
    },
  }
})
