// 组合推荐（与 v4.md 附录 D「组合速查」一致）；ids 必须存在于 tools.v4.json
export const COMBOS = [
  {
    id: 'paper', em: '✍️', title: '写一篇课程论文',
    why: '秘塔找线索 → 知网下全文 → 知云读外文 → Zotero 建条目 → Word 里一键插引用，参考文献不用手打。',
    ids: ['metaso', 'cnki', 'zhiyun', 'zotero', 'm365-web'],
    note: '学校没订知网时，把第 2 步换成本校订购的数据库或国家哲社中心。'
  },
  {
    id: 'lit', em: '📚', title: '三天写一篇文献综述',
    why: '先由一篇种子论文看领域脉络（Connected Papers），挑近邻进 Zotero，幕布压成骨架，最后补引用与过渡句。',
    ids: ['google-scholar', 'connected-papers', 'zotero', 'mubu', 'm365-web'],
    note: 'Google Scholar 打不开就用 Semantic Scholar，再配 Zotero 浏览器插件抓取。'
  },
  {
    id: 'slides', em: '📈', title: '做一次汇报 / 答辩',
    why: 'Xmind 定大纲 → AI 出草稿 → PowerPoint 或 WPS 演示做页 → iSlide 统一风格 → OBS 录一遍掐时间。',
    ids: ['xmind', 'mindshow', 'powerpoint', 'islide', 'obs-jianying'],
    note: '现场电脑不确定时一定多带一份 PDF；AI 稿只当结构草稿，数据逐页核。'
  },
  {
    id: 'notes', em: '🗒️', title: '把笔记记成体系',
    why: '课上录音留档，文字稿进语雀按科目归档，推导与批注在 OneNote 里做，临时想法先丢 flomo。',
    ids: ['feishu-minutes', 'yuque', 'onenote', 'flomo'],
    note: '有 iPad 且以手写为主时，把 OneNote 换成 GoodNotes。'
  },
  {
    id: 'lecture', em: '🎧', title: '把一节课录成可复习笔记',
    why: '飞书妙记转文字稿 → 语雀按知识点切开 → 要背的定义做成 Anki 卡 → 周末用 Quizlet 自测一遍。',
    ids: ['feishu-minutes', 'yuque', 'anki', 'quizlet'],
    note: '转写稿一定要人工校对术语，不然背下来的是错字。'
  },
  {
    id: 'time', em: '🗓️', title: '管住 DDL 和时间',
    why: '硬日程进系统日历，DDL 进滴答清单，坐下开番茄钟，一周用时间块回填一次实际用时。',
    ids: ['system-calendar', 'ticktick', 'tomato-todo', 'timeblock'],
    note: '只想装一个 App：滴答清单可以同时替代日历与清单。'
  },
  {
    id: 'read', em: '🔎', title: '把文献读明白、管起来',
    why: '检索先看摘要与引用量筛一遍，命中就存 Zotero；要深读的用知云与 MarginNote 拆结构，笔记回填 Zotero。',
    ids: ['semanticscholar', 'zotero', 'zhiyun', 'marginnote'],
    note: '不精读的文献不要下载；下载了不进 Zotero 的，等于没读。'
  },
  {
    id: 'campus', em: '🎒', title: '把校园生活跑顺',
    why: '教务系统办正事，WakeUp 看课表，校园码管缴费与门禁，闲鱼与菜鸟裹裹处理「买与收」。',
    ids: ['campus-system', 'wakeup', 'alipay-campus', 'xianyu', 'cainiao'],
    note: '校园卡挂失、校医院、心理咨询中心、辅导员电话，先存进手机再谈工具。'
  },
  {
    id: 'process', em: '🏫', title: '办事流程', href: '#/process',
    why: '校园里有一类事软件帮不上：选课、保研、三方协议、助学贷款、入党、调宿舍。这类事靠流程——什么时候办、找谁办、带什么、别踩哪个坑，25 条通用骨架都在这。',
    ids: [],
    note: '各校规定不同，一律以本校学生手册与院系通知为准；时间窗错过多数不能补。'
  }
];
