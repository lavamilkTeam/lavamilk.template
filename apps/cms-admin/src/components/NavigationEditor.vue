<script setup lang="ts">
import type { SiteConfig } from '../../../../shared/site-config/index'

const config = defineModel<SiteConfig>({ required: true })
let nextId = 1

function addNavigation(): void {
  config.value.navigation.push({
    id: `nav-custom-${Date.now()}-${nextId++}`,
    label: `页面 ${config.value.navigation.length + 1}`,
    path: `/page-${config.value.navigation.length + 1}`,
  })
}

function moveNavigation(index: number, offset: number): void {
  const target = index + offset
  if (target < 0 || target >= config.value.navigation.length) return
  const [item] = config.value.navigation.splice(index, 1)
  config.value.navigation.splice(target, 0, item)
}

function removeNavigation(index: number): void {
  config.value.navigation.splice(index, 1)
}
</script>

<template>
  <section id="navigation" class="settings-section" aria-labelledby="navigation-title">
    <div class="flex items-center justify-between gap-4">
      <h2 id="navigation-title" class="section-title">导航菜单</h2>
      <UButton color="neutral" variant="outline" class="min-h-11" label="添加导航" @click="addNavigation" />
    </div>
    <div v-if="config.navigation.length" class="mt-4 divide-y divide-default">
      <div
        v-for="(item, index) in config.navigation"
        :key="item.id"
        class="py-4 first:pt-0 last:pb-0"
      >
        <div class="grid gap-4 sm:grid-cols-2">
          <label class="text-sm font-semibold">
            <span class="mb-2 block">名称</span>
            <UInput v-model="item.label" class="cms-control" size="lg" maxlength="24" />
          </label>
          <label class="text-sm font-semibold">
            <span class="mb-2 block">路径</span>
            <UInput v-model="item.path" class="cms-control" size="lg" spellcheck="false" />
          </label>
        </div>
        <div class="mt-3 flex flex-wrap gap-2">
          <UButton
            color="neutral"
            variant="ghost"
            class="min-h-11"
            :disabled="index === 0"
            :aria-label="`上移${item.label || '导航'}`"
            label="上移"
            @click="moveNavigation(index, -1)"
          />
          <UButton
            color="neutral"
            variant="ghost"
            class="min-h-11"
            :disabled="index === config.navigation.length - 1"
            :aria-label="`下移${item.label || '导航'}`"
            label="下移"
            @click="moveNavigation(index, 1)"
          />
          <UButton color="error" variant="ghost" class="min-h-11" label="删除" @click="removeNavigation(index)" />
        </div>
      </div>
    </div>
  </section>
</template>
