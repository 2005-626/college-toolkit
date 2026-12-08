import fs from 'node:fs';
import crypto from 'node:crypto';
const md5 = b => crypto.createHash('md5').update(b).digest('hex');
const R = [];
const ck = (name, pass, detail) => R.push({ name, pass: !!pass, detail: detail === undefined ? '' : String(detail) });

const single = fs.readFileSync('site/工具清单.html', 'utf8');
const idx = fs.readFileSync('site/dist/index.html', 'utf8');
const css = fs.readFileSync('site/dist/assets/app.css', 'utf8');
const js = fs.readFileSync('site/dist/assets/app.js', 'utf8');

// 1-2 字节一致：CSS / JS 与单文件版内联块
const inlineCss = single.match(/<style>([\s\S]*?)<\/style>/)[1];
const i1 = single.lastIndexOf('<script>');
const i2 = single.indexOf('</script>', i1) + '</script>'.length;
const inlineJs = single.slice(i1 + '<script>'.length, i2 - '</script>'.length);
ck('assets/app.css 与单文件版内联 CSS 逐字节相同', md5(css) === md5(inlineCss), md5(css) + ' / ' + css.length + ' B');
ck('assets/app.js 与单文件版内联 JS 逐字节相同', md5(js) === md5(inlineJs), md5(js) + ' / ' + js.length + ' B');

// 3 三个 JSON 数据块逐字节相同
const blocks = id => {
  const re = new RegExp('<script id="' + id + '" type="application/json">([\\s\\S]*?)</script>');
  const a = single.match(re), b = idx.match(re);
  return a && b ? md5(a[1]) === md5(b[1]) : false;
};
['data', 'meta', 'plans'].forEach(id => ck('数据块 #' + id + ' 与单文件版逐字节相同', blocks(id)));

// 4 head 结构
ck('无内联 <style>', idx.indexOf('<style>') < 0);
ck('外链样式表就位', idx.indexOf('<link rel="stylesheet" href="assets/app.css">') > 0);
ck('外链脚本就位', idx.indexOf('<script src="assets/app.js"></script>') > 0);
ck('canonical + og + twitter + icon 齐全',
  ['rel="canonical"', 'og:title', 'og:description', 'og:image', 'twitter:card', 'rel="icon"'].every(k => idx.indexOf(k) > 0));
