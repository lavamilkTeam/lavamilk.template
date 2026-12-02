import { createI18n } from 'vue-i18n'
import { languages } from '../shared/site-config/content'

export const SUPPORTED = ['en', 'zh-CN']
export const LOCALES = [
  { code: 'en', label: 'English' },
  { code: 'zh-CN', label: '简体中文' },
]

const STORAGE_KEY = 'lavamilk-locale'

function detectLocale() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY)
    if (saved && SUPPORTED.includes(saved)) return saved
  } catch (e) {
    /* ignore */
  }
  const nav = typeof navigator !== 'undefined' ? navigator.language || '' : ''
  return nav.toLowerCase().startsWith('zh') ? 'zh-CN' : 'en'
}

export const i18n = createI18n({
  legacy: false,
  globalInjection: true,
  locale: detectLocale(),
  fallbackLocale: 'en',
  messages: structuredClone(languages),
})

export function setLocale(locale) {
  if (!SUPPORTED.includes(locale)) return
  i18n.global.locale.value = locale
  try {
    if (!document.documentElement.classList.contains('cms-preview')) localStorage.setItem(STORAGE_KEY, locale)
  } catch (e) {
    /* ignore */
  }
  if (typeof document !== 'undefined') document.documentElement.lang = locale
}
