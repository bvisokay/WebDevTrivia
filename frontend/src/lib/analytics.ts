// Optional Google Analytics (production builds only, when VITE_GA_ID is set).
const GA_ID = import.meta.env.VITE_GA_ID as string | undefined

declare global {
  interface Window {
    dataLayer: unknown[]
    gtag?: (...args: unknown[]) => void
  }
}

export const analyticsEnabled = import.meta.env.PROD && !!GA_ID

export function initAnalytics() {
  if (!analyticsEnabled) return
  const script = document.createElement("script")
  script.async = true
  script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(GA_ID!)}`
  document.head.appendChild(script)
  window.dataLayer = window.dataLayer || []
  window.gtag = function gtag() {
    // gtag expects the arguments object itself
    // eslint-disable-next-line prefer-rest-params
    window.dataLayer.push(arguments)
  }
  window.gtag("js", new Date())
  window.gtag("config", GA_ID, { send_page_view: false })
}

export function trackPageView(path: string) {
  if (analyticsEnabled) window.gtag?.("event", "page_view", { page_path: path })
}
