# 模块边界与验证

## 统一账户库（2026-10-28）

官网账户现接入独立 `server/accounts` 模块：公共 index.js 提供账户身份与资料访问，import.js 提供显式迁移，lib 为私有 PG 实现。社区 HTTP/OAuth 只通过公共入口访问；既有 GitHub id 继续用于聊天/榜单外键，响应增加 accountId 作为跨平台 UUID。生产账户数据已经迁到 lavamilk_account，社区业务数据库仍为 MySQL。迁移核对、配置、会话兼容与回退限制见 [统一账户迁移](database/shared-accounts.md)。

`npm run test:accounts` 用独立 MySQL + PostgreSQL 验证真实账户迁移与 HTTP 登录流程，已加入 check:all 和 CI。共享基础账户表的测试 fixture 明确是 manage schema v1 合同副本，不跨仓库导入私有实现。上线账户代码被部署接收器的 accounts 哈希门禁保护。

## PostgreSQL 本地接入（2026-10-27）

账户、会话、榜单、扫描任务和聊天现已支持 PostgreSQL 18。`createApplication` 按 `DATABASE_URL` 的协议选择 MySQL 或 PostgreSQL，公开 HTTP 接口保持一致；健康接口的 `database` 字段为 `mysql` 或 `postgresql`。下文原有 MySQL 描述继续适用于线上旧配置；本次没有切换生产库。完整接口清单、启动和上线前置事项见 [PostgreSQL 接入](database/postgres.md)。

`server/community/lib/postgres.js` 和 `postgres-chat-store.js` 是社区模块的私有适配器，使用 pg 原生参数化 SQL、单连接短事务和行锁。前端不感知驱动，也不能导入适配器。不同驱动保留独立 SQL 实现，以同一组公开 HTTP 测试约束行为，不在运行时改写 MySQL SQL。

`server/migrations/index.js` 是两种数据库共同的迁移入口；PostgreSQL 的 `lib/postgres.js` 为私有实现，`postgres/*.sql` 为版本化输入。PostgreSQL 迁移使用事务和 advisory lock，DDL 与版本校验记录原子提交；应用启动只校验，不执行迁移。历史 MySQL SQL 与 checksum 未修改。

`npm run db:setup` 建立仅绑定本机的持久 PostgreSQL 开发库，并保存 gitignored 的本地凭据；`npm run dev:api:pg` 启动使用它的官网 API。`npm run test:postgres` 使用另一套临时容器/测试库，覆盖 OAuth、榜单、聊天幂等及隔离、约束、微秒分页、bigint 和迁移校验。`check:all` 与 CI 同时验证 MySQL、PostgreSQL 和浏览器。测试中的 `database.js` 只适配夹具使用的通用 SQL 参数与返回格式，不用于生产。

## PocketBase CMS 下线（2026-11-11）

官网内容不再通过 `/api/collections/*` 获取，`src/composables/useSiteContent.js` 统一按当前语言读取语言包。Vite 只代理社区 API，不再代理 PocketBase 8090；`pb:setup`、`pb:sync` 和 `scripts/cms-sync` 已移除。发布不再检查 PocketBase 健康、同步后台 hooks 或打包 CMS migrations。原 SQLite 数据和 PocketBase 二进制仅保留为本地备份，不是运行依赖。

`pocketbase/pb_hooks/pig-king` 暂时保留，因为现行社区扫描器仍导入其中的纯评分入口；它不是官网 CMS 的依赖，后续由所有者单独修复或迁移。

## 模块

- `src/features/ai-agent/AiAgent.vue` 是官网 `/ai-agent` 页面入口，通过同源 iframe 展示 `/ai-chat/`。`apps/ai-agent` 独立构建 Nuxt UI Chat 模板，不跨应用导入源码或服务端模块；复制构建结果由 `scripts/copy-ai-agent.mjs` 完成。通过同源 `/api/pig-king/chat/conversations` 调用持久化聊天接口，复用 GitHub HttpOnly 会话；消息保存在 MySQL，浏览器只缓存所选会话 ID。聊天应用通过自己的 `api.js` 访问 HTTP，不接触模型密钥。

