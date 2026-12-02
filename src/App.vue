<script setup>
import { RouterView, useRoute, useRouter } from 'vue-router'
import { onUnmounted, watchEffect } from 'vue'
import { connectLiveContent, liveDocument } from './composables/useLiveContent'
const route = useRoute()
onUnmounted(connectLiveContent(useRouter()))
watchEffect(() => {
  const domain = liveDocument.value.config.domain
  const canonical = document.querySelector('link[rel="canonical"]')
  if (canonical && /^[a-z0-9.-]+$/i.test(domain)) canonical.setAttribute('href', 'https://' + domain + route.path)
})
</script>

<template>
  <RouterView />
</template>
