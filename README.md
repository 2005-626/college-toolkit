# 大学生工具清单 · 源码包

一个**单文件离线网页 + 数据源 + 构建链**的大学生工具决策工具。当前版本 **v15**，含 172 件工具、176 条「小事速查」、31 条校园办事流程。

- 线上预览：https://2005-626.github.io/college-toolkit/
- 产物：`site/工具清单.html`（单文件，748KB，双击即用，断网可用）

---

## 一、这个项目的定位（改之前先读）

它**不是排行榜**，是**决策器**。每件工具必须回答三个问题：

1. 替学生做什么（具体动作，不是「提高效率」这种空话）
2. 同类里为什么选它、不选别人
3. 免费到什么程度（六档口径，见下）

判据：学生打开 30 秒内，能不能拿到「属于我的那 20 件」。加工具不是目标，帮学生少走弯路才是。

---

## 二、目录地图

```
toolkit-src/
  build/
    v2/
      build.mjs        构建主脚本：读 draft 数据 → 生成 site/工具清单.html 与 site/tools.json
      template.html    页面骨架（含各类 <script id="..."> 数据占位）
      ui-core.js       核心：状态、收藏、搜索、主题、通用渲染
      ui-panel.js      工具详情抽屉、Markdown 导出
      ui-plans.js      路由、作战手册、办事流程、免费平替、对比
      ui-wizard.js     五问向导（→ 20 件分层清单）
      app.css          全部样式（含窄屏适配）
    content.v5.json    9 个分类的 id/名称/图标/说明
    meta.mjs           组合常量（COMBOS）
    dist/              把单文件拆成静态站（可选，发布用）
      dist.mjs → og.py → extras.mjs → dist_check.mjs   ← 顺序固定，不可颠倒
  draft/               ★ 数据源，改内容改这里
    tools.v13.json     172 件工具（主数据）
    tasks.v14.json     176 条小事速查
    proc.v14.json      31 条校园办事流程
    free.v10.json      免费平替表（83 条）
    majorfree.v10.json 各专业免费软件（12 专业）
    plans.v5.json      12 条学习作战手册
    plans-life.json    6 条生活手册
    plans-life2.json   3 条突发状况手册
    link.v8.json       工具 ↔ 手册反查索引
    wizard2.v15.json   五问向导规则（候选池、禁词、补位口径）
    tools.baseline-112.json  基线快照（用于逐件 diff，防止误改历史条目）
site/                 产物与自检
  工具清单.html        ★ 构建产物，别手改（会被下次构建覆盖）
  tools.json           主数据的独立副本（给外部程序读）
  selfcheck.mjs        367 项自检（零依赖，DOM stub 里真跑内联 JS）
  evidence/geom9.json  真机几何测量证据（自检第 355 项用）
```

---

## 三、跑起来

需要 Node 18+（本项目在 Node 24 上验证）。

```bash
cd 大学生工具清单-源码包

# 1) 构建（读 draft → 写 site）
node toolkit-src/build/v2/build.mjs

# 2) 自检（367 项，必须全绿）
node site/selfcheck.mjs
```

正常输出：

```
selfcheck: 367/367 passed; 0 failed; bytes ~730KB
```

构建时会打 6 条 `xxx: 带 site 但 urls 核验不是 ok` 的告警——这是数据里的官网核验 sidecar 提示（那 6 件的 URL 未被标为 ok），**不是构建失败**，可以忽略。

### 可选：生成静态站点包

```bash
node toolkit-src/build/dist/dist.mjs      # 单文件 → dist/（index.html + assets/）
python toolkit-src/build/dist/og.py       # 分享图（需要 Python + Pillow）
node toolkit-src/build/dist/extras.mjs    # favicon / robots / sitemap / _headers / 404
node toolkit-src/build/dist/dist_check.mjs # 站点自检
```

⚠️ 顺序不能换：`dist.mjs` 会重建 `dist/assets/`，必须在 `og.py` 之前跑，否则分享图被覆盖。

---

## 四、硬约束（改内容必须遵守）

1. **不写金额、不写额度数字**。理由：价格几个月就过时，写死必然变错。免费只允许六档口径：
   `永久免费 / 开源免费 / 免费 + 订阅 / 免费额度 / 学校采购 / 学生认证免费`
2. **★ 首选每类 ≤ 2 件**。这是硬约束，不要为了「好看」给某类塞三个 ★。
3. **不写具体电话、不写具体网址**（办事流程章只写定位句，如「学校官网首页下方」）。
4. **学校规定各校不同**，一律写「以本校规定为准」，不许写成全国统一。
5. **心理健康类**只指向校心理中心，不给 AI 咨询工具。
6. **数据源唯一**：改内容改 `toolkit-src/draft/*.json`，不要直接改 `site/工具清单.html` 或 `site/tools.json`（会被构建覆盖）。
7. **版本号要改两处**：`draft/tools.v13.json` 的 `version` 字段 + `site/selfcheck.mjs` 里的 `EXPECT_VERSION` 常量。后者故意手动维护，不参与自洽推导——否则版本号写错也全绿。
8. **不要写「重建整份 Markdown」的脚本**。本包不含 Markdown 交付物；若外部需要，只能定点替换，整份重建曾把内容覆盖回旧版并留下 `undefined`。

