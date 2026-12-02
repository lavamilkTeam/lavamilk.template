<script setup lang="ts">
import { computed } from 'vue'
import { MODULES, type ModuleId, type SiteConfig } from '../../../../shared/site-config/index'

const config = defineModel<SiteConfig>({ required: true })
const homeOptions = computed(() => MODULES.filter((module) => config.value.enabledModules.includes(module.id))
  .map((module) => ({ label: module.name, value: module.id })))

function setModule(moduleId: ModuleId, enabled: boolean): void {
  const selected = new Set(config.value.enabledModules)
  if (enabled) selected.add(moduleId)
  else selected.delete(moduleId)
  config.value.enabledModules = MODULES.filter((module) => selected.has(module.id)).map((module) => module.id)
  if (!config.value.enabledModules.includes(config.value.homeModule) && config.value.enabledModules.length) {
    config.value.homeModule = config.value.enabledModules[0]
  }
}
</script>

<template>
  <section id="modules" class="settings-section" aria-labelledby="modules-title">
    <h2 id="modules-title" class="section-title">功能模块</h2>
    <div class="mt-3 divide-y divide-default">
      <label
        v-for="module in MODULES"
        :key="module.id"
        :for="`module-${module.id}`"
        class="flex min-h-12 cursor-pointer items-center justify-between gap-4 py-2"
      >
        <span class="text-sm font-medium text-highlighted">{{ module.name }}</span>
        <USwitch
          :id="`module-${module.id}`"
          :aria-label="module.name"
          :model-value="config.enabledModules.includes(module.id)"
          @update:model-value="setModule(module.id, $event)"
        />
      </label>
    </div>
    <div class="mt-5">
      <label for="home-module" class="field-label">首页模块</label>
      <USelect
        id="home-module"
        v-model="config.homeModule"
        :items="homeOptions"
        value-key="value"
        class="cms-control"
        size="lg"
        :disabled="!config.enabledModules.length"
      />
    </div>
  </section>
</template>
