/* اختبار دخان: تحميل بارد، محرك، واستعادة مباراة — يعمل بـ jsdom */
const fs = require('fs');
const path = require('path');
let JSDOM;
try { JSDOM = require('jsdom').JSDOM; }
catch (e) { JSDOM = require(process.env.JSDOM_PATH || '/tmp/chess-smoke/node_modules/jsdom').JSDOM; }

const root = path.join(__dirname, '..');
const read = (p) => fs.readFileSync(path.join(root, p), 'utf8');
let failures = 0;
function ok(cond, msg) { console.log((cond ? '✓' : '✗ فشل:') + ' ' + msg); if (!cond) failures++; }
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function makeWindow(seed) {
  const dom = new JSDOM(read('index.html'), {
    url: 'https://xsabduuh.github.io/chess-academy/',
    runScripts: 'dangerously',
    pretendToBeVisual: true
  });
  const w = dom.window;
  if (seed) w.localStorage.setItem('chess_academy_v1', JSON.stringify(seed));
  const scripts = ['js/vendor/chess.js', 'js/storage.js', 'js/engine.js', 'js/loader.js',
    'js/pieces-data.js', 'js/board.js', 'js/render.js',
    'js/data/courses.js', 'js/data/puzzles.js', 'js/data/openings.js', 'js/data/glossary.js', 'js/data/quizzes.js',
    'js/app.js'];
  scripts.forEach((s) => w.eval(read(s)));
  return w;
}

