(function(){
"use strict";
// ---------- 错误边界 + 离线检测 ----------
window.addEventListener('error', function (e) {
  var grid = document.getElementById('grid');
  if (grid && !document.body.getAttribute('data-ready')) {
    var fb = document.createElement('div');
    fb.className = 'error-fallback';
    var h2 = document.createElement('h2'); h2.textContent = '页面加载出错';
    var p = document.createElement('p'); p.textContent = '数据解析或渲染时遇到问题。请刷新重试，或检查浏览器控制台获取详情。';
    var btn = document.createElement('button'); btn.textContent = '刷新页面';
    btn.onclick = function () { location.reload(); };
    fb.appendChild(h2); fb.appendChild(p); fb.appendChild(btn);
    while (grid.firstChild) grid.removeChild(grid.firstChild);
    grid.appendChild(fb);
  }
});
window.addEventListener('unhandledrejection', function (e) {
  if (typeof console !== 'undefined') console.warn('Unhandled rejection:', e.reason);
});
function setupOffline() {
  var bar = document.createElement('div');
  bar.className = 'offline-bar';
  bar.textContent = '⚠ 当前处于离线状态 · 数据来自本地缓存，功能正常可用';
  document.body.appendChild(bar);
  function update() {
    if (!navigator.onLine) bar.classList.add('show');
    else bar.classList.remove('show');
  }
  window.addEventListener('online', update);
  window.addEventListener('offline', update);
  update();
}
setupOffline();

// ---------- 启动特效 ----------
function setupEntrance() {
  // 1. 品牌闪屏：600ms 后淡出
  var splash = document.getElementById('splash');
  if (splash) {
    setTimeout(function () {
      splash.classList.add('hide');
      setTimeout(function () { if (splash.parentNode) splash.parentNode.removeChild(splash); }, 600);
    }, 600);
  }
  // 2. Hero 交错入场
  try {
    var hero = document.querySelector ? document.querySelector('.hero') : null;
    if (hero) setTimeout(function () { hero.classList.add('ready'); }, 200);
  } catch (e) {}
  // 3. 卡片瀑布入场（首次渲染后 stagger）
  var firstRender = true;
  var _renderGrid = renderGrid;
  renderGrid = function () {
    _renderGrid();
    try {
      var cards = document.querySelectorAll ? document.querySelectorAll('#grid .card') : [];
      if (firstRender) {
        firstRender = false;
        for (var i = 0; i < cards.length; i++) {
          (function (c, idx) { setTimeout(function () { c.classList.add('ready'); }, idx * 30); })(cards[i], i);
        }
      } else {
        for (var j = 0; j < cards.length; j++) { cards[j].classList.add('ready'); }
      }
    } catch (e) {}
  };
  // 4. 滚动揭示
  try {
    if ('IntersectionObserver' in window) {
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
      }, { threshold: 0.15 });
      var reveals = document.querySelectorAll ? document.querySelectorAll('.reveal') : [];
      for (var k = 0; k < reveals.length; k++) { io.observe(reveals[k]); }
    }
  } catch (e) {}
}

// ---------- PWA 安装提示 ----------
var pwaDeferred = null;
function setupPWAInstall() {
  if (!('serviceWorker' in navigator) && !('BeforeInstallPromptEvent' in window)) return;
  window.addEventListener('beforeinstallprompt', function (e) {
    e.preventDefault();
    pwaDeferred = e;
    if (document.querySelector('.pwa-install')) return;
    var bar = document.createElement('div');
    bar.className = 'pwa-install';
    var sp = document.createElement('span'); sp.textContent = '安装到桌面，离线可用';
    var ok = document.createElement('button'); ok.id = 'pwa-ok'; ok.textContent = '安装';
    var no = document.createElement('button'); no.id = 'pwa-no'; no.className = 'dismiss'; no.textContent = '以后再说';
    bar.appendChild(sp); bar.appendChild(ok); bar.appendChild(no);
    document.body.appendChild(bar);
    document.getElementById('pwa-ok').onclick = function () {
      if (!pwaDeferred) return;
      pwaDeferred.prompt();
      pwaDeferred.userChoice.then(function () { bar.remove(); pwaDeferred = null; });
    };
    document.getElementById('pwa-no').onclick = function () { bar.remove(); };
  });
  // Service Worker 注册（仅 http/https 环境，单文件本地打开跳过）
  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')) {
    window.addEventListener('load', function () {
      navigator.serviceWorker.register('sw.js').catch(function () {});
    });
  }
}

// ---------- 创新功能 ----------
// 0. 密度切换
var S_density = 'standard';
function renderDensity() {
  var grid = document.getElementById('grid');
  if (grid) grid.className = grid.className.replace(/\sdensity-\w+/, '') + (S_density !== 'standard' ? ' density-' + S_density : '');
  var dt = document.getElementById('density-toggle');
  if (dt) {
    var btns = dt.querySelectorAll ? dt.querySelectorAll('button') : [];
    for (var i = 0; i < btns.length; i++) {
      btns[i].className = btns[i].getAttribute('data-d') === S_density ? 'on' : '';
    }
  }
}

// 1. 搜索自动补全
var acActive = -1, acItems = [];
function buildAutocomplete(q) {
  var ac = document.getElementById('autocomplete');
  if (!ac) return;
  clear(ac);
  acItems = [];
  if (!q || q.length < 1) { ac.className = 'autocomplete'; return; }
  var nq = norm(q), hits = [];
  ITEMS.forEach(function (it) {
    var h = hayOf(it);
    if (h.toLowerCase().indexOf(nq) >= 0) {
      hits.push({ id: it.id, name: it.name, cat: CATNAME[it.category] || it.category, score: h.toLowerCase().indexOf(nq) });
    }
  });
  hits.sort(function (a, b) { return a.score - b.score; });
  hits = hits.slice(0, 8);
  if (!hits.length) { ac.className = 'autocomplete'; return; }
  hits.forEach(function (h, i) {
    var div = E('div', 'ac-item');
    div.setAttribute('data-id', h.id);
    var nm = E('span', null, h.name);
    var ct = E('span', 'ac-cat', h.cat);
    div.appendChild(nm); div.appendChild(ct);
    div.addEventListener('click', function () { S.q = h.name; var qi = document.getElementById('q'); if (qi) qi.value = h.name; ac.className = 'autocomplete'; renderAll(); });
    ac.appendChild(div);
    acItems.push(div);
  });
  ac.className = 'autocomplete show';
  acActive = -1;
}
function acMove(dir) {
  if (!acItems.length) return;
  if (acActive >= 0) acItems[acActive].classList.remove('active');
  acActive += dir;
  if (acActive < 0) acActive = acItems.length - 1;
  if (acActive >= acItems.length) acActive = 0;
  acItems[acActive].classList.add('active');
  acItems[acActive].scrollIntoView({ block: 'nearest' });
}
function acPick() {
  if (acActive < 0 || !acItems[acActive]) return false;
  var id = acItems[acActive].getAttribute('data-id');
  if (id && BYID[id]) { S.q = BYID[id].name; var qi = document.getElementById('q'); if (qi) qi.value = BYID[id].name; }
  var ac = document.getElementById('autocomplete'); if (ac) ac.className = 'autocomplete';
  return true;
}

// 2. 键盘导航
var kbdFocusIdx = -1;
function kbdFocus(dir) {
  var cards = document.querySelectorAll ? document.querySelectorAll('#grid .card') : [];
  if (!cards.length) return;
  if (kbdFocusIdx >= 0 && cards[kbdFocusIdx]) cards[kbdFocusIdx].classList.remove('kbd-focus');
  kbdFocusIdx += dir;
  if (kbdFocusIdx < 0) kbdFocusIdx = cards.length - 1;
  if (kbdFocusIdx >= cards.length) kbdFocusIdx = 0;
  cards[kbdFocusIdx].classList.add('kbd-focus');
  try { cards[kbdFocusIdx].scrollIntoView({ block: 'center' }); } catch (e) {}
}
function kbdOpen() {
  var cards = document.querySelectorAll ? document.querySelectorAll('#grid .card') : [];
  if (kbdFocusIdx >= 0 && cards[kbdFocusIdx]) {
    var id = cards[kbdFocusIdx].getAttribute('data-id');
    if (id && BYID[id]) openDrawer(id);
  }
}

// 3. 最近浏览
var RECENT_KEY = 'tk.recent.v1';
var recentViewed = [];
function readRecent() {
  try { var a = safeLS(RECENT_KEY, []); recentViewed = Array.isArray(a) ? a.filter(function (id) { return BYID[id]; }).slice(0, 8) : []; }
  catch (e) { recentViewed = []; }
}
function writeRecent() {
  try { if (window.localStorage) localStorage.setItem(RECENT_KEY, JSON.stringify(recentViewed)); } catch (e) {}
}
function pushRecent(id) {
  if (!BYID[id]) return;
  recentViewed = recentViewed.filter(function (x) { return x !== id; });
  recentViewed.unshift(id);
  recentViewed = recentViewed.slice(0, 8);
  writeRecent();
  renderRecent();
}
function renderRecent() {
  var bar = document.getElementById('recentbar');
  if (!bar) return;
  clear(bar);
  if (!recentViewed.length) { bar.className = 'recent-bar'; return; }
  bar.className = 'recent-bar show';
  add(bar, E('span', 'recent-label', '最近看过：'));
  recentViewed.forEach(function (id) {
    var it = BYID[id]; if (!it) return;
    var chip = E('span', 'recent-chip');
    chip.setAttribute('data-id', id);
    chip.appendChild(document.createTextNode(it.name));
    var x = E('span', 'x', '×');
    x.addEventListener('click', function (ev) { stop(ev); recentViewed = recentViewed.filter(function (r) { return r !== id; }); writeRecent(); renderRecent(); });
    chip.appendChild(x);
    chip.addEventListener('click', function () { openDrawer(id); });
    add(bar, chip);
  });
}

// 6. 快捷收藏栏
function renderQuickbar() {
  var bar = document.getElementById('quickbar');
  if (!bar) return;
  if (!S.fav.length) { bar.className = 'quickbar'; return; }
  bar.className = 'quickbar show';
  clear(bar);
  add(bar, E('span', 'quickbar-label', '★ 我的工具箱'));
  var items = E('div', 'quickbar-items');
  S.fav.slice(0, 12).forEach(function (id) {
    var it = BYID[id]; if (!it) return;
    var chip = E('span', 'qb-chip');
    chip.appendChild(E('span', 'star', '★'));
    chip.appendChild(document.createTextNode(it.name));
    chip.addEventListener('click', function () { openDrawer(id); });
    add(items, chip);
  });
  add(bar, items);
  var clr = E('button', 'qb-clear', '收起');
  clr.addEventListener('click', function () { bar.className = 'quickbar'; });
  add(bar, clr);
}

