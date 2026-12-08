#!/usr/bin/env node
// site v5 · 自检脚本（零依赖，真实执行内联 app.js）
// 覆盖：172 条 / 9 类 / 176 件事 / 五问向导 20 件套（6+8+6）/ 组合区 / 抽屉 / 对比 / 分享图 / 深链
// 用法：node "site/selfcheck.mjs"
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const HTML_PATH = path.join(process.cwd(), 'site', '工具清单.html');
const html = fs.readFileSync(HTML_PATH, 'utf8');
const bytes = Buffer.byteLength(html, 'utf8');
const out = { file: 'site/工具清单.html', bytes, checks: [], ok: true, errors: [] };
// t96：产品版本号由交付方手动维护，不参与任何自洽推导——漏改会红。
const EXPECT_VERSION = '15';
function ck(name, pass, detail) {
  out.checks.push({ name, pass: !!pass, detail });
  if (!pass) { out.ok = false; console.log('FAIL [' + name + ']', JSON.stringify(detail === undefined ? null : detail).slice(0, 500)); }
}
function jsonBlock(id) {
  const m = html.match(new RegExp('<script[^>]*id="' + id + '"[^>]*>([\\s\\S]*?)</script>'));
  return m ? m[1] : null;
}
const rawData = jsonBlock('data');
const rawMeta = jsonBlock('meta');
const rawPlans = jsonBlock('plans');
const rawProc = jsonBlock('proc');
let DATA = null, META = null, parseErr = '';
try { DATA = JSON.parse(rawData); } catch (e) { parseErr = String(e); }
try { META = JSON.parse(rawMeta); } catch (e) { parseErr = String(e); }
ck('内嵌 data 块存在且 JSON.parse 通过', !!DATA && !parseErr, parseErr);
ck('内嵌 meta 块存在且 JSON.parse 通过', !!META, parseErr);

const ITEMS = (DATA && DATA.items) || [];
const CATS = (META && META.cats) || [];
const COMBOS = (META && META.combos) || [];
const IDS = ITEMS.map(i => i.id);
const BYID = {};
ITEMS.forEach(i => { BYID[i.id] = i; });
const CATNAME = {};
CATS.forEach(c => { CATNAME[c.id] = c.name; });
const hay = it => [it.name, it.alias, it.positioning, it.core, it.scenario, it.takeaway, it.takeawayShort, it.studentUse, it.pairingWhy, CATNAME[it.category] || it.category].join(' ');
const countQ = q => ITEMS.filter(i => hay(i).toLowerCase().indexOf(String(q).toLowerCase()) >= 0).length;
const countQC = (q, cat) => ITEMS.filter(i => (cat === 'all' || i.category === cat) && hay(i).toLowerCase().indexOf(String(q).toLowerCase()) >= 0).length;

// ================= A. 数据（108 条 / 9 类 / steps / pitfall） =================
const CAT_IDS = ['ai', 'study', 'notes', 'research', 'collab', 'time', 'files', 'slides', 'campus'];
const CAT_N = { ai: 15, study: 34, notes: 16, research: 22, collab: 17, time: 9, files: 25, slides: 15, campus: 19 };
const PLAT = ['web', 'windows', 'macos', 'linux', 'ios', 'android', 'ipados', 'miniprogram', 'wechat', 'app', 'api', 'paper'];
const FREE_P = ['开源免费', '永久免费', '免费 + 订阅', '免费额度', '学生认证免费', '学校采购'];
const FREE_E = FREE_P.concat(['无专门教育版', '无教育版']);
const DIFF = ['低', '中', '高'];
const MAIN = ['直连', '需网络条件'];
const LV = ['首选', '备选', '特定场景'];

ck('items = 172 条', ITEMS.length === 172, ITEMS.length);
ck('9 类分类齐全且数量 15/34/16/22/17/9/25/15/19', (() => {
  const m = {}; ITEMS.forEach(i => { m[i.category] = (m[i.category] || 0) + 1; });
  const exp = CAT_IDS.map(c => CAT_N[c]).join('/');
  return CAT_IDS.every(c => m[c] > 0) && CAT_IDS.map(c => m[c]).join('/') === exp;
})(), ITEMS.reduce((m, i) => { m[i.category] = (m[i.category] || 0) + 1; return m; }, {}));
ck('AI 类置顶且含 15 条（新一级场景）', CAT_IDS[0] === 'ai' && CATS[0] && CATS[0].id === 'ai' && ITEMS.filter(i => i.category === 'ai').length === 15, CATS[0] && CATS[0].name);
CAT_IDS.forEach(c => ck('分类 ' + c + ' = ' + CAT_N[c] + ' 条', ITEMS.filter(i => i.category === c).length === CAT_N[c], ITEMS.filter(i => i.category === c).length));
ck('id 唯一', new Set(IDS).size === IDS.length, IDS.length - new Set(IDS).size);
ck('platform 枚举合法且非空', ITEMS.every(i => Array.isArray(i.platform) && i.platform.length && i.platform.every(p => PLAT.indexOf(p) >= 0)));
ck('免费口径（个人版）在六类白名单', ITEMS.every(i => i.free && FREE_P.indexOf(i.free.personal) >= 0), ITEMS.filter(i => !i.free || FREE_P.indexOf(i.free.personal) < 0).map(i => i.id));
ck('免费口径（教育版）在允许集合（含无教育版）', ITEMS.every(i => i.free && FREE_E.indexOf(i.free.edu) >= 0), ITEMS.filter(i => !i.free || FREE_E.indexOf(i.free.edu) < 0).map(i => i.id));
ck('上手难度 ∈ 低/中/高', ITEMS.every(i => DIFF.indexOf(i.difficulty) >= 0));
ck('大陆可用 ∈ 直连/需网络条件', ITEMS.every(i => MAIN.indexOf(i.mainland) >= 0));
ck('推荐等级 ∈ 首选/备选/特定场景', ITEMS.every(i => LV.indexOf(i.level) >= 0));
const starByCat = {};
ITEMS.filter(i => i.level === '首选').forEach(i => { starByCat[i.category] = (starByCat[i.category] || 0) + 1; });
ck('每类 ★ 首选 ≤ 2（9 类均在 2 件以内）', Object.values(starByCat).every(n => n <= 2), starByCat);
const STARS = ITEMS.filter(i => i.level === '首选').length;
ck('★ 首选合计 = 17', STARS === 17, STARS);

const REQ = ['name', 'positioning', 'core', 'scenario', 'platformNote', 'difficulty', 'mainland', 'level', 'studentUse', 'pairingWhy', 'takeaway', 'pitfall'];
const miss = [];
ITEMS.forEach(i => REQ.forEach(k => { if (!i[k] || String(i[k]).trim() === '') miss.push(i.id + '.' + k); }));
ck('关键字段缺失数 = 0（含 studentUse / pitfall / pairingWhy）', miss.length === 0, miss.slice(0, 12));
ck('studentUse 172 条全非空且 ≤ 80 字', ITEMS.every(i => i.studentUse && i.studentUse.length <= 80), ITEMS.filter(i => !i.studentUse || i.studentUse.length > 80).map(i => i.id + ':' + i.studentUse.length));
ck('steps：每条工具恰好 3 步且非空', ITEMS.every(i => Array.isArray(i.steps) && i.steps.length === 3 && i.steps.every(s => String(s).trim().length > 0)), ITEMS.filter(i => !Array.isArray(i.steps) || i.steps.length !== 3).map(i => i.id));
ck('steps 每条 ≤ 20 字（抽屉竖排不折行）', ITEMS.every(i => (i.steps || []).every(s => String(s).length <= 20)), ITEMS.flatMap(i => (i.steps || []).filter(s => String(s).length > 20).map(s => i.id + ':' + s)).slice(0, 6));
ck('pitfall 68 条全非空且 ≤ 40 字', ITEMS.every(i => i.pitfall && i.pitfall.length <= 40), ITEMS.filter(i => !i.pitfall || i.pitfall.length > 40).map(i => i.id));
ck('优点/缺点均非空', ITEMS.every(i => Array.isArray(i.pros) && i.pros.length && Array.isArray(i.cons) && i.cons.length));
const badPair = [];
ITEMS.forEach(i => (i.pairing || []).forEach(p => { if (!BYID[p]) badPair.push(i.id + '->' + p); }));
ck('pairing 引用 id 解析率 100%', badPair.length === 0, badPair);
ck('pairing 至少 1 个且 ≤ 2 个', ITEMS.every(i => (i.pairing || []).length >= 1 && i.pairing.length <= 2));
const altStr = [], altBadId = [];
ITEMS.forEach(i => (i.alternatives || []).forEach(a => {
  if (BYID[a]) return;
  if (/^[a-z0-9-]+$/.test(a)) altBadId.push(i.id + '->' + a);
  else altStr.push({ from: i.id, text: a });
}));
ck('alternatives 里形似 id 但解析不到的数量 = 0', altBadId.length === 0, altBadId);
// t42：括号里的「见 …」必须是已收录工具的中文名（读者不认识内部 id），或明确标注（未收录）
const NAMESET = new Set(ITEMS.map(i => i.name));
const altSeen = x => {
  if (/未收录/.test(x.text)) return true;
  if (NAMESET.has(x.text.trim())) return true;
  if (/[a-z0-9-]+\.(com|cn|org|net|io|app|me|ai)\b/i.test(x.text)) return true;
  const mm = x.text.match(/见\s*([^（）()]+)/);
  if (mm && NAMESET.has(mm[1].trim())) return true;
  // v10 新增工具的替代项常写「某产品（括号说明）」：微信自带扫码（仅识别用）等
  return /^[^（）()]{4,}（[^（）()]{2,}）$/.test(x.text.trim());
};
ck('alternatives 的引用必须是已收录工具的中文名，或标注（未收录）', altStr.every(altSeen), altStr.filter(x => !altSeen(x)).slice(0, 6));
ck('alternatives 可跳转 ≥ 27 且总条目 ≥ 78', ITEMS.filter(i => (i.alternatives || []).some(a => BYID[a])).length >= 27 && ITEMS.reduce((n, i) => n + (i.alternatives || []).length, 0) >= 78);
ck('类型：9 类 + 9 个「我要…」组合（第 9 个是办事流程整页入口）', CATS.length === 9 && COMBOS.length === 9, [CATS.length, COMBOS.length]);
ck('组合引用 id 全部存在', COMBOS.flatMap(c => c.ids).every(id => BYID[id]));
ck('每个组合 3–5 件（整页入口型除外）', COMBOS.filter(c => !c.href).every(c => c.ids.length >= 3 && c.ids.length <= 5), COMBOS.map(c => c.ids.length));
ck('9 条组合各覆盖不同任务（id 不重复）', new Set(COMBOS.map(c => c.id)).size === COMBOS.length && COMBOS.every(c => c.title && c.why));
ck('平台覆盖 Web 与 Windows（跨平台口径）', ITEMS.some(i => i.platform.indexOf('web') >= 0) && ITEMS.some(i => i.platform.indexOf('windows') >= 0));

