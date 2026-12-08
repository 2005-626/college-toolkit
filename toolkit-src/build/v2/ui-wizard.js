// ---------- 五问向导（t98）：规则全部读 wizard2 配置，代码不写死口径 ----------
var WIZ2 = (DATA && DATA.wiz2) || {};
var WIZ = {
  dev: [{ v: 'phone', n: '只有手机' }, { v: 'pc', n: '有电脑' }, { v: 'both', n: '平板 + 电脑' }],
  major: [{ v: 'human', n: '人文社科' }, { v: 'science', n: '理科' }, { v: 'eng', n: '工科' }, { v: 'med', n: '医学' }, { v: 'art', n: '艺术' }, { v: 'law', n: '法商' }],
  pref: [{ v: 'hand', n: '手写' }, { v: 'keys', n: '键盘' }, { v: 'mix', n: '混合' }],
  budget: [{ v: 'free', n: '只想要免费' }, { v: 'sub', n: '可接受订阅' }, { v: 'school', n: '学校有采购' }],
  slots: ['ai', 'study', 'notes', 'research', 'time', 'files'],
  slotName: { ai: 'AI', study: '学习', notes: '笔记', research: '资料', time: '时间', files: '文件' },
  pick: {
    human: { ai: ['deepseek', 'kimi'], study: ['mubu', 'feishu-minutes', 'icourse163'], notes: ['yuque', 'obsidian', 'flomo'], research: ['zotero', 'cnki', 'zhiyun'], time: ['ticktick', 'system-calendar'], files: ['wps-pdf', '7zip', 'nutstore'] },
    science: { ai: ['deepseek', 'kimi'], study: ['anki', 'icourse163', 'feishu-minutes'], notes: ['onenote', 'marginnote', 'obsidian'], research: ['zotero', 'semanticscholar', 'arxiv'], time: ['timeblock', 'ticktick'], files: ['quark-scanner', 'wps-pdf', '7zip'] },
    eng: { ai: ['deepseek', 'kimi', 'claude'], study: ['icourse163', 'anki', 'bilibili-study'], notes: ['obsidian', 'logseq', 'yuque'], research: ['zotero', 'arxiv', 'semanticscholar'], time: ['timeblock', 'ticktick'], files: ['github-desktop', '7zip', 'nutstore'] },
    med: { ai: ['deepseek', 'kimi'], study: ['anki', 'feishu-minutes', 'icourse163'], notes: ['onenote', 'goodnotes', 'marginnote'], research: ['cnki', 'zhiyun', 'zotero'], time: ['tomato-todo', 'ticktick'], files: ['quark-scanner', 'wps-pdf', '7zip'] },
    art: { ai: ['deepseek', 'doubao'], study: ['mubu', 'bilibili-study', 'feishu-minutes'], notes: ['goodnotes', 'marginnote', 'excalidraw'], research: ['cnki', 'metaso', 'zotero'], time: ['ticktick', 'timeblock'], files: ['aliyunpan', '7zip', 'pdf24'] },
    law: { ai: ['deepseek', 'kimi'], study: ['mubu', 'feishu-minutes', 'icourse163'], notes: ['yuque', 'onenote', 'notion'], research: ['cnki', 'zotero', 'carsi'], time: ['ticktick', 'system-calendar'], files: ['wps-pdf', '7zip', 'pdfgear'] }
  }
};
var MOBILE_P = ['android', 'ios', 'app', 'wechat', 'miniprogram'];
var DESK_P = ['windows', 'macos', 'linux', 'web'];
var HAND_ONLY = ['goodnotes', 'marginnote'];
var KEY_ONLY = ['obsidian', 'yuque', 'notion', 'overleaf', 'm365-web', 'feishu-docs'];
var WIZ_TASKS = (DATA && DATA.tasks) || [];
var FREE_TAGS = ['永久免费', '开源免费', '免费额度', '免费 + 订阅', '学校采购', '学生认证免费'];
var wizSkip = [], wizLast = null;

function hasMobile(it) { return (it.platform || []).some(function (p) { return MOBILE_P.indexOf(p) >= 0; }); }
function hasDesk(it) { return (it.platform || []).some(function (p) { return DESK_P.indexOf(p) >= 0; }); }
function hasIpad(it) { return (it.platform || []).indexOf('ipados') >= 0; }
function freeOf(it, k) { return (it.free && it.free[k]) || ''; }

function wizTiers() {
  var t = (WIZ2.tiers || []).filter(function (x) { return x && x.v && x.size > 0; });
  if (!t.length) t = [{ v: 'must', n: '先装这 6 件', size: 6, lead: '' }, { v: 'now', n: '按你现在的急事补 8 件', size: 8, lead: '' }, { v: 'later', n: '以后可能用上的 6 件', size: 6, lead: '' }];
  return t;
}
function wizTier(v) {
  var all = wizTiers();
  return all.filter(function (t) { return t.v === v; })[0] || all[0] || { v: v, n: v, size: 0, lead: '' };
}
function wizNames(map, v) { return (map && map[v]) || ''; }

// 免费口径：六档标签原样显示，不把「免费额度」说成「免费」
function freeTagOf(it) {
  var f = it.free || {};
  if (f.personal) return f.personal;
  if (f.edu) return f.edu;
  return '以官网为准';
}
function paidTagOf(it) {
  var deny = ((WIZ2.guard || {}).budgetHard || {}).denyPersonal || ['免费 + 订阅', '学校采购'];
  return deny.indexOf(freeTagOf(it)) >= 0;
}

