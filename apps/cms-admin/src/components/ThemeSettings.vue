<script setup lang="ts">
import type { SiteConfig } from '../../../../shared/site-config/index'

const config = defineModel<SiteConfig>({ required: true })
const fontOptions = [
  { label: '现代黑体', value: 'sans' },
  { label: '书籍衬线', value: 'serif' },
]
const radiusOptions = [
  { label: '小圆角', value: 'small' },
  { label: '标准圆角', value: 'medium' },
  { label: '大圆角', value: 'large' },
]
</script>

<template>
  <section id="appearance" class="settings-section" aria-labelledby="appearance-title">
    <h2 id="appearance-title" class="section-title">外观主题</h2>
    <div class="mt-5 grid gap-5 sm:grid-cols-2">
      <div>
        <label for="primary-color" class="field-label">主题色</label>
        <div class="flex items-center gap-3">
          <input
            id="primary-color"
            v-model="config.theme.primaryColor"
            type="color"
            class="h-11 w-14 shrink-0 cursor-pointer rounded-lg border border-accented bg-default p-1"
            aria-label="选择主题色"
          />
          <UInput v-model="config.theme.primaryColor" class="cms-control" size="lg" maxlength="7" spellcheck="false" aria-label="主题色十六进制值" />
        </div>
      </div>
      <div>
        <label for="font-family" class="field-label">字体风格</label>
        <USelect id="font-family" v-model="config.theme.fontFamily" :items="fontOptions" value-key="value" class="cms-control" size="lg" />
      </div>
      <div>
        <label for="corner-radius" class="field-label">圆角大小</label>
        <USelect id="corner-radius" v-model="config.theme.radius" :items="radiusOptions" value-key="value" class="cms-control" size="lg" />
      </div>
    </div>
  </section>
</template>