- `src/composables/useGitHubSession.js` 为官网顶部和猪猪榜共享的 GitHub 会话入口；独立聊天应用通过同源 HTTP 和只通知状态变化的 BroadcastChannel 同步登录状态，不跨应用导入源码。
- `server/community/lib/model.js` 是社区内部的统一模型适配器，猪猪榜和智能体共用单并发及 90 秒上限；聊天先验证登录、Origin、消息角色和长度，再调用配置中的固定模型地址。

- `src/router.js` 声明页面 URL、历史模式及旧 `/#pig-king` 登录链接兼容。App 通过 RouterView 渲染；页面与菜单使用 Vue Router 公共接口，不反向导入路由配置。
- `src/components` 为页面布局和可复用 UI。`Lavamilk.vue` 暂时保留模板的多页面布局，不在本次修复中整体重写。
- `src/features/pig-king/PigKing.vue` 是社区页面入口；`api.js` 是浏览器 HTTP 边界。
- `server/community/index.js` 是现行社区 HTTP 应用入口。`lib/` 内的 OAuth、MySQL、扫描和 AI 适配器为私有实现；测试从应用入口走真实 HTTP + MySQL，上游 GitHub/AI 通过 transport 注入。
- `pocketbase/pb_hooks/pig-account/{index,server}.cjs` 和 `pig-king/index.cjs` 是保留的旧版公共入口。旧版报告刷新仅在成功完成后替换旧报告和排名；扫描进度与已完成报告可以同时存在。现行 MySQL 后端原本已采用独立任务表和报告表。

模块根文件为公共入口，子目录为私有实现；模块内部可以互相调用。测试通过公开入口验证行为，不导入 lib。禁止依赖环、浏览器和服务端互相导入、生产代码引用测试、跨模块引用私有子目录。`.dependency-cruiser.cjs` 自动执行这些限制并解析 Vue 文件。

PocketBase `.pb.js` 钩子中的动态 `require(__hooks + ...)` 是框架运行时约定，静态工具无法解析，必须人工检查它们只调用模块根入口。生成的 `pb_data` 类型属于历史框架产物，不纳入通用 lint。ESLint 保留已有单词组件名 `Lavamilk` 的命名例外。

## 检查

使用 Node 22.16+，先执行 `npm ci` 和 `npm ci --prefix server`、`npm ci --prefix apps/ai-agent`。

- `npm run check`：ESLint（浏览器、服务端、脚本、钩子、测试）、Vue/JS 类型检查、依赖边界、单元测试、生产构建。
- `npm run typecheck`：检查全部前端 JS/Vue。现有后端动态 JS 由 lint、公共接口测试和真实数据库集成测试覆盖；尚未迁移为完整严格类型系统。
- `npm run test:integration`：自动启动一个临时 MySQL 8.4 Docker 容器，随机端口和凭据，执行现行社区 HTTP 测试，结束后删除容器。也可显式指定 `TEST_DATABASE_URL`（库名必须含 test），只能使用专用测试库；不会读取生产 `DATABASE_URL`。
- `npx playwright install chromium`：首次安装浏览器。
- `npm run test:e2e`：先运行 `npm run build`，测试使用 production preview，覆盖直达/刷新/前进后退、移动导航、多语言、404、OAuth 旧链接和失败刷新保留报告，并确认不再发出 PocketBase 内容请求。GitHub 会话及扫描 HTTP 被模拟，不访问真实账户。
- `npm run check:all`：以上完整流程；GitHub Actions 对 push 和 pull request 执行，MySQL 使用独立 CI service，不能用跳过的集成测试冒充通过。

边界规则修改后，应临时从模块外和模块 tests 中导入 lib，确认检查失败，撤销临时文件后再次检查。不能仅用一次正常通过证明规则有效。

## 发布边界

