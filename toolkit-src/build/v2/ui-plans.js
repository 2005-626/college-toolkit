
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
