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
