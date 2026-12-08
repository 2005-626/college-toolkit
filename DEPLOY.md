# 部署说明：dist/ 静态站

把这份清单挂到静态托管上，30 秒能跑起来。**不需要账号也能先看**：直接本地预览。

## 目录里有什么

| 文件 | 说明 | 缓存 |
|---|---|---|
| `index.html` | 应用主页（数据内嵌，首屏无需额外请求） | 不缓存 |
| `assets/app.css` | 全部样式（含深色模式） | 1 年 immutable |
| `assets/app.js` | 全部交互逻辑 | 1 年 immutable |
| `assets/og.png` | 分享预览图 1200×630 | 1 年 immutable |
| `favicon.svg` | 站点图标 | 7 天 |
| `404.html` | 同风格 404，引导回首页 | 不缓存 |
| `robots.txt` / `sitemap.xml` | 收录用，单页只列 `/` | 1 小时 |
| `_headers` | Cloudflare Pages / Netlify 的缓存与安全头 | — |

数据（112 件工具 + 21 条手册 + 12 个专业包）内嵌在 `index.html` 的三个 JSON 块里，所以断网可用、没有跨域请求、也没有首屏闪烁。CSS/JS 拆成外部文件只是为了让浏览器缓存它们。

## 三条路线

### 1. 本地预览（没有账号就先走这条）

```bash
cd dist
python -m http.server 8080
# 打开 http://127.0.0.1:8080/
```

```bash
# 或者用 Node
npx serve dist -l 8080
```

注意：必须起 HTTP 服务，**不要双击 `dist/index.html`**（`file://` 下外链 CSS/JS 会被部分浏览器拦，接口也不一致）。要双击离线用，请用同目录的单文件版 `大学生工具清单/工具清单.html`。

### 2. Cloudflare Pages（免费额度够用，支持 `_headers`）

```bash
npm i -D wrangler
npx wrangler login          # 只需一次，会开浏览器授权
npx wrangler pages deploy dist --project-name college-toolkit
```

首次部署会分配 `<project>.pages.dev` 域名；之后在面板里绑自己的域名。`_headers` 会被自动读取，`/assets/*` 走一年 immutable。

### 3. Vercel（拖拽也行）

```bash
npm i -g vercel
vercel deploy --prod dist
```

不想装命令行：把 `dist` 文件夹整个拖到 https://vercel.com/new 的上传区，Framework 选 **Other**，Build Command 留空，Output Directory 填 `.`。

Vercel 不读 `_headers`；那里的缓存策略在 `vercel.json` 里写（本项目未附，需要时按 `assets/*` 长缓存、`index.html` 不缓存两条规则加就行）。

## 换成你自己的域名

当前生成时用的是占位域名 `https://toolkit.example.com`（出现在 `canonical`、`og:url`、`og:image`、`sitemap.xml`、`robots.txt`）。部署前重生成一次：

```bash
SITE_URL=https://你的域名 node .tmp/toolkit/build/dist/dist.mjs
SITE_URL=https://你的域名 node .tmp/toolkit/build/dist/extras.mjs
```

已经生成好了也可以事后替换：

```bash
grep -rl 'toolkit.example.com' dist | xargs sed -i 's|https://toolkit.example.com|https://你的域名|g'
```

## 改了内容怎么更新

```bash
node .tmp/toolkit/build/v2/build.mjs      # 单文件版：大学生工具清单/工具清单.html + tools.json
node .tmp/toolkit/build/dist/dist.mjs     # 拆出 dist/index.html + assets
node .tmp/toolkit/build/dist/extras.mjs   # 404 / robots / sitemap / _headers / favicon
node .tmp/toolkit/build/dist/dist_check.mjs  # 一致性自检
python .tmp/toolkit/build/dist/og.py      # og.png（只有换文案时才需要重跑）
```

`dist/index.html` 的 body 与单文件版逐字节相同（只换了 CSS/JS 的加载方式），`dist_check.mjs` 会校验这一点；不一致会直接 fail。

## 验证表

### 静态一致性（`node .tmp/toolkit/build/dist/dist_check.mjs` → 18/18 passed）

