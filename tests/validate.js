/* اختبارات التحقق: كل وضعية ونقلة في البيانات يجب أن تكون قانونية */
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { Chess } = require(path.join(__dirname, '..', 'js', 'vendor', 'chess.js'));

const root = path.join(__dirname, '..');
const sandbox = { window: {} };
vm.createContext(sandbox);
['courses', 'puzzles', 'openings', 'glossary', 'quizzes'].forEach(function (name) {
  const code = fs.readFileSync(path.join(root, 'js', 'data', name + '.js'), 'utf8');
  vm.runInContext(code, sandbox);
});
const COURSES = sandbox.window.COURSES, PUZZLES = sandbox.window.PUZZLES,
  OPENINGS = sandbox.window.OPENINGS, GLOSSARY = sandbox.window.GLOSSARY, QUIZZES = sandbox.window.QUIZZES;

let errors = 0, checks = 0;
function fail(msg) { errors++; console.log('خطأ:', msg); }
function applyUci(g, u) { return g.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] || 'q' }); }
function checkFen(fen, where) {
  checks++;
  const g = new Chess();
  if (!g.load(fen)) { fail('وضعية غير صالحة في ' + where + ': ' + fen); return null; }
  return g;
}
function checkSeq(fen, seq, where) {
  const g = checkFen(fen, where); if (!g) return null;
  for (const u of seq) { checks++; if (!applyUci(g, u)) { fail('نقلة غير قانونية ' + u + ' في ' + where); return null; } }
  return g;
}

/* الدروس */
let lessons = 0, tasks = 0, replays = 0, quizSteps = 0;
for (const c of COURSES) {
  if (!c.eloMin && c.eloMin !== 0) fail('دورة بلا نطاق تصنيف: ' + c.id);
  for (const l of c.lessons) {
    lessons++;
    if (!l.steps || l.steps.length < 3) fail('درس بخطوات قليلة: ' + l.id);
    for (const s of l.steps) {
      checkFen(s.fen, 'درس ' + l.id);
      if (s.task) { tasks++; checkSeq(s.fen, s.task.solution, 'تمرين درس ' + l.id); }
      if (s.replay) { replays++; checkSeq(s.fen, s.replay.moves, 'إعادة درس ' + l.id); }
      if (s.quiz) { quizSteps++; checks++; if (s.quiz.answer < 0 || s.quiz.answer >= s.quiz.options.length) fail('سؤال درس بإجابة خاطئة: ' + l.id); }
      if (s.arrows) for (const a of s.arrows) { checks++; if (!/^[a-h][1-8]$/.test(a.from) || !/^[a-h][1-8]$/.test(a.to)) fail('سهم غير صالح في ' + l.id); }
    }
  }
}
/* الألغاز */
let matePuzzles = 0;
for (const p of PUZZLES) {
  const g = checkSeq(p.fen, p.solution, 'لغز ' + p.id);
  checks++;
  const start = new Chess(p.fen);
  if (start.turn() !== p.side) fail('جانب اللعب لا يطابق الوضعية في لغز ' + p.id);
  if (p.mate) {
    matePuzzles++; checks++;
    if (!g || !g.in_checkmate()) fail('لغز مات لا ينتهي بمات: ' + p.id);
  }
}
/* الافتتاحيات */
for (const o of OPENINGS) {
  const g = new Chess();
  for (const m of o.moves) {
    checks++;
    const mv = applyUci(g, m.uci);
    if (!mv) { fail('نقلة افتتاحية غير قانونية ' + m.uci + ' في ' + o.id); break; }
    if (mv.san !== m.san) fail('ترميز غير مطابق في ' + o.id + ': ' + m.uci);
  }
}
/* الاختبارات والمعجم */
let quizCount = 0;
for (const k in QUIZZES) for (const q of QUIZZES[k]) { quizCount++; checks++; if (q.answer < 0 || q.answer >= q.options.length) fail('سؤال اختبار بإجابة خاطئة: ' + q.id); }
checks++; if (GLOSSARY.length < 30) fail('المعجم أقل من 30 مصطلحاً');
/* ملفات القطع */
['cburnett', 'merida', 'alpha'].forEach(function (set) {
  ['wK','wQ','wR','wB','wN','wP','bK','bQ','bR','bB','bN','bP'].forEach(function (code) {
    checks++;
    const f = path.join(root, 'assets', 'pieces', set, code + '.svg');
    if (!fs.existsSync(f) || !fs.readFileSync(f, 'utf8').includes('<svg')) fail('ملف قطعة مفقود أو تالف: ' + set + '/' + code);
  });
});
/* القطع المضمنة: يجب أن تطابق الملفات حتى لا يعتمد الرسم على طلبات صور */
vm.runInContext(fs.readFileSync(path.join(root, 'js', 'pieces-data.js'), 'utf8'), sandbox);
['cburnett', 'merida', 'alpha'].forEach(function (set) {
  ['wK','wQ','wR','wB','wN','wP','bK','bQ','bR','bB','bN','bP'].forEach(function (code) {
    checks++;
    const embedded = sandbox.window.PIECES && sandbox.window.PIECES[set] && sandbox.window.PIECES[set][code];
    const fileSvg = fs.readFileSync(path.join(root, 'assets', 'pieces', set, code + '.svg'), 'utf8').trim();
    if (!embedded || embedded !== fileSvg) fail('قطعة مضمنة لا تطابق ملفها: ' + set + '/' + code);
  });
});
console.log('الدورات:', COURSES.length, '| الدروس:', lessons, '| التمارين:', tasks, '| الإعادات:', replays, '| أسئلة الدروس:', quizSteps);
console.log('الألغاز:', PUZZLES.length, '(ماتات:', matePuzzles + ') | الافتتاحيات:', OPENINGS.length, '| أسئلة الاختبارات:', quizCount, '| مصطلحات المعجم:', GLOSSARY.length);
console.log('فحوصات:', checks, '| أخطاء:', errors);
if (errors) { console.log('فشل التحقق'); process.exit(1); }
console.log('نجح التحقق: كل البيانات قانونية');
