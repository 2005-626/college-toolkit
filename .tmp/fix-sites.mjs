import fs from 'node:fs';
const data = JSON.parse(fs.readFileSync('site/tools.json', 'utf8'));
const items = data.items;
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
let fixed = 0;
items.forEach(it => {
  if (it.siteStatus === 'suspect' && SITE_MAP[it.id]) {
    it.site = SITE_MAP[it.id];
    it.siteStatus = 'ok';
    fixed++;
  }
});
fs.writeFileSync('site/tools.json', JSON.stringify(data, null, 1), 'utf8');
console.log('修复官网:', fixed, '件');
const stillSuspect = items.filter(it => it.siteStatus === 'suspect');
console.log('剩余 suspect:', stillSuspect.length, stillSuspect.map(it => it.id).join(','));
