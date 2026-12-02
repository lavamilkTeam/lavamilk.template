import { shallowRef, watch } from 'vue'
import { documentErrors, fields, languages, newDocument, withEdits } from '../../shared/site-config/content'
import { i18n } from '../i18n'

export const liveDocument = shallowRef(newDocument())
const isPreview = window.parent !== window && new URLSearchParams(location.search).has('cmsPreview')
const adminOrigin = import.meta.env.VITE_CMS_ORIGIN || (import.meta.env.DEV ? 'http://127.0.0.1:5175' : location.origin)

function apply(document) {
  liveDocument.value = document
  for (const lang of /** @type {const} */ (['zh-CN', 'en'])) {
    const edits = { ...document.text[lang] }
    for (const [key, value] of Object.entries(edits)) {
      // t() compiles message syntax. tm() reads the content/array leaves literally.
      if (/^(content|docsGroups|aboutStats|posts|roles|contacts|footer\.cols)\./.test(key)) continue
      /** @type {string[]} */
      const placeholders = (fields[lang][key] || '').match(/\{\w+\}/g) || []
      edits[key] = String(value).replace(/\{\w+\}|[{}@|$]/g, token => {
        if (placeholders.includes(token)) return token
        return [...token].map(c => ['{','}','@','|','$'].includes(c) ? "{'" + c + "'}" : c).join('')
      })
    }
    i18n.global.setLocaleMessage(lang, withEdits(lang, edits))
  }
  window.document.title = document.config.siteName
}

/** @param {import('vue-router').Router} router */
export function connectLiveContent(router) {
  if (isPreview) {
    const send = payload => window.parent.postMessage(payload, adminOrigin)
    function receive(event) {
      const msg = event.data
      if (event.source !== window.parent || event.origin !== adminOrigin || msg?.type !== 'cms:draft' ||
        !Object.hasOwn(languages, msg.locale) || documentErrors(msg.document, true).length) return
      apply(msg.document)
      i18n.global.locale.value = msg.locale
      document.documentElement.lang = msg.locale
    }
    function select(event) {
      const target = event.target instanceof Element ? event.target : null
      const field = target?.closest('[data-cms-field]')?.getAttribute('data-cms-field')
      if (field) {
        event.preventDefault()
        event.stopPropagation()
        send({ type: 'cms:select', field })
      } else if (target?.closest('a[target="_blank"]')) {
        event.preventDefault()
      }
    }
    window.addEventListener('message', receive)
    document.addEventListener('click', select, true)
    document.documentElement.classList.add('cms-preview')
    const stopRoute = router.afterEach(to => send({ type: 'cms:page', path: to.path }))
    const stopLocale = watch(i18n.global.locale, value => send({ type: 'cms:locale', locale: value }))
    send({ type: 'cms:ready' })
    return () => {
      stopRoute()
      stopLocale()
      window.removeEventListener('message', receive)
      document.removeEventListener('click', select, true)
    }
  }

  let revision = -1
  let disposed = false
  let retryTimer
  async function refresh() {
    try {
      const res = await fetch('/api/site-content', { cache: 'no-store' })
      if (!res.ok) throw Error('offline')
      const snapshot = await res.json()
      if (!disposed && Number.isSafeInteger(snapshot.revision) && snapshot.revision > revision && !documentErrors(snapshot.document).length) {
        revision = snapshot.revision
        apply(snapshot.document)
      }
    } catch {
      // The event stream can recover before the snapshot endpoint does.
      clearTimeout(retryTimer)
      if (!disposed) retryTimer = setTimeout(refresh, 10000)
    }
  }
  void refresh()
  const stream = new EventSource('/api/site-content/events')
  stream.onmessage = event => { if (Number(event.data) > revision) void refresh() }
  return () => { disposed = true; clearTimeout(retryTimer); stream.close() }
}