// 打分（保留专业偏好权重；能力判断交给 guard）
function scoreItem(it, w) {
  var s = it.level === '首选' ? 30 : it.level === '备选' ? 18 : 9;
  var plats = it.platform || [];
  var list = (WIZ.pick[w.major] || {})[it.category] || [];
  var idx = list.indexOf(it.id);
  if (idx === 0) s += 26; else if (idx > 0) s += 20 - idx * 2;
  if (w.dev === 'phone') {
    s += hasMobile(it) ? 14 : -45;
    if (plats.length === 1 && plats[0] === 'paper') s -= 8;
  } else if (w.dev === 'pc') {
    s += hasDesk(it) ? 8 : -6;
  } else if (w.dev === 'both') {
    s += hasIpad(it) ? 16 : 0;
    s += hasDesk(it) ? 6 : 0;
  }
  if (w.pref === 'hand') {
    s += hasIpad(it) ? 18 : 0;
    if (HAND_ONLY.indexOf(it.id) >= 0 || it.id === 'onenote') s += 10;
    if (plats.indexOf('paper') >= 0) s += 6;
  } else if (w.pref === 'keys') {
    if (KEY_ONLY.indexOf(it.id) >= 0 || it.id === 'onenote') s += 10;
    if (HAND_ONLY.indexOf(it.id) >= 0) s -= 14;
  } else if (w.pref === 'mix') {
    if (['onenote', 'marginnote', 'obsidian', 'yuque'].indexOf(it.id) >= 0) s += 7;
  }
  var fp = freeOf(it, 'personal'), fe = freeOf(it, 'edu');
  if (w.budget === 'free') {
    if (fp === '永久免费' || fp === '开源免费' || fp === '免费额度') s += 14;
    else if (fp === '学生认证免费') s += 8;
    else if (fp === '免费 + 订阅') s += 2;
    else if (fp === '学校采购') s -= 6;
    if (fe === '学校采购' && fp === '免费额度') s += 2;
  } else if (w.budget === 'sub') {
    if (fp === '免费 + 订阅') s += 14;
    else if (fp === '永久免费' || fp === '开源免费' || fp === '免费额度') s += 6;
    else if (fp === '学校采购') s -= 2;
  } else if (w.budget === 'school') {
    if (fe === '学校采购') s += 18; else if (fp === '学校采购') s += 16;
    else if (fe === '学生认证免费' || fp === '学生认证免费') s += 6;
    else s -= 4;
  }
  return s;
}

// ---- 硬约束：设备 / 预算 / PubMed 闸门，全部从 guard 读 ----
function platOK(it, w) {
  if (w.dev !== 'phone') return true;
  var allow = ((WIZ2.guard || {}).platformHard || {}).allow || MOBILE_P;
  return (it.platform || []).some(function (p) { return allow.indexOf(p) >= 0; });
}
function budgetOK(it, w, tierV) {
  if (w.budget !== 'free') return true;
  var g = (WIZ2.guard || {}).budgetHard || {};
  var scope = g.scope || ['must', 'now'];
  if (scope.indexOf(tierV) < 0) return true;
  return !paidTagOf(it);
}
// t104：pubmed 按关键词门控（专业标签 + 可选细分文本含 医药护理口腔临床预防卫生生物），且仅 ask=grad
function pubmedOK(it, w) {
  var g = WIZ2.guard || {};
  var allow = g.pubmedAllow;
  if (!allow || !allow.toolId || it.id !== allow.toolId) return true;
  if ((allow.gate || '').indexOf('grad') >= 0 && w.ask5 !== 'grad') return false;
  var kws = allow.keywords || [];
  if (!kws.length) return true;
  var label = wizNames((WIZ2.whyTpl || {}).majorName, w.major) || '';
  var hay = label + ' ' + (w.majorText || '');
  return kws.some(function (k) { return hay.indexOf(k) >= 0; });
}
function wizEligible(it, w, tierV) {
  return it.level !== '特定场景' && profOK(it, w) && platOK(it, w) && budgetOK(it, w, tierV) && pubmedOK(it, w);
}
function rankSort(a, b) { return b.s - a.s || (a.it.name > b.it.name ? 1 : -1); }
function rankedFor(slot, w, tierV) {
  return ITEMS.filter(function (it) { return it.category === slot && wizEligible(it, w, tierV); })
    .map(function (it) { return { it: it, s: scoreItem(it, w) }; }).sort(rankSort);
}
function rankedAll(w, tierV) {
  return ITEMS.filter(function (it) { return wizEligible(it, w, tierV); })
    .map(function (it) { return { it: it, s: scoreItem(it, w) }; }).sort(rankSort);
}

