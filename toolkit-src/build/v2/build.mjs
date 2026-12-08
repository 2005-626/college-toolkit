// build.mjs —— 由 tools.v5.json + plans.v5.json 生成 site/工具清单.html（单文件 · 离线 · 零依赖）
import fs from 'node:fs';
import path from 'node:path';
import { COMBOS } from '../meta.mjs';

const ROOT = process.cwd();
const BUILD = path.join(ROOT, 'toolkit-src/build/v2');
const OUT = path.join(ROOT, 'site');
const SRC = path.join(ROOT, 'toolkit-src/draft/tools.v13.json');
const TASKS_SRC = path.join(ROOT, 'toolkit-src/draft/tasks.v14.json');
const PROC_SRC = path.join(ROOT, 'toolkit-src/draft/proc.v14.json');
const BASE_SRC = path.join(ROOT, 'toolkit-src/draft/tools.baseline-112.json');
const FREE_SRC = path.join(ROOT, 'toolkit-src/draft/free.v10.json');
const MF_SRC = path.join(ROOT, 'toolkit-src/draft/majorfree.v10.json');
const PLANS_SRC = path.join(ROOT, 'toolkit-src/draft/plans.v5.json');
const LIFE_SRC = path.join(ROOT, 'toolkit-src/draft/plans-life.json');
const LIFE2_SRC = path.join(ROOT, 'toolkit-src/draft/plans-life2.json');
const LINK_SRC = process.env.LINK_SRC ? path.resolve(ROOT, process.env.LINK_SRC) : path.join(ROOT, 'toolkit-src/draft/link.v8.json');
const WIZ2_SRC = process.env.WIZ2_SRC ? path.resolve(ROOT, process.env.WIZ2_SRC) : path.join(ROOT, 'toolkit-src/draft/wizard2.v15.json');
const CATS = JSON.parse(fs.readFileSync(path.join(ROOT, 'toolkit-src/build/content.v5.json'), 'utf8')).cats;

const data = JSON.parse(fs.readFileSync(SRC, 'utf8'));
const plans = JSON.parse(fs.readFileSync(PLANS_SRC, 'utf8'));
const life = JSON.parse(fs.readFileSync(LIFE_SRC, 'utf8'));
const life2 = JSON.parse(fs.readFileSync(LIFE2_SRC, 'utf8'));
const TASKS = JSON.parse(fs.readFileSync(TASKS_SRC, 'utf8'));
const PROC = JSON.parse(fs.readFileSync(PROC_SRC, 'utf8'));
const BASE = JSON.parse(fs.readFileSync(BASE_SRC, 'utf8'));
const FREE = JSON.parse(fs.readFileSync(FREE_SRC, 'utf8'));
const MFREE = JSON.parse(fs.readFileSync(MF_SRC, 'utf8'));
const WIZ2 = JSON.parse(fs.readFileSync(WIZ2_SRC, 'utf8'));
// links：优先用数据文件里已算好的（t53 已扩到 120 件），否则回退 link.v8.json
const link = JSON.parse(fs.readFileSync(LINK_SRC, 'utf8'));
const items = data.items;
const byId = {};
items.forEach(it => { byId[it.id] = it; });
const baseById = {};
BASE.items.forEach(it => { baseById[it.id] = it; });

