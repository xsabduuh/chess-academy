/* لوحة شطرنج احترافية: قطع SVG، حركة سلسة، سحب وإفلات ولمس، أسهم تعليمية، خريطة هجمات */
(function(){
  var GLYPH={k:'♚',q:'♛',r:'♜',b:'♝',n:'♞',p:'♟'};
  var NAMES={k:'ملك',q:'وزير',r:'رخ',b:'فيل',n:'حصان',p:'بيدق'};
  var FILES='abcdefgh';
  function uci(m){ return m.from+m.to+(m.promotion||''); }
  function settings(){ try{ return (window.Store&&Store.get().settings)||{}; }catch(e){ return {}; } }
  var svgUid=0;
  /* قطع SVG مضمنة في js/pieces-data.js: تُحقن داخل الصفحة مباشرة، بلا أي طلب صور */
  function pieceSVG(type,color,setOverride){
    var set=setOverride||settings().pieceSet||'cburnett';
    var code=color+type.toUpperCase();
    var svg=window.PIECES&&PIECES[set]&&PIECES[set][code];
    if(!svg) return '<span class="piece '+color+'">'+GLYPH[type]+'</span>';
    var uid='ps'+(++svgUid);
    return svg.replace(/id="([^"]+)"/g,'id="$1-'+uid+'"')
              .replace(/url\(#([^)]+)\)/g,'url(#$1-'+uid+')')
              .replace('<svg ','<svg class="piece-svg" aria-hidden="true" focusable="false" ');
  }
  function sound(name){ if(window.UI&&UI.Sound&&UI.Sound[name]) UI.Sound[name](); }

  function Board(el,opts){
    opts=opts||{};
    this.el=el;
    this.game=new Chess(opts.fen||undefined);
    this.orientation=opts.orientation||'w';
    this.interactive=opts.interactive!==false;
    this.onMove=opts.onMove||function(){};
    this.canMove=opts.canMove||function(){return true;};
    this.threatenedEnabled=opts.threatened===true;
    this.threatOverride=null;
    this.selected=null; this.legal=[]; this.lastMove=null;
    this.arrows=opts.arrows||[]; this.highlightSq=null;
    this.pieces=[]; this.nextId=1;
    this.drag=null;
    this.build();
    this.syncPieces(false);
    this.renderSquares();
    this.bindPointer();
  }
  Board.prototype.build=function(){
    this.el.innerHTML='<div class="board-grid"></div><div class="pieces-layer"></div><div class="coords-layer"></div><div class="arrows-layer"></div>';
    this.gridEl=this.el.querySelector('.board-grid');
    this.piecesEl=this.el.querySelector('.pieces-layer');
    this.coordsEl=this.el.querySelector('.coords-layer');
    this.arrowsEl=this.el.querySelector('.arrows-layer');
    this.squareEls={};
    for(var r=0;r<8;r++) for(var f=0;f<8;f++){
      var sq=FILES[f]+(8-r);
      var d=document.createElement('div');
      d.className='sq '+(((f+(8-r))%2===1)?'light':'dark');
      d.setAttribute('data-sq',sq);
      this.squareEls[sq]=d;
      this.gridEl.appendChild(d);
    }
  };
  Board.prototype.displayXY=function(sq){
    var f=FILES.indexOf(sq[0]), r=parseInt(sq[1]);
    return { x:this.orientation==='w'? f : 7-f, y:this.orientation==='w'? 8-r : r-1 };
  };
  Board.prototype.sqCenter=function(sq){ var p=this.displayXY(sq); return {x:p.x*100+50,y:p.y*100+50}; };
  Board.prototype.setFen=function(fen){
    var g=new Chess(); if(!g.load(fen)) return false;
    this.game=g; this.selected=null; this.legal=[]; this.lastMove=null;
    this.syncPieces(false); this.renderSquares(); return true;
  };
  Board.prototype.flip=function(){ this.orientation=this.orientation==='w'?'b':'w'; this.layoutGrid(); this.syncPieces(true); this.renderSquares(); this.renderArrows(); };
  Board.prototype.layoutGrid=function(){
    var self=this;
    var ranks=[]; for(var i=0;i<8;i++) ranks.push(this.orientation==='w'? 8-i : i+1);
    var cols=[]; for(var j=0;j<8;j++) cols.push(this.orientation==='w'? j : 7-j);
    ranks.forEach(function(rank){ cols.forEach(function(file){ self.gridEl.appendChild(self.squareEls[FILES[file]+rank]); }); });
  };
  Board.prototype.undo=function(){
    var m=this.game.undo(); this.selected=null; this.legal=[];
    var hist=this.game.history({verbose:true});
    this.lastMove=hist.length? {from:hist[hist.length-1].from,to:hist[hist.length-1].to} : null;
    this.syncPieces(true); this.renderSquares(); return m;
  };
  Board.prototype.moveUci=function(u,durScale){
    var m=this.game.move({from:u.slice(0,2),to:u.slice(2,4),promotion:u[4]||'q'});
    if(m){ this.lastMove={from:m.from,to:m.to}; this.selected=null; this.legal=[]; this.syncPieces(true,durScale); this.renderSquares(); }
    return m;
  };
  /* نبضة ذهبية على مربع الوصول ليرى اللاعب أين لعب المحرك */
  Board.prototype.pulseSquare=function(sq){
    var el=this.squareEls[sq]; if(!el) return;
    el.classList.remove('engine-pulse'); void el.offsetWidth; el.classList.add('engine-pulse');
    setTimeout(function(){ el.classList.remove('engine-pulse'); },950);
  };
  Board.prototype.setArrows=function(arrows){ this.arrows=arrows||[]; this.renderArrows(); };
  Board.prototype.highlight=function(sq){ this.highlightSq=sq; this.renderSquares(); };
  Board.prototype.kingSquare=function(color){
    var b=this.game.board();
    for(var r=0;r<8;r++) for(var f=0;f<8;f++){ var p=b[r][f]; if(p&&p.type==='k'&&p.color===color) return FILES[f]+(8-r); }
    return null;
  };
  /* خريطة هجمات الخصم (هجمات شبه قانونية) */
  Board.prototype.attackMap=function(attackerColor){
    var board=this.game.board(); var map={};
    function add(f,r){ if(f>=0&&f<8&&r>=1&&r<=8) map[FILES[f]+r]=true; }
    function occ(f,r){ if(f<0||f>7||r<1||r>8) return null; return board[8-r][f]; }
    for(var r=1;r<=8;r++) for(var f=0;f<8;f++){
      var p=occ(f,r); if(!p||p.color!==attackerColor) continue;
      var dirs=[];
      if(p.type==='p'){ var dy=p.color==='w'?1:-1; add(f-1,r+dy); add(f+1,r+dy); }
      else if(p.type==='n'){ [[1,2],[2,1],[-1,2],[-2,1],[1,-2],[2,-1],[-1,-2],[-2,-1]].forEach(function(d){ add(f+d[0],r+d[1]); }); }
      else if(p.type==='k'){ for(var dx=-1;dx<=1;dx++) for(var dy2=-1;dy2<=1;dy2++) if(dx||dy2) add(f+dx,r+dy2); }
      else {
        if(p.type==='b'||p.type==='q') dirs=dirs.concat([[1,1],[1,-1],[-1,1],[-1,-1]]);
        if(p.type==='r'||p.type==='q') dirs=dirs.concat([[1,0],[-1,0],[0,1],[0,-1]]);
        dirs.forEach(function(d){ var x=f+d[0], y=r+d[1]; while(x>=0&&x<8&&y>=1&&y<=8){ add(x,y); if(occ(x,y)) break; x+=d[0]; y+=d[1]; } });
      }
    }
    return map;
  };
  Board.prototype.renderSquares=function(){
    this.layoutGrid();
    var showCoords=settings().coords!==false;
    var checkSq=this.game.in_check()? this.kingSquare(this.game.turn()) : null;
    var threats=null, defenderColor=this.game.turn();
    var showThreats=this.threatOverride!=null? this.threatOverride : (this.threatenedEnabled&&settings().threatened);
    if(showThreats){ threats=this.attackMap(defenderColor==='w'?'b':'w'); }
    var board=this.game.board();
    var coordsHtml='';
    for(var sq in this.squareEls){
      var el=this.squareEls[sq];
      var f=FILES.indexOf(sq[0]), r=parseInt(sq[1]);
      var pc=board[8-r][f];
      var cls='sq '+(((f+r)%2===1)?'light':'dark');
      if(this.selected===sq) cls+=' sel';
      if(this.highlightSq===sq) cls+=' hl';
      if(this.lastMove&&(this.lastMove.from===sq||this.lastMove.to===sq)) cls+=' last';
      if(checkSq===sq) cls+=' check';
      if(threats&&threats[sq]) cls+=' threat';
      if(threats&&pc&&pc.color===defenderColor&&threats[sq]) cls+=' under-attack';
      el.className=cls;
      var inner='';
      var disp=this.displayXY(sq);
      /* الإحداثيات في طبقة فوق القطع: لونها يعاكس لون مربعها فتبقى مقروءة والقطع على الحواف */
      var onLight=((f+r)%2===1);
      if(showCoords&&disp.x===0) coordsHtml+='<span class="coord rank '+(onLight?'on-light':'on-dark')+'" style="top:'+(disp.y*12.5)+'%">'+r+'</span>';
      if(showCoords&&disp.y===7) coordsHtml+='<span class="coord file '+(onLight?'on-light':'on-dark')+'" style="left:'+(disp.x*12.5)+'%">'+FILES[f]+'</span>';
      var lm=this.legal.filter(function(m){return m.to===sq;})[0];
      if(lm) inner+= lm.captured||lm.flags.indexOf('e')>=0 ? '<span class="hint-cap"></span>' : '<span class="hint-dot"></span>';
      el.innerHTML=inner;
    }
    if(this.coordsEl) this.coordsEl.innerHTML=coordsHtml;
    this.renderArrows();
  };
  Board.prototype.renderArrows=function(){
    if(!this.arrowsEl) return;
    if(!this.arrows||!this.arrows.length){ this.arrowsEl.innerHTML=''; return; }
    var self=this;
    var svg='<svg class="arrows" viewBox="0 0 800 800" aria-hidden="true"><defs><marker id="ah'+this.nextId+'" markerWidth="8" markerHeight="8" refX="6" refY="3" orient="auto"><path d="M0,0 L7,3 L0,6 Z" fill="#2f8a54"/></marker></defs>';
    this.arrows.forEach(function(a){
      var p1=self.sqCenter(a.from), p2=self.sqCenter(a.to);
      var dx=p2.x-p1.x, dy=p2.y-p1.y, len=Math.sqrt(dx*dx+dy*dy)||1;
      var ex=p2.x-dx/len*18, ey=p2.y-dy/len*18;
      svg+='<line x1="'+p1.x+'" y1="'+p1.y+'" x2="'+ex+'" y2="'+ey+'" stroke="#2f8a54" stroke-width="16" stroke-linecap="round" opacity="0.85" marker-end="url(#ah'+self.nextId+')"/>';
      svg+='<circle cx="'+p2.x+'" cy="'+p2.y+'" r="34" fill="none" stroke="#2f8a54" stroke-width="8" opacity="0.7"/>';
    });
    svg+='</svg>';
    this.arrowsEl.innerHTML=svg;
  };
  Board.prototype.createPieceEl=function(type,color){
    var el=document.createElement('div');
    el.className='piece-el';
    el.setAttribute('aria-label',NAMES[type]);
    el.innerHTML=pieceSVG(type,color);
    this.piecesEl.appendChild(el);
    return el;
  };
  Board.prototype.refreshPieceSet=function(){
    this.pieces.forEach(function(p){ p.el.innerHTML=pieceSVG(p.type,p.color); });
  };
  Board.prototype.setThreatened=function(on){
    this.threatenedEnabled=true;
    this.threatOverride=!!on;
    this.renderSquares();
  };
  Board.prototype.positionPiece=function(p,animate,durScale){
    var d=this.displayXY(p.sq);
    var dist=0;
    if(p._dx!=null){ var ddx=d.x-p._dx, ddy=d.y-p._dy; dist=Math.sqrt(ddx*ddx+ddy*ddy); }
    p._dx=d.x; p._dy=d.y;
    if(!animate){ p.el.style.transition='none'; }
    else if(dist>0){
      /* مدة الانزلاق تتناسب مع المسافة؛ نقلات المحرك أبطأ (durScale) ليراها اللاعب بوضوح */
      var dur=Math.round(Math.min(650,Math.max(180,150+dist*55)*(durScale||1)));
      p.el.style.transitionDuration=dur+'ms,200ms';
      p.el.classList.add('moving');
      if(p.type==='n'){ p.el.style.setProperty('--hop-dur',dur+'ms'); p.el.classList.add('hop'); }
      if(p._moveT) clearTimeout(p._moveT);
      (function(pp){ pp._moveT=setTimeout(function(){ pp.el.classList.remove('moving'); pp.el.classList.remove('hop'); },dur+40); })(p);
    }
    p.el.style.transform='translate('+(d.x*100)+'%,'+(d.y*100)+'%)';
    /* عمود a: إزاحة القطعة قليلاً عن الحافة اليسرى فلا تغطي زاويتها أرقام الصفوف */
    p.el.classList.toggle('edge-a',d.x===0);
    if(!animate){ void p.el.offsetWidth; p.el.style.transition=''; p.el.style.transitionDuration=''; }
  };
  Board.prototype.syncPieces=function(animate,durScale){
    var board=this.game.board();
    var desired={};
    for(var r=0;r<8;r++) for(var f=0;f<8;f++){ var pc=board[r][f]; if(pc) desired[FILES[f]+(8-r)]=pc; }
    var used={};
    var self=this;
    var newPieces=[];
    Object.keys(desired).forEach(function(sq){
      var want=desired[sq];
      var found=null;
      self.pieces.forEach(function(p){ if(!found&&!used[p.id]&&p.sq===sq&&p.type===want.type&&p.color===want.color) found=p; });
      if(!found) self.pieces.forEach(function(p){ if(!found&&!used[p.id]&&p.type===want.type&&p.color===want.color) found=p; });
      var promoSwap=null;
      if(!found&&(sq[1]==='8'||sq[1]==='1')){
        /* ترقية: البيدق نفسه ينزلق إلى مربع الترقية ثم يتحول إلى القطعة الجديدة */
        var wantRank=sq[1]==='8'?'7':'2', wantFile=FILES.indexOf(sq[0]);
        self.pieces.forEach(function(p){
          if(!found&&!used[p.id]&&p.type==='p'&&p.color===want.color&&p.sq[1]===wantRank&&Math.abs(FILES.indexOf(p.sq[0])-wantFile)<=1){ found=p; promoSwap=want.type; }
        });
      }
      if(found){
        used[found.id]=true;
        var moved=found.sq!==sq;
        found.sq=sq;
        self.positionPiece(found,animate&&moved,durScale);
        if(promoSwap){
          found.type=promoSwap;
          (function(pp,nt){
            var wait=animate?Math.round(300*(durScale||1)):0;
            setTimeout(function(){ pp.el.innerHTML=pieceSVG(nt,pp.color); pp.el.setAttribute('aria-label',NAMES[nt]); pp.el.classList.remove('pop-in'); void pp.el.offsetWidth; pp.el.classList.add('pop-in'); },wait);
          })(found,promoSwap);
        }
        newPieces.push(found);
      } else {
        var np={id:self.nextId++,type:want.type,color:want.color,sq:sq,el:self.createPieceEl(want.type,want.color)};
        np.el.classList.add('pop-in');
        self.positionPiece(np,false);
        newPieces.push(np);
      }
    });
    this.pieces.forEach(function(p){
      if(!used[p.id]){
        p.el.classList.add('captured-out');
        (function(el){ setTimeout(function(){ if(el.parentNode) el.parentNode.removeChild(el); },240); })(p.el);
      }
    });
    this.pieces=newPieces;
  };
  Board.prototype.pieceAt=function(sq){
    for(var i=0;i<this.pieces.length;i++) if(this.pieces[i].sq===sq) return this.pieces[i];
    return null;
  };
  Board.prototype.squareFromEvent=function(e){
    var rect=this.el.getBoundingClientRect();
    var x=(e.clientX-rect.left)/rect.width, y=(e.clientY-rect.top)/rect.height;
    if(x<0||x>=1||y<0||y>=1) return null;
    var dx=Math.floor(x*8), dy=Math.floor(y*8);
    var f=this.orientation==='w'? dx : 7-dx;
    var r=this.orientation==='w'? 8-dy : dy+1;
    return FILES[f]+r;
  };
  Board.prototype.select=function(sq){
    this.selected=sq;
    this.legal=this.game.moves({square:sq,verbose:true});
    this.renderSquares();
    if(sq) sound('move');
  };
  Board.prototype.clearSelection=function(){ this.selected=null; this.legal=[]; this.renderSquares(); };
  Board.prototype.tryMoveTo=function(sq){
    var cand=this.legal.filter(function(m){return m.to===sq;});
    if(!cand.length) return false;
    var self=this;
    var promo=cand.filter(function(m){return m.promotion;});
    if(promo.length){
      this.askPromotion(this.game.turn(),function(p){
        var m=self.game.move({from:self.selected,to:sq,promotion:p});
        self.afterMove(m);
      });
      return true;
    }
    var mv=this.game.move({from:this.selected,to:sq});
    this.afterMove(mv);
    return true;
  };
  Board.prototype.afterMove=function(m){
    if(!m) return;
    this.lastMove={from:m.from,to:m.to}; this.selected=null; this.legal=[];
    this.syncPieces(true); this.renderSquares();
    if(m.captured) sound('capture'); else sound('move');
    if(this.game.in_check()) sound('correct');
    this.onMove(m,uci(m),this.game);
  };
  Board.prototype.bindPointer=function(){
    if(!this.interactive) return;
    var self=this;
    this.el.style.touchAction='none';
    this.el.addEventListener('pointerdown',function(e){
      if(!self.canMove(self.game)) return;
      var sq=self.squareFromEvent(e); if(!sq) return;
      if(self.selected&&self.tryMoveTo(sq)){ e.preventDefault(); return; }
      var piece=self.game.get(sq);
      if(piece&&piece.color===self.game.turn()){
        self.select(sq);
        var p=self.pieceAt(sq);
        self.drag={sq:sq,piece:p,startX:e.clientX,startY:e.clientY,active:false,pointerId:e.pointerId};
        if(p){ p.el.classList.add('lifted'); }
        try{ self.el.setPointerCapture(e.pointerId); }catch(err){}
        e.preventDefault();
      } else {
        self.clearSelection();
      }
    });
    this.el.addEventListener('pointermove',function(e){
      var d=self.drag; if(!d||e.pointerId!==d.pointerId) return;
      var dx=e.clientX-d.startX, dy=e.clientY-d.startY;
      if(!d.active&&Math.sqrt(dx*dx+dy*dy)>6) d.active=true;
      if(d.active&&d.piece){
        var rect=self.el.getBoundingClientRect();
        var px=(e.clientX-rect.left)/rect.width*800, py=(e.clientY-rect.top)/rect.height*800;
        d.piece.el.style.transition='none';
        d.piece.el.style.transform='translate('+(px-50)+'%,'+(py-50)+'%) scale(1.12)';
      }
    });
    function endPointer(e){
      var d=self.drag; if(!d||e.pointerId!==d.pointerId) return;
      self.drag=null;
      if(d.piece){ d.piece.el.classList.remove('lifted'); d.piece.el.style.transition=''; }
      if(d.active){
        var sq=self.squareFromEvent(e);
        if(sq&&sq!==d.sq&&self.selected===d.sq&&self.tryMoveTo(sq)) return;
        if(d.piece) self.positionPiece(d.piece,true);
        if(sq&&sq!==d.sq){
          var piece=self.game.get(sq);
          if(piece&&piece.color===self.game.turn()) self.select(sq); else self.clearSelection();
        }
      }
    }
    this.el.addEventListener('pointerup',endPointer);
    this.el.addEventListener('pointercancel',endPointer);
  };
  Board.prototype.askPromotion=function(color,cb){
    var root=document.getElementById('modalRoot');
    var btns=['q','r','b','n'].map(function(p){
      return '<button class="promo-btn" data-p="'+p+'" aria-label="'+NAMES[p]+'">'+pieceSVG(p,color)+'</button>';
    }).join('');
    root.innerHTML='<div class="modal-back"><div class="modal"><h3 style="text-align:center">اختر قطعة الترقية</h3><div class="promo-row">'+btns+'</div><p class="muted small" style="text-align:center">غالباً الوزير هو الاختيار الأقوى.</p></div></div>';
    var bs=root.querySelectorAll('.promo-btn');
    for(var i=0;i<bs.length;i++) bs[i].addEventListener('click',function(){ root.innerHTML=''; cb(this.getAttribute('data-p')); });
  };
  function capturedHTML(game){
    var start={p:8,n:2,b:2,r:2,q:1};
    var count={w:{p:0,n:0,b:0,r:0,q:0},b:{p:0,n:0,b:0,r:0,q:0}};
    var b=game.board();
    for(var r=0;r<8;r++) for(var f=0;f<8;f++){ var p=b[r][f]; if(p&&p.type!=='k') count[p.color][p.type]++; }
    function missing(color){ var s=''; ['q','r','b','n','p'].forEach(function(t){ var n=Math.max(0,start[t]-count[color][t]); for(var i=0;i<n;i++) s+='<span class="cap-piece">'+pieceSVG(t,color)+'</span>'; }); return s; }
    function mat(color){ var s=0; ['p','n','b','r','q'].forEach(function(t){ s+=count[color][t]*Engine.VAL[t]; }); return s; }
    var diff=Math.round((mat('w')-mat('b'))/100);
    return { byWhite:missing('b'), byBlack:missing('w'), diff:diff };
  }
  function moveListHTML(game){
    var h=game.history(); if(!h.length) return '<p class="muted small">لا توجد نقلات بعد.</p>';
    var html='<table>';
    for(var i=0;i<h.length;i+=2){
      html+='<tr><td class="num">'+(i/2+1)+'.</td><td class="mv-cell mv-w'+(i===h.length-1?' cur':'')+'">'+h[i]+'</td><td class="mv-cell mv-b'+(i+1===h.length-1?' cur':'')+'">'+(h[i+1]||'')+'</td></tr>';
    }
    return html+'</table>';
  }
  window.BoardUI={ Board:Board, GLYPH:GLYPH, NAMES:NAMES, capturedHTML:capturedHTML, moveListHTML:moveListHTML, uci:uci, pieceSVG:pieceSVG };
})();
