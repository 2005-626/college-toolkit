import fs from 'node:fs';
const SITE = process.env.SITE_URL || 'https://toolkit.example.com';

const svg = [
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" role="img" aria-label="工具清单">',
  '  <rect width="64" height="64" rx="14" fill="#FAF7F0"/>',
  '  <rect x="11" y="13" width="19" height="38" rx="4" fill="#E4682A"/>',
  '  <rect x="34" y="13" width="19" height="38" rx="4" fill="#3F5B3B"/>',
  '  <circle cx="20.5" cy="23" r="3" fill="#FAF7F0"/>',
  '  <circle cx="43.5" cy="23" r="3" fill="#FAF7F0"/>',
  '  <rect x="16" y="32" width="9" height="2" rx="1" fill="#FAF7F0" opacity=".75"/>',
  '  <rect x="39" y="32" width="9" height="2" rx="1" fill="#FAF7F0" opacity=".75"/>',
  '</svg>',
  '',
].join('\n');
fs.writeFileSync('site/dist/favicon.svg', svg, 'utf8');

fs.writeFileSync('site/dist/robots.txt', ['User-agent: *', 'Allow: /', '', 'Sitemap: ' + SITE + '/sitemap.xml', ''].join('\n'), 'utf8');

fs.writeFileSync('site/dist/sitemap.xml', [
  '<?xml version="1.0" encoding="UTF-8"?>',
  '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
  '  <url>',
  '    <loc>' + SITE + '/</loc>',
  '    <changefreq>weekly</changefreq>',
  '    <priority>1.0</priority>',
  '  </url>',
  '</urlset>',
  '',
].join('\n'), 'utf8');

fs.writeFileSync('site/dist/_headers', [
  '/*',
  '  X-Content-Type-Options: nosniff',
  '  Referrer-Policy: strict-origin-when-cross-origin',
  '  X-Frame-Options: SAMEORIGIN',
  '  Permissions-Policy: geolocation=(), microphone=(), camera=()',
  '',
  '/assets/*',
  '  Cache-Control: public, max-age=31536000, immutable',
  '',
  '/index.html',
  '  Cache-Control: public, max-age=0, must-revalidate',
  '',
  '/',
  '  Cache-Control: public, max-age=0, must-revalidate',
  '',
  '/404.html',
  '  Cache-Control: public, max-age=0, must-revalidate',
  '',
  '/favicon.svg',
  '  Cache-Control: public, max-age=604800',
  '',
  '/sw.js',
  '  Cache-Control: public, max-age=0, must-revalidate',
  '',
  '/robots.txt',
  '  Cache-Control: public, max-age=3600',
  '',
  '/sitemap.xml',
  '  Cache-Control: public, max-age=3600',
  '',
].join('\n'), 'utf8');

const nf = [
  '<!doctype html><html lang="zh-CN"><head><meta charset="utf-8">',
  '<meta name="viewport" content="width=device-width, initial-scale=1">',
  '<meta name="robots" content="noindex">',
  '<title>页面没找到 · 工具清单</title>',
  '<link rel="icon" href="favicon.svg" type="image/svg+xml">',
  '<style>',
  ':root{color-scheme:light dark}',
  'body{margin:0;min-height:100vh;display:grid;place-items:center;background:#FAF7F0;color:#1C1B1A;font:16px/1.7 system-ui,"Segoe UI","Microsoft YaHei",sans-serif;padding:32px}',
  'main{max-width:520px}',
  '.k{font:600 12px/1 system-ui;letter-spacing:.14em;text-transform:uppercase;color:#E4682A}',
  'h1{font:600 34px/1.25 Georgia,"Songti SC",serif;margin:14px 0 10px}',
  'p{color:#5C5651;margin:0 0 22px}',
  'a{display:inline-block;padding:11px 20px;border-radius:10px;background:#E4682A;color:#fff;text-decoration:none;font-weight:600}',
  'a:focus-visible{outline:2px solid #3F5B3B;outline-offset:3px}',
  'code{background:#F3EEE3;padding:2px 6px;border-radius:4px;font-size:14px}',
  '@media (prefers-color-scheme:dark){body{background:#171614;color:#F2EEE7}p{color:#B9B2A8}code{background:#25231F}}',
  '</style></head><body><main>',
  '<div class="k">404</div>',
  '<h1>这一页没有东西</h1>',
  '<p>多半是链接少了半截。清单本身是一页应用：场景、手册、专业包都在首页里，点下面的按钮回去，或直接访问 <code>/</code>。</p>',
  '<a href="/">回到工具清单</a>',
  '</main></body></html>',
  '',
].join('\n');
fs.writeFileSync('site/dist/404.html', nf, 'utf8');

['index.html', '404.html', 'favicon.svg', 'robots.txt', 'sitemap.xml', '_headers', 'sw.js', 'assets/app.css', 'assets/app.js', 'assets/og.png'].forEach(f => {
  console.log(f.padEnd(18), String(fs.statSync('site/dist/' + f).size).padStart(8));
});
console.log('SITE', SITE);
