# Jimmy's Blog — Navfolio 主题迁移设计

**日期：** 2026-07-25  
**状态：** 待用户确认  
**站点：** https://personal-blog-8wd.pages.dev  
**模板：** [astro-navfolio](https://github.com/dodolalorc/astro-navfolio)（演示站 https://astro.navfolio.site/）

---

## 1. 背景与目标

当前仓库是一个轻量自定义 Astro 个人博客，已通过 GitHub 连接部署到 Cloudflare Pages。视觉与功能与用户期望差距较大。

**目标：**

1. 在**现有 GitHub 仓库与 Cloudflare Pages 项目**上，整站切换为 Navfolio 主题风格与结构。
2. 外观与演示站对齐：柔和纸感、仪表盘主页、卡片布局。
3. 主页右侧使用**真实 GitHub 贡献热力图**（账号 `Lhai0704`），而不是模板默认的「写作活动热力图」。
4. 保留内容模块：主页、博客、Projects、Media、About。
5. 不启用：Vibe、评论、全文搜索。
6. 删除现有示例文章，内容从空开始。

**非目标（第一版不做）：**

- 评论系统（giscus / utterances / waline）
- Pagefind 全文搜索
- Vibe 短记录时间流
- 自定义域名（继续使用 `pages.dev`，除非后续单独要求）
- 实时秒级刷新的热力图（以构建/部署时刷新为准）

---

## 2. 决策摘要

| 项 | 决定 |
|---|---|
| 迁移策略 | 方案 A：现有仓库内整站替换为 Navfolio `v1`，保留远程与 Pages 连接 |
| 站点标题 | Jimmy's Blog |
| 作者名 | Jimmy |
| GitHub | `Lhai0704`（https://github.com/Lhai0704） |
| 热力图 | GitHub 贡献热力图（替代 `BlogHeatmap`） |
| 保留页面 | Home, Blog, Projects, Media, About, RSS |
| 关闭 | Vibe, Comments, Search |
| 现有文章 | 删除示例（`welcome`、`cloudflare-pages`），博客先空 |
| 部署 | 继续 Cloudflare Pages + GitHub |

---

## 3. 架构

### 3.1 迁移方式

1. 以 `dodolalorc/astro-navfolio` 的默认发布分支（`v1`）为源码底座。
2. 替换当前项目中的应用源码与依赖（`src/`、配置文件、`package.json` 等），**保留**：
   - `.git` 与远程 `origin`
   - Cloudflare Pages 已有项目绑定
   - 本设计文档目录 `docs/superpowers/`（如存在）
3. 删除旧博客特有实现（当前自定义 dashboard CSS、旧 content schema 等），避免两套体系并存。
4. 通过 `src/config/site.toml`（及模板约定的配置入口）完成个性化，尽量少改核心组件。
5. 仅在热力图与模块裁剪处做有针对性的代码改动。

### 3.2 运行时与依赖

Navfolio 技术栈（随上游）：

- Astro 7
- Tailwind CSS 4（Vite 插件）
- 内容集合：blog / projects / media / about 等
- Bun 为上游推荐包管理器；构建脚本可能依赖 Python + FontTools 做中文字体子集

实现阶段需验证：

- 本地：`bun install` / `bun run dev` / `bun run build`
- Cloudflare Pages：安装命令、构建命令、Node/Bun 版本、字体子集依赖是否在 CI 可用；若 CI 过重，可采用「跳过或放宽字体子集」的可配置降级，保证能部署。

### 3.3 信息架构与路由

```text
/                 主页仪表盘（含 GitHub 热力图）
/blog             博客列表
/blog/[slug]      文章
/projects         项目列表
/projects/[slug]  项目详情（按模板约定）
/media            书影音
/about            关于
/rss.xml          RSS
```

顶部导航：`Home · Blog · Projects · Media · About`  
不出现：Vibe、搜索入口、评论相关 UI。

---

## 4. 站点身份与配置

在 `src/config/site.toml`（或上游等价配置）中设置：

| 字段 | 值 |
|---|---|
| 站点标题 / page title | Jimmy's Blog（及合理的 pageTitle 变体） |
| 描述 | 简短中文或中英混合自我介绍（实现时可给默认文案，后续可改） |
| site.url | `https://personal-blog-8wd.pages.dev` |
| profile.name | Jimmy |
| profile.handle | `@Lhai0704` 或 `@jimmy`（实现时统一为与 GitHub 一致：`@Lhai0704`） |
| profile.github | `https://github.com/Lhai0704` |
| theme.lang | `zh-CN`（UI 文案中文优先） |
| theme.palette | 默认沿用模板 `green-soft`（或最接近演示站的默认色） |
| comments.enabled | `false`，provider `none` |
| search.enabled | `false` |

主页文案（intro / quote / navigation / links / doing）：

- 改为 Jimmy 第一人称、简洁占位，去掉模板 demo 的 navfolio 宣传语。
- 社交链接：至少保留 GitHub、RSS；其余空 tooltip 的链接按模板规则隐藏。
- 导航卡片指向站内 `/blog`、`/projects`、`/media`、`/about` 与 GitHub。

---

## 5. 模块裁剪

### 5.1 关闭

| 模块 | 做法 |
|---|---|
| 评论 | 配置关闭；不配置 giscus 等第三方 |
| 搜索 | 配置关闭；导航不渲染搜索按钮；构建可不跑 Pagefind（若上游 build 脚本强绑定，则保留步骤但不在 UI 暴露，或精简 build 脚本） |
| Vibe | 导航移除；路由/内容可保留空集合以免破坏 schema，但不在导航与主页入口出现 |

### 5.2 保留

| 模块 | 做法 |
|---|---|
| Blog | 路由与列表保留；清空示例文章；可保留一篇极简 README 式说明或完全空列表（实现时选「空列表 + 友好空状态」） |
| Projects | 保留模块；可用 0～1 个占位项目或空状态 |
| Media | **保留**；导航可见；内容可为空或最小占位 |
| About | 保留；改写为 Jimmy 的简短关于页 |

---

## 6. GitHub 贡献热力图

### 6.1 产品定义

- **位置：** 主页原 `BlogHeatmap` 所在插槽（右侧/仪表盘 latest 区域），视觉融入 Navfolio glass-card 风格。
- **数据：** GitHub 用户 `Lhai0704` 的贡献日历（contribution calendar），而非博客发文日期。
- **刷新：** 以站点构建/部署时拉取的数据为准；每次 push 触发 Pages 构建后更新。

### 6.2 「可选 Token」是什么（给非技术读者的说明）

GitHub 限制陌生人频繁问它要数据。有两种用法：

1. **不配置 Token：** 构建时尽量用公开接口拉贡献数据。可能成功，也可能因为频率限制失败。
2. **配置 Token（推荐）：** 在 Cloudflare Pages 的环境变量里放一个只读的 GitHub 访问令牌（Personal Access Token）。构建时带上它去拉数据，更稳定，不容易被限流。  
   - 不需要写仓库的权限，一般只要能读公开用户数据即可。  
   - Token 只放在 Cloudflare 后台或本地 `.env`，**不要写进 git 仓库**。

第一版：**两种都能跑**；有 Token 更稳，没有 Token 也要尽量显示，失败时用友好占位而不是整站挂掉。

### 6.3 技术设计

1. 新增组件（名称可定为 `GitHubHeatmap.astro` 或 `ContributionHeatmap.astro`），替换主页对 `BlogHeatmap` 的引用。
2. 数据获取模块（如 `src/utils/github-contributions.ts`）：
   - 优先：GitHub GraphQL API  
     `user(login: "Lhai0704") { contributionsCollection { contributionCalendar { ... } } }`
   - 请求头：若存在 `GITHUB_TOKEN` / `GH_TOKEN` 环境变量则附带 `Authorization: Bearer ...`
   - 解析为按周的格子数组：`date`、`count`、`level`（0–4）
3. UI：
   - 统计行可显示：近一年贡献数、活跃天数等（以 API 字段为准）
   - 格子颜色与当前主题色协调（不必 1:1 抄 GitHub 绿，但层级清晰）
   - 悬停显示日期与贡献数
   - 卡片标题/文案标明 GitHub 活动，并链到 `https://github.com/Lhai0704`
4. 失败降级：
   - 构建不因热力图失败而中断（catch 后返回空数据 + 占位文案，例如「暂时无法加载贡献数据」）
   - 日志中打印简要原因，便于排查
5. 配置：
   - 在 site 配置或常量中固定 `githubLogin = "Lhai0704"`（或从 profile.github URL 解析）
   - 可选 `heatmapWeeks` / 使用 API 默认一年视图

### 6.4 不采用的方案

- 纯第三方图片热链（如不稳定的公开 chart CDN）作为**唯一**数据源（可作为额外 fallback，但不作为主路径）
- 运行时浏览器直连 GraphQL 且无任何保护（CORS/限流/暴露风险更差）
- 第一版同时维护写作热力图与 GitHub 热力图双卡片（避免主页拥挤；写作热力图移除）

---

## 7. 内容策略

| 内容 | 处理 |
|---|---|
| `src/content/blog/*` 旧示例 | 删除 |
| 模板自带 demo 博客/手册 | 删除或移出生产内容，避免站点变成「模板说明书」 |
| Projects / Media | 清空 demo 或改为 0 条目空状态；若 schema 要求至少一篇，则放 1 篇明显占位并标 draft 或简短说明 |
| About | 简短中文自我介绍 + GitHub 链接 |
| 图片 / logo / avatar | 使用模板默认资源或简单占位；profile.avatar 可先用默认图，后续用户可换 |

写作流程（部署后）：用户在 `src/content/blog/` 新增 Markdown/MDX，push 后 Pages 自动构建。

---

## 8. 部署与运维

### 8.1 Cloudflare Pages

- 继续连接同一 GitHub 仓库与 `main` 分支。
- 更新构建配置（以实际上游 `package.json` 为准），例如：
  - Install：`bun install` 或经验证的 npm 等价方案
  - Build：`bun run build`（或裁剪后的 build）
  - Output：`dist`
- 环境变量：
  - `SITE_URL=https://personal-blog-8wd.pages.dev`（若模板需要）
  - 可选：`GITHUB_TOKEN`（只读，用于热力图）
- `astro.config` / 站点配置中的 `site` 设为上述 URL。

### 8.2 本地开发

```text
安装依赖 → 配置可选 .env（GITHUB_TOKEN）→ bun run dev → 预览主页热力图与各路由
bun run build 验证生产构建
```

### 8.3 文档

更新根目录 `README.md` / `DEPLOY.md`：

- 如何写文章、加项目、改 Media
- 如何在 Cloudflare 配置 `GITHUB_TOKEN`
- 常用命令

---

## 9. 风险与缓解

| 风险 | 缓解 |
|---|---|
| Cloudflare 构建不支持 Bun/Python 字体子集 | 实现时优先验证 Pages 构建；必要时改 install/build 或放宽字体步骤 |
| GitHub API 限流导致热力图为空 | 可选 Token；失败降级占位；不阻断构建 |
| 上游模板模块耦合紧（Vibe/Search 难关） | 配置 + 导航隐藏优先；必要时最小补丁路由 |
| 大替换导致 git diff 巨大 | 单次迁移提交或清晰分提交；保留远程历史 |
| 用户期望「和 GitHub 网站像素级一致」 | 风格对齐 Navfolio 卡片，数据语义对齐 GitHub 贡献 |

---

## 10. 验收标准

1. 打开 `https://personal-blog-8wd.pages.dev`（或本地 preview）呈现 Navfolio 风格主页，而非旧绿白简易仪表盘。
2. 导航含 Home / Blog / Projects / Media / About；无 Vibe、无搜索入口、文章页无评论区。
3. 主页热力图展示 `Lhai0704` 的 GitHub 贡献格子（在 API 可用时）；无 Token 时若公开拉取成功也应显示。
4. 站点标题与资料显示 Jimmy's Blog / Jimmy。
5. 博客列表示例文章已清除。
6. `build` 成功；推送到 GitHub 后 Pages 可部署。
7. 关闭项不会在正常浏览路径中出现。

---

## 11. 实现顺序（概要）

1. 备份/确认远程与分支；引入 Navfolio 源码替换工程。
2. 安装依赖，打通本地 dev/build。
3. 配置 `site.toml` 身份与导航；关评论/搜索；去 Vibe 入口；保留 Media。
4. 清空示例内容，写 About 与空状态。
5. 实现 GitHub 热力图并替换主页组件。
6. 调整 Cloudflare 构建与环境变量说明。
7. 本地验收 → 提交 → 推送 → 线上验收。

详细步骤在用户确认本设计后，由 implementation plan 展开。