// ---- 一句话理由：条件 + 具体动作，长度按配置，不写钱（免费组）----
function condOf(w) {
  var t = (WIZ2.whyTpl || {});
  var parts = [];
  var mm = wizNames(t.majorName, w.major), dd = wizNames(t.devName, w.dev);
  if (mm && dd) parts.push(mm + '·' + dd); else if (mm || dd) parts.push(mm || dd);
  if (w.budget !== 'free') { var bb = wizNames(t.budgetName, w.budget); if (bb) parts.push(bb); }
  return parts.join('·');
}
var GENERIC_ACT = ['记笔记', '管文件', '排日程', '刷课', '补作业', '查资料', '存文件', '转格式', '管理文件', '更高效'];
// 专业语境禁词（t105 / M1）：动作句不得跨专业硬塞——法学不该「推导公式」，文科不该「跑 R 脚本」
// 放前端常量的原因：draft/wizard2.v15.json 不在这轮 in-scope，配置侧迁移留到 v16（见交付说明「已知边界」）
var PROF_BANNED = {
  human: ['实验', '仿真', '建模', '电路', '示波器', '推导', 'MATLAB', 'R 脚本', 'R Markdown', '跑通', '代码', 'Python', '函数', '公式'],
  law: ['实验', '仿真', '建模', '电路', '示波器', '推导', 'MATLAB', 'R 脚本', 'R Markdown', '跑通', '代码', 'Python', '函数', '公式'],
  med: ['电路', '示波器', '建模', '推导'],
  art: ['电路', '示波器', '推导', 'MATLAB', 'R 脚本'],
  science: ['田野调查', '文献考据', '访谈编码', '口述史'],
  eng: ['田野调查', '文献考据', '访谈编码', '口述史']
};
// 专业-工具剔池（t107 / M1）：不是措辞问题，是池子问题——法学不写代码、不跑 R 分析，占的是真名额
// 按工具 id 精确剔（同类的 Word / PDF 要留着），不按 category 整类删；med 保留统计课三件（anaconda / jasp / rstudio），只禁代码与电路类
// 放前端常量的原因同 PROF_BANNED：draft/wizard2.v15.json 不在这轮 in-scope，配置侧迁移留到 v16
var PROF_NEG = {
  human: ['vs-code', 'github-desktop', 'gitee', 'cursor', 'anaconda', 'jasp', 'rstudio', 'circuitjs', 'phet', 'kingdraw', 'leetcode'],
  law: ['vs-code', 'github-desktop', 'gitee', 'cursor', 'anaconda', 'jasp', 'rstudio', 'circuitjs', 'phet', 'kingdraw', 'leetcode'],
  art: ['vs-code', 'github-desktop', 'gitee', 'cursor', 'anaconda', 'jasp', 'rstudio', 'circuitjs', 'phet', 'kingdraw', 'leetcode'],
  med: ['vs-code', 'github-desktop', 'gitee', 'cursor', 'circuitjs', 'phet', 'kingdraw', 'leetcode'],
  science: [],
  eng: []
};
function profOK(it, w) { var neg = PROF_NEG[w.major]; return !neg || neg.indexOf(it.id) < 0; }
// 个别工具的动作句只对理工成立（t107）：文科组换通用说法，不改 tools.json
var ACT_FIX = { chatgpt: '把读不懂的一段丢进去' };
var NEUTRAL_ACT = '看清它到底能做什么';
// ---- ask5 语境（t111）：为什么动作句与相关性都要按第 5 问分流 ----
// 同一件工具在「找实习」和「考研」语境下用法不同；文案是学习口吻的通用件（待办、PDF）在求职语境下
// 被 askRel 判成不相关，学生实际少拿件——所以按语境给动作句，并给该语境下真用得上的类别留通道。
var PAPER_ACT = ['论文', '作业', '答辩', '课程设计', '实验报告', '综述', '小组汇报', '查重'];
var JOB_ACT = ['投递', '简历', '面试', '岗位', '招聘', '求职', '校招', '网申', '作品集', '实习'];
var ASK_ACT_BAN = { job: PAPER_ACT, grad: JOB_ACT, start: PAPER_ACT, work: [] };
var ASK_WORDS = {
  job: JOB_ACT,
  grad: ['文献', '综述', '复习', '导师', '真题', '笔记', '专业课', '背单词', '错题'],
  start: ['报到', '选课', '宿舍', '校园卡', '课表', '军训', '社团', '教材']
};
var ASK_USE = {
  job: {
    time: '把投递和面试排进待办',
    files: '简历、证件照和 PDF 都在这处理',
    ai: '改简历、练面试问答',
    collab: '小组面和作品集一起改'
  },
  grad: {
    research: '读文献、筛综述',
    notes: '记复习笔记和错题',
    study: '刷题、看网课',
    time: '排复习计划和倒计时',
    ai: '讲不懂的题、改综述',
    files: '存真题和课件'
  },
  start: {
    campus: '报到、选课、查宿舍通知',
    files: '存录取通知和证件材料',
    time: '排课表和缴费提醒',
    collab: '加班级群、填收集表',
    study: '看课程表和教材',
    ai: '问报到流程和选课规则'
  }
};
// 该语境下真用得上的件（t113 改 id 白名单）：逐件验过「在求职语境说得通」——
// 约面试排期、存简历、材料转 PDF、手机传材料、改简历 / 模拟面试。
// 不按类别无条件放行：按类别放会把 7-Zip 排进来写「解压课件，求职时也能用」。
var ASK_IDS = {
  // 顺序即补位优先级（t115）：先排期、再转材料、再存简历；后三件只在任务件少时补到
  job: ['ms-todo', 'pdfgear', 'nutstore', 'wps-pdf', 'localsend', 'deepseek', 'doubao']
};
// 求职语境专用动作句（t113）：能力对、但原句还是学生口吻的件，在 job 语境换一句
var ACT_FIX_ASK = {
  job: {
    canva: '套简历和作品集模板',
    xianyu: '淘正装和面试设备',
    'campus-system': '查就业推荐表和面试通知',
    'quark-scanner': '把证书扫成电子版',
    'ms-todo': '把投递和面试排进待办',
    nutstore: '存简历与投递材料',
    pdfgear: '把投递材料合并成一个 PDF',
    'wps-pdf': '给简历 PDF 加批注',
    localsend: '手机里的证书照片传到电脑',
    deepseek: '改简历、练面试问答',
    doubao: '模拟面试问答'
  }
};
// 语境尾巴：加在工具真实用法之后，指向「这次的事也用得上」；两种说法轮换，避免每件都以同一句收尾
var ASK_TAIL = {
  job: ['投递前也用得上', '求职时也能用'],
  grad: ['复习时也用得上', '复试前也能用'],
  start: ['开学也用得上', '报到那几天用得上']
};
function splitActs(s) {
  return String(s || '').split(/[，；。]/).map(function (x) { return x.replace(/^它/, '').replace(/^用?它/, '').trim(); }).filter(function (x) { return x.length >= 4; });
}
// 候选动作句：按信息量排序（studentUse → 起步第一步 → 一句话结论 → 核心功能），不做长度裁剪
function actCands(it, major, ask5) {
  if (ACT_FIX[it.id]) return [ACT_FIX[it.id]];
  var askFix = (ACT_FIX_ASK[ask5] || {})[it.id];
  if (askFix) return [askFix];
  var cands = [];
  splitActs(it.studentUse).forEach(function (x) { cands.push(x); });
  splitActs((it.steps || [])[0]).forEach(function (x) { cands.push(x); });
  splitActs(it.takeawayShort).forEach(function (x) { cands.push(x); });
  splitActs(it.core).forEach(function (x) { cands.push(x); });
  cands = cands.filter(function (x) { return GENERIC_ACT.indexOf(x) < 0; });
  var ban = PROF_BANNED[major] || [];
  cands = cands.filter(function (x) { return ban.every(function (k) { return x.indexOf(k) < 0; }); });
  var ab = ASK_ACT_BAN[ask5] || [];
  if (!ab.length) return cands;
  var clean = cands.filter(function (x) { return ab.every(function (k) { return x.indexOf(k) < 0; }); });
  var words = ASK_WORDS[ask5] || [], ctx = (ASK_USE[ask5] || {})[it.category], out = [];
  // ① 先取真实且已经带本语境词的句子（信息量最高）
  clean.forEach(function (x) {
    if (out.indexOf(x) >= 0) return;
    if (words.some(function (k) { return x.indexOf(k) >= 0; })) out.push(x);
  });
  // ② 其余不含异语境词的原句：宁可说工具原本的用法，也不拿类别模板套具体工具
  //    （拿模板套会让菜鸟驿站说「报到、选课」——错配比口吻不贴更糟）
  clean.forEach(function (x) { if (out.indexOf(x) < 0) out.push(x); });
  // ③ 原句全被异语境词挡掉时，才用按类别写好的语境用途句兜底
  if (!out.length && ctx) out.push(ctx);
  if (!out.length) out.push(NEUTRAL_ACT);
  return out;
}
function pickAct(cands, room) {
  for (var i = 0; i < cands.length; i++) { if (cands[i].length <= room) return cands[i]; }
  return NEUTRAL_ACT;
}
function actOf(it, room, major, ask5) { return pickAct(actCands(it, major, ask5), room); }
// 长度兜底：不硬切半句——超长就退中性短句，结尾不许停在「、，的和」
function finishWhy(s, max) {
  s = String(s || '').trim();
  if (!s || s.length > max) s = NEUTRAL_ACT;
  while (s.length > 4 && /[、，的和]$/.test(s)) s = s.slice(0, -1);
  if (/[、，的和]$/.test(s)) s = NEUTRAL_ACT;
  return s;
}
function wizWhy(x, w, tierV) {
  var t = (WIZ2.whyTpl || {});
  var max = t.maxLen || 34;
  if (x.missing) return '';
  if (x.paid && tierV === 'later') return t.laterPaidWhy || '先用替代（要花钱）';
  var cond = condOf(w);
  if (x.reslot) {
    var miss = slotNm(x.from), real = slotNm(x.slot);
    var tail = x.level === 3
      ? real + '这一格只有订阅版，先试用'
      : miss + '类在' + devNm(w) + '上没合适入口，这件先补' + real + '这一格';
    var full = cond ? cond + '，' + tail : tail;
    return finishWhy(full.length <= max ? full : tail, max);
  }
  if (x.substitute) {
    var miss2 = WIZ.slotName[x.missSlot] || '某一类';
    return finishWhy(miss2 + '类没合格的，先用它' + actOf(x.item, 14, w.major, w.ask5), max);
  }
  var askFix2 = (ACT_FIX_ASK[w.ask5] || {})[x.item.id];
  var tails = askFix2 ? [] : (ASK_TAIL[w.ask5] || []), maxTail = 0;
  tails.forEach(function (t) { if (t.length > maxTail) maxTail = t.length; });
  var room = max - (cond ? cond.length + 1 : 0) - (maxTail ? maxTail + 1 : 0);
  var act = actOf(x.item, Math.max(8, room), w.major, w.ask5);
  var ctxWords = ASK_WORDS[w.ask5] || [];
  var hasCtx = ctxWords.some(function (k) { return act.indexOf(k) >= 0; });
  var id = String((x.item && x.item.id) || '');
  var tail = (hasCtx || !tails.length) ? '' : tails[(id.length + (id.charCodeAt(0) || 0)) % tails.length];
  var line = cond ? (cond + '，' + act) : act;
  if (tail && line.length + tail.length + 1 <= max) line += '，' + tail;
  return finishWhy(line, max);
}
function whyNot(best, runner, w) {
  if (!runner) return '';
  var r = runner.it, why = '';
  var fp = freeOf(r, 'personal'), fe = freeOf(r, 'edu');
  if (w.budget === 'free' && paidTagOf(r)) why = '它要订阅或学校采购，你要的是不花钱';
  else if (r.mainland === '需网络条件' && best.it.mainland === '直连') why = '它需要额外网络条件，' + best.it.name + ' 直连可用';
  else if (w.budget === 'free' && fp === '免费额度' && (freeOf(best.it, 'personal') === '永久免费' || freeOf(best.it, 'personal') === '开源免费')) why = '它的免费只有额度，超出要付费';
  else if (w.budget === 'school' && fe !== '学校采购' && fp !== '学校采购') why = '它不吃学校采购，得自己掏';
  else if (w.dev === 'phone' && !hasMobile(r)) why = '它没有手机端';
  else if (w.pref === 'keys' && HAND_ONLY.indexOf(r.id) >= 0) why = '它偏手写，你是键盘党';
  else if (w.pref === 'hand' && !hasIpad(r) && !hasMobile(r)) why = '它不接平板手写';
  else if (runner.s < best.s - 20) why = '同类里匹配度明显更低';
  else if (r.level === '备选' && best.it.level === '首选') why = '它是○备选，这件是★首选';
  else why = '同类里差一点：匹配度略低';
  return '同类里没选 ' + r.name + '：' + why;
}

