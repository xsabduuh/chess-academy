/* عامل المحرك: بحث ألفا-بيتا في خيط منفصل حتى لا تتجمد الواجهة أو الحركات */
importScripts('vendor/chess.js', 'engine.js');
self.onmessage = function (e) {
  var d = e.data || {};
  try {
    var game = new Chess(d.fen);
    var res = Engine.bestMove(game, d.depth || 2, d.rand || 0);
    if (!res) { self.postMessage({ id: d.id, uci: null }); return; }
    self.postMessage({
      id: d.id,
      uci: res.move.from + res.move.to + (res.move.promotion || ''),
      san: res.san,
      score: res.score
    });
  } catch (err) {
    self.postMessage({ id: d.id, uci: null, error: String(err) });
  }
};
