/* أكاديمية الشطرنج: تطبيق عربي شخصي بلا تسجيل دخول، كل المحتوى مجاني */
(function(){
  var view=document.getElementById('view');
  var esc=UI.esc;
  var timers=[];
  function later(fn,ms){ var t=setTimeout(fn,ms); timers.push(t); return t; }
  function clearTimers(){ timers.forEach(clearTimeout); timers=[]; }
  function S(){ return Store.get(); }
  function courseById(id){ return COURSES.filter(function(c){return c.id===id;})[0]; }
  function lessonById(cid,lid){ var c=courseById(cid); if(!c) return null; return c.lessons.filter(function(l){return l.id===lid;})[0]; }
  function courseProgress(c){ var done=c.lessons.filter(function(l){return S().lessonsDone[l.id];}).length; return {done:done,total:c.lessons.length,pct:c.lessons.length?done/c.lessons.length*100:0}; }
  function nextLesson(){
    for(var i=0;i<COURSES.length;i++){ var c=COURSES[i];
      for(var j=0;j<c.lessons.length;j++){ if(!S().lessonsDone[c.lessons[j].id]) return {course:c,lesson:c.lessons[j]}; } }
    return null;
  }
  function dailyPuzzle(){
    var now=new Date(); var seed=now.getFullYear()*372+(now.getMonth()+1)*31+now.getDate();
    var sorted=PUZZLES.slice().sort(function(a,b){ return a.rating-b.rating; });
    return sorted[seed%sorted.length];
  }
  var NAV=[
    ['home','الرئيسية','home'],['path','المسار','route'],['puzzles','الألغاز','puzzle'],
    ['play','العب','swords'],['more','المزيد','more']
  ];
  function I(name,opts){ return UI.icon(name,opts||{}); }
  function courseIconName(c){ return {basics:'pawn',tactics:'lightning',strategy:'compass',openings:'flag',endgames:'castle',calculation:'brain'}[c.id]||'book-open'; }
  function courseTone(c){ return {basics:'green',tactics:'orange',strategy:'blue',openings:'purple',endgames:'green',calculation:'red'}[c.id]||''; }
  function courseTile(c,cls){ return '<span class="icon-tile '+courseTone(c)+' '+(cls||'')+'">'+I(courseIconName(c),{duotone:true})+'</span>'; }
  function numOf(a,b){ return '<bdi class="num-pair">'+a+'</bdi> من <bdi class="num-pair">'+b+'</bdi>'; }
  /* ألوان نظام iOS للوحدات والعقد */
  function courseIOSColor(c){ return {basics:'#30D158',tactics:'#FF9F0A',strategy:'#BF5AF2',openings:'#0A84FF',endgames:'#40C8E0',calculation:'#FF375F'}[c.id]||c.color||'#30D158'; }
  /* ===== عناصر iOS: عنوان كبير، شريط تنقل، مجزّأ، مفتاح، قوائم مجمعة ===== */
  function largeTitle(title,sub){
    return '<div class="ios-large-title"><h1>'+esc(title)+'</h1>'+(sub?'<p class="lt-sub">'+esc(sub)+'</p>':'')+'</div>';
  }
  function setNav(title,backRoute,backLabel){
    var t=document.getElementById('navTitle'); if(t) t.textContent=title||'أكاديمية الشطرنج';
    var back=document.getElementById('navBack'); var mark=document.getElementById('brandMark');
    if(back){
      if(backRoute){
        back.hidden=false;
        back.innerHTML=I('chevron-right')+'<span>'+esc(backLabel||'رجوع')+'</span>';
        back.onclick=function(){ go(backRoute); };
        if(mark) mark.style.display='none';
      } else {
        back.hidden=true; back.onclick=null;
        if(mark) mark.style.display='';
      }
    }
    document.body.classList.toggle('nav-inline-always',!!backRoute);
  }
  function segmentedHTML(items,active,attr,cls){
    return '<div class="segmented '+(cls||'')+'" role="tablist"><span class="seg-indicator" aria-hidden="true"></span>'+
      items.map(function(it){
        var v=typeof it==='string'? it : it.v, label=typeof it==='string'? it : it.label;
        return '<button type="button" role="tab" aria-selected="'+(v===active)+'" class="seg '+(v===active?'on':'')+'" '+attr+'="'+esc(v)+'">'+esc(label)+'</button>';
      }).join('')+'</div>';
  }
  function bindSegmented(root){
    (root||document).querySelectorAll('.segmented').forEach(function(seg){
      var ind=seg.querySelector('.seg-indicator'); var on=seg.querySelector('.seg.on');
      if(!ind||!on) return;
      function place(animate){
        if(!animate) ind.style.transition='none';
        ind.style.width=on.offsetWidth+'px';
        ind.style.transform='translateX('+(on.offsetLeft-2)+'px)';
        if(!animate){ void ind.offsetWidth; ind.style.transition=''; }
      }
      place(false);
      requestAnimationFrame(function(){ place(true); });
    });
  }
  function switchRow(key,on,label,desc,iconName,tone){
    return '<div class="group-row switch-row"><span class="icon-tile sm '+(tone||'')+'">'+I(iconName||'settings',{duotone:true})+'</span>'+
      '<span class="row-text"><b>'+esc(label)+'</b>'+(desc?'<small>'+esc(desc)+'</small>':'')+'</span>'+
      '<button type="button" class="ios-switch set-toggle" role="switch" aria-checked="'+(!!on)+'" data-k="'+key+'" aria-label="'+esc(label)+'"><span class="knob"></span></button></div>';
  }
  function groupRow(opts){
    var tag=opts.go? 'button':'div';
    return '<'+tag+' class="group-row'+(opts.go?' tappable':'')+'"'+(opts.go?' data-go="'+opts.go+'" type="button"':'')+'>'+
      (opts.icon? '<span class="icon-tile sm '+(opts.tone||'')+'">'+I(opts.icon,{duotone:true})+'</span>':'')+
      '<span class="row-text"><b>'+esc(opts.title)+'</b>'+(opts.sub?'<small>'+esc(opts.sub)+'</small>':'')+(opts.extra||'')+'</span>'+
      (opts.value? '<span class="row-value">'+opts.value+'</span>':'')+
      (opts.go? '<span class="row-chevron">'+I('chevron-left')+'</span>':'')+'</'+tag+'>';
  }
  function groupSection(title,rowsHTML,footer){
    return '<section class="ios-group">'+(title?'<h2 class="ios-group-title">'+esc(title)+'</h2>':'')+
      '<div class="ios-group-body">'+rowsHTML+'</div>'+(footer?'<p class="ios-group-footer">'+esc(footer)+'</p>':'')+'</section>';
  }
  /* انهيار العنوان الكبير عند التمرير كما في iOS: لا يظهر العنوان المضمّن
     إلا بعد أن يمرّ العنوان الكبير تحت شريط التنقل */
  function collapseThreshold(){
    var lt=view.querySelector('.ios-large-title');
    return lt? Math.max(28,(lt.offsetHeight||0)-6) : 10;
  }
  view.addEventListener('scroll',function(){
    var y=view.scrollTop;
    var th=collapseThreshold();
    document.body.classList.toggle('is-scrolled',y>th);
    view.style.setProperty('--collapse',Math.min(1,Math.max(0,y/(th+18))).toFixed(3));
  },{passive:true});
  /* جذور التبويبات تفتح دائماً من الأعلى كما في iOS */
  var TAB_ROOTS={home:1,path:1,puzzles:1,play:1};
  function isTabRoot(page,parts){ return !!TAB_ROOTS[page] && !(page==='play'&&parts[1]==='bot'); }
  function resetViewScroll(){
    view.scrollTop=0;
    view.style.setProperty('--collapse','0');
    document.body.classList.remove('is-scrolled');
  }
  function lessonStars(l){ var st=S(); if(st.lessonStars&&st.lessonStars[l.id]) return st.lessonStars[l.id]; return st.lessonsDone[l.id]?3:0; }
  function starsHTML(n,cls){
    var h='<span class="node-stars '+(cls||'')+'" aria-label="'+n+' من 3 نجوم">';
    for(var i=1;i<=3;i++) h+='<span class="'+(i<=n?'on':'')+'">'+I('star',{filled:i<=n})+'</span>';
    return h+'</span>';
  }
  function renderTop(){
    var st=S(); var lp=Store.levelProgress();
    var bm=document.getElementById('brandMark'); if(bm&&window.Icons) bm.innerHTML=Icons.logo();
    document.getElementById('topStats').innerHTML=
      '<span class="stat-pill flame" aria-label="سلسلة '+st.streak+' يوم">'+I('flame',{filled:true})+'<b>'+st.streak+'</b></span>'+
      '<span class="stat-pill star" aria-label="'+st.xp+' نقطة خبرة">'+I('star',{filled:true})+'<b>'+st.xp+'</b></span>'+
      '<span class="stat-pill gem" aria-label="'+(st.gems||0)+' جوهرة">'+I('gem')+'<b>'+(st.gems||0)+'</b></span>'+
      '<span class="stat-pill shield" aria-label="المستوى '+lp.level+'">'+I('shield')+'<b>'+lp.level+'</b></span>';
    document.body.setAttribute('data-board',(st.settings&&st.settings.boardTheme)||'classic');
  }
  function renderNav(active){
    document.getElementById('bottomNav').innerHTML=NAV.map(function(n){
      return '<button class="nav-item '+(active===n[0]?'on':'')+'" data-route="'+n[0]+'" aria-label="'+n[1]+'"><span class="nav-ic">'+I(n[2],{filled:active===n[0]})+'</span><span>'+n[1]+'</span></button>';
    }).join('');
    var btns=document.querySelectorAll('.nav-item');
    for(var i=0;i<btns.length;i++) btns[i].addEventListener('click',function(){
      var r=this.getAttribute('data-route');
      if(r==='more') openMore(); else go(r);
    });
  }
  function closeMoreSheet(){
    var back=document.querySelector('.more-sheet-back');
    if(back) back.remove();
    document.body.classList.remove('sheet-open');
  }
  function openMore(){
    if(document.querySelector('.more-sheet-back')){ closeMoreSheet(); return; }
    var items=[
      ['courses','الدورات','graduation-cap','green'],['openings','الافتتاحيات','flag','purple'],
      ['analysis','التحليل','chart','blue'],['progress','تقدمي','user','orange'],
      ['glossary','المعجم','book-open',''],['play/bot','معركة المحركات','swords','red']
    ];
    /* ورقة iOS سفلية كاملة: مثبتة أسفل الشاشة بمقبض وسحب للإغلاق وتصغير للخلفية */
    var back=document.createElement('div');
    back.className='node-sheet-back more-sheet-back';
    back.innerHTML='<div class="node-sheet more-sheet" role="dialog" aria-modal="true" aria-label="المزيد">'+
      '<div class="sheet-handle"></div>'+
      '<h3 class="sheet-title">المزيد</h3><p class="muted small">كل أقسام الأكاديمية في مكان واحد.</p>'+
      groupSection('',items.map(function(it){ return groupRow({icon:it[2],tone:it[3],title:it[1],go:it[0]}); }).join(''))+'</div>';
    document.body.appendChild(back);
    document.body.classList.add('sheet-open');
    if(UI.bindSheetDrag) UI.bindSheetDrag(back.querySelector('.more-sheet'),closeMoreSheet);
    bindGo(back);
    back.querySelectorAll('[data-go]').forEach(function(b){ b.addEventListener('click',closeMoreSheet); });
    back.addEventListener('click',function(e){ if(e.target===back) closeMoreSheet(); });
  }
  function go(route){ location.hash='#'+route; }
  function bindGo(root){
    var els=(root||document).querySelectorAll('[data-go]');
    for(var i=0;i<els.length;i++) els[i].addEventListener('click',function(){ go(this.getAttribute('data-go')); });
  }
  function boardHTML(id){ return '<div class="board-stage"><div class="board-frame"><div class="board" id="'+id+'"></div></div></div>'; }
  function threatBtnHTML(id){
    var on=!!(S().settings&&S().settings.threatened);
    return '<button class="btn small threat-toggle '+(on?'primary':'')+'" id="'+id+'" aria-pressed="'+on+'">'+I(on?'eye':'eye-off')+'المهددة: '+(on?'مفعّلة':'معطّلة')+'</button>';
  }
  function bindThreatBtn(id,getBoard){
    var b=document.getElementById(id); if(!b) return;
    b.addEventListener('click',function(){
      var st=S(); st.settings.threatened=!st.settings.threatened; Store.save();
      var on=!!st.settings.threatened;
      b.classList.toggle('primary',on); b.setAttribute('aria-pressed',on);
      b.innerHTML=I(on?'eye':'eye-off')+'المهددة: '+(on?'مفعّلة':'معطّلة');
      var bd=getBoard(); if(bd) bd.setThreatened(on);
    });
  }
  function playerBar(name,capturedHTML,diffHTML){
    return '<div class="player-bar"><span><b>'+esc(name)+'</b></span><span class="captured tray">'+(capturedHTML||'<span class="tray-empty">لا أسر بعد</span>')+'</span><span>'+(diffHTML||'')+'</span></div>';
  }
  function capturedBars(game){
    var cap=BoardUI.capturedHTML(game);
    var top='<span class="cb">'+cap.byBlack+'</span>';
    var bottom='<span class="cw">'+cap.byWhite+'</span>';
    var diffTxt=cap.diff>0? '<span class="badge">+'+cap.diff+'</span>' : (cap.diff<0? '<span class="badge">+'+(-cap.diff)+'</span>' : '');
    return {top:top,bottom:bottom,diff:diffTxt,diffVal:cap.diff};
  }

  /* ===== الرئيسية ===== */
  function trainingTilesHTML(){
    var tiles=[
      ['play','العب ضد المحرك','ثلاثة مستويات، يبدأ بالمبتدئ','swords','red'],
      ['play/bot','معركة المحركات','شاهد محركين يلعبان وتعلّم','knight','purple'],
      ['puzzles','ألغاز حسب الموضوع','ماتات وشوكات وربطات','puzzle','orange'],
      ['openings','تدريب الافتتاحيات','احفظ ذخيرتك بالتكرار','flag','purple'],
      ['analysis','لوحة التحليل','جرّب أي وضعية مع المحرك','chart','blue'],
      ['glossary','المعجم','معاني المصطلحات بالعربية','book-open','green']
    ];
    return tiles.map(function(t){ return '<button class="tile" data-go="'+t[0]+'"><span class="icon-tile '+t[4]+'">'+I(t[3],{duotone:true})+'</span>'+t[1]+'<small>'+t[2]+'</small></button>'; }).join('');
  }
  function miniPathHTML(course,currentId){
    var st=S(); var idx=course.lessons.findIndex(function(l){return l.id===currentId;});
    var from=Math.max(0,Math.min(idx-1,course.lessons.length-5)); if(idx<0) from=Math.max(0,course.lessons.length-5);
    var slice=course.lessons.slice(from,from+5);
    return '<div class="mini-path" aria-hidden="true">'+slice.map(function(l,i){
      var cls=st.lessonsDone[l.id]?'done':(l.id===currentId?'current':'');
      var ic=st.lessonsDone[l.id]?I('check',{filled:true}):I(l.id===currentId?'play':'book-open',{filled:l.id===currentId});
      return (i?'<span class="mini-link '+(st.lessonsDone[slice[i-1].id]?'done':'')+'"></span>':'')+'<span class="mini-node '+cls+'">'+ic+'</span>';
    }).join('')+'</div>';
  }
  function viewHome(){
    var st=S(); var lp=Store.levelProgress();
    var goalPct=Math.min(100, st.daily.xp/(st.dailyGoal||15)*100);
    var loading=!window.COURSES||!window.PUZZLES;
    var nxt=loading?null:nextLesson(); var dp=loading?null:dailyPuzzle();
    var html=largeTitle('أكاديمية الشطرنج','من الصفر إلى الاحتراف')+
      '<section class="hero home-hero ios-cell"><div class="home-hero-top">'+(window.Icons?Icons.mascot('coach','mascot'):'')+
      '<div class="hero-text"><h2 class="hero-title">جاهز لدرس اليوم؟</h2><p>خطوات قصيرة تفاعلية من الصفر، وكل المحتوى مجاني وبدون تسجيل دخول.</p></div></div>'+
      '<div class="home-actions"><button class="btn primary" data-go="'+(nxt? 'lesson/'+nxt.course.id+'/'+nxt.lesson.id : 'path')+'">'+I('play',{filled:true})+(nxt?'ابدأ التعلم':'جارٍ تجهيز درسك')+'</button>'+
      '<button class="btn" data-go="play">'+I('swords')+'العب ضد المحرك</button></div>'+
      '<div class="home-stats"><div class="home-stat"><span style="color:var(--orange)">'+I('flame',{filled:true})+'</span><b>'+st.streak+'</b><span>أيام متتالية</span></div>'+
      '<div class="home-stat"><span style="color:var(--gold2)">'+I('star',{filled:true})+'</span><b>'+st.xp+'</b><span>نقطة خبرة</span></div>'+
      '<div class="home-stat"><span style="color:#7be0a3">'+I('shield')+'</span><b>'+lp.level+'</b><span>المستوى</span></div></div></section>';
    html+='<div class="card" style="margin-top:12px"><div class="ring-wrap">'+UI.progressRing(goalPct,Math.round(goalPct)+'٪')+'<div><h3 style="margin:0">هدف اليوم: '+numOf(st.daily.xp,(st.dailyGoal||15))+' نقطة</h3><p class="muted small">'+(goalPct>=100?'أحسنت! أكملت هدف اليوم.':'حوالي 10 دقائق من اللعب تكفي لإكمال هدف اليوم.')+' بقي '+lp.toNext+' نقطة للمستوى التالي.</p></div></div><div class="progress" style="margin-top:10px"><i style="width:'+goalPct+'%"></i></div></div>';
    if(loading){
      html+='<div class="card loading-shimmer" style="margin-top:12px"><p class="muted">جارٍ تجهيز درسك التالي ولغز اليوم...</p></div>';
    } else if(nxt){
      var cp=courseProgress(nxt.course);
      html+='<div class="card continue-card" style="margin-top:12px"><span class="badge free">'+I('lock-open')+'كل الدروس مفتوحة مجاناً</span><h3>أكمل من حيث توقفت</h3><p><b>'+esc(nxt.course.title)+'</b> — الدرس التالي: '+esc(nxt.lesson.title)+' ('+nxt.lesson.minutes+' دقائق)</p>'+miniPathHTML(nxt.course,nxt.lesson.id)+'<div class="progress"><i style="width:'+cp.pct+'%"></i></div><p class="muted small">أنجزت '+cp.done+' من '+cp.total+' درساً في هذه الدورة</p><button class="btn primary" data-go="lesson/'+nxt.course.id+'/'+nxt.lesson.id+'" style="width:100%">'+I('play',{filled:true})+'تابع الدرس</button></div>';
      html+=groupSection('لغز اليوم','<div class="group-row"><span class="icon-tile sm orange">'+I('puzzle',{duotone:true})+'</span><span class="row-text"><b>موضوع اللغز: '+esc(dp.theme)+'</b><small>تصنيف تقريبي '+dp.rating+' · '+(dp.side==='w'?'الأبيض يلعب':'الأسود يلعب')+'</small></span>'+(st.puzzles.dailyDone[Store.todayKey()]? '<span class="badge free">'+I('check')+'تم حلّه اليوم</span>' : '<button class="btn green small" id="dailyBtn">'+I('target')+'حلّ اللغز</button>')+'</div>');
      var quests=[
        {t:'أكمل درساً جديداً',cur:st.daily.lessons,goal:1,xp:20,icon:'book-open',tone:'green'},
        {t:'حل 3 ألغاز',cur:st.daily.puzzles,goal:3,xp:15,icon:'puzzle',tone:'orange'},
        {t:'تدرّب على افتتاحية',cur:st.daily.openings,goal:1,xp:15,icon:'flag',tone:'purple'}
      ];
      html+=groupSection('مهام اليوم',quests.map(function(q){
        var done=q.cur>=q.goal;
        return groupRow({icon:q.icon,tone:q.tone,title:q.t,
          extra:'<small>'+numOf(Math.min(q.cur,q.goal),q.goal)+' · +'+q.xp+' نقطة</small><span class="progress row-progress"><i style="width:'+Math.min(100,q.cur/q.goal*100)+'%"></i></span>',
          value:done?'منجزة':''});
      }).join(''));
    } else {
      html+='<div class="card" style="margin-top:12px"><h3>أكملت كل الدروس!</h3><p>راجع الألغاز والافتتاحيات وحسّن تصنيفك.</p><button class="btn primary" data-go="puzzles">إلى الألغاز</button></div>';
    }
    html+='<h2 class="ios-section-title">التدريب</h2><div class="tile-grid">'+trainingTilesHTML()+'</div>';
    if(!st.plan) html+='<div class="card" style="margin-top:14px"><h3>خطتك الشخصية</h3><p>أجب عن أسئلة قصيرة لنضبط هدفك اليومي ومسارك المقترح. تبدأ الخطة من مستوى المبتدئ تماماً.</p><button class="btn primary" id="planBtn">'+I('target')+'أنشئ خطتي</button></div>';
    view.innerHTML=html; bindGo(view);
    var db=document.getElementById('dailyBtn'); if(db) db.addEventListener('click',function(){ go('puzzle/'+dp.id); });
    var pb=document.getElementById('planBtn'); if(pb) pb.addEventListener('click',openSurvey);
    if(loading){
      Loader.idleLoad(['courses','puzzles']);
      Loader.loadMany(['courses','puzzles']).then(function(){ if((location.hash||'#home').indexOf('home')>=0||location.hash==='') viewHome(); }).catch(function(){});
      return;
    }
    if(!st.plan && !sessionStorage.getItem('surveySeen')){ sessionStorage.setItem('surveySeen','1'); later(openSurvey,600); }
  }
  function openSurvey(){
    var answers={why:'متعة',level:'مبتدئ تماماً',time:'10 دقائق',goal:'تعلم الأساسيات',dailyGoal:15};
    var steps=[
      {k:'why',q:'لماذا تريد تعلم الشطرنج؟',opts:['متعة','الفوز على الأصدقاء','تطوير التفكير','المنافسة']},
      {k:'level',q:'ما مستواك الحالي؟',opts:['مبتدئ تماماً','أعرف الحركات','ألعب أحياناً','متقدم']},
      {k:'time',q:'كم وقتاً تستطيع تخصيصه يومياً؟',opts:['5 دقائق','10 دقائق','20 دقيقة','أكثر من 20 دقيقة']},
      {k:'goal',q:'ما هدفك الأقرب؟',opts:['تعلم الأساسيات','الفوز بأول مباراة كاملة','رفع تصنيفي','إتقان الافتتاحيات']}
    ];
    var i=0;
    function draw(){
      if(i>=steps.length){
        answers.dailyGoal = answers.time==='5 دقائق'?10 : (answers.time==='10 دقائق'?15 : (answers.time==='20 دقيقة'?25:40));
        var st=S(); st.plan=answers; st.dailyGoal=answers.dailyGoal; Store.save(); renderTop();
        UI.modal('<h3>خطتك جاهزة</h3>'+UI.coach('سنبدأ من الأساسيات من الصفر، وهدفك اليومي '+answers.dailyGoal+' نقطة. كل الدروس مفتوحة لك مجاناً، لكن المسار المقترح يبدأ بالأساسيات ثم التكتيك.')+'<button class="btn primary" id="surveyDone" style="width:100%">ابدأ درسي الأول</button>');
        document.getElementById('surveyDone').addEventListener('click',function(){ UI.closeModal(); var n=nextLesson(); if(n) go('lesson/'+n.course.id+'/'+n.lesson.id); });
        return;
      }
      var s=steps[i];
      UI.modal('<p class="muted small">الخطوة '+(i+1)+' من '+steps.length+'</p><div class="progress"><i style="width:'+((i)/steps.length*100)+'%"></i></div><h3>'+esc(s.q)+'</h3>'+
        s.opts.map(function(o){ return '<button class="opt survey-opt" data-v="'+esc(o)+'">'+esc(o)+'</button>'; }).join('')+
        '<button class="btn ghost small" id="surveySkip">تخطي الإعداد</button>');
      var opts=document.querySelectorAll('.survey-opt');
      for(var j=0;j<opts.length;j++) opts[j].addEventListener('click',function(){ answers[s.k]=this.getAttribute('data-v'); i++; draw(); });
      document.getElementById('surveySkip').addEventListener('click',function(){
        var st=S(); st.plan=answers; st.dailyGoal=15; Store.save(); UI.closeModal(); renderTop();
      });
    }
    draw();
  }

  /* ===== المسار والدورات ===== */
  function nodeIconName(lesson,idx,isLast){
    if(isLast) return 'trophy-node';
    if(lesson.steps.some(function(st){return st.quiz;})) return 'target-node';
    if(lesson.steps.some(function(st){return st.replay;})) return 'play';
    if((idx+1)%4===0) return 'puzzle-node';
    return 'book-node';
  }
  /* منحنى المسار بإحداثيات بكسل حقيقية: Catmull-Rom→Bézier بمماس أفقي قوي (KX=0.64)
     ومماس عمودي معتدل (KY=0.34) فينحني بوضوح S بين العقد كما في Duolingo (انحراف منتصف
     ≥20px عند أقصى تأرجح) دون أي تجاوز عمودي أو حلقات، وبلا تحجيم غير منتظم */
  function duoCurve(points){
    if(!points.length) return {d:'',maxDev:0};
    function f(v){ return Math.round(v*10)/10; }
    if(points.length===1) return {d:'M '+f(points[0].x)+' '+f(points[0].y),maxDev:0};
    var KX=0.64, KY=0.34, maxDev=0;
    var d='M '+f(points[0].x)+' '+f(points[0].y);
    if(points.length===2){
      /* قسمان فقط: قوس جانبي صريح بدل خط مستقيم */
      var a=points[0], b=points[1], vx=b.x-a.x, vy=b.y-a.y, len=Math.sqrt(vx*vx+vy*vy)||1;
      var px=-vy/len, py=vx/len, bow=len*0.24;
      var q1={x:a.x+vx*0.33+px*bow, y:a.y+vy*0.33+py*bow};
      var q2={x:b.x-vx*0.33+px*bow, y:b.y-vy*0.33+py*bow};
      d+=' C '+f(q1.x)+' '+f(q1.y)+', '+f(q2.x)+' '+f(q2.y)+', '+f(b.x)+' '+f(b.y);
      var mx2=(a.x+3*q1.x+3*q2.x+b.x)/8, my2=(a.y+3*q1.y+3*q2.y+b.y)/8;
      maxDev=Math.abs(vx*(my2-(a.y+b.y)/2)-vy*(mx2-(a.x+b.x)/2))/len;
      return {d:d,maxDev:Math.round(maxDev*10)/10,segments:[d.slice(('M '+f(a.x)+' '+f(a.y)).length)]};
    }
    var segments=[];
    for(var i=0;i<points.length-1;i++){
      var p0=points[i-1]||points[i], p1=points[i], p2=points[i+1], p3=points[i+2]||p2;
      var c1={x:p1.x+(p2.x-p0.x)*KX, y:p1.y+(p2.y-p0.y)*KY};
      var c2={x:p2.x-(p3.x-p1.x)*KX, y:p2.y-(p3.y-p1.y)*KY};
      var seg=' C '+f(c1.x)+' '+f(c1.y)+', '+f(c2.x)+' '+f(c2.y)+', '+f(p2.x)+' '+f(p2.y);
      segments.push(seg);
      d+=seg;
      var mx=(p1.x+3*c1.x+3*c2.x+p2.x)/8, my=(p1.y+3*c1.y+3*c2.y+p2.y)/8;
      var cx=(p1.x+p2.x)/2, cy=(p1.y+p2.y)/2;
      var vx=p2.x-p1.x, vy=p2.y-p1.y, len=Math.sqrt(vx*vx+vy*vy)||1;
      var dev=Math.abs(vx*(my-cy)-vy*(mx-cx))/len;
      if(dev>maxDev) maxDev=dev;
    }
    return {d:d,maxDev:Math.round(maxDev*10)/10,segments:segments};
  }
  /* يبني مسار كل خريطة بعرض حاويتها الفعلي بالبكسل (viewBox = حجم الحاوية تماماً) */
  function layoutDuoPaths(root){
    (root||document).querySelectorAll('.duo-map').forEach(function(map){
      var svg=map.querySelector('.duo-path'); if(!svg) return;
      var W=map.clientWidth||360;
      var H=map.clientHeight||parseInt(map.style.height,10)||0;
      var pts=[];
      map.querySelectorAll('.duo-node-wrap').forEach(function(w){
        pts.push({x:parseFloat(w.style.left)/100*W, y:parseFloat(w.style.top)});
      });
      if(!pts.length||!H) return;
      svg.setAttribute('viewBox','0 0 '+W+' '+H);
      svg.setAttribute('width',W);
      svg.setAttribute('height',H);
      svg.removeAttribute('preserveAspectRatio');
      var full=duoCurve(pts);
      svg.querySelector('.track').setAttribute('d',full.d);
      svg.querySelector('.track-dash').setAttribute('d',full.d);
      var doneEl=svg.querySelector('.done-track');
      var doneCount=parseInt(svg.getAttribute('data-done-count'),10)||0;
      /* الجزء المنجز يعيد استخدام قطع المنحنى الكامل نفسها فيطابق المسار تماماً */
      if(doneEl&&doneCount>1&&full.segments) doneEl.setAttribute('d','M '+(Math.round(pts[0].x*10)/10)+' '+(Math.round(pts[0].y*10)/10)+full.segments.slice(0,doneCount-1).join(''));
      svg.setAttribute('data-max-dev',full.maxDev);
    });
  }
  var duoResizeT=null;
  /* ارتفاع التطبيق = مقاس الشاشة بالضبط: في وضع الشاشة الرئيسية نأخذ ارتفاع الشاشة الكامل، وفي Safari ارتفاع النافذة الفعلي */
  function setAppH(){
    var standalone=window.navigator.standalone||(window.matchMedia&&window.matchMedia('(display-mode: standalone)').matches);
    var h=standalone? Math.max(window.innerHeight,window.screen.height||0) : window.innerHeight;
    document.documentElement.style.setProperty('--app-h',h+'px');
  }
  setAppH();
  window.addEventListener('resize',function(){
    setAppH();
    clearTimeout(duoResizeT);
    duoResizeT=setTimeout(function(){ layoutDuoPaths(document); },120);
  });
  window.addEventListener('orientationchange',function(){ setTimeout(setAppH,60); setTimeout(setAppH,350); });
  window.addEventListener('pageshow',setAppH);
  document.addEventListener('visibilitychange',function(){ if(!document.hidden) setAppH(); });
  if(window.visualViewport) window.visualViewport.addEventListener('resize',setAppH);
  function roadmapHTML(course,compact){
    var st=S(); var sections=[]; var seen={};
    course.lessons.forEach(function(l){ if(!seen[l.section]){ seen[l.section]=true; sections.push(l.section); } });
    var currentId=null;
    course.lessons.forEach(function(l){ if(!currentId&&!st.lessonsDone[l.id]) currentId=l.id; });
    /* تأرجح واسع بالبكسل عند عرض مرجعي 390: ±95px كحد أقصى، يُقاس تناسبياً مع عرض الحاوية */
    var swing=[0,60,95,60,0,-60,-95,-60];
    function dxAt(idx){ return swing[((idx%swing.length)+swing.length)%swing.length]; }
    function leftPct(dx){ return Math.round((50+dx/390*100)*100)/100; }
    function shortTitle(t){ return t.replace(/\s*\([^)]*\)\s*$/,''); }
    var html='<div class="duo-roadmap">';
    var globalIdx=0;
    sections.forEach(function(sec,secIdx){
      var secLessons=course.lessons.filter(function(l){return l.section===sec;});
      var done=secLessons.filter(function(l){return st.lessonsDone[l.id];}).length;
      var secPct=Math.round(done/secLessons.length*100);
      html+='<section class="unit-banner" style="--unit:'+courseIOSColor(course)+'"><div class="unit-top">'+courseTile(course)+
        '<div style="flex:1;min-width:0"><p style="margin:0;font-size:12px;font-weight:900;opacity:.85">القسم '+(secIdx+1)+' من '+sections.length+' · '+esc(course.title)+'</p><h3>'+esc(sec)+'</h3><p>'+done+' من '+secLessons.length+' دروس · '+secPct+'٪</p></div>'+UI.miniRing(secPct)+'</div>'+
        '<div class="unit-actions"><button class="btn small primary" data-go="cheat/'+course.id+'">'+I('book-open')+'الدليل</button><button class="btn small" data-go="quiz/'+course.id+'">'+I('target')+'اختبار الدورة</button></div></section>';
      var topPad=96, gap=146, height=topPad+secLessons.length*gap+60;
      var points=secLessons.map(function(l,i){ var dx=dxAt(globalIdx+i); return {x:leftPct(dx), dx:dx, y:topPad+i*gap}; });
      var currentLocal=-1;
      secLessons.forEach(function(l,i){ if(l.id===currentId) currentLocal=i; });
      var donePoints=currentLocal>=0? points.slice(0,currentLocal+1) : (done===secLessons.length? points : []);
      html+='<div class="duo-map" style="height:'+height+'px" data-section="'+esc(sec)+'">';
      html+='<svg class="duo-path" viewBox="0 0 360 '+height+'" data-done-count="'+donePoints.length+'" aria-hidden="true"><path class="track" d=""/><path class="track-dash" d=""/>'+(donePoints.length>1?'<path class="done-track" d=""/>':'')+'</svg>';
      secLessons.forEach(function(l,i){
        var isDone=!!st.lessonsDone[l.id]; var isCur=l.id===currentId; var pt=points[i];
        var state=isDone?'done':(isCur?'current':'future');
        var stars=lessonStars(l);
        var iconName=nodeIconName(l,i,i===secLessons.length-1);
        var nextDx=dxAt(globalIdx+i+1), prevDx=dxAt(globalIdx+i-1);
        var hasNext=i<secLessons.length-1;
        var delta=hasNext? nextDx-pt.dx : pt.dx-prevDx;
        /* التسمية بجانب العقدة لا تحتها: للداخل عند التأرجح، وعكس اتجاه القطعة التالية عند المركز */
        var labelSide=pt.dx>0? 'side-left' : (pt.dx<0? 'side-right' : (delta>0? 'side-left' : 'side-right'));
        html+='<div class="duo-node-wrap" data-dx="'+pt.dx+'" style="left:'+pt.x+'%;top:'+pt.y+'px">'+
          '<button class="duo-node '+state+'" style="--course:'+courseIOSColor(course)+';--course-dark:color-mix(in srgb,'+courseIOSColor(course)+' 58%,#000000)" data-node="'+l.id+'" aria-label="'+esc(l.title)+'" aria-expanded="false">'+I(iconName,{filled:true})+(isDone?'<span class="node-check">'+I('check',{filled:true})+'</span>':'')+'</button>'+
          '<span class="node-label '+labelSide+'"><span class="lbl">'+esc(shortTitle(l.title))+'</span>'+(isDone?starsHTML(stars):'')+'</span></div>';
        if(i===1||i===5||isCur){
          var mascotKind=isCur?'coach':(i===1?'pawn':'queen');
          /* التميمة عند منتصف القطعة التالية، في الجهة المقابلة لانحناء المسار فلا تغطيه ولا التسميات */
          var midY=hasNext? pt.y+gap/2 : pt.y-gap/2;
          var segDx=hasNext? (pt.dx+nextDx)/2 : (pt.dx+prevDx)/2;
          var mSide=segDx>=0? 'left:2%' : 'right:2%';
          html+='<span class="map-mascot" style="'+mSide+';top:'+midY+'px" aria-hidden="true">'+(window.Icons?Icons.mascot(mascotKind,'mascot'):'')+'</span>';
          if(isCur) html+='<span class="map-speech '+(segDx>=0?'speech-l':'speech-r')+'" style="'+(segDx>=0?'left:calc(2% + 88px)':'right:calc(2% + 88px)')+';top:'+midY+'px">أنت هنا، هيا نبدأ</span>';
        }
        if(i%3===2&&hasNext){
          var dSeg=(pt.dx+nextDx)/2;
          html+='<span class="map-deco" style="'+(dSeg>=0?'left:27%':'right:27%')+';top:'+(pt.y+gap/2)+'px">'+I('sparkles')+'</span>';
        }
      });
      html+='</div>';
      globalIdx+=secLessons.length;
    });
    html+='<div class="map-finish"><button class="finish-node" data-go="quiz/'+course.id+'">'+I('crown',{filled:true})+'اختبار نهاية الدورة</button></div></div>';
    return html;
  }
  var nodeSheetKeyHandler=null;
  function closeNodeSheet(){
    var back=document.querySelector('.node-sheet-back:not(.more-sheet-back)');
    if(back) back.remove();
    if(nodeSheetKeyHandler){ document.removeEventListener('keydown',nodeSheetKeyHandler); nodeSheetKeyHandler=null; }
    if(!document.querySelector('.more-sheet-back')) document.body.classList.remove('sheet-open');
    document.querySelectorAll('.duo-node[data-node]').forEach(function(b){ b.setAttribute('aria-expanded','false'); });
  }
  function openNodeSheet(course,lesson,btn){
    var lid=lesson.id;
    var existing=document.querySelector('.node-sheet[data-lid="'+lid+'"]');
    closeNodeSheet();
    if(existing) return;
    btn.setAttribute('aria-expanded','true');
    var stars=lessonStars(lesson); var done=!!S().lessonsDone[lid];
    var back=document.createElement('div');
    back.className='node-sheet-back';
    back.innerHTML='<div class="node-sheet" data-lid="'+lid+'" role="dialog" aria-modal="true" aria-label="'+esc(lesson.title)+'">'+
      '<div class="sheet-handle"></div>'+
      '<h3>'+esc(lesson.title)+'</h3>'+
      '<div class="sheet-meta"><span class="badge">'+I('book-open')+esc(lesson.section)+'</span><span class="badge">'+I('clock')+lesson.minutes+' \u062f\u0642\u0627\u0626\u0642</span><span class="badge">'+(done?I('check')+'\u0645\u0646\u062c\u0632':I('play')+'\u062f\u0631\u0633 \u062c\u062f\u064a\u062f')+'</span></div>'+
      '<div class="sheet-stars">'+starsHTML(done?stars:0)+'<span>'+(done?'\u0646\u062c\u0648\u0645\u0643 \u0641\u064a \u0647\u0630\u0627 \u0627\u0644\u062f\u0631\u0633':'\u064a\u0645\u0643\u0646\u0643 \u0643\u0633\u0628 \u062d\u062a\u0649 3 \u0646\u062c\u0648\u0645')+'</span></div>'+
      '<button class="btn primary" data-go="lesson/'+course.id+'/'+lid+'">'+I('play',{filled:true})+(done?'\u0645\u0631\u0627\u062c\u0639\u0629 \u0627\u0644\u062f\u0631\u0633':'\u0627\u0628\u062f\u0623 \u0627\u0644\u062f\u0631\u0633')+'</button></div>';
    document.body.appendChild(back);
    document.body.classList.add('sheet-open');
    if(UI.bindSheetDrag) UI.bindSheetDrag(back.querySelector('.node-sheet'),closeNodeSheet);
    bindGo(back);
    /* إغلاق بأسلوب iOS: مقبض وسحب وخلفية وEscape — بلا زر إغلاق */
    back.addEventListener('click',function(e){ if(e.target===back) closeNodeSheet(); });
    nodeSheetKeyHandler=function(e){ if(e.key==='Escape') closeNodeSheet(); };
    document.addEventListener('keydown',nodeSheetKeyHandler);
    var goBtn=back.querySelector('[data-go]'); if(goBtn) goBtn.addEventListener('click',closeNodeSheet);
    if(window.UI&&UI.Sound) UI.Sound.move();
  }
  function bindRoadmap(root,course){
    var host=root||view;
    host.querySelectorAll('.duo-node[data-node]').forEach(function(btn){
      btn.addEventListener('click',function(){
        var lid=this.getAttribute('data-node');
        var lesson=lessonById(course.id,lid); if(!lesson) return;
        openNodeSheet(course,lesson,this);
      });
    });
  }
  function viewPath(){
    var totalDone=COURSES.reduce(function(a,c){return a+courseProgress(c).done;},0);
    var total=COURSES.reduce(function(a,c){return a+c.lessons.length;},0);
    var nxt=nextLesson();
    var html=largeTitle('المسار','رحلتك من الصفر إلى الاحتراف، عقدة بعد عقدة. كل الدروس مفتوحة مجاناً.');
    html+='<div class="card" style="margin-top:14px"><div class="row between"><b>تقدمك الكلي</b><span class="muted small">'+totalDone+' من '+total+' درساً</span></div><div class="progress" style="margin-top:8px"><i style="width:'+(total?totalDone/total*100:0)+'%"></i></div>'+(nxt?'<p class="muted small">الدرس الحالي: <b style="color:var(--ink)">'+esc(nxt.lesson.title)+'</b> في '+esc(nxt.course.title)+'</p><button class="btn primary" data-go="lesson/'+nxt.course.id+'/'+nxt.lesson.id+'" style="width:100%">'+I('play',{filled:true})+'أكمل من العقدة الحالية</button>':'<p class="muted small">أكملت المسار كله.</p>')+'</div>';
    COURSES.forEach(function(c){
      var cp=courseProgress(c); var isCurrent=nxt&&nxt.course.id===c.id; var isDone=cp.done===cp.total;
      html+='<section class="unit-banner" style="--unit:'+courseIOSColor(c)+'"><div class="unit-top">'+courseTile(c)+'<div style="flex:1;min-width:0"><p style="margin:0;font-size:12px;font-weight:900;opacity:.85">'+(isDone?'وحدة منجزة':(isCurrent?'وحدتك الحالية':'وحدة قادمة'))+' · تصنيف '+c.eloMin+'–'+c.eloMax+'</p><h2>'+esc(c.title)+'</h2><p>'+esc(c.desc)+'</p></div>'+UI.miniRing(cp.pct)+'</div>'+
        '<div class="unit-actions"><button class="btn small primary" data-go="course/'+c.id+'">'+I('map')+(isCurrent?'افتح الخريطة':'عرض الوحدة')+'</button><button class="btn small" data-go="cheat/'+c.id+'">'+I('book-open')+'الدليل</button></div></section>';
      if(isCurrent) html+=roadmapHTML(c);
      else html+='<div class="card" style="margin-top:10px"><div class="row between"><span class="muted small">'+cp.done+' من '+cp.total+' درساً منجزاً</span><span class="badge '+(isDone?'free':'')+'">'+(isDone?I('check')+'منجزة':'مفتوحة مجاناً')+'</span></div><div class="progress" style="margin-top:8px"><i style="width:'+cp.pct+'%"></i></div></div>';
    });
    view.innerHTML=html; bindGo(view);
    layoutDuoPaths(view);
    if(nxt) bindRoadmap(view,nxt.course);
    /* جذر تبويب: يفتح من الأعلى دائماً، بلا تمرير تلقائي للعقدة الحالية */
  }
  /* حالة مرشحات الدورات محفوظة فتعود كما هي عند الرجوع من دورة */
  var coursesFilter={theme:'الكل',band:'الكل'};
  try{ var savedFilter=JSON.parse(sessionStorage.getItem('coursesFilter')||'null'); if(savedFilter&&savedFilter.theme&&savedFilter.band) coursesFilter=savedFilter; }catch(e){}
  function saveCoursesFilter(){ try{ sessionStorage.setItem('coursesFilter',JSON.stringify(coursesFilter)); }catch(e){} }
  function viewCourses(){
    var theme=coursesFilter.theme, band=coursesFilter.band;
    var themes=['الكل','أساسيات','تكتيك','استراتيجية','افتتاحيات','نهايات','حساب'];
    var bands=['الكل','حتى 800','800–1200','1200 فأكثر'];
    function draw(){
      var list=COURSES.filter(function(c){
        if(theme!=='الكل'&&c.theme!==theme) return false;
        if(band==='حتى 800'&&c.eloMin>800) return false;
        if(band==='800–1200'&&!(c.eloMin<=1200&&c.eloMax>=800)) return false;
        if(band==='1200 فأكثر'&&c.eloMax<1200) return false;
        return true;
      });
      var html=largeTitle('الدورات','كل الدورات والدروس مفتوحة مجاناً بالكامل.');
      html+='<div class="seg-scroll">'+segmentedHTML(themes,theme,'data-theme')+'</div>';
      html+='<div class="seg-scroll seg-bands">'+segmentedHTML(bands.map(function(b){return {v:b,label:b==='الكل'?'كل التصنيفات':'تصنيف '+b};}),band,'data-band')+'</div>';
      /* صفوف مجمعة بأسلوب iOS: بلاطة أيقونة وعنوان وبيانات وسهم */
      if(list.length) html+=groupSection('كل الدورات',list.map(function(c){
        var cp=courseProgress(c);
        return '<button type="button" class="group-row tappable course-row" data-go="course/'+c.id+'">'+
          '<span class="icon-tile sm '+courseTone(c)+'">'+I(courseIconName(c),{duotone:true})+'</span>'+
          '<span class="row-text"><b>'+esc(c.title)+'</b><small>'+esc(c.desc)+'</small>'+
          '<small>'+cp.total+' درساً · أنجزت '+cp.done+' من '+cp.total+' · تصنيف '+c.eloMin+'–'+c.eloMax+' · '+esc(c.theme)+'</small>'+
          '<span class="progress row-progress"><i style="width:'+cp.pct+'%"></i></span></span>'+
          '<span class="row-value">'+Math.round(cp.pct)+'٪</span>'+
          '<span class="row-chevron">'+I('chevron-left')+'</span></button>';
      }).join(''),'كل الدورات والدروس مفتوحة مجاناً بالكامل.');
      else html+='<div class="card empty-state">'+(window.Icons?Icons.mascot('pawn','mascot'):'')+'<p>لا توجد دورات بهذا التصنيف. جرّب تصنيفاً آخر.</p></div>';
      view.innerHTML=html; bindGo(view); bindSegmented(view);
      view.querySelectorAll('[data-theme]').forEach(function(b){ b.addEventListener('click',function(){ theme=this.getAttribute('data-theme'); coursesFilter.theme=theme; saveCoursesFilter(); draw(); }); });
      view.querySelectorAll('[data-band]').forEach(function(b){ b.addEventListener('click',function(){ band=this.getAttribute('data-band'); coursesFilter.band=band; saveCoursesFilter(); draw(); }); });
    }
    draw();
  }
  function viewCourse(cid){
    var c=courseById(cid); if(!c){ view.innerHTML='<div class="card"><p>الدورة غير موجودة.</p></div>'; return; }
    var cp=courseProgress(c); var best=S().quizBest[cid];
    var nxt=null; c.lessons.forEach(function(l){ if(!nxt&&!S().lessonsDone[l.id]) nxt=l; });
    var html='<section class="unit-banner" style="--unit:'+courseIOSColor(c)+';margin-top:2px"><div class="unit-top">'+courseTile(c)+'<div style="flex:1;min-width:0"><p style="margin:0;font-size:12px;font-weight:900;opacity:.85">'+esc(c.theme)+' · '+esc(c.level)+'</p><h2>'+esc(c.title)+'</h2><p>'+esc(c.desc)+'</p></div>'+UI.miniRing(cp.pct)+'</div>'+
      '<div class="meta-row" style="position:relative;z-index:1"><span class="badge free">'+I('lock-open')+'مجاني بالكامل</span><span class="badge">'+I('target')+'تصنيف '+c.eloMin+'–'+c.eloMax+'</span><span class="badge">'+I('book-open')+cp.total+' درساً</span>'+(best!=null? '<span class="badge">'+I('trophy')+'أفضل اختبار: '+best+'٪</span>':'')+'</div>'+
      '<div class="unit-actions">'+(nxt?'<button class="btn small primary" data-go="lesson/'+c.id+'/'+nxt.id+'">'+I('play',{filled:true})+'تابع: '+esc(nxt.title)+'</button>':'<button class="btn small primary" data-go="quiz/'+c.id+'">'+I('trophy')+'اختبار الدورة</button>')+'<button class="btn small" data-go="quiz/'+c.id+'">'+I('target')+'الاختبار</button><button class="btn small" data-go="cheat/'+c.id+'">'+I('book-open')+'الدليل</button></div></section>'+
      '<p class="muted small" style="margin-top:10px">تقدمك: '+cp.done+' من '+cp.total+' درساً ('+Math.round(cp.pct)+'٪). اضغط أي عقدة لعرض الدرس، فكل الدروس مفتوحة.</p>'+roadmapHTML(c);
    view.innerHTML=html; bindGo(view); bindRoadmap(view,c);
    layoutDuoPaths(view);
  }

  /* ===== مشغّل الدرس ===== */
  function viewLesson(cid,lid){
    var c=courseById(cid), lesson=lessonById(cid,lid);
    if(!c||!lesson){ view.innerHTML='<div class="card"><p>الدرس غير موجود.</p></div>'; return; }
    var startTime=Date.now();
    var stepIdx=0, mistakes=0, hintStage=0, taskPos=0, taskDone=false, quizSel=null, quizChecked=false;
    var board=null, replayIdx=0, replayTimer=null;
    function step(){ return lesson.steps[stepIdx]; }
    function draw(){
      clearTimers(); if(replayTimer){ clearInterval(replayTimer); replayTimer=null; }
      var s=step(); taskPos=0; taskDone=false; hintStage=0; quizSel=null; quizChecked=false; replayIdx=0;
      var pct=Math.round(stepIdx/lesson.steps.length*100);
      var html='<section class="lesson-screen"><header class="lesson-top"><div class="lesson-top-row"><button class="btn ghost small icon-only" data-go="course/'+c.id+'" aria-label="خروج من الدرس">'+I('x')+'</button><span class="lesson-title">'+esc(lesson.title)+'</span><span class="lesson-step"><bdi class="num-pair">'+(stepIdx+1)+' / '+lesson.steps.length+'</bdi></span></div><div class="lesson-progress"><div class="progress"><i style="width:'+pct+'%"></i></div>'+I('star',{filled:true})+'</div></header>';
      html+='<div class="lesson-scroll"><div id="coachBox">'+UI.coach(s.text)+'</div>';
      html+='<div id="fbBox"></div>';
      html+=boardHTML('lessonBoard');
      html+='<div id="stepControls"></div></div><footer class="lesson-footer" id="lessonFooter"></footer></section>';
      view.innerHTML=html; bindGo(view);
      board=new BoardUI.Board(document.getElementById('lessonBoard'),{
        fen:s.fen, orientation: orientationFor(s),
        interactive: !!s.task,
        canMove:function(g){ return !!s.task && !taskDone && g.turn()===taskSide(s); },
        onMove:function(m,u){ onTaskMove(m,u); }
      });
      if(s.arrows) board.setArrows(s.arrows);
      drawControls();
    }
    function orientationFor(s){
      if(s.task){ var g=new Chess(s.fen); return g.turn(); }
      return 'w';
    }
    function taskSide(s){ var g=new Chess(s.fen); return g.turn(); }
    function setCoach(text,cls){ document.getElementById('coachBox').innerHTML=UI.coach(text,cls); }
    function drawControls(){
      var s=step(); var box=document.getElementById('stepControls'); if(!box) return;
      var html='';
      if(s.task){
        html+='<div class="toolbar"><button class="btn" id="hintBtn">'+I('lightbulb')+'تلميح</button><button class="btn" id="showBtn">'+I('eye')+'أرني النقلة</button><button class="btn ghost" id="retryBtn">'+I('refresh')+'حاول مجدداً</button></div>';
      }
      if(s.quiz){
        html+='<h3>'+esc(s.quiz.q)+'</h3>'+s.quiz.options.map(function(o,i){
          var cls='opt quiz-opt';
          if(quizChecked&&i===s.quiz.answer) cls+=' correct';
          if(quizChecked&&quizSel===i&&i!==s.quiz.answer) cls+=' wrong';
          if(!quizChecked&&quizSel===i) cls+=' correct';
          return '<button class="'+cls+'" data-i="'+i+'">'+esc(o)+'</button>';
        }).join('');
        html+='<button class="btn primary" id="quizCheck" '+(quizSel==null||quizChecked?'disabled':'')+' style="width:100%">'+I('check')+'تحقق من الإجابة</button>';
        if(quizChecked) html+='<div class="feedback '+(quizSel===s.quiz.answer?'ok':'bad')+'">'+esc(s.quiz.explain)+'</div>';
      }
      if(s.replay){
        html+='<div class="toolbar"><button class="btn" id="rpPrev">'+I('chevron-right')+'السابق</button><button class="btn primary" id="rpPlay">'+I('play',{filled:true})+'تشغيل</button><button class="btn" id="rpNext">التالي'+I('chevron-left')+'</button></div><p class="muted small" style="text-align:center">نقلة <span id="rpCount">0</span> من '+s.replay.moves.length+'</p>';
      }
      var canNext = !s.task && !s.quiz ? true : (s.task? taskDone : quizChecked);
      box.innerHTML=html;
      var footer=document.getElementById('lessonFooter');
      if(footer) footer.innerHTML='<button class="btn prev" id="prevBtn" '+(stepIdx===0?'disabled':'')+'>'+I('chevron-right')+'السابق</button>'+
        '<button class="btn primary" id="nextBtn" '+(canNext?'':'disabled')+'>'+(stepIdx===lesson.steps.length-1?I('trophy')+'إنهاء الدرس':'التالي'+I('chevron-left'))+'</button>';
      var hb=document.getElementById('hintBtn'); if(hb) hb.addEventListener('click',onHint);
      var sb=document.getElementById('showBtn'); if(sb) sb.addEventListener('click',onShow);
      var rb=document.getElementById('retryBtn'); if(rb) rb.addEventListener('click',function(){ draw(); });
      var qc=document.getElementById('quizCheck'); if(qc) qc.addEventListener('click',function(){
        quizChecked=true;
        if(quizSel===s.quiz.answer){ UI.Sound.correct(); setCoach('إجابة صحيحة! '+s.quiz.explain,'ok'); } else { UI.Sound.wrong(); mistakes++; setCoach('ليست الإجابة الصحيحة. '+s.quiz.explain,'bad'); }
        drawControls();
      });
      box.querySelectorAll('.quiz-opt').forEach(function(b){ b.addEventListener('click',function(){ if(quizChecked) return; quizSel=parseInt(this.getAttribute('data-i')); drawControls(); }); });
      var rp=document.getElementById('rpPlay'); if(rp) rp.addEventListener('click',toggleReplay);
      var rn=document.getElementById('rpNext'); if(rn) rn.addEventListener('click',function(){ replayStep(1); });
      var rpv=document.getElementById('rpPrev'); if(rpv) rpv.addEventListener('click',function(){ replayStep(-1); });
      var pb=document.getElementById('prevBtn'); if(pb) pb.addEventListener('click',function(){ if(stepIdx>0){ stepIdx--; draw(); } });
      var nb=document.getElementById('nextBtn'); if(nb) nb.addEventListener('click',function(){
        if(stepIdx<lesson.steps.length-1){ stepIdx++; draw(); } else finishLesson();
      });
    }
    function replayStep(dir){
      var s=step(); if(!s.replay) return;
      if(dir>0&&replayIdx<s.replay.moves.length){ board.moveUci(s.replay.moves[replayIdx]); replayIdx++; UI.Sound.move(); }
      if(dir<0&&replayIdx>0){ board.undo(); replayIdx--; }
      var el=document.getElementById('rpCount'); if(el) el.textContent=replayIdx;
      board.setArrows(replayIdx>0? [{from:s.replay.moves[replayIdx-1].slice(0,2),to:s.replay.moves[replayIdx-1].slice(2,4)}] : []);
    }
    function toggleReplay(){
      var btn=document.getElementById('rpPlay');
      if(replayTimer){ clearInterval(replayTimer); replayTimer=null; btn.textContent='تشغيل'; return; }
      btn.textContent='إيقاف مؤقت';
      replayTimer=setInterval(function(){
        var s=step();
        if(replayIdx>=s.replay.moves.length){ clearInterval(replayTimer); replayTimer=null; btn.textContent='تشغيل'; return; }
        replayStep(1);
      },1100);
    }
    function onHint(){
      var s=step(); if(!s.task||taskDone) return;
      var expected=s.task.solution[taskPos];
      if(hintStage===0){ hintStage=1; board.highlight(expected.slice(0,2)); setCoach('تلميح أول: القطعة التي ستحركها مميزة على اللوحة. '+s.task.hint); }
      else { hintStage=2; board.setArrows([{from:expected.slice(0,2),to:expected.slice(2,4)}]); setCoach('تلميح ثانٍ: السهم يريك النقلة الصحيحة. نفّذها بنفسك الآن.'); }
    }
    function onShow(){
      var s=step(); if(!s.task||taskDone) return;
      var expected=s.task.solution[taskPos];
      board.setArrows([{from:expected.slice(0,2),to:expected.slice(2,4)}]);
      later(function(){
        var m=board.moveUci(expected); if(m) advanceTask(m);
      },700);
    }
    function onTaskMove(m,u){
      var s=step(); var expected=s.task.solution[taskPos];
      if(u===expected){ advanceTask(m); }
      else {
        mistakes++; UI.Sound.wrong();
        setCoach('ليست النقلة الصحيحة. فكّر مجدداً: '+s.task.hint,'bad');
        later(function(){ board.undo(); board.highlight(null); },650);
      }
    }
    function advanceTask(m){
      var s=step(); taskPos++;
      UI.Sound.correct(); board.highlight(null); board.setArrows([]);
      if(taskPos>=s.task.solution.length){
        taskDone=true; setCoach(s.task.explain,'ok'); drawControls(); return;
      }
      var reply=s.task.solution[taskPos];
      setCoach('أحسنت! الآن يرد الخصم...');
      later(function(){
        var rm=board.moveUci(reply); taskPos++; UI.Sound.move();
        if(taskPos>=s.task.solution.length){ taskDone=true; setCoach(s.task.explain,'ok'); }
        else setCoach('دورك مجدداً: أكمل التركيبة.');
        drawControls();
      },650);
    }
    function finishLesson(){
      var st=S(); var first=!st.lessonsDone[lesson.id];
      st.lessonsDone[lesson.id]=true; Store.bump('lessons');
      var stars=mistakes===0?3:(mistakes<=2?2:1);
      st.lessonStars=st.lessonStars||{}; st.lessonStars[lesson.id]=Math.max(st.lessonStars[lesson.id]||0,stars);
      var xp=first?20:5; Store.addXP(xp); UI.Sound.complete(); renderTop();
      var mins=Math.max(1,Math.round((Date.now()-startTime)/60000));
      var idx=c.lessons.indexOf(lesson); var nextL=c.lessons[idx+1];
      var dayLetters=['\u062d','\u0646','\u062b','\u0631','\u062e','\u062c','\u0633']; var days=['الأحد','الاثنين','الثلاثاء','الأربعاء','الخميس','الجمعة','السبت'];
      var html='<div class="lesson-complete">'+(window.Icons?Icons.mascot('coach','mascot complete-mascot'):'')+'<h1>أكملت الدرس!</h1><p class="muted">'+esc(lesson.title)+'</p><div class="complete-stars" aria-label="'+stars+' من 3 نجوم">'+[1,2,3].map(function(n){return '<span class="'+(n<=stars?'on':'')+'">'+I('star',{filled:n<=stars})+'</span>';}).join('')+'</div>'+
        '<div class="stat-cards"><div class="stat-card">'+I('star',{filled:true})+'<b id="xpCount">0</b>نقاط خبرة</div><div class="stat-card">'+I('clock')+'<b>'+mins+'</b>دقائق تعلم</div></div>';
      html+='<div class="card"><h3>سلسلة أيامك: '+st.streak+' يوم</h3><div class="week-row">';
      for(var d=6;d>=0;d--){ var dt=new Date(); dt.setDate(dt.getDate()-d); var k=Store.todayKey(dt); html+='<span class="week-day"><span class="week-letter">'+dayLetters[dt.getDay()]+'</span><i class="'+(st.activity[k]?'on':'')+(d===0?' today':'')+'" title="'+days[dt.getDay()]+'">'+(st.activity[k]?I('flame',{filled:true}):'·')+'</i></span>'; }
      html+='</div><p class="muted small" style="text-align:center">هدف اليوم: '+numOf(st.daily.xp,(st.dailyGoal||15))+' نقطة</p><div class="progress"><i style="width:'+Math.min(100,st.daily.xp/(st.dailyGoal||15)*100)+'%"></i></div></div>';
      if(mistakes) html+='<p class="muted small" style="text-align:center">أخطأت '+mistakes+' مرة في هذا الدرس: الأخطاء جزء من التعلم، راجع الدرس لاحقاً لتثبيته.</p>';
      if(nextL) html+='<div class="card"><h3>الدرس التالي: '+esc(nextL.title)+'</h3><p class="muted small">'+nextL.minutes+' دقائق · '+esc(nextL.section)+'</p><button class="btn primary" data-go="lesson/'+c.id+'/'+nextL.id+'" style="width:100%">'+I('play',{filled:true})+'ابدأ الدرس التالي</button></div>';
      else html+='<div class="card"><h3>أنهيت الدورة كاملة!</h3><p>جرّب اختبار الدورة لقياس ما تعلمته.</p><button class="btn primary" data-go="quiz/'+c.id+'" style="width:100%">'+I('trophy')+'اختبار الدورة</button></div>';
      html+='<div class="complete-actions"><button class="btn" data-go="course/'+c.id+'">'+I('map')+'خريطة الدورة</button><button class="btn" data-go="puzzles">'+I('puzzle')+'تدرّب على الألغاز</button></div></div>';
      view.innerHTML=html; bindGo(view);
      var el=document.getElementById('xpCount'); var cur=0;
      var iv=setInterval(function(){ cur+=2; if(cur>=xp){ cur=xp; clearInterval(iv); } el.textContent='+'+cur; },40);
      timers.push(iv);
    }
    draw();
  }

  /* ===== اختبار الدورة وورقة المراجعة ===== */
  function viewQuiz(cid){
    var c=courseById(cid); var qs=QUIZZES[cid]||[];
    if(!c||!qs.length){ view.innerHTML='<div class="card"><p>لا يوجد اختبار لهذه الدورة.</p></div>'; return; }
    var i=0, score=0, sel=null, checked=false;
    function draw(){
      if(i>=qs.length){
        var pct=Math.round(score/qs.length*100);
        var st=S(); if(st.quizBest[cid]==null||pct>st.quizBest[cid]) st.quizBest[cid]=pct;
        if(pct>=70) Store.addXP(15); else Store.save();
        renderTop();
        view.innerHTML='<div style="text-align:center"><div style="display:grid;place-items:center;color:var(--gold2)">'+I(pct>=70?'trophy':'book-open',{size:56,duotone:true})+'</div><h1>نتيجتك: '+pct+'٪</h1><p>أجبت عن '+score+' من '+qs.length+' أسئلة صحيحة.</p>'+(pct>=70?'<p class="muted">ممتاز! حصلت على 15 نقطة خبرة.</p>':'<p class="muted">راجع الدروس ثم أعد المحاولة: التعلم بالتكرار.</p>')+'</div><div class="row"><button class="btn primary" data-go="course/'+cid+'" style="flex:1">عودة للدورة</button><button class="btn" id="retryQuiz" style="flex:1">إعادة الاختبار</button></div>';
        bindGo(view);
        document.getElementById('retryQuiz').addEventListener('click',function(){ i=0; score=0; sel=null; checked=false; draw(); });
        return;
      }
      var q=qs[i];
      var html='<div class="row between"><span class="muted small">سؤال '+(i+1)+' من '+qs.length+'</span></div><div class="progress"><i style="width:'+(i/qs.length*100)+'%"></i></div><h2>'+esc(q.q)+'</h2>'+
        q.options.map(function(o,j){
          var cls='opt q-opt';
          if(checked&&j===q.answer) cls+=' correct';
          if(checked&&sel===j&&j!==q.answer) cls+=' wrong';
          if(!checked&&sel===j) cls+=' correct';
          return '<button class="'+cls+'" data-j="'+j+'">'+esc(o)+'</button>';
        }).join('');
      if(checked) html+='<div class="feedback '+(sel===q.answer?'ok':'bad')+'">'+esc(q.explain)+'</div>';
      html+='<button class="btn primary" id="qNext" style="width:100%" '+(sel==null?'disabled':'')+'>'+(checked? (i===qs.length-1?'عرض النتيجة':'السؤال التالي') : 'تحقق')+'</button>';
      view.innerHTML=html; bindGo(view);
      view.querySelectorAll('.q-opt').forEach(function(b){ b.addEventListener('click',function(){ if(checked) return; sel=parseInt(this.getAttribute('data-j')); draw(); }); });
      document.getElementById('qNext').addEventListener('click',function(){
        if(!checked){ checked=true; if(sel===q.answer){ score++; UI.Sound.correct(); } else UI.Sound.wrong(); draw(); }
        else { i++; sel=null; checked=false; draw(); }
      });
    }
    draw();
  }
  function viewCheat(cid){
    var c=courseById(cid); if(!c){ view.innerHTML='<div class="card"><p>الدورة غير موجودة.</p></div>'; return; }
    var html='<div class="no-print row between"><span class="muted small">ملخص الدورة في صفحة واحدة</span><button class="btn primary small" onclick="window.print()">'+I('download')+'طباعة الورقة</button></div>'+
      '<div class="cheat"><h1>ورقة مراجعة: '+esc(c.title)+'</h1><p class="muted">أهم أفكار الدورة في صفحة واحدة.</p>'+
      c.lessons.map(function(l){ return '<div class="kv"><span><b>'+esc(l.title)+'</b><br><span class="muted small">'+esc(l.intro)+'</span></span><span class="badge">'+esc(l.section)+'</span></div>'; }).join('')+
      '<h3>قيم القطع</h3><p>الوزير 9 · الرخ 5 · الفيل 3 · الحصان 3 · البيدق 1 · الملك لا يُقدَّر بثمن.</p></div>';
    view.innerHTML=html; bindGo(view);
  }

  /* ===== الألغاز ===== */
  function puzzleById(id){ return PUZZLES.filter(function(p){return p.id===id;})[0]; }
  function pickPuzzle(theme,review){
    var st=S();
    var pool=PUZZLES.slice();
    if(review){ pool=pool.filter(function(p){return st.puzzles.mistakes.indexOf(p.id)>=0;}); }
    else if(theme&&theme!=='الكل') pool=pool.filter(function(p){return p.theme===theme;});
    if(!pool.length) return null;
    var unsolved=pool.filter(function(p){return !st.puzzles.solved[p.id];});
    var src=unsolved.length? unsolved : pool;
    src.sort(function(a,b){ return Math.abs(a.rating-st.puzzles.rating)-Math.abs(b.rating-st.puzzles.rating); });
    var top=src.slice(0,Math.min(5,src.length));
    return top[Math.floor(Math.random()*top.length)];
  }
  function puzzleThemeIcon(t){
    if(t.indexOf('مات')>=0) return 'crown';
    if(t.indexOf('شوك')>=0) return 'lightning';
    if(t.indexOf('ربط')>=0) return 'target';
    if(t.indexOf('سيخ')>=0) return 'swap';
    if(t.indexOf('مكشوف')>=0) return 'eye';
    if(t.indexOf('تضحية')>=0) return 'sparkles';
    if(t.indexOf('ترقية')>=0) return 'queen';
    if(t.indexOf('نهايات')>=0) return 'castle';
    return 'puzzle';
  }
  function viewPuzzles(){
    var st=S();
    var themes=[]; PUZZLES.forEach(function(p){ if(themes.indexOf(p.theme)<0) themes.push(p.theme); });
    var acc=st.puzzles.attempts? Math.round(st.puzzles.correct/st.puzzles.attempts*100):0;
    var html=largeTitle('الألغاز','تبدأ من مستوى المبتدئ (مات في نقلة) وترتفع صعوبتها مع تصنيفك تلقائياً.')+
      '<div class="widget-row"><div class="widget"><b>'+st.puzzles.rating+'</b><span>تصنيفك في الألغاز</span></div>'+
      '<div class="widget"><b>'+acc+'٪</b><span>نسبة الحل الصحيح</span></div>'+
      '<div class="widget"><b>'+st.puzzles.streak+'</b><span>سلسلة حلول متتالية</span></div></div>'+
      '<div class="row" style="margin-top:12px"><button class="btn primary" id="pzStart" style="flex:1">ابدأ لغزاً مناسباً لمستواي</button>'+
      '<button class="btn" id="pzDaily">لغز اليوم</button>'+
      (st.puzzles.mistakes.length? '<button class="btn" id="pzReview">مراجعة أخطائي ('+st.puzzles.mistakes.length+')</button>' : '')+'</div>'+
      groupSection('حسب الموضوع',
      themes.map(function(t){ var n=PUZZLES.filter(function(p){return p.theme===t;}).length; var solved=PUZZLES.filter(function(p){return p.theme===t&&st.puzzles.solved[p.id];}).length;
        return '<button type="button" class="group-row tappable pz-theme" data-theme="'+esc(t)+'"><span class="icon-tile sm orange">'+I(puzzleThemeIcon(t),{duotone:true})+'</span><span class="row-text"><b>'+esc(t)+'</b><small>'+numOf(solved,n)+' محلولة</small></span><span class="row-value">'+n+' لغزاً</span><span class="row-chevron">'+I('chevron-left')+'</span></button>'; }).join(''));
    view.innerHTML=html;
    document.getElementById('pzStart').addEventListener('click',function(){ var p=pickPuzzle('مات في نقلة'); go('puzzle/'+p.id); });
    document.getElementById('pzDaily').addEventListener('click',function(){ go('puzzle/'+dailyPuzzle().id); });
    var rv=document.getElementById('pzReview'); if(rv) rv.addEventListener('click',function(){ var p=pickPuzzle(null,true); if(p) go('puzzle/'+p.id); });
    view.querySelectorAll('.pz-theme').forEach(function(b){ b.addEventListener('click',function(){ var p=pickPuzzle(this.getAttribute('data-theme')); if(p) go('puzzle/'+p.id); }); });
  }
  function viewPuzzle(id){
    var p=puzzleById(id); if(!p){ view.innerHTML='<div class="card"><p>اللغز غير موجود.</p></div>'; return; }
    var pos=0, mistakes=0, hintStage=0, done=false, board=null;
    var isDaily=dailyPuzzle().id===p.id;
    function draw(){
      var html='<div class="row between"><span class="badge">'+esc(p.theme)+' · تصنيف '+p.rating+'</span></div>'+
        '<h1 class="screen-title">'+(isDaily?'لغز اليوم':'لغز')+': '+(p.side==='w'?'الأبيض يلعب':'الأسود يلعب')+'</h1>'+
        '<div id="pzCoach">'+UI.coach('جد أفضل نقلة. فكّر في الكشات والأخذات والتهديدات أولاً.')+'</div><div id="pzFb"></div>'+
        boardHTML('pzBoard')+
        '<div class="row" style="justify-content:center;margin-top:10px"><button class="btn" id="pzHint">'+I('lightbulb')+'تلميح</button><button class="btn" id="pzShow">'+I('eye')+'أرني الحل</button>'+threatBtnHTML('pzThreat')+'<button class="btn ghost" id="pzRetry">'+I('refresh')+'حاول مجدداً</button></div>'+
        '<div id="pzNext"></div>';
      view.innerHTML=html; bindGo(view);
      board=new BoardUI.Board(document.getElementById('pzBoard'),{
        fen:p.fen, orientation:p.side, threatened:true,
        canMove:function(g){ return !done && g.turn()===p.side; },
        onMove:function(m,u){ onMove(m,u); }
      });
      document.getElementById('pzHint').addEventListener('click',function(){
        if(done) return; var exp=p.solution[pos];
        if(hintStage===0){ hintStage=1; board.highlight(exp.slice(0,2)); setCoach('تلميح: القطعة المطلوبة مميزة على اللوحة.'); }
        else { hintStage=2; board.setArrows([{from:exp.slice(0,2),to:exp.slice(2,4)}]); setCoach('السهم يريك النقلة الصحيحة. نفّذها بنفسك.'); }
      });
      document.getElementById('pzShow').addEventListener('click',function(){
        if(done) return;
        var seq=p.solution.slice(pos); var i=0;
        function stepShow(){
          if(i>=seq.length){ finish(false); return; }
          board.moveUci(seq[i]); i++; later(stepShow,700);
        }
        stepShow();
      });
      bindThreatBtn('pzThreat',function(){ return board; });
      document.getElementById('pzRetry').addEventListener('click',function(){ pos=0; mistakes=0; hintStage=0; done=false; draw(); });
    }
    function setCoach(t,cls){ document.getElementById('pzCoach').innerHTML=UI.coach(t,cls); }
    function onMove(m,u){
      var exp=p.solution[pos];
      if(u===exp){
        pos++; UI.Sound.correct(); board.highlight(null); board.setArrows([]);
        if(pos>=p.solution.length){ finish(true); return; }
        setCoach('أحسنت! يرد الخصم الآن...');
        later(function(){
          board.moveUci(p.solution[pos]); pos++; UI.Sound.move();
          if(pos>=p.solution.length) finish(true); else setCoach('دورك: أكمل الحل.');
        },650);
      } else {
        mistakes++; UI.Sound.wrong();
        setCoach('ليست النقلة الصحيحة. حاول مجدداً أو اطلب تلميحاً.','bad');
        later(function(){ board.undo(); },650);
      }
    }
    function finish(solvedByUser){
      if(done) return; done=true;
      var st=S(); st.puzzles.attempts++;
      var clean=solvedByUser&&mistakes===0;
      if(solvedByUser){
        st.puzzles.correct++; st.puzzles.solved[p.id]=true;
        st.puzzles.streak++; if(st.puzzles.streak>st.puzzles.bestStreak) st.puzzles.bestStreak=st.puzzles.streak;
        st.puzzles.rating+= clean?12:6;
        st.puzzles.mistakes=st.puzzles.mistakes.filter(function(x){return x!==p.id;});
        Store.bump('puzzles'); Store.addXP(clean?10:6); UI.Sound.complete();
      } else {
        st.puzzles.streak=0; st.puzzles.rating=Math.max(400,st.puzzles.rating-8);
        if(st.puzzles.mistakes.indexOf(p.id)<0) st.puzzles.mistakes.push(p.id);
        Store.save();
      }
      if(isDaily&&solvedByUser){ st.puzzles.dailyDone[Store.todayKey()]=true; Store.save(); }
      renderTop();
      setCoach((solvedByUser?'حل صحيح! ':'هذا هو الحل. ')+p.explain, solvedByUser?'ok':'');
      var nxt=pickPuzzle(p.theme);
      document.getElementById('pzNext').innerHTML='<div class="row" style="margin-top:12px"><button class="btn primary" id="pzNextBtn" style="flex:1">'+I('puzzle')+'لغز آخر</button><button class="btn" data-go="puzzles" style="flex:1">كل المواضيع</button></div>';
      bindGo(view);
      document.getElementById('pzNextBtn').addEventListener('click',function(){ if(nxt) go('puzzle/'+nxt.id); });
    }
    draw();
  }

  /* ===== اللعب ضد المحرك ===== */
  function viewPlay(botMode){
    var LEVELS={ beginner:{name:'مبتدئ',depth:1,rand:150,blunder:0.25}, medium:{name:'متوسط',depth:2,rand:40,blunder:0.05}, advanced:{name:'متقدم',depth:3,rand:0,blunder:0} };
    /* مستوى المحرك واللون محفوظان في الإعدادات فيُستعادان عند دخول اللعب */
    var prefs=(S().settings||{});
    var cfg={ side:prefs.playSide==='b'?'b':'w', level:LEVELS[prefs.playLevel]?prefs.playLevel:'beginner', clock:false };
    var board=null, gameOver=false, clockTimer=null, times={w:600,b:600}, lastTick=null, botTimer=null;
    function persistPlayPrefs(){
      var st=S(); st.settings=st.settings||{};
      st.settings.playLevel=cfg.level; st.settings.playSide=cfg.side; Store.save();
    }
    function savedGame(){ if(botMode) return null; var s=S().playGame; return (s&&s.moves&&s.moves.length)? s : null; }
    function clearSaved(){ var st=S(); st.playGame=null; Store.save(); }
    function savePlay(){
      if(botMode||!board) return;
      var st=S();
      st.playGame={ moves:board.game.history({verbose:true}).map(function(m){ return BoardUI.uci(m); }),
        fen:board.game.fen(), side:cfg.side, level:cfg.level, clock:cfg.clock,
        times:{w:times.w,b:times.b}, orientation:board.orientation, over:gameOver, savedAt:Date.now() };
      Store.save();
    }
    function draw(fresh){
      clearTimers(); if(clockTimer) clearInterval(clockTimer); if(botTimer) clearTimeout(botTimer);
      try{ Engine.warmup(); }catch(e){}
      var saved=fresh? null : savedGame();
      if(saved){ cfg.side=saved.side||'w'; cfg.level=LEVELS[saved.level]?saved.level:'beginner'; cfg.clock=!!saved.clock; times={w:saved.times?saved.times.w:600,b:saved.times?saved.times.b:600}; persistPlayPrefs(); }
      else times={w:600,b:600};
      gameOver=false;
      var setupHTML='';
      var html=botMode? '<h1 class="play-title">معركة المحركات</h1>' : largeTitle('العب','مباراة كاملة ضد المحرك، بمستوى يناسبك.');
      if(botMode){
        setupHTML='<p class="muted small" style="margin-top:10px">شاهد محركين يلعبان مباراة كاملة وتعلّم من نقلاتهما. يمكنك الإيقاف المؤقت أو بدء مباراة جديدة.</p>';
      } else {
        setupHTML='<div class="play-setup">'+groupSection('إعداد المباراة',
          '<div class="group-row seg-row"><span class="row-text"><b>العب بـ</b></span>'+segmentedHTML([{v:'w',label:'الأبيض'},{v:'b',label:'الأسود'}],cfg.side,'data-side','side-seg')+'</div>'+
          '<div class="group-row seg-row"><span class="row-text"><b>مستوى المحرك</b></span>'+segmentedHTML(Object.keys(LEVELS).map(function(k){return {v:k,label:LEVELS[k].name};}),cfg.level,'data-lvl','lvl-seg')+'</div>'+
          '<div class="group-row switch-row"><span class="icon-tile sm blue">'+I('clock',{duotone:true})+'</span><span class="row-text"><b>ساعة 10 دقائق</b><small>لكل لاعب</small></span><button type="button" class="ios-switch" role="switch" aria-checked="'+cfg.clock+'" id="clockToggle" aria-label="ساعة 10 دقائق"><span class="knob"></span></button></div>')+'</div>';
      }
      html+='<div class="play-board-section"><div id="playTopBar"></div>'+boardHTML('playBoard')+'<div id="playBottomBar"></div></div><div id="playStatus"></div>'+
        '<div class="row play-actions">'+
        (botMode? '<button class="btn primary" id="botToggle">'+I('pause')+'إيقاف مؤقت</button><button class="btn" id="botNew">'+I('refresh')+'مباراة جديدة</button>' :
        '<button class="btn primary" id="newGame">'+I('refresh')+'مباراة جديدة</button><button class="btn" id="undoBtn">'+I('undo')+'تراجع</button><button class="btn danger" id="resignBtn">'+I('flag')+'استسلام</button><button class="btn" id="flipBtn">'+I('swap')+'قلب اللوحة</button>'+threatBtnHTML('playThreat')+'<button class="btn" id="pgnBtn">'+I('copy')+'نسخ النقلات</button>')+'</div>'+
        setupHTML+'<h3>النقلات</h3><div class="movelist" id="moveList"></div>';
      view.innerHTML=html;
      board=new BoardUI.Board(document.getElementById('playBoard'),{
        orientation: botMode? 'w' : (saved&&saved.orientation? saved.orientation : cfg.side), threatened:true,
        canMove:function(g){ return !botMode && !gameOver && g.turn()===cfg.side; },
        onMove:function(m){ afterUserMove(m); }
      });
      if(saved&&!botMode){
        saved.moves.forEach(function(u){ board.moveUci(u); });
        if(saved.over) gameOver=true;
      }
      updateBars();
      if(botMode) updateStatus('المباراة جارية...');
      else if(saved&&saved.over) updateStatus('هذه مباراة منتهية محفوظة. ابدأ مباراة جديدة للعب مجدداً.','info');
      else if(saved) updateStatus(board.game.turn()===cfg.side? 'استُعيدت مباراتك: دورك' : 'استُعيدت مباراتك: المحرك يفكر...');
      else updateStatus(cfg.side==='w'?'دورك: العب نقلتك الأولى':'المحرك يبدأ...');
      bindSegmented(view);
      if(!botMode){
        view.querySelectorAll('[data-side]').forEach(function(b){ b.addEventListener('click',function(){ cfg.side=this.getAttribute('data-side'); persistPlayPrefs(); clearSaved(); draw(true); }); });
        view.querySelectorAll('[data-lvl]').forEach(function(b){ b.addEventListener('click',function(){
          /* تغيير المستوى لا يصفّر المباراة: يُحفظ ويُطبّق من نقلة المحرك التالية */
          cfg.level=this.getAttribute('data-lvl');
          persistPlayPrefs();
          view.querySelectorAll('[data-lvl]').forEach(function(x){
            var on=x.getAttribute('data-lvl')===cfg.level;
            x.classList.toggle('on',on); x.setAttribute('aria-selected',on);
          });
          bindSegmented(view);
          updateBars(); savePlay();
          if(!gameOver) updateStatus(board.game.history().length? 'طُبّق مستوى «'+LEVELS[cfg.level].name+'» من نقلة المحرك التالية' : 'مستوى المحرك: '+LEVELS[cfg.level].name);
        }); });
        document.getElementById('clockToggle').addEventListener('click',function(){
          cfg.clock=!cfg.clock;
          this.setAttribute('aria-checked',cfg.clock);
          if(cfg.clock&&!gameOver) startClock();
          else if(clockTimer){ clearInterval(clockTimer); clockTimer=null; }
          updateBars(); savePlay();
        });
        document.getElementById('newGame').addEventListener('click',function(){ clearSaved(); draw(true); });
        document.getElementById('undoBtn').addEventListener('click',function(){ if(board.game.history().length){ board.undo(); if(board.game.turn()!==cfg.side&&board.game.history().length) board.undo(); gameOver=false; updateBars(); updateStatus('دورك'); savePlay(); } });
        document.getElementById('resignBtn').addEventListener('click',function(){ endGame(cfg.side==='w'?'0-1':'1-0','استسلمت. مباراة جيدة، جرّب مجدداً!'); });
        document.getElementById('flipBtn').addEventListener('click',function(){ board.flip(); updateBars(); savePlay(); });
        bindThreatBtn('playThreat',function(){ return board; });
        document.getElementById('pgnBtn').addEventListener('click',function(){ UI.copyText(board.game.pgn(),'تم نسخ نقلات المباراة'); });
        if(cfg.clock&&!gameOver) startClock();
        if(!saved&&cfg.side==='b') later(engineMove,1000);
        else if(saved&&!saved.over&&board.game.turn()!==cfg.side) later(engineMove,900);
      } else {
        var paused=false;
        document.getElementById('botToggle').addEventListener('click',function(){ paused=!paused; this.textContent=paused?'استئناف':'إيقاف مؤقت'; });
        document.getElementById('botNew').addEventListener('click',draw);
        (function botStep(){
          if(gameOver) return;
          if(paused){ botTimer=setTimeout(botStep,500); return; }
          if(board.game.game_over()){ endGame(board.game.in_checkmate()? (board.game.turn()==='w'?'0-1':'1-0') : '1/2-1/2','انتهت المباراة'); return; }
          Engine.bestMoveAsync(board.game.fen(),2,20,function(res){
            if(gameOver) return;
            if(res&&res.uci){ var bm=board.moveUci(res.uci,1.4); UI.Sound[bm&&bm.captured?'capture':'move'](); updateBars(); }
            botTimer=setTimeout(botStep,950);
          });
        })();
      }
    }
    function fmtClock(sec){ sec=Math.max(0,Math.ceil(sec)); return Math.floor(sec/60)+':'+String(sec%60).padStart(2,'0'); }
    function startClock(){
      lastTick=Date.now();
      var ticks=0;
      clockTimer=setInterval(function(){
        if(!document.getElementById('playBoard')){ clearInterval(clockTimer); clockTimer=null; savePlay(); return; }
        if(gameOver) return;
        var now=Date.now(); var dt=(now-lastTick)/1000; lastTick=now;
        var turn=board.game.turn(); times[turn]-=dt;
        if(times[turn]<=0){ endGame(turn==='w'?'0-1':'1-0','انتهى الوقت'); }
        updateBars();
        if(++ticks%8===0) savePlay();
      },250);
    }
    function updateBars(){
      if(!document.getElementById('playTopBar')) return;
      var g=board.game; var cap=capturedBars(g);
      var orient=board.orientation;
      var topColor=orient==='w'?'b':'w';
      function bar(color,isTop){
        var name= botMode? (color==='w'?'المحرك الأبيض':'المحرك الأسود') : (color===cfg.side?'أنت':'المحرك ('+LEVELS[cfg.level].name+')');
        var capHtml= color==='w'? cap.bottom : cap.top;
        var diffHtml='';
        if(cap.diffVal>0&&color==='w') diffHtml='<span class="badge">+'+cap.diffVal+'</span>';
        if(cap.diffVal<0&&color==='b') diffHtml='<span class="badge">+'+(-cap.diffVal)+'</span>';
        var clockHtml= cfg.clock&&!botMode? '<span class="clock '+(g.turn()===color&&!gameOver?'active':'')+' '+(times[color]<30?'low':'')+'">'+fmtClock(times[color])+'</span>' : '';
        return playerBar(name,capHtml,diffHtml+clockHtml);
      }
      document.getElementById('playTopBar').innerHTML=bar(topColor,true);
      document.getElementById('playBottomBar').innerHTML=bar(orient==='w'?'w':'b',false);
      document.getElementById('moveList').innerHTML=BoardUI.moveListHTML(g);
      var ml=document.getElementById('moveList'); ml.scrollTop=ml.scrollHeight;
    }
    function updateStatus(txt,cls){ var el=document.getElementById('playStatus'); if(el) el.innerHTML='<div class="feedback '+(cls||'info')+'">'+esc(txt)+'</div>'; }
    function afterUserMove(m){
      UI.Sound[m.captured?'capture':'move']();
      updateBars(); savePlay();
      if(checkEnd()) return;
      updateStatus('المحرك يفكر...');
      /* إيقاع طبيعي: وقت كافٍ ليرى اللاعب نقلته تستقر ثم يلاحظ نقلة المحرك */
      later(engineMove,1050+Math.random()*450);
    }
    function engineMove(){
      if(gameOver) return;
      var L=LEVELS[cfg.level];
      var moves=board.game.moves({verbose:true});
      if(!moves.length){ checkEnd(); return; }
      function apply(u){
        if(gameOver||!u) return;
        var mm=board.moveUci(u,1.7); UI.Sound[mm&&mm.captured?'capture':'move'](); updateBars(); savePlay();
        later(function(){ board.pulseSquare(u.slice(2,4)); },420);
        if(checkEnd()) return;
        updateStatus(board.game.in_check()? 'كش! دورك للدفاع' : 'دورك');
      }
      if(Math.random()<L.blunder){ apply(BoardUI.uci(moves[Math.floor(Math.random()*moves.length)])); return; }
      Engine.bestMoveAsync(board.game.fen(),L.depth,L.rand,function(res){ apply(res&&res.uci); });
    }
    function checkEnd(){
      var g=board.game;
      if(g.in_checkmate()){ endGame(g.turn()==='w'?'0-1':'1-0','مات!'); return true; }
      if(g.in_stalemate()){ endGame('1/2-1/2','جمود: تعادل'); return true; }
      if(g.in_draw()||g.insufficient_material()){ endGame('1/2-1/2','تعادل'); return true; }
      return false;
    }
    function endGame(result,reason){
      if(gameOver) return; gameOver=true;
      if(clockTimer) clearInterval(clockTimer); if(botTimer) clearTimeout(botTimer);
      var msg=reason;
      if(!botMode){
        var st=S(); st.games.played++; Store.bump('games');
        var userWon=(result==='1-0'&&cfg.side==='w')||(result==='0-1'&&cfg.side==='b');
        var draw=result==='1/2-1/2';
        if(userWon){ st.games.won++; Store.addXP(15); msg+=' — فزت! أحسنت، +15 نقطة'; UI.Sound.complete(); }
        else if(draw){ st.games.drawn++; Store.addXP(5); msg+=' — تعادل، +5 نقاط'; }
        else { st.games.lost++; Store.addXP(3); msg+=' — خسرت هذه المرة، +3 نقاط للمحاولة'; }
        Store.save(); renderTop();
      }
      updateStatus(msg+' ('+result+')', result==='1/2-1/2'?'info':'ok');
      updateBars(); savePlay();
    }
    draw();
  }

  /* ===== الافتتاحيات ===== */
  function openingDue(o){
    var rec=S().openings[o.id];
    if(!rec) return true;
    if(rec.lastResult==='fail') return true;
    var days=(Date.now()-new Date(rec.lastDate).getTime())/86400000;
    return days>=2;
  }
  function viewOpenings(){
    var st=S();
    var html=largeTitle('الافتتاحيات','العب نقلات ذخيرتك بنفسك، والمدرب يرد بنقلات الخصم ويشرح كل فكرة.')+
      groupSection('ذخيرتك',OPENINGS.map(function(o){
        var rec=st.openings[o.id]; var due=openingDue(o);
        return groupRow({icon:'flag',tone:'purple',title:o.name,
          sub:o.desc,
          extra:'<small>تلعب بـ'+(o.side==='w'?'الأبيض':'الأسود')+' · '+o.moves.length+' نقلة'+(rec? ' · أكملتها '+rec.completions+' مرة':' · لم تتدرب عليها بعد')+'</small>',
          value:due?'مستحقة':'', go:'opening/'+o.id});
      }).join(''),'الخطوط المستحقة للمراجعة تحتاج تدريباً قريباً لتترسخ في ذاكرتك.');
    view.innerHTML=html; bindGo(view);
  }
  function viewOpening(id){
    var o=OPENINGS.filter(function(x){return x.id===id;})[0];
    if(!o){ view.innerHTML='<div class="card"><p>الافتتاحية غير موجودة.</p></div>'; return; }
    var idx=0, mistakes=0, done=false, board=null;
    function draw(){
      var html='<div class="row between"><span class="badge">تلعب بـ'+(o.side==='w'?'الأبيض':'الأسود')+'</span></div>'+
        '<h1 class="screen-title">'+esc(o.name)+' <span class="muted small ltr">('+esc(o.nameEn)+')</span></h1><p class="muted">'+esc(o.desc)+'</p>'+
        '<div class="progress"><i style="width:'+(idx/o.moves.length*100)+'%"></i></div><p class="muted small">النقلة '+(Math.min(idx+1,o.moves.length))+' من '+o.moves.length+'</p>'+
        '<div id="opCoach"></div>'+boardHTML('opBoard')+
        '<div class="row" style="justify-content:center;margin-top:10px"><button class="btn" id="opHint">'+I('lightbulb')+'تلميح</button><button class="btn ghost" id="opRestart">'+I('refresh')+'إعادة</button></div><div id="opDone"></div>';
      view.innerHTML=html; bindGo(view);
      board=new BoardUI.Board(document.getElementById('opBoard'),{
        orientation:o.side, threatened:true,
        canMove:function(g){ return !done && g.turn()===o.side; },
        onMove:function(m,u){ onMove(m,u); }
      });
      document.getElementById('opHint').addEventListener('click',function(){
        if(done||idx>=o.moves.length) return;
        var mv=o.moves[idx];
        board.setArrows([{from:mv.uci.slice(0,2),to:mv.uci.slice(2,4)}]);
        setCoach('النقلة الصحيحة هي '+mv.san+': '+mv.idea);
      });
      document.getElementById('opRestart').addEventListener('click',function(){ idx=0; mistakes=0; done=false; draw(); maybeAuto(); });
      setCoach(idx<o.moves.length? ('دورك: العب نقلة ذخيرتك. تلميح صغير: '+o.moves[idx].idea) : 'اكتمل الخط.');
      maybeAuto();
    }
    function setCoach(t,cls){ var el=document.getElementById('opCoach'); if(el) el.innerHTML=UI.coach(t,cls); }
    function maybeAuto(){
      if(done||idx>=o.moves.length) return;
      if(board.game.turn()!==o.side){
        later(function(){
          var mv=o.moves[idx]; board.moveUci(mv.uci); idx++; UI.Sound.move();
          setCoach('لعب الخصم '+mv.san+': '+mv.idea+' — دورك الآن.');
          drawProgress();
        },700);
      }
    }
    function drawProgress(){
      var bar=view.querySelector('.progress i'); if(bar) bar.style.width=(idx/o.moves.length*100)+'%';
    }
    function onMove(m,u){
      var mv=o.moves[idx];
      if(u===mv.uci){
        idx++; UI.Sound.correct(); board.setArrows([]);
        setCoach('صحيح! '+mv.san+': '+mv.idea,'ok');
        drawProgress();
        if(idx>=o.moves.length){ finish(); return; }
        later(function(){
          var om=o.moves[idx]; board.moveUci(om.uci); idx++; UI.Sound.move();
          if(idx>=o.moves.length){ finish(); return; }
          setCoach('لعب الخصم '+om.san+'. دورك: '+o.moves[idx].idea);
          drawProgress();
        },700);
      } else {
        mistakes++; UI.Sound.wrong();
        setCoach('هذه ليست نقلة الذخيرة. فكّر في الخطة: '+mv.idea,'bad');
        later(function(){ board.undo(); },650);
        if(mistakes>=2) board.setArrows([{from:mv.uci.slice(0,2),to:mv.uci.slice(2,4)}]);
      }
    }
    function finish(){
      done=true;
      var st=S(); var rec=st.openings[o.id]||{completions:0};
      rec.completions++; rec.lastResult=mistakes===0?'pass':'fail'; rec.lastDate=new Date().toISOString();
      st.openings[o.id]=rec; Store.bump('openings'); Store.addXP(mistakes===0?15:8); UI.Sound.complete(); renderTop();
      setCoach(mistakes===0? 'خط كامل بلا أخطاء! ذخيرتك تترسخ.' : 'أكملت الخط مع '+mistakes+' خطأ. سيعود هذا الخط للمراجعة قريباً.','ok');
      document.getElementById('opDone').innerHTML='<div class="row" style="margin-top:12px"><button class="btn primary" id="opAgain" style="flex:1">'+I('refresh')+'تدرّب مجدداً</button><button class="btn" data-go="openings" style="flex:1">افتتاحيات أخرى</button></div>';
      bindGo(view);
      document.getElementById('opAgain').addEventListener('click',function(){ idx=0; mistakes=0; done=false; draw(); });
    }
    draw();
  }

  /* ===== التحليل ===== */
  function viewAnalysis(){
    var board=null;
    var html=largeTitle('التحليل','حرّك القطع بحرية للطرفين، واستورد وضعية، واسأل المحرك عن أفضل نقلة.')+
      boardHTML('anBoard')+
      '<div id="anEval"></div>'+
      '<div class="row" style="justify-content:center;margin-top:10px"><button class="btn primary" id="anBest">'+I('brain')+'أفضل نقلة للمحرك</button><button class="btn" id="anPlayBest">'+I('play',{filled:true})+'العب أفضل نقلة</button>'+threatBtnHTML('anThreat')+'<button class="btn" id="anUndo">'+I('undo')+'تراجع</button><button class="btn" id="anFlip">'+I('swap')+'قلب اللوحة</button><button class="btn" id="anReset">'+I('refresh')+'إعادة البداية</button></div>'+
      '<label>استيراد وضعية</label><input type="text" id="fenIn" class="ltr" placeholder="الصق رمز الوضعية هنا"><div class="row" style="margin-top:8px"><button class="btn" id="fenLoad">'+I('upload')+'تحميل الوضعية</button><button class="btn" id="fenCopy">'+I('copy')+'نسخ وضعية اللوحة</button><button class="btn" id="pgnCopy">'+I('copy')+'نسخ النقلات</button></div>'+
      '<div id="anMsg"></div><h3>النقلات</h3><div class="movelist" id="anMoves"></div>';
    view.innerHTML=html;
    board=new BoardUI.Board(document.getElementById('anBoard'),{ threatened:true, onMove:function(m){ UI.Sound[m.captured?'capture':'move'](); refresh(); } });
    bindThreatBtn('anThreat',function(){ return board; });
    function refresh(){
      document.getElementById('anMoves').innerHTML=BoardUI.moveListHTML(board.game);
      showEval();
    }
    function showEval(){
      var sc=Engine.evaluate(board.game);
      var pct=50+Math.max(-500,Math.min(500,sc))/10;
      var txt=board.game.in_checkmate()? 'مات' : ('تقييم المحرك: '+(sc>0?'+':'')+(sc/100).toFixed(1)+' '+(sc>30?'لصالح الأبيض':(sc<-30?'لصالح الأسود':'متعادل تقريباً')));
      document.getElementById('anEval').innerHTML='<p class="small" style="text-align:center">'+txt+'</p><div class="evalbar"><i style="width:'+pct+'%"></i></div>';
    }
    function best(cb){
      document.getElementById('anMsg').innerHTML='<div class="feedback info">المحرك يفكر...</div>';
      Engine.bestMoveAsync(board.game.fen(),2,0,function(res){
        if(!res){ document.getElementById('anMsg').innerHTML='<div class="feedback info">لا توجد نقلات: انتهت الوضعية.</div>'; if(cb) cb(null); return; }
        board.setArrows([{from:res.uci.slice(0,2),to:res.uci.slice(2,4)}]);
        document.getElementById('anMsg').innerHTML='<div class="feedback ok">أفضل نقلة: <span class="ltr">'+esc(res.san)+'</span> (تقييم '+(res.score/100).toFixed(1)+')</div>';
        if(cb) cb(res);
      });
    }
    document.getElementById('anBest').addEventListener('click',function(){ best(); });
    document.getElementById('anPlayBest').addEventListener('click',function(){ best(function(r){ if(r){ board.moveUci(r.uci); refresh(); } }); });
    document.getElementById('anUndo').addEventListener('click',function(){ board.undo(); board.setArrows([]); refresh(); });
    document.getElementById('anFlip').addEventListener('click',function(){ board.flip(); });
    document.getElementById('anReset').addEventListener('click',function(){ board.setFen('rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1'); refresh(); });
    document.getElementById('fenLoad').addEventListener('click',function(){
      var v=document.getElementById('fenIn').value.trim();
      if(board.setFen(v)){ document.getElementById('anMsg').innerHTML='<div class="feedback ok">تم تحميل الوضعية.</div>'; refresh(); }
      else document.getElementById('anMsg').innerHTML='<div class="feedback bad">رمز الوضعية غير صالح. تأكد من نسخه كاملاً.</div>';
    });
    document.getElementById('fenCopy').addEventListener('click',function(){ UI.copyText(board.game.fen(),'تم نسخ رمز الوضعية'); });
    document.getElementById('pgnCopy').addEventListener('click',function(){ UI.copyText(board.game.pgn(),'تم نسخ النقلات'); });
    refresh();
  }

  /* ===== تقدمي والإعدادات ===== */
  var BOARD_THEMES=[
    ['teal','أخضر مزرق','#d7ecec','#2e7f86'],['classic','بني كلاسيكي','#ecd9b0','#a5713f'],
    ['green','أخضر','#eef0d2','#739552'],['blue','أزرق','#dbe7f5','#4a7fb5'],
    ['grey','رمادي','#e8e8e8','#8a8a8a'],['royal','ملكي بنفسجي','#e9e2f5','#6b4fa1'],
    ['midnight','ليلي','#9db4d0','#33415e'],['wood','خشبي','#e8c890','#8a5a28'],
    ['ocean','محيطي','#cfeef2','#22708a'],['forest','غابات','#e4eeda','#3d6b35']
  ];
  var PIECE_SETS=[['cburnett','كلاسيكي'],['merida','ميريدا'],['alpha','ألفا']];
  function achievements(){
    var st=S();
    var lessons=Object.keys(st.lessonsDone).length;
    var solved=Object.keys(st.puzzles.solved).length;
    var openingsDone=Object.keys(st.openings).filter(function(k){return st.openings[k].completions>0;}).length;
    return [
      {icon:'book-open',t:'أول درس',cur:lessons,goal:1},{icon:'library',t:'10 دروس',cur:lessons,goal:10},
      {icon:'graduation-cap',t:'25 درساً',cur:lessons,goal:25},{icon:'trophy',t:'كل الدروس',cur:lessons,goal:73},
      {icon:'star',t:'100 نقطة خبرة',cur:st.xp,goal:100},{icon:'sparkles',t:'500 نقطة خبرة',cur:st.xp,goal:500},
      {icon:'flame',t:'سلسلة 3 أيام',cur:st.bestStreak,goal:3},{icon:'flame',t:'سلسلة 7 أيام',cur:st.bestStreak,goal:7},
      {icon:'puzzle',t:'10 ألغاز محلولة',cur:solved,goal:10},{icon:'target',t:'50 لغزاً محلولاً',cur:solved,goal:50},
      {icon:'flag',t:'3 افتتاحيات متقنة',cur:openingsDone,goal:3},{icon:'swords',t:'أول فوز على المحرك',cur:st.games.won,goal:1},
      {icon:'crown',t:'5 انتصارات',cur:st.games.won,goal:5}
    ];
  }
  function viewProgress(){
    var st=S(); var lp=Store.levelProgress();
    var acc=st.puzzles.attempts? Math.round(st.puzzles.correct/st.puzzles.attempts*100):0;
    var html=largeTitle('تقدمي')+'<div class="card profile-card ios-cell"><div class="ring-wrap">'+UI.progressRing(lp.pct,lp.level)+'<div><h3 style="margin:0">المستوى '+lp.level+'</h3><p class="muted small">'+st.xp+' نقطة خبرة · '+(st.gems||0)+' جوهرة (تُكسب بالتعلم فقط)</p><p class="muted small">سلسلة حالية '+st.streak+' يوم · الأفضل '+st.bestStreak+' يوم</p></div></div></div>';
    html+='<h2 class="ios-section-title">سلسلة الأيام</h2><div class="streak-cal">';
    var calLetters=['\u062d','\u0646','\u062b','\u0631','\u062e','\u062c','\u0633'];
    for(var d=27;d>=0;d--){ var dt=new Date(); dt.setDate(dt.getDate()-d); var k=Store.todayKey(dt); html+='<i class="'+(st.activity[k]?'on':'')+(d===0?' today':'')+'"><span class="cal-letter">'+calLetters[dt.getDay()]+'</span><span class="cal-num">'+dt.getDate()+'</span></i>'; }
    html+='</div>';
    html+=groupSection('الإنجازات',achievements().map(function(a){
      var done=a.cur>=a.goal;
      return '<div class="ach '+(done?'unlocked':'')+'"><span class="ic">'+I(a.icon,{duotone:true,filled:done})+'</span><div class="ach-main"><b>'+esc(a.t)+'</b><div class="progress"><i style="width:'+Math.min(100,a.cur/a.goal*100)+'%"></i></div><span class="muted small">'+numOf(Math.min(a.cur,a.goal),a.goal)+'</span></div>'+(done?'<span class="badge free">مفتوح</span>':'')+'</div>';
    }).join(''));
    html+=groupSection('أرقامك',
      groupRow({icon:'target',tone:'orange',title:'دقة الألغاز',value:acc+'٪ ('+st.puzzles.correct+' من '+st.puzzles.attempts+')'})+
      groupRow({icon:'chart',tone:'blue',title:'تصنيف الألغاز',value:String(st.puzzles.rating)})+
      groupRow({icon:'refresh',tone:'red',title:'ألغاز للمراجعة',value:String(st.puzzles.mistakes.length)})+
      groupRow({icon:'swords',tone:'purple',title:'مباريات ضد المحرك',sub:'فوز '+st.games.won+' · تعادل '+st.games.drawn+' · خسارة '+st.games.lost,value:String(st.games.played)})+
      groupRow({icon:'star',tone:'',title:'هدف اليوم',value:numOf(st.daily.xp,(st.dailyGoal||15))+' نقطة'}));
    html+=groupSection('تقدم الدورات',COURSES.map(function(c){ var cp=courseProgress(c);
      return groupRow({icon:courseIconName(c),tone:courseTone(c),title:c.title,value:numOf(cp.done,cp.total),extra:'<span class="progress row-progress"><i style="width:'+cp.pct+'%"></i></span>',go:'course/'+c.id});
    }).join(''));
    /* الإعدادات */
    var set=st.settings||{};
    html+=groupSection('لون اللوحة','<div class="group-row swatch-row"><div class="row swatches">'+
      BOARD_THEMES.map(function(t){ return '<span style="text-align:center"><button class="swatch theme-swatch '+((set.boardTheme||'classic')===t[0]?'on':'')+'" data-theme="'+t[0]+'" aria-label="'+t[1]+'"><i style="background:'+t[2]+'"></i><i style="background:'+t[3]+'"></i><i style="background:'+t[3]+'"></i><i style="background:'+t[2]+'"></i></button><div class="muted small">'+t[1]+'</div></span>'; }).join('')+'</div></div>','كل ألوان اللوحة مجانية.');
    html+=groupSection('شكل القطع','<div class="group-row seg-row">'+segmentedHTML(PIECE_SETS.map(function(p){return {v:p[0],label:p[1]};}),set.pieceSet||'cburnett','data-set','piece-seg')+'</div>');
    html+=groupSection('خيارات اللوحة',
      switchRow('sound',set.sound!==false,'الصوت','أصوات النقلات والإكمال','volume','red')+
      switchRow('threatened',!!set.threatened,'المربعات المهددة','هجمات الخصم بالأحمر وقطعك المهددة بالكهرماني','eye','orange')+
      switchRow('perspective',!!set.perspective,'منظور ثلاثي الأبعاد','ميلان خفيف للوحة','cube','purple')+
      switchRow('coords',set.coords!==false,'الإحداثيات','حروف وأرقام المربعات على الحواف','grid','blue'));
    html+=groupSection('بياناتك',
      '<div class="group-row"><span class="row-text"><small>تقدمك محفوظ في متصفح هذا الجهاز فقط، بلا حساب ولا خادم. صدّر نسخة احتياطية قبل تغيير الجهاز.</small></span></div>'+
      '<button type="button" class="group-row tappable" id="expBtn"><span class="icon-tile sm blue">'+I('download',{duotone:true})+'</span><span class="row-text"><b>تصدير التقدم</b></span><span class="row-chevron">'+I('chevron-left')+'</span></button>'+
      '<button type="button" class="group-row tappable" id="impBtn"><span class="icon-tile sm green">'+I('upload',{duotone:true})+'</span><span class="row-text"><b>استيراد التقدم</b></span><span class="row-chevron">'+I('chevron-left')+'</span></button>'+
      '<div class="group-row"><span class="row-text"><label for="dataBox" class="field-label">نص التقدم (للتصدير والاستيراد)</label><textarea id="dataBox" class="ltr" placeholder="سيظهر هنا نص تقدمك عند التصدير، أو الصق نصاً لاستيراده"></textarea></span></div>'+
      '<button type="button" class="group-row tappable destructive" id="resetBtn"><span class="icon-tile sm red">'+I('trash',{duotone:true})+'</span><span class="row-text"><b>مسح كل شيء والبدء من صفر</b></span></button>')+
      groupSection('',groupRow({icon:'book-open',tone:'green',title:'المعجم',go:'glossary'})+
      '<button type="button" class="group-row tappable" id="planAgain"><span class="icon-tile sm">'+I('settings',{duotone:true})+'</span><span class="row-text"><b>تعديل خطتي</b></span><span class="row-chevron">'+I('chevron-left')+'</span></button>');
    view.innerHTML=html; bindGo(view); bindSegmented(view);
    view.querySelectorAll('.theme-swatch').forEach(function(b){ b.addEventListener('click',function(){ S().settings.boardTheme=this.getAttribute('data-theme'); Store.save(); renderTop(); viewProgress(); }); });
    view.querySelectorAll('[data-set]').forEach(function(b){ b.addEventListener('click',function(){ S().settings.pieceSet=this.getAttribute('data-set'); Store.save(); viewProgress(); UI.toast('تم تغيير شكل القطع'); }); });
    view.querySelectorAll('.set-toggle').forEach(function(b){ b.addEventListener('click',function(){
      var k=this.getAttribute('data-k'); var s=S().settings;
      if(k==='sound') s.sound=s.sound===false? true : false;
      else if(k==='coords') s.coords=s.coords===false? true : false;
      else s[k]=!s[k];
      Store.save(); applyBoardSettings(); viewProgress();
    }); });
    document.getElementById('expBtn').addEventListener('click',function(){ document.getElementById('dataBox').value=Store.exportJSON(); UI.copyText(Store.exportJSON(),'تم نسخ نص التقدم'); });
    document.getElementById('impBtn').addEventListener('click',function(){
      try{ Store.importJSON(document.getElementById('dataBox').value); renderTop(); applyBoardSettings(); UI.toast('تم استيراد التقدم بنجاح'); viewProgress(); }
      catch(e){ UI.toast('نص التقدم غير صالح'); }
    });
    document.getElementById('resetBtn').addEventListener('click',function(){
      UI.modal('<h3>مسح كل التقدم؟</h3><p>سيُحذف كل تقدمك نهائياً من هذا الجهاز. هل أنت متأكد؟</p><div class="row"><button class="btn danger" id="resetYes" style="flex:1">'+I('trash')+'نعم، امسح كل شيء</button><button class="btn" id="resetNo" style="flex:1">'+I('x')+'إلغاء</button></div>');
      document.getElementById('resetNo').addEventListener('click',UI.closeModal);
      document.getElementById('resetYes').addEventListener('click',function(){ Store.reset(); UI.closeModal(); renderTop(); applyBoardSettings(); viewProgress(); UI.toast('بدأت من صفر. بالتوفيق!'); });
    });
    document.getElementById('planAgain').addEventListener('click',openSurvey);
  }
  function applyBoardSettings(){
    var set=S().settings||{};
    document.body.setAttribute('data-board',set.boardTheme||'classic');
    document.body.setAttribute('data-perspective',set.perspective?'on':'off');
  }

  /* ===== المعجم ===== */
  function viewGlossary(){
    var html=largeTitle('المعجم','مصطلحات الشطرنج بالعربية مع مقابلها الإنجليزي.')+
      '<div class="ios-search">'+I('search')+'<input type="text" id="glossSearch" placeholder="بحث" aria-label="ابحث عن مصطلح"></div><div id="glossList"></div>';
    view.innerHTML=html;
    function draw(q){
      var list=GLOSSARY.filter(function(g){ return !q||g.term.indexOf(q)>=0||g.en.toLowerCase().indexOf(q.toLowerCase())>=0||g.def.indexOf(q)>=0; });
      document.getElementById('glossList').innerHTML=list.length? groupSection('',list.map(function(g){
        return '<div class="group-row"><span class="row-text"><b>'+esc(g.term)+'</b><small>'+esc(g.def)+'</small></span><span class="row-value ltr">'+esc(g.en)+'</span></div>';
      }).join('')) : '<div class="card empty-state"><p>لا نتائج. جرّب كلمة أخرى.</p></div>';
    }
    draw('');
    document.getElementById('glossSearch').addEventListener('input',function(){ draw(this.value.trim()); });
  }

  /* ===== التوجيه ===== */
  var routeSeq=0;
  function dataFor(page){
    if(page==='path'||page==='courses'||page==='course'||page==='lesson'||page==='cheat') return ['courses'];
    if(page==='quiz') return ['courses','quizzes'];
    if(page==='puzzles'||page==='puzzle') return ['puzzles'];
    if(page==='openings'||page==='opening') return ['openings'];
    if(page==='glossary') return ['glossary'];
    if(page==='progress') return ['courses','puzzles','openings'];
    return [];
  }
  function route(){
    clearTimers();
    var mySeq=++routeSeq;
    var hash=(location.hash||'#home').slice(1);
    var parts=hash.split('/');
    var page=parts[0]||'home';
    var navMap={home:'home',path:'path',courses:'more',course:'more',lesson:'path',quiz:'more',cheat:'more',puzzles:'puzzles',puzzle:'puzzles',play:(parts[1]==='bot'?'more':'play'),openings:'more',opening:'more',analysis:'more',progress:'more',glossary:'more'};
    document.body.classList.toggle('lesson-mode',page==='lesson');
    document.body.classList.toggle('play-mode',page==='play');
    renderNav(navMap[page]||'home'); renderTop(); applyBoardSettings();
    resetViewScroll(); window.scrollTo(0,0);
    var need=dataFor(page).filter(function(n){ return !Loader.isLoaded(n); });
    if(need.length){
      view.innerHTML='<div class="card loading-shimmer" style="margin-top:20px"><p class="muted">جارٍ تحميل هذا القسم لأول مرة...</p><div class="progress"><i style="width:60%"></i></div></div>';
      Loader.loadMany(need).then(function(){ if(mySeq===routeSeq) renderPage(page,parts); }).catch(function(){
        if(mySeq===routeSeq) view.innerHTML='<div class="card"><p>تعذر تحميل القسم. تحقق من الاتصال ثم أعد المحاولة.</p><button class="btn primary" onclick="location.reload()">إعادة المحاولة</button></div>';
      });
      return;
    }
    renderPage(page,parts);
  }
  var NAV_TITLES={home:'أكاديمية الشطرنج',path:'المسار',courses:'الدورات',puzzles:'الألغاز',play:'العب',openings:'الافتتاحيات',analysis:'التحليل',progress:'تقدمي',glossary:'المعجم'};
  function navFor(page,parts){
    if(page==='course'){ var c=courseById(parts[1]); setNav(c?c.title:'الدورة','courses','الدورات'); }
    else if(page==='quiz'||page==='cheat'){ var c2=courseById(parts[1]); setNav(page==='quiz'?'اختبار الدورة':'ورقة المراجعة','course/'+parts[1],c2?c2.title:'الدورة'); }
    else if(page==='puzzle') setNav('لغز','puzzles','الألغاز');
    else if(page==='opening'){ var o=OPENINGS.filter(function(x){return x.id===parts[1];})[0]; setNav(o?o.name:'افتتاحية','openings','الافتتاحيات'); }
    else if(page==='play'&&parts[1]==='bot') setNav('معركة المحركات','play','العب');
    else if(page==='courses'||page==='openings'||page==='analysis'||page==='progress'||page==='glossary') setNav(NAV_TITLES[page],'home','الرئيسية');
    else setNav(NAV_TITLES[page]||'أكاديمية الشطرنج');
  }
  /* سحب من الحافة للرجوع كما في iOS (في RTL من الحافة اليمنى) */
  var swipeX=null;
  view.addEventListener('touchstart',function(e){
    var t=e.changedTouches[0];
    swipeX=(t.clientX>window.innerWidth-26)? t.clientX : null;
  },{passive:true});
  view.addEventListener('touchend',function(e){
    if(swipeX==null) return;
    var dx=swipeX-e.changedTouches[0].clientX; swipeX=null;
    var back=document.getElementById('navBack');
    if(dx>70&&back&&!back.hidden) back.click();
  },{passive:true});
  function renderPage(page,parts){
    navFor(page,parts);
    resetViewScroll();
    var pushed=['course','lesson','quiz','cheat','puzzle','opening'].indexOf(page)>=0||(page==='play'&&parts[1]==='bot');
    view.classList.remove('view-push','view-fade'); void view.offsetWidth;
    view.classList.add(pushed?'view-push':'view-fade');
    if(page==='home') viewHome();
    else if(page==='path') viewPath();
    else if(page==='courses') viewCourses();
    else if(page==='course') viewCourse(parts[1]);
    else if(page==='lesson') viewLesson(parts[1],parts[2]);
    else if(page==='quiz') viewQuiz(parts[1]);
    else if(page==='cheat') viewCheat(parts[1]);
    else if(page==='puzzles') viewPuzzles();
    else if(page==='puzzle') viewPuzzle(parts[1]);
    else if(page==='play') viewPlay(parts[1]==='bot');
    else if(page==='openings') viewOpenings();
    else if(page==='opening') viewOpening(parts[1]);
    else if(page==='analysis') viewAnalysis();
    else if(page==='progress') viewProgress();
    else if(page==='glossary') viewGlossary();
    else viewHome();
    /* جذور التبويبات تفتح من الأعلى دائماً؛ الشاشات المدفوعة تبدأ من الأعلى أيضاً */
    resetViewScroll();
    if(isTabRoot(page,parts)) requestAnimationFrame(function(){ if(isTabRoot(page,parts)) resetViewScroll(); });
  }
  window.addEventListener('hashchange',route);
  route();
  function warmEngine(){ try{ Engine.warmup(); }catch(e){} }
  if(window.requestIdleCallback) requestIdleCallback(warmEngine,{timeout:1500}); else setTimeout(warmEngine,300);
  if('serviceWorker' in navigator){ navigator.serviceWorker.register('sw.js').catch(function(){}); }
})();
