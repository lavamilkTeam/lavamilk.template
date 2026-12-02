export const MODULES = [
  { id: 'website', name: '官网', defaultPath: '/' },
  { id: 'forum', name: '论坛', defaultPath: '/forum' },
  { id: 'aiAgent', name: '网页 AI', defaultPath: '/ai-agent' },
  { id: 'pigKing', name: '猪猪榜', defaultPath: '/pig-king' },
] as const

export type ModuleId = (typeof MODULES)[number]['id']

export interface NavigationItem {
  id: string
  label: string
  path: string
}

export interface SiteConfig {
  siteName: string
  domain: string
  enabledModules: ModuleId[]
  homeModule: ModuleId
  navigation: NavigationItem[]
  theme: {
    primaryColor: string
    fontFamily: 'sans' | 'serif'
    radius: 'small' | 'medium' | 'large'
  }
}

export function createDefaultSiteConfig(): SiteConfig {
  return {
    siteName: 'Lavamilk',
    domain: 'lavamilk.club',
    enabledModules: MODULES.map(module => module.id),
    homeModule: 'website',
    navigation: [],
    theme: {
      primaryColor: '#0a72da',
      fontFamily: 'sans',
      radius: 'medium',
    },
  }
}

export function cloneSiteConfig(config: SiteConfig): SiteConfig {
  return JSON.parse(JSON.stringify(config)) as SiteConfig
}

export function validateSiteConfig(config: SiteConfig): string[] {
  const errors: string[] = []
  if (!config.siteName.trim()) errors.push('请输入站点名称。')
  if (!/^(?=.{1,253}$)(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)*[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/i.test(config.domain)) errors.push('请输入有效的站点域名。')
  if (!config.enabledModules.length) errors.push('至少启用一个功能模块。')
  if (!config.enabledModules.includes(config.homeModule)) errors.push('首页模块必须处于启用状态。')
  if (config.navigation.some((item) => !item.label.trim())) errors.push('导航名称不能为空。')
  if (config.navigation.some((item) => !/^\/(?!\/)[a-zA-Z0-9/_-]*$/.test(item.path))) {
    errors.push('导航路径必须以 / 开头，且只能包含字母、数字、斜杠、下划线和连字符。')
  }
  if (new Set(config.navigation.map((item) => item.path)).size !== config.navigation.length) {
    errors.push('导航路径不能重复。')
  }
  if (!/^#[0-9a-fA-F]{6}$/.test(config.theme.primaryColor)) errors.push('主题色必须是 6 位十六进制颜色值。')
  return errors
}
