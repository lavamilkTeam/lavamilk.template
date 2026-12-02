<script setup lang="ts">
import { computed, nextTick, onMounted, onUnmounted, ref, watch } from 'vue'
import { fields, linkLabels, type Language, type LinkKey, type SiteDocument } from '../../../../shared/site-config/content'

const content = defineModel<SiteDocument>({ required: true })
const website = new URL(import.meta.env.VITE_SITE_ORIGIN || (import.meta.env.DEV ? 'http://127.0.0.1:5173' : window.location.origin)).origin
const frame = ref<HTMLIFrameElement>()
const locale = ref<Language>('zh-CN')
const path = ref('/')
const pageOptions = [
  ['/', '首页'], ['/features', '功能'], ['/docs', '文档'], ['/about', '关于'], ['/blog', '博客'], ['/post', '文章'],
  ['/careers', '招聘'], ['/contact', '联系'], ['/privacy', '隐私'], ['/terms', '条款'], ['/security', '安全'],
  ['/forum', '社群'], ['/pricing', '定价'], ['/changelog', '更新日志'], ['/pig-king', '猪猪榜'], ['/ai-agent', 'AI 智能体'],
]
const selected = ref('content.site.heroTitle')
const ready = ref(false)
const editorOpen = ref(false)
const editorToggle = ref<HTMLButtonElement>()
const fieldSelect = ref<HTMLSelectElement>()
const fieldInput = ref<HTMLTextAreaElement>()
const fieldLabels: Record<string, string> = {
  'content.site.heroTitle': '首页主标题', 'content.site.heroSubtitle': '首页副标题',
  'content.site.footerBlurb': '页脚介绍', 'banner.text': '顶部横幅文案',
}
const label = (key: string) => key.startsWith('link.') ? linkLabels[key.slice(5) as LinkKey] : fieldLabels[key] || fields[locale.value][key]?.slice(0, 48) || key
const fieldNames = computed(() => [...Object.keys(fields[locale.value]), ...Object.keys(linkLabels).map(k => 'link.' + k)])
const value = computed({
  get: () => selected.value.startsWith('link.') ? content.value.links[selected.value.slice(5) as LinkKey] :
    (content.value.text[locale.value][selected.value] ?? fields[locale.value][selected.value]),
  set: (value: string) => {
    if (selected.value.startsWith('link.')) content.value.links[selected.value.slice(5) as LinkKey] = value
    else if (value === fields[locale.value][selected.value]) delete content.value.text[locale.value][selected.value]
    else content.value.text[locale.value][selected.value] = value
  },
})
function send() {
  frame.value?.contentWindow?.postMessage({ type: 'cms:draft', document: JSON.parse(JSON.stringify(content.value)), locale: locale.value }, website)
}
function closeEditor() {
  editorOpen.value = false
  editorToggle.value?.focus({ preventScroll: true })
}
async function openEditor(control: 'select' | 'value') {
  editorOpen.value = true
  await nextTick()
  const target = control === 'select' ? fieldSelect.value : fieldInput.value
  target?.focus({ preventScroll: true })
}
function receive(event: MessageEvent) {
  if (event.origin !== website || event.source !== frame.value?.contentWindow) return
  const message = event.data
  if (message?.type === 'cms:ready') { ready.value = true; send() }
  if (message?.type === 'cms:page' && pageOptions.some(([url]) => url === message.path)) path.value = message.path
  if (message?.type === 'cms:locale' && (message.locale === 'en' || message.locale === 'zh-CN')) locale.value = message.locale
  if (message?.type === 'cms:select' && fieldNames.value.includes(message.field)) {
    selected.value = message.field
    void openEditor('value')
  }
}
watch([content, locale], send, { deep: true })
function changePage() {
  ready.value = false
  // A user can return to the initial URL after navigating within the frame.
  if (frame.value) frame.value.src = website + path.value + '?cmsPreview=1'
}
onMounted(() => window.addEventListener('message', receive))
onUnmounted(() => window.removeEventListener('message', receive))
</script>

<template>
  <section id="preview" class="flex flex-1 flex-col" aria-label="官网内容编辑">
    <div class="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-b border-default px-3 py-2">
      <div class="flex items-center gap-3">
        <h2 class="section-title">官网预览</h2>
        <a :href="website + path" target="_blank" rel="noopener noreferrer" class="text-sm text-primary hover:underline">打开官网</a>
      </div>
      <p v-if="!ready" class="text-sm text-toned" role="status">正在连接官网预览…</p>
      <div class="flex flex-wrap items-center gap-2">
        <select v-model="path" @change="changePage" class="editor-select" aria-label="预览页面"><option v-for="[url, name] in pageOptions" :key="url" :value="url">{{ name }}</option></select>
        <select v-model="locale" class="editor-select" aria-label="编辑语言"><option value="zh-CN">简体中文</option><option value="en">English</option></select>
        <button ref="editorToggle" type="button" class="editor-select cursor-pointer px-3 font-medium hover:bg-elevated" aria-controls="cms-field-editor" :aria-expanded="editorOpen" @click="editorOpen ? closeEditor() : openEditor('select')">编辑字段</button>
      </div>
    </div>
    <div class="relative m-2 min-h-64 flex-1 overflow-hidden rounded-xl border border-accented bg-default shadow-sm sm:m-4">
      <iframe ref="frame" :src="website + '/?cmsPreview=1'" title="官网实时预览" sandbox="allow-scripts allow-same-origin" class="absolute inset-0 block h-full w-full border-0" @load="send" />
      <aside v-show="editorOpen" id="cms-field-editor" aria-label="字段编辑" class="absolute right-3 bottom-3 z-10 max-h-[calc(100%-1.5rem)] w-72 max-w-[calc(100%-1.5rem)] overflow-y-auto overscroll-contain rounded-lg border border-accented bg-default p-4 shadow-xl sm:top-3 sm:bottom-auto" @keydown.esc.stop.prevent="closeEditor">
        <div class="mb-2 flex items-center justify-between">
          <label for="cms-field" class="text-sm font-medium text-toned">编辑字段</label>
          <UButton icon="i-lucide-x" color="neutral" variant="ghost" size="sm" aria-label="收起字段编辑" @click="closeEditor" />
        </div>
        <select id="cms-field" ref="fieldSelect" v-model="selected" class="editor-select w-full">
          <option v-for="key in fieldNames" :key="key" :value="key">{{ label(key) }}</option>
        </select>
        <label for="cms-value" class="field-label mt-5">{{ selected.startsWith('link.') ? '链接地址' : '文案' }}</label>
        <textarea id="cms-value" ref="fieldInput" v-model="value" class="min-h-32 w-full rounded-lg border border-accented bg-default p-3 text-sm text-highlighted" :maxlength="selected.startsWith('link.') ? 2048 : 8192" />
      </aside>
    </div>
  </section>
</template>