// 数据自检（构建前拦住坏数据）
const problems = [];
items.forEach(it => {
  if (!it.id || !it.name || !it.positioning || !it.core) problems.push(it.id + ': 必填字段缺失');
  if (!it.studentUse) problems.push(it.id + ': studentUse 缺失');
  if (!Array.isArray(it.steps) || it.steps.length !== 3) problems.push(it.id + ': steps 必须恰好 3 条');
  if (!it.pitfall) problems.push(it.id + ': pitfall 缺失');
  (it.pairing || []).forEach(p => { if (!byId[p]) problems.push(it.id + ': pairing 指向不存在的 id ' + p); });
  (it.alternatives || []).forEach(a => { if (byId[a] === undefined && typeof a === 'string' && /^[a-z0-9-]+$/.test(a)) problems.push(it.id + ': alternatives 疑似坏 id ' + a); });
});
// 官网外链自检：只允许核验 ok 的 62 件带 site，必须 https、无尾斜杠
const OK_IDS = new Set();
['urls.v8.json', 'urls.v9.json'].forEach(f => {
  const p = path.join(ROOT, 'toolkit-src/draft', f);
  if (!fs.existsSync(p)) { console.warn('核验文件缺失，跳过：' + f); return; }
  JSON.parse(fs.readFileSync(p, 'utf8')).items.forEach(x => { if (x.verdict === 'ok') OK_IDS.add(x.id); });
});
const ST_OK = ['ok', 'suspect', 'aggregate'];
const stc = { ok: 0, suspect: 0, aggregate: 0 };
items.forEach(it => {
  if (!it.siteStatus) problems.push(it.id + ': 缺 siteStatus');
  else if (ST_OK.indexOf(it.siteStatus) < 0) problems.push(it.id + ': siteStatus 非法 ' + it.siteStatus);
  else stc[it.siteStatus]++;
  if (it.site) {
    if (!/^https:\/\//.test(it.site)) problems.push(it.id + ': site 非 https ' + it.site);
    if (/\/$/.test(it.site)) problems.push(it.id + ': site 有尾斜杠 ' + it.site);
    if (it.siteStatus !== 'ok') problems.push(it.id + ': 有 site 但 siteStatus 不是 ok（' + it.siteStatus + '）');
    if (OK_IDS && baseById[it.id] && OK_IDS.has(it.id) === false) problems.push(it.id + ': 带 site 但 urls 核验不是 ok');
  } else if (it.siteStatus === 'ok') problems.push(it.id + ': siteStatus=ok 但没有 site');
});
const stSum = stc.ok + stc.suspect + stc.aggregate;
if (stSum !== items.length) problems.push('siteStatus 合计 ' + stSum + ' ≠ 条目数 ' + items.length);
const siteItems = items.filter(it => it.site);
if (stc.ok !== siteItems.length) problems.push('siteStatus=ok 件数 ' + stc.ok + ' 与带 site 件数 ' + siteItems.length + ' 不一致');

// 站点核验说明由数据当场生成：曾经硬编码「ok（70）/ suspect（41）」，件数一变就自相矛盾
const noteHead = /^siteStatus: ok（\d+[^。]*）。/;
const siteNoteHead = 'siteStatus: ok（' + stc.ok + '，已核验，渲染官网按钮）/ suspect（' + stc.suspect +
  '，有官网但本次未验通，渲染「官网待核实」）/ aggregate（' + stc.aggregate + '，聚合型无单一官网，渲染「这类没有单一官网」）。';
data.siteNote = noteHead.test(data.siteNote || '')
  ? data.siteNote.replace(noteHead, siteNoteHead)
  : siteNoteHead + (data.siteNote || '');
[['ok', stc.ok], ['suspect', stc.suspect], ['aggregate', stc.aggregate]].forEach(function (pair) {
  if (data.siteNote.indexOf(pair[0] + '（' + pair[1]) < 0) problems.push('siteNote 里 ' + pair[0] + ' 计数不是 ' + pair[1]);
});

// 手册（作战 12 + 生活 6）/ 专业包自检：每条引用的工具必须真实存在
function withGroup(t, g, kind) { const o = {}; Object.keys(t).forEach(k => { o[k] = t[k]; }); if (!o.group) o.group = g; if (kind) o.kind = kind; return o; }
const HBS = (plans.handbook || []).map(t => withGroup(t, 'study'));
const HBL = (life.items || []).map(t => withGroup(t, 'life'))
  .concat((life2.items || []).map(t => withGroup(t, 'life', 'trouble')));
const HB = HBS.concat(HBL);
const MJ = plans.majors || [];
const TROUBLE_N = HBL.filter(t => t.kind === 'trouble').length;
if (HBS.length !== 12) problems.push('作战手册应为 12 条，实际 ' + HBS.length);
if (HBL.length !== 9) problems.push('生活手册应为 9 条，实际 ' + HBL.length);
if (TROUBLE_N !== 3) problems.push('突发手册应为 3 条，实际 ' + TROUBLE_N);
if (HB.length !== 21) problems.push('手册合计应为 21 条，实际 ' + HB.length);
if (MJ.length !== 12) problems.push('majors 应为 12 条，实际 ' + MJ.length);
HBL.forEach(t => { if (!Array.isArray(t.steps) || t.steps.length < 5) problems.push('生活手册 ' + t.id + ' 步骤应不少于 5 条，实际 ' + ((t.steps || []).length)); });
const hbIds = new Set();
HB.forEach(t => {
  if (!t.id || !t.title) problems.push('handbook 缺 id/title');
  if (hbIds.has(t.id)) problems.push('handbook id 重复 ' + t.id);
  hbIds.add(t.id);
  if (!Array.isArray(t.steps) || !t.steps.length) problems.push('handbook ' + t.id + ' 无步骤');
  (t.steps || []).forEach((s, i) => {
    (s.toolIds || []).forEach(id => { if (!byId[id]) problems.push('handbook ' + t.id + ' 步骤' + (i + 1) + ' 引用不存在的工具 ' + id); });
  });
  if (t.prompt !== undefined && typeof t.prompt !== 'string') problems.push('handbook ' + t.id + ' prompt 非字符串');
});
const mjIds = new Set();
MJ.forEach(m => {
  if (!m.id || !m.name) problems.push('majors 缺 id/name');
  if (mjIds.has(m.id)) problems.push('majors id 重复 ' + m.id);
  mjIds.add(m.id);
  (m.mustHave || []).forEach(x => { if (!byId[x.toolId]) problems.push('majors ' + m.id + ' 引用不存在的工具 ' + x.toolId); });
});
// 卡片反查：index 从手册数据自动生成（真引用），fallback 保留手工文案
const hbTitle = {};
HB.forEach(t => { hbTitle[t.id] = t.title; });
const hbSteps = {};
HB.forEach(t => { hbSteps[t.id] = (t.steps || []).length; });

// ★ 自动生成 index：扫描每条手册步骤的 toolIds
const AUTO_INDEX = {};
HB.forEach(t => {
  (t.steps || []).forEach((s, i) => {
    (s.toolIds || []).forEach(id => {
      if (!byId[id]) return; // 已在上面报过
      if (!AUTO_INDEX[id]) AUTO_INDEX[id] = [];
      AUTO_INDEX[id].push({ planId: t.id, stepNo: i + 1, stepTitle: (s.do || s.title || s.t || ''), day: s.day || '' });
    });
  });
});

// ★ fallback：未被任何手册引用的工具，保留 link.v8.json 里的手工文案
const manualIndex = link.index || {};
const manualFB = link.fallbackNote || link.fallback || {};
const AUTO_FB = {};
items.forEach(it => {
  if (!AUTO_INDEX[it.id] && manualFB[it.id]) AUTO_FB[it.id] = manualFB[it.id];
});

// 校验：自动 index 与手工 index 对比（只报告差异，不阻断）
const manualOnly = Object.keys(manualIndex).filter(tid => !AUTO_INDEX[tid]);
const autoOnly = Object.keys(AUTO_INDEX).filter(tid => !manualIndex[tid]);
if (manualOnly.length) problems.push('links.index 手工有但自动生成无（手册未引用）：' + manualOnly.join(','));
if (autoOnly.length) problems.push('links.index 自动生成有但手工无（新增引用未同步）：' + autoOnly.join(','));

const LK_INDEX = AUTO_INDEX;
const LK_FB = AUTO_FB;

// 校验：基线 112 件必须全覆盖
const uncovered = items.filter(it => baseById[it.id] && !(LK_INDEX[it.id] || LK_FB[it.id])).map(it => it.id);
if (uncovered.length) problems.push('links 未覆盖 ' + uncovered.length + ' 件：' + uncovered.join(','));
const both = items.filter(it => LK_INDEX[it.id] && LK_FB[it.id]).map(it => it.id);
if (both.length) problems.push('links 同时有 index 与 fallback：' + both.join(','));

// ★ REGEN_LINKS=1 时回写自动生成的 link 文件
if (process.env.REGEN_LINKS === '1') {
  const regen = {
    version: (link.version || 8) + 1,
    generatedAt: new Date().toISOString().slice(0, 10),
    source: 'build.mjs 自动生成（index 从手册 toolIds 扫描，fallback 保留手工文案）',
    rule: '真引用优先：凡被任一手册步骤引用的工具进 index；未被引用的才留 fallbackNote',
    index: LK_INDEX,
    fallbackNote: LK_FB,
  };
  fs.writeFileSync(LINK_SRC, JSON.stringify(regen, null, 1), 'utf8');
  console.log('REGEN_LINKS: 已回写 ' + LINK_SRC + ' (index ' + Object.keys(LK_INDEX).length + ' · fallback ' + Object.keys(LK_FB).length + ')');
}

// 112 件基线逐字段一致（白名单：site / siteStatus / siteNote 允许变化；checkedAt 是核验日期这类维护元数据，不算内容变更）
function stab(v) {
  if (Array.isArray(v)) return '[' + v.map(stab).join(',') + ']';
  if (v && typeof v === 'object') return '{' + Object.keys(v).sort().map(k => k + ':' + stab(v[k])).join(',') + '}';
  return JSON.stringify(v);
}
const WL = new Set(['site', 'siteStatus', 'siteNote', 'checkedAt', 'icon', 'logo']);
let diffN = 0; const diffSample = [];
BASE.items.forEach(bi => {
  const ni = byId[bi.id];
  if (!ni) { problems.push('基线工具在新数据里消失：' + bi.id); return; }
  const keys = new Set(Object.keys(bi).concat(Object.keys(ni)));
  keys.forEach(k => {
    if (WL.has(k)) return;
    if (stab(bi[k]) !== stab(ni[k])) { diffN++; if (diffSample.length < 6) diffSample.push(bi.id + '.' + k); }
  });
});
if (diffN) problems.push('112 件基线逐字段不一致 ' + diffN + ' 处：' + diffSample.join(', '));

// 任务层（t54）：112 条「一件小事」
const KINDS = ['文档', '图片', '音视频', '学习', '生活', '证件'];
if (!Array.isArray(TASKS)) problems.push('tasks.v10 不是数组');
const taskIds = new Set();
(TASKS || []).forEach((t, i) => {
  const tag = 'task[' + i + '] ' + (t.id || '?');
  if (!t.id) problems.push(tag + ' 缺 id');
  else if (taskIds.has(t.id)) problems.push(tag + ' id 重复');
  else taskIds.add(t.id);
  if (!t.title) problems.push(tag + ' 缺 title');
  else if (t.title.length > 30) problems.push(tag + ' title 超 30 字（' + t.title.length + '）');
  if (!Array.isArray(t.kw) || !t.kw.length) problems.push(tag + ' kw 为空');
  if (!t.steps) problems.push(tag + ' 缺 steps');
  else if (t.steps.length > 40) problems.push(tag + ' steps 超 40 字（' + t.steps.length + '）');
  if (KINDS.indexOf(t.kind) < 0) problems.push(tag + ' kind 非法 ' + t.kind);
  if (!Array.isArray(t.toolIds) || !t.toolIds.length) problems.push(tag + ' 至少要 1 个工具');
  (t.toolIds || []).forEach(id => { if (!byId[id]) problems.push(tag + ' 引用不存在的工具 ' + id); });
});
if ((TASKS || []).length !== 176) problems.push('tasks 应为 176 条，实际 ' + (TASKS || []).length);

// 办事流程（t79/t86）：31 条 / 5 组 / 四要素齐全
const PROC_ITEMS = (PROC && PROC.items) || [];
const PGROUP = ((PROC && PROC.groups) || []).map(g => g.id);
const pids = new Set();
PROC_ITEMS.forEach((p, i) => {
  const tag = 'proc[' + i + '] ' + (p.id || '?');
  if (!p.id) problems.push(tag + ' 缺 id');
  else if (pids.has(p.id)) problems.push(tag + ' id 重复');
  else pids.add(p.id);
  ['title', 'when', 'who', 'where', 'confidence'].forEach(k => { if (!p[k]) problems.push(tag + ' 缺 ' + k); });
  if (PGROUP.indexOf(p.group) < 0) problems.push(tag + ' group 非法 ' + p.group);
  if (!Array.isArray(p.kw) || !p.kw.length) problems.push(tag + ' kw 为空');
  if (!Array.isArray(p.what) || !p.what.length) problems.push(tag + ' what 为空');
  if (!Array.isArray(p.pitfalls) || !p.pitfalls.length) problems.push(tag + ' pitfalls 为空');
  if (['high', 'medium', 'low'].indexOf(p.confidence) < 0) problems.push(tag + ' confidence 非法 ' + p.confidence);
});
if (PROC_ITEMS.length !== 31) problems.push('proc 应为 31 条，实际 ' + PROC_ITEMS.length);
if (PGROUP.length !== 5) problems.push('proc groups 应为 5 组，实际 ' + PGROUP.length);
if (!(PROC.noticeLines || []).length) problems.push('proc.noticeLines 为空');
if (!PROC.disclaimer) problems.push('proc.disclaimer 为空');

// 免费体系（t60）：free.v10.json 六块 + majorfree.v10.json 12 专业
const FS_N = { schools: 13, licenses: 29, alt: 83, pitfalls: 9, warnings: 5 };
Object.keys(FS_N).forEach(k => {
  const n = (FREE[k] || []).length;
  if (n !== FS_N[k]) problems.push('free.' + k + ' 应为 ' + FS_N[k] + ' 条，实际 ' + n);
});
const altIds = new Set((FREE.alt || []).map(a => a.id));
const schoolIds = new Set((FREE.schools || []).map(s => s.id));
(FREE.alt || []).forEach(a => {
  const tag = 'free.alt ' + a.id;
  if (!Array.isArray(a.freeAlt) || !a.freeAlt.length) problems.push(tag + ' freeAlt 为空');
  if (!Array.isArray(a.altToolIds)) problems.push(tag + ' altToolIds 不是数组');
  else {
    if (a.altToolIds.length !== (a.freeAlt || []).length) problems.push(tag + ' altToolIds 长度 ' + a.altToolIds.length + ' ≠ freeAlt ' + (a.freeAlt || []).length);
    a.altToolIds.forEach((id, i) => { if (id !== null && id !== undefined && !byId[id]) problems.push(tag + ' altToolIds[' + i + '] 指向不存在的工具 ' + id); });
  }
});
(FREE.licenses || []).forEach(l => { if (['active', 'changed', 'unknown'].indexOf(l.status) < 0) problems.push('free.licenses ' + l.id + ' status 非法 ' + l.status); });
if (!Array.isArray((FREE.howToFind || {}).steps) || FREE.howToFind.steps.length !== 5) problems.push('free.howToFind.steps 应为 5 步');
// 各专业最费钱的三样：12 个专业 × 恰好 3 行，refs 必须能落到 free 的 alt/schools
if ((MFREE.majors || []).length !== 12) problems.push('majorfree.majors 应为 12 个，实际 ' + (MFREE.majors || []).length);
(MFREE.majors || []).forEach(m => {
  const tag = 'majorfree ' + m.majorId;
  if ((m.lines || []).length !== 3) problems.push(tag + ' 应为 3 行，实际 ' + (m.lines || []).length);
  (m.lines || []).forEach((l, i) => {
    if (!l.costly || !l.freePath || !l.tip) problems.push(tag + ' 第' + (i + 1) + ' 行缺字段');
    (l.refs || []).forEach(r => {
      const s = String(r);
      const k = s.indexOf(':');
      const pfx = k < 0 ? '' : s.slice(0, k);
      const id = k < 0 ? s : s.slice(k + 1);
      const ok = (pfx === 'freealt' && altIds.has(id)) || (pfx === 'campus-soft' && schoolIds.has(id));
      if (!ok) problems.push(tag + ' 第' + (i + 1) + ' 行 ref 找不到 ' + s);
    });
  });
});
// 内嵌时数组化，省掉 58KB 里重复的键名（体积阈值 540KB）
function packArr(list, keys) { return (list || []).map(o => keys.map(k => (o[k] === undefined ? null : o[k]))); }
const FREEWEB = {
  how: [FREE.howToFind.steps, FREE.howToFind.caveats, FREE.howToFind.unverifiedNote, FREE.howToFind.askTemplate],
  schools: packArr(FREE.schools, ['id', 'providerKind', 'exampleSchool', 'entryPath', 'whatOffered', 'howToAuth', 'limits', 'evidenceUrl', 'evidenceStatus']),
  lic: packArr(FREE.licenses, ['id', 'name', 'refIds', 'appliesTo', 'how', 'scope', 'limits', 'status', 'evidenceUrl']),
  alt: packArr(FREE.alt, ['id', 'need', 'paid', 'why', 'freeAlt', 'altToolIds', 'freeKind', 'difficulty']),
  pit: packArr(FREE.pitfalls, ['id', 'title', 'what', 'how', 'tip']),
  warn: packArr(FREE.warnings, ['id', 'title', 'harm', 'why', 'instead'])
};
const MFWEB = (MFREE.majors || []).map(m => [m.majorId, m.name, (m.lines || []).map(l => [l.costly, l.freePath, l.refs || [], l.tip])]);

if (problems.length) { console.error('数据问题：\n' + problems.join('\n')); process.exit(1); }

// 把反查数据挂进同一份内嵌数据（不另起 JSON 块）
const planTitles = {};
HB.forEach(t => { planTitles[t.id] = t.title; });
// 工具卡「也出现在 N 条流程」：用工具名（≥3 字，避免「AI」这类泛词）在流程文本里做字面匹配
const PROC_HAY = PROC_ITEMS.map(p => ({
  id: p.id, title: p.title,
  hay: [p.title, p.when, p.who, p.where, (p.what || []).join(' '), (p.pitfalls || []).join(' ')].join(' ').toLowerCase()
}));
const LK_PROC = {};
items.forEach(it => {
  const names = [it.name].concat(it.alias ? String(it.alias).split(/[\/、·,，]/) : []).filter(n => n && String(n).trim().length >= 3);
  const hits = [];
  names.forEach(n => {
    const k = String(n).trim().toLowerCase();
    PROC_HAY.forEach(p => { if (p.hay.indexOf(k) >= 0 && !hits.some(h => h.id === p.id)) hits.push({ id: p.id, title: p.title }); });
  });
  if (hits.length) LK_PROC[it.id] = hits;
});
data.links = { index: LK_INDEX, fallback: LK_FB, plans: planTitles, proc: LK_PROC };
// 任务层与 links 一起内嵌，tools.json 也带同一份
data.tasks = TASKS;
// 免费体系进同一份内嵌数据（网页 #/free 六 tab + 第 12 章专业区块）
data.free = FREEWEB;
data.mf = MFWEB;
data.wiz2 = WIZ2;

// t98：五问向导配置自检 —— UI 只按配置渲染，口径不许在代码里写死
(function checkWiz2() {
  const tiers = WIZ2.tiers || [];
  const want = ['must', 'now', 'later'];
  if (tiers.length !== 3) problems.push('wizard2.tiers 必须是 3 段，实际 ' + tiers.length);
  want.forEach((v, i) => {
    const t = tiers[i] || {};
    if (t.v !== v) problems.push('wizard2.tiers[' + i + '].v 应为 ' + v + '，实际 ' + t.v);
    if (!(t.size > 0)) problems.push('wizard2.tiers[' + i + '].size 必须是正数');
  });
  const total = tiers.reduce((s, t) => s + (t.size || 0), 0);
  if (total !== 20) problems.push('wizard2 三段件数合计应为 20，实际 ' + total);
  const ask = (WIZ2.ask5 && WIZ2.ask5.options) || [];
  if (ask.length < 2) problems.push('wizard2.ask5 至少要有 2 个选项');
  const words = ['永久免费', '开源免费', '免费额度', '免费 + 订阅', '学校采购', '学生认证免费'];
  const blob = JSON.stringify(WIZ2);
  words.forEach(w => { if (blob.indexOf(w) < 0) problems.push('wizard2 缺免费档口径标签：' + w); });
  const maxLen = WIZ2.whyTpl && WIZ2.whyTpl.maxLen;
  if (maxLen !== 34) problems.push('wizard2.whyTpl.maxLen 应为 34，实际 ' + maxLen);
  if (WIZ2.guard && WIZ2.guard.whyMaxLen !== 34) problems.push('wizard2.guard.whyMaxLen 应为 34，实际 ' + WIZ2.guard.whyMaxLen);
})();

function safeJSON(o) { return JSON.stringify(o).replace(/</g, '\\u003c').replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029'); }

const stars = items.filter(i => i.level === '首选').length;
const pills = [
  [items.length + ' 件工具', CATS.length + ' 个场景，AI 助手到校园生活'],
  ['★ ' + stars + ' 件首选', '每类不超过 3 件，默认就该用'],
  ['五问帮我选', '设备 + 专业 + 习惯 + 预算 + 急事 → 先 6 件、再 8 件、留 6 件'],
  [HB.length + ' 条手册', '12 条学习作战 + 9 条生活琐事（含 3 条突发状况），每步用什么、做到什么算过'],
  [MJ.length + ' 个专业包', '按学科给的 8 件必备'],
  [TASKS.length + ' 件事', '按「想干什么」查，不用先懂工具'],
  [PROC_ITEMS.length + ' 条流程', '选课、保研、三方协议、助学贷款：什么时候办、找谁办、带什么、别踩哪个坑']
].map(p => '<span class="pill"><b>' + p[0] + '</b> · ' + p[1] + '</span>').join('');

const metaLine = '数据源 tools.v13.json（v' + data.version + '，' + data.updated + '）· ' + items.length + ' 件工具 · ' + CATS.length + ' 个场景 · ' + HB.length + ' 条手册（12 作战 + 9 生活，含 3 条突发） · ' + MJ.length + ' 个专业包 · ' + TASKS.length + ' 件事 · ' + PROC_ITEMS.length + ' 条办事流程（' + PGROUP.length + ' 组，五要素不是软件清单） · 五问向导（设备 / 专业 / 习惯 / 预算 / 眼下最急的事 → 6 + 8 + 6 件） · 每条含 10 个字段 + 学生怎么用 / 起步三步 / 一个坑 / 搭档 / 替代 · 生成于 ' + new Date().toISOString().slice(0, 10) + '。';

const css = fs.readFileSync(path.join(BUILD, 'app.css'), 'utf8');
const core = fs.readFileSync(path.join(BUILD, 'ui-core.js'), 'utf8');
const panel = fs.readFileSync(path.join(BUILD, 'ui-panel.js'), 'utf8');
const wizard = fs.readFileSync(path.join(BUILD, 'ui-wizard.js'), 'utf8');
const plansJs = fs.readFileSync(path.join(BUILD, 'ui-plans.js'), 'utf8');
const js = '(function(){\n"use strict";\n' + [core, panel, wizard, plansJs].join('\n') + '\n})();';

let html = fs.readFileSync(path.join(BUILD, 'template.html'), 'utf8');
function put(hay, key, val) { return hay.split('/*__' + key + '__*/').join(val).split('__' + key + '__').join(val); }
html = put(html, 'COUNT', String(items.length));
html = put(html, 'CSS', css);
html = put(html, 'JS', js.replace(/<\/script>/gi, '<\\/script>'));
html = put(html, 'DATA', safeJSON(data));
html = put(html, 'META', safeJSON({ cats: CATS, combos: COMBOS }));
html = put(html, 'PLANS', safeJSON({ version: plans.version, updated: plans.updated, handbook: HB, majors: MJ }));
html = put(html, 'PROC', safeJSON(PROC));
html = put(html, 'PILLS', pills);
html = put(html, 'META_LINE', metaLine);
const left = ['__DATA__', '__JS__', '__COUNT__', '__META__', '__PLANS__', '__PROC__', '__PILLS__', '/*__CSS__*/'].filter(k => html.indexOf(k) >= 0);
if (left.length) { console.error('占位符未替换干净：' + left.join(',')); process.exit(1); }
fs.mkdirSync(OUT, { recursive: true });
fs.writeFileSync(path.join(OUT, '工具清单.html'), html, 'utf8');
// tools.json 与 HTML 内嵌数据逐字节一致（同一 safeJSON 序列化）
fs.writeFileSync(path.join(OUT, 'tools.json'), safeJSON(data), 'utf8');
const bytes = Buffer.byteLength(html, 'utf8');
const nLinked = items.filter(it => LK_INDEX[it.id]).length;
console.log('工具清单.html:', (bytes / 1024).toFixed(1) + 'KB', '· items', items.length, '· stars', stars, '· 手册', HB.length, '（作战', HBS.length, '+ 生活', HBL.length, '）· majors', MJ.length);
console.log('links · index', nLinked, '· fallback', Object.keys(LK_FB).length, '· 覆盖', items.length, '· 流程反查', Object.keys(LK_PROC).length + ' 件工具');

// 三方工具数一致：数据源 / HTML 内嵌 / tools.json / Markdown 条目（PDF 由 cross_check.mjs 核）
const tjCount = (JSON.parse(fs.readFileSync(path.join(OUT, 'tools.json'), 'utf8')).items || []).length;
const hm = html.match(/<script id="data" type="application\/json">([\s\S]*?)<\/script>/);
let htmlCount = -1;
if (!hm) problems.push('HTML 里找不到内嵌数据块 script#data');
else { try { htmlCount = (JSON.parse(hm[1]).items || []).length; } catch (e) { problems.push('HTML 内嵌数据无法解析：' + String(e).slice(0, 80)); } }
const mdPath = path.join(OUT, '大学生通用工具清单.md');
const mdCount = fs.existsSync(mdPath) ? (fs.readFileSync(mdPath, 'utf8').match(/^- \*\*核心功能\*\*/gm) || []).length : -1;
const trio = [items.length, tjCount, htmlCount];
if (new Set(trio).size !== 1) problems.push('工具数不一致：数据 ' + items.length + ' / tools.json ' + tjCount + ' / HTML ' + htmlCount);
// MD 由 writer 分头维护（t81/t82 补 1–9 章详解中）：默认只提示，最终验收用 STRICT_MD=1 强制与数据同数
if (mdCount >= 0 && mdCount !== items.length) {
  const mdMsg = 'MD 条目 ' + mdCount + ' 与数据 ' + items.length + ' 不一致';
  if (process.env.STRICT_MD === '1') problems.push(mdMsg); else console.warn('提示：' + mdMsg + '（writer 补详解中，交付前用 STRICT_MD=1 复跑）');
}
if (problems.length) { console.error('数据问题：\n' + problems.join('\n')); process.exit(1); }
console.log('三方一致 · 数据', items.length, '· tools.json', tjCount, '· HTML', htmlCount, '· MD', mdCount);
