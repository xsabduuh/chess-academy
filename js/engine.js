/* محرك شطرنج بسيط: بحث مع تقليم وتقييم مادة ومواضع قطع */
(function(){
  var VAL={p:100,n:320,b:330,r:500,q:900,k:20000};
  var PST={
    p:[0,0,0,0,0,0,0,0,50,50,50,50,50,50,50,50,10,10,20,30,30,20,10,10,5,5,10,25,25,10,5,5,0,0,0,20,20,0,0,0,5,-5,-10,0,0,-10,-5,5,5,10,10,-20,-20,10,10,5,0,0,0,0,0,0,0,0],
    n:[-50,-40,-30,-30,-30,-30,-40,-50,-40,-20,0,0,0,0,-20,-40,-30,0,10,15,15,10,0,-30,-30,5,15,20,20,15,5,-30,-30,0,15,20,20,15,0,-30,-30,5,10,15,15,10,5,-30,-40,-20,0,5,5,0,-20,-40,-50,-40,-30,-30,-30,-30,-40,-50],
    b:[-20,-10,-10,-10,-10,-10,-10,-20,-10,0,0,0,0,0,0,-10,-10,0,5,10,10,5,0,-10,-10,5,5,10,10,5,5,-10,-10,0,10,10,10,10,0,-10,-10,10,10,10,10,10,10,-10,-10,5,0,0,0,0,5,-10,-20,-10,-10,-10,-10,-10,-10,-20],
    r:[0,0,0,0,0,0,0,0,5,10,10,10,10,10,10,5,-5,0,0,0,0,0,0,-5,-5,0,0,0,0,0,0,-5,-5,0,0,0,0,0,0,-5,-5,0,0,0,0,0,0,-5,-5,0,0,0,0,0,0,-5,0,0,0,5,5,0,0,0],
    q:[-20,-10,-10,-5,-5,-10,-10,-20,-10,0,0,0,0,0,0,-10,-10,0,5,5,5,5,0,-10,-5,0,5,5,5,5,0,-5,0,0,5,5,5,5,0,-5,-10,5,5,5,5,5,0,-10,-10,0,5,0,0,0,0,-10,-20,-10,-10,-5,-5,-10,-10,-20],
    k:[-30,-40,-40,-50,-50,-40,-40,-30,-30,-40,-40,-50,-50,-40,-40,-30,-30,-40,-40,-50,-50,-40,-40,-30,-30,-40,-40,-50,-50,-40,-40,-30,-20,-30,-30,-40,-40,-30,-30,-20,-10,-20,-20,-20,-20,-20,-20,-10,20,20,0,0,0,0,20,20,20,30,10,0,0,10,30,20]
  };
  function evaluate(game){
    if(game.in_checkmate()) return game.turn()==='w' ? -100000 : 100000;
    if(game.in_draw()||game.in_stalemate()||game.insufficient_material()) return 0;
    var board=game.board(); var score=0;
    for(var r=0;r<8;r++) for(var f=0;f<8;f++){
      var pc=board[r][f]; if(!pc) continue;
      var idx = pc.color==='w' ? (7-r)*8+f : r*8+f;
      var v=VAL[pc.type]+(PST[pc.type]?PST[pc.type][idx]:0);
      score += pc.color==='w' ? v : -v;
    }
    return score;
  }
  function orderMoves(game,moves){
    return moves.sort(function(a,b){
      var va=(a.captured?VAL[a.captured]*10-VAL[a.piece]:0)+(a.promotion?900:0);
      var vb=(b.captured?VAL[b.captured]*10-VAL[b.piece]:0)+(b.promotion?900:0);
      return vb-va;
    });
  }
  function search(game,depth,alpha,beta){
    if(depth===0) return evaluate(game);
    var moves=orderMoves(game,game.moves({verbose:true}));
    if(moves.length===0) return evaluate(game);
    var white=game.turn()==='w';
    var best=white?-Infinity:Infinity;
    for(var i=0;i<moves.length;i++){
      game.move(moves[i]);
      var sc=search(game,depth-1,alpha,beta);
      game.undo();
      if(white){ if(sc>best)best=sc; if(sc>alpha)alpha=sc; }
      else { if(sc<best)best=sc; if(sc<beta)beta=sc; }
      if(beta<=alpha) break;
    }
    return best;
  }
  function bestMove(game,depth,randomness){
    var moves=orderMoves(game,game.moves({verbose:true}));
    if(!moves.length) return null;
    var white=game.turn()==='w';
    var scored=[];
    for(var i=0;i<moves.length;i++){
      game.move(moves[i]);
      var sc=depth<=1? evaluate(game) : search(game,depth-1,-Infinity,Infinity);
      game.undo();
      if(randomness) sc += (Math.random()*2-1)*randomness;
      scored.push({move:moves[i],score:sc});
    }
    scored.sort(function(a,b){ return white? b.score-a.score : a.score-b.score; });
    var pick=scored[0];
    if(randomness && scored.length>2 && Math.random()<0.25) pick=scored[Math.min(2,scored.length-1)];
    return { move:pick.move, score:pick.score, san:pick.move.san };
  }
  /* بحث غير متزامن عبر عامل ويب حتى لا تتجمد الواجهة، مع بديل متزامن عند الحاجة */
  var worker=null, workerFailed=false, reqSeq=0, pending={}, warmed=false;
  var REPLY_TIMEOUT=4000;
  function uciOf(m){ return m.from+m.to+(m.promotion||''); }
  function syncSearch(fen,depth,rand){
    var g=new Chess(fen); var r=bestMove(g,depth,rand);
    return r? {uci:uciOf(r.move),san:r.san,score:r.score} : null;
  }
  function killWorker(){
    if(worker){ try{ worker.terminate(); }catch(e){} }
    worker=null; warmed=false;
  }
  function flushPendingWithFallback(){
    var ids=Object.keys(pending);
    ids.forEach(function(id){
      var p=pending[id]; delete pending[id];
      if(p.timer) clearTimeout(p.timer);
      p.cb(syncSearch(p.fen,p.depth,p.rand));
    });
  }
  function ensureWorker(){
    if(workerFailed || typeof Worker==='undefined' || typeof window==='undefined') return null;
    if(worker) return worker;
    try{
      worker=new Worker('js/engine-worker.js');
      worker.onmessage=function(e){
        var d=e.data; if(!d) return;
        if(d.id==='warmup'){ warmed=true; return; }
        var p=pending[d.id]; if(!p) return;
        delete pending[d.id];
        if(p.timer) clearTimeout(p.timer);
        p.cb(d.uci? d : syncSearch(p.fen,p.depth,p.rand));
      };
      worker.onerror=function(){ killWorker(); workerFailed=true; flushPendingWithFallback(); };
      return worker;
    }catch(e){ workerFailed=true; return null; }
  }
  /* تسخين العامل عند بدء التطبيق حتى لا تنتظر أول مباراة تحميله */
  function warmup(){
    var w=ensureWorker();
    if(!w||warmed) return;
    try{ w.postMessage({fen:'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1',depth:1,rand:0,id:'warmup'}); }catch(e){}
  }
  function bestMoveAsync(fen,depth,rand,cb){
    var w=ensureWorker();
    if(w){
      var id=++reqSeq;
      var timer=setTimeout(function(){
        if(!pending[id]) return;
        delete pending[id];
        /* لا رد في الوقت المحدد: أعد إنشاء العامل وابحث متزامناً لهذه النقلة */
        killWorker();
        cb(syncSearch(fen,depth,rand));
      },REPLY_TIMEOUT);
      pending[id]={cb:cb,fen:fen,depth:depth,rand:rand||0,timer:timer};
      try{ w.postMessage({fen:fen,depth:depth,rand:rand||0,id:id}); return; }
      catch(e){ clearTimeout(timer); delete pending[id]; killWorker(); workerFailed=true; }
    }
    setTimeout(function(){ cb(syncSearch(fen,depth,rand)); },0);
  }
  var root=(typeof window!=='undefined')? window : self;
  root.Engine={ evaluate:evaluate, bestMove:bestMove, bestMoveAsync:bestMoveAsync, warmup:warmup, VAL:VAL,
    _setReplyTimeout:function(ms){ REPLY_TIMEOUT=ms; }, _isWarmed:function(){ return warmed; } };
})();
