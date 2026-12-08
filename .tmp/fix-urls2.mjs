import fs from 'node:fs';
const src = JSON.parse(fs.readFileSync('toolkit-src/draft/tools.v13.json', 'utf8'));
const items = src.items;
const fixes = {
  qunjielong: 'https://www.jielong.com',
  lepao: 'https://www.lepau.com',
  'quark-scanner': 'https://scan.quark.cn',
  'shayu-jizhang': 'https://www.shayujizhang.com',
  baimiao: 'https://baimiao.uzero.cn',
  chaoxi: 'https://tide.fm',
  wakeup: 'https://www.wakeup.fun',
  mindshow: 'https://www.mindshow.fun',
  chaoxingkcb: 'https://www.super.cn',
  evcapture: 'https://www.ieway.cn/evcapture.html',
  cajviewer: 'https://cajviewer.cnki.net',
  'id-loss': 'https://ywtb.mps.gov.cn',
  kingdraw: 'https://www.kingdraw.com',
};
let fixed = 0;
items.forEach(it => {
  if (fixes[it.id] && it.site !== fixes[it.id]) {
    console.log(it.id + ': ' + it.site + ' → ' + fixes[it.id]);
    it.site = fixes[it.id];
    fixed++;
  }
});
fs.writeFileSync('toolkit-src/draft/tools.v13.json', JSON.stringify(src, null, 1), 'utf8');
console.log('修正:', fixed, '件');
const urls = JSON.parse(fs.readFileSync('toolkit-src/draft/urls.v8.json', 'utf8'));
let urlFixed = 0;
urls.items.forEach(x => {
  if (fixes[x.id] && x.url !== fixes[x.id]) {
    x.url = fixes[x.id];
    urlFixed++;
  }
});
fs.writeFileSync('toolkit-src/draft/urls.v8.json', JSON.stringify(urls, null, 1), 'utf8');
console.log('urls 同步:', urlFixed, '件');
