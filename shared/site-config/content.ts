import en from './locales/en.json' with { type: 'json' }
import zhCN from './locales/zh-CN.json' with { type: 'json' }
import { createDefaultSiteConfig, MODULES, validateSiteConfig, type SiteConfig } from './index.ts'

export const languages = { 'zh-CN': zhCN, en }
export type Language = keyof typeof languages
export const linkDefaults = {
  repository: 'https://github.com/lavamilkTeam/lavamilk.template',
  smt: 'https://github.com/lavamilkTeam/LavamilkSMT',
  lmBox: 'https://github.com/lavamilkTeam/lmBox',
  community: 'https://qm.qq.com/q/fWFuAJosL0',
}
export const linkLabels = { repository: '横幅仓库链接', smt: 'LavamilkSMT 项目链接', lmBox: 'lmBox 项目链接', community: '社群邀请链接' }
export type LinkKey = keyof typeof linkDefaults
export type SiteDocument = {
  config: SiteConfig
  text: Record<Language, Record<string, string>>
  links: typeof linkDefaults
}
export type Publication = { revision: number; publishedAt: string | null; document: SiteDocument }

function fieldsFrom(pack: object) {
  const fields: Record<string, string> = Object.create(null)
  function visit(value: unknown, path: string) {
    if (typeof value === 'string') fields[path] = value
    else if (value && typeof value === 'object') {
      for (const [key, child] of Object.entries(value)) {
        // Route names and application/session messages aren't editorial copy.
        if (['pig', 'lang', 'p'].includes(key) && (path === '' || path.startsWith('footer.cols.'))) continue
        if (path === 'content.site' && key === 'name') continue
        visit(child, path ? path + '.' + key : key)
      }
    }
  }
  visit(pack, '')
  return fields
}
export const fields = { 'zh-CN': fieldsFrom(zhCN), en: fieldsFrom(en) }

export function newDocument(): SiteDocument {
  return { config: createDefaultSiteConfig(), text: { 'zh-CN': {}, en: {} }, links: { ...linkDefaults } }
}

function record(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}
function onlyKeys(value: object, allowed: string[]) {
  return Object.keys(value).every(key => allowed.includes(key))
}
function string(value: unknown, max: number) { return typeof value === 'string' && value.length <= max }
const moduleIds: readonly string[] = MODULES.map(module => module.id)

export function documentErrors(input: unknown, draft = false): string[] {
  if (!record(input) || !record(input.config) || !record(input.text) || !record(input.links)) return ['站点内容格式有误。']
  if (!onlyKeys(input, ['config', 'text', 'links']) || !onlyKeys(input.text, ['zh-CN', 'en'])
    || !onlyKeys(input.links, Object.keys(linkDefaults))) return ['内容包含未知字段。']
  const c = input.config
  if (!onlyKeys(c, Object.keys(createDefaultSiteConfig())) || !string(c.siteName, 80) || !string(c.domain, 253) || !Array.isArray(c.enabledModules)
    || c.enabledModules.some(id => !moduleIds.includes(id)) || new Set(c.enabledModules).size !== c.enabledModules.length
    || !moduleIds.includes(String(c.homeModule)) || !Array.isArray(c.navigation) || c.navigation.length > 64
    || c.navigation.some(i => !record(i) || !string(i.id, 128) || !string(i.label, 80) || !string(i.path, 512))
    || !record(c.theme) || !onlyKeys(c.theme, ['primaryColor', 'radius', 'fontFamily']) || !string(c.theme.primaryColor, 7) || !['small', 'medium', 'large'].includes(String(c.theme.radius))
    || !['sans', 'serif'].includes(String(c.theme.fontFamily))) return ['站点设置格式有误。']
  for (const locale of ['zh-CN', 'en'] as const) {
    const edits = input.text[locale]
    if (!record(edits) || Object.entries(edits).some(([key, val]) => !Object.hasOwn(fields[locale], key) || !string(val, 8192))) return ['文案包含未知字段或过长的内容。']
  }
  for (const key of Object.keys(linkDefaults)) {
    const url = input.links[key]
    if (typeof url !== 'string' || url.length > 2048 || (!draft && !safeLink(url))) return ['项目和社群链接必须是有效的 HTTPS 地址。']
  }
  if (draft) return []
  return validateSiteConfig(c as unknown as SiteConfig)
}

export function safeLink(value: string): boolean {
  try { const url = new URL(value); return url.protocol === 'https:' && !url.username && !url.password } catch { return false }
}

// Apply only known text leaves. Arrays, route names and interpolation remain part of the template.
export function withEdits(locale: Language, edits: Record<string, string>) {
  const pack = structuredClone(languages[locale])
  for (const [path, value] of Object.entries(edits)) {
    if (!Object.hasOwn(fields[locale], path)) continue
    const parts = path.split('.')
    let parent = pack as unknown as Record<string, unknown>
    for (const key of parts.slice(0, -1)) parent = parent[key] as Record<string, unknown>
    parent[parts[parts.length - 1]] = value
  }
  return pack
}
