import fs from 'node:fs';
const src = JSON.parse(fs.readFileSync('toolkit-src/draft/tools.v13.json', 'utf8'));
const items = src.items;
const itemIds = new Set(items.map(x => x.id));

let removed = 0, kept = 0;
items.forEach(it => {
  if (!it.alternatives || !Array.isArray(it.alternatives)) return;
  it.alternatives = it.alternatives.filter(alt => {
    // 保留在 items 里的 id
    if (itemIds.has(alt)) { kept++; return true; }
    // 纯文本描述（含中文/括号/未收录等）→ 删除
    removed++;
    return false;
  });
});

fs.writeFileSync('toolkit-src/draft/tools.v13.json', JSON.stringify(src, null, 1), 'utf8');
console.log('alternatives 清理: 删除 ' + removed + ' 条, 保留 ' + kept + ' 条');

// 验证
const data = JSON.parse(fs.readFileSync('site/tools.json', 'utf8'));
// 重新构建后再验，先检查源文件
const src2 = JSON.parse(fs.readFileSync('toolkit-src/draft/tools.v13.json', 'utf8'));
let dead = 0;
src2.items.forEach(it => {
  (it.alternatives || []).forEach(a => {
    if (!itemIds.has(a)) dead++;
  });
});
console.log('源文件剩余死链:', dead);
