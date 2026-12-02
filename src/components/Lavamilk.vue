<script setup>
// Lavamilk — 官网单文件组件（基于 SaaS Design 的模板改造，MIT licensed）
import { computed, defineAsyncComponent } from "vue";
import { RouterLink } from 'vue-router';
import { useI18n } from "vue-i18n";
import { liveDocument } from '../composables/useLiveContent';
import { linkDefaults, safeLink } from '../../shared/site-config/content';
import { useSiteContent } from "../composables/useSiteContent";
import LanguageSwitcher from "./LanguageSwitcher.vue";
import GitHubAccount from "./GitHubAccount.vue";

const AiAgent = defineAsyncComponent(() => import('../features/ai-agent/AiAgent.vue'));
const PigKing = defineAsyncComponent(() => import('../features/pig-king/PigKing.vue'));

const props = defineProps({ page: { type: String, default: 'home' }, onSignIn: Function, onSignUp: Function });

const { t, tm, locale } = useI18n();

// 站点内容按当前语言读取语言包。
const { site, features, tiers, faqs, changelog } = useSiteContent();

const year = new Date().getFullYear();

const logos = ["Northwind", "Vela", "Cobalt", "Mainsail", "Brightline", "Orbit", "Tidewater"];

const config = computed(() => liveDocument.value.config);
const links = computed(() => Object.fromEntries(Object.entries(liveDocument.value.links).map(([key, url]) => [key, safeLink(url) ? url : linkDefaults[key]])));
function accentText(hex) {
  const [r, g, b] = [1, 3, 5].map(start => {
    const channel = parseInt(hex.slice(start, start + 2), 16) / 255;
    return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.179 ? '#000' : '#fff';
}
const projects = ['smt', 'lmBox'];
const modulePages = { website: 'home', forum: 'forum', aiAgent: 'ai-agent', pigKing: 'pig-king' };
const page = computed(() => {
  const target = props.page === 'home' ? modulePages[config.value.homeModule] : props.page;
  const owner = Object.keys(modulePages).find(key => modulePages[key] === target) || 'website';
  return config.value.enabledModules.some(id => id === owner) ? target : 'not-found';
});
const navigation = computed(() => config.value.navigation.filter(item => /^\/(?!\/)[a-zA-Z0-9/_-]*$/.test(item.path)));
const appearance = computed(() => {
  const theme = config.value.theme;
  return {
    '--radius': { small: '0.375rem', medium: '0.625rem', large: '1.375rem' }[theme.radius],
    ...(theme.fontFamily === 'serif' ? { fontFamily: 'Georgia, "Songti SC", serif' } : {}),
    ...(/^#[a-f0-9]{6}$/i.test(theme.primaryColor) && theme.primaryColor !== '#0a72da' ? { '--primary': theme.primaryColor, '--cms-accent-text': accentText(theme.primaryColor) } : {}),
  };
});
// 暂时隐藏的页面：代码、文案、CMS 数据全部保留，只是不显示入口。
// 想重新放出，把对应项从这个数组里删掉即可。
const HIDDEN_PAGES = ["pricing", "changelog"];

const FOOT = computed(() =>
  tm("footer.cols").map((col) => ({
    ...col,
    links: col.links.map((l, index) => ({ ...l, index })).filter((l) => !HIDDEN_PAGES.includes(l.p)),
  }))
);
const docGroups = computed(() => tm("docsGroups"));
const aboutStats = computed(() => tm("aboutStats"));
const posts = computed(() => tm("posts"));
const roles = computed(() => tm("roles"));
const contacts = computed(() => tm("contacts"));

const legalTitle = (p) => t("legalTitles." + p);
// 价格以 $ 开头才显示周期（"定制"/"Custom" 不显示）
const isMonthly = (p) => typeof p === "string" && p.trim().startsWith("$");
</script>

<template>
  <div class="min-h-screen bg-background font-sans text-foreground" :style="appearance" :class="{ 'site-custom-accent': appearance['--primary'] }">
    <!-- HOME -->
    <template v-if="page === 'home'">
      <a :href="links.repository" data-cms-field="link.repository" target="_blank" rel="noopener noreferrer" class="block cursor-pointer border-b border-border bg-muted/60 transition-colors hover:bg-muted">
        <div class="flex w-full items-center justify-center gap-2 px-6 py-2 text-center text-xs sm:text-sm">
          <span class="rounded-full bg-foreground px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wide text-background" data-cms-field="banner.badge">{{ t('banner.badge') }}</span>
          <span class="font-medium" data-cms-field="banner.text">{{ t('banner.text') }}</span>
          <span class="font-semibold underline underline-offset-4" data-cms-field="action.readMore">{{ t('action.readMore') }}</span>
        </div>
      </a>

      <!-- HEADER -->
      <header class="sticky top-0 z-30 border-b border-border bg-background/80 backdrop-blur">
        <div class="flex min-h-14 w-full flex-wrap items-center justify-between gap-2 px-4 py-2 sm:px-6">
          <div class="flex items-center gap-3 sm:gap-8">
            <RouterLink :to="{ name: 'home' }" class="flex cursor-pointer items-center gap-2">
              <img src="/lavamilk-logo.png" :alt="config.siteName" class="brand-logo h-[38px] w-auto" />
            </RouterLink>
            <nav class="flex flex-wrap items-center gap-3">
              <RouterLink v-for="item in navigation" :key="item.id" :to="item.path" class="text-sm hover:underline">{{ item.label }}</RouterLink>
              <button v-if="!navigation.length" type="button" disabled class="cursor-default whitespace-nowrap text-[13px] text-muted-foreground" data-cms-field="nav.toolbox">{{ t('nav.toolbox') }}</button>
            </nav>
          </div>
          <div class="flex items-center gap-2">
            <LanguageSwitcher />
            <GitHubAccount />
          </div>
        </div>
      </header>

      <main class="w-full">
        <section :lang="locale" class="@container border-b border-border px-6 pb-16 pt-16 text-center sm:px-16 sm:pt-24 lg:px-28">
          <h1 class="df-rise mx-auto max-w-3xl text-4xl font-bold leading-[1.05] tracking-[-0.03em] sm:text-6xl [&:lang(zh-CN)]:max-w-none [&:lang(zh-CN)]:whitespace-nowrap [&:lang(zh-CN)]:text-[clamp(1rem,5.5cqi,3.75rem)]" data-cms-field="content.site.heroTitle">{{ site.heroTitle }}</h1>
          <p class="df-rise-2 mx-auto mt-6 max-w-3xl text-lg font-semibold leading-relaxed text-muted-foreground sm:text-xl [&:lang(zh-CN)]:max-w-none [&:lang(zh-CN)]:whitespace-nowrap [&:lang(zh-CN)]:text-[min(1.25rem,2.9cqi)]" data-cms-field="content.site.heroSubtitle">{{ site.heroSubtitle }}</p>
          <div class="df-rise-2 mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <a :href="links.smt" data-cms-field="link.smt" target="_blank" rel="noopener noreferrer" class="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-md bg-foreground px-5 py-2.5 text-sm font-semibold text-background hover:opacity-90">{{ t('action.startDeploying') }} <svg class="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M5 12h14M12 5l7 7-7 7" /></svg></a>
            <RouterLink :to="{ name: 'docs' }" class="inline-flex cursor-pointer items-center justify-center rounded-md border border-border bg-card px-5 py-2.5 text-sm font-semibold hover:bg-muted" data-cms-field="action.readDocs">{{ t('action.readDocs') }}</RouterLink>
          </div>
          <div class="df-rise-2 mx-auto mt-10 max-w-md overflow-hidden rounded-lg border border-border bg-card text-left shadow-sm">
            <div class="flex items-center gap-1.5 border-b border-border bg-muted px-3.5 py-2">
              <span class="h-2.5 w-2.5 rounded-full bg-muted-foreground/30" /><span class="h-2.5 w-2.5 rounded-full bg-muted-foreground/30" /><span class="h-2.5 w-2.5 rounded-full bg-muted-foreground/30" />
              <span class="ml-2 font-mono text-[11px] text-muted-foreground">bash</span>
            </div>
            <div class="px-4 py-3.5 font-mono text-[12.5px] leading-relaxed">
              <p><span class="text-muted-foreground">$</span> lavamilk deploy</p>
              <p class="mt-1 text-muted-foreground" data-cms-field="term.building">{{ t('term.building') }} <span class="text-foreground" data-cms-field="term.doneIn">{{ t('term.doneIn') }}</span></p>
              <p class="text-muted-foreground" data-cms-field="term.deployedTo">{{ t('term.deployedTo') }} <span class="text-foreground underline underline-offset-2">lavamilk.app/acme</span></p>
            </div>
          </div>
        </section>

        <section class="border-b border-border px-6 py-9">
          <div class="relative overflow-hidden" :style="{ maskImage: 'linear-gradient(90deg,transparent,#000 12%,#000 88%,transparent)', WebkitMaskImage: 'linear-gradient(90deg,transparent,#000 12%,#000 88%,transparent)' }">
            <div class="df-marquee flex w-max items-center gap-x-14 opacity-55"><span v-for="(n, i) in [...logos, ...logos]" :key="i" class="shrink-0 text-base font-bold tracking-tight">{{ n }}</span></div>
          </div>
        </section>

        <section class="border-b border-border px-6 py-16 sm:px-16 lg:px-28">
          <div class="max-w-2xl">
            <h2 class="text-3xl font-bold tracking-[-0.02em] sm:text-4xl" data-cms-field="home.featuresTitle">{{ t('home.featuresTitle') }}</h2>
          </div>
          <div class="mt-9 grid gap-px overflow-hidden rounded-xl border border-border bg-border sm:grid-cols-2">
            <div v-for="project in projects" :key="project" class="flex flex-col bg-card p-6">
              <span class="flex h-9 w-9 items-center justify-center rounded-lg border border-border bg-muted text-foreground"><svg aria-hidden="true" class="h-[18px] w-[18px]" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M3 7l9-4 9 4-9 4-9-4zM3 12l9 4 9-4M3 17l9 4 9-4" /></svg></span>
              <h3 class="mt-4 text-lg font-semibold tracking-tight" :data-cms-field="`home.projects.${project}.title`">{{ t(`home.projects.${project}.title`) }}</h3>
              <p class="mt-1.5 flex-1 text-sm leading-relaxed text-muted-foreground" :data-cms-field="`home.projects.${project}.description`">{{ t(`home.projects.${project}.description`) }}</p>
              <a :href="links[project]" :data-cms-field="`link.${project}`" target="_blank" rel="noopener noreferrer" class="mt-6 inline-flex cursor-pointer items-center justify-center gap-1.5 self-start rounded-md bg-foreground px-4 py-2 text-sm font-semibold text-background hover:opacity-90">{{ t('home.projectCta') }} <svg aria-hidden="true" class="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M7 17 17 7M7 7h10v10" /></svg></a>
            </div>
          </div>
        </section>

        <section v-if="config.enabledModules.includes('forum')" class="border-b border-border px-6 py-12 text-center sm:px-16 lg:px-28">
          <h2 class="text-2xl font-bold tracking-[-0.02em]" data-cms-field="home.communityTitle">{{ t('home.communityTitle') }}</h2>
        </section>

        <section v-if="config.enabledModules.includes('forum')" class="px-6 py-20 text-center sm:px-16 lg:px-28">
          <h2 class="mx-auto max-w-2xl text-3xl font-bold tracking-[-0.02em] sm:text-4xl" data-cms-field="home.joinTitle">{{ t('home.joinTitle') }}</h2>
          <div class="mt-8 flex justify-center">
            <a :href="links.community" data-cms-field="link.community" target="_blank" rel="noopener noreferrer" class="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-md bg-foreground px-6 py-3 text-sm font-semibold text-background hover:opacity-90">{{ t('action.readMore') }}</a>
          </div>
        </section>
      </main>
    </template>

    <!-- SUB PAGES -->
    <template v-else>
      <!-- HEADER -->
      <header class="sticky top-0 z-30 border-b border-border bg-background/80 backdrop-blur">
        <div class="flex min-h-14 w-full flex-wrap items-center justify-between gap-2 px-4 py-2 sm:px-6">
          <div class="flex items-center gap-3 sm:gap-8">
            <RouterLink :to="{ name: 'home' }" class="flex cursor-pointer items-center gap-2">
              <img src="/lavamilk-logo.png" :alt="config.siteName" class="brand-logo h-[38px] w-auto" />
            </RouterLink>
            <nav class="flex flex-wrap items-center gap-3">
              <RouterLink v-for="item in navigation" :key="item.id" :to="item.path" class="text-sm hover:underline">{{ item.label }}</RouterLink>
              <button v-if="!navigation.length" type="button" disabled class="cursor-default whitespace-nowrap text-[13px] text-muted-foreground" data-cms-field="nav.toolbox">{{ t('nav.toolbox') }}</button>
            </nav>
          </div>
          <div class="flex items-center gap-2">
            <LanguageSwitcher />
            <GitHubAccount />
          </div>
        </div>
      </header>

      <main class="w-full">
        <!-- FEATURES -->
        <AiAgent v-if="page === 'ai-agent'" />
        <PigKing v-else-if="page === 'pig-king'" />
        <section v-else-if="page === 'forum'" class="px-6 py-20 text-center">
          <h1 data-cms-field="home.joinTitle" class="text-3xl font-bold">{{ t('home.joinTitle') }}</h1>
          <a data-cms-field="link.community" :href="links.community" class="mt-6 inline-block underline">{{ t('action.readMore') }}</a>
        </section>
        <template v-else-if="page === 'features'">
          <section class="border-b border-border px-6 py-16 text-center sm:px-16 lg:px-28">
            <h1 class="mx-auto max-w-3xl text-4xl font-bold tracking-[-0.03em] sm:text-5xl" data-cms-field="page.features.title">{{ t('page.features.title') }}</h1>
          </section>
          <section class="px-6 py-14 sm:px-16 lg:px-28">
            <div class="grid gap-px overflow-hidden rounded-xl border border-border bg-border sm:grid-cols-2">
              <div v-for="(f, index) in features" :key="f.t" class="bg-card p-7">
                <span class="flex h-10 w-10 items-center justify-center rounded-lg border border-border bg-muted text-foreground"><svg class="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M3 7l9-4 9 4-9 4-9-4zM3 12l9 4 9-4M3 17l9 4 9-4" /></svg></span>
                <h3 class="mt-4 text-lg font-semibold tracking-tight" :data-cms-field="`content.features.${index}.t`">{{ f.t }}</h3>
                <p class="mt-2 text-sm leading-relaxed text-muted-foreground" :data-cms-field="`content.features.${index}.d`">{{ f.d }}</p>
              </div>
            </div>
          </section>
        </template>

        <!-- DOCS -->
        <template v-else-if="page === 'docs'">
          <section class="border-b border-border px-6 py-16 text-center sm:px-16 lg:px-28">
            <h1 class="mx-auto max-w-3xl text-4xl font-bold tracking-[-0.03em] sm:text-5xl" data-cms-field="page.docs.title">{{ t('page.docs.title') }}</h1>
          </section>
          <section class="px-6 py-14 sm:px-16 lg:px-28">
            <div class="grid gap-10 lg:grid-cols-[200px_1fr]">
              <aside class="space-y-5 text-sm">
                <div v-for="(g, groupIndex) in docGroups" :key="g.h">
                  <p class="font-mono text-[11px] uppercase tracking-wide text-muted-foreground" :data-cms-field="`docsGroups.${groupIndex}.h`">{{ g.h }}</p>
                  <ul class="mt-2 space-y-1.5"><li v-for="(i, itemIndex) in g.items" :key="i"><a href="#" @click.prevent class="cursor-pointer text-muted-foreground hover:text-foreground" :data-cms-field="`docsGroups.${groupIndex}.items.${itemIndex}`">{{ i }}</a></li></ul>
                </div>
              </aside>
              <div>
                <h2 class="text-2xl font-bold tracking-tight" data-cms-field="page.docs.quickstartTitle">{{ t('page.docs.quickstartTitle') }}</h2>
                <div class="mx-auto max-w-2xl space-y-4 text-[15px] leading-relaxed text-muted-foreground [&_h2]:mt-8 [&_h2]:text-lg [&_h2]:font-semibold [&_h2]:tracking-tight [&_h2]:text-foreground">
                  <p data-cms-field="page.docs.intro">{{ t('page.docs.intro') }}</p>
                  <div class="overflow-hidden rounded-lg border border-border bg-card font-mono text-[12.5px]">
                    <div class="border-b border-border bg-muted px-3.5 py-2 text-[11px] text-muted-foreground" data-cms-field="page.docs.terminal">{{ t('page.docs.terminal') }}</div>
                    <pre class="overflow-x-auto px-4 py-3.5 leading-relaxed text-foreground/80"><code>npm i -g lavamilk-cli
lavamilk login
lavamilk deploy</code></pre>
                  </div>
                  <h2 data-cms-field="page.docs.whatNextTitle">{{ t('page.docs.whatNextTitle') }}</h2>
                  <p data-cms-field="page.docs.whatNextBody">{{ t('page.docs.whatNextBody') }}</p>
                  <h2 data-cms-field="page.docs.nextStepsTitle">{{ t('page.docs.nextStepsTitle') }}</h2>
                  <p data-cms-field="page.docs.nextStepsBody">{{ t('page.docs.nextStepsBody') }}</p>
                </div>
              </div>
            </div>
          </section>
        </template>

        <!-- PRICING -->
        <template v-else-if="page === 'pricing'">
          <section class="border-b border-border px-6 py-16 text-center sm:px-16 lg:px-28">
            <h1 class="mx-auto max-w-3xl text-4xl font-bold tracking-[-0.03em] sm:text-5xl" data-cms-field="page.pricing.title">{{ t('page.pricing.title') }}</h1>
          </section>
          <section class="px-6 py-14 sm:px-16 lg:px-28">
            <div class="grid items-start gap-5 lg:grid-cols-3">
              <div v-for="(tr, index) in tiers" :key="tr.n" :class="'rounded-2xl border p-6 ' + (tr.hi ? 'border-foreground bg-card shadow-lg' : 'border-border bg-card')">
                <div class="flex items-center justify-between"><h3 class="text-lg font-bold tracking-tight" :data-cms-field="`content.tiers.${index}.n`">{{ tr.n }}</h3><span v-if="tr.hi" class="rounded-full bg-foreground px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-background" data-cms-field="page.pricing.popular">{{ t('page.pricing.popular') }}</span></div>
                <p class="mt-1 text-sm text-muted-foreground" :data-cms-field="`content.tiers.${index}.d`">{{ tr.d }}</p>
                <div class="mt-4 flex items-baseline gap-1"><span class="text-4xl font-extrabold tracking-tight" :data-cms-field="`content.tiers.${index}.p`">{{ tr.p }}</span><span v-if="isMonthly(tr.p)" class="text-sm text-muted-foreground" data-cms-field="page.pricing.perMonth">{{ t('page.pricing.perMonth') }}</span></div>
                <button type="button" @click="onSignUp && onSignUp()" :class="'mt-5 inline-flex w-full cursor-pointer items-center justify-center rounded-md px-5 py-2.5 text-sm font-semibold ' + (tr.hi ? 'bg-foreground text-background hover:opacity-90' : 'border border-border hover:bg-muted')" :data-cms-field="`content.tiers.${index}.cta`">{{ tr.cta }}</button>
                <ul class="mt-6 space-y-2.5 text-sm text-muted-foreground"><li v-for="(x, featureIndex) in tr.f" :data-cms-field="`content.tiers.${index}.f.${featureIndex}`" :key="x" class="flex gap-2"><svg class="mt-0.5 h-4 w-4 shrink-0 text-foreground" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="m5 12 5 5L20 7" /></svg> {{ x }}</li></ul>
              </div>
            </div>
            <div class="mx-auto mt-14 max-w-2xl">
              <h2 class="text-center text-xl font-bold tracking-tight" data-cms-field="page.pricing.faqTitle">{{ t('page.pricing.faqTitle') }}</h2>
              <div class="mt-6 divide-y divide-border overflow-hidden rounded-xl border border-border">
                <div v-for="(f, index) in faqs" :key="f.q" class="bg-card p-5"><p class="text-sm font-semibold" :data-cms-field="`content.faqs.${index}.q`">{{ f.q }}</p><p class="mt-1.5 text-sm text-muted-foreground" :data-cms-field="`content.faqs.${index}.a`">{{ f.a }}</p></div>
              </div>
            </div>
          </section>
        </template>

        <!-- CHANGELOG -->
        <template v-else-if="page === 'changelog'">
          <section class="border-b border-border px-6 py-16 text-center sm:px-16 lg:px-28">
            <h1 class="mx-auto max-w-3xl text-4xl font-bold tracking-[-0.03em] sm:text-5xl" data-cms-field="page.changelog.title">{{ t('page.changelog.title') }}</h1>
          </section>
          <section class="px-6 py-14 sm:px-16 lg:px-28">
            <div class="mx-auto max-w-2xl space-y-8">
              <article v-for="(c, index) in changelog" :key="c.title" class="border-b border-border pb-8 last:border-0">
                <p class="font-mono text-[11px] uppercase tracking-wide text-muted-foreground" :data-cms-field="`content.changelog.${index}.date`">{{ c.date }}</p>
                <h2 class="mt-2 text-xl font-bold tracking-tight" :data-cms-field="`content.changelog.${index}.title`">{{ c.title }}</h2>
                <p class="mt-2 text-sm leading-relaxed text-muted-foreground" :data-cms-field="`content.changelog.${index}.body`">{{ c.body }}</p>
              </article>
            </div>
          </section>
        </template>

        <!-- ABOUT -->
        <template v-else-if="page === 'about'">
          <section class="border-b border-border px-6 py-16 text-center sm:px-16 lg:px-28">
            <h1 class="mx-auto max-w-3xl text-4xl font-bold tracking-[-0.03em] sm:text-5xl" data-cms-field="page.about.title">{{ t('page.about.title') }}</h1>
          </section>
          <section class="px-6 py-14 sm:px-16 lg:px-28">
            <div class="grid items-center gap-10 lg:grid-cols-2">
              <div class="mx-auto max-w-2xl space-y-4 text-[15px] leading-relaxed text-muted-foreground">
                <p data-cms-field="page.about.body1">{{ t('page.about.body1') }}</p>
                <p data-cms-field="page.about.body2">{{ t('page.about.body2') }}</p>
              </div>
              <div class="grid grid-cols-2 gap-4">
                <div v-for="(s, index) in aboutStats" :key="s.l" class="rounded-2xl border border-border bg-card p-6"><p class="text-4xl font-extrabold tracking-tight" :data-cms-field="`aboutStats.${index}.n`">{{ s.n }}</p><p class="mt-1 text-sm text-muted-foreground" :data-cms-field="`aboutStats.${index}.l`">{{ s.l }}</p></div>
              </div>
            </div>
          </section>
        </template>

        <!-- BLOG -->
        <template v-else-if="page === 'blog'">
          <section class="border-b border-border px-6 py-16 text-center sm:px-16 lg:px-28">
            <h1 class="mx-auto max-w-3xl text-4xl font-bold tracking-[-0.03em] sm:text-5xl" data-cms-field="page.blog.title">{{ t('page.blog.title') }}</h1>
          </section>
          <section class="px-6 py-14 sm:px-16 lg:px-28">
            <div class="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              <RouterLink v-for="(p, index) in posts" :key="p.title" :to="{ name: 'post' }" class="group cursor-pointer rounded-xl border border-border bg-card p-6 transition-colors hover:bg-muted/50">
                <span class="font-mono text-[11px] uppercase tracking-wide text-muted-foreground" :data-cms-field="`posts.${index}.tag`">{{ p.tag }} &middot; {{ p.read }}</span>
                <h3 class="mt-3 text-lg font-semibold leading-snug tracking-tight" :data-cms-field="`posts.${index}.title`">{{ p.title }}</h3>
                <span class="mt-4 inline-flex items-center gap-1 text-sm font-medium" data-cms-field="action.readPost">{{ t('action.readPost') }} <svg class="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M5 12h14M12 5l7 7-7 7" /></svg></span>
              </RouterLink>
            </div>
          </section>
        </template>

        <!-- POST -->
        <template v-else-if="page === 'post'">
          <section class="border-b border-border px-6 py-16 sm:px-16 lg:px-28">
            <div class="mx-auto max-w-2xl">
              <RouterLink :to="{ name: 'blog' }" class="cursor-pointer font-mono text-[11px] uppercase tracking-wide text-muted-foreground hover:text-foreground" data-cms-field="action.backToBlog">{{ t('action.backToBlog') }}</RouterLink>
              <p class="mt-6 font-mono text-[11px] uppercase tracking-wide text-muted-foreground" data-cms-field="page.post.metaTag">{{ t('page.post.metaTag') }} &middot; {{ t('page.post.metaRead') }}</p>
              <h1 class="mt-3 text-3xl font-bold tracking-[-0.02em] sm:text-4xl" data-cms-field="page.post.title">{{ t('page.post.title') }}</h1>
            </div>
          </section>
          <section class="px-6 py-14 sm:px-16 lg:px-28">
            <div class="mx-auto max-w-2xl space-y-4 text-[15px] leading-relaxed text-muted-foreground [&_h2]:mt-8 [&_h2]:text-lg [&_h2]:font-semibold [&_h2]:tracking-tight [&_h2]:text-foreground">
              <p data-cms-field="page.post.body1">{{ t('page.post.body1') }}</p>
              <h2 data-cms-field="page.post.h2a">{{ t('page.post.h2a') }}</h2>
              <p data-cms-field="page.post.body2">{{ t('page.post.body2') }}</p>
              <h2 data-cms-field="page.post.h2b">{{ t('page.post.h2b') }}</h2>
              <p data-cms-field="page.post.body3">{{ t('page.post.body3') }}</p>
            </div>
          </section>
        </template>

        <!-- CAREERS -->
        <template v-else-if="page === 'careers'">
          <section class="border-b border-border px-6 py-16 text-center sm:px-16 lg:px-28">
            <h1 class="mx-auto max-w-3xl text-4xl font-bold tracking-[-0.03em] sm:text-5xl" data-cms-field="page.careers.title">{{ t('page.careers.title') }}</h1>
          </section>
          <section class="px-6 py-14 sm:px-16 lg:px-28">
            <div class="mx-auto max-w-2xl divide-y divide-border overflow-hidden rounded-xl border border-border">
              <RouterLink v-for="(r, index) in roles" :key="r.t" :to="{ name: 'contact' }" class="flex cursor-pointer items-center justify-between gap-4 bg-card p-5 transition-colors hover:bg-muted/50">
                <div><p class="text-sm font-semibold tracking-tight" :data-cms-field="`roles.${index}.t`">{{ r.t }}</p><p class="mt-0.5 text-xs text-muted-foreground" :data-cms-field="`roles.${index}.team`">{{ r.team }} &middot; {{ r.loc }}</p></div>
                <span class="inline-flex items-center gap-1 text-sm font-medium" data-cms-field="action.apply">{{ t('action.apply') }} <svg class="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M5 12h14M12 5l7 7-7 7" /></svg></span>
              </RouterLink>
            </div>
          </section>
        </template>

        <!-- CONTACT -->
        <template v-else-if="page === 'contact'">
          <section class="border-b border-border px-6 py-16 text-center sm:px-16 lg:px-28">
            <h1 class="mx-auto max-w-3xl text-4xl font-bold tracking-[-0.03em] sm:text-5xl" data-cms-field="page.contact.title">{{ t('page.contact.title') }}</h1>
          </section>
          <section class="px-6 py-14 sm:px-16 lg:px-28">
            <div class="mx-auto grid max-w-3xl gap-5 sm:grid-cols-3">
              <div v-for="(c, index) in contacts" :key="c.h" class="rounded-xl border border-border bg-card p-6"><p class="text-base font-semibold tracking-tight" :data-cms-field="`contacts.${index}.h`">{{ c.h }}</p><p class="mt-1.5 text-sm text-muted-foreground" :data-cms-field="`contacts.${index}.d`">{{ c.d }}</p><p class="mt-3 font-mono text-[13px] text-foreground" :data-cms-field="`contacts.${index}.v`">{{ c.v }}</p></div>
            </div>
          </section>
        </template>

        <section v-else-if="page === 'not-found'" class="px-6 py-24 text-center">
          <h1 class="text-4xl font-bold">404</h1>
          <p class="my-6" data-cms-field="notFound.message">{{ t('notFound.message') }}</p>
          <RouterLink :to="{ name: 'home' }" class="underline" data-cms-field="notFound.backHome">{{ t('notFound.backHome') }}</RouterLink>
        </section>

        <!-- LEGAL: privacy / terms / security -->
        <template v-else>
          <section class="border-b border-border px-6 py-16 text-center sm:px-16 lg:px-28">
            <h1 class="mx-auto max-w-3xl text-4xl font-bold tracking-[-0.03em] sm:text-5xl" :data-cms-field="`legalTitles.${page}`">{{ legalTitle(page) }}</h1>
            <p class="mx-auto mt-4 max-w-xl text-lg leading-relaxed text-muted-foreground" data-cms-field="page.legal.updated">{{ t('page.legal.updated') }}</p>
          </section>
          <section class="px-6 py-14 sm:px-16 lg:px-28">
            <div class="mx-auto max-w-2xl space-y-4 text-[15px] leading-relaxed text-muted-foreground [&_h2]:mt-8 [&_h2]:text-lg [&_h2]:font-semibold [&_h2]:tracking-tight [&_h2]:text-foreground">
              <p data-cms-field="page.legal.intro">{{ t('page.legal.intro', { doc: legalTitle(page).toLowerCase() }) }}</p>
              <h2 data-cms-field="page.legal.overviewTitle">{{ t('page.legal.overviewTitle') }}</h2>
              <p data-cms-field="page.legal.overviewBody">{{ t('page.legal.overviewBody') }}</p>
              <h2 data-cms-field="page.legal.dataTitle">{{ t('page.legal.dataTitle') }}</h2>
              <p data-cms-field="page.legal.dataBody">{{ t('page.legal.dataBody') }}</p>
              <h2 data-cms-field="page.legal.contactTitle">{{ t('page.legal.contactTitle') }}</h2>
              <p data-cms-field="page.legal.contactBody">{{ t('page.legal.contactBody') }}</p>
            </div>
          </section>
        </template>
      </main>
    </template>

    <!-- FOOTER -->
    <footer v-if="page !== 'ai-agent'" class="border-t border-border bg-card">
      <div class="w-full px-6 py-14">
        <div class="grid gap-10 sm:grid-cols-2 lg:grid-cols-5">
          <div class="lg:col-span-2">
            <RouterLink :to="{ name: 'home' }" class="flex cursor-pointer items-center gap-2">
              <img src="/lavamilk-logo.png" :alt="config.siteName" class="brand-logo h-7 w-auto" />
            </RouterLink>
            <p class="mt-4 max-w-xs text-sm leading-relaxed text-muted-foreground" data-cms-field="content.site.footerBlurb">{{ site.footerBlurb }}</p>
            <div class="mt-5 inline-flex items-center gap-2 rounded-full border border-border px-3 py-1">
              <span class="h-1.5 w-1.5 rounded-full bg-foreground" />
              <span class="font-mono text-[11px] text-muted-foreground" data-cms-field="footer.status">{{ t('footer.status') }}</span>
            </div>
          </div>
          <div v-for="(col, colIndex) in FOOT" :key="col.h">
            <p class="font-mono text-[11px] uppercase tracking-wide text-muted-foreground" :data-cms-field="`footer.cols.${colIndex}.h`">{{ col.h }}</p>
            <ul class="mt-3 space-y-2.5 text-sm text-muted-foreground">
              <li v-for="l in col.links" :key="l.label"><RouterLink :to="{ name: l.p }" class="cursor-pointer hover:text-foreground" :data-cms-field="`footer.cols.${colIndex}.links.${l.index}.label`">{{ l.label }}</RouterLink></li>
            </ul>
          </div>
        </div>
        <div class="mt-12 border-t border-border pt-6 text-sm text-muted-foreground" data-cms-field="footer.copyright">{{ t('footer.copyright', { year, name: config.siteName }) }}</div>
      </div>
    </footer>
  </div>
</template>

<style>
.cms-preview [data-cms-field]:hover { outline: 2px solid var(--ring); outline-offset: 2px; cursor: text; }
.site-custom-accent a.bg-foreground { background: var(--primary); color: var(--cms-accent-text, white); }
@keyframes df-rise { from { opacity: 0; transform: translateY(14px) } to { opacity: 1; transform: translateY(0) } }
@keyframes df-marquee { from { transform: translateX(0) } to { transform: translateX(-50%) } }
.df-rise { animation: df-rise .7s cubic-bezier(.16,1,.3,1) both }
.df-rise-2 { animation: df-rise .7s cubic-bezier(.16,1,.3,1) .08s both }
.df-marquee { animation: df-marquee 26s linear infinite }
@media (prefers-reduced-motion: reduce) { .df-rise, .df-rise-2, .df-marquee { animation: none } }
</style>