| 检查项 | 结果 |
|---|---|
| `assets/app.css` 与单文件版内联 CSS 逐字节相同 | 通过（42,820 B） |
| `assets/app.js` 与单文件版内联 JS 逐字节相同 | 通过（91,739 B） |
| 三个数据块 `#data` / `#meta` / `#plans` 与单文件版逐字节相同 | 通过 |
| 无内联 `<style>`；外链样式表与脚本就位 | 通过 |
| canonical / og:* / twitter:* / icon 齐全；除 canonical 外无外部引用 | 通过 |
| `index.html` 引用的本地资源全部存在 | 通过 |
| `404.html` 同风格、引 favicon、有回首页链接 | 通过（1,404 B） |
| `robots.txt` 含 Sitemap；`sitemap.xml` 只列 `/` | 通过 |
| `_headers`：`/assets/*` 一年 immutable、`/index.html` 不缓存 | 通过 |
| `og.png` 为 1200×630 PNG | 通过（55,292 B） |
| `favicon.svg` 合法 | 通过（572 B） |

### 浏览器实测（1440 / 560 两档，与单文件版对照）

| 档位 | 版本 | clientWidth / scrollWidth | 卡片数 | 搜索「知网」 | 抽屉 | body 背景 |
|---|---|---|---|---|---|---|
| 1440 | `dist/index.html` | 1426 / 1426（无横溢出） | 112 | 命中 4 / 112 件 | 打开 → Esc 关闭 | `rgb(250, 247, 240)` |
| 560 | `dist/index.html` | 546 / 546（无横溢出） | 112 | 命中 4 / 112 件 | 打开 → Esc 关闭 | `rgb(250, 247, 240)` |
| 1440 | 单文件版 | 1426 / 1426 | 112 | 命中 4 / 112 件 | 打开 → Esc 关闭 | `rgb(250, 247, 240)` |
| 560 | 单文件版 | 546 / 546 | 112 | 命中 4 / 112 件 | 打开 → Esc 关闭 | `rgb(250, 247, 240)` |

四档全部 `data-ready=1`、`styleSheets=1`、Esc 后卡片恢复到 112；dist 与单文件版每个读数逐项相同。

同源资源实测（HTTP，`node fetch`）：`/` 与 `/index.html` 200 `text/html` 299,988 B；`/assets/app.css` 200 `text/css` 42,820 B；`/assets/app.js` 200 `application/javascript` 91,739 B；`/assets/og.png` 200 55,292 B；`/favicon.svg` 200 572 B；`/robots.txt` 200 73 B；`/sitemap.xml` 200 236 B；`/404.html` 200 1,404 B。`/no-such-page` 返回 **404** 且响应体就是 1,404 B 的自定义 404 页 —— 没有一条资源请求落到 404。

### 怎么复跑浏览器实测

```bash
node .tmp/shots/server2.mjs            # 本地服务：/ 指向 dist，/single.html 指向单文件版
# 浏览器打开 http://127.0.0.1:8793/harness2.html
# harness2 会依次把 dist 与单文件版放进 1440 与 560 宽的 iframe，测卡片数、搜索、抽屉、横溢出
# 结果写到 .tmp/shots/report2.json
```

## 与单文件版的关系

- 单文件版 `大学生工具清单/工具清单.html` 照旧可用：双击打开、断网可用、发给同学不用带文件夹。这一版**没有改动**。
- `dist/` 是从它派生的同一份东西，只是把 CSS/JS 拆出去以便托管缓存。两份的内容永远一致，靠 `dist_check.mjs` 兜底。
- 不要手改 `dist/` 里的文件：下次重建会被覆盖。改源头（数据 / `template.html` / `app.css` / `ui-*.js`）再跑上面的命令。

## 没有做的事

- 没有自动部署、没有注册任何账号、没有绑定域名——上面三条路线都要你自己执行一次授权。
- 没有加分析脚本、没有加第三方字体或 CDN，保持零外部请求。
- 没有做 SPA 路由重写：站内路由全走 `#/...`，静态托管不需要 rewrite 规则。

---

生成时间：2026-12-06 · 数据版本 v7（112 件）· 构建脚本 `.tmp/toolkit/build/dist/`