// ---- 换槽（t102）：槽空了不跨类冒充，换一格并明示真实职能 ----
// 换槽顺序由 guard.reslotOrder 决定（t104 定稿：slides -> collab -> campus）
var RESLOT = (function () { var o = (WIZ2.guard || {}).reslotOrder; return (o && o.length) ? o : ['slides', 'collab', 'campus']; })();
function mustSlotList(size) {
  var g = WIZ2.guard || {};
  var base = (g.mustSlots && g.mustSlots.length) ? g.mustSlots : WIZ.slots;
  return base.slice(0, size);
}
function slotNm(k) {
  var g = WIZ2.guard || {};
  return WIZ.slotName[k] || (g.slotName && g.slotName[k]) || CATNAME[k] || k;
}
// 「在{设备名}上」用短名：去掉配置里给人看的「只有」，平板加电脑改「平板和电脑」
function devNm(w) {
  var s = wizNames((WIZ2.whyTpl || {}).devName, w.dev) || '这台设备';
  return s.replace(/^只有/, '').replace('平板加电脑', '平板和电脑');
}
function lvTag(it) {
  var lv = it && it.level;
  if (lv === '首选') return '★ 首选';
  if (lv === '备选') return '○ 备选';
  if (lv === '特定场景') return '△ 特定场景';
  return '';
}