// 7. 数据导出（当前筛选结果 → JSON / CSV）
function exportData(fmt) {
  var list = filtered();
  if (!list.length) { toast('当前没有可导出的工具'); return; }
  var rows = list.map(function (it) {
    return { id: it.id, name: it.name, category: CATNAME[it.category] || it.category, level: it.level, free: (it.free || {}).personal || '—', difficulty: it.difficulty, mainland: it.mainland, positioning: it.positioning };
  });
  var content, mime, ext;
  if (fmt === 'csv') {
    var keys = Object.keys(rows[0]);
    content = keys.join(',') + '\n' + rows.map(function (r) { return keys.map(function (k) { return '"' + String(r[k] || '').replace(/"/g, '""') + '"'; }).join(','); }).join('\n');
    mime = 'text/csv'; ext = 'csv';
  } else {
    content = JSON.stringify(rows, null, 2);
    mime = 'application/json'; ext = 'json';
  }
  var blob = new Blob([content], { type: mime });
  var url = URL.createObjectURL(blob);
  var a = document.createElement('a');
  a.href = url; a.download = '工具清单_' + ext;
  document.body.appendChild(a); a.click();
  setTimeout(function () { document.body.removeChild(a); URL.revokeObjectURL(url); }, 100);
  toast('已导出 ' + list.length + ' 件工具（' + ext + '）');
}

// 8. localStorage 容错恢复
function safeLS(key, fallback) {
  try { var raw = localStorage.getItem(key); return raw ? JSON.parse(raw) : fallback; }
  catch (e) { try { localStorage.removeItem(key); } catch (e2) {} return fallback; }
}

// 9. Swipe 手势（移动端卡片左右滑动）
var touchStartX = 0, touchCard = null;
function setupSwipe() {
  if (!('ontouchstart' in window)) return;
  document.addEventListener('touchstart', function (e) {
    var t = e.touches[0]; if (!t) return;
    var card = t.target && t.target.closest ? t.target.closest('.card') : null;
    if (!card) return;
    touchCard = card; touchStartX = t.clientX;
  }, { passive: true });
  document.addEventListener('touchend', function (e) {
    if (!touchCard) return;
    var t = e.changedTouches[0]; if (!t) return;
    var dx = t.clientX - touchStartX;
    if (Math.abs(dx) > 60) {
      var id = touchCard.getAttribute('data-id');
      if (dx < 0 && typeof openDrawer === 'function' && id && BYID[id]) openDrawer(id);
    }
    touchCard = null;
  }, { passive: true });
}

// ---------- 数据与常量 ----------
var DATA, META, ITEMS, CATS, COMBOS, CATNAME, CATEM, BYID;
try {
  DATA = JSON.parse(document.getElementById('data').textContent);
  META = JSON.parse(document.getElementById('meta').textContent);
} catch (e) {
  var grid = document.getElementById('grid');
  if (grid) {
    while (grid.firstChild) grid.removeChild(grid.firstChild);
    var fb = document.createElement('div');
    fb.className = 'error-fallback';
    var h2 = document.createElement('h2'); h2.textContent = '数据加载失败';
    var p = document.createElement('p'); p.textContent = '请刷新重试或检查文件完整性。';
    var btn = document.createElement('button'); btn.textContent = '刷新页面';
    btn.onclick = function () { location.reload(); };
    fb.appendChild(h2); fb.appendChild(p); fb.appendChild(btn);
    grid.appendChild(fb);
  }
  throw e;
}
ITEMS = DATA.items || [];
CATS = META.cats || [];
COMBOS = META.combos || [];
var CATNAME = {}, CATEM = {};
CATS.forEach(function (c) { CATNAME[c.id] = c.name; CATEM[c.id] = c.em; });
var BYID = {};
ITEMS.forEach(function (it) { BYID[it.id] = it; });

var PLAT_LABEL = { web: 'Web', windows: 'Win', macos: 'macOS', linux: 'Linux', ios: 'iOS', ipados: 'iPad', android: '安卓', miniprogram: '小程序', wechat: '微信', app: 'App', api: 'API', paper: '纸笔' };
var LV_SYM = { '首选': '★', '备选': '○', '特定场景': '△' };
var LV_CLS = { '首选': 'star', '备选': 'circle', '特定场景': 'tri' };
var LV_NOTE = { '首选': '首选', '备选': '备选', '特定场景': '特定场景' };
var DIFF_DOTS = { '低': ['on', 'off', 'off'], '中': ['on', 'on', 'off'], '高': ['on', 'on', 'on'] };

var S = { cat: 'all', q: '', tq: '', f: { p: [], fp: [], fe: [], d: [], m: [], l: [] }, fav: [], cmp: [], wiz: { dev: '', major: '', pref: '', budget: '', ask5: '' }, fold: true, theme: 'auto', combo: '', intent: null, trouble: false };
var openId = null, boxOpen = false, cmpOpen = false, stdsOpen = false, keysOpen = false;

// ---------- 首屏意图入口（t38）：三个大按钮 ----------
var INTENTS = [
  { id: 'setup', em: '🎒', title: '开学要装什么', sub: '设备到手，把上课要用的软件一次配齐', cats: ['study', 'notes', 'files', 'campus'], fp: ['永久免费', '开源免费', '学生认证免费'], plan: '' },
  { id: 'homework', em: '📝', title: '明天要交作业', sub: '从读懂要求到按时交上去', cats: ['ai', 'study', 'research', 'collab'], fp: [], plan: 'class-presentation' },
  { id: 'intern', em: '💼', title: '找份实习', sub: '简历、作品集、投递与面试', cats: ['collab', 'slides', 'files'], fp: [], plan: 'internship-apply' },
  { id: 'trouble', em: '🆘', title: '遇到麻烦了', sub: '网断了、快递丢了、证件丢了，先做这几步', cats: [], fp: [], plan: '', mode: 'trouble' },
  { id: 'tinytask', em: '🔎', title: '我要做一件小事', sub: '证件照、PDF 转 Word、录屏——直接搜这件事', cats: [], fp: [], plan: '', mode: 'task' },
  { id: 'free', em: '💸', title: '一分钱不花', sub: '哪些一直免费、哪些学生认证后免费用', cats: [], fp: [], plan: '', mode: 'free' }
];
// 卡片反查数据（t37 产物，编译进 data.links）
var LINKS = (DATA && DATA.links) || { index: {}, fallback: {}, plans: {} };
var FACET_DEF = [
  { k: 'p', name: '平台' },
  { k: 'fp', name: '免费·个人' },
  { k: 'fe', name: '免费·教育' },
  { k: 'd', name: '难度' },
  { k: 'm', name: '大陆' },
  { k: 'l', name: '等级' }
];
var SUGG = ['文献', 'PDF', '导图', '笔记', '背单词'];

// ---------- 小工具 ----------
function E(tag, cls, text) {
  var n = document.createElement(tag);
  if (cls) n.className = cls;
  if (text !== undefined && text !== null) n.textContent = String(text);
  return n;
}
function clear(n) { if (n) n.textContent = ''; }
function add(parent, child) { if (parent && child) parent.appendChild(child); return child; }
function stop(ev) { if (ev && typeof ev.stopPropagation === 'function') ev.stopPropagation(); }
function isCtrl(ev) {
  var t = ev && ev.target;
  if (!t) return false;
  var tag = String(t.tag || t.tagName || '').toLowerCase();
  return tag === 'button' || tag === 'input' || tag === 'a';
}
function st(o, k) { var v = o && o[k]; return v === undefined || v === null ? '' : String(v); }
function has(arr, v) { return (arr || []).indexOf(v) >= 0; }
function toggleIn(arr, v) { var i = arr.indexOf(v); if (i < 0) arr.push(v); else arr.splice(i, 1); }

// ---------- 收藏（localStorage，失败也不影响使用） ----------
var FAV_KEY = 'tk.favs.v1';
function readFav() {
  try {
    var a = safeLS(FAV_KEY, []);
    if (!Array.isArray(a)) a = [];
    S.fav = a.filter(function (id) { return BYID[id]; });
  } catch (e) { S.fav = []; }
}
function writeFav() {
  try { if (window.localStorage) window.localStorage.setItem(FAV_KEY, JSON.stringify(S.fav)); } catch (e) {}
}

// ---------- 匹配 ----------
// t83：空白归一化——「PDF 转 Word」「PDF转Word」「pdf 转word」等价
function norm(s) { return String(s || '').toLowerCase().replace(/\s+/g, ''); }
// 解析 hash 里 ?a=1&b=2 的查询串（不依赖 URLSearchParams，测试桩也能跑）
function parseQS(s) {
  var o = {};
  String(s || '').split('&').forEach(function (kv) {
    if (!kv) return;
    var i = kv.indexOf('=');
    var k = i < 0 ? kv : kv.slice(0, i);
    var v = i < 0 ? '' : kv.slice(i + 1);
    try { v = decodeURIComponent(v.replace(/\+/g, ' ')); } catch (e) {}
    if (k) o[k] = v;
  });
  return o;
}
function hayBase(it) {
  return [it.name, it.alias, it.positioning, it.core, it.scenario, it.takeaway, it.takeawayShort, it.studentUse, it.pairingWhy, CATNAME[it.category] || it.category].join(' ');
}
// t84：搜索时把「这件工具被哪些小事引用」的标题与关键词并进来（只影响搜索，不改卡片字段）
function hayOf(it) {
  var s = hayBase(it);
  if (typeof toolTaskWords === 'function') s += ' ' + toolTaskWords(it.id);
  return s;
}
function matchText(it, q) { var k = norm(q); return k ? norm(hayOf(it)).indexOf(k) >= 0 : true; }
function matchFacet(it, k, v) {
  if (k === 'p') return has(it.platform, v);
  if (k === 'd') return it.difficulty === v;
  if (k === 'm') return it.mainland === v;
  if (k === 'l') return it.level === v;
  if (k === 'fp') return it.free && it.free.personal === v;
  if (k === 'fe') return it.free && it.free.edu === v;
  return true;
}
// 同一组里多个值之间是「或」（意图入口会预置多个免费标签）
function matchFacetAny(it, k, vals) {
  if (!vals || !vals.length) return true;
  for (var i = 0; i < vals.length; i++) { if (matchFacet(it, k, vals[i])) return true; }
  return false;
}
// 意图入口的类别白名单
function intentOk(it) {
  if (!S.intent || !S.intent.cats || !S.intent.cats.length) return true;
  return S.intent.cats.indexOf(it.category) >= 0;
}
// 除 activeKey 之外的其它条件是否都满足（用于 chips 命中数）
function matchOther(it, activeKey) {
  if (!intentOk(it)) return false;
  if (S.cat !== 'all' && it.category !== S.cat) return false;
  if (!matchText(it, S.q)) return false;
  for (var i = 0; i < FACET_DEF.length; i++) {
    var k = FACET_DEF[i].k;
    if (k === activeKey) continue;
    if (!matchFacetAny(it, k, S.f[k])) return false;
  }
  return true;
}
function matchAll(it) {
  if (!intentOk(it)) return false;
  // 「遇到麻烦了」：只留 3 条突发手册引用到的工具
  if (S.trouble && typeof troubleToolIds === 'function') {
    if (troubleToolIds().indexOf(it.id) < 0) return false;
  }
  if (S.cat === 'fav') { if (!has(S.fav, it.id)) return false; }
  else if (S.cat !== 'all' && it.category !== S.cat) return false;
  if (!matchText(it, S.q)) return false;
  for (var i = 0; i < FACET_DEF.length; i++) {
    if (!matchFacetAny(it, FACET_DEF[i].k, S.f[FACET_DEF[i].k])) return false;
  }
  return true;
}
function filtered() { return ITEMS.filter(matchAll); }
function facetValues(k) {
  var set = [], seen = {};
  ITEMS.forEach(function (it) {
    var v = k === 'p' ? null : (k === 'fp' ? (it.free && it.free.personal) : k === 'fe' ? (it.free && it.free.edu) : k === 'd' ? it.difficulty : k === 'm' ? it.mainland : it.level);
    if (k === 'p') {
      (it.platform || []).forEach(function (p) { if (!seen[p]) { seen[p] = 1; set.push(p); } });
    } else if (v && !seen['v:' + v]) { seen['v:' + v] = 1; set.push(v); }
  });
  if (k === 'd') set.sort(function (a, b) { return '低中高'.indexOf(a) - '低中高'.indexOf(b); });
  if (k === 'l') set.sort(function (a, b) { return '首选备选特定场景'.indexOf(a) - '首选备选特定场景'.indexOf(b); });
  return set;
}
function labelOf(k, v) { return k === 'p' ? (PLAT_LABEL[v] || v) : (k === 'l' ? LV_SYM[v] + ' ' + LV_NOTE[v] : v); }

// ---------- 高亮 ----------
function markInto(node, text, q) {
  var s = String(text === undefined || text === null ? '' : text);
  if (!q) { add(node, document.createTextNode(s)); return 0; }
  var lower = s.toLowerCase(), ql = q.toLowerCase(), i = 0, hits = 0;
  while (true) {
    var k = lower.indexOf(ql, i);
    if (k < 0) { if (i < s.length) add(node, document.createTextNode(s.slice(i))); break; }
    if (k > i) add(node, document.createTextNode(s.slice(i, k)));
    var m = E('mark'); m.textContent = s.slice(k, k + ql.length); add(node, m); hits++;
    i = k + ql.length;
  }
  return hits;
}

// ---------- 左栏导航 ----------
function renderNav() {
  var box = document.getElementById('navlist');
  if (!box) return;
  clear(box);
  var cnt = { all: ITEMS.length, fav: S.fav.length };
  ITEMS.forEach(function (it) { cnt[it.category] = (cnt[it.category] || 0) + 1; });
  function mk(id, em, name, n) {
    var b = E('button', 'navlink' + (S.cat === id ? ' on' : ''));
    b.setAttribute('type', 'button');
    b.setAttribute('data-cat', id);
    var e = E('span', 'em', em); add(b, e);
    add(b, E('span', null, name));
    add(b, E('span', 'n', n));
    b.addEventListener('click', function () {
      S.cat = id; S.cmp = []; S.intent = null; renderAll();
      // 从作战手册/专业包等全屏视图点分类时，切回工具清单视图
      var rt = (typeof window !== 'undefined' && window.__tk && window.__tk.getRoute) ? window.__tk.getRoute() : null;
      if (typeof navTo === 'function' && rt && rt.view !== 'tools') navTo('#/tools');
    });
    add(box, b);
  }
  mk('all', '◎', '全部工具', cnt.all);
  CATS.forEach(function (c) { mk(c.id, c.em || '·', c.name, cnt[c.id] || 0); });
  mk('fav', '☆', '我的收藏', cnt.fav || 0);
  if (typeof renderSidePlans === 'function') renderSidePlans();
}

// ---------- 组合推荐（我要…） ----------
function comboById(id) {
  for (var i = 0; i < COMBOS.length; i++) { if (COMBOS[i].id === id) return COMBOS[i]; }
  return null;
}
function renderCombos() {
  var pills = document.getElementById('combopills');
  if (!pills) return;
  clear(pills);
  COMBOS.forEach(function (c) {
    var b = E('button', 'combopill' + (c.href ? ' go' : '') + (S.combo === c.id ? ' on' : ''), (c.em || '') + ' ' + c.title);
    b.setAttribute('type', 'button');
    b.setAttribute('data-combo', c.id);
    if (c.href) {
      // 整页型胶囊（如「办事流程」）：点了直接开页，不是切换组合卡
      b.setAttribute('aria-label', c.title + '（打开整页）');
      b.addEventListener('click', function () { navTo(c.href); });
    } else {
      b.addEventListener('click', function () { S.combo = S.combo === c.id ? '' : c.id; renderCombos(); });
    }
    add(pills, b);
  });
  var card = document.getElementById('combocard');
  if (!card) return;
  clear(card);
  var cur = comboById(S.combo);
  if (!cur) {
    card.className = 'combocard';
    add(card, E('p', 'hint', '选一条任务链：它告诉你这件事上每一件工具分别在干什么，顺序就是真实使用顺序。'));
    return;
  }
  card.className = 'combocard show';
  var h = E('h3', null, (cur.em || '') + ' ' + cur.title);
  add(card, h);
  add(card, E('p', 'why', cur.why));
  var ol = E('ol', 'combolist');
  cur.ids.forEach(function (id) {
    var it = BYID[id];
    if (!it) return;
    var li = E('li');
    var b = E('button', 'linkish', it.name);
    b.setAttribute('type', 'button');
    b.setAttribute('data-combo-id', id);
    b.addEventListener('click', function () { openDrawer(id); });
    add(li, b);
    add(li, E('span', 'cu', it.studentUse || it.takeawayShort || ''));
    add(ol, li);
  });
  add(card, ol);
  if (cur.note) add(card, E('p', 'note', '注意：' + cur.note));
}

// ---------- 当前场景的定调 ----------
function renderCatNote() {
  var box = document.getElementById('catnote');
  if (!box) return;
  clear(box);
  var cat = null;
  for (var i = 0; i < CATS.length; i++) { if (CATS[i].id === S.cat) cat = CATS[i]; }
  if (!cat || !cat.note) { box.className = 'catnote'; return; }
  box.className = 'catnote show';
  add(box, E('h2', null, (cat.em || '') + ' ' + cat.name));
  add(box, E('p', 'cn', cat.note));
  if (cat.chain) add(box, E('p', 'cc', '默认链路：' + cat.chain));
  if (cat.tips && cat.tips.length) {
    var ol = E('ol', 'ctips');
    cat.tips.slice(0, 3).forEach(function (t) {
      var li = E('li');
      add(li, E('b', null, t.t + '。'));
      add(li, document.createTextNode(t.d));
      add(ol, li);
    });
    add(box, ol);
  }
}

// ---------- 筛选 chips ----------
function renderChips() {
  var box = document.getElementById('chips');
  if (!box) return;
  clear(box);
  box.className = 'chips' + (S.fold ? ' fold' : '');
  var tg = document.getElementById('filtertoggle');
  if (tg) {
    tg.textContent = S.fold ? '展开筛选 +' : '收起筛选 −';
    tg.setAttribute('aria-expanded', S.fold ? 'false' : 'true');
    tg.setAttribute('aria-controls', 'chips');
  }
  FACET_DEF.forEach(function (g) {
    var row = E('div', 'facet');
    add(row, E('span', 'fname', g.name));
    var vals = facetValues(g.k);
    vals.forEach(function (v) {
      var n = ITEMS.filter(function (it) { return matchOther(it, g.k) && matchFacet(it, g.k, v); }).length;
      var on = has(S.f[g.k], v);
      var b = E('button', 'chip' + (on ? ' on' : '') + (n === 0 && !on ? ' zero' : ''));
      b.setAttribute('type', 'button');
      b.setAttribute('data-g', g.k);
      b.setAttribute('data-v', v);
      add(b, E('span', null, labelOf(g.k, v)));
      add(b, E('span', 'n', n));
      b.addEventListener('click', function () { toggleIn(S.f[g.k], v); S.cmp = []; renderAll(); });
      add(row, b);
    });
    add(box, row);
  });
}

// ---------- 首屏意图按钮 ----------
function intentById(id) {
  for (var i = 0; i < INTENTS.length; i++) { if (INTENTS[i].id === id) return INTENTS[i]; }
  return null;
}
function renderIntents() {
  var box = document.getElementById('intents');
  if (!box) return;
  clear(box);
  INTENTS.forEach(function (it) {
    var on = !!(S.intent && S.intent.id === it.id);
    var b = E('button', 'intent' + (on ? ' on' : ''));
    b.setAttribute('type', 'button');
    b.setAttribute('id', 'intent-' + it.id);
    b.setAttribute('aria-pressed', on ? 'true' : 'false');
    add(b, E('span', 'iem', it.em));
    var tx = E('span', 'itx');
    add(tx, E('b', null, it.title));
    add(tx, E('span', 'isub', it.sub));
    add(b, tx);
    b.addEventListener('click', function (ev) { stop(ev); applyIntent(it.id); });
    add(box, b);
  });
}
function applyIntent(id) {
  var it = intentById(id);
  if (!it) return;
  // 两件事与免费清单是两个整页，不在网格里筛
  if (it.mode === 'task') { if (typeof navTo === 'function') { navTo('#/tasks'); announce('已打开一件事清单，共 ' + TASKS.length + ' 条'); } return; }
  if (it.mode === 'free') { if (typeof navTo === 'function') { navTo('#/free'); announce('已打开免费清单，按免费口径分组'); } return; }
  var same = !!(S.intent && S.intent.id === id);
  S.intent = same ? null : it;
  S.trouble = !same && it.mode === 'trouble';
  S.cat = 'all';
  S.q = '';
  S.f = { p: [], fp: [], fe: [], d: [], m: [], l: [] };
  if (!same && it.fp && it.fp.length) S.f.fp = it.fp.slice();
  S.fold = true;
  S.cmp = [];
  renderAll();
  var grid = document.getElementById('grid');
  if (grid && grid.scrollIntoView) {
    try { grid.scrollIntoView({ block: 'start' }); } catch (e) { try { grid.scrollIntoView(); } catch (e2) {} }
  }
}

// ---------- 卡片 ----------
function cardOf(it) {
  var q = S.q;
  var art = E('article', 'card');
  art.setAttribute('data-id', it.id);
  art.setAttribute('data-cat', it.category);
  art.setAttribute('tabindex', '0');

  var top = E('div', 'top');
  add(top, E('span', 'lvl ' + (LV_CLS[it.level] || 'circle'), LV_SYM[it.level] + ' ' + LV_NOTE[it.level]));
  var plats = (it.platform || []).slice(0, 3).map(function (p) { return PLAT_LABEL[p] || p; });
  var extra = (it.platform || []).length - plats.length;
  var pt = E('span', 'plats', plats.join(' · ') + (extra > 0 ? ' +' + extra : ''));
  if (it.platformNote) pt.setAttribute('title', it.platformNote);
  add(top, pt);
  var fav = E('button', 'fav' + (has(S.fav, it.id) ? ' on' : ''), has(S.fav, it.id) ? '★' : '☆');
  fav.setAttribute('type', 'button');
  fav.setAttribute('data-fav', it.id);
  fav.setAttribute('aria-label', (has(S.fav, it.id) ? '取消收藏 ' : '收藏 ') + it.name);
  fav.addEventListener('click', function (ev) { stop(ev); toggleFav(it.id); });
  add(top, fav);
  add(art, top);

  var titleRow = E('div', 'title-row');
  var ico = document.createElement(it.logo ? 'img' : 'span');
  ico.className = 'tool-icon' + (it.logo ? ' has-logo' : '');
  if (it.logo) { ico.src = it.logo; ico.alt = ''; }
  else ico.textContent = it.icon || CATEM[it.category] || '🔧';
  ico.setAttribute('aria-hidden', 'true');
  add(titleRow, ico);
  var h = E('h3'); markInto(h, it.name, q); add(titleRow, h);
  add(art, titleRow);
  var pos = E('p', 'pos'); markInto(pos, it.positioning, q); add(art, pos);
  var use = E('p', 'use'); markInto(use, it.studentUse || it.takeawayShort || '', q); add(art, use);

  var foot = E('div', 'foot');
  var f = it.free || {};
  var tag = E('span', 'tag free' + (/付费/.test(st(f, 'personal')) ? ' warn' : ''), st(f, 'personal') || '—');
  tag.setAttribute('title', '个人版：' + st(f, 'personal') + '；教育版：' + st(f, 'edu'));
  add(foot, tag);
  var dots = E('span', 'dots');
  dots.setAttribute('title', '上手难度：' + it.difficulty);
  (DIFF_DOTS[it.difficulty] || []).forEach(function (on, i) {
    var s = E('span', on === 'on' ? 'on' : '', on === 'on' ? '●' : '○');
    add(dots, s);
  });
  add(dots, E('span', null, ' ' + it.difficulty));
  add(foot, dots);
  var cw = E('label', 'cmpwrap');
  var cb = E('input');
  cb.setAttribute('type', 'checkbox');
  cb.setAttribute('data-cmp', it.id);
  cb.checked = has(S.cmp, it.id);
  cb.addEventListener('click', function (ev) { stop(ev); });
  cb.addEventListener('change', function (ev) { toggleCmp(it.id); });
  add(cw, cb); add(cw, E('span', null, '对比'));
  add(foot, cw);
  add(art, foot);

  if (typeof cardLinks === 'function') {
    var lk = cardLinks(it);
    if (lk) add(art, lk);
  }
  if (typeof canLine === 'function') {
    var cn = canLine(it);
    if (cn) add(art, cn);
  }
  if (typeof taskWhyLine === 'function') {
    var wy = taskWhyLine(it);
    if (wy) add(art, wy);
  }

  art.addEventListener('click', function (ev) { if (isCtrl(ev)) return; openDrawer(it.id); });
  art.addEventListener('keydown', function (ev) {
    if (ev && ev.key === 'Enter') openDrawer(it.id);
  });
  return art;
}

function renderGrid() {
  var grid = document.getElementById('grid');
  if (!grid) return;
  clear(grid);
  var list = filtered();
  // 搜索统计条
  if (S.q && list.length > 0) {
    var ssbar = E('div', 'search-stats-bar');
    add(ssbar, document.createTextNode('搜索「'));
    add(ssbar, E('b', null, S.q));
    add(ssbar, document.createTextNode('」命中 '));
    add(ssbar, E('b', null, String(list.length)));
    add(ssbar, document.createTextNode(' 件 · 按场景：'));
    var byCat = {};
    list.forEach(function (it) { byCat[it.category] = (byCat[it.category] || 0) + 1; });
    CATS.forEach(function (c) {
      if (byCat[c.id]) {
        var span = E('span', 'ss-cat');
        add(span, document.createTextNode(c.em + ' '));
        add(span, E('em', null, String(byCat[c.id])));
        add(ssbar, span);
      }
    });
    add(grid, ssbar);
  }
  if (typeof troubleBlock === 'function') {
    var tb = troubleBlock();
    if (tb) add(grid, tb);
  }
  if (typeof gridPromo === 'function') {
    var promo = gridPromo();
    if (promo) add(grid, promo);
  }
  if (typeof globalHitBar === 'function') {
    var gbar = globalHitBar();
    if (gbar) add(grid, gbar);
  }
  if (typeof searchTaskCards === 'function') {
    var thits = searchTaskCards();
    if (thits) add(grid, thits);
  }
  if (typeof searchProcCards === 'function') {
    var prhits = searchProcCards();
    if (prhits) add(grid, prhits);
  }
  if (typeof searchPlanCards === 'function') {
    var shits = searchPlanCards();
    if (shits) add(grid, shits);
  }
  // DocumentFragment 批量渲染 172 卡片（1 次 DOM 插入代替 172 次）
  var frag = document.createDocumentFragment ? document.createDocumentFragment() : null;
  list.forEach(function (it) { var c = cardOf(it); if (frag) frag.appendChild(c); else add(grid, c); });
  if (frag && frag.appendChild) grid.appendChild(frag);
  var empty = document.getElementById('empty');
  if (empty) {
    if (list.length) { empty.className = 'empty'; }
    else {
      empty.className = 'empty show';
      // 空状态智能建议
      var suggBox = empty.querySelector('.empty-sugg');
      if (!suggBox && empty.querySelector) {
        suggBox = document.createElement('div');
        suggBox.className = 'empty-sugg';
        var h4 = document.createElement('h4'); h4.textContent = '试试这些常见需求';
        var ul = document.createElement('ul');
        var tips = [
          { t: '文献检索与管理', q: '文献' },
          { t: 'PDF 处理与合并', q: 'PDF' },
          { t: '笔记与知识管理', q: '笔记' },
          { t: '背单词与记忆', q: '背单词' },
          { t: 'PPT 制作与美化', q: 'PPT' },
          { t: '时间规划与 DDL', q: '时间' },
        ];
        tips.forEach(function (tp) {
          var li = document.createElement('li');
          li.textContent = tp.t;
          li.addEventListener('click', function () { S.q = tp.q; var qel = document.getElementById('q'); if (qel) qel.value = tp.q; S.fold = false; renderAll(); });
          add(ul, li);
        });
        suggBox.appendChild(h4); suggBox.appendChild(ul);
        empty.appendChild(suggBox);
      }
    }
  }
  var sugg = document.getElementById('sugg');
  if (sugg) {
    clear(sugg);
    SUGG.forEach(function (w) {
      var b = E('button', 'chip', w);
      b.setAttribute('type', 'button');
      b.addEventListener('click', function () { S.q = w; var q = document.getElementById('q'); if (q) q.value = w; S.fold = false; renderAll(); });
      add(sugg, b);
    });
  }
  renderStatus(list.length);
  renderCmpBar();
}

function renderStatus(n) {
  var st_ = document.getElementById('status');
  if (!st_) return;
  var total = ITEMS.length;
  clear(st_);
  add(st_, document.createTextNode('命中 '));
  add(st_, E('b', null, n));
  add(st_, document.createTextNode(' / ' + total + ' 件'));
  var scope = S.cat === 'all' ? '全部场景' : S.cat === 'fav' ? '我的收藏' : CATNAME[S.cat];
  add(st_, document.createTextNode(' · ' + scope));
  if (S.trouble && typeof TROUBLE !== 'undefined' && TROUBLE.length) {
    add(st_, document.createTextNode(' · 出问题先看这几条（' + TROUBLE.length + ' 条手册）'));
  }
  if (S.q) {
    add(st_, document.createTextNode(' · 关键词 '));
    add(st_, E('em', null, '「' + S.q + '」'));
  }
  var fcount = 0;
  FACET_DEF.forEach(function (g) { fcount += (S.f[g.k] || []).length; });
  if (fcount) add(st_, document.createTextNode(' · ' + fcount + ' 个筛选'));
  if (n === 0) add(st_, document.createTextNode(' · 换个词试试'));
  var qc = document.getElementById('qcount');
  if (qc) qc.textContent = S.q ? (n + ' 件') : '';
  var qx = document.getElementById('qclear');
  if (qx) qx.className = 'x' + (S.q ? ' on' : '');
  var fn = document.getElementById('navfavn');
  if (fn) fn.textContent = S.fav.length;
}

function renderAll() {
  renderNav(); renderCombos(); renderCatNote(); renderIntents(); renderChips(); renderGrid(); renderBox(); renderCmpBar(); renderRecent(); renderQuickbar(); renderDensity();
  var qp = document.getElementById('q'); if (qp && qp.value !== S.q) qp.value = S.q;
  updateURL();
}

// ---------- URL 同步 ----------
function enc(s) { return encodeURIComponent(String(s)); }
function updateURL() {
  var parts = [];
  if (S.cat !== 'all') parts.push('cat=' + enc(S.cat));
  if (S.q) parts.push('q=' + enc(S.q));
  FACET_DEF.forEach(function (g) { if (S.f[g.k] && S.f[g.k].length) parts.push(g.k + '=' + enc(S.f[g.k][0])); });
  if (S.cmp.length) parts.push('cmp=' + S.cmp.join(','));
  if (S.theme !== 'auto') parts.push('theme=' + S.theme);
  // 深链 #/tool/<id> 已经把工具写在 hash 里，不再往 query 里重复写一份
  if (openId && String((function () { try { return location.hash || ''; } catch (e) { return ''; } })()).indexOf('#/tool/') < 0) parts.push('tool=' + enc(openId));
  try {
    var hash = '';
    try { hash = String(location.hash || ''); } catch (e2) { hash = ''; }
    var url = (location.pathname || '/toolkit.html') + (parts.length ? '?' + parts.join('&') : '') + hash;
    history.replaceState(null, '', url);
  } catch (e) {}
}
function readURL() {
  try {
    var sp = new URLSearchParams(location.search || '');
    var c = sp.get('cat'); if (c) S.cat = c;
    var q = sp.get('q'); if (q) S.q = q;
    FACET_DEF.forEach(function (g) { var v = sp.get(g.k); if (v) S.f[g.k] = [v]; });
    var cmp = sp.get('cmp'); if (cmp) S.cmp = cmp.split(',').filter(function (id) { return BYID[id]; }).slice(0, 3);
    var th = sp.get('theme'); if (th === 'light' || th === 'dark') S.theme = th;
    var tl = sp.get('tool'); if (tl && BYID[tl]) openId = tl;
    var op = sp.get('open'); if (op && BYID[op]) openId = op;
  } catch (e) {}
}

// ---------- toast（堆叠版） ----------
var toastTimers = [];
function toast(msg) {
  var wrap = document.getElementById('toastwrap');
  if (!wrap) return;
  var t = document.createElement('div');
  t.className = 'toast';
  t.textContent = msg;
  wrap.appendChild(t);
  setTimeout(function () { t.classList.add('on'); }, 10);
  var timer = setTimeout(function () {
    t.classList.remove('on');
    setTimeout(function () { if (t.parentNode) t.parentNode.removeChild(t); }, 300);
  }, 1800);
  toastTimers.push(timer);
  if (toastTimers.length > 4) {
    var old = toastTimers.shift();
    clearTimeout(old);
  }
}

// ---------- 抽屉 ----------
function pairNames(it) {
  var ids = it.pairing || [];
  if (!ids.length) return '—';
  return ids.map(function (id) { return BYID[id] ? BYID[id].name : id; }).join('、') + (it.pairingWhy ? '：' + it.pairingWhy : '');
}
function altNames(it) { return (it.alternatives || []).map(function (a) { return BYID[a] ? BYID[a].name : a; }); }

var focusBack = null;
function openDrawer(id, keepFocus) {
  var it = BYID[id];
  if (!it) return;
  pushRecent(id);
  if (!keepFocus) { try { focusBack = document.activeElement; } catch (e0) { focusBack = null; } }
  document.body.classList.add('modal-open');
  if (!keepFocus) { try { focusBack = document.activeElement; } catch (e0) { focusBack = null; } }
  openId = id;
  var dr = document.getElementById('drawer');
  var sc = document.getElementById('scrim');
  var lv = document.getElementById('dlvl');
  if (lv) { lv.className = 'lvl ' + (LV_CLS[it.level] || 'circle'); lv.textContent = LV_SYM[it.level] + ' ' + LV_NOTE[it.level]; }
  var ti = document.getElementById('dtitle'); if (ti) ti.textContent = it.name;
  var di = document.getElementById('dicon');
  if (di) {
    clear(di);
    if (it.logo) {
      var img = document.createElement('img'); img.src = it.logo; img.alt = '';
      di.appendChild(img); di.classList.add('has-logo');
    } else {
      di.textContent = it.icon || CATEM[it.category] || '🔧';
      di.classList.remove('has-logo');
    }
  }
  var sb = document.getElementById('dsub');
  if (sb) {
    sb.textContent = (it.alias ? it.alias + ' · ' : '') + (CATNAME[it.category] || '') + ' · ' + (it.positioning || '');
  }
  var body = document.getElementById('dbody');
  if (body) {
    clear(body);
    var use = E('div', 'duse');
    add(use, E('div', 'k', '学生怎么用'));
    add(use, E('div', null, it.studentUse || '—'));
    add(body, use);

    if (it.steps && it.steps.length) {
      var stp = E('div', 'dsteps');
      add(stp, E('div', 'k', '起步三步'));
      var ol = E('ol', 'steplist');
      it.steps.forEach(function (s) { add(ol, E('li', null, s)); });
      add(stp, ol);
      add(body, stp);
    }
    if (it.pitfall) {
      var pf = E('div', 'dpitfall');
      add(pf, E('span', 'pfk', '一个坑'));
      add(pf, E('span', null, it.pitfall));
      add(body, pf);
    }

    var grid = E('div', 'dgrid');
    function cell(k, v, title) {
      var c = E('div', 'dcell'); add(c, E('div', 'k', k)); var vv = E('div', 'v', v); if (title) vv.setAttribute('title', title); add(c, vv); add(grid, c);
    }
    cell('平台', it.platformNote || (it.platform || []).map(function (p) { return PLAT_LABEL[p] || p; }).join('／'));
    cell('上手难度', it.difficulty + (it.difficultyNote ? '（' + it.difficultyNote + '）' : ''));
    cell('大陆可用', it.mainland + (it.mainlandNote ? '（' + it.mainlandNote + '）' : ''));
    cell('推荐等级', LV_SYM[it.level] + ' ' + LV_NOTE[it.level]);
    cell('免费·个人版', st(it.free, 'personal'), '以官网为准');
    cell('免费·教育版', st(it.free, 'edu'), st(it.free, 'eduNote'));
    add(body, grid);

    function sec(k, v) { if (!v) return; var d = E('div', 'dsec'); add(d, E('div', 'k', k)); add(d, E('div', 'v', v)); add(body, d); }
    sec('核心功能', it.core);
    sec('适用情况', it.scenario);
    if (it.free && it.free.eduNote) sec('教育版说明', it.free.eduNote);
    if (it.free && it.free.note) sec('免费补充', it.free.note);

    var pro = E('div', 'dsec'); add(pro, E('div', 'k', '优点'));
    var ul1 = E('ul'); (it.pros || []).forEach(function (x) { add(ul1, E('li', null, x)); }); add(pro, ul1); add(body, pro);
    var con = E('div', 'dsec'); add(con, E('div', 'k', '缺点'));
    var ul2 = E('ul'); (it.cons || []).forEach(function (x) { add(ul2, E('li', null, x)); }); add(con, ul2); add(body, con);
    sec('一句话取舍', it.takeaway || it.takeawayShort);

    var buy = E('div', 'dsec'); add(buy, E('div', 'k', '跟谁搭'));
    var b1 = E('div', 'dbuy'); add(b1, E('span', 'lbl', '搭档'));
    var bv = E('span');
    (it.pairing || []).forEach(function (pid, i) {
      if (i) add(bv, document.createTextNode('、'));
      if (BYID[pid]) {
        var a = E('button', 'chiplink', BYID[pid].name);
        a.setAttribute('type', 'button');
        a.addEventListener('click', function () { openDrawer(pid); });
        add(bv, a);
      } else { add(bv, E('span', 'chiplink dead', pid)); }
    });
    if (!(it.pairing || []).length) add(bv, document.createTextNode('—'));
    add(b1, bv); add(buy, b1);
    if (it.pairingWhy) { var b2 = E('div', 'dbuy'); add(b2, E('span', 'lbl', '为什么')); add(b2, E('span', null, it.pairingWhy)); add(buy, b2); }
    var b3 = E('div', 'dbuy'); add(b3, E('span', 'lbl', '替代'));
    var bv3 = E('span');
    (it.alternatives || []).forEach(function (alt, i) {
      if (i) add(bv3, document.createTextNode('、'));
      if (BYID[alt]) {
        var a2 = E('button', 'chiplink', BYID[alt].name);
        a2.setAttribute('type', 'button');
        a2.addEventListener('click', function () { openDrawer(alt); });
        add(bv3, a2);
      } else { add(bv3, E('span', 'chiplink dead', alt)); }
    });
    if (!(it.alternatives || []).length) add(bv3, document.createTextNode('无可替代，或本身就是唯一解'));
    add(b3, bv3); add(buy, b3);
    add(body, buy);
    body.scrollTop = 0;
  }
  var foot = document.getElementById('dfoot');
  if (foot) {
    clear(foot);
    var favBtn = E('button', 'btn sm' + (has(S.fav, it.id) ? ' accent' : ''), has(S.fav, it.id) ? '★ 已在工具箱' : '☆ 加入工具箱');
    favBtn.setAttribute('type', 'button');
    favBtn.addEventListener('click', function () { toggleFav(it.id); openDrawer(it.id); });
    add(foot, favBtn);
    var cmpBtn = E('button', 'btn sm' + (has(S.cmp, it.id) ? ' accent' : ''), has(S.cmp, it.id) ? '已加入对比' : '+ 加入对比');
    cmpBtn.setAttribute('type', 'button');
    cmpBtn.addEventListener('click', function () { toggleCmp(it.id); openDrawer(it.id); });
    add(foot, cmpBtn);
    var linkBtn = E('button', 'btn sm ghost', '复制这一件的链接');
    linkBtn.setAttribute('type', 'button');
    linkBtn.setAttribute('title', '复制 #/tool/<id> 深链：同学打开就直接是这一件');
    linkBtn.addEventListener('click', function () { copyText(toolUrl(it.id), '已复制这一件的链接'); });
    add(foot, linkBtn);
    var acts = E('div', 'acts');
    if (it.site) {
      var a = E('a', 'btn sm primary', '官网 ↗');
      a.setAttribute('href', it.site);
      a.setAttribute('target', '_blank');
      a.setAttribute('rel', 'noopener noreferrer');
      add(acts, a);
    } else if (it.siteStatus === 'aggregate') {
      add(acts, E('span', 'tag', '这类没有单一官网，入口见上文'));
    } else {
      add(acts, E('span', 'tag', '官网待核实'));
    }
    add(foot, acts);
  }
  if (dr) dr.className = 'drawer open';
  if (sc) sc.className = 'scrim on';
  var tt = document.getElementById('dtitle');
  if (tt && tt.focus) { try { tt.focus(); } catch (e1) {} }
  updateURL();
}
function closeDrawer() {
  var back = focusBack;
  openId = null;
  var dr = document.getElementById('drawer'); if (dr) dr.className = 'drawer';
  var sc = document.getElementById('scrim'); if (sc) sc.className = 'scrim';
  focusBack = null;
  updateModalState();
  if (back && back.focus) { try { back.focus(); } catch (e2) {} }
  updateURL();
}
function anyModalOpen() { return !!(openId || cmpOpen || boxOpen || stdsOpen || keysOpen); }
function updateModalState() {
  var any = anyModalOpen();
  if (any) document.body.classList.add('modal-open');
  else document.body.classList.remove('modal-open');
  // 遮罩状态跟随：任一弹层打开就显示，全关才隐藏
  var sc = document.getElementById('scrim');
  if (sc) sc.className = any ? 'scrim on' : 'scrim';
}

// ---------- 收藏 ----------
function toggleFav(id) {
  if (!BYID[id]) return;
  if (has(S.fav, id)) { S.fav = S.fav.filter(function (x) { return x !== id; }); toast('已从工具箱移除：' + BYID[id].name); }
  else { S.fav.push(id); toast('已加入工具箱：' + BYID[id].name + '（共 ' + S.fav.length + ' 件）'); }
  writeFav(); renderAll();
}
function boxMarkdown() {
  var lines = ['# 我的工具工具箱（' + S.fav.length + ' 件）', ''];
  S.fav.forEach(function (id, i) {
    var it = BYID[id]; if (!it) return;
    lines.push((i + 1) + '. **' + it.name + '** — ' + (it.positioning || '') + '（' + (CATNAME[it.category] || '') + '，' + LV_SYM[it.level] + ' ' + it.level + '，上手 ' + it.difficulty + '）');
    if (it.studentUse) lines.push('   - 怎么用：' + it.studentUse);
    if (it.pairing && it.pairing.length) lines.push('   - 搭档：' + pairNames(it));
    if (it.site) lines.push('   - 官网：' + it.site);
  });
  lines.push('', '> 来自《工具清单》单文件网页版。免费口径：个人版／教育版分开，价格与额度以官网为准。');
  return lines.join('\n');
}
function renderBox() {
  // 收藏为空时，分享类按钮直接 disabled：分享空箱子没有意义
  var hasFav = S.fav.length > 0;
  ['boxlink', 'boxtext', 'boxshare'].forEach(function (bid) {
    var b = document.getElementById(bid);
    if (!b) return;
    if (hasFav) { b.removeAttribute('disabled'); if ('disabled' in b) b.disabled = false; b.setAttribute('title', ''); }
    else { b.setAttribute('disabled', ''); if ('disabled' in b) b.disabled = true; b.setAttribute('title', '先收藏几件工具，再分享给别人'); }
  });
  var sub = document.getElementById('boxsub');
  if (sub) sub.textContent = S.fav.length ? S.fav.length + ' 件已收藏 · 存在本机浏览器' : '还没收藏；卡片右下角星标即可加入';
  var cnt = document.getElementById('boxcount');
  if (cnt) { cnt.textContent = S.fav.length; cnt.className = 'cnt' + (S.fav.length ? '' : ' zero'); }
  if (typeof renderPlansBox === 'function') renderPlansBox();
  var body = document.getElementById('boxbody');
  if (!body) return;
  clear(body);
  if (!S.fav.length) {
    add(body, E('p', 'boxempty', '还没有收藏的工具。先点「三步帮我选」生成 5 件套，或者在卡片上点星标逐个收集——收藏只存在你自己的浏览器里，不会上传。'));
    return;
  }
  var ul = E('ul', 'boxlist');
  S.fav.forEach(function (id, i) {
    var it = BYID[id]; if (!it) return;
    var li = E('li', 'boxitem');
    add(li, E('span', 'idx', (i + 1)));
    var mid = E('div');
    var nm = E('span', 'nm', it.name); add(mid, nm);
    add(mid, E('span', 'ct', ' · ' + (CATNAME[it.category] || '') + ' · ' + LV_SYM[it.level] + ' ' + it.level));
    add(li, mid);
    var open = E('button', 'rm', '详情');
    open.setAttribute('type', 'button');
    open.addEventListener('click', function () { openDrawer(id); });
    add(li, open);
    var rm = E('button', 'rm', '移除');
    rm.setAttribute('type', 'button');
    rm.addEventListener('click', function () { toggleFav(id); });
    add(li, rm);
    add(ul, li);
  });
  add(body, ul);
  var pre = E('pre', 'md', boxMarkdown());
  pre.setAttribute('aria-label', 'Markdown 清单预览');
  add(body, pre);
}
// 复制：clipboard → textarea + execCommand → 可手选文本框（断网、file:// 也能用）
function copyText(text, okMsg) {
  try {
    if (window.navigator && window.navigator.clipboard && window.navigator.clipboard.writeText) {
      window.navigator.clipboard.writeText(text).then(function () { toast(okMsg); }, function () { copyFallback(text, okMsg); });
      return true;
    }
  } catch (e) {}
  return copyFallback(text, okMsg);
}
function copyFallback(text, okMsg) {
  try {
    var ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.top = '0';
    ta.style.left = '-9999px';
    document.body.appendChild(ta);
    try { ta.select(); } catch (e1) {}
    try { if (ta.setSelectionRange) ta.setSelectionRange(0, String(text).length); } catch (e2) {}
    var ok = false;
    try { ok = document.execCommand ? document.execCommand('copy') : false; } catch (e3) { ok = false; }
    try { document.body.removeChild(ta); } catch (e4) {}
    if (ok) { toast(okMsg); return true; }
  } catch (e5) {}
  showCopyBox(text);
  return false;
}
function showCopyBox(text) {
  var old = document.getElementById('copybox');
  if (old && old.parentNode) { try { old.parentNode.removeChild(old); } catch (e0) {} }
  var wrap = E('div', 'copybox');
  wrap.setAttribute('id', 'copybox');
  add(wrap, E('div', 'cbhd', '这个浏览器不让脚本写剪贴板，手动选中下面这段复制：'));
  var ta = E('textarea', 'cbta');
  ta.value = text;
  ta.setAttribute('readonly', '');
  ta.setAttribute('aria-label', '待复制的内容');
  add(wrap, ta);
  var ft = E('div', 'cbfoot');
  var cl = E('button', 'btn sm primary', '知道了');
  cl.setAttribute('type', 'button');
  cl.addEventListener('click', function () { if (wrap.parentNode) wrap.parentNode.removeChild(wrap); });
  add(ft, cl);
  add(wrap, ft);
  add(document.body, wrap);
  try { ta.focus(); if (ta.select) ta.select(); } catch (e6) {}
}
// ---------- 分享：链接 / 纯文本 / 只读分享视图（t94） ----------
function favIds() { return S.fav.filter(function (id) { return !!BYID[id]; }); }
function baseUrl() {
  var b = '';
  try { b = String(location.href || ''); } catch (e) { b = ''; }
  b = b.split('#')[0].split('?')[0];
  return b || 'toolkit.html';
}
function shareUrl() {
  var ids = favIds();
  if (!ids.length) return '';
  return baseUrl() + '#/box?ids=' + ids.join(',');
}
function toolUrl(id) { return baseUrl() + '#/tool/' + id; }
function freeLine(it) {
  var p = st(it.free, 'personal'), ed = st(it.free, 'edu');
  var parts = [];
  if (p) parts.push('个人：' + p);
  if (ed) parts.push('教育：' + ed);
  return parts.length ? parts.join(' · ') : '免费口径以官网为准';
}
function boxPlainText() {
  var ids = favIds();
  var out = ['我的工具箱（' + ids.length + ' 件）', ''];
  ids.forEach(function (id, i) {
    var it = BYID[id];
    out.push((i + 1) + '. ' + it.name + ' — ' + (it.positioning || '') + '（' + freeLine(it) + '）');
  });
  out.push('', '来自《工具清单》单文件网页版 · 免费口径与价格以官网为准');
  return out.join('\n');
}
function parseShareIds(str) {
  var seen = {}, ids = [], skipped = 0;
  String(str || '').split(',').forEach(function (raw) {
    var id = String(raw || '').replace(/^\s+|\s+$/g, '');
    if (!id || seen[id]) return;
    seen[id] = 1;
    if (BYID[id]) ids.push(id); else skipped++;
  });
  return { ids: ids, skipped: skipped };
}
function addFavQuiet(id) {
  if (!BYID[id] || has(S.fav, id)) return false;
  S.fav.push(id);
  return true;
}
function renderShareBox(idsStr) {
  var r = parseShareIds(idsStr);
  var pad = document.getElementById('boxpad');
  if (!pad) return r;
  var picking = String(pad.className || '').indexOf('picking') >= 0;
  clear(pad);
  pad.className = 'pad' + (picking ? ' picking' : '');
  var head = E('header', 'pagehead');
  add(head, E('p', 'kicker', '分享 · 只读'));
  add(head, E('h1', null, '别人分享的工具箱（' + r.ids.length + ' 件）'));
  add(head, E('p', 'lede', '这是别人挑好的一组工具。收进你的工具箱只会新增，不会覆盖或清空你原来的收藏。'));
  add(pad, head);
  if (r.skipped > 0) add(pad, E('div', 'notice', '有 ' + r.skipped + ' 件已不在清单里，已跳过。'));
  if (!r.ids.length) {
    var empty = E('div', 'empty show');
    add(empty, E('div', 'big', '🗂'));
    add(empty, E('h3', null, '这个链接里的工具都不在清单里了'));
    add(empty, E('p', null, '清单会随版本更新，旧链接里的工具可能改名或被合并。回到工具清单重新挑一遍就行。'));
    var back = E('button', 'btn sm', '回到工具清单');
    back.setAttribute('type', 'button');
    back.addEventListener('click', function () { navTo('#/'); });
    add(empty, back);
    add(pad, empty);
    return r;
  }
  var bar = E('div', 'shbar');
  var all = E('button', 'btn primary sm', '全部收进我的工具箱');
  all.setAttribute('type', 'button');
  all.addEventListener('click', function () {
    var n = 0;
    r.ids.forEach(function (id) { if (addFavQuiet(id)) n++; });
    if (n) { writeFav(); renderAll(); toast('已收进 ' + n + ' 件工具'); }
    else toast('这些工具本来就在你的工具箱里');
    renderShareBox(idsStr);
  });
  add(bar, all);
  var one = E('button', 'btn sm', '逐件收');
  one.setAttribute('type', 'button');
  one.setAttribute('aria-pressed', picking ? 'true' : 'false');
  one.addEventListener('click', function () {
    var on = String(pad.className || '').indexOf('picking') >= 0;
    pad.className = 'pad' + (on ? '' : ' picking');
    toast(on ? '已收起逐个收录按钮' : '每件右侧点「收进」逐个加');
  });
  add(bar, one);
  var backBtn = E('button', 'btn sm ghost', '回到工具清单');
  backBtn.setAttribute('type', 'button');
  backBtn.addEventListener('click', function () { navTo('#/'); });
  add(bar, backBtn);
  add(pad, bar);
  var list = E('div', 'shlist');
  r.ids.forEach(function (id) {
    var it = BYID[id];
    var row = E('div', 'shitem');
    var main = E('div', 'shmain');
    var nm = E('button', 'shnm', it.name);
    nm.setAttribute('type', 'button');
    nm.addEventListener('click', function () { openDrawer(id); });
    add(main, nm);
    add(main, E('div', 'shuse', it.studentUse || it.positioning || ''));
    add(main, E('div', 'shfree', freeLine(it)));
    add(row, main);
    var inBox = has(S.fav, id);
    var addBtn = E('button', 'btn sm add', inBox ? '已在工具箱' : '收进');
    addBtn.setAttribute('type', 'button');
    if (inBox) addBtn.setAttribute('disabled', '');
    addBtn.addEventListener('click', function () {
      if (addFavQuiet(id)) { writeFav(); renderAll(); toast('已收进工具箱：' + it.name); }
      else toast('这件本来就在你的工具箱里');
      renderShareBox(idsStr);
    });
    add(row, addBtn);
    add(list, row);
  });
  add(pad, list);
  return r;
}
function exportMd() {
  try {
    var blob = new Blob([boxMarkdown()], { type: 'text/markdown;charset=utf-8' });
    var url = window.URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.setAttribute('href', url);
    a.setAttribute('download', '我的工具工具箱.md');
    document.body.appendChild(a);
    a.click();
    try { window.URL.revokeObjectURL(url); } catch (e2) {}
    toast('已导出 我的工具工具箱.md');
  } catch (e) { toast('当前环境不支持直接导出，可复制 Markdown 自行保存'); }
}

// ---------- 对比 ----------
function toggleCmp(id) {
  if (!BYID[id]) return;
  if (has(S.cmp, id)) { S.cmp = S.cmp.filter(function (x) { return x !== id; }); }
  else {
    if (S.cmp.length >= 3) { toast('最多同时对比 3 个，先移掉一个'); renderCmpBar(); return; }
    S.cmp.push(id);
  }
  renderAll();
}
function renderCmpBar() {
  var bar = document.getElementById('cmpbar');
  var cnt = document.getElementById('cmpcount');
  var names = document.getElementById('cmpnames');
  var go = document.getElementById('cmpgo');
  if (cnt) cnt.textContent = S.cmp.length;
  if (names) {
    names.textContent = S.cmp.length ? S.cmp.map(function (id) { return BYID[id] ? BYID[id].name : id; }).join(' · ') : '勾选卡片右下角「对比」';
  }
  if (go) { go.disabled = S.cmp.length < 2; go.textContent = S.cmp.length >= 2 ? '并排对比 ' + S.cmp.length + ' 件' : '并排对比'; }
  if (bar) bar.className = 'cmpbar' + (S.cmp.length ? ' on' : '');
}
function cmpCellText(k, it) {
  if (k === '定位') return it.positioning || '';
  if (k === '平台') return it.platformNote || (it.platform || []).map(function (p) { return PLAT_LABEL[p] || p; }).join('／');
  if (k === '免费') return '个人：' + st(it.free, 'personal') + ' ／ 教育：' + st(it.free, 'edu');
  if (k === '难度') return it.difficulty + (it.difficultyNote ? '（' + it.difficultyNote + '）' : '');
  if (k === '大陆可用') return it.mainland + (it.mainlandNote ? '（' + it.mainlandNote + '）' : '');
  if (k === '学生怎么用') return it.studentUse || '';
  if (k === '搭档') return pairNames(it);
  if (k === '替代') { var a = altNames(it); return a.length ? a.join('、') : '—'; }
  return '';
}
var CMP_ROWS = ['定位', '平台', '免费', '难度', '大陆可用', '学生怎么用', '搭档', '替代'];
function renderCompare() {
  var body = document.getElementById('cmpbody');
  if (!body) return;
  clear(body);
  var list = S.cmp.map(function (id) { return BYID[id]; }).filter(Boolean);
  var sub = document.getElementById('cmpsub');
  if (sub) sub.textContent = list.length + ' 件并排 · 差异一眼可见';
  if (list.length < 2) { add(body, E('p', 'boxempty', '至少选 2 件才能并排对比。')); return; }
  var table = E('table', 'cmptable');
  var thead = E('thead'); var hr = E('tr');
  add(hr, E('th', null, '字段'));
  list.forEach(function (it) {
    var th = E('th');
    add(th, E('span', 'star', LV_SYM[it.level] + ' '));
    add(th, document.createTextNode(it.name));
    add(hr, th);
  });
  add(thead, hr); add(table, thead);
  var tb = E('tbody');
  CMP_ROWS.forEach(function (k) {
    var tr = E('tr'); add(tr, E('th', null, k));
    list.forEach(function (it) {
      var td = E('td');
      var v = cmpCellText(k, it);
      if (!v || v === '—') td.className = 'null', td.textContent = '—';
      else td.textContent = v;
      add(tr, td);
    });
    add(tb, tr);
  });
  add(table, tb); add(body, table);
}
function compareText() {
  var list = S.cmp.map(function (id) { return BYID[id]; }).filter(Boolean);
  var out = ['工具对比（' + list.length + ' 件）', ''];
  CMP_ROWS.forEach(function (k) {
    out.push('【' + k + '】');
    list.forEach(function (it) { out.push('- ' + it.name + '：' + (cmpCellText(k, it) || '—')); });
    out.push('');
  });
  return out.join('\n');
}

// ---------- 浮层 / 主题 / 键盘 ----------
function openCompare() {
  if (S.cmp.length < 2) { toast('先勾选 2–3 件再对比'); return; }
  renderCompare();
  var s = document.getElementById('cmpsheet'); if (s) s.className = 'sheet open';
  var sc = document.getElementById('scrim'); if (sc) sc.className = 'scrim on';
  cmpOpen = true; updateModalState(); updateURL();
}
function closeCompare() {
  cmpOpen = false;
  var s = document.getElementById('cmpsheet'); if (s) s.className = 'sheet';
  var sc = document.getElementById('scrim');
  if (sc && !openId && !boxOpen) sc.className = 'scrim';
  updateModalState();
}
function openBox() {
  renderBox();
  var s = document.getElementById('boxsheet'); if (s) s.className = 'sheet open';
  var sc = document.getElementById('scrim'); if (sc) sc.className = 'scrim on';
  boxOpen = true; updateModalState();
}
function closeBox() {
  boxOpen = false;
  var s = document.getElementById('boxsheet'); if (s) s.className = 'sheet';
  var sc = document.getElementById('scrim');
  if (sc && !openId && !cmpOpen) sc.className = 'scrim';
  updateModalState();
}
function closeAll() { closeDrawer(); closeCompare(); closeBox(); closeKeys(); closeStds(); }
function applyTheme() {
  var root = document.documentElement;
  var btn = document.getElementById('theme');
  if (S.theme === 'auto') { if (root.removeAttribute) root.removeAttribute('data-theme'); else delete root.attrs['data-theme']; }
  else { root.setAttribute('data-theme', S.theme); }
  if (btn) btn.textContent = '主题：' + (S.theme === 'auto' ? '跟随系统' : S.theme === 'light' ? '浅色' : '深色');
}
function cycleTheme() {
  S.theme = S.theme === 'auto' ? 'light' : S.theme === 'light' ? 'dark' : 'auto';
  applyTheme(); updateURL();
}
function onKey(ev) {
  if (!ev) return;
  var tag = String((ev.target && (ev.target.tag || ev.target.tagName)) || '').toLowerCase();
  if (ev.key === '?') {
    if (tag === 'input' || tag === 'textarea') return;
    openKeys();
    if (ev.preventDefault) ev.preventDefault();
    return;
  }
  if (ev.key === '/') {
    if (tag === 'input' || tag === 'textarea') return;
    var q = document.getElementById('q');
    if (q && q.focus) { q.focus(); if (ev.preventDefault) ev.preventDefault(); }
    return;
  }
  // 自动补全键盘导航
  var ac = document.getElementById('autocomplete');
  if (ac && ac.className.indexOf('show') >= 0) {
    if (ev.key === 'ArrowDown') { acMove(1); if (ev.preventDefault) ev.preventDefault(); return; }
    if (ev.key === 'ArrowUp') { acMove(-1); if (ev.preventDefault) ev.preventDefault(); return; }
    if (ev.key === 'Enter') { if (acPick()) { renderAll(); if (ev.preventDefault) ev.preventDefault(); return; } }
    if (ev.key === 'Escape') { if (ac) ac.className = 'autocomplete'; return; }
  }
  // 卡片键盘导航（非输入框时）
  if (tag !== 'input' && tag !== 'textarea') {
    if (ev.key === 'ArrowDown') { kbdFocus(1); if (ev.preventDefault) ev.preventDefault(); return; }
    if (ev.key === 'ArrowUp') { kbdFocus(-1); if (ev.preventDefault) ev.preventDefault(); return; }
    if (ev.key === 'Enter') { kbdOpen(); return; }
    // 单键快捷
    if (ev.ctrlKey || ev.metaKey || ev.altKey) return;
    if (ev.key === 'g' || ev.key === 'G') { if (typeof navTo === 'function') navTo('#/tools'); return; }
    if (ev.key === 'f' || ev.key === 'F') { openBox(); return; }
    if (ev.key === 'c' || ev.key === 'C') { openCompare(); return; }
    if (ev.key === 'd' || ev.key === 'D') { S_density = S_density === 'standard' ? 'compact' : 'standard'; renderDensity(); return; }
    if (ev.key === 't' || ev.key === 'T') { cycleTheme(); return; }
  }
  if (ev.key === 'Escape') closeAll();
}

// ---------- 分享图（canvas，1080×1350，离线绘制） ----------
var SHARE_W = 1080, SHARE_H = 1350;
function clip(s, n) { s = String(s || ''); return s.length > n ? s.slice(0, n) + '…' : s; }
function shareData() {
  var items = S.fav.slice(0, 8).map(function (id) {
    var it = BYID[id];
    if (!it) return null;
    return { name: it.name, why: clip(it.studentUse || it.positioning || '', 22) };
  }).filter(Boolean);
  return {
    w: SHARE_W, h: SHARE_H,
    title: '我的大学生工具组合',
    sub: items.length + ' 件 · 从 8 大场景里挑出来的',
    items: items,
    foot: '工具清单 · 单文件网页版 · 免费口径与价格以官网为准'
  };
}
function drawShare(cv, d) {
  cv.width = d.w; cv.height = d.h;
  var g = cv.getContext('2d');
  if (!g) throw new Error('no-ctx');
  g.fillStyle = '#FAF7F0'; g.fillRect(0, 0, d.w, d.h);
  g.fillStyle = '#E4682A'; g.fillRect(72, 92, 56, 8);
  g.fillStyle = '#1C1B1A';
  g.font = '600 62px Georgia, "Songti SC", serif';
  g.fillText(d.title, 72, 194);
  g.font = '26px system-ui, sans-serif'; g.fillStyle = '#6B6560';
  g.fillText(d.sub, 72, 244);
  var y = 330;
  d.items.forEach(function (it, i) {
    g.fillStyle = '#E4682A'; g.font = '600 24px system-ui, sans-serif';
    g.fillText((i + 1 < 10 ? '0' : '') + (i + 1), 72, y + 8);
    g.fillStyle = '#1C1B1A'; g.font = '600 40px Georgia, "Songti SC", serif';
    g.fillText(it.name, 140, y + 10);
    g.fillStyle = '#6B6560'; g.font = '24px system-ui, sans-serif';
    g.fillText(it.why, 140, y + 54);
    g.strokeStyle = '#E6DFD2'; g.lineWidth = 1;
    g.beginPath(); g.moveTo(72, y + 84); g.lineTo(d.w - 72, y + 84); g.stroke();
    y += 120;
  });
  g.fillStyle = '#6B6560'; g.font = '20px system-ui, sans-serif';
  g.fillText(d.foot, 72, d.h - 54);
}
function downloadBlob(blob, name) {
  var url = window.URL.createObjectURL(blob);
  var a = document.createElement('a');
  a.setAttribute('href', url);
  a.setAttribute('download', name);
  document.body.appendChild(a);
  a.click();
  try { window.URL.revokeObjectURL(url); } catch (e) {}
}
function openShare() {
  var d = shareData();
  if (!d.items.length) { toast('先收藏几件工具，再生成分享图'); return; }
  var cv = null;
  try { cv = document.createElement('canvas'); } catch (e0) { cv = null; }
  if (!cv || typeof cv.getContext !== 'function') { toast('这个环境不支持 canvas，可用「复制为 Markdown」'); return; }
  try { drawShare(cv, d); } catch (e1) { toast('生成图片失败，可用「复制为 Markdown」'); return; }
  try {
    if (typeof cv.toBlob === 'function') {
      cv.toBlob(function (blob) {
        if (!blob) { toast('生成图片失败，可用「复制为 Markdown」'); return; }
        try { downloadBlob(blob, '我的大学生工具组合.png'); toast('已生成分享图 1080×1350'); }
        catch (e2) { toast('下载被拦截，再点一次试试'); }
      }, 'image/png');
    } else if (typeof cv.toDataURL === 'function') {
      var a = document.createElement('a');
      a.setAttribute('href', cv.toDataURL('image/png'));
      a.setAttribute('download', '我的大学生工具组合.png');
      document.body.appendChild(a); a.click();
      toast('已生成分享图 1080×1350');
    } else { toast('这个环境不支持导出图片，可用「复制为 Markdown」'); }
  } catch (e3) { toast('导出图片失败，可用「复制为 Markdown」'); }
}

// ---------- 快捷键面板 ----------
var KEYS = [
  ['/', '聚焦搜索框'],
  ['?', '打开 / 收起快捷键面板'],
  ['Esc', '关闭抽屉、对比与面板'],
  ['Enter', '打开当前聚焦的卡片 / 确认自动补全'],
  ['Tab', '在卡片之间移动焦点'],
  ['↑ / ↓', '在卡片间移动焦点（高亮描边）'],
  ['↑ / ↓ (搜索时)', '在自动补全列表中选择'],
  ['Space', '展开 / 收起筛选条'],
  ['G', '回到工具清单'],
  ['F', '打开我的工具箱'],
  ['C', '打开并排对比'],
  ['D', '切换标准 / 紧凑密度'],
  ['T', '切换主题（浅色 / 深色 / 跟随系统）'],
  ['/', '搜索（再次按下聚焦搜索框）']
];
function renderKeys() {
  var box = document.getElementById('keysbody');
  if (!box) return;
  clear(box);
  var table = E('table', 'keysheet');
  var thead = E('thead'); var hr = E('tr');
  add(hr, E('th', null, '按键')); add(hr, E('th', null, '做什么'));
  add(thead, hr); add(table, thead);
  var tb = E('tbody');
  KEYS.forEach(function (p) {
    var tr = E('tr');
    var td1 = E('td'); add(td1, E('kbd', null, p[0])); add(tr, td1);
    add(tr, E('td', null, p[1]));
    add(tb, tr);
  });
  add(table, tb);
  add(box, table);
  add(box, E('p', 'boxempty', '清单里的每个工具都能用键盘走完：Tab 到卡片、↑↓ 移动焦点、Enter 展开、Esc 关闭。'));
}
// ---------- 口径抽屉（t94）：左栏版本行点开 ----------
function renderStds() {
  var sub = document.getElementById('stdssub');
  if (sub) sub.textContent = 'v' + (DATA.version || '') + ' · ' + ITEMS.length + ' 件 · 核验 ' + (DATA.updated || '');
  var body = document.getElementById('stdsbody');
  if (!body) return;
  clear(body);
  var secs = [
    ['收录标准', '只收「学生一天里真的会遇到的事」：某件事第一次要做时，你会想装什么。按 9 个场景归类，每类先给 2–3 件首选，再给备选与特定场景。只是听说、自己没用上的工具不收。'],
    ['为什么不写金额与额度', '个人版价格、教育折扣、免费额度几个月就变，写死数字等于写死一条很快过期的信息。所以只写五档口径：免费额度、永久免费、免费+订阅、学生认证免费、学校采购，外加开源免费；真要花钱时以官网当期页面为准。'],
    ['怎么核验', '每件先抓官网：抓通并能确认免费口径记 ok，渲染成「官网」按钮；有官网但本次没验通记 suspect，渲染成「官网待核实」；聚合型平台（各类政务、校园服务）没有单一官网记 aggregate，渲染成「这类没有单一官网」。抓不到的不删，只降级——留着比删掉有用。'],
    ['已知边界', '任务库 176 条小事里仍有 5 个词搜不到条目（地图、导航、课堂派、收集表、在线考试）；「保研」这类词不在小事库，覆盖在办事流程一侧；各校正版软件、认证入口与校规以本校通知为准，清单只给通用找法与 13 所样例学校；不含只在手机 App 内提供的下载包。'],
    ['怎么更新', '单文件网页：换掉这一个 HTML 就是新版本，没有后端、没有账号、不发网络请求。收藏与进度存在本机浏览器里，换文件不丢，换设备不同步。']
  ];
  secs.forEach(function (s) {
    var d = E('div', 'stdsec');
    add(d, E('h3', null, s[0]));
    add(d, E('p', null, s[1]));
    add(body, d);
  });
}
function openStds() {
  renderStds();
  stdsOpen = true; updateModalState();
  var s = document.getElementById('stdssheet'); if (s) s.className = 'sheet open';
  var sc = document.getElementById('scrim'); if (sc) sc.className = 'scrim on';
}
function closeStds() {
  stdsOpen = false;
  var s = document.getElementById('stdssheet'); if (s) s.className = 'sheet';
  var sc = document.getElementById('scrim');
  if (sc && !openId && !cmpOpen && !boxOpen) sc.className = 'scrim';
  updateModalState();
}
function openKeys() {
  renderKeys();
  var s = document.getElementById('keyssheet'); if (s) s.className = 'sheet open';
  var sc = document.getElementById('scrim'); if (sc) sc.className = 'scrim on';
  keysOpen = true; updateModalState();
}
function closeKeys() {
  keysOpen = false;
  var s = document.getElementById('keyssheet'); if (s) s.className = 'sheet';
  var sc = document.getElementById('scrim');
  if (sc && !openId && !cmpOpen && !boxOpen) sc.className = 'scrim';
  updateModalState();
}

// ---------- 移动端底部 tab ----------
function setTab(k) {
  [['pick', 'tabpick', 'wizard'], ['list', 'tablist', 'grid'], ['mine', 'tabmine', 'boxsheet']].forEach(function (p) {
    var b = document.getElementById(p[1]);
    if (!b) return;
    var on = p[0] === k;
    b.className = 'tab' + (on ? ' on' : '');
    b.setAttribute('aria-selected', on ? 'true' : 'false');
    b.setAttribute('aria-expanded', on ? 'true' : 'false');
    b.setAttribute('aria-controls', p[2]);
  });
}
function bindTabs() {
  var tp = document.getElementById('tabpick');
  if (tp) tp.addEventListener('click', function () {
    if (typeof navTo === 'function' && typeof ROUTE !== 'undefined' && ROUTE.view !== 'tools') navTo('#/tools');
    closeAll(); setTab('pick'); openWizard();
  });
  var tl = document.getElementById('tablist');
  if (tl) tl.addEventListener('click', function () {
    if (typeof navTo === 'function' && typeof ROUTE !== 'undefined' && ROUTE.view !== 'tools') navTo('#/tools');
    closeAll(); setTab('list');
    var g = document.getElementById('grid');
    if (g && g.scrollIntoView) g.scrollIntoView({ block: 'start' });
  });
  var tm = document.getElementById('tabmine');
  if (tm) tm.addEventListener('click', function () { setTab('mine'); openBox(); });
}

// ---------- 绑定 ----------
function bindUI() {
  var q = document.getElementById('q');
  if (q) q.addEventListener('input', function () { S.q = q.value || ''; buildAutocomplete(S.q); renderAll(); });
  var qc = document.getElementById('qclear');
  if (qc) qc.addEventListener('click', function () { S.q = ''; if (q) q.value = ''; renderAll(); });
  var ca = document.getElementById('clearall');
  if (ca) ca.addEventListener('click', function () {
    S.q = ''; S.cat = 'all'; S.cmp = []; S.fold = false;
    FACET_DEF.forEach(function (g) { S.f[g.k] = []; });
    if (q) q.value = '';
    renderAll();
  });
  var ft = document.getElementById('filtertoggle');
  if (ft) ft.addEventListener('click', function () { S.fold = !S.fold; renderChips(); });
  var th = document.getElementById('theme');
  if (th) th.addEventListener('click', cycleTheme);
  var ob = document.getElementById('openbox');
  if (ob) ob.addEventListener('click', openBox);
  var bc = document.getElementById('boxclose');
  if (bc) bc.addEventListener('click', closeBox);
  var bclear = document.getElementById('boxclear');
  if (bclear) bclear.addEventListener('click', function () {
    if (!S.fav.length) { toast('工具箱已经是空的'); return; }
    S.fav = []; writeFav(); renderAll(); toast('已清空工具箱');
  });
  var bcopy = document.getElementById('boxcopy');
  if (bcopy) bcopy.addEventListener('click', function () {
    if (!S.fav.length) { toast('先收藏几个工具再复制'); return; }
    copyText(boxMarkdown(), '已复制 Markdown 清单');
  });
  var btext = document.getElementById('boxtext');
  if (btext) btext.addEventListener('click', function () {
    if (!S.fav.length) { toast('先收藏几件工具，再复制清单'); return; }
    copyText(boxPlainText(), '已复制纯文本清单，可直接发微信或 QQ');
  });
  var blink = document.getElementById('boxlink');
  if (blink) blink.addEventListener('click', function () {
    if (!S.fav.length) { toast('先收藏几件工具，再生成分享链接'); return; }
    copyText(shareUrl(), '已复制分享链接：同学打开就是这一箱');
  });
  var bexp = document.getElementById('boxexport');
  if (bexp) bexp.addEventListener('click', exportMd);
  var cc = document.getElementById('cmpclear');
  if (cc) cc.addEventListener('click', function () { S.cmp = []; renderAll(); });
  var cgo = document.getElementById('cmpgo');
  if (cgo) cgo.addEventListener('click', openCompare);
  var ccl = document.getElementById('cmpclose');
  if (ccl) ccl.addEventListener('click', closeCompare);
  var ccopy = document.getElementById('cmpcopy');
  if (ccopy) ccopy.addEventListener('click', function () { copyText(compareText(), '已复制对比文本'); });
  var crst = document.getElementById('cmpreset');
  if (crst) crst.addEventListener('click', function () { S.cmp = []; closeCompare(); renderAll(); });
  var dc = document.getElementById('dclose');
  if (dc) dc.addEventListener('click', closeDrawer);
  var sc = document.getElementById('scrim');
  if (sc) sc.addEventListener('click', closeAll);
  var bs = document.getElementById('boxshare');
  if (bs) bs.addEventListener('click', openShare);
  // Web Share API（移动端原生分享）
  var shareBtn = document.getElementById('share-native');
  if (shareBtn) shareBtn.addEventListener('click', function () {
    if (navigator.share) {
      navigator.share({ title: '工具清单', text: '我的大学生工具组合', url: location.href }).catch(function () {});
    } else {
      copyText(location.href, '已复制链接，可粘贴到任意应用分享');
    }
  });
  var nv = document.getElementById('nfver');
  if (nv) nv.addEventListener('click', openStds);
  var sdc = document.getElementById('stdsclose');
  if (sdc) sdc.addEventListener('click', closeStds);
  var kc = document.getElementById('keysclose');
  if (kc) kc.addEventListener('click', closeKeys);
  var kb = document.getElementById('keysbtn');
  if (kb) kb.addEventListener('click', openKeys);
  bindTabs();
  // 点遮罩关闭当前弹层
  var scrimEl = document.getElementById('scrim');
  if (scrimEl) scrimEl.addEventListener('click', function () { closeAll(); });
  document.addEventListener('keydown', onKey);
  // 密度切换
  var dt = document.getElementById('density-toggle');
  if (dt) {
    var btns = dt.querySelectorAll ? dt.querySelectorAll('button') : [];
    for (var i = 0; i < btns.length; i++) {
      btns[i].addEventListener('click', function () {
        S_density = this.getAttribute('data-d');
        renderDensity();
      });
    }
  }
  // 点击外部关闭自动补全
  document.addEventListener('click', function (ev) {
    var ac = document.getElementById('autocomplete');
    var q = document.getElementById('q');
    if (ac && ac.className.indexOf('show') >= 0 && q) {
      if (!ac.contains(ev.target) && ev.target !== q) ac.className = 'autocomplete';
    }
  });
  // 数据导出
  var ej = document.getElementById('export-json');
  if (ej) ej.addEventListener('click', function () { exportData('json'); });
  var ec = document.getElementById('export-csv');
  if (ec) ec.addEventListener('click', function () { exportData('csv'); });
}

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


// ---------- 作战手册 / 专业包：数据、路由、页面 ----------
var _plansRaw = null, _plansParsed = false;
function getPlans() {
  if (_plansParsed) return PLANS;
  _plansParsed = true;
  try { var el = document.getElementById('plans'); _plansRaw = el ? el.textContent : null; PLANS = _plansRaw ? JSON.parse(_plansRaw) : null; } catch (e) { PLANS = null; }
  return PLANS;
}
var PLANS = null;
var HB = [], MJ = [], HBS = [], HBL = [], TROUBLE = [], HBID = {}, MJID = {};
var PROC = null, _procRaw = null, _procParsed = false;
function getProc() {
  if (_procParsed) return PROC;
  _procParsed = true;
  try { var el = document.getElementById('proc'); _procRaw = el ? el.textContent : null; PROC = _procRaw ? JSON.parse(_procRaw) : null; } catch (e) { PROC = null; }
  return PROC;
}
var PROC_ITEMS = [], PROC_GROUPS = [], PROC_PROT = {}, PROCID = {};
// 延迟初始化：首次访问手册/流程时再解析
function initPlans() { if (!PLANS) getPlans(); HB = (PLANS && PLANS.handbook) || []; MJ = (PLANS && PLANS.majors) || []; HBS = HB.filter(function (t) { return (t.group || 'study') !== 'life'; }); HBL = HB.filter(function (t) { return t.group === 'life'; }); TROUBLE = HB.filter(function (t) { return t.kind === 'trouble'; }); HB.forEach(function (t) { HBID[t.id] = t; }); MJ.forEach(function (m) { MJID[m.id] = m; }); }
function initProc() { if (!PROC) getProc(); PROC_ITEMS = (PROC && PROC.items) || []; PROC_GROUPS = (PROC && PROC.groups) || []; PROC_PROT = (PROC && PROC) || {}; PROC_ITEMS.forEach(function (p) { PROCID[p.id] = p; }); }

var ROUTE = { view: 'tools', id: '' };
var PROG_PREFIX = 'toolkit.progress.';
var PLANFAV_KEY = 'toolkit.planfavs.v1';
var S_PLANS = [];
var TASK_TOOLS = {};

// 每条手册用到几个工具（去重）
function taskToolIds(t) {
  if (TASK_TOOLS[t.id]) return TASK_TOOLS[t.id];
  var seen = {}, out = [];
  (t.steps || []).forEach(function (s) {
    (s.toolIds || []).forEach(function (id) { if (!seen[id]) { seen[id] = 1; out.push(id); } });
  });
  TASK_TOOLS[t.id] = out;
  return out;
}

// ---------- 进度（localStorage，读写失败不阻塞） ----------
function progKey(id) { return PROG_PREFIX + id; }
function readProg(id) {
  var empty = { steps: [], accept: [] };
  try {
    var raw = window.localStorage && window.localStorage.getItem(progKey(id));
    var o = raw ? JSON.parse(raw) : null;
    if (!o || typeof o !== 'object') return empty;
    return {
      steps: Array.isArray(o.steps) ? o.steps.filter(function (n) { return typeof n === 'number'; }) : [],
      accept: Array.isArray(o.accept) ? o.accept.filter(function (n) { return typeof n === 'number'; }) : []
    };
  } catch (e) { return empty; }
}
function writeProg(id, o) {
  try { if (window.localStorage) window.localStorage.setItem(progKey(id), JSON.stringify(o)); } catch (e) {}
}
function progOf(id) { return readProg(id); }
function progCount(t) {
  var p = readProg(t.id);
  var total = (t.steps || []).length;
  var done = p.steps.filter(function (i) { return i >= 0 && i < total; }).length;
  return { done: done, total: total, pct: total ? Math.round(done * 100 / total) : 0 };
}

// ---------- 作战包（收藏手册） ----------
function readPlanFav() {
  try {
    var raw = window.localStorage && window.localStorage.getItem(PLANFAV_KEY);
    var a = raw ? JSON.parse(raw) : [];
    S_PLANS = Array.isArray(a) ? a.filter(function (id) { return !!HBID[id]; }) : [];
  } catch (e) { S_PLANS = []; }
}
function writePlanFav() {
  try { if (window.localStorage) window.localStorage.setItem(PLANFAV_KEY, JSON.stringify(S_PLANS)); } catch (e) {}
}
function togglePlanFav(id) {
  if (!HBID[id]) return;
  if (has(S_PLANS, id)) { S_PLANS = S_PLANS.filter(function (x) { return x !== id; }); toast('已移出我的作战包：' + HBID[id].title); }
  else { S_PLANS.push(id); toast('已加入我的作战包：' + HBID[id].title); }
  writePlanFav(); renderSidePlans(); renderBox();
}

// ---------- 路由 ----------
function parseHash() {
  var h = '';
  try { h = String(location.hash || ''); } catch (e) { h = ''; }
  h = h.replace(/^#/, '');
  // t83：hash 也可带查询串（#/tasks?q=…），先剥出来再拆路径
  var qo = {};
  var qi = h.indexOf('?');
  if (qi >= 0) { qo = parseQS(h.slice(qi + 1)); h = h.slice(0, qi); }
  var q = qo.q || '';
  var r = { view: 'tools', id: '', sub: '', q: q };
  if (h.charAt(0) === '/') {
    var seg = h.split('/').filter(Boolean);
    if (seg[0] === 'handbook') r = { view: 'handbook', id: seg[1] || '', sub: '', q: q };
    else if (seg[0] === 'majors') r = { view: 'majors', id: seg[1] || '', sub: '', q: q };
    else if (seg[0] === 'tasks') r = { view: 'tasks', id: seg[1] || '', sub: '', q: q };
    else if (seg[0] === 'process') r = { view: 'process', id: seg[1] || '', sub: '', q: q };
    else if (seg[0] === 'free') r = { view: 'free', id: seg[1] || '', sub: seg[2] || '', q: q };
    else if (seg[0] === 'box') r = { view: 'box', id: '', sub: '', q: q, ids: qo.ids || '' };
    else if (seg[0] === 'tool') r = { view: 'tool', id: seg[1] || '', sub: '', q: q };
  }
  return r;
}
function navTo(h) {
  try { if (location.hash !== h) location.hash = h; } catch (e) {}
  route();
}
function showView(v) {
  var map = { tools: 'main', handbook: 'view-handbook', majors: 'view-majors', tasks: 'view-tasks', process: 'view-process', free: 'view-free', box: 'view-box' };
  var shownId = map[v] || 'main';
  Object.keys(map).forEach(function (k) {
    var n = document.getElementById(map[k]);
    if (!n) return;
    if (k === v) { n.removeAttribute('hidden'); if (n.style) n.style.display = ''; n.classList.remove('view-fade'); void n.offsetWidth; n.classList.add('view-fade'); }
    else { n.setAttribute('hidden', ''); if (n.style) n.style.display = 'none'; }
  });
}
function announce(msg) {
  var lv = document.getElementById('liveroute');
  if (lv) lv.textContent = msg;
}
function route(force) {
  var r = parseHash();
  if (typeof initPlans === 'function') initPlans();
  if (typeof initProc === 'function') initProc();
  var same = !force && ROUTE.drawn && r.view === ROUTE.view && r.id === ROUTE.id && r.sub === ROUTE.sub && (r.q || '') === (ROUTE.q || '') && (r.ids || '') === (ROUTE.ids || '');
  ROUTE = { view: r.view, id: r.id, sub: r.sub || '', q: r.q || '', ids: r.ids || '', drawn: true };
  if (same) { renderSidePlans(); updateURL(); return; }
  showView(r.view);
  renderSidePlans();
  if (r.view === 'handbook') {
    if (r.id && HBID[r.id]) { renderTask(r.id); announce('已打开作战手册：' + HBID[r.id].title); }
    else { renderHandbookList(); announce('已进入作战手册列表，共 ' + HB.length + ' 条'); }
  } else if (r.view === 'majors') {
    if (r.id && MJID[r.id]) { renderMajor(r.id); announce('已打开专业包：' + MJID[r.id].name); }
    else { renderMajorList(); announce('已进入专业包列表，共 ' + MJ.length + ' 个学科'); }
  } else if (r.view === 'tasks') {
    if (r.q) S.tq = r.q;
    renderTaskList(); announce('已打开一件事清单，共 ' + TASKS.length + ' 条' + (r.q ? '，当前搜索「' + r.q + '」' : ''));
  } else if (r.view === 'process') {
    if (r.q) S_PROC.q = r.q;
    renderProcessList(r.id); announce('已打开办事流程，共 ' + PROC_ITEMS.length + ' 条' + (r.q ? '，当前搜索「' + r.q + '」' : ''));
  } else if (r.view === 'free') {
    renderFreeList(r.id, r.sub); announce('已打开免费体系，六 tab：学校正版 / 学生认证 / 开源替代 / 坑 / 别碰的 / 清单分组');
  } else if (r.view === 'box') {
    renderShareBox(r.ids || '');
    announce('已打开别人分享的工具箱：只读，收进时只新增、不清空你原来的收藏');
  } else if (r.view === 'tool') {
    if (r.id && BYID[r.id]) {
      showView('tools');
      openDrawer(r.id);
      var card = null;
      try { card = document.querySelector('[data-id="' + r.id + '"]'); } catch (eq) { card = null; }
      if (card && card.scrollIntoView) { try { card.scrollIntoView({ block: 'center' }); } catch (es) { try { card.scrollIntoView(); } catch (es2) {} } }
      announce('已打开 ' + BYID[r.id].name + ' 的详情');
    } else {
      toast('这件已经不在清单里了');
      navTo('#/');
      return;
    }
  } else {
    if (typeof openId !== 'undefined' && openId && typeof closeDrawer === 'function') closeDrawer();
    announce('已回到工具清单');
  }
  var host = document.getElementById(r.view === 'handbook' ? 'view-handbook' : r.view === 'majors' ? 'view-majors' : r.view === 'tasks' ? 'view-tasks' : r.view === 'process' ? 'view-process' : r.view === 'free' ? 'view-free' : r.view === 'box' ? 'view-box' : 'main');
  // 焦点不带走滚动：窄屏下 focus() 默认会滚到目标容器，可能停在空白处
  if (host && host.focus) { try { host.focus({ preventScroll: true }); } catch (e) { try { host.focus(); } catch (e2) {} } }
  // 每次切换视图都回到页首，避免把用户留在空白的滚动位置
  try {
    if (typeof window !== 'undefined' && typeof window.scrollTo === 'function') window.scrollTo(0, 0);
    else if (typeof document !== 'undefined' && document.documentElement && typeof document.documentElement.scrollTop === 'number') document.documentElement.scrollTop = 0;
  } catch (e3) {}
  updateURL();
}

// ---------- 卡片反查：出现在哪几条手册（t38） ----------
function planTitle(planId) {
  if (LINKS.plans && LINKS.plans[planId]) return LINKS.plans[planId];
  if (HBID[planId]) return HBID[planId].title;
  return planId;
}
function cardLinks(it) {
  var idx = LINKS.index && LINKS.index[it.id];
  var wrap = E('div', 'usedin');
  if (idx && idx.length) {
    var btn = E('button', 'ulink', '出现在 ' + idx.length + ' 条手册');
    btn.setAttribute('type', 'button');
    btn.setAttribute('aria-expanded', 'false');
    var list = E('div', 'ulist');
    list.setAttribute('hidden', '');
    idx.slice(0, 3).forEach(function (e) {
      var row = E('button', 'urow');
      row.setAttribute('type', 'button');
      row.setAttribute('data-plan', e.planId);
      add(row, E('span', 'ut', planTitle(e.planId)));
      add(row, E('span', 'ud', e.day || ('第 ' + e.stepNo + ' 步')));
      row.addEventListener('click', function (ev) {
        stop(ev);
        navTo('#/handbook/' + e.planId);
        focusStep(e.stepNo);
      });
      add(list, row);
    });
    if (idx.length > 3) add(list, E('span', 'umore', '另有 ' + (idx.length - 3) + ' 条未列出'));
    btn.addEventListener('click', function (ev) {
      stop(ev);
      var open = list.getAttribute('hidden') !== null;
      if (open) { list.setAttribute('hidden', ''); btn.setAttribute('aria-expanded', 'false'); }
      else { list.removeAttribute('hidden'); btn.setAttribute('aria-expanded', 'true'); }
    });
    add(wrap, btn);
    add(wrap, list);
    return procAppend(wrap, it, true);
  }
  var note = LINKS.fallback && LINKS.fallback[it.id];
  if (note) {
    var p = E('p', 'whenuse');
    add(p, E('span', 'k', '什么时候用：'));
    add(p, document.createTextNode(note));
    add(wrap, p);
    return procAppend(wrap, it, true);
  }
  return procAppend(wrap, it, false);
}
function procAppend(wrap, it, had) {
  var n = procUsed(it);
  if (n) { add(wrap, n); had = true; }
  return had ? wrap : null;
}

// 意图入口选中后，把对应手册卡推到网格最前面（t38）
function gridPromo() {
  if (!S.intent || !S.intent.plan) return null;
  var t = HBID[S.intent.plan];
  if (!t) return null;
  var card = E('div', 'card hbpromo');
  card.setAttribute('data-promo', t.id);
  add(card, E('span', 'lvl star', '★ 作战手册'));
  add(card, E('h3', null, t.title));
  add(card, E('p', 'pos', t.scene || ''));
  var b = E('button', 'btn sm', '打开这份手册 →');
  b.setAttribute('type', 'button');
  b.addEventListener('click', function (ev) { stop(ev); navTo('#/handbook/' + t.id); });
  add(card, b);
  return card;
}

// 搜索命中手册时，把手册卡置顶（与工具卡并列，最多 3 条）
function searchPlanCards() {
  var q = String(S.q || '').trim();
  if (!q) return null;
  var low = q.toLowerCase();
  var hits = [];
  HB.forEach(function (t) {
    var hay = [t.title, t.scene, t.summary, t.deliverable].filter(Boolean).join(' ').toLowerCase();
    if (hay.indexOf(low) >= 0) hits.push(t);
  });
  if (!hits.length) return null;
  var wrap = E('div', 'planhits');
  var hd = E('div', 'phhead');
  add(hd, E('span', 'phk', '手册命中'));
  add(hd, E('span', 'phn', hits.length + ' 条'));
  add(wrap, hd);
  hits.slice(0, 3).forEach(function (t) {
    var b = E('button', 'planhit');
    b.setAttribute('type', 'button');
    b.setAttribute('data-plan', t.id);
    add(b, E('span', 'phem', t.group === 'life' ? '◎' : '▸'));
    add(b, E('span', 'pht', t.title));
    add(b, E('span', 'phs', (t.steps || []).length + ' 步 · ' + (t.totalTime || '')));
    b.addEventListener('click', function (ev) { stop(ev); navTo('#/handbook/' + t.id); });
    add(wrap, b);
  });
  if (hits.length > 3) add(wrap, E('p', 'phmore', '另有 ' + (hits.length - 3) + ' 条手册匹配，点左栏「作战手册 / 生活手册」看全部'));
  return wrap;
}

// 从卡片反查点进来时，滚到那一步并高亮 3 秒
function focusStep(stepNo) {
  if (typeof setTimeout !== 'function') return;
  setTimeout(function () {
    var pad = document.getElementById('hbpad');
    if (!pad || !pad.querySelectorAll) return;
    var nodes = pad.querySelectorAll('.tstep');
    var target = null, want = String(Number(stepNo) - 1);
    for (var i = 0; i < nodes.length; i++) {
      if (nodes[i].getAttribute('data-step') === want) target = nodes[i];
    }
    if (!target) return;
    if (target.scrollIntoView) { try { target.scrollIntoView({ block: 'center' }); } catch (e) {} }
    target.className = String(target.className || '') + ' flash';
    setTimeout(function () {
      target.className = String(target.className || '').replace(/\s*flash/, '');
    }, 3000);
  }, 180);
}

// ---------- 突发状况：3 条手册涉及的工具，全部推到网格最前 ----------
var _TROUBLE_IDS = null;
function troubleToolIds() {
  if (_TROUBLE_IDS) return _TROUBLE_IDS;
  var seen = {}, out = [];
  TROUBLE.forEach(function (t) {
    taskToolIds(t).forEach(function (id) { if (!seen[id]) { seen[id] = 1; out.push(id); } });
  });
  _TROUBLE_IDS = out;
  return out;
}
function troubleBlock() {
  if (!S.trouble || !TROUBLE.length) return null;
  var box = E('section', 'trouble');
  var hd = E('div', 'trhead');
  add(hd, E('span', 'trk', '出问题先看这几条'));
  add(hd, E('span', 'trn', TROUBLE.length + ' 条 · 每步带兜底'));
  add(box, hd);
  var list = E('div', 'trlist');
  var em = ['📶', '📦', '🪪'];
  TROUBLE.forEach(function (t, i) {
    var b = E('button', 'trcard');
    b.setAttribute('type', 'button');
    b.setAttribute('data-plan', t.id);
    add(b, E('span', 'trem', em[i % em.length]));
    var mid = E('span', 'trmid');
    add(mid, E('b', null, t.title));
    add(mid, E('span', 'trs', t.summary || t.scene || ''));
    add(b, mid);
    add(b, E('span', 'trgo', '看流程 →'));
    b.addEventListener('click', function (ev) { stop(ev); navTo('#/handbook/' + t.id); });
    add(list, b);
  });
  add(box, list);
  return box;
}

// ---------- 一件事（t54）：任务层、#/tasks、#/free ----------
var TASKS = (DATA && DATA.tasks) || (PLANS && PLANS.tasks) || [];
var KIND_ORDER = ['文档', '图片', '音视频', '学习', '生活', '证件'];
var KIND_EM = { '文档': '📄', '图片': '🖼', '音视频': '🎬', '学习': '📚', '生活': '🧺', '证件': '🪪' };
var HOT_TASKS = ['证件照', 'PDF 转 Word', '思维导图', '开题报告', '录屏', '抠图', '图片压缩', '二维码', '简历', 'GPA', '转码', '请假', '电脑卡', '投屏', '透视表', '五险一金'];
var TASKBYTOOL = null;
var FREE_GROUPS = [
  { id: 'always', name: '一直免费', vals: ['永久免费', '开源免费'], note: '不用认证、不限期数，装完就能用；先从这里挑。' },
  { id: 'student', name: '学生认证后免费', vals: ['学生认证免费'], note: '用学校邮箱或学生证认证一次，之后按教育版用。' },
  { id: 'quota', name: '免费额度够用', vals: ['免费额度', '免费 + 订阅'], note: '日常够用，量大或要高级功能才付费；先试，不够再换。' },
  { id: 'school', name: '学校买单', vals: ['学校采购'], note: '学校买了就能用，个人不掏钱；问教务处、图书馆或导师。' }
];

function taskIndexOf() {
  if (TASKBYTOOL) return TASKBYTOOL;
  var m = {};
  TASKS.forEach(function (t) {
    (t.toolIds || []).forEach(function (id) { if (!m[id]) m[id] = []; m[id].push(t); });
  });
  TASKBYTOOL = m;
  return m;
}
function tasksOfTool(id) { return taskIndexOf()[id] || []; }
function taskHay(t) {
  var names = (t.toolIds || []).map(function (id) { return BYID[id] ? BYID[id].name : ''; });
  return [t.title, (t.kw || []).join(' '), t.steps, names.join(' ')].join(' ').toLowerCase();
}
function taskMatches(t, q) {
  var k = norm(q);
  if (!k) return true;
  return norm(taskHay(t)).indexOf(k) >= 0;
}
function taskCard(t) {
  var card = E('div', 'tcard');
  card.setAttribute('data-task', t.id);
  var hd = E('div', 'tchd');
  add(hd, E('span', 'tct', t.title));
  add(hd, E('span', 'tck', t.kind));
  add(card, hd);
  var step = E('p', 'tcs');
  add(step, E('span', 'tsk', '怎么做：'));
  add(step, document.createTextNode(t.steps || ''));
  add(card, step);
  var tools = E('div', 'tctools');
  (t.toolIds || []).forEach(function (id) {
    var it = BYID[id];
    if (!it) return;
    var b = E('button', 'tchip', it.name);
    b.setAttribute('type', 'button');
    b.setAttribute('data-tool', id);
    b.addEventListener('click', function (ev) { stop(ev); openDrawer(id); });
    add(tools, b);
  });
  add(card, tools);
  return card;
}

// 工具卡上的反查：这件工具能办哪几件事
function canLine(it) {
  var arr = tasksOfTool(it.id);
  if (!arr.length) return null;
  var wrap = E('p', 'can');
  add(wrap, E('span', 'k', '能做：'));
  arr.slice(0, 2).forEach(function (t, i) {
    if (i) add(wrap, document.createTextNode('、'));
    add(wrap, document.createTextNode(t.title));
  });
  if (arr.length > 2) add(wrap, E('span', 'more', ' 等 ' + arr.length + ' 件'));
  return wrap;
}

// t84：把「这件工具被哪些小事引用」并进搜索 haystack（只用于匹配，不参与卡片展示）
var TASKWORDS = null;
function toolTaskWords(id) {
  if (!TASKWORDS) {
    TASKWORDS = {};
    TASKS.forEach(function (t) {
      var w = String(t.title || '') + ' ' + (t.kw || []).join(' ');
      (t.toolIds || []).forEach(function (tid) {
        TASKWORDS[tid] = (TASKWORDS[tid] || '') + ' ' + w;
      });
    });
  }
  return TASKWORDS[id] || '';
}
// 命中的是哪条小事的标题（按标题 + kw 判），用于卡片上「因『xxx』命中」
function taskHitTitle(id, q) {
  var k = norm(q);
  if (!k) return '';
  var arr = tasksOfTool(id);
  for (var i = 0; i < arr.length; i++) {
    var w = String(arr[i].title || '') + ' ' + (arr[i].kw || []).join(' ');
    if (norm(w).indexOf(k) >= 0) return arr[i].title;
  }
  return '';
}
function taskWhyLine(it) {
  var q = String(S.q || '').trim();
  if (!q) return null;
  if (norm(hayBase(it)).indexOf(norm(q)) >= 0) return null;   // 原字段已经命中，不用解释
  var t = taskHitTitle(it.id, q);
  if (!t) return null;
  var p = E('p', 'whyhit');
  add(p, document.createTextNode('因小事「' + t + '」命中'));
  return p;
}

// t83：主搜索全局化——小事与流程一起数，给一条能跳过去的提示条
function countTaskHits(q) { return TASKS.filter(function (t) { return taskMatches(t, q); }).length; }
function countProcHits(q) { return PROC_ITEMS.filter(function (p) { return procMatches(p, q); }).length; }
function globalHitBar() {
  var q = String(S.q || '').trim();
  if (!q) return null;
  var tn = countTaskHits(q), pn = countProcHits(q);
  if (!tn && !pn) return null;
  var uq = enc(q);
  var bar = E('div', 'gbar');
  bar.setAttribute('role', 'note');
  add(bar, E('span', 'gk', '另有'));
  if (tn) {
    var b1 = E('button', 'glink', '小事 ' + tn + ' 条');
    b1.setAttribute('type', 'button');
    b1.addEventListener('click', function (ev) { stop(ev); S.tq = q; navTo('#/tasks?q=' + uq); });
    add(bar, b1);
  }
  if (tn && pn) add(bar, E('span', 'gsep', '·'));
  if (pn) {
    var b2 = E('button', 'glink', '流程 ' + pn + ' 条');
    b2.setAttribute('type', 'button');
    b2.addEventListener('click', function (ev) { stop(ev); S_PROC.q = q; navTo('#/process?q=' + uq); });
    add(bar, b2);
  }
  add(bar, E('span', 'gtail', '匹配「' + q + '」'));
  var go = E('button', 'ggo', '查看 →');
  go.setAttribute('type', 'button');
  go.addEventListener('click', function (ev) {
    stop(ev);
    if (tn) { S.tq = q; navTo('#/tasks?q=' + uq); }
    else { S_PROC.q = q; navTo('#/process?q=' + uq); }
  });
  add(bar, go);
  return bar;
}

// 全局搜索命中任务时，把任务卡置顶（最多 3 条）
function searchTaskCards() {
  var q = String(S.q || '').trim();
  if (!q || !TASKS.length) return null;
  var hits = TASKS.filter(function (t) { return taskMatches(t, q); });
  if (!hits.length) return null;
  var wrap = E('div', 'taskhits');
  var hd = E('div', 'thhead');
  add(hd, E('span', 'thk', '这件事怎么做'));
  add(hd, E('span', 'thn', hits.length + ' 件'));
  var go = E('button', 'thall', '全部 ' + TASKS.length + ' 件 →');
  go.setAttribute('type', 'button');
  go.addEventListener('click', function (ev) { stop(ev); S.tq = q; navTo('#/tasks?q=' + enc(q)); });
  add(hd, go);
  add(wrap, hd);
  var list = E('div', 'thlist');
  hits.slice(0, 3).forEach(function (t) { add(list, taskCard(t)); });
  add(wrap, list);
  return wrap;
}

function renderTaskList() {
  var pad = document.getElementById('taskpad');
  if (!pad) return;
  clear(pad);
  var head = E('header', 'pagehead');
  add(head, E('p', 'kicker', '一件事 · ' + TASKS.length + ' 条 · 六类'));
  add(head, E('h1', null, '想做一件小事，先看这一句'));
  add(head, E('p', 'lede', '不按工具分类，按你想干的事分类：每件给一句话做法和该点哪件工具。点工具名直接看它的卡片；点左栏「免费清单」看哪些不花钱。'));
  add(pad, head);
  var bar = E('div', 'taskbar');
  var lab = E('label', 'tsearch');
  var inp = E('input');
  inp.setAttribute('type', 'search');
  inp.setAttribute('id', 'tq');
  inp.setAttribute('placeholder', '搜这件事：证件照 / PDF 转 Word / 录屏');
  inp.setAttribute('aria-label', '搜索一件事');
  inp.value = S.tq || '';
  inp.addEventListener('input', function () { S.tq = inp.value; drawTaskGroups(); });
  add(lab, inp);
  add(bar, lab);
  var cnt = E('span', 'tcount');
  cnt.setAttribute('id', 'tcount');
  add(bar, cnt);
  add(pad, bar);
  var hot = E('div', 'hotchips');
  add(hot, E('span', 'hotk', '热门'));
  HOT_TASKS.forEach(function (w) {
    var b = E('button', 'hotchip', w);
    b.setAttribute('type', 'button');
    b.addEventListener('click', function (ev) {
      stop(ev);
      S.tq = w;
      var i2 = document.getElementById('tq');
      if (i2) i2.value = w;
      drawTaskGroups();
    });
    add(hot, b);
  });
  add(pad, hot);
  var host = E('div', 'taskgroups');
  host.setAttribute('id', 'taskgroups');
  add(pad, host);
  drawTaskGroups();
  var foot = E('div', 'taskfoot');
  var pb = E('button', 'btn sm', '办事流程 ' + PROC_ITEMS.length + ' 条 →');
  pb.setAttribute('type', 'button');
  pb.addEventListener('click', function () { navTo('#/process'); });
  add(foot, pb);
  var fb = E('button', 'btn sm ghost', '一分钱不花 →');
  fb.setAttribute('type', 'button');
  fb.addEventListener('click', function () { navTo('#/free'); });
  add(foot, fb);
  add(pad, foot);
}
function drawTaskGroups() {
  var host = document.getElementById('taskgroups');
  if (!host) return;
  clear(host);
  var q = S.tq || '';
  var shown = 0;
  KIND_ORDER.forEach(function (k) {
    var list = TASKS.filter(function (t) { return t.kind === k && taskMatches(t, q); });
    if (!list.length) return;
    shown += list.length;
    var sec = E('section', 'taskgroup');
    sec.setAttribute('data-kind', k);
    var h = E('h2');
    add(h, E('span', 'kgem', KIND_EM[k] || '·'));
    add(h, E('span', null, k));
    add(h, E('span', 'kgn', list.length + ' 件'));
    add(sec, h);
    var grid = E('div', 'tgrid');
    list.forEach(function (t) { add(grid, taskCard(t)); });
    add(sec, grid);
    add(host, sec);
  });
  var c = document.getElementById('tcount');
  if (c) c.textContent = q ? ('命中 ' + shown + ' / ' + TASKS.length + ' 件') : (TASKS.length + ' 件 · 六类');
  if (!shown) {
    var e = E('div', 'tempty');
    add(e, E('b', null, '没找到这件事'));
    add(e, E('p', null, '换个更短的说法：只写「PDF」「证件」「录音」，或点上面热门的词。'));
    add(host, e);
  }
}

// ---------- 办事流程（t79）：五组手风琴 ----------
var PROC_EM = {};
PROC_GROUPS.forEach(function (g) { PROC_EM[g.id] = g.icon || '·'; });
var S_PROC = { q: '', open: {} };
if (PROC_GROUPS.length) S_PROC.open[PROC_GROUPS[0].id] = true;

function procHay(p) {
  return [p.title, (p.kw || []).join(' '), p.when, p.who, p.where, (p.what || []).join(' '), (p.pitfalls || []).join(' ')]
    .filter(Boolean).join(' ').toLowerCase();
}
function procMatches(p, q) {
  var k = norm(q);
  if (!k) return true;
  return norm(procHay(p)).indexOf(k) >= 0;
}
function confBadge(c) {
  // high 不显示徽标（条款明确，无需提醒）；medium / low 只写口径提醒，不写「可信度」三个字
  var map = { medium: ['以本校为准', '多数学校适用，细节以本校通知为准'], low: ['各校口径差别大', '各校差别大，先问清时间窗、材料和办理人'] };
  if (!map[c]) return null;
  var b = E('span', 'pconf ' + c, map[c][0]);
  b.setAttribute('title', map[c][1]);
  return b;
}
function procCard(p) {
  var card = E('article', 'pcard');
  card.setAttribute('data-proc', p.id);
  card.setAttribute('id', 'proc-' + p.id);
  var hd = E('header', 'pchd');
  add(hd, E('h3', null, p.title));
  var _cb = confBadge(p.confidence);
  if (_cb) add(hd, _cb);
  add(card, hd);
  var wh = E('p', 'pwhen');
  add(wh, E('b', null, '什么时候办：'));
  add(wh, document.createTextNode(p.when || ''));
  add(card, wh);
  var four = E('dl', 'pfour');
  function row(k, v, cls) {
    var d = E('div', 'pf');
    add(d, E('dt', null, k));
    var dd = E('dd');
    if (Array.isArray(v)) {
      var ul = E('ul', cls || null);
      v.forEach(function (x) { add(ul, E('li', null, x)); });
      add(dd, ul);
    } else { add(dd, document.createTextNode(v || '')); }
    add(d, dd);
    add(four, d);
  }
  row('找谁办', p.who);
  row('在哪办', p.where);
  row('带什么', p.what || []);
  row('别踩坑', p.pitfalls || [], 'pwarn');
  add(card, four);
  return card;
}
function drawProcGroups() {
  var host = document.getElementById('procgroups');
  if (!host) return;
  clear(host);
  var q = S_PROC.q || '';
  var shown = 0;
  PROC_GROUPS.forEach(function (g) {
    var list = PROC_ITEMS.filter(function (p) { return p.group === g.id && procMatches(p, q); });
    if (q && !list.length) return;
    shown += list.length;
    var open = q ? true : !!S_PROC.open[g.id];
    var sec = E('section', 'procgroup');
    sec.setAttribute('data-group', g.id);
    sec.setAttribute('data-open', open ? '1' : '0');
    var head = E('button', 'pghead');
    head.setAttribute('type', 'button');
    head.setAttribute('aria-expanded', open ? 'true' : 'false');
    add(head, E('span', 'pgem', PROC_EM[g.id]));
    add(head, E('span', 'pgn', g.name));
    add(head, E('span', 'pgt', g.intro || ''));
    add(head, E('span', 'pgc', list.length + ' 条'));
    add(head, E('span', 'pgvp', '▸'));
    head.addEventListener('click', function () {
      if (q) return;
      S_PROC.open[g.id] = !S_PROC.open[g.id];
      drawProcGroups();
    });
    add(sec, head);
    var body = E('div', 'pgbody');
    if (!open) body.setAttribute('hidden', '');
    var grid = E('div', 'pgrid');
    list.forEach(function (p) { add(grid, procCard(p)); });
    add(body, grid);
    add(sec, body);
    add(host, sec);
  });
  var c = document.getElementById('pcount');
  if (c) c.textContent = q ? ('命中 ' + shown + ' / ' + PROC_ITEMS.length + ' 条') : (PROC_ITEMS.length + ' 条 · ' + PROC_GROUPS.length + ' 组');
  if (!shown) {
    var e = E('div', 'tempty');
    add(e, E('b', null, '没找到这条流程'));
    add(e, E('p', null, '换个更短的说法：只写「选课」「助学贷款」「档案」，或清空搜索框。'));
    add(host, e);
  }
}
function renderProcessList(focus) {
  var pad = document.getElementById('procpad');
  if (!pad) return;
  clear(pad);
  if (focus && PROCID[focus]) S_PROC.open[PROCID[focus].group] = true;
  var head = E('header', 'pagehead');
  add(head, E('p', 'kicker', '办事流程 · ' + PROC_ITEMS.length + ' 条 · ' + PROC_GROUPS.length + ' 组'));
  add(head, E('h1', null, String(PROC.pageTitle || '校园办事流程')));
  add(head, E('p', 'lede', String(PROC.pageIntro || '')));
  add(pad, head);
  var nl = E('ul', 'pnotice');
  (PROC.noticeLines || []).forEach(function (x) { add(nl, E('li', null, x)); });
  if ((PROC.noticeLines || []).length) add(pad, nl);
  var bar = E('div', 'pbar');
  var lab = E('label', 'psearch');
  var inp = E('input');
  inp.setAttribute('type', 'search');
  inp.setAttribute('id', 'pq');
  inp.setAttribute('placeholder', PROC.searchPlaceholder || '搜一条流程：选课 / 助学贷款 / 三方协议');
  inp.setAttribute('aria-label', '搜索办事流程');
  inp.value = S_PROC.q || '';
  inp.addEventListener('input', function () { S_PROC.q = inp.value; drawProcGroups(); });
  add(lab, inp);
  add(bar, lab);
  var cnt = E('span', 'pcount');
  cnt.setAttribute('id', 'pcount');
  add(bar, cnt);
  add(pad, bar);
  var host = E('div', 'procgroups');
  host.setAttribute('id', 'procgroups');
  add(pad, host);
  drawProcGroups();
  var foot = E('div', 'taskfoot');
  var tb = E('button', 'btn sm', '回到一件事清单');
  tb.setAttribute('type', 'button');
  tb.addEventListener('click', function () { navTo('#/tasks'); });
  add(foot, tb);
  var fb = E('button', 'btn sm', '一分钱不花 →');
  fb.setAttribute('type', 'button');
  fb.addEventListener('click', function () { navTo('#/free'); });
  add(foot, fb);
  add(pad, foot);
  add(pad, E('p', 'fine', PROC.disclaimer || ''));
  if (focus && PROCID[focus]) {
    var card = document.getElementById('proc-' + focus);
    if (card) {
      card.setAttribute('data-hl', '1');
      try { if (card.scrollIntoView) card.scrollIntoView({ block: 'center' }); } catch (e) {}
    }
  }
}
function searchProcCards() {
  var q = String(S.q || '').trim();
  if (!q || !PROC_ITEMS.length) return null;
  var hits = PROC_ITEMS.filter(function (p) { return procMatches(p, q); }).slice(0, 4);
  if (!hits.length) return null;
  var box = E('div', 'prochits');
  var hd = E('div', 'phhead');
  add(hd, E('span', 'phk', '流程'));
  add(hd, E('b', null, '命中 ' + hits.length + ' 条校园流程'));
  add(box, hd);
  var ul = E('ul', 'phlist');
  hits.forEach(function (p) {
    var li = E('li');
    var b = E('button', 'phrow');
    b.setAttribute('type', 'button');
    add(b, E('span', 'pht', p.title));
    add(b, E('span', 'phd', p.when || ''));
    b.addEventListener('click', function (ev) { stop(ev); navTo('#/process/' + p.id); });
    add(li, b);
    add(ul, li);
  });
  add(box, ul);
  var all = E('button', 'linkish', '看全部 ' + PROC_ITEMS.length + ' 条流程 →');
  all.setAttribute('type', 'button');
  all.addEventListener('click', function (ev) { stop(ev); S_PROC.q = q; navTo('#/process?q=' + enc(q)); });
  add(box, all);
  return box;
}
function procUsed(it) {
  var used = (LINKS.proc && LINKS.proc[it.id]) || null;
  if (!used || !used.length) return null;
  var wrap = E('div', 'usedin');
  var btn = E('button', 'ulink', '也出现在 ' + used.length + ' 条流程');
  btn.setAttribute('type', 'button');
  btn.setAttribute('aria-expanded', 'false');
  var list = E('div', 'ulist');
  list.setAttribute('hidden', '');
  used.slice(0, 4).forEach(function (e) {
    var row = E('button', 'urow');
    row.setAttribute('type', 'button');
    add(row, E('span', 'ut', e.title));
    add(row, E('span', 'ud', '流程'));
    row.addEventListener('click', function (ev) { stop(ev); navTo('#/process/' + e.id); });
    add(list, row);
  });
  if (used.length > 4) add(list, E('span', 'umore', '另有 ' + (used.length - 4) + ' 条未列出'));
  btn.addEventListener('click', function (ev) {
    stop(ev);
    if (list.getAttribute('hidden') !== null) { list.removeAttribute('hidden'); btn.setAttribute('aria-expanded', 'true'); }
    else { list.setAttribute('hidden', ''); btn.setAttribute('aria-expanded', 'false'); }
  });
  add(wrap, btn);
  add(wrap, list);
  return wrap;
}

// ---------- 免费体系（t60）：六 tab ----------
var FR = (DATA && DATA.free) || null;
var F_SCH = [], F_LIC = [], F_ALT = [], F_PIT = [], F_WARN = [], F_HOW = { steps: [], caveats: [], note: '', ask: '' }, MJF = [];
(function () {
  if (!FR) return;
  F_SCH = (FR.schools || []).map(function (a) { return { id: a[0], kind: a[1], school: a[2], entry: a[3], offer: a[4] || [], auth: a[5], limits: a[6], url: a[7], status: a[8] }; });
  F_LIC = (FR.lic || []).map(function (a) { return { id: a[0], name: a[1], refs: a[2] || [], applies: a[3], how: a[4], scope: a[5], limits: a[6], status: a[7], url: a[8] }; });
  F_ALT = (FR.alt || []).map(function (a) { return { id: a[0], need: a[1], paid: a[2], why: a[3], freeAlt: a[4] || [], toolIds: a[5] || [], freeKind: a[6], difficulty: a[7] }; });
  F_PIT = (FR.pit || []).map(function (a) { return { id: a[0], title: a[1], what: a[2], how: a[3], tip: a[4] }; });
  F_WARN = (FR.warn || []).map(function (a) { return { id: a[0], title: a[1], harm: a[2], why: a[3], instead: a[4] }; });
  var H = FR.how || [];
  F_HOW = { steps: H[0] || [], caveats: H[1] || [], note: H[2] || '', ask: H[3] || '' };
  MJF = ((DATA && DATA.mf) || []).map(function (a) {
    return { id: a[0], name: a[1], lines: (a[2] || []).map(function (l) { return { costly: l[0], freePath: l[1], refs: l[2] || [], tip: l[3] }; }) };
  });
})();
var DOM_NAME = { office: '办公套件', ref: '文献与引用', stat: '统计与数据分析', sci: '科学计算', mol: '分子与化学绘图', circuit: '电路仿真', cad: '三维与工程制图', design: '平面与设计', video: '视频剪辑', audio: '音频处理', screen: '录屏与截图', pdf: 'PDF 处理', notes: '笔记与知识库', map: '地图与 GIS', cloud: '云盘与同步', survey: '问卷与调研', exam: '考试与刷题', slide: '演示与图表', sub: '字幕与翻译', ide: '编程与 IDE', db: '数据库与数据', math: '数学与公式', check: '查重与校对', ocr: 'OCR 与扫描', conv: '格式转换', remote: '远程与协作', font: '字体与素材', asset: '素材与图标' };
var DOM_ORDER = Object.keys(DOM_NAME);
var FTABS = [
  { id: 'school', name: '学校正版', n: 0 },
  { id: 'edu', name: '学生认证与教育版', n: 0 },
  { id: 'alt', name: '开源替代', n: 0 },
  { id: 'pit', name: '免费档的坑', n: 0 },
  { id: 'avoid', name: '不要碰的', n: 0 },
  { id: 'list', name: '清单里哪些不用花钱', n: 0 }
];
function freeTabIds() { return FTABS.map(function (t) { return t.id; }); }
function freeTabN(id) {
  if (id === 'school') return F_SCH.length;
  if (id === 'edu') return F_LIC.length;
  if (id === 'alt') return F_ALT.length;
  if (id === 'pit') return F_PIT.length;
  if (id === 'avoid') return F_WARN.length;
  return ITEMS.length;
}
function altGroupKey(id) { var s = String(id || ''); var i = s.indexOf('-'); return i < 0 ? s : s.slice(0, i); }
function altGroups() {
  var g = {};
  F_ALT.forEach(function (a) { var k = altGroupKey(a.id); if (!g[k]) g[k] = []; g[k].push(a); });
  return g;
}
function frow(host, k, v) {
  var d = E('div', 'fkv');
  add(d, E('span', 'fk', k));
  add(d, E('span', 'fv', v || '—'));
  add(host, d);
}
function extLink(host, url) {
  if (!url) return;
  var a = E('a', 'flink', '打开入口');
  a.setAttribute('href', url);
  a.setAttribute('target', '_blank');
  a.setAttribute('rel', 'noopener');
  add(host, a);
}
function refChip(r) {
  var s = String(r || '');
  var k = s.indexOf(':');
  var pfx = k < 0 ? '' : s.slice(0, k);
  var id = k < 0 ? s : s.slice(k + 1);
  var label;
  if (pfx === 'campus-soft') {
    var sc = F_SCH.filter(function (x) { return x.id === id; })[0];
    label = '看 ' + (sc ? sc.school : id);
  } else {
    label = '看 15.3 的「' + (DOM_NAME[altGroupKey(id)] || id) + '」';
  }
  var b = E('button', 'refchip', label);
  b.setAttribute('type', 'button');
  b.setAttribute('data-ref', s);
  b.addEventListener('click', function (ev) {
    stop(ev);
    var target = pfx === 'campus-soft' ? '#/free/school/' + id : '#/free/alt/' + id;
    try { if (location.hash === target) { renderFreeList(pfx === 'campus-soft' ? 'school' : 'alt', id); return; } } catch (e) {}
    navTo(target);
  });
  return b;
}
function drawSchool(host, focus) {
  var box = E('section', 'fgroup');
  add(box, E('h2', null, '怎么找学校买的软件'));
  if (F_HOW.steps.length) {
    var ol = E('ol', 'fsteps');
    F_HOW.steps.forEach(function (s) { add(ol, E('li', null, s)); });
    add(box, ol);
  }
  add(host, box);
  var sec = E('section', 'fgroup');
  var h = E('h2');
  add(h, E('span', null, '13 所可查学校的入口'));
  add(h, E('span', 'kgn', F_SCH.length + ' 所'));
  add(sec, h);
  add(sec, E('p', 'fnote', '入口路径与提供内容来自公开页面，点「打开入口」可以自己核对；条款以学校官网为准。'));
  var grid = E('div', 'fgrid');
  F_SCH.forEach(function (s) {
    var c = E('article', 'fcard' + (focus === s.id ? ' on' : ''));
    c.setAttribute('data-school', s.id);
    var ch = E('h3');
    add(ch, E('span', null, s.school));
    if (s.kind) add(ch, E('span', 'fkind', s.kind));
    add(c, ch);
    frow(c, '入口路径', s.entry);
    if (s.offer && s.offer.length) frow(c, '提供什么', s.offer.join('、'));
    frow(c, '怎么认证', s.auth);
    frow(c, '限制', s.limits);
    extLink(c, s.url);
    add(grid, c);
  });
  add(sec, grid);
  add(host, sec);
  if (F_HOW.caveats.length) {
    var cb = E('section', 'fgroup');
    add(cb, E('h2', null, '六条要先知道的'));
    var ul = E('ul', 'fnotes');
    F_HOW.caveats.forEach(function (s) { add(ul, E('li', null, s)); });
    add(cb, ul);
    if (F_HOW.note) add(cb, E('p', 'fine', F_HOW.note));
    add(host, cb);
  }
  if (F_HOW.ask) {
    var ab = E('section', 'fgroup soft');
    add(ab, E('h2', null, '不知道学校有没有，就照这句问'));
    add(ab, E('p', 'fask', F_HOW.ask));
    add(ab, E('p', 'fine', '顺带问清四件事：入口在哪、要什么身份验证、校外能不能用、毕业后还能不能用。'));
    add(host, ab);
  }
}
function drawEdu(host, focus) {
  var sec = E('section', 'fgroup');
  var h = E('h2');
  add(h, E('span', null, '29 项学生认证与教育版'));
  add(h, E('span', 'kgn', F_LIC.length + ' 项'));
  add(sec, h);
  add(sec, E('p', 'fnote', '标「条款有变」的先当不确定处理；标「待核实」的在核实前别按免费宣传用。'));
  var grid = E('div', 'fgrid');
  F_LIC.forEach(function (l) {
    var c = E('article', 'fcard' + (focus === l.id ? ' on' : ''));
    c.setAttribute('data-lic', l.id);
    var ch = E('h3');
    add(ch, E('span', null, l.name));
    if (l.status && l.status !== 'active') add(ch, E('span', 'fkind warn', l.status === 'changed' ? '条款有变' : '待核实'));
    add(c, ch);
    frow(c, '谁能用', l.applies);
    frow(c, '怎么拿', l.how);
    frow(c, '覆盖什么', l.scope);
    if (l.limits) frow(c, '限制', l.limits);
    extLink(c, l.url);
    add(grid, c);
  });
  add(sec, grid);
  add(host, sec);
}
function drawAlt(host, focus) {
  var sec = E('section', 'fgroup');
  var h = E('h2');
  add(h, E('span', null, '83 条开源替代'));
  add(h, E('span', 'kgn', F_ALT.length + ' 条 / 28 个领域'));
  add(sec, h);
  add(sec, E('p', 'fnote', '替代品只要在清单里有条目，名字后面就有「清单有」按钮，点开直接看那张卡片。'));
  var g = altGroups();
  var n = 0;
  DOM_ORDER.forEach(function (k) {
    if (!g[k]) return;
    n++;
    var grp = E('div', 'altgroup');
    grp.setAttribute('data-alt', k);
    var gh = E('h3');
    add(gh, E('span', 'altn', n + '. ' + (DOM_NAME[k] || k)));
    add(gh, E('span', 'kgn', g[k].length + ' 条'));
    add(grp, gh);
    g[k].forEach(function (a) {
      var row = E('div', 'altitem' + (focus === a.id ? ' on' : ''));
      row.setAttribute('data-altid', a.id);
      var top = E('div', 'altrow');
      add(top, E('span', 'altneed', a.need));
      add(top, E('span', 'altpaid', '本来：' + (a.paid || '—')));
      add(row, top);
      var fr = E('div', 'altfree');
      add(fr, E('span', 'altfl', '免费：'));
      (a.freeAlt || []).forEach(function (x, j) {
        var tid = (a.toolIds || [])[j];
        if (tid && BYID[tid]) {
          var b = E('button', 'altchip', x);
          b.setAttribute('type', 'button');
          b.setAttribute('data-tool', tid);
          b.addEventListener('click', function (ev) { stop(ev); openDrawer(tid); });
          add(fr, b);
        } else {
          add(fr, E('span', 'altplain', x));
        }
      });
      add(row, fr);
      var meta = E('div', 'altmeta');
      if (a.freeKind) add(meta, E('span', 'altkind', a.freeKind));
      if (a.difficulty) add(meta, E('span', 'altdiff', '上手 ' + a.difficulty));
      if (a.why) add(meta, E('span', 'altwhy', a.why));
      add(row, meta);
      add(grp, row);
    });
    add(sec, grp);
  });
  add(host, sec);
}
function drawPit(host) {
  var sec = E('section', 'fgroup');
  var h = E('h2');
  add(h, E('span', null, '免费档的九个坑'));
  add(h, E('span', 'kgn', F_PIT.length + ' 个'));
  add(sec, h);
  var grid = E('div', 'fgrid');
  F_PIT.forEach(function (p) {
    var c = E('article', 'fcard');
    c.setAttribute('data-pit', p.id);
    add(c, E('h3', null, p.title));
    frow(c, '怎么发生的', p.what);
    frow(c, '怎么办', p.how);
    if (p.tip) add(c, E('p', 'ftip', '记住：' + p.tip));
    add(grid, c);
  });
  add(sec, grid);
  add(host, sec);
}
function drawAvoid(host) {
  var sec = E('section', 'fgroup');
  var h = E('h2');
  add(h, E('span', null, '不要碰的五种「省钱」'));
  add(h, E('span', 'kgn', F_WARN.length + ' 种'));
  add(sec, h);
  var grid = E('div', 'fgrid');
  F_WARN.forEach(function (w) {
    var c = E('article', 'fcard warn');
    c.setAttribute('data-warn', w.id);
    add(c, E('h3', null, w.title));
    frow(c, '害处', w.harm);
    frow(c, '为什么有人做', w.why);
    frow(c, '改成', w.instead);
    add(grid, c);
  });
  add(sec, grid);
  add(host, sec);
}
function drawFreeGroups(host) {
  var shown = 0;
  FREE_GROUPS.forEach(function (g) {
    var list = ITEMS.filter(function (x) { return x.free && g.vals.indexOf(x.free.personal) >= 0; });
    if (!list.length) return;
    shown += list.length;
    list.sort(function (a, b) { return (a.level === '首选' ? 0 : a.level === '备选' ? 1 : 2) - (b.level === '首选' ? 0 : b.level === '备选' ? 1 : 2); });
    var sec = E('section', 'fgroup');
    sec.setAttribute('data-free', g.id);
    var h = E('h2');
    add(h, E('span', null, g.name));
    add(h, E('span', 'kgn', list.length + ' 件'));
    add(sec, h);
    add(sec, E('p', 'fnote', g.note));
    var ul = E('ul', 'flist');
    list.forEach(function (x) {
      var li = E('li');
      var b = E('button', 'flitem');
      b.setAttribute('type', 'button');
      b.setAttribute('data-tool', x.id);
      add(b, E('span', 'flv', LV_SYM[x.level] + ' ' + x.name));
      add(b, E('span', 'flp', x.positioning || ''));
      add(b, E('span', 'flf', st(x.free, 'personal')));
      b.addEventListener('click', function () { openDrawer(x.id); });
      add(li, b);
      add(ul, li);
    });
    add(sec, ul);
    add(host, sec);
  });
  add(host, E('p', 'fine', '共 ' + shown + ' 件落在四组里；免费口径与额度以官网为准，「学校采购」类需要先确认学校有没有买。'));
}
function drawMajorFree(host) {
  if (!MJF.length) return;
  var sec = E('section', 'mfsec');
  sec.setAttribute('id', 'mfsec');
  var h = E('h2');
  add(h, E('span', null, '各专业最费钱的三样'));
  add(h, E('span', 'kgn', MJF.length + ' 个专业'));
  add(sec, h);
  add(sec, E('p', 'fnote', '与第 12 章「按专业取舍」同源：每个专业挑三样最费钱的，给免费走法与一句提醒。右边的标签点一下就跳到对应的开源替代（15.3）或学校入口（15.1）。'));
  var grid = E('div', 'mfgrid');
  MJF.forEach(function (m) {
    var c = E('article', 'mfcard');
    c.setAttribute('data-mf', m.id);
    add(c, E('h3', null, m.name));
    m.lines.forEach(function (l) {
      var r = E('div', 'mfline');
      add(r, E('p', 'mfc', l.costly));
      add(r, E('p', 'mff', '免费走法：' + l.freePath));
      var meta = E('div', 'mfmeta');
      (l.refs || []).forEach(function (ref) { add(meta, refChip(ref)); });
      add(r, meta);
      if (l.tip) add(r, E('p', 'mft', l.tip));
      add(c, r);
    });
    add(grid, c);
  });
  add(sec, grid);
  add(host, sec);
}
function renderFreeList(tab, focus) {
  var pad = document.getElementById('freepad');
  if (!pad) return;
  clear(pad);
  var cur = has(freeTabIds(), tab) ? tab : 'school';
  var head = E('header', 'pagehead');
  add(head, E('p', 'kicker', '免费 · 六 tab'));
  add(head, E('h1', null, '一分钱不花：先查学校，再找开源'));
  add(head, E('p', 'lede', '顺序是固定的：① 学校有没有买正版（13 所可查学校 + 通用找法 + 问询话术）→ ② 学生认证能不能白拿（29 项教育版）→ ③ 有没有开源替代（83 条，28 个领域）→ ④ 免费档有哪些坑（9 条）→ ⑤ 哪些「省钱」绝对不能碰（5 种）。最后一张 tab 是清单里 120 件工具按免费口径分好的四组。具体额度与条款以官网为准。'));
  add(pad, head);
  var bar = E('div', 'ftabs');
  bar.setAttribute('role', 'tablist');
  FTABS.forEach(function (t) {
    var b = E('button', 'ftab' + (t.id === cur ? ' on' : ''));
    b.setAttribute('type', 'button');
    b.setAttribute('role', 'tab');
    b.setAttribute('data-freetab', t.id);
    b.setAttribute('aria-selected', t.id === cur ? 'true' : 'false');
    add(b, E('span', 'ftn', t.name));
    add(b, E('span', 'ftc', freeTabN(t.id)));
    b.addEventListener('click', function () { navTo('#/free/' + t.id); });
    add(bar, b);
  });
  add(pad, bar);
  var body = E('div', 'fbody');
  body.setAttribute('data-ftab', cur);
  add(pad, body);
  if (cur === 'school') drawSchool(body, focus);
  else if (cur === 'edu') drawEdu(body, focus);
  else if (cur === 'alt') drawAlt(body, focus);
  else if (cur === 'pit') drawPit(body);
  else if (cur === 'avoid') drawAvoid(body);
  else drawFreeGroups(body);
  drawMajorFree(pad);
  var foot = E('div', 'taskfoot');
  var nb = E('button', 'btn sm', '回到一件事清单');
  nb.setAttribute('type', 'button');
  nb.addEventListener('click', function () { navTo('#/tasks'); });
  add(foot, nb);
  var tl = E('button', 'btn sm ghost', '回到工具清单');
  tl.setAttribute('type', 'button');
  tl.addEventListener('click', function () { navTo('#/tools'); });
  add(foot, tl);
  add(pad, foot);
  add(pad, E('p', 'fine', '六块内容与 Markdown 第 15 章同源（' + F_SCH.length + ' 校 / ' + F_LIC.length + ' 项 / ' + F_ALT.length + ' 条 / ' + F_PIT.length + ' 个坑 / ' + F_WARN.length + ' 种别碰），外加第 12 章的专业区块；清单 ' + ITEMS.length + ' 件按免费口径分四组。学校入口、条款与额度都以官网为准。'));
}

// ---------- 左栏：两组入口 ----------
function renderSidePlans() {
  var host = document.getElementById('navplans');
  if (!host) return;
  clear(host);
  function group(title, n, href, hint) {
    var g = E('button', 'navgroup');
    g.setAttribute('type', 'button');
    add(g, E('span', 'gt', title));
    add(g, E('span', 'n', n));
    g.setAttribute('title', hint || title);
    g.addEventListener('click', function () { navTo(href); });
    add(host, g);
  }
  function link(id, label, href, em, extra) {
    var on = (ROUTE.view === 'handbook' && href.indexOf('#/handbook/' + id) === 0) || (ROUTE.view === 'majors' && href.indexOf('#/majors/' + id) === 0);
    var b = E('button', 'navlink sub' + (on ? ' on' : ''));
    b.setAttribute('type', 'button');
    b.setAttribute('data-side', id);
    add(b, E('span', 'em', em));
    add(b, E('span', 'lb', label));
    if (extra !== undefined && extra !== null && extra !== '') add(b, E('span', 'n', extra));
    b.addEventListener('click', function () { navTo(href); });
    add(host, b);
  }
  function secGroup(title, list, hint) {
    group(title, list.length, '#/handbook', hint);
    list.forEach(function (t) {
      var pc = progCount(t);
      link(t.id, t.title, '#/handbook/' + t.id, '▸', pc.done + '/' + pc.total);
    });
  }
  secGroup('作战手册', HBS, '12 条可执行的学习任务链');
  secGroup('生活手册', HBL, '生活琐事 9 条：报到、查重、二手书、寄快递、省钱，加 3 条突发状况');
  group('一件事', TASKS.length, '#/tasks', TASKS.length + ' 件小事：一句话做法 + 该点哪件');
  group('办事流程', PROC_ITEMS.length, '#/process', PROC_ITEMS.length + ' 条校园流程：什么时候办 / 找谁办 / 带什么 / 别踩哪个坑');
  group('免费体系', '六 tab', '#/free', '学校正版 ' + F_SCH.length + ' 所 / 教育版 ' + F_LIC.length + ' 项 / 开源替代 ' + F_ALT.length + ' 条 / ' + F_PIT.length + ' 个坑 / ' + F_WARN.length + ' 种别碰 / 清单 ' + ITEMS.length + ' 件分组');
  group('专业包', MJ.length, '#/majors', '12 个学科的必备工具组合');
  MJ.forEach(function (m) { link(m.id, m.name, '#/majors/' + m.id, '◆', (m.mustHave || []).length); });
}

// ---------- 手册列表 ----------
function ringNode(pct, done, total, big) {
  var r = E('div', 'ring' + (big ? ' big' : ''));
  r.setAttribute('style', '--p:' + pct);
  r.setAttribute('role', 'img');
  r.setAttribute('aria-label', '进度 ' + done + ' / ' + total + ' 步');
  var inner = E('div', 'rin');
  add(inner, E('b', null, done + '/' + total));
  if (big) add(inner, E('span', null, '步'));
  add(r, inner);
  return r;
}
function renderHandbookList() {
  var pad = document.getElementById('hbpad');
  if (!pad) return;
  clear(pad);
  var head = E('header', 'pagehead');
  add(head, E('p', 'kicker', '手册 · ' + HB.length + ' 条（学习 ' + HBS.length + ' + 生活 ' + HBL.length + '）'));
  var h1 = E('h1', null, '一件事，一条链，按顺序做');
  add(head, h1);
  add(head, E('p', 'lede', '每条都是真实会用到的顺序：先干什么、用什么工具、做到什么算过。点开任意一条，步骤可以勾，进度存在你自己的浏览器里。'));
  add(pad, head);

  var bar = E('div', 'pagebar');
  var stat = E('span', 'pstat');
  var totalSteps = 0, doneSteps = 0;
  HB.forEach(function (t) { var p = progCount(t); totalSteps += p.total; doneSteps += p.done; });
  stat.textContent = '共 ' + totalSteps + ' 步，已勾 ' + doneSteps + ' 步';
  add(bar, stat);
  var all = E('button', 'linkish', '回到工具清单');
  all.setAttribute('type', 'button');
  all.addEventListener('click', function () { navTo('#/tools'); });
  add(bar, all);
  add(pad, bar);

  function sec(title, sub, list) {
    var box = E('section', 'hbsec');
    var hd = E('div', 'hbshead');
    add(hd, E('h2', null, title));
    add(hd, E('span', 'sub', sub));
    add(box, hd);
    var grid = E('div', 'hbgrid');
    list.forEach(function (t, i) {
      var p = progCount(t);
      var toolIds = taskToolIds(t);
      var c = E('article', 'hbcard');
      c.setAttribute('data-task', t.id);
      c.setAttribute('tabindex', '0');
      var top = E('div', 'hbtop');
      add(top, E('span', 'hbno', String(i + 1)));
      add(top, E('span', 'hbtime', t.totalTime));
      add(top, ringNode(p.pct, p.done, p.total, false));
      add(c, top);
      add(c, E('h3', null, t.title));
      add(c, E('p', 'hbscene', t.scene));
      var meta = E('div', 'hbmeta');
      add(meta, E('span', 'mtag', (t.steps || []).length + ' 步'));
      add(meta, E('span', 'mtag', toolIds.length + ' 件工具'));
      add(meta, E('span', 'mtag', '产物：' + (t.deliverable || '—')));
      add(c, meta);
      c.addEventListener('click', function () { navTo('#/handbook/' + t.id); });
      c.addEventListener('keydown', function (ev) { if (ev && ev.key === 'Enter') navTo('#/handbook/' + t.id); });
      add(grid, c);
    });
    add(box, grid);
    add(pad, box);
  }
  sec('作战手册 · ' + HBS.length + ' 条', '先干什么、用什么工具、做到什么算过', HBS);
  sec('生活手册 · ' + HBL.length + ' 条', '第一次自己过日子要办的事，一件不缺；出问题看最后 ' + TROUBLE.length + ' 条', HBL);
}

// ---------- 手册详情 ----------
function toolChip(id, label) {
  var it = BYID[id];
  if (!it) {
    var dead = E('span', 'chiplink dead', label || id);
    return dead;
  }
  var b = E('button', 'chiplink', label || it.name);
  b.setAttribute('type', 'button');
  b.setAttribute('data-tool', id);
  b.addEventListener('click', function (ev) { stop(ev); openDrawer(id); });
  return b;
}
function taskMarkdown(t) {
  var p = readProg(t.id);
  var out = [];
  out.push('# ' + t.title);
  out.push('');
  out.push('- 场景：' + t.scene);
  out.push('- 总时长：' + t.totalTime);
  out.push('- 交付物：' + t.deliverable);
  out.push('- 进度：' + p.steps.length + ' / ' + (t.steps || []).length + ' 步');
  out.push('');
  out.push('## 步骤');
  (t.steps || []).forEach(function (s, i) {
    var done = p.steps.indexOf(i) >= 0;
    out.push('');
    out.push('### ' + (done ? '[x]' : '[ ]') + ' ' + s.day + ' · ' + s.do);
    var names = (s.toolIds || []).map(function (id) {
      var it = BYID[id];
      return it ? it.name + (it.url ? '（' + it.url + '）' : '') : id;
    });
    if (names.length) out.push('- 工具：' + names.join('、'));
    if (s.how) out.push('- 怎么做：' + s.how);
    if (s.check) out.push('- 做到什么算过：' + s.check);
  });
  if (t.prompt) { out.push(''); out.push('## 提示词'); out.push(''); out.push('~~~text'); out.push(t.prompt); out.push('~~~'); }
  if ((t.stuck || []).length) { out.push(''); out.push('## 卡住怎么办'); t.stuck.forEach(function (x) { out.push('- ' + x); }); }
  if ((t.accept || []).length) {
    out.push(''); out.push('## 验收清单');
    t.accept.forEach(function (x, i) { out.push('- [' + (p.accept.indexOf(i) >= 0 ? 'x' : ' ') + '] ' + x); });
  }
  if ((t.pitfalls || []).length) { out.push(''); out.push('## 坑'); t.pitfalls.forEach(function (x) { out.push('- ' + x); }); }
  out.push('');
  out.push('> 来自《工具清单》网页版 · ' + (t.group === 'life' ? '生活手册' : '作战手册') + ' · 免费口径与价格以官网为准');
  return out.join('\n');
}
function exportPlanMd(t) {
  var md = taskMarkdown(t);
  try {
    var blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
    var url = window.URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.setAttribute('href', url);
    a.setAttribute('download', t.title + '-计划.md');
    document.body.appendChild(a);
    a.click();
    try { window.URL.revokeObjectURL(url); } catch (e2) {}
    toast('已导出 ' + t.title + '-计划.md');
  } catch (e) { toast('当前环境不支持下载，可用「复制 Markdown」'); }
  return md;
}
function renderTask(id) {
  var t = HBID[id];
  var pad = document.getElementById('hbpad');
  if (!t || !pad) { renderHandbookList(); return; }
  clear(pad);
  var p = readProg(t.id);
  var steps = t.steps || [];

  var crumb = E('nav', 'crumbs');
  crumb.setAttribute('aria-label', '位置');
  var back = E('button', 'linkish', t.group === 'life' ? '← 生活手册' : '← 作战手册');
  back.setAttribute('type', 'button');
  back.addEventListener('click', function () { navTo('#/handbook'); });
  add(crumb, back);
  add(crumb, E('span', 'sep', '/'));
  add(crumb, E('span', 'cur', t.title));
  add(pad, crumb);

  var head = E('header', 'taskhead');
  var left = E('div', 'thl');
  add(left, E('p', 'kicker', t.group === 'life' ? '生活手册' : '作战手册'));
  var h1 = E('h1', null, t.title);
  h1.setAttribute('id', 'tasktitle');
  add(left, h1);
  add(left, E('p', 'lede', t.scene));
  var facts = E('div', 'facts');
  [['总时长', t.totalTime], ['交付物', t.deliverable], ['用到的工具', taskToolIds(t).length + ' 件']].forEach(function (f) {
    var d = E('div', 'fact');
    add(d, E('span', 'fk', f[0]));
    add(d, E('span', 'fv', f[1]));
    add(facts, d);
  });
  add(left, facts);
  add(head, left);
  var pr = progCount(t);
  var right = E('div', 'thr');
  add(right, ringNode(pr.pct, pr.done, pr.total, true));
  var stt = E('p', 'pstate' + (pr.total && pr.done === pr.total ? ' done' : ''), pr.total && pr.done === pr.total ? '做完了。这份计划可以直接交。' : '已完成 ' + pr.done + ' / ' + pr.total + ' 步');
  add(right, stt);
  add(head, right);
  add(pad, head);

  // 时间线
  var tl = E('section', 'timeline');
  tl.setAttribute('aria-label', '步骤');
  steps.forEach(function (s, i) {
    var on = p.steps.indexOf(i) >= 0;
    var row = E('article', 'tstep' + (on ? ' done' : ''));
    row.setAttribute('data-step', String(i));
    var rail = E('div', 'rail');
    var cb = E('button', 'tick' + (on ? ' on' : ''), on ? '✓' : String(i + 1));
    cb.setAttribute('type', 'button');
    cb.setAttribute('role', 'checkbox');
    cb.setAttribute('aria-checked', on ? 'true' : 'false');
    cb.setAttribute('aria-label', (on ? '取消完成：' : '标记完成：') + s.day);
    cb.addEventListener('click', function () { toggleStep(t.id, i); });
    add(rail, cb);
    add(row, rail);
    var body = E('div', 'tbody');
    var top = E('div', 'ttop');
    add(top, E('span', 'tday', s.day));
    add(body, top);
    var h3 = E('h3', null, s.do);
    add(body, h3);
    var chips = E('div', 'tchips');
    (s.toolIds || []).forEach(function (tid) { add(chips, toolChip(tid)); });
    add(body, chips);
    if (s.how) { var how = E('p', 'thow'); add(how, E('span', 'k', '怎么做')); add(how, document.createTextNode(s.how)); add(body, how); }
    if (s.check) { var chk = E('p', 'tcheck'); add(chk, E('span', 'k', '算过')); add(chk, document.createTextNode(s.check)); add(body, chk); }
    add(row, body);
    add(tl, row);
  });
  add(pad, tl);

  // 提示词
  if (t.prompt) {
    var pb = E('section', 'promptbox');
    pb.setAttribute('aria-label', '提示词');
    var ph = E('div', 'pbhead');
    add(ph, E('h2', null, '复制这段提示词'));
    add(ph, E('span', 'sub', '把 {{占位符}} 换成你自己的内容再发'));
    var cp = E('button', 'btn sm', '复制');
    cp.setAttribute('type', 'button');
    cp.addEventListener('click', function () { if (!copyText(t.prompt, '已复制提示词')) toast('请手动选中下面的文本复制'); });
    add(ph, cp);
    add(pb, ph);
    var pre = E('pre', 'pcode', t.prompt);
    pre.setAttribute('tabindex', '0');
    add(pb, pre);
    add(pad, pb);
  }

  // 卡住 / 验收 / 坑
  var cols = E('div', 'twocol');
  if ((t.stuck || []).length) {
    var su = E('section', 'panelbox');
    add(su, E('h2', null, '卡住怎么办'));
    var ul = E('ul', 'dotlist');
    t.stuck.forEach(function (x) { add(ul, E('li', null, x)); });
    add(su, ul);
    add(cols, su);
  }
  if ((t.pitfalls || []).length) {
    var pf = E('section', 'panelbox warn');
    add(pf, E('h2', null, '坑'));
    var ul2 = E('ul', 'dotlist');
    t.pitfalls.forEach(function (x) { add(ul2, E('li', null, x)); });
    add(pf, ul2);
    add(cols, pf);
  }
  add(pad, cols);

  if ((t.accept || []).length) {
    var ac = E('section', 'panelbox accept');
    add(ac, E('h2', null, '验收清单'));
    var al = E('ul', 'checklist');
    t.accept.forEach(function (x, i) {
      var on = p.accept.indexOf(i) >= 0;
      var li = E('li', on ? 'on' : '');
      var b = E('button', 'tick sm' + (on ? ' on' : ''), on ? '✓' : String(i + 1));
      b.setAttribute('type', 'button');
      b.setAttribute('role', 'checkbox');
      b.setAttribute('aria-checked', on ? 'true' : 'false');
      b.addEventListener('click', function () { toggleAccept(t.id, i); });
      add(li, b);
      add(li, E('span', null, x));
      add(al, li);
    });
    add(ac, al);
    add(pad, ac);
  }

  // 底部动作
  var foot = E('div', 'taskfoot');
  var ex = E('button', 'btn primary', '导出这份计划 .md');
  ex.setAttribute('type', 'button');
  ex.setAttribute('id', 'taskexport');
  ex.addEventListener('click', function () { exportPlanMd(t); });
  add(foot, ex);
  var cp2 = E('button', 'btn sm', '复制 Markdown');
  cp2.setAttribute('type', 'button');
  cp2.addEventListener('click', function () { if (!copyText(taskMarkdown(t), '已复制这份计划的 Markdown')) toast('请手动选中复制'); });
  add(foot, cp2);
  var fav = E('button', 'btn sm' + (has(S_PLANS, t.id) ? ' accent' : ''), has(S_PLANS, t.id) ? '★ 已在作战包' : '☆ 加入我的作战包');
  fav.setAttribute('type', 'button');
  fav.addEventListener('click', function () { togglePlanFav(t.id); renderTask(t.id); });
  add(foot, fav);
  add(pad, foot);
}
function toggleStep(id, i) {
  var t = HBID[id]; if (!t) return;
  var p = readProg(id);
  var k = p.steps.indexOf(i);
  if (k >= 0) p.steps.splice(k, 1); else p.steps.push(i);
  writeProg(id, p);
  var c = progCount(t);
  if (c.total && c.done === c.total) toast('全部 ' + c.total + ' 步完成，这份计划可以交了');
  renderTask(id); renderSidePlans();
}
function toggleAccept(id, i) {
  var p = readProg(id);
  var k = p.accept.indexOf(i);
  if (k >= 0) p.accept.splice(k, 1); else p.accept.push(i);
  writeProg(id, p);
  renderTask(id);
}

// ---------- 专业包 ----------
function renderMajorList() {
  var pad = document.getElementById('mjpad');
  if (!pad) return;
  clear(pad);
  var head = E('header', 'pagehead');
  add(head, E('p', 'kicker', '专业包 · ' + MJ.length + ' 个学科'));
  add(head, E('h1', null, '你的专业，先用这几件'));
  add(head, E('p', 'lede', '每个包 8 件：不是通用办公套件，而是这个专业真正会卡住的地方。点开看每件为什么选它、第一个月怎么上手。'));
  add(pad, head);
  var bar = E('div', 'pagebar');
  var back = E('button', 'linkish', '回到工具清单');
  back.setAttribute('type', 'button');
  back.addEventListener('click', function () { navTo('#/tools'); });
  add(bar, E('span', 'pstat', '共 ' + MJ.length + ' 个学科，每个 8 件必备'));
  add(bar, back);
  add(pad, bar);

  var grid = E('div', 'mjgrid');
  MJ.forEach(function (m) {
    var c = E('article', 'mjcard');
    c.setAttribute('data-major', m.id);
    c.setAttribute('tabindex', '0');
    add(c, E('h3', null, m.name));
    add(c, E('p', 'mjwho', m.who));
    var tags = E('div', 'mjtools');
    (m.mustHave || []).slice(0, 8).forEach(function (x) {
      var it = BYID[x.toolId];
      add(tags, E('span', 'mtag', it ? it.name : x.toolId));
    });
    add(c, tags);
    c.addEventListener('click', function () { navTo('#/majors/' + m.id); });
    c.addEventListener('keydown', function (ev) { if (ev && ev.key === 'Enter') navTo('#/majors/' + m.id); });
    add(grid, c);
  });
  add(pad, grid);
}
function renderMajor(id) {
  var m = MJID[id];
  var pad = document.getElementById('mjpad');
  if (!m || !pad) { renderMajorList(); return; }
  clear(pad);
  var crumb = E('nav', 'crumbs');
  crumb.setAttribute('aria-label', '位置');
  var back = E('button', 'linkish', '← 专业包');
  back.setAttribute('type', 'button');
  back.addEventListener('click', function () { navTo('#/majors'); });
  add(crumb, back);
  add(crumb, E('span', 'sep', '/'));
  add(crumb, E('span', 'cur', m.name));
  add(pad, crumb);

  var head = E('header', 'pagehead');
  add(head, E('p', 'kicker', '专业包'));
  var h1 = E('h1', null, m.name);
  add(head, h1);
  add(head, E('p', 'lede', m.who));
  add(pad, head);

  var sec = E('section', 'mustbox');
  add(sec, E('h2', null, '8 件必备'));
  var tb = E('table', 'musttable');
  var thead = E('thead'); var hr = E('tr');
  ['工具', '为什么是它', '第一个月怎么用'].forEach(function (k) { add(hr, E('th', null, k)); });
  add(thead, hr); add(tb, thead);
  var tbody = E('tbody');
  (m.mustHave || []).forEach(function (x) {
    var it = BYID[x.toolId];
    var tr = E('tr');
    var td1 = E('td', 'mtd1');
    if (it) {
      var b = E('button', 'linkish strong', it.name);
      b.setAttribute('type', 'button');
      b.addEventListener('click', function () { openDrawer(it.id); });
      add(td1, b);
      add(td1, E('span', 'mcat', (CATNAME[it.category] || '') + ' · ' + LV_SYM[it.level] + it.level));
    } else add(td1, document.createTextNode(x.toolId));
    add(tr, td1);
    add(tr, E('td', null, x.why));
    add(tr, E('td', null, x.how));
    add(tbody, tr);
  });
  add(tb, tbody); add(sec, tb);
  add(pad, sec);

  var cols = E('div', 'twocol');
  if ((m.traps || []).length) {
    var tr2 = E('section', 'panelbox warn');
    add(tr2, E('h2', null, '常见坑'));
    var ul = E('ul', 'dotlist');
    m.traps.forEach(function (x) { add(ul, E('li', null, x)); });
    add(tr2, ul); add(cols, tr2);
  }
  if ((m.firstMonth || []).length) {
    var fm = E('section', 'panelbox');
    add(fm, E('h2', null, '第一个月做这三件事'));
    var ol = E('ol', 'numlist');
    m.firstMonth.forEach(function (x) { add(ol, E('li', null, x)); });
    add(fm, ol); add(cols, fm);
  }
  add(pad, cols);

  if ((m.extra || []).length) {
    var ex = E('section', 'panelbox extra');
    add(ex, E('h2', null, '还可以加'));
    var ul2 = E('ul', 'dotlist');
    m.extra.forEach(function (x) { add(ul2, E('li', null, x)); });
    add(ex, ul2);
    add(ex, E('p', 'fine', '只写类别不写产品名：具体用哪个，看学校机房与实验室配了什么。'));
    add(pad, ex);
  }
  var foot = E('div', 'taskfoot');
  var nb = E('button', 'btn sm', '看看对应的作战手册');
  nb.setAttribute('type', 'button');
  nb.addEventListener('click', function () { navTo('#/handbook'); });
  add(foot, nb);
  var tl = E('button', 'btn sm ghost', '回到工具清单');
  tl.setAttribute('type', 'button');
  tl.addEventListener('click', function () { navTo('#/tools'); });
  add(foot, tl);
  add(pad, foot);
}

// ---------- 我的作战包（嵌在工具箱面板顶部） ----------
function renderPlansBox() {
  var host = document.getElementById('myplansbox');
  if (!host) return;
  clear(host);
  if (!S_PLANS.length) { host.className = 'myplans'; return; }
  host.className = 'myplans show';
  var h = E('h3', null, '我的作战包 · ' + S_PLANS.length + ' 条');
  add(host, h);
  var ul = E('ul', 'planlist');
  S_PLANS.forEach(function (id) {
    var t = HBID[id]; if (!t) return;
    var p = progCount(t);
    var li = E('li', 'planitem');
    var b = E('button', 'linkish', t.title);
    b.setAttribute('type', 'button');
    b.addEventListener('click', function () { closeBox(); navTo('#/handbook/' + id); });
    add(li, b);
    add(li, E('span', 'pl', p.done + '/' + p.total + ' 步 · ' + t.totalTime));
    var rm = E('button', 'rm', '移除');
    rm.setAttribute('type', 'button');
    rm.addEventListener('click', function () { togglePlanFav(id); });
    add(li, rm);
    add(ul, li);
  });
  add(host, ul);
  var hint = E('p', 'fine', '作战包只存在本机浏览器，不会上传。');
  add(host, hint);
}

// ---------- 启动（在 boot 之后接管 hashchange） ----------
if (typeof boot === 'function') boot();
if (typeof window !== 'undefined' && window.addEventListener) {
  window.addEventListener('hashchange', function () { route(); });
}

})();