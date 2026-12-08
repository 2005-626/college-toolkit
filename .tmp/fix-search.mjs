import fs from 'node:fs';
const data = JSON.parse(fs.readFileSync('site/tools.json', 'utf8'));
const items = data.items;

// 1. 搜索漏词：在 positioning/studentUse 里补常见搜索词
const ALIAS_MAP = {
  // 丢失 → 证件丢失相关
  'id-loss': { positioning: '证件挂失与补办：身份证/学生证/银行卡丢失后的挂失、补办与临时证明', studentUse: '证件丢了怎么办：挂失银行call、派出所补办身份证、学工处补办学生证、临时身份证明' },
  // 编程 → 已有 coding-assignment，但 positioning 没含"编程"
  'coding-assignment': { positioning: '编程作业与算法题：从读题、伪代码到调试上线的全流程辅助', studentUse: '编程作业：读题定输入输出、写伪代码、调试边界、LeetCode 刷题' },
  // 网课 → 已有相关工具，补搜索词
  'zhixue': { positioning: '网课平台：学校指定的在线课程平台（智慧树/学习通/雨课堂）', studentUse: '看网课、签到、做作业、讨论区发言' },
  'chaoxing': { positioning: '网课平台：超星学习通——签到、作业、讨论、章节测验', studentUse: '看网课、签到、做作业、讨论区发言' },
  // 思维导图 → 已有相关工具
  'xmind': { positioning: '思维导图：头脑风暴、知识梳理、汇报框架的图形化工具', studentUse: '做思维导图：头脑风暴整理思路、知识梳理做复习、汇报做框架' },
  'wiztree': { positioning: '磁盘空间分析：找出 C 盘爆满的大文件和缓存，一键清理', studentUse: '电脑爆满时扫描磁盘、找大文件、清理缓存释放空间' },
  // 求职 → 已有相关工具
  'nowcoder': { positioning: '求职笔试与面试：刷题、面经、模拟面试的一站式平台', studentUse: '求职：刷算法题、看面经、模拟面试、投简历' },
  // 保研 → 已有相关工具
  'marginnote': { positioning: '保研与考研：文献阅读、思维导图、知识框架的复习工具', studentUse: '保研考研复习：读文献做笔记、画思维导图、整理知识框架' },
};

let aliasFixed = 0;
items.forEach(it => {
  if (ALIAS_MAP[it.id]) {
    if (ALIAS_MAP[it.id].positioning) it.positioning = ALIAS_MAP[it.id].positioning;
    if (ALIAS_MAP[it.id].studentUse) it.studentUse = ALIAS_MAP[it.id].studentUse;
    aliasFixed++;
  }
  // 给所有工具补常见搜索别名到 positioning
  const extra = [];
  if (it.name.includes('编程') || it.name.includes('代码') || it.name.includes('Code')) extra.push('编程');
  if (it.name.includes('网课') || it.name.includes('课程') || it.name.includes('Course')) extra.push('网课');
  if (it.name.includes('思维导图') || it.name.includes('MindMap') || it.name.includes('Xmind')) extra.push('思维导图');
  if (it.name.includes('求职') || it.name.includes('面试') || it.name.includes('校招')) extra.push('求职');
  if (it.name.includes('保研') || it.name.includes('考研')) extra.push('保研');
  if (it.name.includes('丢失') || it.name.includes('挂失') || it.name.includes('补办')) extra.push('丢失');
  if (extra.length && it.positioning && !it.positioning.includes(extra[0])) {
    // 只在 positioning 末尾追加
    it.positioning = it.positioning + '（' + extra.join('/') + '）';
  }
});

// 2. alternatives 死链：清理指向不存在工具的引用
let altFixed = 0;
items.forEach(it => {
  if (it.alternatives && Array.isArray(it.alternatives)) {
    it.alternatives = it.alternatives.filter(alt => {
      // 保留在 items 里的 id，去掉外部名称
      const exists = items.find(x => x.id === alt);
      if (exists) return true;
      // 检查是否是纯文本描述（不是 id）
      if (alt.includes('（') || alt.includes('未收录')) return false;
      altFixed++;
      return false;
    });
  }
});

fs.writeFileSync('site/tools.json', JSON.stringify(data, null, 1), 'utf8');
console.log('搜索别名修复:', aliasFixed, '件');
console.log('alternatives 死链清理:', altFixed, '条');