// ---- 三段挑选：must / now / later，件数全部按配置 ----
function packMust(w, used) {
  var size = wizTier('must').size, out = [], empty = [], usedCat = {};
  mustSlotList(size).forEach(function (slot) {
    var r = rankedFor(slot, w, 'must').filter(function (x) { return !used[x.it.id]; })[0];
    if (r) { out.push({ slot: slot, item: r.it, score: r.s, level: 1, from: slot }); usedCat[slot] = 1; used[r.it.id] = 1; }
    else empty.push(slot);
  });
  empty.forEach(function (mslot) {
    var got = null;
    // L2 换槽：按 RESLOT 取第一个未被占用的槽，件按真实类别计入
    RESLOT.forEach(function (c) {
      if (got || usedCat[c]) return;
      var r = rankedFor(c, w, 'must').filter(function (x) { return !used[x.it.id]; })[0];
      if (r) got = { slot: c, item: r.it, score: r.s, level: 2 };
    });
    if (!got) {
      // L3 换槽 + 只放开「免费 + 订阅」一档（学校采购不放宽），件带订阅角标
      RESLOT.forEach(function (c) {
        if (got || usedCat[c]) return;
        var pool = ITEMS.filter(function (it) {
          return it.category === c && it.level !== '特定场景' && profOK(it, w) && platOK(it, w) && pubmedOK(it, w) && freeTagOf(it) === '免费 + 订阅';
        }).map(function (it) { return { it: it, s: scoreItem(it, w) }; }).sort(rankSort)
          .filter(function (x) { return !used[x.it.id]; });
        if (pool.length) got = { slot: c, item: pool[0].it, score: pool[0].s, level: 3 };
      });
    }
    if (!got) { out.push({ slot: mslot, item: null, score: 0, level: 0, from: mslot, missing: true }); return; }
    usedCat[got.slot] = 1; used[got.item.id] = 1;
    out.push({ slot: got.slot, item: got.item, score: got.score, level: got.level, from: mslot, reslot: true });
  });
  return out;
}
function taskKw(w) {
  var ask = (WIZ2.ask5 && WIZ2.ask5.options) || [];
  var o = ask.filter(function (x) { return x.v === w.ask5; })[0];
  return (o && o.kw) || [];
}
var KW_STOP = { '小组': ['无领导小组'] };
function kwHits(hay, k) {
  var stop = KW_STOP[k] || [];
  var idx = hay.indexOf(k);
  while (idx >= 0) {
    var covered = false;
    for (var i = 0; i < stop.length; i++) {
      var p0 = hay.indexOf(stop[i]);
      if (p0 >= 0 && p0 <= idx && idx + k.length <= p0 + stop[i].length) { covered = true; break; }
    }
    if (!covered) return true;
    idx = hay.indexOf(k, idx + 1);
  }
  return false;
}
function taskHit(t, kws) {
  var hay = (String(t.title || "") + " " + (t.kw || []).join(" ")).toLowerCase();
  return kws.some(function (k) { return kwHits(hay, String(k).toLowerCase()); });
}
function askTaskIds(w) {
  var kws = taskKw(w), ids = {};
  if (!kws.length) return ids;
  WIZ_TASKS.forEach(function (t) {
    if (!taskHit(t, kws)) return;
    (t.toolIds || []).forEach(function (id) { ids[id] = 1; });
  });
  return ids;
}
function askRel(it, w, ids) {
  var kws = taskKw(w);
  if (!kws.length) return true;
  var hay = (String(it.name || "") + " " + String(it.studentUse || "") + " " + (it.steps || []).join(" ") + " " + String(it.takeawayShort || "")).toLowerCase();
  if (kws.some(function (k) { return kwHits(hay, String(k).toLowerCase()); })) return true;
  if (ids && ids[it.id]) return true;
  // 语境通道（t113）：只认 id 白名单——逐件验过在求职语境说得通的通用件（待办、网盘、PDF、传文件、AI）；
  // 不按类别开口，否则 7-Zip 这类免费无害件会被排进「找实习」段。件数仍受「宁可少给」约束。
  var allow = ASK_IDS[w.ask5] || [];
  return allow.indexOf(it.id) >= 0;
}
function packNow(w, used) {
  var size = wizTier("now").size, min = Math.min(size, 6), out = [];
  // t115：job 段第 8 位长期是「为凑够 8 件」补进来的件，压到 7；v16 应改为 guard 里的 tiers 配置
  if (w.ask5 === "job") size = Math.min(size, 7);
  var kws = taskKw(w), ids = askTaskIds(w);
  WIZ_TASKS.forEach(function (t) {
    if (out.length >= size || !taskHit(t, kws)) return;
    (t.toolIds || []).forEach(function (id) {
      if (out.length >= size || used[id]) return;
      var it = BYID[id];
      if (!it || !wizEligible(it, w, "now") || !askRel(it, w, ids)) return;
      out.push({ slot: it.category, item: it, score: scoreItem(it, w), fromTask: t.id });
      used[id] = 1;
    });
  });
  // t115（选 A）：job 语境单独一轮按 ASK_IDS 顺序补位——只补白名单七件，不扩类别池。
  // 任务命中件先占位（真相关），白名单件补其后；不重新放 7-Zip 那类按类别灌进来的件。
  var allowIds = ASK_IDS[w.ask5] || [];
  for (var ai = 0; ai < allowIds.length && out.length < size; ai++) {
    var aid = allowIds[ai];
    if (used[aid]) continue;
    var ait = BYID[aid];
    if (!ait || !wizEligible(ait, w, "now")) continue;
    out.push({ slot: ait.category, item: ait, score: scoreItem(ait, w), allowPick: true });
    used[aid] = 1;
  }
  var tc = {}, cats = [];
  function pushCat(c) { if (!c || tc[c]) return; tc[c] = 1; cats.push(c); }
  out.forEach(function (x) { pushCat(x.slot); });
  WIZ_TASKS.forEach(function (t) {
    if (!taskHit(t, kws)) return;
    (t.toolIds || []).forEach(function (id) { var it = BYID[id]; if (it) pushCat(it.category); });
  });
  for (var round = 0; round < 10 && out.length < size; round++) {
    var before = out.length;
    cats.forEach(function (slot) {
      if (out.length >= size) return;
      var r = rankedFor(slot, w, "now");
      for (var i = 0; i < r.length; i++) {
        if (used[r[i].it.id] || !askRel(r[i].it, w, ids)) continue;
        out.push({ slot: slot, item: r[i].it, score: r[i].s }); used[r[i].it.id] = 1; break;
      }
    });
    if (out.length === before) break;
  }
  if (out.length < min) {
    var pool = rankedAll(w, "now");
    for (var j = 0; j < pool.length && out.length < min; j++) {
      var it2 = pool[j].it;
      if (used[it2.id] || tc[it2.category]) continue;
      if (!askRel(it2, w, ids)) continue;
      out.push({ slot: it2.category, item: it2, score: pool[j].s, relslot: true, relFrom: cats.slice() });
      used[it2.id] = 1;
    }
  }
  return out.slice(0, size);
}

