import fs from 'node:fs';
const src = JSON.parse(fs.readFileSync('toolkit-src/draft/tools.v13.json', 'utf8'));
const items = src.items;

// 1. 修 67 件 suspect 官网
const SITE_MAP = {
  chatgpt: 'https://chat.openai.com',
  claude: 'https://claude.ai',
  gemini: 'https://gemini.google.com',
  perplexity: 'https://www.perplexity.ai',
  notebooklm: 'https://notebooklm.google.com',
  anki: 'https://apps.ankiweb.net',
  quizlet: 'https://quizlet.com',
  coursera: 'https://www.coursera.org',
  notion: 'https://www.notion.so',
  logseq: 'https://logseq.com',
  excalidraw: 'https://excalidraw.com',
  obsidian: 'https://obsidian.md',
  goodnotes: 'https://www.goodnotes.com',
  calibre: 'https://calibre-ebook.com',
  semanticscholar: 'https://www.semanticscholar.org',
  'immersive-translate': 'https://immersivetranslate.com',
  arxiv: 'https://arxiv.org',
  pubmed: 'https://pubmed.ncbi.nlm.nih.gov',
  'google-scholar': 'https://scholar.google.com',
  endnote: 'https://endnote.com',
  spss: 'https://www.ibm.com/products/spss-statistics',
  'connected-papers': 'https://connectedpapers.com',
  'github-desktop': 'https://desktop.github.com',
  zoom: 'https://zoom.us',
  overleaf: 'https://www.overleaf.com',
  miro: 'https://miro.com',
  ticktick: 'https://ticktick.com',
  'tomato-todo': 'https://www.tomatotodo.com',
  '7zip': 'https://www.7-zip.org',
  everything: 'https://www.voidtools.com',
  snipaste: 'https://www.snipaste.com',
  bandizip: 'https://www.bandisoft.com/bandizip',
  localsend: 'https://localsend.org',
  pdfgear: 'https://www.pdfgear.com',
  pdf24: 'https://tools.pdf24.org',
  screentogif: 'https://www.screentogif.net',
  canva: 'https://www.canva.com',
  gamma: 'https://gamma.app',
  figma: 'https://www.figma.com',
  'vs-code': 'https://code.visualstudio.com',
  onedrive: 'https://onedrive.live.com',
  handbrake: 'https://handbrake.fr',
  virtualbox: 'https://www.virtualbox.org',
  forest: 'https://www.forestapp.cc',
  syncthing: 'https://syncthing.net',
  sharex: 'https://getsharex.com',
  wiztree: 'https://wiztree.com',
  datawrapper: 'https://www.datawrapper.de',
  fanzha: 'https://www.fanzha.com',
  cursor: 'https://cursor.com',
  wolframalpha: 'https://www.wolframalpha.com',
  khanacademy: 'https://www.khanacademy.org',
  duolingo: 'https://www.duolingo.com',
  tingclass: 'https://tingroom.com',
  phet: 'https://phet.colorado.edu',
  circuitjs: 'http://www.falstad.com/circuit',
  jasp: 'https://jasp-stats.org',
  anaconda: 'https://www.anaconda.com',
  siyuan: 'https://b3log.org/siyuan',
  typora: 'https://typora.io',
  remnote: 'https://www.remnote.com',
  elicit: 'https://elicit.com',
  consensus: 'https://consensus.app',
  rstudio: 'https://posit.co/products/open-source/rstudio',
  imagej: 'https://imagej.net',
  grammarly: 'https://www.grammarly.com',
  symbolab: 'https://www.symbolab.com',
};
let siteFixed = 0;
items.forEach(it => {
  if (it.siteStatus === 'suspect' && SITE_MAP[it.id]) {
    it.site = SITE_MAP[it.id];
    it.siteStatus = 'ok';
    siteFixed++;
  }
});

// 2. 搜索漏词：在 positioning 里补常见搜索词
const SEARCH_ALIASES = {
  'id-loss': ['丢失', '挂失', '补办', '证件'],
  'vs-code': ['编程', '代码', 'Code'],
  'leetcode': ['编程', '算法', '刷题'],
  'gitee': ['编程', '代码', '仓库'],
  'cursor': ['编程', '代码', 'AI'],
  'anaconda': ['编程', 'Python', '环境'],
  'chaoxing': ['网课', '学习通', '签到'],
  'yuketang': ['网课', '雨课堂', '签到'],
  'zhixue': ['网课', '智慧树', '签到'],
  'coursera': ['网课', '课程', 'MOOC'],
  'marginnote': ['思维导图', '脑图', '导图'],
  'xmind': ['思维导图', '脑图', '导图'],
  'campus-recruit': ['求职', '面试', '校招'],
  'nowcoder': ['求职', '面试', '笔试'],
  'fenbi': ['保研', '考研', '刷题'],
  'marginnote': ['保研', '考研', '复习'],
};
let aliasFixed = 0;
items.forEach(it => {
  const extra = SEARCH_ALIASES[it.id];
  if (extra && it.positioning) {
    const missing = extra.filter(w => !it.positioning.includes(w));
    if (missing.length) {
      it.positioning = it.positioning + '（' + missing.join('/') + '）';
      aliasFixed++;
    }
  }
});

fs.writeFileSync('toolkit-src/draft/tools.v13.json', JSON.stringify(src, null, 1), 'utf8');
console.log('官网修复:', siteFixed, '件');
console.log('搜索别名修复:', aliasFixed, '件');
