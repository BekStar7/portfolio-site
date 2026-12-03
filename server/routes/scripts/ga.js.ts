/**
 * gtag.js с нашего домена.
 *
 * В части сетей googletagmanager.com недоступен (обрыв на TLS) или вырезан
 * блокировщиком, и тогда GA не получает ни одного хита, хотя сам приёмник
 * google-analytics.com открывается. Воркер Cloudflare забирает скрипт сам
 * и отдаёт его с bekstar.tech. Если что-то пойдёт не так, клиент
 * (plugins/analytics.client.ts) попробует загрузить скрипт напрямую.
 */
export default defineEventHandler(async (event) => {
  const { gaId } = useRuntimeConfig(event).public
  if (!gaId) throw createError({ statusCode: 404 })

  const upstream = await fetch(
    `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(gaId)}`,
    // Кэш на краю Cloudflare: Google не дёргается на каждый визит
    {
      signal: AbortSignal.timeout(5000),
      cf: { cacheTtl: 3600, cacheEverything: true },
    } as RequestInit,
  ).catch(() => null)

  if (!upstream?.ok) throw createError({ statusCode: 502 })

  setResponseHeaders(event, {
    'content-type': 'text/javascript; charset=utf-8',
    'cache-control': 'public, max-age=3600',
  })
  return upstream.text()
})