`ops/deploy/package.py` 只打包前端构建结果和 Git 跟踪的后端运行文件；`ops/deploy/deploy.py` 是部署模块的公开入口，独立安装在服务器，不从发布包执行运维脚本。部署模块不被应用源码导入。Python 测试通过其公开入口覆盖坏包、路径穿越、迁移拦截和实际文件回滚；服务命令与 HTTP 检查在测试中替换。`npm run test:deploy` 已加入 `check:all`。部署不执行数据库迁移或修改服务凭据，配置步骤见 [deployment-cicd.md](deployment-cicd.md)。

## 账户与聊天持久化

[数据库方案](database/account-chat.md) 与 [部署迁移说明](database/account-chat-rollout.md) 说明四张新增表、任务租约、幂等及账户隔离。`server/migrations/index.js` 是迁移模块公共入口，SQL 文件是版本化输入，CLI `server/migrate.js` 负责环境变量；应用启动只校验 ledger 和 checksum，不执行 DDL。迁移不能从 HTTP 触发。

`server/community/lib/chat.js` 负责 HTTP 校验和单 worker，`chat-store.js` 负责参数化 SQL、所有者检查与短事务。模型调用在事务外，120 秒租约包含现有 90 秒请求上限，过期结果不能提交。浏览器轮询生成状态，卸载不取消任务；显式取消和软删除会阻止晚到回复。

真实 MySQL 测试通过应用 HTTP 入口覆盖账户资料白名单、用户隔离、消息幂等、重启恢复、失败重试、取消/删除、过期租约和归档 revision；DDL 测试覆盖 FK/CHECK/UNIQUE。浏览器测试覆盖刷新恢复、登出清屏、失败重试、取消和移动端 Markdown。旧无持久化 POST `/chat` 暂留作已打开旧页面的兼容接口。

## 官网内容编辑与发布

CMS 位于 `apps/cms-admin`。它在 iframe 中加载真实官网路由，按具体字段编辑中英文文案及项目链接。两个应用只通过 `shared/site-config` 的内容合同、HTTP 和浏览器消息通信。预览检查发送方窗口和 origin，草稿只进入预览窗口。官网在没有发布内容时使用随应用构建的语言包。

`server/cms/index.js` 提供独立的单实例内容服务。公开的 `GET /api/site-content` 返回文档、版本号和发布时间。`GET /api/site-content/events` 首次连接和重连时发送当前版本号。官网收到新版本就重新获取文档。发布端通过 `POST /api/site-content/publish` 接受管理员 Bearer 密钥，同时校验 CMS 的 origin、字段和基础版本。SQLite 条件更新保证并发发布只有一个成功，旧版本返回 409。SQLite 文件放在独立持久目录。社区登录、排行榜和聊天记录仍由各自模块维护。

本地开发在三个终端分别运行 `npm run dev:cms-api`、`npm run dev -- --host 127.0.0.1 --strictPort` 和 `npm run dev:cms`。编辑器位于 `http://127.0.0.1:5175/`，官网位于 `http://127.0.0.1:5173/`。本地服务首次启动会生成权限为 0600 的管理员密钥，终端只显示文件路径。浏览器只在当前编辑会话内持有输入的密钥。开发中预览聊天时另运行 `npm run dev:agent`，社区功能使用原有的社区 API。

生产构建将编辑器放入 `dist/cms/`，并生成独立入口 `server/cms/dist/start.js`。以单实例 Node 22.16+ 启动该文件，设置 `CMS_ADMIN_ORIGIN` 为编辑器的 HTTPS origin、`CMS_ADMIN_TOKEN` 为至少 24 个字符的随机密钥、`CMS_DATA_DIR` 为服务账户可写且位于网站目录之外的持久目录。默认监听 127.0.0.1:8092。生产建议同源托管官网和 /cms/，使用仓库的 Nginx 路由转发内容接口并关闭事件流缓冲。跨域放置编辑器时，需在各自构建配置中显式设置 `VITE_SITE_ORIGIN` 和 `VITE_CMS_ORIGIN`，允许对应的 iframe 嵌入，并让编辑器自己的 origin 转发内容 API。
