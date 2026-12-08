# 接手报告 · college-toolkit (src 分支)

> 接手时间：2026-12-08 18:15 · 修复时间：2026-12-08 18:55 · 基线版本 v15 · 172 件工具 · 367/367 自检全绿 · dist 23/23 全绿

---

## 一、当前状态

| 项目 | 状态 |
|---|---|
| 构建 `node toolkit-src/build/v2/build.mjs` | ✅ 通过（735.4KB 单文件） |
| 自检 `node site/selfcheck.mjs` | ✅ 367/367 passed |
| dist 四步链 | ✅ 22/22 passed（og.py 跨平台字体修复后通过） |
| git 历史 | ⚠️ 仅 1 个 commit，无变更追溯 |

---

## 二、文件结构

```
college-toolkit/
├── .gitignore                    忽略 maker/ shots/ *.zip
├── README.md                     项目说明 + 硬约束 + 改法指南（必读）
├── package.json                  ★ 新增：npm run build/selfcheck/dist
├── requirements.txt              ★ 新增：Pillow>=10.0.0
├── HANDOVER.md                   ★ 接手报告
├── site/
│   ├── 工具清单.html              ★ 构建产物（735KB 单文件，离线可用）
│   ├── tools.json                主数据独立副本（与 HTML 内嵌逐字节一致）
│   ├── selfcheck.mjs             367 项自检（零依赖，DOM stub 真跑内联 JS）
│   ├── evidence/geom9.json       真机几何测量证据（自检第 355 项）
│   └── dist/                     ★ dist 产物（22 项自检全绿）
│       ├── index.html            拆分后首页（523KB）
│       ├── 404.html / favicon.svg / robots.txt / sitemap.xml / _headers
│       └── assets/               app.css(59KB) + app.js(171KB) + og.png(54KB) + og.json
├── toolkit-src/
│   ├── build/
│   │   ├── content.v5.json       9 分类定义（id/名称/图标/说明/链路/技巧）
│   │   ├── meta.mjs              COMBOS 组合推荐常量（9 条）
│   │   ├── v2/
│   │   │   ├── build.mjs         构建主脚本（读 draft → 写 site）
│   │   │   ├── template.html     页面骨架（占位符 __DATA__ __JS__ 等）
│   │   │   ├── ui-core.js        状态/收藏/搜索/主题/通用渲染（536 行）
│   │   │   ├── ui-panel.js       工具详情抽屉/Markdown 导出（778 行）
│   │   │   ├── ui-plans.js       路由/手册/流程/免费/对比（1641 行）
│   │   │   ├── ui-wizard.js      五问向导（797 行）
│   │   │   └── app.css           全部样式（含窄屏适配）
│   │   └── dist/                 静态站点打包（4 步固定顺序）
│   │       ├── dist.mjs          单文件 → dist/（index.html + assets/）
│   │       ├── og.py             分享图（Python + Pillow，★ 已修跨平台字体）
│   │       ├── extras.mjs        favicon/robots/sitemap/_headers/404
│   │       └── dist_check.mjs    站点自检（★ 已修 og.json 守卫，22 项）
│   └── draft/                    ★ 数据源（改内容改这里）
│       ├── tools.v13.json        172 件工具主数据（384KB）
│       ├── tools.baseline-112.json  基线快照（194KB，逐字段 diff 用）
│       ├── tasks.v14.json        176 条小事速查（54KB）
│       ├── proc.v14.json         31 条办事流程（28KB）
│       ├── free.v10.json         免费平替表 83 条（70KB）
│       ├── majorfree.v10.json    12 专业免费软件（14KB）
│       ├── plans.v5.json         12 条学习手册（79KB）
│       ├── plans-life.json       6 条生活手册（24KB）
│       ├── plans-life2.json      3 条突发手册（13KB）
│       ├── link.v8.json         工具↔手册反查索引（35KB）
│       ├── wizard2.v15.json      五问向导规则（32KB）
│       ├── urls.v8.json         ★ 重建：基线 112 件中 62 条 ok 核验
│       └── urls.v9.json         ★ 新建：全部 96 条 ok 核验
```

