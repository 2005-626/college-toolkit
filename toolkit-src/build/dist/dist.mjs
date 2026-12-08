import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SRC = 'site/工具清单.html';
const OUT = 'site/dist';
const SITE = process.env.SITE_URL || 'https://toolkit.example.com';
const html = fs.readFileSync(SRC, 'utf8');
const TOOLS = JSON.parse(fs.readFileSync('site/tools.json', 'utf8'));
const jsonBlock = id => {
  const m = html.match(new RegExp('<script id="' + id + '" type="application/json">([\\s\\S]*?)</script>'));
  if (!m) throw new Error('no json block: ' + id);
  return JSON.parse(m[1]);
};
const meta = jsonBlock('meta'), plans = jsonBlock('plans'), proc = jsonBlock('proc');
const COUNTS = {
  items: (TOOLS.items || []).length,
  tasks: (TOOLS.tasks || []).length,
  cats: (meta.cats || []).length,
  plans: (plans.handbook || []).length,
  majors: (plans.majors || []).length,
  proc: (proc.items || []).length,
};
if (!COUNTS.items || !COUNTS.cats || !COUNTS.plans || !COUNTS.majors) throw new Error('counts incomplete: ' + JSON.stringify(COUNTS));

const mCss = html.match(/<style>([\s\S]*?)<\/style>/);
if (!mCss) throw new Error('no inline style block');
const css = mCss[1];

const i1 = html.lastIndexOf('<script>');
const i2 = html.indexOf('</script>', i1) + '</script>'.length;
if (i1 < 0 || i2 < 9) throw new Error('no main script tag');
const js = html.slice(i1 + '<script>'.length, i2 - '</script>'.length);
if (js.indexOf('</scr' + 'ipt>') >= 0) throw new Error('main js contains a closing script tag');

const ogTitle = '工具清单 · 挑工具，不是逛工具';
const ogDesc = COUNTS.items + ' 件工具、' + COUNTS.tasks + ' 件小事、' + COUNTS.cats + ' 个场景：按设备、专业与笔记习惯三步选出你的工具箱，支持搜索、筛选、收藏与并排对比。';
const head = [
  '  <meta name="description" content="' + ogDesc + '">',
  '  <link rel="canonical" href="' + SITE + '/">',
  '  <meta property="og:type" content="website">',
  '  <meta property="og:site_name" content="工具清单">',
  '  <meta property="og:locale" content="zh_CN">',
  '  <meta property="og:title" content="' + ogTitle + '">',
  '  <meta property="og:description" content="' + ogDesc + '">',
  '  <meta property="og:image" content="' + SITE + '/assets/og.png">',
  '  <meta property="og:image:width" content="1200">',
  '  <meta property="og:image:height" content="630">',
  '  <meta property="og:image:alt" content="工具清单：' + COUNTS.items + ' 件工具，' + COUNTS.cats + ' 个场景">',
  '  <meta property="og:url" content="' + SITE + '/">',
  '  <meta name="twitter:card" content="summary_large_image">',
  '  <meta name="twitter:title" content="' + ogTitle + '">',
  '  <meta name="twitter:description" content="' + ogDesc + '">',
  '  <meta name="twitter:image" content="' + SITE + '/assets/og.png">',
  '  <link rel="icon" href="favicon.svg" type="image/svg+xml">',
  '  <link rel="apple-touch-icon" href="favicon.svg">',
  '  <link rel="stylesheet" href="assets/app.css">',
].join('\n');

let out = html.slice(0, i1) + '<script src="assets/app.js"></script>' + html.slice(i2);
out = out.replace(/<meta name="description" content="[^"]*">/, head);
out = out.replace(mCss[0], '');
out = out.replace(/\n\n+<\/head>/, '\n</head>');

fs.mkdirSync(path.join(OUT, 'assets'), { recursive: true });
fs.writeFileSync(path.join(OUT, 'assets/app.css'), css, 'utf8');
fs.writeFileSync(path.join(OUT, 'assets/app.js'), js, 'utf8');
fs.writeFileSync(path.join(OUT, 'sw.js'), fs.readFileSync(path.join(__dirname, 'sw.js'), 'utf8'), 'utf8');
fs.writeFileSync(path.join(OUT, 'index.html'), out, 'utf8');

// 结构等同性：body 部分除脚本外必须与单文件版逐字节一致
const bodyOf = h => h.slice(h.indexOf('<body>'));
const norm = (b, a, c) => b.split(a).join('\u0000JS\u0000').split(c).join('\u0000JS\u0000');
const b0 = norm(bodyOf(html), '<script>' + js + '</script>', '');
const b1 = norm(bodyOf(out), '<script src="assets/app.js"></script>', '');
const parity = b0 === b1;

// head 结构检查
const checks = {
  hasCssLink: out.indexOf('<link rel="stylesheet" href="assets/app.css">') > 0,
  hasJsSrc: out.indexOf('<script src="assets/app.js"></script>') > 0,
  inlineStyleGone: out.indexOf('<style>') < 0,
  canonical: out.indexOf('rel="canonical"') > 0,
  ogImage: out.indexOf('assets/og.png') > 0,
  favicon: out.indexOf('favicon.svg') > 0,
  jsonBlocks: (out.match(/<script id="(data|meta|plans)" type="application\/json">/g) || []).length,
};
const urls = [...css.matchAll(/url\(([^)]*)\)/g)].map(m => m[1]);
const ext = [...out.matchAll(/(?:href|src)="([^"#:]+)"/g)].map(m => m[1]).filter(u => !u.startsWith('assets/') && u !== 'favicon.svg' && u !== '#main');
console.log(JSON.stringify({
  bytes: { src: fs.statSync(SRC).size, index: fs.statSync(path.join(OUT, 'index.html')).size, css: fs.statSync(path.join(OUT, 'assets/app.css')).size, js: fs.statSync(path.join(OUT, 'assets/app.js')).size },
  counts: COUNTS, parity, checks, cssUrlCount: urls.length, externalRefs: [...new Set(ext)], site: SITE,
}, null, 1));
if (!parity || !checks.hasCssLink || !checks.hasJsSrc || checks.inlineStyleGone === false || checks.jsonBlocks !== 3) { console.error('dist 结构检查失败'); process.exit(1); }
