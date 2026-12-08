import fs from 'node:fs';
const data = JSON.parse(fs.readFileSync('site/tools.json', 'utf8'));
const items = data.items;
const issues = [];

// 1. 空字段
items.forEach(it => {
  if (!it.name) issues.push(it.id + ': 空 name');
  if (!it.positioning || !String(it.positioning).trim()) issues.push(it.id + ': 空 positioning');
  if (!it.studentUse && !it.takeawayShort) issues.push(it.id + ': 空 studentUse + takeawayShort');
  if (!it.free || !it.free.personal) issues.push(it.id + ': 空 free.personal');
  if (!it.difficulty) issues.push(it.id + ': 空 difficulty');
  if (!it.level) issues.push(it.id + ': 空 level');
  if (!it.category) issues.push(it.id + ': 空 category');
  if (!it.mainland) issues.push(it.id + ': 空 mainland');
  if (!it.siteStatus) issues.push(it.id + ': 空 siteStatus');
  if (it.siteStatus === 'ok' && !it.site) issues.push(it.id + ': ok 但无 site');
  if (it.siteStatus === 'suspect' && it.site) issues.push(it.id + ': suspect 但有 site');
});

// 2. free 口径
const validFree = ['免费额度','永久免费','免费 + 订阅','学校采购','开源免费','学生认证免费'];
items.forEach(it => {
  if (it.free && it.free.personal && !validFree.includes(it.free.personal)) issues.push(it.id + ': free.personal 非法「' + it.free.personal + '」');
  if (it.free && it.free.edu && !validFree.includes(it.free.edu)) issues.push(it.id + ': free.edu 非法「' + it.free.edu + '」');
});

// 3. level
const validLevel = ['首选','备选','特定场景'];
items.forEach(it => { if (!validLevel.includes(it.level)) issues.push(it.id + ': level 非法「' + it.level + '」'); });

// 4. difficulty
const validDiff = ['低','中','高'];
items.forEach(it => { if (!validDiff.includes(it.difficulty)) issues.push(it.id + ': difficulty 非法「' + it.difficulty + '」'); });

// 5. mainland
const validMain = ['直连','需网络条件'];
items.forEach(it => { if (!validMain.includes(it.mainland)) issues.push(it.id + ': mainland 非法「' + it.mainland + '」'); });

// 6. category
const cats = ['ai','study','note','lit','office','design','life','dev','edu'];
items.forEach(it => { if (!cats.includes(it.category)) issues.push(it.id + ': category 非法「' + it.category + '」'); });

// 7. pairing 死链
items.forEach(it => { (it.pairing||[]).forEach(p => { if (!items.find(x => x.id === p)) issues.push(it.id + ': pairing 死链 → ' + p); }); });

// 8. alternatives 死链
items.forEach(it => { (it.alternatives||[]).forEach(a => { if (!items.find(x => x.id === a)) issues.push(it.id + ': alternatives 死链 → ' + a); }); });

// 9. platform
items.forEach(it => { if (!Array.isArray(it.platform) || !it.platform.length) issues.push(it.id + ': 空 platform'); });

// 10. cons
items.forEach(it => { if (!Array.isArray(it.cons) || !it.cons.length) issues.push(it.id + ': 空 cons'); });

// 11. URL 格式
items.forEach(it => {
  if (it.site && !/^https:\/\/[a-z0-9.-]+\.[a-z]{2,}/i.test(it.site)) {
    issues.push(it.id + ': site 格式可疑「' + it.site + '」');
  }
});

// 12. 重复 name
const nameMap = {};
items.forEach(it => {
  if (nameMap[it.name]) issues.push(it.id + ' 与 ' + nameMap[it.name] + ' 重复 name「' + it.name + '」');
  nameMap[it.name] = it.id;
});

// 13. pairingWhy
items.forEach(it => {
  if (it.pairing && it.pairing.length && !it.pairingWhy) issues.push(it.id + ': 有 pairing 但无 pairingWhy');
});

// 14. takeawayShort 长度
items.forEach(it => {
  if (it.takeawayShort && it.takeawayShort.length > 80) issues.push(it.id + ': takeawayShort 过长(' + it.takeawayShort.length + '字)');
});

// 15. positioning 长度
items.forEach(it => {
  if (it.positioning && it.positioning.length > 200) issues.push(it.id + ': positioning 过长(' + it.positioning.length + '字)');
});

console.log('=== 发现问题 ===');
console.log('总计:', issues.length);
issues.forEach(i => console.log('  ' + i));
if (issues.length === 0) console.log('  ✅ 全部通过');
