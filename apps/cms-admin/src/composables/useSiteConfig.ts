import { computed, onMounted, ref, watch } from 'vue'
import { documentErrors, newDocument, type Publication, type SiteDocument } from '../../../../shared/site-config/content'

const draftKey = 'lavamilk-editor-draft-v2'
type Draft = { document: SiteDocument; revision: number; savedAt: string }
function readDraft(): Draft | null {
  try {
    const raw = localStorage.getItem(draftKey)
    if (raw) {
      const draft = JSON.parse(raw)
      if (Number.isSafeInteger(draft.revision) && !documentErrors(draft.document, true).length) return draft
    }
    const legacy = JSON.parse(localStorage.getItem('lavamilk-cms-draft-v1') || 'null')
    if (legacy) {
      const document = { ...newDocument(), config: legacy.config }
      if (!documentErrors(document, true).length) return { document, revision: 0, savedAt: legacy.savedAt }
    }
  } catch { /* Damaged browser storage does not block the editor. */ }
  return null
}

async function readPublication(): Promise<Publication> {
  const response = await fetch('/api/site-content', { cache: 'no-store' })
  if (!response.ok) throw Error('无法读取官网已发布内容。')
  const snapshot = await response.json()
  if (!Number.isSafeInteger(snapshot.revision) || documentErrors(snapshot.document).length) throw Error('官网内容响应有误。')
  return snapshot
}

export function useSiteConfig() {
  const draft = readDraft()
  const document = ref<SiteDocument>(draft?.document ?? newDocument())
  const config = computed({ get: () => document.value.config, set: value => { document.value.config = value } })
  const revision = ref(draft?.revision ?? 0)
  const publishedAt = ref<string | null>(null)
  const busy = ref(false)
  const ready = ref(false)
  const dirty = ref(false)
  const errors = ref<string[]>([])
  const notice = ref('')
  const adminToken = ref('')
  const needsToken = ref(false)

  watch(document, () => { dirty.value = true; errors.value = []; notice.value = '' }, { deep: true, flush: 'sync' })
  function persist(snapshot: SiteDocument, base: number, timestamp: string) {
    localStorage.setItem(draftKey, JSON.stringify({ document: snapshot, revision: base, savedAt: timestamp }))
  }
  onMounted(async () => {
    try {
      const current = await readPublication()
      publishedAt.value = current.publishedAt
      if (!draft && !dirty.value) { document.value = current.document; revision.value = current.revision; dirty.value = false }
      if (draft && draft.revision !== current.revision) errors.value = ['本地草稿基于旧版本。发布前请先核对官网内容。']
      ready.value = true
    } catch { errors.value = ['无法读取官网内容。可继续编辑，或点“恢复已发布”重试连接。'] }
  })
  function saveDraft() {
    try {
      persist(document.value, revision.value, new Date().toISOString())
      dirty.value = false
      notice.value = '草稿已保存到当前浏览器。'
    } catch { errors.value = ['浏览器存储不可用，草稿未保存。'] }
  }
  async function restorePublished() {
    if (busy.value) return
    busy.value = true
    try {
      const current = await readPublication()
      document.value = current.document
      publishedAt.value = current.publishedAt
      revision.value = current.revision
      ready.value = true
      saveDraft()
      if (!errors.value.length) notice.value = '已恢复官网当前版本。'
    } catch { errors.value = ['无法读取官网内容，请稍后重试。'] }
    finally { busy.value = false }
  }
  async function publishConfig() {
    if (busy.value || !ready.value) return
    errors.value = documentErrors(document.value)
    if (errors.value.length) return
    if (!adminToken.value.trim()) { needsToken.value = true; return }
    const serialized = JSON.stringify(document.value)
    busy.value = true
    try {
      const response = await fetch('/api/site-content/publish', {
        method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + adminToken.value.trim() },
        body: JSON.stringify({ revision: revision.value, document: JSON.parse(serialized) }),
      })
      const result = await response.json()
      if (!response.ok) {
        if (response.status === 401) needsToken.value = true
        errors.value = [result.error || '发布失败，请重试。']
        return
      }
      revision.value = result.revision
      publishedAt.value = result.publishedAt
      needsToken.value = false
      const unchanged = JSON.stringify(document.value) === serialized
      dirty.value = !unchanged
      notice.value = '已发布到官网。'
      try { persist(document.value, result.revision, result.publishedAt) }
      catch { errors.value = ['官网已更新，本地草稿未能保存。'] }
    } catch { errors.value = ['发布结果未确认。请检查官网当前版本。'] }
    finally { busy.value = false }
  }
  return { document, config, busy, ready, revision, errors, notice, publishedAt, adminToken, needsToken, saveDraft, restorePublished, publishConfig }
}