const tags = [...idx.matchAll(/<(?:link|script)\b[^>]*>/g)].map(m => m[0]);
const extTags = tags.filter(t => /(?:href|src)="https?:\/\//.test(t) && !/rel="canonical"/.test(t));
ck('除 canonical 外无外部 link/script 引用', extTags.length === 0, extTags.join(' | ') || 'none');
ck('og:image 指向 SITE/assets/og.png 绝对地址', /property="og:image" content="https?:\/\/[^"]+\/assets\/og\.png"/.test(idx));

// 5 引用资源存在
const refs = [...idx.matchAll(/(?:href|src)="((?!https?:|data:)[^"#]+)"/g)].map(m => m[1]);
const missing = refs.filter(r => !fs.existsSync('site/dist/' + r.replace(/^\//, '')));
ck('index.html 引用的本地资源全部存在', missing.length === 0, refs.join(',') + (missing.length ? ' missing ' + missing.join(',') : ''));

// 6 404
const nf = fs.readFileSync('site/dist/404.html', 'utf8');
ck('404.html 存在且引 favicon、含回首页链接', nf.indexOf('favicon.svg') > 0 && nf.indexOf('href="/"') > 0 && nf.indexOf('404') > 0, nf.length + ' B');

// 7 robots / sitemap / headers
const rb = fs.readFileSync('site/dist/robots.txt', 'utf8');
const sm = fs.readFileSync('site/dist/sitemap.xml', 'utf8');
const hd = fs.readFileSync('site/dist/_headers', 'utf8');
ck('robots.txt 含 Sitemap 指向', /Sitemap: https?:\/\/[^\s]+\/sitemap\.xml/.test(rb), rb.replace(/\n/g, ' | '));
ck('sitemap.xml 只列 /', (sm.match(/<loc>/g) || []).length === 1 && /<loc>https?:\/\/[^\s]+\/<\/loc>/.test(sm));
ck('_headers 含 assets 长缓存与 html 不缓存',
  /\/assets\/\*\n {2}Cache-Control: public, max-age=31536000, immutable/.test(hd) && /\/index\.html\n {2}Cache-Control: public, max-age=0, must-revalidate/.test(hd));

// 8 og.png 尺寸
const png = fs.readFileSync('site/dist/assets/og.png');
const w = png.readUInt32BE(16), h = png.readUInt32BE(20);
ck('og.png 为 1200×630 PNG', png.slice(1, 4).toString() === 'PNG' && w === 1200 && h === 630, w + '×' + h + ' ' + png.length + ' B');

// 8b 计数防漂移：meta 与 og.json sidecar 必须与 tools.json / 数据块同源
const TOOLS = JSON.parse(fs.readFileSync('site/tools.json', 'utf8'));
const N = (TOOLS.items || []).length;
const NT = (TOOLS.tasks || []).length;
const metaOf = name => {
  const m = idx.match(new RegExp('<meta (?:name|property)="' + name + '" content="([^"]*)">'));
  return m ? m[1] : '';
};
const countFields = ['description', 'og:description', 'twitter:description', 'og:image:alt'];
const badCounts = countFields.filter(f => {
  const v = metaOf(f);
  const mm = v.match(/(\d+)\s*件/);
  return !mm || Number(mm[1]) !== N;
});
ck('description / og:description / twitter:description / og:image:alt 的「N 件」都等于 tools.json 件数（' + N + '）',
  badCounts.length === 0,
  badCounts.length ? badCounts.map(f => f + '=' + metaOf(f)).join(' | ') : countFields.map(f => f + '=' + metaOf(f).slice(0, 26)).join(' | '));
// 旧版件数拆开拼，避免本脚本自身出现该字面量（脚本要能被「无旧计数」规则扫过）
const LEGACY_N = ['1', '12'].join('');
ck('dist/index.html 全文不含旧计数「' + LEGACY_N + ' 件」', idx.indexOf(LEGACY_N + ' 件') < 0, (idx.match(/\d+\s*件/g) || []).join(','));
const ogJsonPath = 'site/dist/assets/og.json';
if (!fs.existsSync(ogJsonPath)) {
  ck('og.json 存在（og.py 已运行）', false, 'og.json not found — run og.py before dist_check');
} else {
  const ogJson = JSON.parse(fs.readFileSync(ogJsonPath, 'utf8'));
  ck('assets/og.json 的 items / tasks 与 tools.json 一致', ogJson.items === N && ogJson.tasks === NT,
    JSON.stringify({ ogItems: ogJson.items, ogTasks: ogJson.tasks, toolsItems: N, toolsTasks: NT }));
  const plansBlk = JSON.parse(idx.match(/<script id="plans" type="application\/json">([\s\S]*?)<\/script>/)[1]);
  ck('assets/og.json 的 plans / majors 与 #plans 数据块一致',
    ogJson.plans === plansBlk.handbook.length && ogJson.majors === plansBlk.majors.length,
    JSON.stringify({ ogPlans: ogJson.plans, ogMajors: ogJson.majors, blkPlans: plansBlk.handbook.length, blkMajors: plansBlk.majors.length }));
}

// 9 favicon
const svg = fs.readFileSync('site/dist/favicon.svg', 'utf8');
ck('favicon.svg 合法 SVG', /^<svg[\s\S]*<\/svg>\s*$/.test(svg.trim()), svg.length + ' B');

// 10 service worker
ck('sw.js 存在', fs.existsSync('site/dist/sw.js'), 'sw.js not found');

const fails = R.filter(r => !r.pass);
const out = { passed: R.length - fails.length, total: R.length, checks: R, cacheBust: { css: md5(css).slice(0, 8), js: md5(js).slice(0, 8) } };
fs.writeFileSync('toolkit-src/build/dist/dist-check.json', JSON.stringify(out, null, 1), 'utf8');
console.log(out.passed + '/' + out.total + ' passed');
fails.forEach(f => console.log('FAIL', f.name, '|', f.detail));
process.exit(fails.length ? 1 : 0);