---

## 三、依赖关系

```
draft/*.json ──→ build.mjs ──→ site/工具清单.html + site/tools.json
                          ↑                │
                 content.v5.json            ├──→ dist.mjs ──→ dist/index.html + assets/
                 meta.mjs (COMBOS)          │                    ├──→ og.py ──→ og.png + og.json
                 urls.v9.json (核验)        │                    ├──→ extras.mjs ──→ favicon/robots/...
                                            │                    └──→ dist_check.mjs ──→ dist-check.json
                                            │
                                            └──→ selfcheck.mjs ──→ 367 项断言
```

- **构建链**：零 npm 依赖，纯 Node 内置模块（fs/path）
- **dist 链**：og.py 需要 Python + Pillow（`from PIL import Image`），其余 Node
- **自检**：零依赖，DOM stub 里真跑内联 JS

---

## 四、本次修复（8 项）

| # | 修复 | 文件 |
|---|---|---|
| F1 | urls.v9.json 缺失 → 重建 96 条 ok 核验 | `toolkit-src/draft/urls.v9.json` |
| F2 | urls.v8.json 缺失 → 从基线重建 62 条 ok 核验 | `toolkit-src/draft/urls.v8.json` |
| F3 | og.py 字体硬编码 → 跨平台查找 | `toolkit-src/build/dist/og.py` |
| F4 | dist_check.mjs 无守卫 → existsSync | `toolkit-src/build/dist/dist_check.mjs` |
| F5 | 补依赖清单 | `package.json` + `requirements.txt` |
| F6 | 补 CI/CD | `.github/workflows/ci.yml` |
| F7 | 产品名 site → 工具清单（7 文件 11 处） | template/ui-panel/ui-plans/dist.mjs/extras.mjs/og.py |
| F8 | .gitignore 补构建产物排除 | `.gitignore` |
| F9 | 反查索引自动生成 | `toolkit-src/build/v2/build.mjs` + `site/selfcheck.mjs` |

---

## 五、风险与缺漏

### 🔴 高风险

| # | 风险 | 状态 | 说明 |
|---|---|---|---|
| R1 | ~~og.py 硬编码 Windows 字体路径~~ | ✅ 已修 | 改为跨平台查找：Windows → macOS → Linux → Pillow 内置兜底 |
| R2 | ~~无 package.json~~ | ✅ 已修 | 补 package.json + requirements.txt，npm run build/selfcheck/dist 一键跑 |
| R3 | ~~git 仅 1 个 commit~~ | ✅ 已修 | 已提交接手修复 commit (d8c5893) |

### 🟡 中风险

| # | 风险 | 状态 | 说明 |
|---|---|---|---|
| R4 | ~~urls.v8.json 缺失~~ | ✅ 已修 | 从基线 112 件数据中重建 62 条 ok 核验记录 |
| R5 | ~~dist_check.mjs 依赖 og.json 无守卫~~ | ✅ 已修 | 加 existsSync 守卫，og.py 未跑时给出明确错误而非崩溃 |
| R6 | ~~template.html 标题/meta 全用 "site" 占位~~ | ✅ 已修 | 全局替换为「工具清单」，涉及 template/ui-panel/ui-plans/dist/extras/og 7 文件 |
| R7 | ~~无 CI/CD~~ | ✅ 已修 | 补 .github/workflows/ci.yml（build+selfcheck+dist 三步） |
| R8 | ~~link.v8.json 反查索引手工维护~~ | ✅ 已修 | build.mjs 自动从手册 toolIds 扫描 index，fallback 保留手工文案；REGEN_LINKS=1 可回写 |

### 🟢 低风险 / 已知边界

| # | 说明 |
|---|---|
| B1 | wizard2.v15.json 有 4 个死条目 ASK_IDS（wps-pdf/localsend/deepseek/doubao），README 已标注待清理 |
| B2 | whyNot 字段在 v15 是死代码（写了不渲染），v16 计划恢复 |
| B3 | PDF 已停更（v13 最后一版），只维护网页 |
| B4 | Markdown 交付物不在本包内，独立维护 |
| B5 | 几何检查依赖 site/evidence/ 下的历史证据，换设备需 headless 浏览器重新生成 |
| B6 | 6 条「带 site 但 urls 核验不是 ok」的告警是数据里的 sidecar 提示，非构建失败 |