---

## 五、常见改法

| 你想做的事 | 改哪里 | 配套要做的 |
|---|---|---|
| 新增一件工具 | `draft/tools.v13.json` 的 `items` 数组 | 补 `free` 六档之一、`level`（首选/备选/特定场景）、`pitfalls`；跑自检 |
| 改某件工具的文案 | 同上，定位到该 `id` | 跑自检 |
| 加一条小事速查 | `draft/tasks.v14.json` | `toolIds` 必须是已存在的工具 id；`steps` ≤ 40 字 |
| 加一条办事流程 | `draft/proc.v14.json` | 四要素（什么时候办/找谁办/带什么/坑）缺一不可 |
| 改五问向导规则 | `draft/wizard2.v15.json` | 注意 `mustSlots`/`reslotOrder` 的补位口径（见下） |
| 改分类名/图标 | `build/content.v5.json` | 与 `tools` 里的 `category` 值对应 |
| 改样式 | `build/v2/app.css` | 改完必须验证窄屏：390 / 560 / 800 / 1024 / 1440 五档下 `scrollWidth === clientWidth` |

### 五问向导的补位规则（容易被改坏）

必装 6 件对应 6 个职能槽：`ai → study → notes → research → time → files`。

某一个槽在当前设备/专业下没有合适工具时，**允许换一个没用过的槽，但禁止冒充那一格**：

- 补位件的 `category` 必须写它**真实的类别**（不许改写成被顶替的槽）
- 补位件带「补位」角标，并在段底说明「{被顶槽}这一类在你这台设备上暂时没有合适的，改用{实际职能}补上」
- 换槽顺序固定：`slides → collab → campus`

违反这条会退化成「拿白板工具冒充文献管理」这类可解释性事故。

---

## 六、自检在测什么（367 项）

大致分几类，改完内容后看失败项名字就知道问题在哪：

- **数据自洽**：各类件数、★ 每类 ≤2、免费六档无裸「免费」、金额/额度数字 0 处
- **交叉引用**：`toolIds` 全部存在、手册步骤引用的工具存在、反查索引 `stepTitle` 非空
- **真实运行**：DOM stub 里执行内联 `app.js`，验证搜索、筛选、收藏、路由、向导出 20 件、分享视图、深链
- **文案纪律**：禁用词、专业语境禁词（文科组不许出现「实验/仿真/推导」）、`why` 字数上限
- **几何**：内置证据 `site/evidence/geom9.json` 校验 5 档宽度无横向滚动

⚠️ **写新断言时不要用被测代码自己的常量做基准**。这个项目踩过两次：用页面自己的 `PROF_BANNED` 去验页面输出，把常量清空反而全绿。断言必须自带独立期望表。

---

## 七、已知边界（不是 bug，是取舍）

1. **PDF 已停止更新**，最后一版是 v13（104 页）。现在只维护网页。
2. **Markdown 交付物不在本包内**（它是另一条线，与前端数据同源但独立维护）。
3. `wizard2.v15.json` 的 `ASK_IDS` 里有 4 个 id（`wps-pdf / localsend / deepseek / doubao`）在当前规则下从不被选中——属于待清理的死条目，清掉不影响行为。
4. `whyNot` 字段在 v15 是死代码（写了不渲染），v16 计划恢复。
5. 需要浏览器才能复现的检查（几何、截图）依赖 `site/evidence/` 下的历史证据文件；换设备重新生成需要 headless 浏览器。

---

## 八、发布

线上站是 GitHub Pages，仓库 `2005-626/college-toolkit`（只放 `dist/` 产物）。
源码改动后要重新发布，依次跑第三节的 dist 四步，再把 `dist/` 推到那个仓库。

---

## 九、给接手 AI 的建议

1. **先跑一遍 `node site/selfcheck.mjs`**，确认基线 367/367，再动任何文件。
2. **只改 `draft/` 下的 JSON**，改完必须重新构建才能看到效果。
3. 每次改动后自检项数不能掉（掉说明你把某条断言删了，而不是它过了）。
4. 如果自检红了：**修实现，不要改期望**。这个项目里「改断言让红变绿」出现过四次，每次都是真 bug 被藏起来。
5. 不要为了增加数量而加工具。判断标准是「这件东西能不能替学生做一个具体决定」。