(async function () {
  /* 1) تحميل بارد: القطع SVG مضمنة تظهر فوراً دون أي صور */
  const w1 = makeWindow(null);
  const holder = w1.document.createElement('div');
  holder.className = 'board';
  w1.document.body.appendChild(holder);
  const board = new w1.BoardUI.Board(holder, {});
  const svgs = holder.querySelectorAll('.piece-el svg.piece-svg');
  ok(svgs.length === 32, 'قطع SVG مضمنة فور إنشاء اللوحة: ' + svgs.length + '/32');
  ok(holder.querySelectorAll('img').length === 0, 'لا عناصر صور في اللوحة (لا اعتماد على الشبكة)');
  ok(w1.PIECES && Object.keys(w1.PIECES).length === 3, 'ثلاث مجموعات قطع مضمنة');
  board.setFen('4k3/8/8/3q4/8/8/8/4K2R w K - 0 1');
  await sleep(320); /* القطع المأخوذة تختفي بحركة تلاشٍ قصيرة */
  ok(holder.querySelectorAll('.piece-el svg.piece-svg').length === 4, 'القطع تُرسم بعد تغيير الوضعية');
  board.setThreatened(true);
  ok(holder.querySelectorAll('.sq.threat').length > 0, 'خريطة المربعات المهددة تعمل');
  board.setThreatened(false);
  ok(holder.querySelectorAll('.sq.threat').length === 0, 'إيقاف المربعات المهددة يعمل');

  /* 2) تسخين المحرك ومهلة الرد مع بديل متزامن */
  let constructions = 0, lastUrl = null, terminated = 0;
  w1.Worker = class {
    constructor(url) { constructions++; lastUrl = url; }
    postMessage(d) {
      if (d.id === 'warmup') { const self = this; setTimeout(() => self.onmessage && self.onmessage({ data: { id: 'warmup' } }), 10); }
      /* طلبات البحث لا يُرد عليها أبداً لمحاكاة التعليق */
    }
    terminate() { terminated++; }
  };
  w1.Engine._setReplyTimeout(300);
  w1.Engine.warmup();
  await sleep(60);
  ok(w1.Engine._isWarmed(), 'تسخين عامل المحرك عند البدء');
  ok(lastUrl === 'js/engine-worker.js', 'مسار العامل نسبي يعمل تحت /chess-academy/: ' + lastUrl);
  const t0 = Date.now();
  const res = await new Promise((resolve) => w1.Engine.bestMoveAsync(
    'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1', 1, 0, resolve));
  const dt = Date.now() - t0;
  ok(res && /^[a-h][1-8][a-h][1-8]/.test(res.uci), 'مهلة الرد تعيد نقلة صالحة بالبديل المتزامن: ' + (res && res.uci));
  ok(dt < 2500, 'لا تعليق: الرد خلال ' + dt + 'ms');
  ok(terminated >= 1, 'أُعيد إنشاء العامل بعد المهلة');

  /* 3) استعادة مباراة محفوظة عند العودة لصفحة اللعب */
  const seed = { playGame: { moves: ['e2e4', 'e7e5', 'g1f3'], fen: '', side: 'w', level: 'medium', clock: true, times: { w: 590, b: 595 }, orientation: 'w', over: false } };
  const w2 = makeWindow(seed);
  w2.location.hash = '#play';
  await sleep(250);
  const ml = w2.document.getElementById('moveList');
  ok(ml && ml.textContent.includes('e4') && ml.textContent.includes('Nf3'), 'استُعيدت نقلات المباراة المحفوظة');
  const status = w2.document.getElementById('playStatus');
  ok(status && status.textContent.includes('استُعيدت'), 'رسالة استعادة المباراة ظاهرة');
  ok(w2.document.querySelectorAll('#playBoard .piece-el svg.piece-svg').length === 32, 'قطع مباراة اللعب مرسومة كاملة');
  ok(!!w2.document.getElementById('playThreat'), 'زر «المهددة» موجود في شريط اللعب');
  const tray = w2.document.querySelector('.captured.tray');
  ok(!!tray, 'صينية القطع المأسورة ظاهرة حتى قبل أول أسر');
  ok(w2.document.body.classList.contains('play-mode'), 'وضع اللعب يلغي تثبيت الترويسة فوق اللوحة');
  w2.document.getElementById('newGame').click();
  await sleep(80);
  const after = JSON.parse(w2.localStorage.getItem('chess_academy_v1'));
  ok(after.playGame === null, '«مباراة جديدة» تمسح المباراة المحفوظة');
  ok(w2.document.getElementById('moveList').textContent.includes('لا توجد نقلات'), 'المباراة الجديدة تبدأ فارغة');

  /* 4) إخفاء شريط التنقل أثناء الدرس + زر المهددة في الألغاز */
  w2.location.hash = '#lesson/basics/l1';
  await sleep(250);
  ok(w2.document.body.classList.contains('lesson-mode'), 'شريط التنقل مخفي أثناء الدرس');
  ok(w2.document.querySelectorAll('#lessonBoard .piece-el svg.piece-svg').length > 0, 'قطع الدرس مرسومة');
  w2.location.hash = '#puzzle/' + w2.PUZZLES[0].id;
  await sleep(250);
  ok(!!w2.document.getElementById('pzThreat'), 'زر «المهددة» موجود في شريط الألغاز');
  ok(!w2.document.body.classList.contains('lesson-mode'), 'شريط التنقل يعود خارج الدرس');

  /* 5) عامل المحرك الحقيقي: importScripts بمسارات نسبية من مجلد js */
  const vm = require('vm');
  let wReply = null;
  const wsandbox = { console, setTimeout, clearTimeout };
  wsandbox.self = wsandbox; wsandbox.globalThis = wsandbox;
  wsandbox.postMessage = (m) => { wReply = m; };
  wsandbox.importScripts = (...files) => files.forEach((f) => vm.runInContext(read(path.join('js', f)), wsandbox));
  vm.createContext(wsandbox);
  vm.runInContext(read('js/engine-worker.js'), wsandbox);
  wsandbox.onmessage({ data: { fen: 'rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq - 0 1', depth: 2, rand: 0, id: 7 } });
  ok(wReply && wReply.id === 7 && /^[a-h][1-8][a-h][1-8]/.test(wReply.uci || ''), 'عامل المحرك يرد بنقلة صالحة: ' + (wReply && wReply.uci));

  /* 6) فحوصات ثابتة: تنقل بلا تمرير وعلامة ٪ */
  const css = read('css/style.css');
  ok(/\.bottom-nav\{[^}]*overflow:hidden/.test(css), 'شريط التنقل بلا تمرير أفقي');
  ok(/\.nav-item\{[^}]*flex:1 1 0/.test(css), 'تبويبات التنقل متساوية العرض');
  ok(read('sw.js').includes("chess-academy-v3") && read('sw.js').includes('pieces-data.js'), 'عامل الخدمة v3 يخزن القطع المضمنة');
  ok(read('js/render.js').includes('٪') && !/['"]%['"]/.test(read('js/render.js')), 'علامة ٪ العربية في الحلقات');

  console.log(failures ? ('فشل اختبار الدخان: ' + failures) : 'نجح اختبار الدخان كاملاً');
  process.exit(failures ? 1 : 0);
})().catch((e) => { console.error('خطأ في اختبار الدخان:', e); process.exit(1); });