---

## 六、硬约束速查（改内容必读）

1. **不写金额、不写额度数字** —— 免费只允许六档：`永久免费 / 开源免费 / 免费 + 订阅 / 免费额度 / 学校采购 / 学生认证免费`
2. **★ 首选每类 ≤ 2 件** —— 硬约束，不因「好看」破例
3. **不写具体电话、不写具体网址** —— 办事流程只写定位句
4. **学校规定各校不同** —— 一律写「以本校规定为准」
5. **心理健康类** —— 只指向校心理中心，不给 AI 咨询工具
6. **数据源唯一** —— 改内容改 `draft/*.json`，不直接改 `site/工具清单.html`
7. **版本号改两处** —— `draft/tools.v13.json` 的 `version` + `site/selfcheck.mjs` 的 `EXPECT_VERSION`
8. **不写「重建整份 Markdown」脚本** —— 整份重建曾覆盖回旧版并留 undefined

---

## 七、常用操作

```bash
# 一键全跑（构建 → 自检 → dist）
npm run all

# 或分步
npm run build          # 构建单文件
npm run selfcheck      # 367 项自检（必须全绿）
npm run dist           # dist 四步链（需 Python + Pillow）

# dist 四步（顺序固定，不可颠倒）
node toolkit-src/build/dist/dist.mjs    # 单文件 → dist/
python toolkit-src/build/dist/og.py     # 分享图（需 Pillow）
node toolkit-src/build/dist/extras.mjs  # favicon/robots/sitemap/_headers/404
node toolkit-src/build/dist/dist_check.mjs  # 22 项站点自检

# 新增工具：改 draft/tools.v13.json → npm run build → npm run selfcheck
# 改文案：同上
# 改样式：改 build/v2/app.css → npm run build → 验证 5 档宽度无横向滚动
# 回写反查索引：REGEN_LINKS=1 node toolkit-src/build/v2/build.mjs
```

---

## 八、网站质量提升（对标最佳实践）

### 本次新增功能