function packLater(w, used) {
  var size = wizTier('later').size, out = [];
  for (var round = 0; round < 20 && out.length < size; round++) {
    WIZ.slots.forEach(function (slot) {
      if (out.length >= size) return;
      var r = rankedFor(slot, w, 'later');
      for (var i = 0; i < r.length; i++) { if (!used[r[i].it.id]) { out.push({ slot: slot, item: r[i].it, score: r[i].s }); used[r[i].it.id] = 1; break; } }
    });
  }
  if (out.length < size) {
    var pool = rankedAll(w, 'later');
    for (var j = 0; j < pool.length && out.length < size; j++) {
      if (used[pool[j].it.id]) continue;
      out.push({ slot: pool[j].it.category, item: pool[j].it, score: pool[j].s });
      used[pool[j].it.id] = 1;
    }
  }
  return out.slice(0, size);
}
function decorate(x, w, tierV) {
  if (!x.item) { x.id = ''; x.name = ''; x.tag = ''; x.why = ''; x.slotName = slotNm(x.from); return x; }
  var it = x.item;
  x.id = it.id;
  x.name = it.name;
  x.tag = freeTagOf(it);
  x.paid = paidTagOf(it);
  x.slotName = slotNm(x.slot);
  x.why = wizWhy(x, w, tierV);
  if (x.why.length > ((WIZ2.whyTpl || {}).maxLen || 34)) x.why = x.why.slice(0, (WIZ2.whyTpl || {}).maxLen || 34);
  return x;
}
function pick20(w) {
  var used = {}, groups = [];
  wizTiers().forEach(function (t) {
    var list;
    if (t.v === 'must') list = packMust(w, used);
    else if (t.v === 'now') list = packNow(w, used);
    else list = packLater(w, used);
    list.forEach(function (x) { decorate(x, w, t.v); });
    groups.push({ v: t.v, n: t.n, size: t.size, lead: t.lead || '', list: list });
  });
  var flat = [];
  groups.forEach(function (g) { g.list.forEach(function (x) { flat.push(x); }); });
  return { groups: groups, flat: flat, total: flat.length };
}
function computeWizard(w, skip) { return pick20(w || S.wiz); }

// ---------- 向导渲染 ----------
function renderWiz() {
  var steps = document.getElementById('wizsteps');
  if (!steps) return;
  clear(steps);
  var rows = [['dev', '① 你主要用什么设备', '设备决定一半选项'], ['major', '② 你的专业方向', '选一个最接近的'], ['pref', '③ 你更习惯怎么记', '手写 / 键盘 / 混合'], ['budget', '④ 预算这一块', '免费 / 订阅 / 学校采购']];
  rows.forEach(function (row) {
    var k = row[0];
    var wrap = E('div', 'step');
    add(wrap, E('h3', null, row[1]));
    var opts = E('div', 'opts');
    WIZ[k].forEach(function (o) {
      var b = E('button', 'opt' + (S.wiz[k] === o.v ? ' on' : ''), o.n);
      b.setAttribute('type', 'button');
      b.setAttribute('data-wiz', k);
      b.setAttribute('data-v', o.v);
      b.addEventListener('click', function () {
        S.wiz[k] = o.v;
        if (['dev', 'major', 'pref', 'budget', 'ask5'].indexOf(k) >= 0) { wizSkip = []; wizLast = null; }
        renderWiz();
      });
      add(opts, b);
    });
    add(wrap, opts);
    add(wrap, E('div', 'note', row[2]));
    add(steps, wrap);
  });
  var ask = WIZ2.ask5 || { label: '你现在最急的是', options: [] };
  var wrap5 = E('div', 'step step5');
  add(wrap5, E('h3', null, '⑤ ' + (ask.label || '你现在最急的是')));
  var opts5 = E('div', 'opts opts5');
  (ask.options || []).forEach(function (o) {
    var b = E('button', 'opt want' + (S.wiz.ask5 === o.v ? ' on' : ''), o.n);
    b.setAttribute('type', 'button');
    b.setAttribute('data-wiz', 'ask5');
    b.setAttribute('data-v', o.v);
    if (o.note) add(b, E('small', null, o.note));
    b.addEventListener('click', function () { S.wiz.ask5 = o.v; wizSkip = []; wizLast = null; renderWiz(); });
    add(opts5, b);
  });
  add(wrap5, opts5);
  add(wrap5, E('div', 'note', ask.note || '只影响「按急事补 8 件」这一段，前面 6 件不受影响'));
  add(steps, wrap5);
  var go = document.getElementById('wizgo');
  var ready = !!(S.wiz.dev && S.wiz.major && S.wiz.pref && S.wiz.budget && S.wiz.ask5);
  if (go) go.disabled = !ready;
  var note = document.getElementById('wiznote');
  if (note) note.textContent = ready ? '五个问题都选完了，可以生成' : '五个问题都选完就能生成';
}

