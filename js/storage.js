/* حفظ التقدم في متصفح الجهاز فقط */
(function(){
  var KEY='chess_academy_v1';
  function todayKey(d){ d=d||new Date(); return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0'); }
  function defaults(){
    return { xp:0, gems:0, lessonsDone:{}, lessonStars:{}, quizBest:{}, activity:{}, lastActive:null, streak:0, bestStreak:0,
      settings:{ boardTheme:'classic', sound:true, playLevel:'beginner', playSide:'w' }, plan:null, dailyGoal:15,
      daily:{ date:null, xp:0, lessons:0, puzzles:0, openings:0, games:0 },
      puzzles:{ attempts:0, correct:0, rating:600, streak:0, bestStreak:0, solved:{}, mistakes:[], dailyDone:{} },
      openings:{}, games:{ played:0, won:0, lost:0, drawn:0 }, playGame:null, createdAt:todayKey() };
  }
  function load(){
    try{
      var raw=localStorage.getItem(KEY);
      if(!raw) return defaults();
      var data=JSON.parse(raw);
      var d=defaults();
      for(var k in d){ if(data[k]===undefined) data[k]=d[k]; }
      if(!data.puzzles) data.puzzles=d.puzzles;
      return data;
    }catch(e){ return defaults(); }
  }
  var state=load();
  function save(){ try{ localStorage.setItem(KEY, JSON.stringify(state)); }catch(e){} }
  function touchDay(){
    var t=todayKey();
    if(state.lastActive!==t){
      var y=new Date(); y.setDate(y.getDate()-1);
      if(state.lastActive===todayKey(y)) state.streak=(state.streak||0)+1; else state.streak=1;
      state.lastActive=t;
      if(state.streak>(state.bestStreak||0)) state.bestStreak=state.streak;
    }
    state.activity[t]=(state.activity[t]||0)+1;
  }
  function ensureDaily(){
    var t=todayKey();
    if(!state.daily||state.daily.date!==t) state.daily={date:t,xp:0,lessons:0,puzzles:0,openings:0,games:0};
  }
  function addXP(n){ state.xp+=n; state.gems=(state.gems||0)+Math.max(1,Math.round(n/5)); touchDay(); ensureDaily(); state.daily.xp+=n; save(); return state.xp; }
  function bump(kind){ ensureDaily(); state.daily[kind]=(state.daily[kind]||0)+1; touchDay(); save(); }
  function level(){ return Math.floor(Math.sqrt(state.xp/100))+1; }
  function levelProgress(){
    var l=level(); var cur=(l-1)*(l-1)*100; var next=l*l*100;
    return { level:l, pct: next>cur? Math.round((state.xp-cur)/(next-cur)*100):0, toNext: Math.max(0,next-state.xp) };
  }
  window.Store={
    get:function(){ ensureDaily(); return state; }, save:save, addXP:addXP, bump:bump, touchDay:touchDay, level:level, levelProgress:levelProgress, todayKey:todayKey,
    reset:function(){ state=defaults(); save(); },
    exportJSON:function(){ return JSON.stringify(state,null,2); },
    importJSON:function(txt){
      var data=JSON.parse(txt); if(!data||typeof data!=='object') throw new Error('bad');
      var d=defaults(); for(var k in d){ if(data[k]===undefined) data[k]=d[k]; }
      state=data; save();
    }
  };
})();
