/* أدوات العرض: أيقونات، مدرب، أصوات، تنبيهات */
(function(){
  function esc(s){ return String(s==null?'':s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];}); }
  var ICONS={
    home:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 11l9-8 9 8"/><path d="M5 10v10h14V10"/></svg>',
    path:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="5" cy="19" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="19" cy="5" r="2"/><path d="M6.5 17.5l4-4M13.5 10.5l4-4" stroke-dasharray="3 3"/></svg>',
    book:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 4h13a3 3 0 013 3v13H7a3 3 0 01-3-3z"/><path d="M4 17a3 3 0 013-3h13"/></svg>',
    puzzle:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4"/><circle cx="12" cy="12" r="1" fill="currentColor"/></svg>',
    play:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9"/><path d="M10 8l6 4-6 4z" fill="currentColor"/></svg>',
    flag:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M5 21V4"/><path d="M5 4h12l-2 4 2 4H5"/></svg>',
    chart:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 20V10M10 20V4M16 20v-8M22 20H2"/></svg>',
    user:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="8" r="4"/><path d="M4 21c1-4 4-6 8-6s7 2 8 6"/></svg>',
    trophy:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M7 4h10v5a5 5 0 01-10 0z"/><path d="M7 5H4a3 3 0 003 4M17 5h3a3 3 0 01-3 4M12 14v3M8 21h8M12 17v4"/></svg>',
    star:'<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2l3 6.5 7 .8-5.2 4.8L18.2 21 12 17.5 5.8 21l1.4-6.9L2 9.3l7-.8z"/></svg>',
    flame:'<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2s5 4.5 5 10a5 5 0 01-10 0c0-2 1-3.5 2-5 .5 1.5 1.5 2.5 3 3-.5-3 0-6 0-8z"/></svg>',
    gem:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M6 3h12l3 6-9 12L3 9z"/><path d="M3 9h18M12 21L8 9l2.5-6M12 21l4-12-2.5-6"/></svg>'
  };
  function coachSVG(){
    return '<svg class="coach-face" viewBox="0 0 64 64" role="img" aria-label="المدرب">'+
      '<circle cx="32" cy="32" r="30" fill="#1d6a45"/><circle cx="32" cy="32" r="30" fill="none" stroke="#d9a441" stroke-width="3"/>'+
      '<text x="32" y="40" font-size="30" text-anchor="middle" fill="#f7f1de">♞</text>'+
      '<circle cx="25" cy="26" r="2.4" fill="#12291c"/><circle cx="39" cy="26" r="2.4" fill="#12291c"/>'+
      '<path d="M26 47q6 4 12 0" stroke="#f7f1de" stroke-width="2.5" fill="none" stroke-linecap="round"/></svg>';
  }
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
  function modal(html){
    var root=document.getElementById('modalRoot');
    root.innerHTML='<div class="modal-back" id="modalBack"><div class="modal">'+html+'</div></div>';
    document.getElementById('modalBack').addEventListener('click',function(e){ if(e.target===this) closeModal(); });
  }
  function closeModal(){ document.getElementById('modalRoot').innerHTML=''; }
  function progressRing(pct,label){
    return '<div class="ring" style="--p:'+Math.min(100,Math.max(0,pct))+'"><b>'+esc(label)+'</b></div>';
  }
  function miniRing(pct){
    return '<span class="mini-ring" style="--p:'+Math.min(100,Math.max(0,pct))+'"><b>'+Math.round(pct)+'٪</b></span>';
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
  window.UI={ esc:esc, ICONS:ICONS, coach:coach, coachSVG:coachSVG, Sound:Sound, toast:toast, modal:modal, closeModal:closeModal, progressRing:progressRing, miniRing:miniRing, copyText:copyText };
})();
