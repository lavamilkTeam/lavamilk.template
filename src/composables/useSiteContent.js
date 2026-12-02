import { computed } from 'vue'
import { useI18n } from 'vue-i18n'

// 官网内容当前由语言包提供；后续 CMS 通过独立公共接口接入。
export function useSiteContent() {
  const { tm } = useI18n()
  const pack = computed(() => tm('content') || {})

  const site = computed(() => ({ ...(pack.value.site || {}) }))
  const list = (key) => computed(() => pack.value[key] || [])

  return {
    site,
    features: list('features'),
    tiers: list('tiers'),
    faqs: list('faqs'),
    changelog: list('changelog'),
  }
}
