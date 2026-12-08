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