function pickIds(res) { return (res.flat || []).map(function (x) { return x.id; }); }
function pickShareUrl() {
  var ids = wizLast ? pickIds(wizLast) : [];
  if (!ids.length) return '';
  return baseUrl() + '#/box?ids=' + ids.join(',');
}

function renderWizResult(res) {
  var box = document.getElementById('wizresult');
  if (!box) return;
  clear(box);
  box.className = 'wizresult open';
  var t = (WIZ2.whyTpl || {});
  var head = E('div', 'wizsum');
  add(head, E('h3', null, '你的 ' + res.total + ' 件：先装、再补、后留'));
  var lead = condOf(S.wiz) ? condOf(S.wiz) : '按你的设备、专业、习惯与预算';
  add(head, E('div', 'why', '条件是「' + lead + '」，急事是「' + askName(S.wiz.ask5) + '」。每件都能点开看完整字段、起步三步和一个坑。'));
  add(box, head);
  res.groups.forEach(function (g) {
    var sec = E('section', 'wiztier');
    sec.setAttribute('data-tier', g.v);
    var hd = E('div', 'wiztierhd');
    add(hd, E('h4', null, g.n + '（' + g.list.length + ' 件）'));
    if (g.lead) add(hd, E('p', 'lead', g.lead));
    add(sec, hd);
    var grid = E('div', 'wizlist tier-' + g.v);
    g.list.forEach(function (x) {
      if (x.missing) {
        var mrow = E('div', 'wizitem missing');
        mrow.setAttribute('data-missing', '1');
        add(mrow, E('span', 'slot', slotNm(x.from)));
        add(mrow, E('div', 'nm', '这一类在你这台设备上暂时没有合适的'));
        add(mrow, E('div', 'wy', '先跳过，等有合适的再补上'));
        add(grid, mrow);
        return;
      }
      var c = E('div', 'wizitem');
      c.setAttribute('data-id', x.id);
      c.setAttribute('data-free', x.tag);
      c.setAttribute('data-slot', x.slot);
      c.setAttribute('data-level', String(x.level || 1));
      if (x.reslot) c.setAttribute('data-reslot', '1');
      if (x.relslot) c.setAttribute('data-relslot', '1');
      if (x.paid) c.setAttribute('data-paid', '1');
      add(c, E('span', 'slot', x.slotName));
      add(c, E('div', 'nm', x.name));
      add(c, E('div', 'wy', x.why));
      var tag = E('span', 'tag', x.tag);
      add(c, tag);
      var lv = lvTag(x.item);
      if (lv) add(c, E('span', 'lv', lv));
      if (x.reslot) {
        var bg = E('span', 'badge-reslot', '补位');
        bg.setAttribute('title', '这一格原本是' + slotNm(x.from) + '，该类在你这台设备上没有合适工具');
        add(c, bg);
      } else if (x.relslot) {
        var bg2 = E('span', 'badge-reslot', '补位');
        bg2.setAttribute('title', '同类里相关的不够 6 件，这件是补足用的');
        add(c, bg2);
      } else if (x.paid) add(c, E('span', 'paid', '要花钱'));
      if (x.level === 3) add(c, E('span', 'paid', '要花钱'));
      if (x.whyNot) add(c, E('div', 'wn', x.whyNot));
      c.addEventListener('click', function () { openDrawer(x.id); });
      add(grid, c);
    });
    add(sec, grid);
    if (g.v === 'must') {
      var moved = g.list.filter(function (x) { return x.reslot; });
      if (moved.length) {
        var missList = [], realList = [];
        moved.forEach(function (x) {
          var m = slotNm(x.from), r2 = slotNm(x.slot);
          if (missList.indexOf(m) < 0) missList.push(m);
          if (realList.indexOf(r2) < 0) realList.push(r2);
        });
        var nt = ((WIZ2.guard || {}).reslotNote || {}).text || '{被顶槽}这一类在你这台设备上暂时没有合适的，改用{实际职能}补上';
        nt = nt.replace('{被顶槽}', missList.join('、')).replace('{实际职能}', realList.join('、'));
        add(sec, E('p', 'wizreslotnote', nt));
      }
    }
    if (g.v === 'now' && g.list.length < g.size) {
      var relN = g.list.filter(function (x) { return x.relslot; }).length;
      var rn = '这一类里跟你这次要做的事直接相关的就这些（' + (g.list.length - relN) + ' 件）' + (relN ? '，另外 ' + relN + ' 件是补足到 6 件的' : '') + '，没有为凑数硬塞别的。';
      add(sec, E('p', 'wizrelnote', rn));
    }
    add(box, sec);
  });
  var act = E('div', 'wizactions');
  var add1 = E('button', 'btn primary sm', '全部收进我的工具箱');
  add1.setAttribute('id', 'wizadd');
  add1.setAttribute('type', 'button');
  add1.addEventListener('click', function () {
    var n = 0;
    pickIds(res).forEach(function (id) { if (!has(S.fav, id)) { S.fav.push(id); n++; } });
    writeFav(); renderAll();
    toast(n ? '已收进 ' + n + ' 件，工具箱共 ' + S.fav.length + ' 件' : '这 ' + res.total + ' 件本来就都在工具箱里');
  });
  add(act, add1);
  var link = E('button', 'btn sm', '复制这 20 件的链接');
  link.setAttribute('id', 'wizlink');
  link.setAttribute('type', 'button');
  link.addEventListener('click', function () {
    var url = pickShareUrl();
    if (!url) { toast('先生成一次结果，再复制链接'); return; }
    copyText(url, '分享链接已复制：别人打开是只读清单，收进只新增、不清空收藏');
  });
  add(act, link);
  var alt = E('button', 'btn sm ghost', '重新挑一遍');
  alt.setAttribute('id', 'wizalt');
  alt.setAttribute('type', 'button');
  alt.addEventListener('click', function () { runWizard(true); });
  add(act, alt);
  add(act, E('span', 'note', '点任意一件看完整字段；「复制链接」发出去的是 #/box 只读视图'));
  add(box, act);
  box.scrollIntoView && box.scrollIntoView({ block: 'nearest' });
}
function askName(v) {
  var opts = (WIZ2.ask5 && WIZ2.ask5.options) || [];
  var o = opts.filter(function (x) { return x.v === v; })[0];
  return o ? o.n : (v || '');
}