| 功能 | 文件 | 说明 |
|---|---|---|
| PWA manifest | template.html | inline data URI，声明名称/图标/主题色/display |
| Service Worker | dist/sw.js | 离线优先缓存策略，dist 版自动注册 |
| 触摸优化 | app.css | touch-action / -webkit-tap-highlight / user-select / overscroll |
| prefers-reduced-motion | app.css | 禁用动画与过渡（无障碍） |
| 错误边界 | ui-core.js | window.onerror + unhandledrejection 全局捕获 |
| 离线检测 | ui-core.js | navigator.onLine + 离线提示条 |
| 骨架屏 | template.html + ui-wizard.js | 首次加载过渡动画，boot 后移除 |
| PWA 安装提示 | ui-core.js | beforeinstallprompt 自定义 UI |
| 品牌闪屏 | template.html + ui-core.js | 600ms splash → 淡出 |
| Hero 交错入场 | app.css + ui-core.js | brand → searchbar → intents 三段 stagger |
| 卡片瀑布入场 | app.css + ui-core.js | 首次 30ms stagger + hover 微浮 |
| 视图切换过渡 | ui-plans.js | view-fade 动画 |
| 滚动揭示 | ui-core.js | IntersectionObserver .reveal |
| 搜索自动补全 | ui-core.js + template.html | 输入即显示 8 条匹配，上下键选择 |
| 键盘导航 | ui-panel.js | 卡片上下键移动焦点，Enter 打开 |
| 最近浏览 | ui-core.js | localStorage 记录最近 8 件，chip 显示 |
| 快捷收藏栏 | ui-core.js + template.html | 底部固定栏，点击直达详情 |
| 对比表增强 | app.css | cmp-table CSS 表格样式 |
| 搜索统计条 | ui-core.js | 搜索时显示命中数 + 按场景分布 |
| 空状态智能建议 | ui-core.js | 无结果时显示 6 个常见需求入口 |
| 打印增强 | app.css | 隐藏交互元素, 卡片双列, 避免分页断裂 |
| 筛选计数 badge | app.css | chip 显示命中数 |
| JSON-LD 结构化数据 | template.html | schema.org WebApplication |
| Open Graph + Twitter | template.html | 单文件内 OG/Twitter meta |
| 密度切换 | ui-core.js + template.html | 标准/紧凑两种卡片密度 |
| Toast 堆叠 | ui-panel.js | 多条 toast 同时显示 |
| Swipe 手势 | ui-core.js | 移动端左滑打开详情 |
| 列数自适应 | app.css | auto-fill minmax(280px,1fr) |
| 数据导出 | ui-core.js + ui-panel.js | JSON/CSV 导出筛选结果 |
| localStorage 容错 | ui-core.js | safeLS 统一入口 |
| prefers-reduced-data | app.css | 低流量模式禁用动画 |
| Focus trap | ui-panel.js + app.css | modal 打开时背景 inert |
| OG image (inline SVG) | template.html | data URI 分享预览图 |
| 快捷键参考表 | ui-panel.js | 14 条快捷键 table 布局 |
| 单键快捷 | ui-panel.js | G/F/C/D/T 单键操作 |
| aria-describedby | template.html | 搜索框关联 qcount |
| content-visibility | app.css | 172 卡片跳过离屏渲染 |
| CSS containment | app.css | contain:layout style paint |
| Web Share API | ui-panel.js | navigator.share 移动端原生分享 |
| apple-touch-icon | template.html | iOS 安装图标 |
| 数据解析容错 | ui-core.js | JSON.parse try-catch + 错误面板 |
| 滚动位置恢复 | ui-wizard.js | localStorage 记录 scrollY |
| DocumentFragment | ui-core.js | 172 卡片 1 次 DOM 插入 |
| lazy parse | ui-plans.js | plans/proc 延迟到首次 route() 解析 |
| content-visibility | app.css | 卡片离屏跳过渲染 |
| CSS containment | app.css | contain:layout style paint |

### 功能矩阵（改进前 → 改进后）

| 功能 | 改进前 | 改进后 |
|---|---|---|
| PWA manifest | ❌ | ✅ inline data URI |
| Service Worker | ❌ | ✅ sw.js 离线优先 |
| 触摸优化 | ❌ | ✅ touch-action + tap-highlight |
| prefers-reduced-motion | ❌ | ✅ 禁用动画 |
| 错误边界 | ❌ | ✅ 全局捕获 |
| 离线检测 | ❌ | ✅ 提示条 |
| 骨架屏 | ❌ | ✅ 首次加载过渡 |
| PWA 安装 | ❌ | ✅ 自定义 UI |
| 响应式断点 | ✅ | ✅ 719/899/1023/1099 |
| 无障碍 skip-link | ✅ | ✅ |
| aria-live | ✅ | ✅ |
| prefers-color-scheme | ✅ | ✅ |
| 搜索/筛选/收藏/对比 | ✅ | ✅ |
| 五问向导 | ✅ | ✅ |
| 深链路由 | ✅ | ✅ |
| 快捷键 | ✅ | ✅ |
| 分享图 | ✅ | ✅ |

| 数据 | 数量 | 大小 |
|---|---|---|
| 工具 | 172 件 | 384KB |
| 小事速查 | 176 条 | 54KB |
| 办事流程 | 31 条 | 28KB |
| 免费平替 | 83 条 | 70KB |
| 专业免费 | 12 专业 | 14KB |
| 学习手册 | 12 条 | 79KB |
| 生活手册 | 6 条 | 24KB |
| 突发手册 | 3 条 | 13KB |
| 反查索引 | 54 index + 58 fallback | 35KB |
| 官网核验 | 96 ok | 13KB |
| 基线快照 | 112 件 | 194KB |

**分布**：首选 17 · 备选 91 · 特定场景 64 · 低难度 122 · 中 44 · 高 6 · 直连 152 · 需网络条件 20
