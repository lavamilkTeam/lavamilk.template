# 官网（Vue 3）

基于开源模板 [saas-landing-page-template](https://github.com/hannah-wright/saas-landing-page-template)（MIT）改造的官网：

- **前台**：Vite + Vue 3 + Tailwind CSS v4（`Lavamilk.vue` 单文件组件，含 11 个页面）
- **内容**：默认文案来自 JSON 语言包，已发布的 CMS 内容通过 HTTP 和 SSE 更新
- **多语言**：vue-i18n + JSON 语言包（`shared/site-config/locales/`），顶栏可切换 English / 简体中文，选择记忆在 localStorage
- **动效**：Hero 进场动画 + logo 跑马灯（模板自带），叠加滚动进场淡入（`src/plugins/reveal.js`）

## 目录结构

```
src/
  components/Lavamilk.vue        页面组件（全部文案走 i18n）
  components/LanguageSwitcher.vue 语言切换器
  composables/useSiteContent.js  按当前语言读取内容
  i18n.js                        vue-i18n 实例 + 语言记忆
  plugins/reveal.js              滚动进场动效
  assets/globals.css             设计令牌 + 动效样式
shared/site-config/locales/      中英文默认内容
apps/cms-admin/                  官网可视化编辑器
server/cms/                      内容发布服务
pocketbase/                      保留的旧版社区代码和本地数据备份，不再作为官网 CMS 运行
```

## 启动

### 1. 安装依赖

```bash
npm install --cache /tmp/guanwang-npm-cache   # 若默认缓存有权限问题，指定缓存目录
```

### 2. 启动前台

```bash
npm run dev        # http://localhost:5173
```

Vite 将 `/api/pig-king` 代理到社区 API（8091），将 `/api/site-content` 代理到内容服务（8092）。社区服务启动见下方文档。

## 内容修改

在 CMS 的“页面内容”中选择页面和语言，点击预览里的文字或链接即可编辑。保存草稿仅影响当前浏览器，点击“发布到官网”后访客页面会自动更新。开发启动、密钥和生产配置见[内容编辑与发布](docs/architecture.md#官网内容编辑与发布)。

## 多语言（English / 简体中文）

顶栏 `Sign in` 左侧有语言切换器，切换后写入 `localStorage`（key: `lavamilk-locale`），刷新保持。

新增语言只需两步：

1. 复制 `shared/site-config/locales/en.json` 为 `shared/site-config/locales/<code>.json` 并翻译；
2. 在共享内容合同、官网和编辑器的语言选项中登记该语言。

语言包结构：

| 键 | 用途 |
|---|---|
| `nav` / `action` / `footer` | 导航、按钮、页脚等界面文案 |
| `home` / `page.*` | 各页面标题与正文 |
| `docsGroups` / `posts` / `roles` / `contacts` / `aboutStats` / `dash.*` | 列表数据 |
| `content.*` | 品牌信息与功能/套餐/FAQ/更新日志 |

## GitHub 个人猪猪榜（v4）

社区入口使用 GitHub 授权登录，只能扫描登录者本人的公开活动。MySQL 独立保存账户、会话、扫描任务、最新报告与历次报告；个人排名长期保留，六小时缓存只控制重复扫描。组织旧报告迁入历史存档，不进入个人榜单。AI 通过现有私有隧道连接本地 Gemma，从建号至今分页扫描可检索公开记录，逐批阅读提交说明与 PR/Issue 正文，生成带证据的尖锐吐槽；仅在有具体优秀证据时表扬。覆盖限制和处理上限见配置文档。

生产部署、OAuth App 创建、环境变量、测试与回滚见 [GitHub 社区配置](docs/github-community.md)。GitHub OAuth App 已配置，真实 Safari 授权与官网登录已验证。此前的 [账户扫描文档](docs/pig-account-scanning.md) 是 v2 实现记录，线上社区路由现已由 Node API 接管，旧匿名扫描入口关闭。

「社区」菜单还保留暂未填写链接的 lavapiggy 社区选项。Google Noto 猪猪 SVG 许可保留在 `public/emoji/`，页面使用高清双语表情图。

运行 `npm run check:all` 验证静态检查、评分、模块边界、构建、真实 MySQL 及浏览器交互。测试环境要求见下文。

## License

模板 MIT 许可（见 `LICENSE`）。

## URL 路由与质量检查（2026-09-27）

页面已支持 `/features`、`/docs`、`/pig-king` 等独立 URL、直接访问、刷新及浏览器前进/后退。生产 Nginx 必须合并 `ops/nginx/lavamilk-spa.conf`，具体见 [部署文档](docs/deployment-lavamilk.md#2026-09-27-url-路由发布要求)。本地 Vite 开发/预览自动提供 history fallback。

使用 Node 22.16+，运行 `npm ci`、`npm ci --prefix server`、`npm ci --prefix apps/ai-agent`、`npx playwright install chromium`，然后执行 `npm run check:all`。完整流程包含 lint、前端类型检查、模块边界、单元测试、构建、真实 MySQL 集成和浏览器交互测试；本地集成测试需要 Docker，CI 自动提供测试数据库。详细范围见 [架构与检查](docs/architecture.md)。


### AI智能体（Gemma）

导航“社区”菜单中的“AI智能体”进入 `/ai-agent`，展示基于 [Nuxt UI Chat](https://github.com/nuxt-ui-templates/chat-vue) 的独立聊天界面。顶部登录、猪猪榜和智能体共用 GitHub 登录会话。智能体通过官网后端调用与猪猪榜相同的本地 Gemma，支持多轮问答、停止生成与失败重试；对话只保留在当前页面内存，刷新后清空。模板 MIT 许可见 `apps/ai-agent/LICENSE`。

首次执行 `npm ci --prefix apps/ai-agent`。本地开发分别运行 `npm run dev` 和 `npm run dev:agent`（5174），从官网 5173 访问。`npm run build` 会一并构建官网和聊天应用，将聊天静态资源输出到 `dist/ai-chat/`。生产复用现有社区后端及 `PIG_AI_URL`、`PIG_AI_MODEL`、`PIG_AI_PROVIDER` 配置，模型端口不对公网开放。
