/* أدوات العرض: أيقونات، مدرب، أصوات، تنبيهات */
(function(){
  function esc(s){ return String(s==null?'':s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];}); }
  function icon(name,opts){ return window.Icons? Icons.icon(name,opts||{}) : ''; }
  var ICONS={};
  ['home','route','book','book-open','graduation-cap','puzzle','play','swords','flag','chart','user','more','flame','star','gem','shield','trophy','crown','check','x','settings','target','lightbulb','eye','undo','swap','refresh','clock','medal','sparkles','search','download','upload','trash'].forEach(function(n){ ICONS[n]=icon(n); });
  ICONS.path=ICONS.route; ICONS.analysis=ICONS.chart;
  function coachSVG(){ return window.Icons? Icons.mascot('coach','coach-face') : ''; }
  function coach(text,cls){
    return '<div class="coach">'+coachSVG()+'<div class="coach-bubble '+(cls||'')+'">'+esc(text)+'</div></div>';
  }
  var audioCtx=null;
  function beep(freq,dur,delay){
    try{
      var st=Store.get(); if(st.settings&&st.settings.sound===false) return;
      audioCtx=audioCtx||new (window.AudioContext||window.webkitAudioContext)();
      var t=audioCtx.currentTime+(delay||0);
      var o=audioCtx.createOscillator(), g=audioCtx.createGain();
      o.type='sine'; o.frequency.value=freq;
      g.gain.setValueAtTime(0.12,t); g.gain.exponentialRampToValueAtTime(0.001,t+dur);
      o.connect(g); g.connect(audioCtx.destination); o.start(t); o.stop(t+dur);
    }catch(e){}
  }
  var Sound={
    move:function(){ beep(320,0.08); },
    capture:function(){ beep(200,0.1); beep(140,0.12,0.05); },
    correct:function(){ beep(523,0.12); beep(784,0.16,0.1); },
    wrong:function(){ beep(160,0.2); },
    complete:function(){ beep(523,0.12); beep(659,0.12,0.1); beep(784,0.12,0.2); beep(1046,0.22,0.3); }
  };
  function toast(msg){
    var root=document.getElementById('toastRoot');
    root.innerHTML='<div class="toast">'+esc(msg)+'</div>';
    setTimeout(function(){ root.innerHTML=''; },2600);
  }
  /* ورقة iOS: مقبض سحب، إغلاق بالسحب للأسفل، وتصغير الخلفية */
  function bindSheetDrag(sheet,closeFn){
    if(!sheet) return;
    var startY=0,dy=0,dragging=false;
    function down(e){
      if(e.target.closest('button,input,textarea,select,a,.opt')) return;
      dragging=true; dy=0; startY=e.clientY;
      sheet.style.transition='none';
      try{ sheet.setPointerCapture(e.pointerId); }catch(err){}
    }
    function move(e){
      if(!dragging) return;
      dy=Math.max(0,e.clientY-startY);
      sheet.style.transform='translateY('+dy+'px)';
    }
    function up(){
      if(!dragging) return;
      dragging=false;
      sheet.style.transition='';
      if(dy>90){ closeFn(); return; }
      sheet.style.transform='';
    }
    sheet.addEventListener('pointerdown',down);
    sheet.addEventListener('pointermove',move);
    sheet.addEventListener('pointerup',up);
    sheet.addEventListener('pointercancel',up);
  }
  function modal(html){
    var root=document.getElementById('modalRoot');
    root.innerHTML='<div class="modal-back" id="modalBack"><div class="modal ios-sheet" role="dialog" aria-modal="true"><div class="sheet-grabber" aria-hidden="true"></div><button class="modal-close" id="modalClose" aria-label="إغلاق">'+icon('x')+'</button>'+html+'</div></div>';
    document.body.classList.add('sheet-open');
    document.getElementById('modalBack').addEventListener('click',function(e){ if(e.target===this) closeModal(); });
    document.getElementById('modalClose').addEventListener('click',closeModal);
    bindSheetDrag(root.querySelector('.modal'),closeModal);
  }
  function closeModal(){ document.getElementById('modalRoot').innerHTML=''; document.body.classList.remove('sheet-open'); }
  /* حلقة تقدم SVG حقيقية: viewBox مربع وقوس بـ stroke-dasharray — دائرة دائماً بلا تمدد */
  function ringSVG(pct,size,r,sw){
    var p=Math.min(100,Math.max(0,pct));
    var c=2*Math.PI*r;
    var off=(c*(1-p/100)).toFixed(2);
    var ctr=size/2;
    return '<svg class="ring-svg" viewBox="0 0 '+size+' '+size+'" preserveAspectRatio="xMidYMid meet" aria-hidden="true"><circle class="ring-track" cx="'+ctr+'" cy="'+ctr+'" r="'+r+'" stroke-width="'+sw+'"/><circle class="ring-arc" cx="'+ctr+'" cy="'+ctr+'" r="'+r+'" stroke-width="'+sw+'" stroke-dasharray="'+c.toFixed(2)+'" stroke-dashoffset="'+off+'"/></svg>';
  }
  function progressRing(pct,label){
    return '<div class="ring" role="img" aria-label="'+esc(label)+'">'+ringSVG(pct,84,36,9)+'<b>'+esc(label)+'</b></div>';
  }
  function miniRing(pct){
    return '<span class="mini-ring" role="img" aria-label="'+Math.round(pct)+'٪">'+ringSVG(pct,46,19,5)+'<b>'+Math.round(pct)+'٪</b></span>';
  }
  function copyText(txt,okMsg){
    function done(){ toast(okMsg||'تم النسخ'); }
    if(navigator.clipboard&&navigator.clipboard.writeText){ navigator.clipboard.writeText(txt).then(done,function(){ fallback(); }); }
    else fallback();
    function fallback(){
      var ta=document.createElement('textarea'); ta.value=txt; ta.style.position='fixed'; ta.style.opacity='0';
      document.body.appendChild(ta); ta.select();
      try{ document.execCommand('copy'); done(); }catch(e){ toast('انسخ يدوياً من الحقل'); }
      document.body.removeChild(ta);
    }
  }
  window.UI={ esc:esc, ICONS:ICONS, icon:icon, coach:coach, coachSVG:coachSVG, Sound:Sound, toast:toast, modal:modal, closeModal:closeModal, bindSheetDrag:bindSheetDrag, progressRing:progressRing, miniRing:miniRing, copyText:copyText };
})();
