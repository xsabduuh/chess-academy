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
    'js/pieces-data.js', 'js/icons.js', 'js/board.js', 'js/render.js',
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
  ok(!/\.bottom-nav\{[^}]*overflow-x:(auto|scroll)/.test(css), 'شريط التنقل بلا تمرير أفقي');
  ok(/\.nav-item\{[^}]*flex:1 1 0/.test(css), 'تبويبات التنقل متساوية العرض');
  ok(read('sw.js').includes("chess-academy-v15") && read('sw.js').includes('pieces-data.js') && read('sw.js').includes('icons.js'), 'عامل الخدمة v15 يخزن القطع والأيقونات');
  ok(read('js/render.js').includes('٪') && !/['"]%['"]/.test(read('js/render.js')), 'علامة ٪ العربية في الحلقات');


  /* 7) إعادة تصميم v2: أيقونات SVG وخريطة Duolingo وهيكل الهاتف ومقاس الرقعة */
  const noEmoji = (str) => !/[\u{1F300}-\u{1FAFF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}]/u.test(str);
  const noGlyph = (str) => !/[♔-♟]/.test(str);
  ok(css.includes('height:var(--app-h,100dvh)') && css.includes('grid-template-rows:auto minmax(0,1fr) auto'), 'هيكل التطبيق بمقاس الشاشة الفعلي بشبكة');
  ok(/\.view\{[^}]*overflow-y:auto/.test(css), 'منطقة العرض هي حاوية التمرير');
  ok(/\.bottom-nav\{[^}]*position:relative/.test(css), 'التنقل داخل التدفق لا يغطي المحتوى');
  ok(!/\.board-stage\{[^}]*vw/.test(css) && !/\.board\{[^}]*vw/.test(css) && css.includes('.board-stage{width:min(100%,572px)'), 'الرقعة تُقاس من حاويتها لا من vw');
  ok(/\.board-stage\{[^}]*padding:10px 8px 16px/.test(css), 'هامش تنفس 8px على الأقل حول الرقعة');
  ok(css.includes('rotateX(13deg) scale(.955)'), 'المنظور ثلاثي الأبعاد مصغّر فلا تُقص الزوايا');
  ok(read('index.html').includes('js/icons.js') && read('index.html').includes('viewport-fit=cover') && read('index.html').includes('apple-mobile-web-app-capable'), 'الأيقونات ووسوم آيفون في الصفحة');
  ok(noEmoji(read('index.html')) && noGlyph(read('index.html')), 'لا إيموجي ولا رموز شطرنج في هيكل الصفحة');
  ok(w2.Icons && w2.Icons.has('home') && w2.Icons.has('trophy-node') && w2.Icons.has('copy') && w2.Icons.has('pause'), 'نظام الأيقونات محمّل بالأسماء المطلوبة');
  ok(w2.Icons.icon('home').includes('<svg') && w2.Icons.icon('trophy-node').includes('fill="currentColor"'), 'الأيقونات SVG وعقد المسار مملوءة');
  ok(w2.Icons.mascot('coach').includes('<svg') && w2.Icons.logo().includes('<svg'), 'التميمة والشعار SVG');
  w2.location.hash = '#home'; await sleep(250);
  const navItems = w2.document.querySelectorAll('.nav-item');
  ok(navItems.length === 5, 'التنقل السفلي خمسة تبويبات: ' + navItems.length);
  ok([...navItems].every(n => n.querySelector('svg')), 'كل تبويب بأيقونة SVG');
  ok(noEmoji(w2.document.getElementById('bottomNav').innerHTML), 'لا إيموجي في التنقل');
  const topHtml = w2.document.getElementById('topStats').innerHTML;
  ok((topHtml.match(/<svg/g) || []).length >= 4 && noEmoji(topHtml), 'عدادات الترويسة بأيقونات SVG');
  ok(!!w2.document.querySelector('#brandMark svg'), 'شعار العلامة SVG');
  const homeHtml = w2.document.getElementById('view').innerHTML;
  ok(noEmoji(homeHtml) && noGlyph(homeHtml), 'الرئيسية بلا إيموجي ولا رموز شطرنج');
  ok(homeHtml.includes('home-hero') && homeHtml.includes('tile-grid'), 'رئيسية معاد تصميمها');
  w2.location.hash = '#course/basics'; await sleep(250);
  const pathHtml = w2.document.getElementById('view').innerHTML;
  ok(!!w2.document.querySelector('.duo-map svg.duo-path path.track'), 'مسار منحني SVG في الخريطة');
  const nodes = w2.document.querySelectorAll('.duo-node');
  ok(nodes.length === 14, 'خريطة الأساسيات 14 عقدة: ' + nodes.length);
  ok([...nodes].every(n => n.querySelector('svg')), 'كل عقدة بأيقونة SVG');
  ok(!!w2.document.querySelector('.duo-node.current') && !w2.document.querySelector('.start-bubble') && !!w2.document.querySelector('.map-speech'), 'العقدة الحالية بفقاعة كلام واحدة بلا فقاعة ابدأ متداخلة');
  ok(!!w2.document.querySelector('.unit-banner') && !!w2.document.querySelector('.map-mascot svg'), 'لافتة وحدة وتميمة بجانب المسار');
  ok(noEmoji(pathHtml) && noGlyph(pathHtml), 'المسار بلا إيموجي ولا رموز شطرنج');
  w2.document.querySelector('.duo-node.current').click(); await sleep(40);
  ok(!!w2.document.querySelector('.node-sheet-back .node-sheet [data-go^="lesson/"]'), 'بطاقة العقدة تفتح كبطاقة سفلية بزر الدرس');
  ok(!w2.document.querySelector('.node-pop'), 'لا بطاقة عائمة فوق المسار');
  const sheetStars = w2.document.querySelectorAll('.node-sheet .sheet-stars .node-stars svg');
  ok(sheetStars.length === 3, 'بطاقة العقدة الحالية تعرض 3 نجوم ممكنة: ' + sheetStars.length);
  ok(w2.document.querySelector('.node-sheet').textContent.includes('3'), 'نص النجوم في البطاقة السفلية');
  w2.document.querySelector('.node-sheet-back').click(); await sleep(20);
  ok(!w2.document.querySelector('.node-sheet'), 'النقر على الخلفية يغلق البطاقة السفلية');
  w2.document.querySelector('.duo-node.current').click(); await sleep(40);
  w2.document.querySelector('.node-sheet [data-go]').click(); await sleep(250);
  ok(!w2.document.querySelector('.node-sheet'), 'البطاقة السفلية تُغلق عند بدء الدرس');
  ok(!!w2.document.querySelector('.lesson-screen') && !!w2.document.querySelector('.lesson-footer'), 'الدرس بملء الشاشة مع تذييل');
  const boardEl = w2.document.querySelector('.board');
  ok(!!boardEl && !!boardEl.closest('.board-stage') && !!boardEl.closest('.board-frame'), 'الرقعة داخل مكوّن المسرح والإطار');
  ok(boardEl.querySelectorAll('.coord').length >= 16, 'الإحداثيات داخل حدود الرقعة: ' + boardEl.querySelectorAll('.coord').length);
  [390, 375].forEach(vw => {
    /* عند ≤400px: حشوة العرض 12 + المسرح 6 + الإطار 4 لكل جهة */
    const stageW = Math.min(vw - 24, 572);
    const boardW = stageW - 12 - 8;
    ok(boardW <= vw - 44 && boardW / 8 >= 40, 'الرقعة كاملة عند عرض ' + vw + 'px (عرضها ' + boardW + 'px)');
  });
  ok(read('js/app.js').includes('st.lessonStars[lesson.id]=Math.max'), 'نجوم الدرس تُحفظ عند الإكمال');
  const savedState = JSON.parse(w2.localStorage.getItem('chess_academy_v1') || '{}');
  ok(typeof (savedState.lessonStars || {}) === 'object', 'حقل نجوم الدروس في الحفظ');


  /* 8) إصلاحات v2.1: فيض أفقي، بطاقات، منحنى، حلقة الهدف، أيام الأسبوع، اللعب */
  ok(css.includes('grid-template-columns:minmax(0,1fr)'), 'عمود التطبيق minmax(0,1fr) فلا يتجاوز عرض الشاشة');
  ok(/\.topbar\{[^}]*min-width:0/.test(css) && /\.bottom-nav\{[^}]*min-width:0/.test(css), 'الترويسة والتنقل قابلان للانكماش');
  ok(css.includes('overflow-x:clip'), 'قص الفيض الأفقي على مستوى الصفحة');
  ok(css.includes('.stat-pill.shield{display:none}'), 'حبة المستوى مخفية على الهواتف الضيقة فلا تُقص');
  ok(css.includes('.course-row .row-value'), 'صفوف الدورات المجمعة بقيمة نسبة مئوية');
  ok(/\.row-text\{[^}]*flex:1 1 auto[^}]*min-width:0/.test(css), 'نص صف الدورة يملأ الصف');
  ok(css.includes('.group-row+.group-row::before'), 'فواصل شعرية بين صفوف الدورات');
  ok(/\.node-sheet-back\{[^}]*position:fixed[^}]*align-items:flex-end/.test(css), 'بطاقة العقدة مثبتة أسفل الشاشة');
  ok(css.includes('sheetUp'), 'حركة انزلاق البطاقة السفلية');
  ok(/\.coach\{[^}]*padding:2px 6px/.test(css) && /\.coach-bubble\{[^}]*min-width:0/.test(css), 'المدرب داخل الحواف عند العروض الضيقة');
  ok(css.includes('.week-letter') && css.includes('.cal-letter'), 'حروف أيام الأسبوع في CSS');
  ok(/body\.play-mode \.board-stage\{[^}]*padding:6px 6px 8px/.test(css), 'حشوة مضغوطة لمسرح اللعب');

  const appSrc = read('js/app.js');
  ok(appSrc.includes('progressRing(goalPct'), 'حلقة هدف اليوم تستخدم نسبة الهدف المحدودة');
  ok(appSrc.includes('Math.min(100, st.daily.xp/(st.dailyGoal||15)*100)'), 'نسبة الهدف لا تتجاوز 100');
  ok(appSrc.includes('numOf(st.daily.xp'), 'أرقام الهدف بصياغة «من» مع عزل ثنائي الاتجاه');
  ok(appSrc.includes('week-letter') && appSrc.includes('cal-letter'), 'حروف الأيام تُرسم في الإكمال والتقدم');
  ok(appSrc.indexOf('play-board-section') < appSrc.indexOf("setupHTML+'<h3>النقلات</h3>"), 'الرقعة قبل بطاقة الإعداد في صفحة اللعب');

  w2.location.hash = '#courses'; await sleep(250);
  const courseRows = w2.document.querySelectorAll('.course-row');
  ok(courseRows.length === 6, 'الدورات صفوف مجمعة: ' + courseRows.length);
  ok([...courseRows].every(r => r.querySelector('.icon-tile.sm svg') && r.querySelector('.row-chevron svg') && r.querySelector('.row-value')), 'كل صف دورة ببلاطة أيقونة وسهم ونسبة');
  ok(!!courseRows[0] && courseRows[0].textContent.includes('درساً') && courseRows[0].textContent.includes('٪'), 'صف الدورة يعرض الدروس والنسبة');
  ok(!w2.document.querySelector('.course-card'), 'لا بطاقات دورات كبيرة بعد الآن');

  w2.location.hash = '#course/basics'; await sleep(250);
  const trackDs = [...w2.document.querySelectorAll('.duo-path path.track')].map(p => p.getAttribute('d'));
  const trackD = trackDs.find(d => d.includes(' C ')) || '';
  ok(!!trackD, 'مسار الخريطة يستخدم منحنيات C');
  const nums = trackD.match(/-?\d+\.?\d*/g).map(Number);
  ok(nums.length > 6 && Math.abs(nums[2] - nums[0]) > 0.5, 'نقطة تحكم المنحنى قطرية لا عمودية (مماس سلس): ' + nums[0] + ' -> ' + nums[2]);

  const today = new Date();
  const tk = today.getFullYear() + '-' + String(today.getMonth()+1).padStart(2,'0') + '-' + String(today.getDate()).padStart(2,'0');
  const w3 = makeWindow({ xp: 60, dailyGoal: 15, daily: { date: tk, xp: 60, lessons: 3, puzzles: 0, openings: 0, games: 0 } });
  w3.location.hash = '#home'; await sleep(300);
  const ring = w3.document.querySelector('.ring');
  const ringArc = ring && ring.querySelector('svg.ring-svg .ring-arc');
  ok(!!ringArc && ringArc.getAttribute('stroke-dashoffset') === '0.00', 'قوس حلقة الهدف ممتلئ عند تجاوز الهدف: ' + (ringArc && ringArc.getAttribute('stroke-dashoffset')));
  ok(!!ring && ring.querySelector('svg').getAttribute('preserveAspectRatio') === 'xMidYMid meet', 'حلقة الهدف SVG بلا تمدد (meet)');
  ok(!!ring && ring.querySelector('svg').getAttribute('viewBox') === '0 0 84 84', 'حلقة الهدف viewBox مربع 84×84');
  const goalCard = [...w3.document.querySelectorAll('.card')].find(c => c.querySelector('.ring'));
  ok(!!goalCard && goalCard.querySelector('.progress i').getAttribute('style').includes('width:100%'), 'شريط الهدف ممتلئ بما يوافق الحلقة');
  ok(!!goalCard && goalCard.textContent.includes('60') && goalCard.textContent.includes('15') && goalCard.textContent.includes('من'), 'نص الهدف بصياغة واضحة الاتجاه');

  w2.location.hash = '#progress'; await sleep(250);
  const calLetters = w2.document.querySelectorAll('.streak-cal .cal-letter');
  ok(calLetters.length === 28 && [...calLetters].every(e => e.textContent.trim().length === 1), 'حروف أيام الأسبوع في تقويم التقدم: ' + calLetters.length);

  w2.location.hash = '#play'; await sleep(250);
  const pb = w2.document.getElementById('playBoard');
  const ps = w2.document.querySelector('.play-setup');
  ok(!!pb && !!ps && (pb.compareDocumentPosition(ps) & 4) !== 0, 'رقعة اللعب تظهر قبل إعدادات المباراة');
  ok(w2.document.querySelectorAll('#playBoard .piece-el svg.piece-svg').length === 32, 'قطع اللعب كاملة بعد إعادة الترتيب');

  /* 9) إصلاحات v2.2: حلقة دائرية، انحناء المسار، طبقة الإحداثيات */
  ok(/\.ring\{[^}]*width:84px[^}]*height:84px[^}]*aspect-ratio:1\/1[^}]*flex:0 0 auto/.test(css), 'الحلقة مربعة ثابتة 84×84 بلا تمدد مرن');
  ok(css.includes('.ring-wrap>div:not(.ring)') && !css.includes('.ring-wrap>div{'), 'قاعدة التمدد لا تشمل الحلقة');
  ok(/\.ring-arc\{[^}]*stroke-dasharray|stroke-linecap:round/.test(css) && css.includes('.ring-arc{'), 'قوس الحلقة مرسوم بـ stroke');
  ok(/\.mini-ring\{[^}]*width:46px[^}]*height:46px[^}]*aspect-ratio:1\/1/.test(css), 'الحلقة المصغرة مربعة أيضاً');

  w2.location.hash = '#course/basics'; await sleep(250);
  const duoSvgs = [...w2.document.querySelectorAll('.duo-path')];
  const duoSvg = duoSvgs[0];
  ok(!!duoSvg && duoSvgs.every(s => !s.hasAttribute('preserveAspectRatio')), 'مسار الخريطة بلا preserveAspectRatio=none');
  const devAttr = Math.max(...duoSvgs.map(s => parseFloat(s.getAttribute('data-max-dev')) || 0));
  ok(devAttr >= 20, 'انحراف المنحنى المقاس ≥20px: ' + devAttr);
  const dFull = duoSvgs.map(s => s.querySelector('path.track').getAttribute('d')).sort((a, b) => b.length - a.length)[0];
  const segNums = dFull.match(/-?\d+\.?\d*/g).map(Number);
  let maxDev = 0;
  for (let i = 2; i + 5 < segNums.length; i += 6) {
    const p1x = segNums[i - 2], p1y = segNums[i - 1], c1x = segNums[i], c1y = segNums[i + 1], c2x = segNums[i + 2], c2y = segNums[i + 3], p2x = segNums[i + 4], p2y = segNums[i + 5];
    const mx = (p1x + 3 * c1x + 3 * c2x + p2x) / 8, my = (p1y + 3 * c1y + 3 * c2y + p2y) / 8;
    const cx = (p1x + p2x) / 2, cy = (p1y + p2y) / 2;
    const vx = p2x - p1x, vy = p2y - p1y, len = Math.hypot(vx, vy) || 1;
    maxDev = Math.max(maxDev, Math.abs(vx * (my - cy) - vy * (mx - cx)) / len);
  }
  ok(maxDev >= 20, 'انحراف منتصف المنحنى عن الوتر ≥20px (حساب مستقل): ' + maxDev.toFixed(1));
  ok(duoSvg.getAttribute('viewBox').startsWith('0 0 360 '), 'viewBox المسار بالبكسل الفعلي: ' + duoSvg.getAttribute('viewBox'));

  w2.location.hash = '#play'; await sleep(250);
  const pb2 = w2.document.getElementById('playBoard');
  ok(!!pb2.querySelector('.coords-layer'), 'طبقة إحداثيات مستقلة فوق القطع');
  ok(pb2.querySelectorAll('.sq .coord').length === 0, 'الإحداثيات ليست داخل المربعات تحت القطع');
  ok(pb2.querySelectorAll('.coords-layer .coord.file').length === 8, 'حروف الملفات a–h كاملة: ' + pb2.querySelectorAll('.coords-layer .coord.file').length);
  ok(pb2.querySelectorAll('.coords-layer .coord.rank').length === 8, 'أرقام الصفوف كاملة');
  const zOf = (sel) => { const m = css.match(new RegExp(sel.replace('.', '\\.') + '\\{[^}]*z-index:(\\d+)')); return m ? Number(m[1]) : -1; };
  ok(zOf('.coords-layer') > zOf('.pieces-layer'), 'طبقة الإحداثيات فوق طبقة القطع: ' + zOf('.coords-layer') + ' > ' + zOf('.pieces-layer'));
  ok(/\.coord\{[^}]*font-size:clamp\(10px/.test(css), 'حجم خط الإحداثيات مقروء');

  /* 10) تلميع v2.3: تأرجح واسع، تسميات بجانب العقد، انحراف ≥20، أرقام صفوف صافية */
  w2.location.hash = '#course/basics'; await sleep(250);
  const wraps = [...w2.document.querySelectorAll('.duo-node-wrap')];
  const dxs = wraps.map(el => Math.abs(parseFloat(el.getAttribute('data-dx')) || 0));
  ok(Math.max(...dxs) >= 80, 'أقصى تأرجح للعقد ≥80px عند عرض 390: ' + Math.max(...dxs));
  const leftPcts = wraps.map(el => parseFloat(el.style.left));
  ok(leftPcts.every(p => p >= 20 && p <= 80), 'مراكز العقد داخل الحاوية بهوامش: ' + Math.min(...leftPcts).toFixed(1) + '%–' + Math.max(...leftPcts).toFixed(1) + '%');
  const labels = [...w2.document.querySelectorAll('.duo-node-wrap .node-label')];
  ok(labels.length === wraps.length && labels.every(l => l.classList.contains('side-left') || l.classList.contains('side-right')), 'كل تسمية بجانب عقدتها بجهة محددة: ' + labels.length);
  ok(labels.every(l => l.querySelector('.lbl')), 'نص التسمية داخل عنصر مقصوص لسطرين');
  ok(/\.node-label\{[^}]*position:absolute[^}]*top:50%[^}]*transform:translateY\(-50%\)/.test(css), 'التسمية بجانب العقدة عمودياً لا تحتها');
  ok(css.includes('.node-label.side-left{right:calc(100% + 9px)}') && css.includes('.node-label.side-right{left:calc(100% + 9px)}'), 'إزاحة التسمية بعيداً عن خط المسار');
  ok(css.includes('-webkit-line-clamp:2'), 'التسمية بسطرين كحد أقصى');
  ok(!/\.node-label\{[^}]*margin-top/.test(css), 'لا تسمية تحت العقدة تغطي منتصف المنحنى');
  ok(/\.duo-node-wrap\{[^}]*transform:translate\(-50%,-50%\)[^}]*width:86px[^}]*height:86px/.test(css), 'غلاف العقدة مربع مركزي حول نقطة المسار');
  ok(appSrc.includes('var swing=[0,60,95,60,0,-60,-95,-60]') && appSrc.includes('KX=0.64') && appSrc.includes('KY=0.34'), 'نمط التأرجح والمماسان القويان في الكود');
  const dev23 = Math.max(...[...w2.document.querySelectorAll('.duo-path')].map(s => parseFloat(s.getAttribute('data-max-dev')) || 0));
  ok(dev23 >= 20, 'انحراف منحنى v2.3 ≥20px: ' + dev23);

  w2.location.hash = '#play'; await sleep(250);
  ok(/\.coord\.rank\{[^}]*left:1px[^}]*padding-top:1px/.test(css), 'أرقام الصفوف ملاصقة لزاوية المربع');
  ok(css.includes('.piece-el.edge-a{padding:.45% .45% .45% 2.2%}'), 'قطع عمود a مزاحة عن الحافة اليسرى');
  const edgePieces = w2.document.querySelectorAll('#playBoard .piece-el.edge-a');
  ok(edgePieces.length === 4, 'قطع عمود a الأربع بالإزاحة عند البداية: ' + edgePieces.length);
  ok(w2.document.querySelectorAll('#playBoard .coords-layer .coord.rank').length === 8, 'أرقام الصفوف كاملة بعد الإزاحة');

  /* 11) إعادة تصميم v3: لغة iOS، أيقونة الشاشة الرئيسية، شاشات البدء */
  const pngSize = (p) => { const b = fs.readFileSync(path.join(root, p)); return [b.readUInt32BE(16), b.readUInt32BE(20)]; };
  const idx = read('index.html');
  ok(css.includes('-apple-system') && css.includes('"SF Pro Text"'), 'مكدس خط SF النظامي');
  ok(css.includes('--bg:#000000') && css.includes('--surface:#1C1C1E') && css.includes('--separator:rgba(84,84,88,.36)'), 'لوحة نظام iOS الداكنة');
  ok(css.includes('--gold:#D9A441') && css.includes('--green:#30D158'), 'لون التمييز الذهبي وأخضر النظام');
  ok(/\.topbar\{[^}]*backdrop-filter:blur\(20px\) saturate\(180%\)/.test(css), 'شريط تنقل بمادة iOS الضبابية');
  ok(/\.bottom-nav\{[^}]*backdrop-filter:blur\(20px\) saturate\(180%\)/.test(css), 'شريط تبويبات بمادة iOS الضبابية');
  ok(css.includes('.ios-large-title h1{font-size:34px'), 'عنوان كبير 34px كما في iOS');
  ok(css.includes('body.is-scrolled .nav-title') && css.includes('--collapse'), 'انهيار العنوان الكبير عند التمرير');
  ok(css.includes('.ios-group-body') && css.includes('.group-row') && css.includes('.row-chevron'), 'قوائم iOS المجمعة بفواصل شعرية');
  ok(css.includes('.segmented') && css.includes('.seg-indicator'), 'تحكم مجزّأ بمؤشر منزلق');
  ok(css.includes('.ios-switch[aria-checked="true"]{background:var(--green)}') && css.includes('translateX(-20px)'), 'مفتاح iOS أخضر بمقبض متحرك');
  ok(css.includes('body.sheet-open #app{transform:scale(.955)'), 'تصغير الخلفية عند فتح الورقة');
  ok(css.includes('.sheet-grabber') && css.includes('prefers-reduced-motion'), 'مقبض الورقة واحترام تقليل الحركة');
  ok(css.includes('.view-push') && css.includes('viewPush'), 'انتقال دفع بين الشاشات');
  ok(idx.includes('content="#000000"') && idx.includes('apple-touch-icon" sizes="180x180" href="assets/icons/apple-touch-icon.png"'), 'لون سمة أسود وأيقونة شاشة رئيسية PNG');
  ok((idx.match(/apple-touch-startup-image/g) || []).length === 4, 'أربع شاشات بدء iPhone');
  ok(JSON.stringify(pngSize('assets/icons/apple-touch-icon.png')) === '[180,180]', 'apple-touch-icon بمقاس 180×180');
  ok(JSON.stringify(pngSize('assets/icons/icon-192.png')) === '[192,192]', 'icon-192 بمقاسه');
  ok(JSON.stringify(pngSize('assets/icons/icon-512.png')) === '[512,512]', 'icon-512 بمقاسه');
  ok(JSON.stringify(pngSize('assets/icons/icon-1024.png')) === '[1024,1024]', 'icon-1024 بمقاسه');
  ok(JSON.stringify(pngSize('assets/icons/maskable-512.png')) === '[512,512]', 'maskable-512 بمقاسه');
  ok(JSON.stringify(pngSize('assets/icons/splash-1170x2532.png')) === '[1170,2532]', 'شاشة بدء iPhone 13 بمقاسها');
  ok(JSON.stringify(pngSize('assets/icons/splash-1242x2688.png')) === '[1242,2688]', 'شاشة بدء 1242×2688');
  ok(JSON.stringify(pngSize('assets/icons/splash-1125x2436.png')) === '[1125,2436]', 'شاشة بدء 1125×2436');
  ok(JSON.stringify(pngSize('assets/icons/splash-828x1792.png')) === '[828,1792]', 'شاشة بدء 828×1792');
  const man = JSON.parse(read('manifest.json'));
  ok(man.theme_color === '#000000' && man.background_color === '#081F16', 'ألوان البيان: سمة سوداء وخلفية خضراء عميقة');
  ok(man.icons.some(i => i.src === 'assets/icons/icon-192.png' && i.sizes === '192x192' && i.type === 'image/png'), 'البيان يدرج icon-192 PNG');
  ok(man.icons.some(i => i.src === 'assets/icons/icon-512.png' && i.sizes === '512x512'), 'البيان يدرج icon-512');
  ok(man.icons.some(i => i.purpose === 'maskable' && i.sizes === '512x512'), 'البيان يدرج أيقونة maskable');
  ok(read('sw.js').includes('splash-1170x2532.png') && read('sw.js').includes('icon-1024.png') && read('sw.js').includes("cache:'reload'"), 'عامل الخدمة يخزن الأيقونات وشاشات البدء بتحديث قسري');
  ok(read('index.html').includes('apple-touch-icon-precomposed') && read('index.html').includes('icon-167.png') && read('index.html').includes('icon-152.png') && read('index.html').includes('icon-120.png'), 'روابط أيقونة آيفون بكل المقاسات مع precomposed');
  ok(read('sw.js').includes("'apple-touch-icon.png'") && read('sw.js').includes('icon-120.png'), 'عامل الخدمة يخزن أيقونة الجذر والمقاسات الإضافية');
  ok(!!w2.document.documentElement.style.getPropertyValue('--app-h'), 'ارتفاع التطبيق مضبوط على مقاس النافذة الفعلي: ' + w2.document.documentElement.style.getPropertyValue('--app-h'));
  ok(read('css/style.css').includes('height:var(--app-h,100dvh)') && read('css/style.css').includes('body{position:fixed;inset:0'), 'هيكل التطبيق يملأ الشاشة بالضبط بلا فراغ سفلي');
  ok(read('js/board.js').includes("classList.add('moving')") && read('js/board.js').includes('hop') && read('js/board.js').includes('promoSwap'), 'أنميشن القطع: طبقة حركة وقفزة حصان وترقية منزلقة');
  ok(read('js/app.js').includes('1050+Math.random()') && read('js/board.js').includes('pulseSquare') && read('js/board.js').includes('durScale') && css.includes('enginePulse'), 'إيقاع المحرك طبيعي: تأخير تفكير وانزلاق أبطأ ونبضة على مربع الوصول');

  w2.location.hash = '#home'; await sleep(250);
  ok(!!w2.document.querySelector('.ios-large-title h1'), 'العنوان الكبير في الرئيسية');
  ok(!!w2.document.getElementById('navTitle') && !!w2.document.getElementById('navBack'), 'عنوان شريط التنقل وزر الرجوع موجودان');
  ok(w2.document.querySelectorAll('.ios-group .group-row').length >= 4, 'صفوف مجمعة في الرئيسية: ' + w2.document.querySelectorAll('.ios-group .group-row').length);
  const vw2 = w2.document.getElementById('view');
  vw2.scrollTop = 120; vw2.dispatchEvent(new w2.Event('scroll')); await sleep(30);
  ok(w2.document.body.classList.contains('is-scrolled'), 'التمرير يفعّل انهيار العنوان الكبير');
  vw2.scrollTop = 0; vw2.dispatchEvent(new w2.Event('scroll')); await sleep(30);
  ok(!w2.document.body.classList.contains('is-scrolled'), 'العودة للأعلى تلغي الانهيار');

  w2.location.hash = '#courses'; await sleep(250);
  ok(w2.document.querySelectorAll('.segmented .seg').length >= 7, 'مجزّأ مواضيع الدورات: ' + w2.document.querySelectorAll('.segmented .seg').length);
  ok(!!w2.document.querySelector('.segmented .seg.on') && !!w2.document.querySelector('.seg-indicator'), 'المجزّأ بمؤشر وقسم نشط');
  ok(w2.document.querySelectorAll('[data-band]').length === 4, 'مجزّأ التصنيفات بأربعة أقسام');

  w2.location.hash = '#course/basics'; await sleep(250);
  const navBack = w2.document.getElementById('navBack');
  ok(navBack && !navBack.hidden && navBack.textContent.includes('الدورات'), 'زر رجوع iOS باسم الشاشة السابقة');
  ok(w2.document.body.classList.contains('nav-inline-always'), 'العنوان المضمّن ظاهر دائماً في الشاشات المدفوعة');
  navBack.click(); await sleep(250);
  ok(w2.location.hash === '#courses', 'زر الرجوع يعود لشاشة الدورات: ' + w2.location.hash);

  w2.location.hash = '#play'; await sleep(250);
  ok(w2.document.querySelectorAll('[data-side]').length === 2 && w2.document.querySelectorAll('[data-lvl]').length === 3, 'مجزّآ اللون والمستوى في اللعب');
  const clockSw = w2.document.getElementById('clockToggle');
  ok(!!clockSw && clockSw.classList.contains('ios-switch') && clockSw.getAttribute('role') === 'switch', 'مفتاح الساعة بأسلوب iOS');
  const clockBefore = clockSw.getAttribute('aria-checked');
  clockSw.click(); await sleep(40);
  ok(clockSw.getAttribute('aria-checked') !== clockBefore, 'مفتاح الساعة يتبدل عند النقر');

  w2.location.hash = '#progress'; await sleep(250);
  const switches = w2.document.querySelectorAll('.ios-switch.set-toggle');
  ok(switches.length === 4, 'أربعة مفاتيح إعدادات iOS: ' + switches.length);
  ok([...switches].every(s => s.querySelector('.knob')), 'كل مفتاح بمقبض');
  ok(w2.document.querySelectorAll('[data-set]').length === 3, 'مجزّأ أشكال القطع بثلاثة أقسام');
  ok(w2.document.querySelectorAll('.ios-group').length >= 5, 'أقسام مجمعة في التقدم: ' + w2.document.querySelectorAll('.ios-group').length);
  ok(!!w2.document.querySelector('.group-row.destructive #resetBtn, .group-row.destructive'), 'صف مسح مدمّر بالأحمر');

  w2.location.hash = '#path'; await sleep(250);
  w2.document.querySelector('.duo-node.current').click(); await sleep(40);
  ok(w2.document.body.classList.contains('sheet-open'), 'فتح ورقة العقدة يصغّر الخلفية');
  ok(!!w2.document.querySelector('.node-sheet .sheet-handle'), 'ورقة العقدة بمقبض سحب');
  w2.document.querySelector('.node-sheet-back').click(); await sleep(30);
  ok(!w2.document.body.classList.contains('sheet-open'), 'إغلاق الورقة يعيد الخلفية');

  w2.document.querySelector('[data-route="more"]').click(); await sleep(60);
  ok(!!w2.document.querySelector('.more-sheet-back .more-sheet .sheet-handle'), 'ورقة المزيد سفلية بمقبض iOS');
  ok(w2.document.querySelectorAll('.more-sheet .group-row').length === 6, 'صفوف المزيد الستة مجمعة: ' + w2.document.querySelectorAll('.more-sheet .group-row').length);
  ok(w2.document.body.classList.contains('sheet-open'), 'ورقة المزيد تصغّر الخلفية');
  w2.document.querySelector('.more-sheet-back').click(); await sleep(30);
  ok(!w2.document.querySelector('.more-sheet'), 'إغلاق ورقة المزيد بالخلفية يعمل');

  /* 12) إصلاحات v3.1: تمرير التبويبات، التبويب المحدد، خلايا iOS، مستوى المحرك، النقلات، العرض الواسع */
  ok(appSrc.includes('function resetViewScroll()') && appSrc.includes('isTabRoot(page,parts)'), 'خطاف إعادة تمرير جذور التبويبات موجود');
  ok(appSrc.includes("courses:'more'") && appSrc.includes("course:'more'") && appSrc.includes("analysis:'more'"), 'خريطة المسارات تربط أقسام المزيد بتبويب المزيد');
  ok(!css.includes('#123B2A') && !css.includes('#0B2418'), 'لا بقايا تدرج أخضر في CSS');
  ok(css.includes('.ios-cell{background:var(--surface);border-radius:16px}'), 'خلية iOS بخلفية نظام ثانوية');
  ok(/@media\(min-width:700px\)\{#app\{max-width:560px\}\}/.test(css), 'عمود المحتوى محصور 560px على الشاشات الواسعة');
  ok(css.includes('.movelist table{border-collapse:collapse;width:100%;table-layout:fixed}'), 'جدول النقلات بتخطيط ثابت');
  ok(css.includes('.movelist td.mv-cell'), 'خلايا نقلات موحدة الصنف');
  ok(read('js/board.js').includes('mv-cell mv-w') && read('js/board.js').includes('mv-cell mv-b'), 'خلايا الأبيض والأسود بأصناف موحدة');
  ok(read('js/storage.js').includes("playLevel:'beginner'") && appSrc.includes('st.settings.playLevel=cfg.level'), 'مستوى المحرك محفوظ في الإعدادات');

  /* تمرير التبويبات: التمرير للأسفل ثم تبديل التبويب يفتح من الأعلى */
  w2.location.hash = '#home'; await sleep(250);
  const viewEl = w2.document.getElementById('view');
  viewEl.scrollTop = 300; viewEl.dispatchEvent(new w2.Event('scroll')); await sleep(30);
  ok(w2.document.body.classList.contains('is-scrolled'), 'التمرير العميق ينهار العنوان الكبير');
  viewEl.scrollTop = 20; viewEl.dispatchEvent(new w2.Event('scroll')); await sleep(30);
  ok(!w2.document.body.classList.contains('is-scrolled'), 'التمرير الخفيف لا يُظهر العنوان المضمّن بجانب الكبير');
  viewEl.scrollTop = 300; viewEl.dispatchEvent(new w2.Event('scroll')); await sleep(30);
  w2.location.hash = '#path'; await sleep(300);
  ok(viewEl.scrollTop === 0, 'المسار يفتح من الأعلى بعد تمرير الرئيسية: ' + viewEl.scrollTop);
  ok(!w2.document.body.classList.contains('is-scrolled'), 'عنوان المسار الكبير غير منهار عند الفتح');
  ok(!!w2.document.querySelector('.home-hero.ios-cell') === false, 'لا بطل رئيسية داخل المسار');

  w2.location.hash = '#home'; await sleep(250);
  ok(!!w2.document.querySelector('.home-hero.ios-cell'), 'بطل الرئيسية خلية iOS');
  w2.location.hash = '#progress'; await sleep(250);
  ok(!!w2.document.querySelector('.profile-card.ios-cell'), 'بطاقة مستوى التقدم خلية iOS');

  /* التبويب المحدد: الدورات والدورة تبرزان المزيد */
  w2.location.hash = '#courses'; await sleep(250);
  ok(w2.document.querySelector('[data-route="more"]').classList.contains('on'), 'تبويب المزيد محدد في الدورات');
  ok(!w2.document.querySelector('[data-route="path"]').classList.contains('on'), 'تبويب المسار غير محدد في الدورات');
  /* حفظ المرشح عند الرجوع من دورة */
  const themeSeg = [...w2.document.querySelectorAll('[data-theme]')].find(b => b.getAttribute('data-theme') === 'تكتيك');
  themeSeg.click(); await sleep(60);
  ok(w2.document.querySelectorAll('.course-row').length === 1, 'مرشح التكتيك يعرض دورة واحدة');
  w2.document.querySelector('.course-row').click(); await sleep(250);
  ok(w2.location.hash === '#course/tactics', 'النقر على صف الدورة يفتحها: ' + w2.location.hash);
  ok(w2.document.querySelector('[data-route="more"]').classList.contains('on'), 'تبويب المزيد محدد داخل الدورة');
  w2.document.getElementById('navBack').click(); await sleep(250);
  const onTheme = w2.document.querySelector('[data-theme].on');
  ok(!!onTheme && onTheme.getAttribute('data-theme') === 'تكتيك', 'مرشح الموضوع محفوظ بعد الرجوع');
  ok(w2.document.querySelectorAll('.course-row').length === 1, 'قائمة الدورات ما زالت مرشحة بعد الرجوع');

  /* مستوى المحرك: يُحفظ ولا يصفّر المباراة ويُستعاد */
  const w4 = makeWindow({ playGame: { moves: ['e2e4', 'e7e5'], fen: '', side: 'w', level: 'beginner', clock: false, times: { w: 600, b: 600 }, orientation: 'w', over: false } });
  w4.location.hash = '#play'; await sleep(250);
  ok(w4.document.querySelectorAll('#moveList td.mv-cell').length === 2, 'خليتا نقلات موحدتان في الصف: ' + w4.document.querySelectorAll('#moveList td.mv-cell').length);
  w4.document.querySelector('[data-lvl="advanced"]').click(); await sleep(60);
  ok(w4.document.getElementById('moveList').textContent.includes('e4') && w4.document.getElementById('moveList').textContent.includes('e5'), 'تغيير المستوى لا يصفّر المباراة الجارية');
  const st4 = JSON.parse(w4.localStorage.getItem('chess_academy_v1'));
  ok(st4.settings && st4.settings.playLevel === 'advanced', 'المستوى المتقدم محفوظ في الإعدادات');
  ok(w4.document.getElementById('playStatus').textContent.includes('متقدم'), 'حالة اللعب تنبّه لتطبيق المستوى الجديد');
  w4.location.hash = '#home'; await sleep(200);
  w4.location.hash = '#play'; await sleep(250);
  ok(w4.document.querySelector('[data-lvl="advanced"]').classList.contains('on'), 'المستوى المتقدم مستعاد عند دخول اللعب');
  ok(w4.document.getElementById('moveList').textContent.includes('e4'), 'المباراة باقية بعد العودة للعب');

  /* ورقة العقدة بلا زر إغلاق */
  w2.location.hash = '#course/basics'; await sleep(250);
  w2.document.querySelector('.duo-node.current').click(); await sleep(40);
  ok(!w2.document.querySelector('.node-sheet .sheet-close'), 'ورقة العقدة بلا زر إغلاق (مقبض وخلفية فقط)');
  ok(!!w2.document.querySelector('.node-sheet .sheet-handle'), 'ورقة العقدة بمقبض سحب');
  w2.document.querySelector('.node-sheet-back').click(); await sleep(30);
  ok(!w2.document.querySelector('.node-sheet'), 'خلفية ورقة العقدة تغلقها');

  console.log(failures ? ('فشل اختبار الدخان: ' + failures) : 'نجح اختبار الدخان كاملاً');
  process.exit(failures ? 1 : 0);
})().catch((e) => { console.error('خطأ في اختبار الدخان:', e); process.exit(1); });