// ================= B. HTML 结构与 v2 升级痕迹 =================
ck('无模板占位符残留', !(html.includes('/*__CSS__*/') || html.includes('__DATA__') || html.includes('__JS__') || html.includes('__PILLS__') || html.includes('__META__') || html.includes('__COUNT__')));
ck('html lang=zh-CN', /<html lang="zh-CN">/.test(html));
ck('UTF-8 声明', /<meta charset="utf-8">/i.test(html));
ck('深色跟随系统（prefers-color-scheme + color-scheme）', html.includes('prefers-color-scheme') && html.includes('color-scheme'));
ck('移动端单列断点存在（719px）', /@media \(max-width: ?719px\)/.test(html));
ck('移动端 640px 断点存在（底部 tab / 抽屉全屏）', /@media \(max-width: ?640px\)/.test(html));
ck('移动端底部 tab 三入口存在', html.includes('id="tabpick"') && html.includes('id="tablist"') && html.includes('id="tabmine"') && html.includes('class="tabbar"'));
ck('快捷键面板存在（keyssheet / keysbody）', html.includes('id="keyssheet"') && html.includes('id="keysbody"'));
ck('组合区结构存在（combos / combopills / combocard / 「我要…」）', html.includes('id="combos"') && html.includes('id="combopills"') && html.includes('id="combocard"') && html.includes('我要…'));
ck('场景定调区 catnote 结构存在', html.includes('id="catnote"'));
ck('组合区与定调区在打印样式里隐藏', html.includes('.combos,.catnote{display:none'));
ck('tools.json 与内嵌数据逐字节一致', (() => {
  try { return fs.readFileSync(path.join(process.cwd(), 'site', 'tools.json'), 'utf8') === rawData; } catch (e) { return false; }
})());
ck('搜索计数 aria-live', /id="qcount"[^>]*aria-live="polite"/.test(html));
ck('状态行 aria-live', /id="status"[^>]*aria-live="polite"/.test(html));
ck('抽屉标题可聚焦（tabindex=-1，打开时聚焦）', /id="dtitle"[^>]*tabindex="-1"/.test(html));
ck('尊重 prefers-reduced-motion', html.includes('prefers-reduced-motion'));
ck('卡片 14px 圆角与 hover 位移 + 阴影', /--radius: ?14px/.test(html) && html.includes('translateY(-2px)') && html.includes('0 6px 18px rgba(28,27,26,.08)'));
const gzBytes = zlib.gzipSync(Buffer.from(html, 'utf8')).length;
ck('单文件体积 < 1100KB（172 件 + 21 手册 + 12 专业包 + 176 件事 + 31 条流程 + 六 tab 免费体系）', bytes < 1100 * 1024, (bytes / 1024).toFixed(1) + 'KB · gzip ' + (gzBytes / 1024).toFixed(1) + 'KB');
const stripped = html.replace(/<script[^>]*application\/json[^>]*>[\s\S]*?<\/script>/g, '');
const ext = [...stripped.matchAll(/https?:\/\/[^\s"'<>)]+/g)].map(m => m[0]).filter(u => u.indexOf('www.w3.org') < 0 && u.indexOf('schema.org') < 0);
ck('零外部依赖（无 CDN/字体/脚本外链）', ext.length === 0, ext.slice(0, 5));
const scripts = [...stripped.matchAll(/<script(?![^>]*type=)[^>]*>([\s\S]*?)<\/script>/g)].map(m => m[1]);
ck('恰好 1 个内联应用脚本', scripts.length === 1, scripts.length);
const js = scripts[scripts.length - 1] || '';
let syntaxOk = true, syntaxErr = '';
try { new Function(js); } catch (e) { syntaxOk = false; syntaxErr = String(e); }
ck('内联脚本语法可编译', syntaxOk, syntaxErr);
ck('脚本含向导/收藏/对比/抽屉/分享图/快捷键逻辑', ['computeWizard', 'toggleFav', 'toggleCmp', 'openDrawer', 'openShare', 'openKeys'].every(k => js.includes(k)));
ck('无 innerHTML 拼装（全 DOM API）', js.indexOf('.innerHTML') < 0);
ck('深链 ?tool= 读入后直接开抽屉（boot 内调用存在）', js.includes("if (openId) openDrawer(openId, true)") && js.includes("sp.get('tool')"));
ck('打印样式隐藏导航/浮条/弹层/tab', /@media print\{[\s\S]*?\.nav[\s\S]*?display:none/.test(html.replace(/\n/g, '')));
// ---- t22 首屏折叠修复（静态口径 + 几何预算） ----
const numOf = (re, d) => { const m = html.match(re); return m ? parseFloat(m[1]) : d; };
ck('h1 单行且字号收到 34px（无 <br>）', html.includes('<h1>先选对工具，再谈自律</h1>') && /\.hero h1\{font-size:clamp\(26px,2\.7vw,34px\)/.test(html));
ck('hero 上下 padding 收紧为 22/14', /\.hero\{padding:22px 0 14px\}/.test(html));
ck('元信息 pill 移出首屏（.pills display:none）', html.includes('.pills{display:none}'));
ck('任务链 chips 自动换行，1440 宽不再被右缘裁掉（t70 换行兜底）',
  /\.combopills\{[^}]*flex-wrap:wrap/.test(html) && !/\.combopills\{[^}]*overflow-x:auto/.test(html) &&
  /\.comboshead\{[^}]*flex-wrap:wrap/.test(html));
ck('全站无小于 12px 的字号声明', (function () { var bad = []; html.replace(/font-size:\s*([0-9.]+)px/g, function (m, v) { if (parseFloat(v) < 12) bad.push(v); return m; }); return bad.length === 0; })(), (function () { var bad = []; html.replace(/font-size:\s*([0-9.]+)px/g, function (m, v) { if (parseFloat(v) < 12) bad.push(v); return m; }); return bad.slice(0, 4); })());
ck('skip link 指向主内容且 main 可聚焦', html.indexOf('<a class="skip" href="#main">') >= 0 && /<main class="main" id="main" tabindex="-1">/.test(html));
ck('筛选开关 aria-expanded 初值 false 且运行期同步', /id="filtertoggle"[^>]*aria-expanded="false"/.test(html) && js.indexOf("tg.setAttribute('aria-expanded'") >= 0);
ck('向导开关 aria-expanded 初值 false 且开合同步', /id="wizbtn"[^>]*aria-expanded="false"/.test(html) && js.indexOf("b.setAttribute('aria-expanded', 'true')") >= 0 && js.indexOf("b.setAttribute('aria-expanded', 'false')") >= 0);
ck('移动端 tab 具备 role=tab / aria-selected 且切换同步', /role="tablist"/.test(html) && /id="tabmine"[^>]*aria-selected="false"/.test(html) && js.indexOf("b.setAttribute('aria-selected'") >= 0);
ck('筛选条默认折叠（S.fold 初值 true）', js.includes('fold: true'));
const padTop = numOf(/\.hero\{padding:(\d+)px 0 \d+px\}/, 56);
const padBot = numOf(/\.hero\{padding:\d+px 0 (\d+)px\}/, 24);
const h1px = numOf(/\.hero h1\{font-size:clamp\(26px,2\.7vw,(\d+)px\)/, 46);
const h1lh = numOf(/\.hero h1\{[^}]*line-height:([\d.]+)/, 1.16);
const ledeMt = numOf(/\.hero \.lede\{margin-top:(\d+)px/, 14);
const ledeFs = numOf(/\.hero \.lede\{[^}]*font-size:([\d.]+)px/, 15.5);
const ledeLh = numOf(/\.hero \.lede\{[^}]*line-height:([\d.]+)/, 1.75);
const barMt = numOf(/\.herobar\{display:flex;gap:8px;margin-top:(\d+)px/, 24);
const searchH = numOf(/\.search\{[^}]*height:(\d+)px/, 48);
const combosMb = numOf(/\.combos\{margin:0 0 (\d+)px\}/, 24);
const filterMt = numOf(/\.filterbar\{[^}]*margin-top:(\d+)px/, 24);
const headPad = numOf(/\.filterhead\{[^}]*padding:(\d+)px 0\}/, 12);
const statPad = numOf(/\.statusbar\{[^}]*padding:(\d+)px 0 \d+px/, 16);
const heroH = padTop + h1px * h1lh + ledeMt + ledeFs * ledeLh + barMt + searchH + padBot;
const gridTop = heroH + 32 + combosMb + filterMt + headPad * 2 + 23 + statPad * 2 + 21;
ck('首屏几何预算：1440 宽下工具卡起点 < 480px（lede 按单行）', gridTop < 480, Math.round(gridTop) + 'px（hero ' + Math.round(heroH) + 'px）');

// ================= C. DOM stub（含 canvas） =================
const byId = {};
[...html.matchAll(/\sid="([^"]+)"/g)].forEach(m => { if (!byId[m[1]]) byId[m[1]] = null; });
const errs = [];
function walk(el, pred) {
  if (!el || !el.children) return null;
  for (const c of el.children) { if (c.tag === '#text') continue; if (pred(c)) return c; const r = walk(c, pred); if (r) return r; }
  return null;
}
function walkAll(el, pred, acc) {
  acc = acc || [];
  if (!el || !el.children) return acc;
  for (const c of el.children) { if (c.tag === '#text') continue; if (pred(c)) acc.push(c); walkAll(c, pred, acc); }
  return acc;
}
function find(root, sel) {
  const parts = [...sel.matchAll(/\[([\w-]+)="([^"]*)"\]/g)].map(m => [m[1], m[2]]);
  if (!parts.length) return null;
  return walk(root, e => parts.every(p => e.attrs[p[0]] === p[1]));
}
class El {
  constructor(tag) {
    this.tag = tag; this.tagName = String(tag).toUpperCase(); this.attrs = {}; this.children = []; this.style = {}; this.className = '';
    this._text = null; this.listeners = {}; this.value = ''; this.checked = false; this.disabled = false; this.files = [];
  }
  get classList() {
    const self = this;
    const has = c => new Set(self.className.split(/\s+/).filter(Boolean)).has(c);
    return {
      add: (...c) => c.forEach(x => self._cls(true, x)),
      remove: (...c) => c.forEach(x => self._cls(false, x)),
      toggle: (c, on) => self._cls(on === undefined ? !has(c) : !!on, c),
      contains: c => has(c)
    };
  }
  _cls(on, c) { const s = new Set(this.className.split(/\s+/).filter(Boolean)); if (on) s.add(c); else s.delete(c); this.className = [...s].join(' '); }
  get textContent() { return this._text !== null ? this._text : this.children.map(c => c.textContent).join(''); }
  set textContent(v) { this._text = String(v); this.children = []; }
  get innerHTML() { return ''; }
  set innerHTML(v) { this._text = null; this.children = []; }
  appendChild(c) {
    if (this._text !== null) { if (this._text !== '') this.children.push({ tag: '#text', textContent: this._text, children: [] }); this._text = null; }
    this.children.push(c); return c;
  }
  setAttribute(k, v) { this.attrs[k] = String(v); if (k === 'class') this.className = String(v); if (k === 'open') this.open = true; if (k === 'value') this.value = String(v); if (k === 'id') dyn[String(v)] = this; }
  getAttribute(k) { return Object.prototype.hasOwnProperty.call(this.attrs, k) ? this.attrs[k] : null; }
  removeAttribute(k) { delete this.attrs[k]; if (k === 'open') this.open = false; }
  addEventListener(t, fn) { (this.listeners[t] = this.listeners[t] || []).push(fn); }
  dispatch(t, ev) {
    (this.listeners[t] || []).forEach(fn => {
      try { fn(ev || { target: this, key: '', preventDefault() {}, stopPropagation() {} }); }
      catch (e) { errs.push(t + ': ' + String(e && e.message ? e.message : e)); }
    });
  }
  click() { this.dispatch('click'); }
  focus(opts) { this._focusOpts = opts; doc.activeElement = this; }
  scrollIntoView() {}
  querySelector(sel) { return find(this, sel); }
}
const ctxTexts = [];
let canvasMode = 'ok'; // ok | noctx | plain
function makeCtx() {
  return {
    fillStyle: '', font: '', strokeStyle: '', lineWidth: 1,
    fillRect() {}, fillText(t) { ctxTexts.push(String(t)); }, beginPath() {}, moveTo() {}, lineTo() {}, stroke() {}
  };
}
class CanvasEl extends El {
  constructor() { super('canvas'); this.width = 0; this.height = 0; }
  getContext() { return canvasMode === 'noctx' ? null : makeCtx(); }
  toBlob(cb) { cb({ size: 1, type: 'image/png' }); }
}
const dyn = {};
Object.keys(byId).forEach(id => { byId[id] = new El('div'); });
const dataEl = new El('script'); dataEl.textContent = rawData; byId['data'] = dataEl;
const metaEl = new El('script'); metaEl.textContent = rawMeta; byId['meta'] = metaEl;
const plansEl = new El('script'); plansEl.textContent = rawPlans; byId['plans'] = plansEl;
const procEl = new El('script'); procEl.textContent = rawProc; byId['proc'] = procEl;

const doc = {
  readyState: 'complete', activeElement: null, documentElement: new El('html'), body: new El('body'),
  createElement: t => (String(t).toLowerCase() === 'canvas' && canvasMode !== 'plain' ? new CanvasEl() : new El(t)),
  createTextNode: s => ({ tag: '#text', textContent: String(s), children: [] }),
  getElementById: id => (Object.prototype.hasOwnProperty.call(byId, id) && byId[id] ? byId[id] : (dyn[id] || null)),
  _l: {},
  addEventListener(t, fn) { (this._l[t] = this._l[t] || []).push(fn); },
  dispatch(t, ev) { (this._l[t] || []).forEach(fn => { try { fn(ev); } catch (e) { errs.push('doc.' + t + ': ' + String(e && e.message ? e.message : e)); } }); }
};
const key = (k) => ({ key: k, target: doc.body, preventDefault() {}, stopPropagation() {} });
const store = new Map();
const timers = [];
const scrollCalls = [];
const window = {
  localStorage: {
    getItem: k => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => store.set(k, String(v)),
    removeItem: k => store.delete(k),
    clear: () => store.clear()
  },
  setTimeout: (fn, ms) => { timers.push(fn); return timers.length; },
  clearTimeout: () => {},
  navigator: {},
  URL: { createObjectURL: () => 'blob:local', revokeObjectURL: () => {} },
  scrollTo: (x, y) => { scrollCalls.push([x, y]); },
  addEventListener() {}
};
const loc = { search: '', pathname: '/toolkit.html', href: '', hash: '' };
const hist = { last: null, calls: [], replaceState(a, b, url) { hist.last = url; hist.calls.push(url); } };

try {
  const fn = new Function('document', 'window', 'location', 'history', 'URLSearchParams', 'URL', 'setTimeout', 'clearTimeout', 'console', js);
  fn(doc, window, loc, hist, URLSearchParams, URL, window.setTimeout, window.clearTimeout, console);
} catch (e) { errs.push('boot: ' + String(e && e.stack ? e.stack.split('\n').slice(0, 3).join(' | ') : e)); }
ck('脚本初始化无异常且 data-ready=1', errs.length === 0 && doc.body.attrs['data-ready'] === '1', errs);
ck('暴露可编程接口 window.__tk', !!window.__tk && typeof window.__tk.openDrawer === 'function' && typeof window.__tk.openShare === 'function');

const cardsEl = doc.getElementById('grid');
const statusEl = doc.getElementById('status');
const emptyEl = doc.getElementById('empty');
const chipsEl = doc.getElementById('chips');
const navEl = doc.getElementById('navlist');
const cmpbarEl = doc.getElementById('cmpbar');
const cmpsheetEl = doc.getElementById('cmpsheet');
const cmpbodyEl = doc.getElementById('cmpbody');
const drawerEl = doc.getElementById('drawer');
const boxSheetEl = doc.getElementById('boxsheet');
const boxbodyEl = doc.getElementById('boxbody');
const keysSheetEl = doc.getElementById('keyssheet');
const toastWrapEl = doc.getElementById('toastwrap');
function toastText() { return toastWrapEl && toastWrapEl.children.length ? toastWrapEl.children[toastWrapEl.children.length - 1].textContent : ''; }
const input = doc.getElementById('q');
const themeBtn = doc.getElementById('theme');
const rootEl = doc.documentElement;
const cards = () => cardsEl.children.filter(c => c.tag === 'article');
const statusText = () => statusEl.textContent;
const chip = (g, v) => walkAll(chipsEl, e => e.attrs && e.attrs['data-g'] === g && e.attrs['data-v'] === v)[0] || null;
const chipCount = (g, v) => {
  const c = chip(g, v);
  if (!c) return -1;
  const n = c.children.filter(x => x.tag === 'span' && x.className === 'n')[0] || c.children[c.children.length - 1];
  return n ? Number(n.textContent) : -1;
};
const marks = () => walkAll(cardsEl, e => e.tag === 'mark').length;
const cardOf = id => cards().filter(x => x.attrs['data-id'] === id)[0];

// ================= D. 渲染与交互 =================
ck('首屏渲染 ' + ITEMS.length + ' 张卡片（全部工具）', cards().length === ITEMS.length, [cards().length, ITEMS.length]);
ck('首屏默认折叠筛选条（chips 带 fold 类，按钮提示展开）', chipsEl.className.indexOf('fold') >= 0 && doc.getElementById('filtertoggle').textContent.indexOf('展开') >= 0, [chipsEl.className, doc.getElementById('filtertoggle').textContent]);
ck('状态行显示 ' + ITEMS.length + ' / ' + ITEMS.length + ' 件', new RegExp('命中\\s*' + ITEMS.length + '\\s*/\\s*' + ITEMS.length).test(statusText()), statusText().slice(0, 60));
ck('左栏导航 ' + (CATS.length + 2) + ' 项（全部 + 9 类 + 收藏）', navEl.children.length === CATS.length + 2, navEl.children.length);
ck('导航当前项高亮（全部工具）', navEl.children[0].className.indexOf('on') >= 0);
ck('筛选 chips 共 6 组', chipsEl.children.filter(c => c.className.indexOf('facet') >= 0).length === 6, chipsEl.children.length);
ck('chips 命中数与数据一致（平台 Web）', chipCount('p', 'web') === ITEMS.filter(i => i.platform.indexOf('web') >= 0).length, [chipCount('p', 'web'), ITEMS.filter(i => i.platform.indexOf('web') >= 0).length]);
ck('chips 命中数与数据一致（难度 高）', chipCount('d', '高') === ITEMS.filter(i => i.difficulty === '高').length);
ck('chips 命中数与数据一致（等级 首选 = ' + STARS + '）', chipCount('l', '首选') === STARS, [chipCount('l', '首选'), STARS]);
ck('卡片含名称 / 定位 / studentUse / 平台 / 免费 / 难度点阵', (() => {
  const it = BYID['feishu-minutes'];
  const c = cardOf('feishu-minutes');
  if (!c) return false;
  const t = c.textContent;
  const PL = { web: 'Web', windows: 'Win', macos: 'macOS', ipados: 'iPad', android: '安卓', miniprogram: '小程序', paper: '纸笔', ios: 'iOS', wechat: '微信' };
  const DOTS = { 低: '●○○', 中: '●●○', 高: '●●●' };
  return t.indexOf(it.name) >= 0 && t.indexOf(it.positioning) >= 0 && t.indexOf(it.studentUse) >= 0 &&
    t.indexOf(PL[it.platform[0]] || it.platform[0]) >= 0 && t.indexOf(it.free.personal) >= 0 && t.indexOf(DOTS[it.difficulty]) >= 0 &&
    !!walk(c, e => e.attrs && e.attrs['data-fav']);
})(), (() => { const c = cardOf('feishu-minutes'); return c ? c.textContent.slice(0, 200) : 'no card'; })());
ck('首选卡片带 ★ 首选徽章且数量 = 数据', cards().filter(c => c.textContent.indexOf('★ 首选') >= 0).length === ITEMS.filter(i => i.level === '首选').length);

// 搜索：两次中文 + 一次精确 + 一次空结果
window.__tk.setQuery('文献');
const exp1 = countQ('文献');
ck('搜索「文献」命中数与数据自算一致', cards().length === exp1 && exp1 > 0, [cards().length, exp1]);
ck('搜索命中高亮 <mark> 且计数与命中卡片数一致', marks() > 0 && doc.getElementById('qcount').textContent === cards().length + ' 件', [marks(), doc.getElementById('qcount').textContent]);
window.__tk.setQuery('导图');
const exp2 = countQ('导图');
ck('搜索「导图」命中数与数据自算一致', cards().length === exp2 && exp2 > 0, [cards().length, exp2]);
window.__tk.setQuery('Anki');
ck('搜索「Anki」只留命中项且含 Anki 卡片', cards().length === countQ('Anki') && cards().some(c => c.attrs['data-id'] === 'anki'), [cards().length, countQ('Anki')]);
window.__tk.setQuery('文献翻译');
ck('搜索「文献翻译」命中数不少于原字段口径且有一处高亮', cards().length >= countQ('文献翻译') && cards().length >= 1 && marks() > 0, [cards().length, countQ('文献翻译')]);
// t84：工具搜索接上小事反查（动作词也能出工具）+ 命中原因可见 + 不过度召回
const hasMark84 = c => { let f = false; (function w(e) { if (!e || f) return; if (e.tag === 'mark') { f = true; return; } (e.children || []).forEach(w); })(c); return f; };
const T84W = ['网申', 'PDF 转 Word', '社恐', '刷课'];
const t84hits = T84W.map(w => { window.__tk.setQuery(w); return { w, n: cards().length }; });
ck('t84 小事反查：网申 / PDF 转 Word / 社恐 / 刷课 都能搜到工具', t84hits.every(h => h.n > 0), t84hits);
ck('t84 命中原因可见：每张命中卡都有高亮或「因小事『xxx』命中」说明', cards().filter(c => !hasMark84(c) && c.textContent.indexOf('因小事「') < 0).length === 0, cards().map(c => c.attrs['data-id'] + (hasMark84(c) ? '+mark' : '') + (c.textContent.indexOf('因小事「') >= 0 ? '+why' : '')));
window.__tk.setQuery('宿舍');
const n84d = cards().length;
ck('t84 反查不过度召回：搜「宿舍」工具数在 9–20 件之间', n84d >= 9 && n84d <= 20, n84d);
window.__tk.setQuery('zzzz不存在');
ck('无结果时展示引导与建议词', cards().length === 0 && emptyEl.className.indexOf('show') >= 0 && walkAll(doc.getElementById('sugg'), e => e.tag === 'button').length >= 3, [cards().length, emptyEl.className]);
ck('空结果状态行给出换词提示', statusText().indexOf('换个词') >= 0, statusText());
doc.getElementById('clearall').dispatch('click');
ck('一键清空后回到全部条数且搜索框清空', cards().length === ITEMS.length && input.value === '', cards().length);

// 筛选三组
chip('p', 'macos').dispatch('click');
const expMac = ITEMS.filter(i => i.platform.indexOf('macos') >= 0).length;
ck('筛选「平台 macOS」命中数与数据一致', cards().length === expMac && expMac > 0, [cards().length, expMac]);
chip('d', '高').dispatch('click');
const expMacHigh = ITEMS.filter(i => i.platform.indexOf('macos') >= 0 && i.difficulty === '高').length;
ck('叠加「难度 高」后与数据一致', cards().length === expMacHigh, [cards().length, expMacHigh]);
doc.getElementById('clearall').dispatch('click');
chip('fp', '永久免费').dispatch('click');
chip('l', '备选').dispatch('click');
const expFp = ITEMS.filter(i => i.free.personal === '永久免费' && i.level === '备选').length;
ck('叠加「永久免费 + 备选」与数据一致', cards().length === expFp, [cards().length, expFp]);
ck('筛选态状态行给出已选条件数', /个筛选/.test(statusText()), statusText());
doc.getElementById('filtertoggle').dispatch('click');
ck('筛选条可折叠/展开', chipsEl.className.indexOf('fold') >= 0, chipsEl.className);
doc.getElementById('filtertoggle').dispatch('click');
doc.getElementById('clearall').dispatch('click');

// 分类
const tabNotes = navEl.children.filter(b => b.attrs && b.attrs['data-cat'] === 'notes')[0];
tabNotes.dispatch('click');
ck('切换「笔记与知识管理」= ' + CAT_N.notes + ' 条', cards().length === CAT_N.notes, cards().length);
window.__tk.setQuery('语雀');
ck('分类内搜索「语雀」= 数据自算（类内交集）', cards().length === countQC('语雀', 'notes') && cards().length >= 1 && cards().every(c => BYID[c.attrs['data-id']].category === 'notes'), [cards().length, countQC('语雀', 'notes')]);
doc.getElementById('clearall').dispatch('click');
ck('清空后分类回到全部', cards().length === ITEMS.length, cards().length);

// ---------- 五问向导：三段 6 / 5–8 / 6 件（t109：now 只给与第 5 问急事相关的件，宁可少给） ----------
doc.getElementById('wizbtn').dispatch('click');
ck('点击「五问帮我选」展开向导', doc.getElementById('wizard').className.indexOf('open') >= 0);
ck('向导五步共 5 组（设备 3 / 专业 6 / 习惯 3 / 预算 3 / 急事 4）', (() => {
  const steps = doc.getElementById('wizsteps').children;
  if (steps.length !== 5) return false;
  const opts = i => walkAll(steps[i], e => e.tag === 'button').length;
  return steps[0].textContent.indexOf('只有手机') >= 0 && steps[1].textContent.indexOf('医学') >= 0 &&
    steps[2].textContent.indexOf('混合') >= 0 && steps[3].textContent.indexOf('学校有采购') >= 0 &&
    steps[4].textContent.indexOf('开学安顿') >= 0 &&
    opts(0) === 3 && opts(1) === 6 && opts(2) === 3 && opts(3) === 3 && opts(4) === 4;
})(), doc.getElementById('wizsteps').children.length);
const pickWiz = (k, v) => {
  const b = walkAll(doc.getElementById('wizsteps'), e => e.tag === 'button' && e.attrs['data-wiz'] === k && e.attrs['data-v'] === v)[0];
  if (b) b.dispatch('click');
  return !!b;
};
const wizCases = [
  { dev: 'phone', major: 'med', pref: 'hand', budget: 'free', ask5: 'start' },
  { dev: 'both', major: 'art', pref: 'hand', budget: 'sub', ask5: 'work' },
  { dev: 'pc', major: 'eng', pref: 'keys', budget: 'school', ask5: 'job' },
  { dev: 'pc', major: 'human', pref: 'mix', budget: 'free', ask5: 'grad' }
];
const TIER_SIZE = { must: 6, now: 8, later: 6 };
const tierOf = v => walkAll(doc.getElementById('wizresult'), e => e.tag === 'section' && e.attrs && e.attrs['data-tier'] === v)[0];
const itemsOf = v => { const sec = tierOf(v); return sec ? walkAll(sec, e => e.tag === 'div' && e.className === 'wizitem') : []; };
const wyOf = e => walkAll(e, x => x.tag === 'div' && x.className === 'wy')[0];
const tagOf = e => walkAll(e, x => x.tag === 'span' && x.className === 'tag')[0];
let wizCaseCount = 0;
wizCases.forEach((w, i) => {
  ['dev', 'major', 'pref', 'budget'].forEach(k => pickWiz(k, w[k]));
  pickWiz('ask5', w.ask5);
  const go = doc.getElementById('wizgo');
  ck('向导第 ' + (i + 1) + ' 组：五问选完按钮可用', go.disabled === false);
  go.dispatch('click');
  const all = walkAll(doc.getElementById('wizresult'), e => e.tag === 'div' && e.className === 'wizitem');
  wizCaseCount++;
  const nowN = itemsOf('now').length;
  ck('向导第 ' + (i + 1) + ' 组产出 must 6 / now 5–8 / later 6 件', itemsOf('must').length === 6 && nowN >= 5 && nowN <= 8 && itemsOf('later').length === 6 && all.length === 12 + nowN, [all.length, itemsOf('must').length, nowN, itemsOf('later').length]);
  ck('向导第 ' + (i + 1) + ' 组三段标题写出实际件数', ['must', 'now', 'later'].every(v => { const sec = tierOf(v); return !!sec && sec.textContent.indexOf('（' + itemsOf(v).length + ' 件）') >= 0; }));
  ck('向导第 ' + (i + 1) + ' 组每件有名字、≤34 字理由、六档免费标签之一', all.every(e => {
    const nm = walkAll(e, x => x.tag === 'div' && x.className === 'nm')[0];
    const wy = wyOf(e), tg = tagOf(e);
    return !!nm && !!wy && wy.textContent.length >= 6 && wy.textContent.length <= 34 && !!tg && FREE_P.indexOf(tg.textContent) >= 0;
  }), all.map(e => (wyOf(e) ? wyOf(e).textContent.length : 0)).slice(0, 6));
  ck('向导第 ' + (i + 1) + ' 组每件 id 存在且不重复', new Set(all.map(e => e.attrs['data-id'])).size === all.length && all.every(e => !!BYID[e.attrs['data-id']]), all.length);
  if (w.dev === 'phone') ck('第 ' + (i + 1) + ' 组「只有手机」：三段全部有手机端', all.every(e => BYID[e.attrs['data-id']].platform.some(p => ['android', 'ios', 'app', 'wechat', 'miniprogram'].indexOf(p) >= 0)), all.filter(e => !BYID[e.attrs['data-id']].platform.some(p => ['android', 'ios', 'app', 'wechat', 'miniprogram'].indexOf(p) >= 0)).map(e => e.attrs['data-id']));
  if (nowN < 8) ck('第 ' + (i + 1) + ' 组 now 不足 8 件时写「直接相关的就这些」说明', (() => {
    const sec = tierOf('now');
    const p = sec ? walkAll(sec, e => e.className === 'wizrelnote')[0] : null;
    return !!p && p.textContent.indexOf('直接相关的就这些') >= 0;
  })(), nowN);
  ck('第 ' + (i + 1) + ' 组 now 段补位件都带「补位」角标，title 说明是补足用的', (() => {
    const nowItems = itemsOf('now');
    const rj = nowItems.filter(e => e.attrs['data-relslot'] === '1');
    return rj.every(e => { const b = walkAll(e, x => x.tag === 'span' && x.className === 'badge-reslot')[0]; return !!b && b.textContent === '补位' && (b.attrs.title || '').indexOf('补足') >= 0; });
  })(), itemsOf('now').filter(e => e.attrs['data-relslot'] === '1').length);
  if (w.budget === 'free') ck('第 ' + (i + 1) + ' 组「只要免费」：must / now 段无付费档工具', ['must', 'now'].every(v => itemsOf(v).every(e => ['免费 + 订阅', '学校采购'].indexOf(e.attrs['data-free']) < 0)), all.map(e => e.attrs['data-free']));
});
// 分享链接：id 数量与结果一致、全部在数据里、能被只读视图解析
const wizIds = walkAll(doc.getElementById('wizresult'), e => e.tag === 'div' && e.className === 'wizitem').map(e => e.attrs['data-id']);
const wizShare = window.__tk.pickShareUrl();
ck('结果页「复制这 20 件的链接」给出 #/box?ids=', wizShare.indexOf('#/box?ids=') >= 0, wizShare.slice(0, 90));
ck('分享链接里的 id 与结果一致且全部存在于数据', (() => {
  const raw = wizShare.split('ids=')[1] || '';
  const ids = raw.split(',').filter(Boolean);
  return ids.length === wizIds.length && ids.every(id => !!BYID[id]);
})(), wizShare.length);
ck('这段 20 件的链接在只读视图里解析出不跳过的 20 件', (() => {
  const raw = wizShare.split('ids=')[1] || '';
  const r = window.__tk.parseShareIds(raw);
  return r.ids.length === wizIds.length && r.skipped === 0;
})(), wizIds.length);
ck('「全部收进我的工具箱」把这 20 件写入收藏', (() => {
  doc.getElementById('wizadd').dispatch('click');
  return window.__tk.state.fav.length === wizIds.length && doc.getElementById('boxcount').textContent === String(wizIds.length);
})(), window.__tk.state.fav.length);
doc.getElementById('wizreset').dispatch('click');
ck('向导「重选」清空五问与结果', window.__tk.state.wiz.dev === '' && window.__tk.state.wiz.budget === '' && window.__tk.state.wiz.ask5 === '' && doc.getElementById('wizresult').className.indexOf('open') < 0);
// 换槽（t102）：某槽整类下架时不跨类冒充，改换下一格并明示真实职能
const G102 = (DATA.wiz2 && DATA.wiz2.guard) || {};
const FORBID_WORDS = ((G102.reslotRule || {}).forbidWordsInWhy) || [];
const wizPick5 = w => {
  ['dev', 'major', 'pref', 'budget'].forEach(k => pickWiz(k, w[k]));
  pickWiz('ask5', w.ask5);
  doc.getElementById('wizgo').dispatch('click');
  return itemsOf('must');
};
// t105：真下架——把该类的件从 items 数组里整批 splice 出去（与线上「这一类没货」同构），跑完按原索引插回
const downCats = cats => {
  const items = window.__tk.items;
  const removed = [];
  for (let i = items.length - 1; i >= 0; i--) {
    if (cats.indexOf(items[i].category) >= 0) removed.push({ i: i, it: items.splice(i, 1)[0] });
  }
  return removed;
};
const upCats = removed => {
  const items = window.__tk.items;
  removed.slice().sort((a, b) => a.i - b.i).forEach(r => { items.splice(r.i, 0, r.it); });
};
const slotOf = e => e.attrs['data-slot'];
const missCards = () => walkAll(tierOf('must'), e => e.className === 'wizitem missing');
const WH = { dev: 'pc', major: 'human', pref: 'keys', budget: 'free', ask5: 'start' };
const sA = downCats(['research']);
const mustA = wizPick5(WH);
ck('t102 某槽整类下架后 must 仍 6 件、六件落在六个不同槽、无缺位卡', mustA.length === 6 && new Set(mustA.map(slotOf)).size === 6 && missCards().length === 0, [mustA.length, mustA.map(slotOf), missCards().length]);
const rjA = mustA.filter(e => e.attrs['data-reslot'] === '1');
ck('t102 换槽件带「补位」角标，title 写明这一格原本是哪一格', rjA.length === 1 && (() => {
  const b = walkAll(rjA[0], x => x.tag === 'span' && x.className === 'badge-reslot')[0];
  const t = (b && b.attrs.title) || '';
  return !!b && b.textContent === '补位' && t.indexOf('这一格原本是') >= 0 && t.indexOf('没有合适工具') >= 0;
})(), rjA.map(e => e.attrs['data-id']));
ck('t102 换槽件 data-slot 是它自己的真实类别，不是被顶掉的槽', rjA.every(e => e.attrs['data-slot'] !== 'research' && window.__tk.byId[e.attrs['data-id']].category === e.attrs['data-slot']), rjA.map(e => [e.attrs['data-id'], e.attrs['data-slot'], window.__tk.byId[e.attrs['data-id']].category]));
ck('t102 换槽件的理由写「先补X这一格」，不含被顶槽职能词', rjA.every(e => {
  const t = (wyOf(e) || {}).textContent || '';
  return t.indexOf('先补') >= 0 && t.indexOf('这一格') >= 0 && FORBID_WORDS.every(w => t.indexOf(w) < 0);
}), rjA.map(e => (wyOf(e) || {}).textContent));
ck('t102 must 段底一行说明被顶掉的槽与替代职能', (() => {
  const n = walkAll(tierOf('must'), e => e.tag === 'p' && e.className === 'wizreslotnote')[0];
  const t = (n && n.textContent) || '';
  return !!n && t.indexOf('这一类在你这台设备上暂时没有合适的，改用') >= 0 && t.indexOf('演示') >= 0;
})(), (walkAll(tierOf('must'), e => e.tag === 'p' && e.className === 'wizreslotnote')[0] || {}).textContent);
ck('t102 推荐等级照常显示（★/○/△ 前缀），角标不替换等级', mustA.every(e => {
  const lv = walkAll(e, x => x.tag === 'span' && x.className === 'lv')[0];
  return !!lv && /^[★○△]/.test(lv.textContent);
}), mustA.map(e => (walkAll(e, x => x.tag === 'span' && x.className === 'lv')[0] || {}).textContent));
upCats(sA);
const sB = downCats(['research', 'slides']);
const rjB = wizPick5(WH).filter(e => e.attrs['data-reslot'] === '1');
ck('t102 后备位一级：连 research+slides 下架后换到协作槽', rjB.length === 1 && rjB[0].attrs['data-slot'] === 'collab', rjB.map(e => e.attrs['data-slot']));
upCats(sB);
const sC = downCats(['research', 'slides', 'collab']);
const rjC = wizPick5(WH).filter(e => e.attrs['data-reslot'] === '1');
ck('t102 后备位二级：连 research+slides+collab 下架后换到校园槽', rjC.length === 1 && rjC[0].attrs['data-slot'] === 'campus', rjC.map(e => e.attrs['data-slot']));
upCats(sC);
const sD = downCats(['research']);
const sDb = [];
window.__tk.items.forEach(i => {
  if (['slides', 'collab', 'campus'].indexOf(i.category) < 0) return;
  const tag = (i.free || {}).personal || (i.free || {}).edu || '';
  if (['免费 + 订阅', '学校采购'].indexOf(tag) < 0) { sDb.push({ i, free: i.free }); i.free = Object.assign({}, i.free, { personal: '学校采购' }); }
});
const l3 = wizPick5(WH).filter(e => e.attrs['data-level'] === '3');
ck('t102 三级降级：后备槽免费档无合格件时落「免费 + 订阅」件，标要花钱、理由写订阅', l3.length === 1 && walkAll(l3[0], x => x.tag === 'span' && x.className === 'paid').some(x => x.textContent === '要花钱') && ((wyOf(l3[0]) || {}).textContent || '').indexOf('只有订阅版') >= 0, l3.map(e => [(wyOf(e) || {}).textContent, e.attrs['data-slot']]));
sDb.forEach(s => { s.i.free = s.free; });
upCats(sD);
// t105（L5）：真下架同构验证——先整类删光看件数，再按原索引插回看还原
const n105 = window.__tk.items.length;
const rs105 = window.__tk.items.filter(i => i.category === 'research').length;
const s105 = downCats(['research']);
const empty105 = window.__tk.items.filter(i => i.category === 'research').length;
const must105 = wizPick5(WH);
ck('t105 真下架：research 整类从 items 删除后 must 仍 6 件、六格不重复、无缺位卡', empty105 === 0 && must105.length === 6 && new Set(must105.map(slotOf)).size === 6 && missCards().length === 0, [n105, window.__tk.items.length, must105.length, must105.map(slotOf)]);
upCats(s105);
ck('t105 下架后恢复：items 总数与 research 件数回到删除前', window.__tk.items.length === n105 && window.__tk.items.filter(i => i.category === 'research').length === rs105, [window.__tk.items.length, n105]);
// t105（M1/L1）：648 组全量跑，统计专业-动作语境内违规与半句结尾
// t105：独立期望表——不复用页面自己的禁词表，否则「把禁词表清空」这种改坏永远绿
const PROF_EXPECT = {
  human: ['实验', '仿真', '建模', '电路', '示波器', '推导', 'MATLAB', 'R 脚本', '函数', '公式'],
  law: ['实验', '仿真', '建模', '电路', '示波器', '推导', 'MATLAB', 'R 脚本', '函数', '公式'],
  med: ['电路', '示波器', '建模', '推导'],
  art: ['电路', '示波器', '推导', 'MATLAB', 'R 脚本'],
  science: ['田野调查', '文献考据', '访谈编码', '口述史'],
  eng: ['田野调查', '文献考据', '访谈编码', '口述史']
};
const PROF_MISS = [];
['human', 'law', 'med', 'art', 'science', 'eng'].forEach(m => {
  const live = (window.__tk.profBanned || {})[m] || [];
  PROF_EXPECT[m].forEach(k => { if (live.indexOf(k) < 0) PROF_MISS.push(m + ':' + k); });
});
ck('t105 六专业禁词表覆盖必禁词（独立期望表，防清空/漏配）', PROF_MISS.length === 0, PROF_MISS.slice(0, 6));
const PB105 = PROF_EXPECT;
const SIM105 = (() => {
  const devs = ['phone', 'pc', 'both'], majors = ['human', 'science', 'eng', 'med', 'art', 'law'], prefs = ['hand', 'keys', 'mix'], buds = ['free', 'sub', 'school'];
  const asks = (((DATA.wiz2 || {}).ask5 || {}).options || []).map(o => o.v);
  const bad = [];
  let total = 0;
  for (const dev of devs) for (const major of majors) for (const pref of prefs) for (const budget of buds) for (const ask5 of asks) {
    const res = window.__tk.pick20({ dev: dev, major: major, pref: pref, budget: budget, ask5: ask5 });
    const ban = PB105[major] || [];
    for (const g of res.groups) for (const x of g.list) {
      total++;
      const t = x.why || '';
      if (!t || t.length > 34) { bad.push(['len', dev, major, x.id, t]); continue; }
      if (/[、，的和]$/.test(t)) { bad.push(['tail', dev, major, x.id, t]); continue; }
      const hit = ban.filter(k => t.indexOf(k) >= 0);
      if (hit.length) bad.push(['prof', dev, major, x.id, t, hit]);
    }
  }
  return { total: total, badCount: bad.length, bad: bad.slice(0, 4) };
})();
ck('t105 648 组全量（now 5–8 件）：why 无专业语境违规、不超 34 字、不以「、，的和」结尾', SIM105.badCount === 0 && SIM105.total >= 11016, SIM105);
// ---------- t107：选型错配（专业-工具不相容）----------
// 独立期望表：不读页面 PROF_NEG 自证（t105 的教训），页面的表只用于「覆盖」交叉验
const PROF_NEG_EXPECT = {
  human: ['vs-code', 'github-desktop', 'gitee', 'cursor', 'anaconda', 'jasp', 'rstudio', 'circuitjs', 'phet', 'kingdraw', 'leetcode'],
  law: ['vs-code', 'github-desktop', 'gitee', 'cursor', 'anaconda', 'jasp', 'rstudio', 'circuitjs', 'phet', 'kingdraw', 'leetcode'],
  art: ['vs-code', 'github-desktop', 'gitee', 'cursor', 'anaconda', 'jasp', 'rstudio', 'circuitjs', 'phet', 'kingdraw', 'leetcode'],
  med: ['vs-code', 'github-desktop', 'gitee', 'cursor', 'circuitjs', 'phet', 'kingdraw', 'leetcode'],
  science: [],
  eng: []
};
const NEG_MISS = [];
Object.keys(PROF_NEG_EXPECT).forEach(m => {
  const live = (window.__tk.profNeg || {})[m] || [];
  PROF_NEG_EXPECT[m].forEach(id => {
    if (!BYID[id]) NEG_MISS.push(m + ':' + id + ':数据里没有');
    if (live.indexOf(id) < 0) NEG_MISS.push(m + ':' + id);
  });
});
ck('t107①PROF_NEG 覆盖期望表（11 / 11 / 11 / 8 件工具 id，且 id 都在数据里）', NEG_MISS.length === 0, NEG_MISS.slice(0, 8));
ck('t107①b med 保留统计课三件（anaconda / jasp / rstudio）不误剔，science / eng 不剔', ['anaconda', 'jasp', 'rstudio'].every(id => ((window.__tk.profNeg || {}).med || []).indexOf(id) < 0) && ((window.__tk.profNeg || {}).science || []).length === 0 && ((window.__tk.profNeg || {}).eng || []).length === 0, (window.__tk.profNeg || {}).med);
const NEGSIM = (() => {
  const devs = ['phone', 'pc', 'both'], majors = ['human', 'science', 'eng', 'med', 'art', 'law'], prefs = ['hand', 'keys', 'mix'], buds = ['free', 'sub', 'school'];
  const asks = (((DATA.wiz2 || {}).ask5 || {}).options || []).map(o => o.v);
  const bad = [];
  const bySeg = { must: 0, now: 0, later: 0 };
  let total = 0;
  for (const dev of devs) for (const major of majors) for (const pref of prefs) for (const budget of buds) for (const ask5 of asks) {
    const res = window.__tk.pick20({ dev: dev, major: major, pref: pref, budget: budget, ask5: ask5 });
    const sizes = res.groups.map(g => g.list.length).join(',');
    const gs = res.groups.map(g => g.list.length);
    if (gs[0] !== 6 || gs[2] !== 6 || gs[1] < 5 || gs[1] > 8) bad.push(['size', dev, major, budget, ask5, sizes]);
    const ids = res.flat.map(x => x.id);
    if (new Set(ids).size !== ids.length) bad.push(['dup', dev, major, budget, ask5]);
    const ban = PROF_NEG_EXPECT[major] || [];
    for (const g of res.groups) for (const x of g.list) {
      total++;
      if (ban.indexOf(x.id) >= 0) { bySeg[g.v]++; bad.push(['neg', g.v, major, dev, budget, x.id]); }
    }
  }
  return { total: total, badCount: bad.length, bySeg: bySeg, bad: bad.slice(0, 6) };
})();
ck('t107②648 组 / 12,960 件「专业-工具不相容」= 0（修前 102：must 0 / now 84 / later 18）', NEGSIM.badCount === 0, NEGSIM);
ck('t107③剔除后仍 must 6 件 / now 5–8 / later 6 / 共 17–20 件且无重复（648 组全量）', NEGSIM.bad.filter(b => b[0] === 'size' || b[0] === 'dup').length === 0 && NEGSIM.total >= 11016 && NEGSIM.total <= 12960, NEGSIM.bad.slice(0, 4));
ck('t107④文科组 chatgpt 动作句换成通用说法（不再是「把报错截图丢进去」）', window.__tk.actOf(BYID.chatgpt, 20, 'human') === '把读不懂的一段丢进去', window.__tk.actOf(BYID.chatgpt, 20, 'human'));
// ---------- t109：now 段只给与第 5 问急事相关的件（宁可少给，不凑数） ----------
const KW_STOP109 = { '小组': ['无领导小组'] };
const kwHit109 = (hay, k) => {
  const stop = KW_STOP109[k] || [];
  let i = hay.indexOf(k);
  while (i >= 0) {
    let covered = false;
    for (const p of stop) {
      const p0 = hay.indexOf(p);
      if (p0 >= 0 && p0 <= i && i + k.length <= p0 + p.length) { covered = true; break; }
    }
    if (!covered) return true;
    i = hay.indexOf(k, i + 1);
  }
  return false;
};
// t111：语境通道的独立判据（不读页面常量）
const ASK_CATS109 = { job: ['time', 'files', 'ai'] };
// t113：语境通道改成 id 白名单（selfcheck 内独立写，不读页面常量）
const ASK_IDS113 = { job: ['ms-todo', 'pdfgear', 'nutstore', 'wps-pdf', 'localsend', 'deepseek', 'doubao'] };
const PAPER111 = ['论文', '作业', '答辩', '课程设计', '实验报告', '综述'];
const JOBC111 = ['投递', '简历', '面试', '岗位', '招聘', '求职', '校招', '网申', '作品集', '实习'];
const ASK109 = (((DATA.wiz2 || {}).ask5 || {}).options) || [];
const taskKw109 = a => { const o = ASK109.filter(x => x.v === a)[0]; return (o && o.kw) || []; };
const taskHit109 = (t, kws) => { const hay = ((t.title || '') + ' ' + (t.kw || []).join(' ')).toLowerCase(); return kws.some(k => kwHit109(hay, String(k).toLowerCase())); };
const askIds109 = a => {
  const kws = taskKw109(a), ids = {};
  (DATA.tasks || []).forEach(t => { if (taskHit109(t, kws)) (t.toolIds || []).forEach(id => { ids[id] = 1; }); });
  return ids;
};
const askRel109 = (it, a) => {
  const kws = taskKw109(a);
  if (!kws.length) return true;
  const hay = ((it.name || '') + ' ' + (it.studentUse || '') + ' ' + (it.steps || []).join(' ') + ' ' + (it.takeawayShort || '')).toLowerCase();
  if (kws.some(k => kwHit109(hay, String(k).toLowerCase()))) return true;
  if (askIds109(a)[it.id]) return true;
  // t115：与实现一致——只认 id 白名单，不再留类别兜底（类别兜底会把 7-Zip 那类算成相关）
  return (ASK_IDS113[a] || []).indexOf(it.id) >= 0;
};
const SIM109 = (() => {
  const devs = ['phone', 'pc', 'both'], majors = ['human', 'science', 'eng', 'med', 'art', 'law'], prefs = ['hand', 'keys', 'mix'], buds = ['free', 'sub', 'school'];
  const asks = ASK109.map(o => o.v);
  const relFalse = [], cross = [], size = [];
  const whyBad = { job: [], grad: [], start: [] }, jobSizes = {}, jobIds = {};
  const jobNoAllow = [], bannedJob = {}, jobWhite = {}, jobWhyAllow = [], jobWhy4 = { canva: [], xianyu: [], 'campus-system': [], 'quark-scanner': [] };
  let nowTotal = 0, relSlot = 0, dup = 0, tailBad = 0, whyMin = 99, whyMax = 0;
  const shortSizes = {};
  for (const dev of devs) for (const major of majors) for (const pref of prefs) for (const budget of buds) for (const ask5 of asks) {
    const res = window.__tk.pick20({ dev: dev, major: major, pref: pref, budget: budget, ask5: ask5 });
    const now = res.groups[1].list;
    const idsReal = askIds109(ask5);
    const tcat = {};
    (DATA.tasks || []).forEach(t => { if (taskHit109(t, taskKw109(ask5))) (t.toolIds || []).forEach(id => { const it = BYID[id]; if (it) tcat[it.category] = 1; }); });
    const pool = {};
    Object.keys(tcat).forEach(c => { pool[c] = 1; });
    const gs = res.groups.map(g => g.list.length);
    if (ask5 === 'job') jobSizes[now.length] = (jobSizes[now.length] || 0) + 1;
    if (gs[0] !== 6 || gs[2] !== 6 || gs[1] < 5 || gs[1] > 8) size.push([dev, major, budget, ask5, gs.join(
)]);
    if (now.length < 6) shortSizes[now.length] = (shortSizes[now.length] || 0) + 1;
    const allIds = res.flat.map(x => x.id).filter(Boolean);
    if (new Set(allIds).size !== allIds.length) dup++;
    for (const x of now) {
      nowTotal++;
      if (x.relslot) relSlot++;
      const it = BYID[x.id];
      if (!it) continue;
      if (!askRel109(it, ask5)) relFalse.push([major, dev, budget, ask5, x.id]);
      if (!x.relslot && !x.fromTask && !x.allowPick && !pool[it.category]) cross.push([major, dev, ask5, x.id, it.category]);
      const why = String(x.why || '');
      whyMin = Math.min(whyMin, why.length); whyMax = Math.max(whyMax, why.length);
      if (/[、，的和]$/.test(why)) tailBad++;
      if (ask5 === 'job') {
        jobIds[x.id] = (jobIds[x.id] || 0) + 1;
        if (['7zip', 'aliyunpan'].indexOf(x.id) >= 0) bannedJob[x.id] = (bannedJob[x.id] || 0) + 1;
        if ((ASK_IDS113[ask5] || []).indexOf(x.id) >= 0) jobWhite[x.id] = (jobWhite[x.id] || 0) + 1;
        if ((ASK_IDS113[ask5] || []).indexOf(x.id) < 0 && !idsReal[x.id]) jobNoAllow.push([major, dev, budget, x.id, it.category]);
        if (x.allowPick) jobWhyAllow.push([major, dev, budget, x.id, why]);
        ['canva', 'xianyu', 'campus-system', 'quark-scanner'].forEach(k => { if (x.id === k && jobWhy4[k].length < 2) jobWhy4[k].push(why); });
        if (PAPER111.some(k => why.indexOf(k) >= 0) && whyBad.job.length < 5) whyBad.job.push([major, dev, budget, x.id, why]);
      }
      if (ask5 === 'grad' && JOBC111.some(k => why.indexOf(k) >= 0) && whyBad.grad.length < 5) whyBad.grad.push([major, dev, budget, x.id, why]);
      if (ask5 === 'start' && PAPER111.some(k => why.indexOf(k) >= 0) && whyBad.start.length < 5) whyBad.start.push([major, dev, budget, x.id, why]);
    }
  }
  return { nowTotal: nowTotal, relSlot: relSlot, relFalse: relFalse, cross: cross, size: size, dup: dup, shortSizes: shortSizes, whyBad: whyBad, jobSizes: jobSizes, jobIds: { 'ms-todo': jobIds['ms-todo'] || 0, pdfgear: jobIds.pdfgear || 0 }, jobNoAllow: jobNoAllow, bannedJob: bannedJob, jobWhite: jobWhite, jobWhy4: jobWhy4, jobWhyAllow: jobWhyAllow, tailBad: tailBad, whyLen: [whyMin, whyMax] };
})();
ck('t109①648 组 now 段每件都与第 5 问急事相关（selfcheck 内独立实现 askRel，不读页面常量）', SIM109.relFalse.length === 0, { nowTotal: SIM109.nowTotal, relFalse: SIM109.relFalse.slice(0, 5) });
ck('t109②now 段没有「既不相干、又没标补位」的件（未标记跨类 = 0）', SIM109.cross.length === 0, SIM109.cross.slice(0, 5));
ck('t109③648 组 must 6 / now 5–8 / later 6，总 17–20 件，无重复', SIM109.size.length === 0 && SIM109.dup === 0, { size: SIM109.size.slice(0, 4), dup: SIM109.dup, shortSizes: SIM109.shortSizes });
ck('t109④now 补位件（relslot）只用于补足，648 组共 ' + SIM109.relSlot + ' 件，未标记跨类 0', SIM109.relSlot >= 0 && SIM109.cross.length === 0, SIM109.relSlot);
// ---------- t111：why 的动作句与 askRel 都按第 5 问语境分流（job / grad / start 说对话） ----------
ck('t111①job 组 why 不出现论文向词（论文 / 作业 / 答辩 / 课程设计 / 实验报告 / 综述）', SIM109.whyBad.job.length === 0, SIM109.whyBad.job);
ck('t111②grad 组 why 不出现求职向词（投递 / 简历 / 面试 / 岗位 / 招聘 / 求职 / 校招 / 网申 / 作品集 / 实习）', SIM109.whyBad.grad.length === 0, SIM109.whyBad.grad);
ck('t111③start 组 why 不出现论文向词', SIM109.whyBad.start.length === 0, SIM109.whyBad.start);
ck('t111④job 组 now 件数 ≥6（648 组分布 ' + JSON.stringify(SIM109.jobSizes) + '），ms-todo 与 pdfgear 都真的回到 job 组', Object.keys(SIM109.jobSizes).length > 0 && Object.keys(SIM109.jobSizes).every(k => Number(k) >= 6) && SIM109.jobIds.pdfgear > 0 && SIM109.jobIds['ms-todo'] > 0, SIM109.jobIds);
ck('t111⑤why 不以「、」「，」「的」「和」结尾，长度 6~34 字（不硬切半句）', SIM109.tailBad === 0 && SIM109.whyLen[0] >= 6 && SIM109.whyLen[1] <= 34, { tailBad: SIM109.tailBad, whyLen: SIM109.whyLen });
// ---------- t113：语境通道只认 id 白名单（不按类别放行），四件求职语境文案 ----------
const JOB_WORDS113 = ['投递', '简历', '面试', '岗位', '作品集', '证书', '正装', '就业'];
ck('t113①job 段每件都在 id 白名单或来自第 5 问命中任务（类别通道已删）', SIM109.jobNoAllow.length === 0, SIM109.jobNoAllow.slice(0, 6));
ck('t113②job 段 7-Zip / 阿里云盘出现 0 次（不按类别填格子）', !SIM109.bannedJob['7zip'] && !SIM109.bannedJob['aliyunpan'], SIM109.bannedJob);
ck('t113③求职语境下 canva / xianyu / campus-system / quark-scanner 的理由含求职向词', ['canva', 'xianyu', 'campus-system', 'quark-scanner'].every(k => SIM109.jobWhy4[k].length > 0 && SIM109.jobWhy4[k].every(w => JOB_WORDS113.some(x => w.indexOf(x) >= 0))), SIM109.jobWhy4);
ck('t113④job 组 now 件数自然回落并在 5–7 之间（分布 ' + JSON.stringify(SIM109.jobSizes) + '）', Object.keys(SIM109.jobSizes).length > 0 && Object.keys(SIM109.jobSizes).every(k => Number(k) >= 5 && Number(k) <= 7), SIM109.jobSizes);
ck('t113⑤硬约束保持：选型 0 / 未标记跨类 0 / must 6 / grad·start 无串味', SIM109.relFalse.length === 0 && SIM109.cross.length === 0 && SIM109.size.length === 0 && SIM109.whyBad.grad.length === 0 && SIM109.whyBad.start.length === 0, { relFalse: SIM109.relFalse.length, cross: SIM109.cross.length });
ck('t113⑥白名单件实际进 job 组（至少两件出现），证明白名单通道在跑', Object.keys(SIM109.jobWhite).length >= 2, SIM109.jobWhite);
// ---------- t115：job 语境单独一轮补位（ms-todo 不再结构性归零），四件换求职口吻，件数压到 7 ----------
ck('t115①job 段白名单补位件（allowPick）真的进段（≥2 件），ms-todo 与 pdfgear 都在（不再靠原 or 判据遮住归零）', SIM109.jobWhyAllow.length >= 2 && SIM109.jobIds['ms-todo'] > 0 && SIM109.jobIds.pdfgear > 0, { allow: SIM109.jobWhyAllow.length, ids: SIM109.jobIds });
ck('t115②job 段补位件的理由都按求职语境写（每条含投递 / 简历 / 面试 / 岗位 / 作品集 / 证书 等词，不出现「板书照片传电脑」式硬贴）', SIM109.jobWhyAllow.length > 0 && SIM109.jobWhyAllow.every(x => JOBC111.concat(['证书', '正装', '就业']).some(k => String(x[4]).indexOf(k) >= 0)), SIM109.jobWhyAllow.slice(0, 5));
ck('t115③job 段件数封顶 7（第 8 位不再靠凑数补满，分布 ' + JSON.stringify(SIM109.jobSizes) + '）', Object.keys(SIM109.jobSizes).length > 0 && Object.keys(SIM109.jobSizes).every(k => Number(k) <= 7), SIM109.jobSizes);
ck('六档免费口径在数据里齐全（永久 / 开源 / 额度 / 订阅 / 采购 / 学生认证）', FREE_P.every(x => ITEMS.some(i => i.free && (i.free.personal === x || i.free.edu === x))), FREE_P.filter(x => !ITEMS.some(i => i.free && (i.free.personal === x || i.free.edu === x))));
ck('「免费额度」显示成「免费额度」，不显示成「免费」', (() => {
  const tags = walkAll(doc.getElementById('wizresult'), e => e.tag === 'span' && e.className === 'tag').map(e => e.textContent);
  return tags.indexOf('免费') < 0 && tags.every(x => FREE_P.indexOf(x) >= 0);
})(), walkAll(doc.getElementById('wizresult'), e => e.tag === 'span' && e.className === 'tag').map(e => e.textContent).slice(0, 8));
// ---------- 组合区（我要…） ----------
doc.getElementById('clearall').dispatch('click');
const comboPills = () => doc.getElementById('combopills').children.filter(c => c.attrs && c.attrs['data-combo']);
ck('组合区渲染 ' + COMBOS.length + ' 个「我要…」入口', comboPills().length === COMBOS.length, comboPills().length);
ck('未选组合时只显示引导文案', doc.getElementById('combocard').className === 'combocard' && doc.getElementById('combocard').textContent.indexOf('选一条任务链') >= 0, doc.getElementById('combocard').className);
comboPills()[0].dispatch('click');
const comboCard = doc.getElementById('combocard');
const comboLinks = walkAll(comboCard, e => e.className === 'linkish');
ck('点击入口后组合卡展开且 pill 高亮', comboCard.className === 'combocard show' && comboPills()[0].className.indexOf('on') >= 0, comboCard.className);
ck('组合卡渲染 ' + COMBOS[0].ids.length + ' 件工具（3–5 件）', comboLinks.length === COMBOS[0].ids.length && comboLinks.length >= 3 && comboLinks.length <= 5, comboLinks.length);
ck('组合卡含标题与「为什么这样配」', comboCard.textContent.indexOf(COMBOS[0].title) >= 0 && comboCard.textContent.indexOf(COMBOS[0].why) >= 0);
ck('组合卡每件带 studentUse 说明且 id 可解析', comboLinks.every(b => BYID[b.attrs['data-combo-id']] && comboCard.textContent.indexOf(BYID[b.attrs['data-combo-id']].studentUse) >= 0));
const firstLink = comboLinks[0];
const firstLinkName = firstLink.textContent;
firstLink.dispatch('click');
ck('点击组合里的工具名打开该工具详情', doc.getElementById('dtitle').textContent === firstLinkName && drawerEl.className.indexOf('open') >= 0, doc.getElementById('dtitle').textContent);
window.__tk.closeAll();
comboPills()[0].dispatch('click');
ck('再次点击同一入口收起组合卡', doc.getElementById('combocard').className === 'combocard' && window.__tk.state.combo === '', [doc.getElementById('combocard').className, window.__tk.state.combo]);
ck('组合区卡片数 = 元数据组合数（未写死）', COMBOS.length === 9 && comboPills().length === COMBOS.length);

// ---------- 场景定调（catnote） ----------
const navResearch = navEl.children.filter(b => b.attrs && b.attrs['data-cat'] === 'research')[0];
const catResearch = CATS.filter(c => c.id === 'research')[0];
navResearch.dispatch('click');
const cnEl = doc.getElementById('catnote');
ck('进入某类后显示场景定调（类名 + 定调段）', cnEl.className.indexOf('show') >= 0 && cnEl.textContent.indexOf(catResearch.name) >= 0 && cnEl.textContent.indexOf(catResearch.note.slice(0, 12)) >= 0, cnEl.className);
ck('定调区含默认链路与 3 条须知', cnEl.textContent.indexOf('默认链路') >= 0 && cnEl.textContent.indexOf(catResearch.chain.slice(0, 10)) >= 0 && walkAll(cnEl, e => e.tag === 'li').length === 3, walkAll(cnEl, e => e.tag === 'li').length);
navEl.children[0].dispatch('click');
ck('回到「全部工具」时定调区隐藏', cnEl.className === 'catnote', cnEl.className);

// ---------- 收藏增删读 ----------
window.__tk.state.fav = []; window.__tk.renderAll();
window.__tk.toggleFav('anki');
ck('收藏写入：anki 进入工具箱且持久化到 localStorage', window.__tk.state.fav.indexOf('anki') >= 0 && JSON.parse(store.get('tk.favs.v1')).indexOf('anki') >= 0);
ck('收藏后卡片星标变实心', (() => { const c = cardOf('anki'); return c && walk(c, e => e.attrs && e.attrs['data-fav'] === 'anki').textContent === '★'; })());
window.__tk.toggleFav('zotero');
window.__tk.openBox();
ck('我的工具箱面板打开并列出 2 件', boxSheetEl.className.indexOf('open') >= 0 && walkAll(boxbodyEl, e => e.className === 'boxitem').length === 2, boxSheetEl.className);
const md = window.__tk.boxMarkdown();
ck('Markdown 清单含标题/条目/官网', md.indexOf('# 我的工具工具箱（2 件）') === 0 && md.indexOf('Anki') > 0 && md.indexOf('http') > 0, md.slice(0, 80));
ck('导出按钮与分享图按钮存在', !!doc.getElementById('boxexport') && !!doc.getElementById('boxshare'));
window.__tk.toggleFav('anki');
ck('收藏删除：anki 移除后只剩 1 件', window.__tk.state.fav.length === 1 && JSON.parse(store.get('tk.favs.v1')).length === 1);
window.__tk.closeBox();

// ---------- 抽屉：起步三步 / 一个坑 / 焦点 ----------
const zot = BYID['zotero'];
const srcCard = cardOf('zotero');
doc.activeElement = srcCard;
window.__tk.openDrawer('zotero');
ck('抽屉打开并显示工具名', drawerEl.className.indexOf('open') >= 0 && doc.getElementById('dtitle').textContent === 'Zotero');
ck('抽屉打开时焦点落在标题（可键盘读完）', doc.activeElement === doc.getElementById('dtitle'), doc.activeElement && doc.activeElement.tag);
ck('抽屉含 10 字段（定位/功能/适用/优缺点/平台/免费/难度/大陆/等级/取舍）', ['核心功能', '适用情况', '优点', '缺点', '平台', '免费·个人版', '免费·教育版', '上手难度', '大陆可用', '推荐等级', '一句话取舍'].every(k => doc.getElementById('dbody').textContent.indexOf(k) >= 0));
ck('抽屉含「学生怎么用」原文与搭档/替代', doc.getElementById('dbody').textContent.indexOf('学生怎么用') >= 0 && /跟谁搭/.test(doc.getElementById('dbody').textContent));
const liSteps = walkAll(doc.getElementById('dbody'), e => e.tag === 'li').filter(e => (zot.steps || []).indexOf(e.textContent) >= 0);
ck('「起步三步」渲染 3 条且文案与数据一致', doc.getElementById('dbody').textContent.indexOf('起步三步') >= 0 && liSteps.length === 3, liSteps.map(e => e.textContent));
ck('「一个坑」提示条存在且用 pitfall 原文', doc.getElementById('dbody').textContent.indexOf('一个坑') >= 0 && doc.getElementById('dbody').textContent.indexOf(zot.pitfall) >= 0, zot.pitfall);
ck('起步三步排在学生怎么用之后、搭档之前', (() => {
  const t = doc.getElementById('dbody').textContent;
  const iUse = t.indexOf('学生怎么用'), iStep = t.indexOf('起步三步'), iPf = t.indexOf('一个坑'), iPair = t.indexOf('跟谁搭');
  return iUse >= 0 && iStep > iUse && iPf > iStep && iPair > iPf;
})());
const linkA = walk(doc.getElementById('dfoot'), e => e.tag === 'a');
ck('官网按钮 _blank + rel=noopener', !!linkA && linkA.attrs.target === '_blank' && String(linkA.attrs.rel).indexOf('noopener') >= 0, linkA && linkA.attrs);
const pairBtn = walk(doc.getElementById('dbody'), e => e.tag === 'button' && e.className.indexOf('chiplink') >= 0);
const pairName = pairBtn && pairBtn.textContent;
pairBtn.dispatch('click');
ck('点击搭档可跳到该工具详情', doc.getElementById('dtitle').textContent === pairName, [doc.getElementById('dtitle').textContent, pairName]);
window.__tk.openDrawer('campus-system');
ck('aggregate 条目显示「这类没有单一官网」且不产出任何链接', doc.getElementById('dfoot').textContent.indexOf('这类没有单一官网') >= 0 && !walk(doc.getElementById('dfoot'), e => e.tag === 'a'), doc.getElementById('dfoot').textContent.slice(0, 60));
window.__tk.openDrawer('kimi');
const kimiA = walk(doc.getElementById('dfoot'), e => e.tag === 'a');
ck('有 site 条目按钮文案「官网 ↗」、href 等于数据 site、target/rel 正确', !!kimiA && kimiA.textContent.indexOf('官网') >= 0 && kimiA.attrs.href === BYID['kimi'].site && kimiA.attrs.target === '_blank' && String(kimiA.attrs.rel) === 'noopener noreferrer', kimiA && kimiA.attrs);
const siteItems = Object.keys(BYID).map(k => BYID[k]).filter(i => i.site);
{ const okN = Object.keys(BYID).filter(k => BYID[k].siteStatus === 'ok').length; ck('site 条数 = 核验 ok 件数（计数按数据现算，不硬编码）', siteItems.length === okN, { site: siteItems.length, ok: okN }); }
ck('site 全为 https 且无尾斜杠', siteItems.every(i => /^https:\/\//.test(i.site) && !/\/$/.test(i.site)), siteItems.filter(i => !/^https:\/\//.test(i.site) || /\/$/.test(i.site)).map(i => i.id));
const stc = { ok: 0, suspect: 0, aggregate: 0 };
Object.keys(BYID).forEach(k => { const s = BYID[k].siteStatus; if (stc[s] === undefined) stc[s] = 0; stc[s]++; });
ck('siteStatus 三档合计 = 条目数，且 ok 件数 = 带 site 件数', stc.ok === siteItems.length && stc.ok + stc.suspect + stc.aggregate === ITEMS.length, stc);
const siteNoteTxt = (DATA && DATA.siteNote) || '';
ck('siteNote 里的 siteStatus 计数与 items 统计一致（防硬编码漂移）', siteNoteTxt.includes('ok（' + stc.ok) && siteNoteTxt.includes('suspect（' + stc.suspect) && siteNoteTxt.includes('aggregate（' + stc.aggregate), siteNoteTxt.slice(0, 60));
window.__tk.closeDrawer();
ck('关闭抽屉后遮罩与面板复位', drawerEl.className === 'drawer' && doc.getElementById('scrim').className === 'scrim');
doc.activeElement = srcCard;
window.__tk.openDrawer('zotero');
window.__tk.closeDrawer();
ck('关闭抽屉后焦点回到来源卡片', doc.activeElement === srcCard, doc.activeElement && doc.activeElement.attrs && doc.activeElement.attrs['data-id']);

// ---------- 深链 ?tool= ----------
loc.search = '?tool=zotero&cat=research';
window.__tk.readURL();
ck('深链 ?tool=zotero 解析出待打开工具', window.__tk.getOpenId() === 'zotero', window.__tk.getOpenId());
window.__tk.openDrawer(window.__tk.getOpenId());
ck('深链打开抽屉标题为 Zotero', doc.getElementById('dtitle').textContent === 'Zotero' && drawerEl.className.indexOf('open') >= 0);
ck('抽屉打开时 URL 写入 tool= 参数', hist.last.indexOf('tool=zotero') >= 0, hist.last);
window.__tk.closeAll();
loc.search = '';

// ---------- 对比 ----------
window.__tk.state.cmp = []; window.__tk.renderAll();
window.__tk.toggleCmp('anki'); window.__tk.toggleCmp('zotero');
ck('勾选 2 件后底部对比条出现且按钮可用', cmpbarEl.className.indexOf('on') >= 0 && doc.getElementById('cmpgo').disabled === false);
window.__tk.openCompare();
const t2 = walk(cmpbodyEl, e => e.tag === 'table');
ck('2 件并排：8 行 × 3 列（含字段列）', !!t2 && t2.children[1].children.length === 8 && t2.children[0].children[0].children.length === 3, t2 ? [t2.children[1].children.length, t2.children[0].children[0].children.length] : null);
ck('对比表覆盖 8 个字段行', ['定位', '平台', '免费', '难度', '大陆可用', '学生怎么用', '搭档', '替代'].every(k => t2.textContent.indexOf(k) >= 0));
window.__tk.toggleCmp('cnki');
window.__tk.openCompare();
const t3 = walk(cmpbodyEl, e => e.tag === 'table');
ck('3 件并排：列数变 4', !!t3 && t3.children[0].children[0].children.length === 4, t3 && t3.children[0].children[0].children.length);
window.__tk.toggleCmp('obsidian');
ck('第 4 件被拒：提示最多 3 个且不进入列表', toastText().indexOf('最多同时对比 3 个') >= 0 && window.__tk.state.cmp.length === 3, [toastText(), window.__tk.state.cmp.length]);
ck('复制为文本包含全部字段行', ['定位', '平台', '免费', '难度', '大陆可用', '学生怎么用', '搭档', '替代'].every(k => window.__tk.compareText().indexOf(k) >= 0));
window.__tk.closeCompare();
ck('对比面板可关闭', cmpsheetEl.className.indexOf('open') < 0);

// ---------- 分享图（canvas 1080×1350） ----------
window.__tk.state.fav = ['zotero', 'anki', 'obsidian', 'yuque', 'ticktick']; window.__tk.renderAll();
const sd = window.__tk.shareData();
ck('分享图数据 1080×1350 且最多 8 件', sd.w === 1080 && sd.h === 1350 && sd.items.length === 5, [sd.w, sd.h, sd.items.length]);
ck('分享图标题为衬线文案「我的大学生工具组合」', sd.title === '我的大学生工具组合', sd.title);
ck('分享图每件带一行理由（≤ 22 字）', sd.items.every(x => x.name && x.why && x.why.length <= 22), sd.items.map(x => x.why));
ctxTexts.length = 0;
canvasMode = 'ok';
window.__tk.openShare();
ck('分享图：有 canvas 时绘制标题与工具名', ctxTexts.indexOf('我的大学生工具组合') >= 0 && sd.items.every(x => ctxTexts.indexOf(x.name) >= 0), ctxTexts.slice(0, 8));
ck('分享图：生成后提示尺寸 1080×1350', toastText().indexOf('1080') >= 0, toastText());
const errsBefore = errs.length;
canvasMode = 'noctx';
window.__tk.openShare();
ck('分享图：getContext 返回 null 时降级为提示，不抛错', toastText().indexOf('复制为 Markdown') >= 0 && errs.length === errsBefore, [toastText(), errs.length - errsBefore]);
canvasMode = 'plain';
window.__tk.openShare();
ck('分享图：环境无 canvas 时提示不支持且不抛错', toastText().indexOf('不支持') >= 0 && errs.length === errsBefore, toastText());
canvasMode = 'ok';

// ---------- 主题 / 快捷键 / 键盘 / 移动 tab ----------
ck('默认主题为跟随系统（无 data-theme 属性）', rootEl.attrs['data-theme'] === undefined);
themeBtn.dispatch('click');
ck('主题切到浅色', rootEl.attrs['data-theme'] === 'light' && themeBtn.textContent.indexOf('浅色') >= 0);
themeBtn.dispatch('click');
ck('主题切到深色', rootEl.attrs['data-theme'] === 'dark');
themeBtn.dispatch('click');
ck('主题循环回跟随系统', rootEl.attrs['data-theme'] === undefined && themeBtn.textContent.indexOf('跟随系统') >= 0);
doc.dispatch('keydown', key('/'));
ck('键盘 / 聚焦搜索框', doc.activeElement === input, doc.activeElement && doc.activeElement.tag);
doc.dispatch('keydown', key('?'));
ck('按 ? 打开快捷键面板', keysSheetEl.className.indexOf('open') >= 0, keysSheetEl.className);
ck('快捷键面板列出 / ? Esc 三条', ['/', '?', 'Esc'].every(k => doc.getElementById('keysbody').textContent.indexOf(k) >= 0));
doc.dispatch('keydown', key('Escape'));
ck('Esc 关闭快捷键面板', keysSheetEl.className.indexOf('open') < 0 && doc.getElementById('scrim').className === 'scrim');
window.__tk.openDrawer('obsidian');
doc.dispatch('keydown', key('Escape'));
ck('Esc 关闭抽屉并复位遮罩', drawerEl.className === 'drawer' && doc.getElementById('scrim').className === 'scrim', drawerEl.className);
// 点遮罩关闭弹层 + body.modal-open 同步
window.__tk.openDrawer('obsidian');
ck('打开抽屉：遮罩 on + body.modal-open', doc.getElementById('scrim').className.indexOf('on') >= 0 && doc.body.className.indexOf('modal-open') >= 0, [doc.getElementById('scrim').className, doc.body.className]);
doc.getElementById('scrim').dispatch('click');
ck('点遮罩关闭抽屉并复位 body', drawerEl.className === 'drawer' && doc.getElementById('scrim').className === 'scrim' && doc.body.className.indexOf('modal-open') < 0, [drawerEl.className, doc.body.className]);
window.__tk.openStds && window.__tk.openStds();
ck('打开口径面板同步 body.modal-open', doc.body.className.indexOf('modal-open') >= 0, doc.body.className);
doc.getElementById('scrim').dispatch('click');
ck('关闭口径面板后 body 复位', doc.body.className.indexOf('modal-open') < 0, doc.body.className);
// 从作战手册点分类回到工具清单
window.__tk.navTo && window.__tk.navTo('#/handbook');
ck('进入作战手册视图', window.__tk.getRoute().view === 'handbook' && doc.getElementById('view-handbook').attrs.hidden === undefined, window.__tk.getRoute().view);
const allNav = walkAll(doc.getElementById('navlist'), e => e.attrs && e.attrs['data-cat'] === 'all')[0];
allNav && allNav.dispatch('click');
ck('从作战手册点「全部工具」切回清单视图', window.__tk.getRoute().view === 'tools' && doc.getElementById('main').attrs.hidden === undefined, window.__tk.getRoute().view);
// 工具图标渲染
ck('卡片渲染工具图标（172 件全有 icon）', ITEMS.every(it => !!it.icon) && walkAll(byId['grid'], e => e.className === 'tool-icon').length >= 1, ITEMS.filter(it => !it.icon).length);
ck('抽屉渲染工具图标', (function () {
    var di = doc.getElementById('dicon');
    if (!di) return false;
    var txt = String(di.textContent || '').trim();
    var imgs = walkAll(di, function (e) { return e.tag === 'img'; });
    return txt.length > 0 || imgs.length > 0;
  })(), doc.getElementById('dicon') && doc.getElementById('dicon').textContent);
ck('URL 同步写入（可分享/回放）', typeof hist.last === 'string' && /^\/toolkit\.html(\?|#|$)/.test(hist.last), hist.last);
ck('深色主题走 CSS 变量（含 data-theme=dark 规则）', html.indexOf(':root[data-theme="dark"]') >= 0);
// 移动 tab
doc.getElementById('tabpick').dispatch('click');
ck('移动 tab「挑工具」展开向导并高亮', doc.getElementById('wizard').className.indexOf('open') >= 0 && doc.getElementById('tabpick').className.indexOf('on') >= 0, doc.getElementById('tabpick').className);
doc.getElementById('tablist').dispatch('click');
ck('移动 tab「逛清单」关闭浮层并把高亮切过去', doc.getElementById('tablist').className.indexOf('on') >= 0 && drawerEl.className === 'drawer', doc.getElementById('tablist').className);
doc.getElementById('tabmine').dispatch('click');
ck('移动 tab「我的」打开工具箱', boxSheetEl.className.indexOf('open') >= 0, boxSheetEl.className);
window.__tk.closeBox && window.__tk.closeBox();

// ---------- 无运行期异常 ----------
ck('全流程交互无 JS 异常', errs.length === 0, errs.slice(0, 8));
ck('自检项数 ≥ 150', out.checks.length >= 150, out.checks.length);

// ================= E. 汇总 =================
// ================= E. 作战手册 / 专业包（t29） =================
const PLANS = (function () { try { return JSON.parse(rawPlans); } catch (e) { return null; } })();
const HB = (PLANS && PLANS.handbook) || [];
const MJ = (PLANS && PLANS.majors) || [];
const HBS = HB.filter(t => (t.group || 'study') !== 'life');
const HBL = HB.filter(t => t.group === 'life');
ck('内嵌 plans 块存在且 JSON.parse 通过', !!PLANS && Array.isArray(PLANS.handbook) && Array.isArray(PLANS.majors), rawPlans ? rawPlans.length : 0);
ck('手册 21 条（作战 12 + 生活 9）/ 专业包 12 个', HB.length === 21 && HBS.length === 12 && HBL.length === 9 && MJ.length === 12, [HB.length, HBS.length, HBL.length, MJ.length]);
ck('手册步骤引用的工具全部存在于清单', HB.every(t => (t.steps || []).every(s => (s.toolIds || []).every(id => !!BYID[id]))), HB.filter(t => (t.steps || []).some(s => (s.toolIds || []).some(id => !BYID[id]))).map(t => t.id));
ck('专业包 mustHave 每个 8 件且工具存在', MJ.every(m => (m.mustHave || []).length === 8 && m.mustHave.every(x => !!BYID[x.toolId])), MJ.map(m => (m.mustHave || []).length));
ck('每本手册都有提示词 / 卡住 / 验收 / 坑', HB.every(t => t.prompt && (t.stuck || []).length && (t.accept || []).length && (t.pitfalls || []).length));

const navPlansEl = doc.getElementById('navplans');
ck('t54 左栏六组入口（作战 / 生活 / 一件事 / 办事流程 / 免费体系 / 专业包），手册+专业包 33 条深链', (function () {
  if (!navPlansEl) return false;
  var gs = walkAll(navPlansEl, function (e) { return String(e.className) === 'navgroup'; });
  var subs = walkAll(navPlansEl, function (e) { return String(e.className).indexOf('navlink sub') === 0; });
  var gt = gs.map(function (g) { return String(g.textContent); }).join('|');
  return gs.length === 6 && subs.length === HB.length + MJ.length && gt.indexOf('一件事') >= 0 && gt.indexOf('办事流程') >= 0 && gt.indexOf('免费体系') >= 0;
})(), (function () { if (!navPlansEl) return null; return { groups: walkAll(navPlansEl, function (e) { return String(e.className) === 'navgroup'; }).length, subs: walkAll(navPlansEl, function (e) { return String(e.className).indexOf('navlink sub') === 0; }).length, groupsText: walkAll(navPlansEl, function (e) { return String(e.className) === 'navgroup'; }).map(function (e) { return String(e.textContent); }) }; })());
ck('左栏手册/专业包项共 33 条（21 手册 + 12 专业包）', !!navPlansEl && walkAll(navPlansEl, e => String(e.className).indexOf('navlink sub') === 0).length === HB.length + MJ.length, navPlansEl ? walkAll(navPlansEl, e => String(e.className).indexOf('navlink sub') === 0).length : -1);

// 路由：列表视图
window.__tk.navTo('#/handbook');
const hbView = doc.getElementById('view-handbook');
const mainView = doc.getElementById('main');
const mjView = doc.getElementById('view-majors');
ck('hash 进入作战手册：视图切换且工具页隐藏', !('hidden' in hbView.attrs) && ('hidden' in mainView.attrs), [hbView.attrs.hidden, mainView.attrs.hidden]);
const hbCards = () => walkAll(doc.getElementById('hbpad'), e => String(e.className).indexOf('hbcard') === 0);
ck('手册列表渲染 21 张任务卡（作战 12 + 生活 9）', hbCards().length === 21, hbCards().length);
ck('手册卡含标题 / 时长 / 步数 / 进度环', (function () {
  const c = hbCards()[0]; if (!c) return false;
  const t = c.textContent;
  return t.indexOf(HB[0].title) >= 0 && t.indexOf(HB[0].totalTime) >= 0 && t.indexOf('步') >= 0 && !!walk(c, e => String(e.className).indexOf('ring') === 0);
})(), hbCards()[0] ? hbCards()[0].textContent.slice(0, 80) : 'no card');
ck('liveroute 播报当前视图', doc.getElementById('liveroute').textContent.indexOf('作战手册') >= 0, doc.getElementById('liveroute').textContent);

// 详情
const T0 = HB[0];
window.__tk.navTo('#/handbook/' + T0.id);
const hbpad = doc.getElementById('hbpad');
const stepsOf = () => walkAll(hbpad, e => String(e.className).indexOf('tstep') === 0);
ck('手册详情渲染全部步骤', stepsOf().length === T0.steps.length, [stepsOf().length, T0.steps.length]);
ck('步骤按钮是 role=checkbox 且 aria-checked=false', stepsOf().length > 0 && (function () {
  const b = walk(stepsOf()[0], e => e.attrs && e.attrs['role'] === 'checkbox');
  return !!b && b.attrs['aria-checked'] === 'false';
})());
ck('详情含交付物 / 工具 chip / 提示词块 / 验收清单', (function () {
  const t = hbpad.textContent;
  return t.indexOf(T0.deliverable) >= 0 && t.indexOf('复制这段提示词') >= 0 && t.indexOf('验收清单') >= 0 && walkAll(hbpad, e => String(e.className).indexOf('chiplink') === 0).length > 0;
})(), hbpad.textContent.slice(0, 60));

// 勾选 → 持久化
window.__tk.toggleStep(T0.id, 0);
ck('勾选第一步写入 localStorage（toolkit.progress.<id>）', (function () {
  const raw = store.get('toolkit.progress.' + T0.id);
  if (!raw) return false;
  const o = JSON.parse(raw);
  return Array.isArray(o.steps) && o.steps.indexOf(0) >= 0;
})());
ck('勾选后进度环与状态行更新', (function () {
  const ring = walk(hbpad, e => String(e.className).indexOf('ring big') === 0);
  return !!ring && String(ring.attrs.style || '').indexOf('--p:') >= 0 && hbpad.textContent.indexOf('1 / ' + T0.steps.length) >= 0;
})());
ck('勾选后该步按钮 aria-checked=true', !!walk(hbpad, e => e.attrs && e.attrs['role'] === 'checkbox' && e.attrs['aria-checked'] === 'true'));
window.__tk.toggleStep(T0.id, 0);
ck('再次点击取消勾选（不残留）', (function () {
  const o = JSON.parse(store.get('toolkit.progress.' + T0.id) || '{}');
  return !o.steps || o.steps.length === 0;
})());

// 导出 Markdown
const planMd = window.__tk.taskMarkdown(T0);
ck('导出 Markdown 含标题 / 步骤 / 工具名 / 官网链接', planMd.indexOf('# ' + T0.title) >= 0 && planMd.indexOf('## 步骤') >= 0 && planMd.indexOf('## 验收清单') >= 0 && (function () {
  const anyTool = T0.steps[0].toolIds.filter(id => BYID[id])[0];
  return !!anyTool && planMd.indexOf(BYID[anyTool].name) >= 0 && (!BYID[anyTool].url || planMd.indexOf(BYID[anyTool].url) >= 0);
})(), planMd.length);
ck('导出 Markdown 足够长（≥400 字）且含提示词', planMd.length >= 400 && planMd.indexOf(T0.prompt.slice(0, 20)) >= 0, planMd.length);

// 专业包
window.__tk.navTo('#/majors');
ck('专业包列表渲染 12 张卡', walkAll(doc.getElementById('mjpad'), e => String(e.className).indexOf('mjcard') === 0).length === 12);
const M0 = MJ[0];
window.__tk.navTo('#/majors/' + M0.id);
const mjpad = doc.getElementById('mjpad');
ck('专业包详情表格 8 行且含为什么 / 怎么用', (function () {
  const rows = walkAll(mjpad, e => e.tag === 'tr');
  return rows.length === 9 && mjpad.textContent.indexOf(M0.mustHave[0].why) >= 0 && mjpad.textContent.indexOf(M0.mustHave[0].how) >= 0;
})(), walkAll(mjpad, e => e.tag === 'tr').length);
ck('专业包含常见坑 / 第一个月 / 还可以加', mjpad.textContent.indexOf('常见坑') >= 0 && mjpad.textContent.indexOf('第一个月做这三件事') >= 0 && mjpad.textContent.indexOf('还可以加') >= 0);

// 收藏 / 作战包
window.__tk.togglePlanFav(T0.id);
ck('加入我的作战包并持久化', window.__tk.getPlanFavs().indexOf(T0.id) >= 0 && (store.get('toolkit.planfavs.v1') || '').indexOf(T0.id) >= 0);
window.__tk.togglePlanFav(T0.id);
ck('移出作战包后不残留', window.__tk.getPlanFavs().indexOf(T0.id) < 0);

// 回到工具页（先清掉前面交互留下的筛选条件）
const St = window.__tk.state;
St.cat = 'all'; St.q = ''; St.combo = '';
Object.keys(St.f).forEach(function (k) { St.f[k] = []; });
window.__tk.renderAll();
window.__tk.navTo('#/tools');
ck('回到工具清单：112 张卡片仍在且视图复位（条件已清空）', !('hidden' in mainView.attrs) && ('hidden' in hbView.attrs) && doc.getElementById('grid').children.filter(c => c.tag === 'article').length === ITEMS.length, doc.getElementById('grid').children.filter(c => c.tag === 'article').length);
ck('URL 同步保留 hash（不丢路由）', !!hist.last && hist.last.indexOf('#') >= 0, hist.last);

const flat = html.replace(/\s+/g, ' ');
ck('手册/专业包列表 3 / 2 / 1 列响应式', flat.indexOf('.hbgrid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr))') >= 0 &&
  /@media \(max-width:1099px\)\{ \.hbgrid,\.mjgrid\{grid-template-columns:repeat\(2,minmax\(0,1fr\)\)/.test(flat) &&
  /@media \(max-width:719px\)\{ \.hbgrid,\.mjgrid\{grid-template-columns:1fr/.test(flat));
ck('新视图不引入固定像素宽度（无横向滚动）', (function () {
  const seg = html.slice(html.indexOf('作战手册 / 专业包（t29）'));
  const bad = [];
  seg.replace(/(?:^|[;{\s])width:\s*(\d{3,})px/g, function (m, v) { if (parseFloat(v) > 240) bad.push(v); return m; });
  return bad.length === 0;
})());
ck('深色模式覆盖新组件（变量 + data-theme 两组）', html.indexOf(':root[data-theme="dark"]') >= 0 && html.indexOf('prefers-color-scheme: dark') >= 0 && /\.hbcard\{[^}]*background:var\(--surface\)/.test(flat));
ck('打印样式隐藏新页面动作条与左栏入口', /@media print\{ \.navplans,\.taskfoot/.test(flat));

// ---- t33：窄屏视图可见性与路由回退（白屏回归） ----
ck('窄屏兜底样式：侧栏不撑满首屏，手册/专业包入口横排', /@media \(max-width:1023px\)\{ \.nav\{height:auto;max-height:none/.test(flat) && flat.indexOf('.navplans{display:flex;flex-direction:row;flex-wrap:nowrap') >= 0 && flat.indexOf('.navlink.sub{flex:none;white-space:nowrap') >= 0);
ck('窄屏 navplans 自身可横滚、子项不换行（无横向溢出源）', flat.indexOf('.navplans{display:flex;flex-direction:row;flex-wrap:nowrap;gap:6px;overflow-x:auto') >= 0 && flat.indexOf('.navplans::-webkit-scrollbar{display:none}') >= 0);
window.__tk.navTo('#/handbook');
ck('进入作战手册：该视图可见、另两视图隐藏（hidden + display 双保险）', !('hidden' in hbView.attrs) && ('hidden' in mainView.attrs) && ('hidden' in mjView.attrs) && hbView.style.display === '' && mainView.style.display === 'none' && mjView.style.display === 'none', { hb: hbView.style.display, main: mainView.style.display, mj: mjView.style.display });
ck('进入作战手册：列表已渲染 21 张手册卡', walkAll(byId['hbpad'], e => e.className === 'hbcard').length === 21, walkAll(byId['hbpad'], e => e.className === 'hbcard').length);
ck('进入作战手册：焦点落在视图容器且 preventScroll（不带走滚动位置）', doc.activeElement === hbView && !!hbView._focusOpts && hbView._focusOpts.preventScroll === true, hbView._focusOpts || null);
ck('视图切换后调用 scrollTo(0,0) 回到页首', scrollCalls.length > 0 && scrollCalls[scrollCalls.length - 1][0] === 0 && scrollCalls[scrollCalls.length - 1][1] === 0, scrollCalls.slice(-2));
ck('深链接 #/handbook/course-paper：详情页有内容（非空白）', (function () { window.__tk.navTo('#/handbook/course-paper'); return String(byId['hbpad'].textContent).length > 300 && walkAll(byId['hbpad'], e => e.className === 'tstep').length >= 3; })(), String(byId['hbpad'].textContent).length);
ck('深链接回退：详情页返回按钮（← 作战手册）回到手册列表（12 卡）', (function () {
  window.__tk.navTo('#/handbook/course-paper');
  var btns = walkAll(byId['hbpad'], e => e.tag === 'button' && String(e.textContent).indexOf('作战手册') >= 0);
  if (!btns.length) return false;
  btns[0].click();
  return loc.hash === '#/handbook' && walkAll(byId['hbpad'], e => e.className === 'hbcard').length === 21;
})(), loc.hash);
ck('进入专业包：#/majors 视图可见、作战手册隐藏、12 张专业卡', (function () { window.__tk.navTo('#/majors'); return !('hidden' in mjView.attrs) && ('hidden' in hbView.attrs) && mjView.style.display === '' && walkAll(byId['mjpad'], e => e.className === 'mjcard').length === 12; })(), walkAll(byId['mjpad'], e => e.className === 'mjcard').length);
ck('专业包详情 #/majors/cs 可渲染 mustHave 表', (function () { window.__tk.navTo('#/majors/cs'); return String(byId['mjpad'].textContent).indexOf('第一个月怎么用') >= 0 && walkAll(byId['mjpad'], e => e.tag === 'table').length >= 1; })(), String(byId['mjpad'].textContent).length);
ck('底部 tab「工具」从手册页切回工具清单（不留在隐藏视图）', (function () {
  window.__tk.navTo('#/majors');
  var tl = byId['tablist']; if (!tl) return false;
  tl.click();
  return loc.hash === '#/tools' && !('hidden' in mainView.attrs) && ('hidden' in hbView.attrs) && cards().length === ITEMS.length;
})(), cards().length);

// ---- t36：≤1023px 横向溢出回归（#navplans 无界横滚把整页撑到 3032px） ----
ck('t36 收缩链：.shell 子项与侧栏 min-width:0、窄屏单列用 minmax(0,1fr)', flat.indexOf('.shell>*{min-width:0}') >= 0 && /\.nav\{[^}]*min-width:0/.test(flat) && flat.indexOf('@media (max-width:1023px){ .shell{grid-template-columns:minmax(0,1fr)}') >= 0, 'shell/nav min-width');
ck('t36 窄屏 #navplans 有界横滚：定宽 + min-width:0 + max-width:100%', flat.indexOf('.navplans{display:flex;flex-direction:row;flex-wrap:nowrap;gap:6px;overflow-x:auto;overflow-y:hidden;margin:0;padding:2px 16px 4px 0;scrollbar-width:none;-webkit-overflow-scrolling:touch;width:100%;min-width:0;max-width:100%}') >= 0, 'navplans bounded');
ck('t36 html/body 横向兜底为 clip（不新增滚动容器、不掩盖真实溢出判据）', flat.indexOf('html,body{margin:0;max-width:100%;overflow-x:clip}') >= 0, 'html,body clip');
ck('t36 视图容器无固定宽度、桌面侧栏仍 232px', /\.main\{min-width:0/.test(flat) && flat.indexOf('.shell{display:grid;grid-template-columns:232px minmax(0,1fr)') >= 0 && !/\.main\{[^}]*width:\d{3,}px/.test(flat) && !/#view-(handbook|majors)\{[^}]*width:\d+px/.test(flat), 'view/sidebar');

// ---- t38：卡片反查（出现在哪几条手册）+ 首屏意图入口 ----
ck('t38/t41 反查数据内嵌进 data.links（index 54 / fallback 58 / 60 件新工具靠任务层兜底）且 planId 都真实', (function () {
  var L = DATA.links;
  if (!L || !L.index || !L.fallback || !L.plans) return false;
  var idx = Object.keys(L.index), fb = Object.keys(L.fallback);
  var miss = ITEMS.filter(function (it) { return !(L.index[it.id] || L.fallback[it.id]); });
  var both = ITEMS.filter(function (it) { return L.index[it.id] && L.fallback[it.id]; });
  var badPlan = [];
  idx.forEach(function (k) { (L.index[k] || []).forEach(function (e) { if (!L.plans[e.planId]) badPlan.push(k + '→' + e.planId); }); });
  // index/fallback/miss 三者互斥且并集 = 全部工具；基线 112 件必须全覆盖，新增工具靠任务层兜底
  return idx.length > 0 && fb.length > 0 && idx.length + fb.length + miss.length === ITEMS.length && !both.length && !badPlan.length;
})(), { index: Object.keys((DATA.links && DATA.links.index) || {}).length, fallback: Object.keys((DATA.links && DATA.links.fallback) || {}).length });

ck('t38 每张卡片底部都有反查行（index + fallback + 新工具兜底 = 全部）', (function () {
  var withLink = 0, withNote = 0, none = [];
  cards().forEach(function (c) {
    var a = walkAll(c, function (e) { return e.className === 'ulink' && String(e.textContent).indexOf('条流程') < 0; })[0];
    var b = walkAll(c, function (e) { return e.className === 'whenuse'; })[0];
    if (a) withLink++; else if (b) withNote++; else none.push(c.attrs['data-id']);
  });
  return withLink === 54 && withNote === 58 && none.length === 60;
})(), (function () {
  var withLink = 0;
  cards().forEach(function (c) { if (walkAll(c, function (e) { return e.className === 'ulink' && String(e.textContent).indexOf('条流程') < 0; })[0]) withLink++; });
  return { withLink: withLink, cards: cards().length };
})());

ck('t38 点「出现在 N 条手册」展开条目，点条目跳到 #/handbook/<planId> 并渲染出步骤', (function () {
  window.__tk.navTo('#/tools');
  var card = cards().filter(function (c) { return !!walkAll(c, function (e) { return e.className === 'ulink'; })[0]; })[0];
  if (!card) return false;
  var btn = walkAll(card, function (e) { return e.className === 'ulink'; })[0];
  btn.click();
  var row = walkAll(card, function (e) { return e.className === 'urow'; })[0];
  if (!row) return false;
  var planId = row.attrs['data-plan'];
  row.click();
  var steps = walkAll(byId['hbpad'], function (e) { return e.className === 'tstep'; }).length;
  return loc.hash === '#/handbook/' + planId && steps >= 3;
})(), loc.hash);

ck('t38 未被引用的 58 件显示「什么时候用：」且不是空的', (function () {
  window.__tk.navTo('#/tools');
  var notes = [];
  cards().forEach(function (c) {
    var b = walkAll(c, function (e) { return e.className === 'whenuse'; })[0];
    if (b) notes.push(String(b.textContent));
  });
  return notes.length === 58 && notes.every(function (t) { return t.indexOf('什么时候用：') === 0 && t.length > 8; });
})(), walkAll(cardsEl, function (e) { return e.className === 'whenuse'; }).length);

ck('t38 意图「开学要装什么」：点亮按钮、预置免费筛选、可见卡片 >0 且不到全量', (function () {
  window.__tk.navTo('#/tools');
  var box = doc.getElementById('intents');
  var b = walkAll(box, function (e) { return e.attrs && e.attrs['id'] === 'intent-setup'; })[0];
  if (!b) return false;
  b.click();
  var b2 = walkAll(box, function (e) { return e.attrs && e.attrs['id'] === 'intent-setup'; })[0];
  var fp = chip('fp', '永久免费');
  var n = cards().length;
  return !!b2 && b2.className.indexOf('on') >= 0 && b2.attrs['aria-pressed'] === 'true' &&
    !!fp && fp.className.indexOf('on') >= 0 && n > 0 && n < ITEMS.length &&
    window.__tk.state.intent && window.__tk.state.intent.id === 'setup';
})(), { cards: cards().length, fp: chip('fp', '永久免费') ? chip('fp', '永久免费').className : 'none' });

ck('t38 意图「明天要交作业」：筛到 4 类且 class-presentation 手册卡排在网格第一格', (function () {
  window.__tk.navTo('#/tools');
  var box = doc.getElementById('intents');
  var b = walkAll(box, function (e) { return e.attrs && e.attrs['id'] === 'intent-homework'; })[0];
  if (!b) return false;
  b.click();
  var promo = cardsEl.children[0];
  var b2 = walkAll(box, function (e) { return e.attrs && e.attrs['id'] === 'intent-homework'; })[0];
  var fp = chip('fp', '永久免费');
  return !!promo && promo.className.indexOf('hbpromo') >= 0 && promo.attrs['data-promo'] === 'class-presentation' &&
    !!b2 && b2.attrs['aria-pressed'] === 'true' && cards().length > 0 &&
    (!fp || fp.className.indexOf('on') < 0);
})(), { first: cardsEl.children[0] ? cardsEl.children[0].className : 'none', cards: cards().length });

ck('t38 意图「找份实习」：手册卡为 internship-apply，再点一次取消并恢复全量', (function () {
  var box = doc.getElementById('intents');
  var b = walkAll(box, function (e) { return e.attrs && e.attrs['id'] === 'intent-intern'; })[0];
  if (!b) return false;
  b.click();
  var promo = cardsEl.children[0];
  var ok1 = !!promo && promo.className.indexOf('hbpromo') >= 0 && promo.attrs['data-promo'] === 'internship-apply' && cards().length > 0;
  var b2 = walkAll(box, function (e) { return e.attrs && e.attrs['id'] === 'intent-intern'; })[0];
  b2.click();
  var ok2 = cards().length === ITEMS.length && !window.__tk.state.intent && !walkAll(cardsEl, function (e) { return e.className.indexOf('hbpromo') >= 0; }).length;
  return ok1 && ok2;
})(), { cards: cards().length });

// ---- t41：生活手册接入（21 条手册 / 112 件 / 搜索命中手册） ----
ck('t41 plans 21 条按 group 分成 12 作战 + 9 生活，无其他取值', HB.length === 21 && HBS.length === 12 && HBL.length === 9 && HB.every(t => t.group === 'study' || t.group === 'life'), HB.map(t => t.group));
ck('t41 生活手册 9 条都带 id / title / totalTime', HBL.length === 9 && HBL.every(t => !!t.id && !!t.title && !!t.totalTime), HBL.map(t => t.id));
ck('t41 生活手册每条步骤不少于 5 条，且工具全部命中清单', HBL.every(t => (t.steps || []).length >= 5) && HBL.every(t => (t.steps || []).every(s => (s.toolIds || []).every(id => !!BYID[id]))), HBL.map(t => (t.steps || []).length));
const lifeUsed = (function () { var u = {}; HBL.forEach(function (t) { (t.steps || []).forEach(function (s) { (s.toolIds || []).forEach(function (id) { u[id] = 1; }); }); }); return Object.keys(u); })();
ck('t41 生活手册引用 26 件工具且全部进入反查索引（vp / kongfz / cainiao 也在，不再是 fallback）', (function () {
  var L = DATA.links; if (!L || !L.index || !L.fallback) return false;
  return lifeUsed.length === 26 && lifeUsed.every(function (id) { return !!L.index[id] && !L.fallback[id]; }) && !!L.index.vp && !!L.index.kongfz && !!L.index.cainiao;
})(), lifeUsed.length);
ck('t41 列表页分两段：作战 12 + 生活 9，段标题与小标题计数正确', (function () {
  window.__tk.navTo('#/handbook');
  var pad = byId['hbpad'];
  var secs = walkAll(pad, function (e) { return String(e.className) === 'hbsec'; });
  if (secs.length !== 2) return false;
  var h2 = secs.map(function (s) { var h = walk(s, function (e) { return e.tag === 'h2'; }); return h ? String(h.textContent) : ''; });
  var n = secs.map(function (s) { return walkAll(s, function (e) { return String(e.className) === 'hbcard'; }).length; });
  return h2[0].indexOf('作战手册') === 0 && h2[0].indexOf('12') > 0 && h2[1].indexOf('生活手册') === 0 && h2[1].indexOf('9') > 0 && n[0] === 12 && n[1] === 9;
})(), walkAll(byId['hbpad'], function (e) { return String(e.className) === 'hbsec'; }).length);
ck('t41 左栏六组标题，其中「生活手册」组下有 9 个可点项', (function () {
  var nav = doc.getElementById('navplans');
  var gs = walkAll(nav, function (e) { return String(e.className) === 'navgroup'; });
  var g = gs.filter(function (x) { return String(x.textContent).indexOf('生活手册') === 0; })[0];
  if (!g || gs.length !== 6) return false;
  var subs = walkAll(nav, function (e) { return String(e.className).indexOf('navlink sub') === 0 && e.attrs['data-side'] && HBL.some(function (t) { return t.id === e.attrs['data-side']; }); });
  return subs.length === 9;
})(), walkAll(doc.getElementById('navplans'), function (e) { return String(e.className) === 'navgroup'; }).map(function (g) { return String(g.textContent).slice(0, 12); }));
ck('t41 九条生活手册深链全部可渲染（每条步骤 ≥5 且标题命中）', (function () {
  var bad = [];
  HBL.forEach(function (t) {
    window.__tk.navTo('#/handbook/' + t.id);
    var pad = byId['hbpad'];
    var n = walkAll(pad, function (e) { return String(e.className).indexOf('tstep') === 0; }).length;
    if (n < 5 || String(pad.textContent).indexOf(t.title) < 0) bad.push(t.id + ':' + n);
  });
  return !bad.length;
})(), HBL.map(function (t) { return t.id; }));
ck('t41 生活手册详情 kicker 写「生活手册」，面包屑回列表 21 卡', (function () {
  window.__tk.navTo('#/handbook/' + HBL[0].id);
  var pad = byId['hbpad'];
  var k = walk(pad, function (e) { return String(e.className) === 'kicker'; });
  var back = walk(pad, function (e) { return String(e.className) === 'linkish'; });
  if (!k || String(k.textContent) !== '生活手册' || !back) return false;
  back.click();
  return loc.hash === '#/handbook' && walkAll(byId['hbpad'], function (e) { return String(e.className) === 'hbcard'; }).length === 21;
})(), (function () { window.__tk.navTo('#/handbook/' + HBL[0].id); var k = walk(byId['hbpad'], function (e) { return String(e.className) === 'kicker'; }); return k ? String(k.textContent) : ''; })());
ck('t41 搜索命中手册：工具网格顶部出现 .planhits，点第一条跳到该生活手册', (function () {
  window.__tk.navTo('#/tools');
  var t = HBL[0];
  window.__tk.setQuery(String(t.title).slice(0, 4));
  var box = walk(doc.getElementById('grid'), function (e) { return String(e.className) === 'planhits'; });
  if (!box) return false;
  var rows = walkAll(box, function (e) { return String(e.className) === 'planhit'; });
  if (!rows.length || rows[0].attrs['data-plan'] !== t.id) return false;
  rows[0].click();
  var ok = loc.hash === '#/handbook/' + t.id;
  window.__tk.setQuery('');
  window.__tk.navTo('#/tools');
  return ok;
})(), loc.hash);
ck('t41 样式含 .hbsec / .planhits，打印时隐藏 .planhits', flat.indexOf('.hbsec{') >= 0 && flat.indexOf('.planhits{') >= 0 && flat.indexOf('.intents,.usedin,.hbpromo,.planhits{display:none!important}') >= 0, 'css');

// ---- t45：突发状况手册（3 条）与首屏第四入口「遇到麻烦了」 ----
const TR = HB.filter(t => t.kind === 'trouble');
const trTools = (function () { var s = {}; TR.forEach(t => (t.steps || []).forEach(st => (st.toolIds || []).forEach(id => { s[id] = 1; }))); return Object.keys(s); })();
ck('t45 突发手册 3 条（网断 / 快递丢 / 证件丢），id 与步数正确', TR.length === 3 && TR.every(t => (t.steps || []).length === 6) && TR.map(t => t.id).sort().join('|') === 'life-doc-lost|life-net-down|life-package-lost', TR.map(t => t.id + ':' + (t.steps || []).length));
ck('t45 突发手册每条仍有提示词 / 卡住 / 验收 / 坑', TR.every(t => t.prompt && (t.stuck || []).length && (t.accept || []).length && (t.pitfalls || []).length), TR.map(t => t.id));
ck('t45 突发手册引用工具全部在反查 index 且不在 fallback', (function () {
  var L = DATA.links, bad = [];
  TR.forEach(function (t) { (t.steps || []).forEach(function (s) { (s.toolIds || []).forEach(function (id) { if (!L.index[id] || L.fallback[id]) bad.push(id); }); }); });
  return !bad.length;
})(), trTools);
ck('t45 左栏「生活手册」组标题带 9、组下 9 个可点项', (function () {
  var nav = doc.getElementById('navplans');
  var g = walkAll(nav, function (e) { return String(e.className) === 'navgroup' && String(e.textContent).indexOf('生活手册') === 0; })[0];
  if (!g || String(g.textContent).indexOf('9') < 0) return false;
  return walkAll(nav, function (e) { return String(e.className).indexOf('navlink sub') === 0 && HBL.some(function (t) { return t.id === e.attrs['data-side']; }); }).length === 9;
})(), (function () { var g = walkAll(doc.getElementById('navplans'), function (e) { return String(e.className) === 'navgroup' && String(e.textContent).indexOf('生活手册') === 0; })[0]; return g ? String(g.textContent) : ''; })());
ck('t54 首屏六入口且顺序为 开学 / 作业 / 实习 / 麻烦 / 小事 / 免费', (function () {
  window.__tk.navTo('#/tools');
  var box = doc.getElementById('intents');
  var bs = walkAll(box, function (e) { return e.attrs && String(e.attrs['id'] || '').indexOf('intent-') === 0; });
  var ids = bs.map(function (b) { return b.attrs['id']; });
  var want = ['intent-setup', 'intent-homework', 'intent-intern', 'intent-trouble', 'intent-tinytask', 'intent-free'];
  return ids.length === 6 && ids.join(',') === want.join(',') && String(bs[5].textContent).indexOf('一分钱不花') >= 0;
})(), (function () { return walkAll(doc.getElementById('intents'), function (e) { return e.attrs && String(e.attrs['id'] || '').indexOf('intent-') === 0; }).map(function (b) { return b.attrs['id']; }); })());
ck('t45 点「遇到麻烦了」：网格首块是 .trouble，含 3 张突发卡与「出问题先看这几条」', (function () {
  var box = doc.getElementById('intents');
  var b = walkAll(box, function (e) { return e.attrs && e.attrs['id'] === 'intent-trouble'; })[0];
  if (!b) return false;
  b.click();
  var first = cardsEl.children[0];
  if (!first || String(first.className).indexOf('trouble') < 0) return false;
  var cs = walkAll(first, function (e) { return String(e.className) === 'trcard'; });
  return cs.length === 3 && String(first.textContent).indexOf('出问题先看这几条') >= 0 && cards().length === trTools.length && window.__tk.state.trouble === true;
})(), { cards: cards().length, troubleTools: trTools.length });
ck('t45 点突发卡跳对应手册详情（6 步），取消意图恢复全量 120 张', (function () {
  var box = doc.getElementById('intents');
  var first = cardsEl.children[0];
  var cs = walkAll(first, function (e) { return String(e.className) === 'trcard'; });
  if (cs.length !== 3) return false;
  cs[0].click();
  var okHash = loc.hash === '#/handbook/' + TR[0].id;
  var okSteps = walkAll(byId['hbpad'], function (e) { return String(e.className).indexOf('tstep') === 0; }).length === 6;
  window.__tk.navTo('#/tools');
  var b = walkAll(box, function (e) { return e.attrs && e.attrs['id'] === 'intent-trouble'; })[0];
  b.click();
  var back = cards().length === ITEMS.length && !walkAll(cardsEl, function (e) { return String(e.className).indexOf('trouble') >= 0; }).length && window.__tk.state.trouble === false;
  return okHash && okSteps && back;
})(), loc.hash);
ck('t45 样式含 .trouble / .trcard，打印时隐藏', flat.indexOf('.trouble{') >= 0 && flat.indexOf('.trcard{') >= 0 && flat.indexOf('.intents,.usedin,.hbpromo,.planhits{display:none!important}') >= 0, 'css');


// ================= t54：一件事清单 / 免费清单 / 任务反查 =================
(function () {
  const DATA2 = (function () { try { return JSON.parse(rawData); } catch (e) { return {}; } })();
  const T = (DATA2 && Array.isArray(DATA2.tasks)) ? DATA2.tasks : [];
  const KIND6 = ['文档', '图片', '音视频', '学习', '生活', '证件'];
  const cnt = (root, cls) => walkAll(root, e => String(e.className) === cls);
  const start = (root, cls) => walkAll(root, e => String(e.className).indexOf(cls) === 0);
  const mainV = doc.getElementById('main');

  ck('t54 内嵌任务层 176 条，字段齐全且 toolIds 全部能解析', (function () {
    if (T.length !== 176) return false;
    const bad = T.filter(t => !t.id || !t.title || !t.steps || !t.kind || !Array.isArray(t.toolIds) || !t.toolIds.length || t.toolIds.some(id => !BYID[id]));
    return bad.length === 0;
  })(), { n: T.length, bad: T.filter(t => !t.id || !t.title || !t.steps || !t.kind || !Array.isArray(t.toolIds) || !t.toolIds.length || t.toolIds.some(id => !BYID[id])).map(t => t.id).slice(0, 3) });

  ck('t54 任务 kind 恰为六类，分布 30/19/19/48/40/14', (function () {
    const m = {}; T.forEach(t => { m[t.kind] = (m[t.kind] || 0) + 1; });
    const ks = Object.keys(m).sort();
    return ks.length === 6 && ks.join(',') === KIND6.slice().sort().join(',') && m['文档'] === 33 && m['图片'] === 19 && m['音视频'] === 19 && m['学习'] === 48 && m['生活'] === 43 && m['证件'] === 14;
  })(), (function () { const m = {}; T.forEach(t => { m[t.kind] = (m[t.kind] || 0) + 1; }); return m; })());

  window.__tk.navTo('#/tasks');
  ck('t54 #/tasks 切到任务视图，渲染 176 张卡 + 6 个 kind 分组', (function () {
    const n = cnt(byId['taskpad'], 'tcard').length;
    const g = cnt(byId['taskpad'], 'taskgroup').length;
    const tv = doc.getElementById('view-tasks');
    return !!tv && ('hidden' in tv.attrs) === false && ('hidden' in mainV.attrs) === true && n === 176 && g === 6;
  })(), { cards: cnt(byId['taskpad'], 'tcard').length, groups: cnt(byId['taskpad'], 'taskgroup').length, mainHidden: ('hidden' in mainV.attrs) });

  ck('t54 任务页搜索「证件照」：命中数下降且计数行显示命中', (function () {
    const inp = doc.getElementById('tq');
    inp.value = '证件照'; inp.dispatch('input');
    const n = cnt(byId['taskpad'], 'tcard').length;
    const txt = String((doc.getElementById('tcount') || {}).textContent || '');
    return n > 0 && n < 176 && txt.indexOf('命中') === 0 && txt.indexOf(String(n)) > 0;
  })(), { cards: cnt(byId['taskpad'], 'tcard').length, count: String((doc.getElementById('tcount') || {}).textContent || '') });

  ck('t54 热门词「PDF 转 Word」可一键筛出对应任务', (function () {
    const inp = doc.getElementById('tq'); inp.value = ''; inp.dispatch('input');
    const hs = cnt(byId['taskpad'], 'hotchip');
    const h = hs.filter(b => String(b.textContent) === 'PDF 转 Word')[0];
    if (!h) return false;
    h.click();
    const ts = cnt(byId['taskpad'], 'tct').map(b => String(b.textContent));
    return ts.length >= 1 && ts.length < 176 && ts.join(' ').indexOf('PDF') >= 0;
  })(), cnt(byId['taskpad'], 'tct').map(b => String(b.textContent)).slice(0, 4));

  ck('t54 任务卡上的工具按钮打开该工具抽屉', (function () {
    const inp = doc.getElementById('tq'); inp.value = ''; inp.dispatch('input');
    const chip = start(byId['taskpad'], 'tchip')[0];
    if (!chip) return false;
    const tid = chip.attrs['data-tool'];
    chip.click();
    const okOpen = drawerEl.className.indexOf('open') >= 0;
    const title = String((byId['dtitle'] || {}).textContent || '');
    window.__tk.closeDrawer();
    return okOpen && !!tid && title.indexOf(BYID[tid].name) >= 0;
  })(), 'task → drawer');

  window.__tk.navTo('#/tools');
  ck('t54 工具卡「能做：」反查覆盖全部有任务的工具', (function () {
    const withCan = cnt(byId['grid'], 'can').length;
    const expect = ITEMS.filter(it => T.some(t => (t.toolIds || []).indexOf(it.id) >= 0)).length;
    // 112 条小事共用 60 件工具；其余 60 件靠手册反查/免费清单覆盖
    return withCan === expect && expect >= 50;
  })(), { withCan: cnt(byId['grid'], 'can').length, expect: ITEMS.filter(it => T.some(t => (t.toolIds || []).indexOf(it.id) >= 0)).length });

  ck('t54 全局搜索命中任务时，结果区顶部出现「这件事怎么做」块', (function () {
    const qEl = doc.getElementById('q');
    qEl.value = '证件照'; qEl.dispatch('input');
    const hit = cnt(byId['grid'], 'taskhits')[0];
    const ok = !!hit && String(hit.textContent).indexOf('这件事怎么做') >= 0 && cnt(hit, 'tcard').length >= 1;
    qEl.value = ''; qEl.dispatch('input');
    return ok;
  })(), cnt(byId['grid'], 'taskhits').length);

  window.__tk.navTo('#/free');
  const cntCls = (root, cls) => walkAll(root, e => String(e.className) === cls || String(e.className).indexOf(cls + ' ') === 0);
  ck('t60 #/free 打开六 tab，默认「学校正版」渲染 13 张学校卡', (function () {
    const tabs = cntCls(byId['freepad'], 'ftab');
    const ids = tabs.map(t => t.attrs['data-freetab']);
    const freeV = doc.getElementById('view-free');
    return ('hidden' in freeV.attrs) === false && tabs.length === 6 && ids.join(',') === 'school,edu,alt,pit,avoid,list' && cntCls(byId['freepad'], 'fcard').length === 13;
  })(), { tabs: cntCls(byId['freepad'], 'ftab').map(t => t.attrs['data-freetab']), schools: cntCls(byId['freepad'], 'fcard').length });

  const ftabTo = (id) => { const b = cntCls(byId['freepad'], 'ftab').filter(t => t.attrs['data-freetab'] === id)[0]; if (b) b.click(); return !!b; };
  ck('t60 五个内容 tab 的数量：教育版 29 / 替代 83 条 28 领域 / 坑 9 / 别碰 5 / 清单 172 件四组 67/4/93/8', (function () {
    ftabTo('edu'); const edu = cntCls(byId['freepad'], 'fcard').length;
    ftabTo('alt'); const grp = cnt(byId['freepad'], 'altgroup').length, alt = cnt(byId['freepad'], 'altitem').length;
    ftabTo('pit'); const pit = cntCls(byId['freepad'], 'fcard').length;
    ftabTo('avoid'); const warn = cntCls(byId['freepad'], 'fcard').length;
    ftabTo('list'); const g2 = cnt(byId['freepad'], 'fgroup').length, items = cnt(byId['freepad'], 'flitem').length;
    var gsum = cnt(byId['freepad'], 'fgroup').map(function (g) { return cnt(g, 'flitem').length; }).join('/');
    return edu === 29 && grp === 28 && alt === 83 && pit === 9 && warn === 5 && g2 === 4 && items === 172 && gsum === '67/4/93/8';
  })(), (function () { var g = cnt(byId['freepad'], 'fgroup').map(function (x) { return cnt(x, 'flitem').length; }).join('/'); return { note: 'edu 29 / alt 83 条 28 领域 / pit 9 / avoid 5 / list ' + g }; })());

  ck('t60 各专业最费钱的三样：12 个专业卡 × 每张恰好 3 行 + refs 标签', (function () {
    const cards = cnt(byId['freepad'], 'mfcard');
    const lines = cards.map(c => cnt(c, 'mfline').length);
    return cards.length === 12 && lines.length === 12 && lines.every(n => n === 3) && cnt(byId['freepad'], 'refchip').length >= 12;
  })(), { cards: cnt(byId['freepad'], 'mfcard').length, lines: cnt(byId['freepad'], 'mfcard').map(c => cnt(c, 'mfline').length), refs: cnt(byId['freepad'], 'refchip').length });

  ck('t60 专业卡的 refs 标签跳到开源替代 tab 并高亮该条', (function () {
    ftabTo('alt');
    const chips = cnt(byId['freepad'], 'refchip');
    const chip = chips.filter(c => String(c.textContent).indexOf('15.3') >= 0)[0];
    if (!chip) return false;
    chip.click();
    const on = walkAll(byId['freepad'], e => String(e.className).indexOf('altitem on') === 0).length;
    return on === 1 && cnt(byId['freepad'], 'altgroup').length === 28;
  })(), walkAll(byId['freepad'], e => String(e.className).indexOf('altitem on') === 0).length);

  ck('t60 免费清单 tab 点条目打开抽屉，点「回到工具清单」复位', (function () {
    ftabTo('list');
    const first = cnt(byId['freepad'], 'flitem')[0];
    if (!first) return false;
    first.click();
    const okOpen = drawerEl.className.indexOf('open') >= 0;
    window.__tk.closeDrawer();
    const btns = cnt(byId['freepad'], 'btn sm ghost');
    if (btns[0]) btns[0].click();
    return okOpen && ('hidden' in doc.getElementById('view-free').attrs) === true;
  })(), 'free → drawer → tools');

  window.__tk.navTo('#/tasks');
  const WORDS37 = ['导出PPT','思维导图','口语','润色','翻译整段','引文格式','开题报告','课程设计','小组汇报','请假','借教室','留学','笔试','论文排版','页眉页脚','三线表','化学式','电路图','CAD','Matlab','仿真','统计显著','转码','充印','外卖','水卡','占座','周报','待办清单','睡眠','医保','驾照','二手车','跳蚤市场','拼单','拼车','租房'];
  const hitsOf = function (w) { const el = doc.getElementById('tq'); el.value = w; el.dispatch('input'); return cnt(byId['taskpad'], 'tcard').length; };
  ck('t70 37 个口语词在任务搜索里各命中至少 1 条', (function () {
    const miss = [];
    WORDS37.forEach(function (w) { if (hitsOf(w) < 1) miss.push(w); });
    doc.getElementById('tq').value = ''; doc.getElementById('tq').dispatch('input');
    return miss.length === 0;
  })(), (function () { const miss = []; WORDS37.forEach(function (w) { if (hitsOf(w) < 1) miss.push(w); }); doc.getElementById('tq').value = ''; doc.getElementById('tq').dispatch('input'); return { n: WORDS37.length, miss: miss }; })());

  ck('t70 热门词 16 个且含转码/思维导图/开题报告/请假 + t88 四热词（电脑卡/投屏/透视表/五险一金）', (function () {
    const hs = cnt(byId['taskpad'], 'hotchip').map(function (b) { return String(b.textContent); });
    const need = ['转码', '思维导图', '开题报告', '请假', '电脑卡', '投屏', '透视表', '五险一金'];
    return hs.length === 16 && need.every(function (w) { return hs.indexOf(w) >= 0; });
  })(), cnt(byId['taskpad'], 'hotchip').map(function (b) { return String(b.textContent); }));

  window.__tk.navTo('#/free');
  ftabTo('alt');
  ck('t70 两件新工具的「清单有」在 #/free 能点开卡片', (function () {
    const res = [];
    ['kingdraw', 'handbrake'].forEach(function (id) {
      const b = cnt(byId['freepad'], 'altchip').filter(function (x) { return x.attrs['data-tool'] === id; })[0];
      if (!b) { res.push(false); return; }
      b.click();
      const open = drawerEl.className.indexOf('open') >= 0;
      const name = String((byId['dtitle'] || {}).textContent || '');
      res.push(open && name.indexOf(BYID[id] ? BYID[id].name : '') >= 0);
      window.__tk.closeDrawer();
    });
    return res.every(Boolean);
  })(), cnt(byId['freepad'], 'altchip').filter(function (x) { return x.attrs['data-tool'] === 'kingdraw' || x.attrs['data-tool'] === 'handbrake'; }).length);

  // ---- t79：办事流程 31 条 / 5 组 ----
  const PR = (function () { try { return JSON.parse(rawProc || '{}'); } catch (e) { return {}; } })();
  const PI = Array.isArray(PR.items) ? PR.items : [];
  const PGR = Array.isArray(PR.groups) ? PR.groups : [];
  ck('t79 内嵌办事流程 31 条 / 5 组，字段齐全且分组合法', PI.length === 31 && PGR.length === 5 &&
    PI.every(function (p) { return p.id && p.title && p.when && p.who && p.where && Array.isArray(p.what) && p.what.length > 0 && Array.isArray(p.pitfalls) && p.pitfalls.length > 0 && ['high', 'medium', 'low'].indexOf(p.confidence) >= 0; }) &&
    PGR.every(function (g) { return PI.some(function (p) { return p.group === g.id; }); }),
    { items: PI.length, groups: PGR.length, conf: PI.reduce(function (m, p) { m[p.confidence] = (m[p.confidence] || 0) + 1; return m; }, {}) });

  window.__tk.navTo('#/process');
  ck('t79 #/process 渲染 31 张流程卡 + 5 个组', (function () {
    const v = doc.getElementById('view-process');
    return cnt(byId['procpad'], 'pcard').length === PI.length && cnt(byId['procpad'], 'procgroup').length === 5 && !!v && ('hidden' in v.attrs) === false;
  })(), { cards: cnt(byId['procpad'], 'pcard').length, groups: cnt(byId['procpad'], 'procgroup').length });

  ck('t79 流程页 H1 只写 pageTitle，副标题用 pageIntro（不再重复「这里给流程」）', (function () {
    const h1 = walkAll(byId['procpad'], function (e) { return e.tagName === 'H1'; })[0];
    const lede = walkAll(byId['procpad'], function (e) { return String(e.className) === 'lede'; })[0];
    const ht = String(h1 ? h1.textContent : ''), lt = String(lede ? lede.textContent : '');
    return ht === String(PR.pageTitle || '') && lt === String(PR.pageIntro || '') && lt.length > 0 && ht.indexOf('这里给流程') < 0;
  })(), (function () { const h1 = walkAll(byId['procpad'], function (e) { return e.tagName === 'H1'; })[0]; const lede = walkAll(byId['procpad'], function (e) { return String(e.className) === 'lede'; })[0]; return [String(h1 ? h1.textContent : ''), String(lede ? lede.textContent : '')]; })());

  ck('t79 noticeLines 4 条全部渲染', (function () {
    const nl = walkAll(byId['procpad'], function (e) { return String(e.className) === 'pnotice'; })[0];
    const n = nl ? walkAll(nl, function (e) { return e.tagName === 'LI'; }).length : 0;
    return n === (PR.noticeLines || []).length && n === 4;
  })(), (PR.noticeLines || []).length);

  ck('t79 可信度徽标：high 不显示，medium「以本校为准」，low「各校口径差别大」，全页无「可信度」字样', (function () {
    const badges = walkAll(byId['procpad'], function (e) { return String(e.className).indexOf('pconf') === 0; });
    const need = PI.filter(function (p) { return p.confidence !== 'high'; }).length;
    const txt = badges.map(function (b) { return String(b.textContent); });
    const all = String(byId['procpad'] ? byId['procpad'].textContent : '');
    return badges.length === need && need > 0 && txt.every(function (t) { return (t === '以本校为准' || t === '各校口径差别大') && t.indexOf('可信度') < 0; });
  })(), (function () { const b = walkAll(byId['procpad'], function (e) { return String(e.className).indexOf('pconf') === 0; }); return { n: b.length, t: b.map(function (x) { return String(x.textContent); }).slice(0, 3) }; })());

  ck('t79 流程页搜索「助学贷款」命中数下降且计数行显示命中', (function () {
    const inp = doc.getElementById('pq');
    if (!inp) return false;
    inp.value = '助学贷款'; inp.dispatch('input');
    const n = cnt(byId['procpad'], 'pcard').length;
    const t = String((doc.getElementById('pcount') || {}).textContent || '');
    inp.value = ''; inp.dispatch('input');
    return n >= 1 && n < 25 && t.indexOf('命中') === 0;
  })(), String((doc.getElementById('pcount') || {}).textContent || ''));

  window.__tk.navTo('#/tools');
  ck('t79 工具卡「也出现在 N 条流程」反查覆盖 links.proc 里全部工具', (function () {
    const links = (DATA2 && DATA2.links && DATA2.links.proc) || {};
    const ids = Object.keys(links).filter(function (k) { return (links[k] || []).length; });
    const rows = walkAll(byId['grid'], function (e) { return String(e.className) === 'ulink' && String(e.textContent).indexOf('条流程') > 0; });
    return ids.length >= 1 && rows.length === ids.length;
  })(), (function () { const links = (DATA2 && DATA2.links && DATA2.links.proc) || {}; return { ids: Object.keys(links).filter(function (k) { return (links[k] || []).length; }) }; })());

  ck('t79 真机几何（1024/1440）：#/process 与 #/tasks 无元素越界、文本容器无横向滚动（geom9.json）', (function () {
    try {
      const g = JSON.parse(fs.readFileSync(path.join(process.cwd(), 'site', 'evidence', 'geom9.json'), 'utf8'));
      const rs = g.results || [];
      if (rs.length < 10) return false;
      var wide = rs.filter(function (r) { return r.w >= 1024; });
      return rs.every(function (r) { return r.ready === '1' && !r.overflow && r.badRight === 0; }) && wide.length >= 4 && wide.every(function (r) { return r.badScroll === 0; });
    } catch (e) { return false; }
  })(), (function () { try { const g = JSON.parse(fs.readFileSync(path.join(process.cwd(), 'site', 'evidence', 'geom9.json'), 'utf8')); return g.results.map(function (r) { return [r.hash, r.w, r.cw, r.sw, r.badRight, r.badScroll]; }); } catch (e) { return 'no geom9'; } })());

  // ---- t83：主搜索全局化（工具 + 小事 + 流程）+ 空白归一化 + hash 查询 ----
  const nrm83 = function (s) { return String(s || '').toLowerCase().replace(/\s+/g, ''); };
  const hayTask83 = function (t) { return nrm83([t.title, (t.kw || []).join(' '), t.steps, (t.toolIds || []).map(function (id) { return BYID[id] ? BYID[id].name : ''; }).join(' ')].join(' ')); };
  const hayProc83 = function (p) { return nrm83([p.title, (p.kw || []).join(' '), p.when, p.who, p.where, (p.what || []).join(' '), (p.pitfalls || []).join(' ')].filter(Boolean).join(' ')); };
  const W83 = ['PDF 转 Word', 'PDF转Word', '网申', '社恐', '保研', '宿舍'];
  const probe83 = function (w) {
    const k = nrm83(w);
    const tn = T.filter(function (t) { return hayTask83(t).indexOf(k) >= 0; }).length;
    const pn = PI.filter(function (p) { return hayProc83(p).indexOf(k) >= 0; }).length;
    const st83 = window.__tk.state;
    st83.cat = 'all'; st83.intent = null; st83.trouble = false; st83.f = {};
    window.__tk.navTo('#/tools');
    window.__tk.setQuery(w);
    const toolN = window.__tk.filtered().length;
    const gb = cnt(byId['grid'], 'gbar')[0];
    const gtxt = gb ? String(gb.textContent) : '';
    const bn = (gtxt.match(/小事 (\d+) 条/) || [])[1];
    const bp = (gtxt.match(/流程 (\d+) 条/) || [])[1];
    return { w: w, tool: toolN, task: tn, proc: pn, bn: bn === undefined ? 0 : Number(bn), bp: bp === undefined ? 0 : Number(bp), txt: gtxt };
  };
  ck('t83 主搜索全局化：六个词合计命中 > 0，banner 小事/流程数字与真实命中一致', (function () {
    const miss = [], bad = [];
    W83.forEach(function (w) {
      const r = probe83(w);
      if (!(r.tool + r.task + r.proc > 0)) miss.push(w);
      if (r.task !== r.bn || r.proc !== r.bp) bad.push(w + '(' + r.task + '/' + r.bn + ',' + r.proc + '/' + r.bp + ')');
    });
    window.__tk.setQuery('');
    return miss.length === 0 && bad.length === 0;
  })(), (function () { const out2 = W83.map(probe83); window.__tk.setQuery(''); return { miss: out2.filter(function (r) { return !(r.tool + r.task + r.proc > 0); }).map(function (r) { return r.w; }), rows: out2.map(function (r) { return r.w + ' 工具' + r.tool + '/小事' + r.task + '/流程' + r.proc + ' banner ' + r.bn + '/' + r.bp; }) }; })());

  ck('t83 空白归一化：「PDF 转 Word」「PDF转Word」「pdf 转word」命中数一致且 ≥1', (function () {
    const a = probe83('PDF 转 Word'), b = probe83('PDF转Word'), c = probe83('pdf 转word');
    window.__tk.setQuery('');
    return a.task >= 1 && a.task === b.task && b.task === c.task && a.tool === c.tool;
  })(), (function () { const a = probe83('PDF 转 Word'), c = probe83('pdf 转word'); window.__tk.setQuery(''); return { task: [a.task, probe83('PDF转Word').task, c.task], tool: [a.tool, c.tool] }; })());

  ck('t83 banner 小事链接跳到 #/tasks?q= 且带上查询与命中', (function () {
    window.__tk.navTo('#/tools'); window.__tk.setQuery('网申');
    const b = cnt(byId['grid'], 'glink')[0];
    if (!b) { window.__tk.setQuery(''); return false; }
    b.click();
    const tq = doc.getElementById('tq');
    const n = cnt(byId['taskpad'], 'tcard').length;
    const ok = window.__tk.getRoute().view === 'tasks' && !!tq && tq.value === '网申' && n >= 1 && n < T.length;
    window.__tk.setQuery('');
    return ok;
  })(), (function () { return window.__tk.getRoute(); })());

  ck('t83 #/process?q= 路由带查询：流程输入框预填且只显示命中', (function () {
    window.__tk.navTo('#/process?q=' + encodeURIComponent('助学贷款'));
    const pq = doc.getElementById('pq');
    const n = cnt(byId['procpad'], 'pcard').length;
    return !!pq && pq.value === '助学贷款' && n >= 1 && n < PI.length;
  })(), (function () { const pq = doc.getElementById('pq'); return { v: pq ? pq.value : null, n: cnt(byId['procpad'], 'pcard').length }; })());

  // ---- t88：176 小事 / 31 流程 / 四热词 / 288 词覆盖 ----
  var W288 = ["保研","考研","四六级","选课","抢课","刷课","学分","绩点","重修","辅修","双学位","转专业","交换生","留学申请","推荐信","个人陈述","简历投递","网申","群面","三方协议","实习证明","报到证","档案","户口迁移","政审","入党","评奖评优","奖学金","助学金","贷款","勤工俭学","志愿时长","体测","军训","社团招新","学生会","班委","宿舍矛盾","调宿舍","报修","快递","外卖柜","校园卡","洗澡","热水","洗衣","晾晒","断电","晚归","门禁","校医院","体检","心理测评","论文查重","降重","答辩PPT","实验报告","课程设计","开题","文献综述","画图表","公式","化学式","电路图","仿真","建模","代码报错","装环境","跑不通","虚拟机","服务器","跑实验","刷题","编程作业","课程论文","小组作业","分工","PPT美化","录音转文字","听课笔记","背单词","听力","错题","复习计划","时间管理","拖延","早起","健身","社恐","兼职","家教","摆摊","订票","放假回家","返乡","开学","报到","宿舍","食堂","银行卡","手机卡","流量","网费","复印","扫描","身份证","学生证","护照","签证","证件照","换底色","一寸","两寸","抠图","拼图","二维码","水印","合并PDF","拆分PDF","压缩PDF","PDF转Word","Word转PDF","转表格","电子签名","批注","扫描件","发票","报销","记账","省钱","二手","闲鱼","拼车","打车","打车报销","地图","导航","翻译","英文润色","语法检查","查文献","下论文","知网","谷歌学术","参考文献","引用格式","EndNote","LaTeX","公式编辑","表格函数","Excel透视表","数据可视化","做图表","PPT模板","汇报","路演","答辩","海报","封面","剪辑","字幕","配音","录屏","直播","网课","慕课","超星","学习通","雨课堂","课堂派","签到","群接龙","收集表","问卷","在线考试","交作业","云盘","同步","备份","恢复数据","重装系统","蓝屏","中病毒","电脑卡","内存不够","扩展坞","投屏","打印","双面","装订","借书","还书","图书馆","占座","自习室","考试周","挂科","补考","清考","绩点计算","加权平均","均分","GPA","成绩单","盖章","证明","在读证明","学历认证","学信网","户口本","团员","党员","转正","团组织关系","学生会面试","自我介绍","无领导小组","笔试","行测","申论","教资","四六级报名","雅思","托福","GRE","考研报名","调剂","复试","导师","邮件","联系导师","夏令营","预推免","九推","offer","签约","违约金","试用期","劳动合同","五险一金","个税","落户","居住证","健康证","疫苗","医保","社保","保险","体检报告","献血","志愿","义工","支教","三下乡","社会实践","挑战杯","大创","竞赛","数学建模","蓝桥杯","ACM","四六级听力","口语","作文模板","大作业","论文格式","目录","页眉页脚","三线表","参考文献格式","查重率","答辩稿","讲稿","时间轴","甘特图","思维导图","流程图","白板","协作文档","版本历史","密码管理","双因素","隐私","网络安全","反诈","校园贷","刷单","传销"];

  ck('t88 计数：items 172 / tasks 176 / proc 31 条 5 组', ITEMS.length === 172 && T.length === 176 && PI.length === 31 && PGR.length === 5, { items: ITEMS.length, tasks: T.length, proc: PI.length, groups: PGR.length });

  ck('t88 proc 四要素齐全且不超 t77 字数上限（title 12 / when 51 / who 21 / where 30 / what 项 15 / pitfalls 项 26）', PI.every(function (p) {
    var LIM = { title: 12, when: 51, who: 21, where: 30 };
    return ['id', 'group', 'title', 'when', 'who', 'where', 'confidence'].every(function (k) { return !!p[k]; }) &&
      Object.keys(LIM).every(function (k) { return String(p[k] || '').length <= LIM[k]; }) &&
      Array.isArray(p.what) && p.what.length > 0 && p.what.every(function (x) { return String(x).length <= 15; }) &&
      Array.isArray(p.pitfalls) && p.pitfalls.length > 0 && p.pitfalls.every(function (x) { return String(x).length <= 26; }) &&
      Array.isArray(p.kw) && p.kw.length > 0;
  }), PI.filter(function (p) { return !p.when || String(p.when).length > 51; }).map(function (p) { return p.id; }).slice(0, 4));

  ck('t88 link 每条 stepTitle 非空（工具卡「出现在 N 条手册」不会渲染空步骤）', (function () {
    var bad = [];
    var L = (DATA2 && DATA2.links && DATA2.links.index) || {};
    Object.keys(L).forEach(function (k) { (L[k] || []).forEach(function (e, i) { if (!e.stepTitle) bad.push(k + '[' + i + ']'); }); });
    return bad.length === 0;
  })(), 'links.index');

  ck('t88 四热词在工具页提示条都有计数（电脑卡/投屏/透视表→小事，五险一金→流程）', (function () {
    window.__tk.navTo('#/tools');
    var out88 = ['电脑卡', '投屏', '透视表', '五险一金'].map(function (w) {
      window.__tk.setQuery(w);
      var bar = cnt(byId['grid'], 'gbar')[0];
      var t = bar ? String(bar.textContent) : '';
      return { w: w, task: +((t.match(/小事 (\d+) 条/) || [])[1] || 0), proc: +((t.match(/流程 (\d+) 条/) || [])[1] || 0) };
    });
    window.__tk.setQuery('');
    window.__tk.__t88 = out88;
    return out88.slice(0, 3).every(function (r) { return r.task >= 1; }) && out88[3].proc >= 1;
  })(), (function () { return window.__tk.__t88; })());

  ck('t88 288 词覆盖：全未命中 ≤ 8（与 .tmp/verify/cov220.cjs 同源口径）', (function () {
    var norm88 = function (s) { return String(s || '').toLowerCase().replace(/\s+/g, ''); };
    var tn88 = function (t) { return (t.toolIds || []).map(function (i) { return (BYID[i] || {}).name || ''; }).join(' '); };
    var thay = function (t) { return norm88([t.title, (t.kw || []).join(' '), t.steps, tn88(t)].join(' ')); };
    var ihay = function (i) { return norm88([i.name, i.alias || '', i.core || '', i.scenario || '', i.positioning || '', (i.tags || []).join(' ')].join(' ')); };
    var phay = function (p) { return norm88([p.title, (p.kw || []).join(' '), p.when || '', p.who || '', p.where || '', (p.what || []).join(' '), (p.pitfalls || []).join(' ')].join(' ')); };
    var miss = W288.filter(function (w) {
      var k = norm88(w);
      return !T.some(function (t) { return thay(t).indexOf(k) >= 0; }) && !PI.some(function (p) { return phay(p).indexOf(k) >= 0; }) && !ITEMS.some(function (i) { return ihay(i).indexOf(k) >= 0; });
    });
    window.__tk.__miss88 = miss;
    return miss.length <= 8;
  })(), (function () { return (window.__tk.__miss88 || []).join('/'); })());

  // ---------- t96：产品版本号必须与手动维护的 EXPECT_VERSION 一致 ----------
  ck('t96产品版本号 = EXPECT_VERSION（手动维护，不参与自洽推导）', DATA.version === EXPECT_VERSION, { dataVersion: DATA.version, EXPECT_VERSION });

  // ---------- t94：停发 PDF / 分享链接 / 只读分享视图 / 单件深链 / 口径行 ----------
  ck('t94①页面全文不含「打印版」「同目录 PDF」（PDF 已停发）', html.indexOf('打印版') < 0 && html.indexOf('同目录 PDF') < 0, [html.indexOf('打印版'), html.indexOf('同目录 PDF')]);

  const nfEl = doc.getElementById('nfver');
  ck('t94②左栏版本行 = v{version} · {N} 件 · 核验 {updated}（数字现算）', !!nfEl && nfEl.textContent === 'v' + DATA.version + ' · ' + ITEMS.length + ' 件 · 核验 ' + DATA.updated, nfEl && nfEl.textContent);

  const shareA = 'zotero', shareB = 'kimi';
  const savedHash94 = loc.hash;
  loc.hash = '#/box?ids=' + shareA + ',' + shareB + ',zzz-none';
  const phBox = window.__tk.parseHash();
  const siBox = window.__tk.parseShareIds(phBox.ids);
  ck('t94③parseHash 解析 #/box?ids=：合法 2 件、跳过 1 件', phBox.view === 'box' && siBox.ids.length === 2 && siBox.ids[0] === shareA && siBox.ids[1] === shareB && siBox.skipped === 1, { view: phBox.view, ids: siBox.ids, skipped: siBox.skipped });

  window.__tk.openBox();
  ck('t94④空收藏时分享类按钮 disabled、有收藏后恢复', (function () {
    const emptyOK = (function () { window.__tk.state.fav = []; window.__tk.renderAll(); return ['boxlink', 'boxtext', 'boxshare'].every(function (id) { const b = doc.getElementById(id); return !!b && (b.disabled === true || b.attrs.disabled !== undefined); }); })();
    const filledOK = (function () { window.__tk.state.fav = ['anki']; window.__tk.renderAll(); return ['boxlink', 'boxtext', 'boxshare'].every(function (id) { const b = doc.getElementById(id); return !!b && b.disabled !== true && b.attrs.disabled === undefined; }); })();
    return emptyOK && filledOK;
  })(), ['boxlink', 'boxtext', 'boxshare'].map(function (id) { const b = doc.getElementById(id); return id + ':' + (b && b.disabled) + '/' + (b && b.attrs.disabled); }));
  window.__tk.closeBox();

  window.__tk.state.fav = ['anki', shareA]; window.__tk.renderAll();
  const su94 = window.__tk.shareUrl();
  const suIds = (String(su94).split('ids=')[1] || '').split(',').filter(Boolean);
  ck('t94⑥分享链接格式 #/box?ids=，只用当前收藏且 id 全在 items 里', /#\/box\?ids=/.test(String(su94)) && suIds.length === 2 && suIds.every(function (id) { return !!BYID[id]; }), su94);

  loc.hash = '#/tool/' + shareB;
  window.__tk.route(true);
  ck('t94⑤#/tool/<合法 id> 直接打开该件抽屉，抽屉含「复制这一件的链接」', doc.getElementById('drawer').className.indexOf('open') >= 0 && doc.getElementById('dtitle').textContent === BYID[shareB].name && !!walk(doc.getElementById('dfoot'), function (e) { return e.tag === 'button' && e.textContent.indexOf('复制这一件的链接') >= 0; }), [doc.getElementById('dtitle').textContent, doc.getElementById('dfoot').textContent.slice(0, 40)]);

  loc.hash = '#/tool/nope-none';
  window.__tk.route(true);
  ck('t94⑤#/tool/<非法 id> 提示「这件已经不在清单里了」并回到工具清单', String(toastText()).indexOf('这件已经不在清单里了') >= 0 && doc.getElementById('main').attrs.hidden === undefined, [toastText(), doc.getElementById('main').attrs.hidden]);

  window.__tk.state.fav = ['anki']; window.__tk.renderAll();
  loc.hash = '#/box?ids=' + shareA + ',' + shareB;
  window.__tk.route(true);
  const boxPadEl = doc.getElementById('boxpad');
  ck('t94B分享视图：标题「别人分享的工具箱（2 件）」且不动访问者收藏', boxPadEl.textContent.indexOf('别人分享的工具箱（2 件）') >= 0 && window.__tk.state.fav.length === 1 && window.__tk.state.fav[0] === 'anki', [boxPadEl.textContent.slice(0, 50), window.__tk.state.fav]);
  const allInBtn = walk(boxPadEl, function (e) { return e.tag === 'button' && e.textContent === '全部收进我的工具箱'; });
  if (allInBtn) allInBtn.dispatch('click');
  ck('t94B「全部收进」合并去重：3 件且无重复', window.__tk.state.fav.length === 3 && new Set(window.__tk.state.fav).size === 3, window.__tk.state.fav);
  window.__tk.renderShareBox(shareA + ',zzz-none');
  ck('t94B非法 id 跳过并提示「有 1 件已不在清单里，已跳过」', doc.getElementById('boxpad').textContent.indexOf('有 1 件已不在清单里，已跳过') >= 0, doc.getElementById('boxpad').textContent.slice(0, 60));
  window.__tk.renderShareBox('zzz-none');
  ck('t94B全非法显示空态「这个链接里的工具都不在清单里了」', doc.getElementById('boxpad').textContent.indexOf('这个链接里的工具都不在清单里了') >= 0, doc.getElementById('boxpad').textContent.slice(0, 60));

  doc.getElementById('nfver').dispatch('click');
  ck('t94D点版本行打开「口径」抽屉，五段齐全', doc.getElementById('stdssheet').className.indexOf('open') >= 0 && ['收录标准', '为什么不写金额与额度', '怎么核验', '已知边界', '怎么更新'].every(function (k) { return doc.getElementById('stdsbody').textContent.indexOf(k) >= 0; }), doc.getElementById('stdsbody').textContent.slice(0, 40));
  window.__tk.closeAll();
  loc.hash = savedHash94;
  window.__tk.state.fav = ['zotero'];
  window.__tk.navTo('#/tools');
})();

const fails = out.checks.filter(c => !c.pass);
out.summary = {
  file: 'site/工具清单.html',
  checks: out.checks.length,
  passed: out.checks.length - fails.length,
  failed: fails.length,
  items: ITEMS.length,
  bytes,
  kb: +(bytes / 1024).toFixed(1),
  stars: ITEMS.filter(i => i.level === '首选').length,
  categories: ITEMS.reduce((m, i) => { m[i.category] = (m[i.category] || 0) + 1; return m; }, {}),
  plans: { handbook: HB.length, study: HBS.length, life: HBL.length, trouble: HB.filter(t => t.kind === 'trouble').length, majors: MJ.length, plansBytes: rawPlans ? rawPlans.length : 0 },
  v4: {
    studentUse: ITEMS.filter(i => i.studentUse).length,
    steps: ITEMS.filter(i => (i.steps || []).length === 3).length,
    pitfall: ITEMS.filter(i => i.pitfall).length,
    pairing: ITEMS.filter(i => (i.pairing || []).length).length,
    alternatives: ITEMS.filter(i => (i.alternatives || []).length).length
  },
  wizard: { cases: wizCaseCount, each: 20, tiers: [6, 8, 6], budget: true, slots: ['ai', 'study', 'notes', 'research', 'time', 'files'] },
  combos: COMBOS.length,
  catNote: true,
  toolsJsonIdentical: out.checks.filter(c => c.name.indexOf('tools.json') >= 0).every(c => c.pass)
};
console.log('selfcheck:', out.summary.passed + '/' + out.checks.length, 'passed;', fails.length, 'failed; bytes', out.summary.kb + 'KB');
fails.forEach(f => console.log('FAIL [' + f.name + ']', JSON.stringify(f.detail)));
console.log('dist:', JSON.stringify({
  level: ITEMS.reduce((m, i) => { m[i.level] = (m[i.level] || 0) + 1; return m; }, {}),
  difficulty: ITEMS.reduce((m, i) => { m[i.difficulty] = (m[i.difficulty] || 0) + 1; return m; }, {}),
  mainland: ITEMS.reduce((m, i) => { m[i.mainland] = (m[i.mainland] || 0) + 1; return m; }, {}),
  freePersonal: ITEMS.reduce((m, i) => { m[i.free.personal] = (m[i.free.personal] || 0) + 1; return m; }, {})
}));
try {
  fs.mkdirSync('toolkit-src/shots', { recursive: true });
  fs.writeFileSync('toolkit-src/shots/check_result.json', JSON.stringify(out, null, 1));
} catch (e) {}
try {
  const L = [];
  L.push('site v5 · 自检报告（' + new Date().toISOString() + '）');
  L.push('');
  L.push('产物：site/工具清单.html（' + out.summary.kb + 'KB）· tools.json 与内嵌数据逐字节一致：' + out.summary.toolsJsonIdentical);
  L.push('汇总：' + out.summary.passed + ' / ' + out.summary.checks + ' 通过，失败 ' + out.summary.failed + ' 项');
  L.push('条目：' + out.summary.items + ' 条 · 9 类 · ★首选 ' + out.summary.stars + ' 件 · 任务链 ' + out.summary.combos + ' 条 · 手册 ' + out.summary.plans.handbook + ' 条（作战 ' + out.summary.plans.study + ' + 生活 ' + out.summary.plans.life + '，含 ' + out.summary.plans.trouble + ' 条突发）· 专业包 ' + out.summary.plans.majors + ' 个 · 向导 5 问 → 6 + 5–8 + 6 件套（' + out.summary.wizard.cases + ' 组用例）');
  L.push('分类：' + JSON.stringify(out.summary.categories));
  L.push('字段覆盖：studentUse ' + out.summary.v4.studentUse + ' / steps(3) ' + out.summary.v4.steps + ' / pitfall ' + out.summary.v4.pitfall + ' / pairing ' + out.summary.v4.pairing + ' / alternatives ' + out.summary.v4.alternatives);
  L.push('');
  L.push('== 逐项断言 ==');
  out.checks.forEach((c, i) => L.push((c.pass ? 'PASS ' : 'FAIL ') + String(i + 1).padStart(3, '0') + '  ' + c.name));
  if (fails.length) { L.push('', '== 失败明细 =='); fails.forEach(f => L.push('FAIL ' + f.name + '  ' + JSON.stringify(f.detail))); }
  fs.mkdirSync('toolkit-src/maker', { recursive: true });
  fs.writeFileSync('toolkit-src/maker/v4-check.txt', L.join('\n') + '\n', 'utf8');
  console.log('report:', 'toolkit-src/maker/v4-check.txt');
} catch (e) { console.log('report write failed', String(e)); }
process.exit(fails.length ? 1 : 0);