function runWizard(alt) {
  var w = S.wiz;
  if (!(w.dev && w.major && w.pref && w.budget && w.ask5)) { toast('先把五个问题都选完'); return; }
  var res = pick20(w);
  wizLast = res;
  renderWizResult(res);
  if (alt) toast('已重新挑一遍：' + res.total + ' 件（6 先装 / 8 补急事 / 6 备选）');
}
function resetWizard() {
  S.wiz = { dev: '', major: '', pref: '', budget: '', ask5: '' };
  wizSkip = []; wizLast = null;
  var box = document.getElementById('wizresult');
  if (box) { clear(box); box.className = 'wizresult'; }
  renderWiz();
}
function openWizard() {
  var w = document.getElementById('wizard');
  if (w) w.className = 'wizard open';
  var b = document.getElementById('wizbtn');
  if (b) { b.setAttribute('aria-expanded', 'true'); b.setAttribute('aria-controls', 'wizard'); }
  if (w && w.scrollIntoView) w.scrollIntoView({ block: 'start' });
}
function closeWizard() {
  var w = document.getElementById('wizard');
  if (w) w.className = 'wizard';
  var b = document.getElementById('wizbtn');
  if (b) b.setAttribute('aria-expanded', 'false');
}
function bindWizard() {
  var b = document.getElementById('wizbtn'); if (b) b.addEventListener('click', openWizard);
  var c = document.getElementById('wizclose'); if (c) c.addEventListener('click', closeWizard);
  var g = document.getElementById('wizgo'); if (g) g.addEventListener('click', function () { runWizard(false); });
  var r = document.getElementById('wizreset'); if (r) r.addEventListener('click', resetWizard);
}

// ---------- 启动 ----------
function boot() {
  if (typeof setupEntrance === 'function') setupEntrance();
  if (typeof readRecent === 'function') readRecent();
  if (typeof setupSwipe === 'function') setupSwipe();
  // 滚动位置恢复
  try {
    var scrollY = safeLS('tk.scroll.v1', 0);
    if (scrollY && scrollY > 100) window.scrollTo(0, scrollY);
    window.addEventListener('scroll', function () {
      try { localStorage.setItem('tk.scroll.v1', String(window.scrollY)); } catch (e) {}
    }, { passive: true });
  } catch (e) {}
  readFav();
  if (typeof readPlanFav === 'function') readPlanFav();
  readURL();
  applyTheme();
  bindUI();
  bindWizard();
  renderWiz();
  renderAll();
  // 左栏版本行：数字全部现算，不写死（v94）
  var nv = document.getElementById('nfver');
  if (nv) nv.textContent = 'v' + (DATA.version || '') + ' · ' + ITEMS.length + ' 件 · 核验 ' + (DATA.updated || '');
  if (typeof route === 'function') route(true);
  if (openId) openDrawer(openId, true);
  document.body.setAttribute('data-ready', '1');
  // 移除骨架屏
  var sk = document.getElementById('skeleton');
  if (sk && sk.parentNode) sk.parentNode.removeChild(sk);
  // PWA 安装提示
  setupPWAInstall();
  window.__tk = {
    state: S, items: ITEMS, byId: BYID, data: DATA, links: LINKS,
    openDrawer: openDrawer, closeDrawer: closeDrawer, closeAll: closeAll,
    openBox: openBox, closeBox: closeBox, openCompare: openCompare, closeCompare: closeCompare,
    openKeys: openKeys, closeKeys: closeKeys, openShare: openShare,
    toggleFav: toggleFav, toggleCmp: toggleCmp, toggleTheme: cycleTheme,
    runWizard: runWizard, resetWizard: resetWizard, computeWizard: computeWizard,
    pick20: pick20, pickShareUrl: pickShareUrl, freeTagOf: freeTagOf,
    profBanned: PROF_BANNED, profNeg: PROF_NEG, profOK: profOK, neutralAct: NEUTRAL_ACT, actOf: actOf, whyOf: wizWhy,
    filtered: filtered, renderAll: renderAll, toast: toast,
    boxMarkdown: boxMarkdown, compareText: compareText, shareData: shareData,
    shareUrl: typeof shareUrl === 'function' ? shareUrl : null,
    toolUrl: typeof toolUrl === 'function' ? toolUrl : null,
    boxPlainText: typeof boxPlainText === 'function' ? boxPlainText : null,
    parseShareIds: typeof parseShareIds === 'function' ? parseShareIds : null,
    renderShareBox: typeof renderShareBox === 'function' ? renderShareBox : null,
    copyText: typeof copyText === 'function' ? copyText : null,
    openStds: typeof openStds === 'function' ? openStds : null,
    closeStds: typeof closeStds === 'function' ? closeStds : null,
    parseHash: typeof parseHash === 'function' ? parseHash : null,
    readURL: readURL, getOpenId: function () { return openId; }, setTab: setTab,
    setQuery: function (q) { S.q = q || ''; var i = document.getElementById('q'); if (i) i.value = S.q; renderAll(); },
    navTo: typeof navTo === 'function' ? navTo : null,
    route: typeof route === 'function' ? route : null,
    handbook: typeof HB !== 'undefined' ? HB : [],
    majors: typeof MJ !== 'undefined' ? MJ : [],
    readProg: typeof readProg === 'function' ? readProg : null,
    progCount: typeof progCount === 'function' ? progCount : null,
    toggleStep: typeof toggleStep === 'function' ? toggleStep : null,
    toggleAccept: typeof toggleAccept === 'function' ? toggleAccept : null,
    taskMarkdown: typeof taskMarkdown === 'function' ? taskMarkdown : null,
    exportPlanMd: typeof exportPlanMd === 'function' ? exportPlanMd : null,
    togglePlanFav: typeof togglePlanFav === 'function' ? togglePlanFav : null,
    getPlanFavs: function () { return S_PLANS.slice(); },
    getRoute: function () { return { view: ROUTE.view, id: ROUTE.id }; }
  };
}
