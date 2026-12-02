<script setup lang="ts">
import { computed } from 'vue'
import { useBrowserLocation } from '@vueuse/core'
import brandLogo from '../../../../public/lavamilk-logo.png'
import ModuleSettings from '../components/ModuleSettings.vue'
import NavigationEditor from '../components/NavigationEditor.vue'
import SitePreview from '../components/SitePreview.vue'
import ThemeSettings from '../components/ThemeSettings.vue'
import { useSiteConfig } from '../composables/useSiteConfig'

const navigation = [
  { label: '基本信息', target: '#general' },
  { label: '功能模块', target: '#modules' },
  { label: '导航菜单', target: '#navigation' },
  { label: '外观主题', target: '#appearance' },
]

const location = useBrowserLocation()
const activeSection = computed(() => navigation.find(item => item.target === location.value.hash))
const editingSettings = computed(() => Boolean(activeSection.value))
const {
  document, config,
  errors,
  notice,
  publishedAt,
  ready, busy, revision, adminToken, needsToken,
  saveDraft,
  publishConfig,
  restorePublished,
} = useSiteConfig()

const publishedTime = computed(() => publishedAt.value
  ? new Intl.DateTimeFormat('zh-CN', { month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' }).format(new Date(publishedAt.value))
  : '')
</script>

<template>
  <header class="sticky top-0 z-20 border-b border-default bg-default">
    <div class="flex flex-wrap items-center gap-x-2 gap-y-1 px-3 py-2 sm:gap-x-6">
      <a href="./" class="inline-flex min-h-11 items-center gap-2 text-highlighted sm:gap-3">
        <img :src="brandLogo" alt="Lavamilk" class="h-4 w-auto sm:h-6 dark:invert" />
        <span class="border-s border-accented ps-2 text-sm font-semibold sm:ps-3">CMS</span>
      </a>
      <nav class="flex items-center gap-1" aria-label="CMS 主导航">
        <UButton :variant="editingSettings ? 'ghost' : 'subtle'" color="neutral" :aria-pressed="!editingSettings" label="页面内容" @click="location.hash = '#content'" />
        <UButton :variant="editingSettings ? 'subtle' : 'ghost'" color="neutral" :aria-pressed="editingSettings" label="站点设置" @click="location.hash = activeSection?.target ?? '#general'" />
      </nav>
      <div class="ms-auto flex flex-wrap items-center justify-end gap-1 sm:gap-2">
        <UButton color="neutral" variant="ghost" class="min-h-11" label="恢复已发布" :disabled="busy" @click="restorePublished" />
        <UButton color="neutral" variant="outline" class="min-h-11" label="保存草稿" @click="saveDraft" />
        <UButton class="min-h-11" :disabled="!ready || busy" :loading="busy" label="发布到官网" @click="publishConfig" />
      </div>
    </div>
  </header>

  <main :class="editingSettings ? 'pb-12' : 'flex flex-1 flex-col'">
    <div class="mx-auto flow-root w-full max-w-[1440px] px-4 sm:px-8 lg:px-12">
      <div v-if="errors.length" class="mt-4 mb-5 rounded-lg border border-error/40 bg-error/10 px-5 py-3 text-sm text-error" role="alert">
        <ul class="list-disc space-y-1 ps-4">
          <li v-for="error in errors" :key="error">{{ error }}</li>
        </ul>
      </div>

      <form v-if="needsToken" class="my-4 flex flex-wrap items-end gap-3 rounded-lg border border-default bg-default p-4" @submit.prevent="publishConfig">
        <div><label for="cms-key" class="field-label">管理员发布密钥</label>
          <UInput id="cms-key" v-model="adminToken" type="password" autocomplete="off" /></div>
        <UButton type="submit" :disabled="busy" label="确认发布" />
        <UButton color="neutral" variant="ghost" label="取消" @click="needsToken = false" />
      </form>
      <p v-if="publishedAt" class="my-4 text-end text-sm text-toned">v{{ revision }} · 最近发布 {{ publishedTime }}</p>
    </div>
    <SitePreview v-show="!editingSettings" v-model="document" />
    <div v-if="activeSection" class="grid grid-cols-[5.5rem_minmax(0,1fr)] items-start sm:grid-cols-[11rem_minmax(0,1fr)] lg:grid-cols-[11rem_minmax(0,1fr)_11rem]">
      <nav class="flex flex-col gap-1 border-e border-default pe-2 sm:pe-4" aria-label="站点设置导航">
        <a
          v-for="item in navigation"
          :key="item.target"
          :href="item.target"
          :aria-current="activeSection.target === item.target ? 'page' : undefined"
          class="section-link"
        >{{ item.label }}</a>
      </nav>
      <div class="min-w-0 px-3 sm:px-6">
        <section v-if="activeSection.target === '#general'" id="general" class="settings-section" aria-labelledby="general-title">
          <h2 id="general-title" class="section-title">基本信息</h2>
          <div class="mt-4 grid gap-4 sm:grid-cols-2">
            <div>
              <label for="site-name" class="field-label">站点名称</label>
              <UInput id="site-name" v-model="config.siteName" class="cms-control" size="lg" maxlength="40" />
            </div>
            <div>
              <label for="site-domain" class="field-label">规范域名</label>
              <UInput id="site-domain" v-model="config.domain" class="cms-control" size="lg" spellcheck="false" />
            </div>
          </div>
        </section>
        <ModuleSettings v-else-if="activeSection.target === '#modules'" v-model="config" />
        <NavigationEditor v-else-if="activeSection.target === '#navigation'" v-model="config" />
        <ThemeSettings v-else v-model="config" />
      </div>
    </div>
  </main>

  <div
    v-if="notice"
    class="fixed right-4 bottom-4 z-30 max-w-[calc(100%-2rem)] rounded-lg bg-inverted px-5 py-3 text-sm font-medium text-inverted shadow-lg"
    role="status"
    aria-live="polite"
  >{{ notice }}</div>
</template>
