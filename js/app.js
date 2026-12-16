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
    ['home','الرئيسية','home'],['path','المسار','path'],['courses','الدورات','book'],['puzzles','الألغاز','puzzle'],
    ['play','العب','play'],['openings','افتتاحيات','flag'],['analysis','التحليل','chart'],['progress','تقدمي','user']
  ];
  function renderTop(){
    var st=S(); var lp=Store.levelProgress();
    document.getElementById('topStats').innerHTML=
      '<span class="pill">🔥 سلسلة <b>'+st.streak+'</b></span>'+
      '<span class="pill">⭐ <b>'+st.xp+'</b> نقطة</span>'+
      '<span class="pill">💎 <b>'+(st.gems||0)+'</b></span>'+
      '<span class="pill">المستوى <b>'+lp.level+'</b></span>';
    document.body.setAttribute('data-board',(st.settings&&st.settings.boardTheme)||'classic');
  }
  function renderNav(active){
    document.getElementById('bottomNav').innerHTML=NAV.map(function(n){
      return '<button class="nav-item '+(active===n[0]?'on':'')+'" data-route="'+n[0]+'">'+UI.ICONS[n[2]]+'<span>'+n[1]+'</span></button>';
    }).join('');
    var btns=document.querySelectorAll('.nav-item');
    for(var i=0;i<btns.length;i++) btns[i].addEventListener('click',function(){ go(this.getAttribute('data-route')); });
  }
  function go(route){ location.hash='#'+route; }
  function bindGo(root){
    var els=(root||document).querySelectorAll('[data-go]');
    for(var i=0;i<els.length;i++) els[i].addEventListener('click',function(){ go(this.getAttribute('data-go')); });
  }
  function boardHTML(id){ return '<div class="board-wrap"><div class="board" id="'+id+'"></div></div>'; }
  function threatBtnHTML(id){
    var on=!!(S().settings&&S().settings.threatened);
    return '<button class="btn small threat-toggle '+(on?'primary':'')+'" id="'+id+'" aria-pressed="'+on+'">المهددة: '+(on?'مفعّلة':'معطّلة')+'</button>';
  }
  function bindThreatBtn(id,getBoard){
    var b=document.getElementById(id); if(!b) return;
    b.addEventListener('click',function(){
      var st=S(); st.settings.threatened=!st.settings.threatened; Store.save();
      var on=!!st.settings.threatened;
      b.classList.toggle('primary',on); b.setAttribute('aria-pressed',on);
      b.textContent='المهددة: '+(on?'مفعّلة':'معطّلة');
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
  function viewHome(){
    var st=S();
    if(!window.COURSES||!window.PUZZLES){
      var lp0=Store.levelProgress();
      view.innerHTML='<section class="hero"><h1>مرحباً بك في أكاديمية الشطرنج</h1><p>تعلّم الشطرنج من الصفر خطوة بخطوة: دروس قصيرة تفاعلية، ألغاز يومية، لعب ضد المحرك، وافتتاحيات عملية. كل المحتوى مجاني وبدون تسجيل دخول.</p></section>'+
        '<div class="card" style="margin-top:14px"><div class="ring-wrap">'+UI.progressRing(lp0.pct,lp0.level)+'<div><h3 style="margin:0">المستوى '+lp0.level+'</h3><p class="muted small">'+st.xp+' نقطة خبرة · سلسلة '+st.streak+' يوم</p></div></div><h3>هدف اليوم: '+st.daily.xp+' / '+(st.dailyGoal||15)+' نقطة</h3><div class="progress"><i style="width:'+Math.min(100,st.daily.xp/(st.dailyGoal||15)*100)+'%"></i></div></div>'+
        '<div class="card loading-shimmer" style="margin-top:14px"><p class="muted">جارٍ تجهيز درسك التالي ولغز اليوم...</p></div>'+
        '<h2>التدريب</h2><div class="tile-grid"><button class="tile" data-go="play"><span class="ic">♟</span>العب ضد المحرك</button><button class="tile" data-go="puzzles"><span class="ic">♞</span>الألغاز</button><button class="tile" data-go="courses"><span class="ic">♜</span>الدورات</button><button class="tile" data-go="analysis"><span class="ic">♛</span>التحليل</button></div>';
      bindGo(view);
      Loader.idleLoad(['courses','puzzles']);
      Loader.loadMany(['courses','puzzles']).then(function(){ if((location.hash||'#home').indexOf('home')>=0||location.hash==='') viewHome(); }).catch(function(){});
      return;
    }
    var nxt=nextLesson(); var dp=dailyPuzzle();
    var lp=Store.levelProgress();
    var goalPct=Math.min(100, st.daily.xp/(st.dailyGoal||15)*100);
    var quests=[
      {t:'أكمل درساً جديداً',cur:st.daily.lessons,goal:1,xp:20},
      {t:'حل 3 ألغاز',cur:st.daily.puzzles,goal:3,xp:15},
      {t:'تدرّب على افتتاحية',cur:st.daily.openings,goal:1,xp:15}
    ];
    var html='<section class="hero"><h1>مرحباً بك في أكاديمية الشطرنج</h1>'+
      '<p>تعلّم الشطرنج من الصفر خطوة بخطوة: دروس قصيرة تفاعلية، ألغاز يومية، لعب ضد المحرك، وافتتاحيات عملية. كل المحتوى مجاني وبدون تسجيل دخول، وتقدمك محفوظ على جهازك.</p>'+
      '<div class="row"><button class="btn primary" data-go="'+(nxt? 'lesson/'+nxt.course.id+'/'+nxt.lesson.id : 'courses')+'">ابدأ التعلم</button>'+
      '<button class="btn" data-go="play">العب ضد المحرك</button></div></section>';
    html+='<div class="grid grid2" style="margin-top:14px">';
    html+='<div class="card"><div class="ring-wrap">'+UI.progressRing(lp.pct,lp.level)+'<div><h3 style="margin:0">المستوى '+lp.level+'</h3><p class="muted small">'+st.xp+' نقطة خبرة · بقي '+lp.toNext+' للمستوى التالي</p><p class="muted small">سلسلة أيام متتالية: '+st.streak+' يوم</p></div></div>'+
      '<h3>هدف اليوم: '+st.daily.xp+' / '+(st.dailyGoal||15)+' نقطة</h3><div class="progress"><i style="width:'+goalPct+'%"></i></div>'+
      (goalPct>=100? '<p class="muted small">أحسنت! أكملت هدف اليوم.</p>' : '<p class="muted small">حوالي 10 دقائق من اللعب تكفي لإكمال هدف اليوم.</p>')+'</div>';
    if(nxt){
      var cp=courseProgress(nxt.course);
      html+='<div class="card"><span class="badge free">كل الدروس مفتوحة مجاناً</span><h3>أكمل من حيث توقفت</h3><p><b>'+esc(nxt.course.title)+'</b> — الدرس التالي: '+esc(nxt.lesson.title)+' ('+nxt.lesson.minutes+' دقائق)</p><div class="progress"><i style="width:'+cp.pct+'%"></i></div><p class="muted small">أنجزت '+cp.done+' من '+cp.total+' درساً في هذه الدورة</p><button class="btn primary" data-go="lesson/'+nxt.course.id+'/'+nxt.lesson.id+'">تابع الدرس</button></div>';
    } else {
      html+='<div class="card"><h3>أكملت كل الدروس!</h3><p>راجع الألغاز والافتتاحيات وحسّن تصنيفك.</p><button class="btn primary" data-go="puzzles">إلى الألغاز</button></div>';
    }
    html+='</div>';
    html+='<h2>لغز اليوم</h2><div class="card"><div class="row between"><div><b>موضوع اللغز: '+esc(dp.theme)+'</b><p class="muted small">تصنيف تقريبي '+dp.rating+' · '+(dp.side==='w'?'الأبيض يلعب':'الأسود يلعب')+'</p></div>'+(st.puzzles.dailyDone[Store.todayKey()]? '<span class="badge free">تم حلّه اليوم</span>' : '<button class="btn green" id="dailyBtn">حل لغز اليوم</button>')+'</div></div>';
    html+='<h2>مهام اليوم</h2>'+quests.map(function(q){
      var done=q.cur>=q.goal;
      return '<div class="quest"><div><b>'+esc(q.t)+'</b><div class="muted small">'+Math.min(q.cur,q.goal)+' / '+q.goal+' · +'+q.xp+' نقطة</div></div>'+(done? '<span class="badge free">منجزة</span>' : '<span class="badge">قيد التقدم</span>')+'</div>';
    }).join('');
    html+='<h2>التدريب</h2><div class="tile-grid">'+
      '<button class="tile" data-go="play"><span class="ic">♟</span>العب ضد المحرك<small>ثلاثة مستويات، يبدأ بالمبتدئ</small></button>'+
      '<button class="tile" data-go="play/bot"><span class="ic">♞</span>معركة المحركات<small>شاهد محركين يلعبان وتعلّم</small></button>'+
      '<button class="tile" data-go="puzzles"><span class="ic">♜</span>ألغاز حسب الموضوع<small>ماتات وشوكات وربطات</small></button>'+
      '<button class="tile" data-go="openings"><span class="ic">♝</span>تدريب الافتتاحيات<small>احفظ ذخيرتك بالتكرار</small></button>'+
      '<button class="tile" data-go="analysis"><span class="ic">♛</span>لوحة التحليل<small>جرّب أي وضعية مع المحرك</small></button>'+
      '<button class="tile" data-go="glossary"><span class="ic">♚</span>المعجم<small>معاني المصطلحات بالعربية</small></button></div>';
    if(!st.plan) html+='<div class="card" style="margin-top:14px"><h3>خطتك الشخصية</h3><p>أجب عن أسئلة قصيرة لنضبط هدفك اليومي ومسارك المقترح. تبدأ الخطة من مستوى المبتدئ تماماً.</p><button class="btn primary" id="planBtn">أنشئ خطتي</button></div>';
    view.innerHTML=html; bindGo(view);
    var db=document.getElementById('dailyBtn'); if(db) db.addEventListener('click',function(){ go('puzzle/'+dp.id); });
    var pb=document.getElementById('planBtn'); if(pb) pb.addEventListener('click',openSurvey);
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
  function roadmapHTML(course,compact){
    var st=S(); var html='<div class="roadmap">';
    var sections=[]; var seen={};
    course.lessons.forEach(function(l){ if(!seen[l.section]){ seen[l.section]=true; sections.push(l.section); } });
    var currentId=null;
    course.lessons.forEach(function(l){ if(!currentId&&!st.lessonsDone[l.id]) currentId=l.id; });
    sections.forEach(function(sec){
      var secLessons=course.lessons.filter(function(l){return l.section===sec;});
      var done=secLessons.filter(function(l){return st.lessonsDone[l.id];}).length;
      html+='<div class="row between" style="margin-top:14px"><h3 style="margin:0">'+esc(sec)+'</h3>'+UI.miniRing(done/secLessons.length*100)+'</div>';
      secLessons.forEach(function(l,idx){
        var isDone=!!st.lessonsDone[l.id]; var isCur=l.id===currentId;
        var icon = idx===secLessons.length-1? '🏆' : ((idx+1)%4===0? '◎' : '📖');
        html+='<div class="road-node"><span class="road-dots"></span><button class="road-btn '+(isDone?'done':'')+' '+(isCur?'current':'')+'" data-go="lesson/'+course.id+'/'+l.id+'" aria-label="'+esc(l.title)+'">'+icon+(isDone?'<span class="check">✓</span>':'')+'</button>'+
          '<div class="road-label"><div class="t">'+esc(l.title)+'</div><div class="muted small">'+l.minutes+' دقائق'+(isCur?' · الدرس الحالي':'')+(isDone?' · منجز':'')+'</div></div></div>';
      });
    });
    html+='</div>';
    return html;
  }
  function viewPath(){
    var html='<h1>مسار التعلم</h1><p class="muted">من الصفر إلى الاحتراف. كل الدروس مفتوحة مجاناً، والترتيب التالي هو المقترح: الأساسيات أولاً ثم التكتيك، وبعدهما الاستراتيجية والافتتاحيات والنهايات والحساب.</p>';
    COURSES.forEach(function(c,ci){
      var cp=courseProgress(c);
      html+='<div class="card" style="margin:12px 0"><div class="row between"><div><span style="font-size:26px">'+c.icon+'</span> <b style="font-size:18px">'+esc(c.title)+'</b><div class="muted small">'+esc(c.level)+' · تصنيف '+c.eloMin+'–'+c.eloMax+' · '+cp.total+' درساً</div></div>'+UI.miniRing(cp.pct)+'</div><div class="progress"><i style="width:'+cp.pct+'%"></i></div>'+
        (ci===0? roadmapHTML(c) : '<div class="row" style="margin-top:10px"><button class="btn small primary" data-go="course/'+c.id+'">افتح خريطة الدورة</button></div>')+'</div>';
    });
    view.innerHTML=html; bindGo(view);
  }
  function viewCourses(){
    var theme='الكل', band='الكل';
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
      var html='<h1>الدورات</h1><p class="muted">كل الدورات والدروس مفتوحة مجاناً بالكامل.</p>';
      html+='<div class="chips">'+themes.map(function(t){return '<button class="chip '+(theme===t?'on':'')+'" data-theme="'+t+'">'+t+'</button>';}).join('')+'</div>';
      html+='<div class="chips">'+bands.map(function(b){return '<button class="chip '+(band===b?'on':'')+'" data-band="'+b+'">تصنيف '+b+'</button>';}).join('')+'</div>';
      html+='<div class="grid grid2">'+list.map(function(c){
        var cp=courseProgress(c);
        return '<div class="card clickable"><div class="row between"><span style="font-size:30px">'+c.icon+'</span><span class="badge free">مجاني بالكامل</span></div><h3>'+esc(c.title)+'</h3><p class="muted small">'+esc(c.desc)+'</p><p class="small"><span class="badge">'+esc(c.theme)+'</span> <span class="badge">'+esc(c.level)+'</span> <span class="badge">تصنيف '+c.eloMin+'–'+c.eloMax+'</span> <span class="badge">'+cp.total+' درساً</span></p><div class="progress"><i style="width:'+cp.pct+'%"></i></div><p class="muted small">أنجزت '+cp.done+' من '+cp.total+' ('+Math.round(cp.pct)+'٪)</p><button class="btn primary" data-go="course/'+c.id+'">افتح الدورة</button></div>';
      }).join('')+'</div>';
      if(!list.length) html+='<div class="card"><p>لا توجد دورات بهذا التصنيف. جرّب تصنيفاً آخر.</p></div>';
      view.innerHTML=html; bindGo(view);
      view.querySelectorAll('[data-theme]').forEach(function(b){ b.addEventListener('click',function(){ theme=this.getAttribute('data-theme'); draw(); }); });
      view.querySelectorAll('[data-band]').forEach(function(b){ b.addEventListener('click',function(){ band=this.getAttribute('data-band'); draw(); }); });
    }
    draw();
  }
  function viewCourse(cid){
    var c=courseById(cid); if(!c){ view.innerHTML='<div class="card"><p>الدورة غير موجودة.</p></div>'; return; }
    var cp=courseProgress(c); var best=S().quizBest[cid];
    var html='<button class="btn ghost small" data-go="courses">رجوع إلى الدورات</button><h1>'+c.icon+' '+esc(c.title)+'</h1><p>'+esc(c.desc)+'</p>'+
      '<p><span class="badge free">مجاني بالكامل</span> <span class="badge">'+esc(c.level)+'</span> <span class="badge">تصنيف '+c.eloMin+'–'+c.eloMax+'</span> <span class="badge">'+cp.total+' درساً</span>'+(best!=null? ' <span class="badge">أفضل نتيجة اختبار: '+best+'٪</span>':'')+'</p>'+
      '<div class="progress"><i style="width:'+cp.pct+'%"></i></div><p class="muted small">تقدمك: '+cp.done+' من '+cp.total+' درساً ('+Math.round(cp.pct)+'٪)</p>'+
      '<div class="row"><button class="btn green" data-go="quiz/'+c.id+'">اختبار الدورة</button><button class="btn" data-go="cheat/'+c.id+'">ورقة مراجعة قابلة للطباعة</button></div>'+
      '<h2>خريطة الدورة</h2>'+roadmapHTML(c);
    view.innerHTML=html; bindGo(view);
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
      var html='<div class="lesson-top"><div class="row between"><button class="btn ghost small" data-go="course/'+c.id+'">خروج</button><b>'+esc(lesson.title)+'</b><span class="muted small">خطوة '+(stepIdx+1)+' من '+lesson.steps.length+'</span></div><div class="progress"><i style="width:'+pct+'%"></i></div></div>';
      html+='<div id="coachBox">'+UI.coach(s.text)+'</div>';
      html+='<div id="fbBox"></div>';
      html+=boardHTML('lessonBoard');
      html+='<div id="stepControls"></div>';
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
        html+='<div class="row" style="justify-content:center;margin-top:10px"><button class="btn" id="hintBtn">تلميح</button><button class="btn" id="showBtn">أرني النقلة</button><button class="btn ghost" id="retryBtn">حاول مجدداً</button></div>';
      }
      if(s.quiz){
        html+='<h3>'+esc(s.quiz.q)+'</h3>'+s.quiz.options.map(function(o,i){
          var cls='opt quiz-opt';
          if(quizChecked&&i===s.quiz.answer) cls+=' correct';
          if(quizChecked&&quizSel===i&&i!==s.quiz.answer) cls+=' wrong';
          if(!quizChecked&&quizSel===i) cls+=' correct';
          return '<button class="'+cls+'" data-i="'+i+'">'+esc(o)+'</button>';
        }).join('');
        html+='<button class="btn primary" id="quizCheck" '+(quizSel==null||quizChecked?'disabled':'')+' style="width:100%">تحقق من الإجابة</button>';
        if(quizChecked) html+='<div class="feedback '+(quizSel===s.quiz.answer?'ok':'bad')+'">'+esc(s.quiz.explain)+'</div>';
      }
      if(s.replay){
        html+='<div class="row" style="justify-content:center;margin-top:10px"><button class="btn" id="rpPrev">السابق</button><button class="btn primary" id="rpPlay">تشغيل</button><button class="btn" id="rpNext">التالي</button></div><p class="muted small" style="text-align:center">نقلة <span id="rpCount">0</span> من '+s.replay.moves.length+'</p>';
      }
      var canNext = !s.task && !s.quiz ? true : (s.task? taskDone : quizChecked);
      html+='<div class="row" style="margin-top:14px"><button class="btn" id="prevBtn" '+(stepIdx===0?'disabled':'')+'>السابق</button>'+
        '<button class="btn primary" id="nextBtn" style="flex:1" '+(canNext?'':'disabled')+'>'+(stepIdx===lesson.steps.length-1?'إنهاء الدرس':'التالي')+'</button></div>';
      box.innerHTML=html;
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
      var xp=first?20:5; Store.addXP(xp); UI.Sound.complete(); renderTop();
      var mins=Math.max(1,Math.round((Date.now()-startTime)/60000));
      var idx=c.lessons.indexOf(lesson); var nextL=c.lessons[idx+1];
      var week=[]; var days=['الأحد','الاثنين','الثلاثاء','الأربعاء','الخميس','الجمعة','السبت'];
      var html='<div class="lesson-complete"><div style="text-align:center"><div style="font-size:56px">🏆</div><h1>أكملت الدرس!</h1><p class="muted">'+esc(lesson.title)+'</p></div>'+
        '<div class="stat-cards"><div class="stat-card"><b id="xpCount">0</b>نقاط خبرة</div><div class="stat-card"><b>'+mins+'</b>دقائق تعلم</div></div>';
      html+='<div class="card"><h3>سلسلة أيامك: '+st.streak+' يوم</h3><div class="week-row">';
      for(var d=6;d>=0;d--){ var dt=new Date(); dt.setDate(dt.getDate()-d); var k=Store.todayKey(dt); html+='<i class="'+(st.activity[k]?'on':'')+'" title="'+days[dt.getDay()]+'">'+(st.activity[k]?'🔥':'·')+'</i>'; }
      html+='</div><p class="muted small" style="text-align:center">هدف اليوم: '+st.daily.xp+' / '+(st.dailyGoal||15)+' نقطة</p><div class="progress"><i style="width:'+Math.min(100,st.daily.xp/(st.dailyGoal||15)*100)+'%"></i></div></div>';
      if(mistakes) html+='<p class="muted small" style="text-align:center">أخطأت '+mistakes+' مرة في هذا الدرس: الأخطاء جزء من التعلم، راجع الدرس لاحقاً لتثبيته.</p>';
      if(nextL) html+='<div class="card"><h3>الدرس التالي: '+esc(nextL.title)+'</h3><p class="muted small">'+nextL.minutes+' دقائق · '+esc(nextL.section)+'</p><button class="btn primary" data-go="lesson/'+c.id+'/'+nextL.id+'" style="width:100%">ابدأ الدرس التالي</button></div>';
      else html+='<div class="card"><h3>أنهيت الدورة كاملة!</h3><p>جرّب اختبار الدورة لقياس ما تعلمته.</p><button class="btn primary" data-go="quiz/'+c.id+'" style="width:100%">اختبار الدورة</button></div>';
      html+='<div class="row" style="margin-top:12px"><button class="btn" data-go="course/'+c.id+'" style="flex:1">خريطة الدورة</button><button class="btn" data-go="puzzles" style="flex:1">تدرّب على الألغاز</button></div></div>';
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
        view.innerHTML='<div style="text-align:center"><div style="font-size:52px">'+(pct>=70?'🏆':'📖')+'</div><h1>نتيجتك: '+pct+'٪</h1><p>أجبت عن '+score+' من '+qs.length+' أسئلة صحيحة.</p>'+(pct>=70?'<p class="muted">ممتاز! حصلت على 15 نقطة خبرة.</p>':'<p class="muted">راجع الدروس ثم أعد المحاولة: التعلم بالتكرار.</p>')+'</div><div class="row"><button class="btn primary" data-go="course/'+cid+'" style="flex:1">عودة للدورة</button><button class="btn" id="retryQuiz" style="flex:1">إعادة الاختبار</button></div>';
        bindGo(view);
        document.getElementById('retryQuiz').addEventListener('click',function(){ i=0; score=0; sel=null; checked=false; draw(); });
        return;
      }
      var q=qs[i];
      var html='<div class="row between"><button class="btn ghost small" data-go="course/'+cid+'">خروج</button><span class="muted small">سؤال '+(i+1)+' من '+qs.length+'</span></div><div class="progress"><i style="width:'+(i/qs.length*100)+'%"></i></div><h2>'+esc(q.q)+'</h2>'+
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
    var html='<div class="no-print row between"><button class="btn ghost small" data-go="course/'+cid+'">رجوع</button><button class="btn primary" onclick="window.print()">طباعة الورقة</button></div>'+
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
  function viewPuzzles(){
    var st=S();
    var themes=[]; PUZZLES.forEach(function(p){ if(themes.indexOf(p.theme)<0) themes.push(p.theme); });
    var acc=st.puzzles.attempts? Math.round(st.puzzles.correct/st.puzzles.attempts*100):0;
    var html='<h1>الألغاز</h1><p class="muted">تبدأ الألغاز من مستوى المبتدئ (مات في نقلة) وترتفع صعوبتها مع تصنيفك تلقائياً.</p>'+
      '<div class="grid grid3"><div class="card" style="text-align:center"><b style="font-size:24px;color:var(--gold2)">'+st.puzzles.rating+'</b><div class="muted small">تصنيفك في الألغاز</div></div>'+
      '<div class="card" style="text-align:center"><b style="font-size:24px;color:var(--gold2)">'+acc+'٪</b><div class="muted small">نسبة الحل الصحيح</div></div>'+
      '<div class="card" style="text-align:center"><b style="font-size:24px;color:var(--gold2)">'+st.puzzles.streak+'</b><div class="muted small">سلسلة حلول متتالية</div></div></div>'+
      '<div class="row" style="margin-top:12px"><button class="btn primary" id="pzStart" style="flex:1">ابدأ لغزاً مناسباً لمستواي</button>'+
      '<button class="btn" id="pzDaily">لغز اليوم</button>'+
      (st.puzzles.mistakes.length? '<button class="btn" id="pzReview">مراجعة أخطائي ('+st.puzzles.mistakes.length+')</button>' : '')+'</div>'+
      '<h2>حسب الموضوع</h2><div class="tile-grid">'+
      themes.map(function(t){ var n=PUZZLES.filter(function(p){return p.theme===t;}).length; var solved=PUZZLES.filter(function(p){return p.theme===t&&st.puzzles.solved[p.id];}).length;
        return '<button class="tile pz-theme" data-theme="'+esc(t)+'"><span class="ic">♞</span>'+esc(t)+'<small>'+solved+' / '+n+' محلولة</small></button>'; }).join('')+'</div>';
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
      var html='<div class="row between"><button class="btn ghost small" data-go="puzzles">كل الألغاز</button><span class="badge">'+esc(p.theme)+' · تصنيف '+p.rating+'</span></div>'+
        '<h1>'+(isDaily?'لغز اليوم':'لغز')+': '+(p.side==='w'?'الأبيض يلعب':'الأسود يلعب')+'</h1>'+
        '<div id="pzCoach">'+UI.coach('جد أفضل نقلة. فكّر في الكشات والأخذات والتهديدات أولاً.')+'</div><div id="pzFb"></div>'+
        boardHTML('pzBoard')+
        '<div class="row" style="justify-content:center;margin-top:10px"><button class="btn" id="pzHint">تلميح</button><button class="btn" id="pzShow">أرني الحل</button>'+threatBtnHTML('pzThreat')+'<button class="btn ghost" id="pzRetry">حاول مجدداً</button></div>'+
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
      document.getElementById('pzNext').innerHTML='<div class="row" style="margin-top:12px"><button class="btn primary" id="pzNextBtn" style="flex:1">لغز آخر</button><button class="btn" data-go="puzzles" style="flex:1">كل المواضيع</button></div>';
      bindGo(view);
      document.getElementById('pzNextBtn').addEventListener('click',function(){ if(nxt) go('puzzle/'+nxt.id); });
    }
    draw();
  }

  /* ===== اللعب ضد المحرك ===== */
  function viewPlay(botMode){
    var cfg={ side:'w', level:'beginner', clock:false };
    var board=null, gameOver=false, clockTimer=null, times={w:600,b:600}, lastTick=null, botTimer=null;
    var LEVELS={ beginner:{name:'مبتدئ',depth:1,rand:150,blunder:0.25}, medium:{name:'متوسط',depth:2,rand:40,blunder:0.05}, advanced:{name:'متقدم',depth:3,rand:0,blunder:0} };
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
      if(saved){ cfg.side=saved.side||'w'; cfg.level=saved.level||'beginner'; cfg.clock=!!saved.clock; times={w:saved.times?saved.times.w:600,b:saved.times?saved.times.b:600}; }
      else times={w:600,b:600};
      gameOver=false;
      var html='<h1>'+(botMode?'معركة المحركات':'العب ضد المحرك')+'</h1>';
      if(botMode){
        html+='<p class="muted">شاهد محركين يلعبان مباراة كاملة وتعلّم من نقلاتهما. يمكنك الإيقاف المؤقت أو بدء مباراة جديدة.</p>';
      } else {
        html+='<div class="card"><div class="row"><span><b>العب بـ:</b></span><button class="chip side-chip '+(cfg.side==='w'?'on':'')+'" data-side="w">الأبيض</button><button class="chip side-chip '+(cfg.side==='b'?'on':'')+'" data-side="b">الأسود</button></div>'+
          '<div class="row" style="margin-top:8px"><span><b>مستوى المحرك:</b></span>'+Object.keys(LEVELS).map(function(k){return '<button class="chip lvl-chip '+(cfg.level===k?'on':'')+'" data-lvl="'+k+'">'+LEVELS[k].name+'</button>';}).join('')+'</div>'+
          '<div class="row" style="margin-top:8px"><button class="chip '+(cfg.clock?'on':'')+'" id="clockToggle">ساعة 10 دقائق: '+(cfg.clock?'مفعلة':'معطلة')+'</button></div></div>';
      }
      html+='<div class="play-board-section"><div id="playTopBar"></div>'+boardHTML('playBoard')+'<div id="playBottomBar"></div></div><div id="playStatus"></div>'+
        '<div class="row" style="justify-content:center;margin-top:10px">'+
        (botMode? '<button class="btn primary" id="botToggle">إيقاف مؤقت</button><button class="btn" id="botNew">مباراة جديدة</button>' :
        '<button class="btn primary" id="newGame">مباراة جديدة</button><button class="btn" id="undoBtn">تراجع</button><button class="btn danger" id="resignBtn">استسلام</button><button class="btn" id="flipBtn">قلب اللوحة</button>'+threatBtnHTML('playThreat')+'<button class="btn" id="pgnBtn">نسخ النقلات</button>')+'</div>'+
        '<h3>النقلات</h3><div class="movelist" id="moveList"></div>';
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
      if(!botMode){
        view.querySelectorAll('.side-chip').forEach(function(b){ b.addEventListener('click',function(){ cfg.side=this.getAttribute('data-side'); clearSaved(); draw(true); }); });
        view.querySelectorAll('.lvl-chip').forEach(function(b){ b.addEventListener('click',function(){ cfg.level=this.getAttribute('data-lvl'); clearSaved(); draw(true); }); });
        document.getElementById('clockToggle').addEventListener('click',function(){
          cfg.clock=!cfg.clock;
          this.classList.toggle('on',cfg.clock);
          this.textContent='ساعة 10 دقائق: '+(cfg.clock?'مفعلة':'معطلة');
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
        if(!saved&&cfg.side==='b') later(engineMove,600);
        else if(saved&&!saved.over&&board.game.turn()!==cfg.side) later(engineMove,500);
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
            if(res&&res.uci){ board.moveUci(res.uci); UI.Sound.move(); updateBars(); }
            botTimer=setTimeout(botStep,650);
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
      later(engineMove,450);
    }
    function engineMove(){
      if(gameOver) return;
      var L=LEVELS[cfg.level];
      var moves=board.game.moves({verbose:true});
      if(!moves.length){ checkEnd(); return; }
      function apply(u){
        if(gameOver||!u) return;
        board.moveUci(u); UI.Sound.move(); updateBars(); savePlay();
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
    var html='<h1>تدريب الافتتاحيات</h1><p class="muted">العب نقلات ذخيرتك بنفسك، والمدرب يرد بنقلات الخصم ويشرح كل فكرة. الخطوط المستحقة للمراجعة تظهر أولاً.</p><div class="grid grid2">'+
      OPENINGS.map(function(o){
        var rec=st.openings[o.id]; var due=openingDue(o);
        return '<div class="card"><div class="row between"><b>'+esc(o.name)+'</b>'+(due?'<span class="badge">مستحقة للمراجعة</span>':'<span class="badge free">مراجعة حديثة</span>')+'</div><p class="muted small ltr" style="text-align:right">'+esc(o.nameEn)+'</p><p class="muted small">'+esc(o.desc)+'</p><p class="small">تلعب بـ'+(o.side==='w'?'الأبيض':'الأسود')+' · '+o.moves.length+' نقلة'+(rec? ' · أكملتها '+rec.completions+' مرة':' · لم تتدرب عليها بعد')+'</p><button class="btn primary" data-go="opening/'+o.id+'">ابدأ التدريب</button></div>';
      }).join('')+'</div>';
    view.innerHTML=html; bindGo(view);
  }
  function viewOpening(id){
    var o=OPENINGS.filter(function(x){return x.id===id;})[0];
    if(!o){ view.innerHTML='<div class="card"><p>الافتتاحية غير موجودة.</p></div>'; return; }
    var idx=0, mistakes=0, done=false, board=null;
    function draw(){
      var html='<div class="row between"><button class="btn ghost small" data-go="openings">كل الافتتاحيات</button><span class="badge">تلعب بـ'+(o.side==='w'?'الأبيض':'الأسود')+'</span></div>'+
        '<h1>'+esc(o.name)+' <span class="muted small ltr">('+esc(o.nameEn)+')</span></h1><p class="muted">'+esc(o.desc)+'</p>'+
        '<div class="progress"><i style="width:'+(idx/o.moves.length*100)+'%"></i></div><p class="muted small">النقلة '+(Math.min(idx+1,o.moves.length))+' من '+o.moves.length+'</p>'+
        '<div id="opCoach"></div>'+boardHTML('opBoard')+
        '<div class="row" style="justify-content:center;margin-top:10px"><button class="btn" id="opHint">تلميح</button><button class="btn ghost" id="opRestart">إعادة</button></div><div id="opDone"></div>';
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
      document.getElementById('opDone').innerHTML='<div class="row" style="margin-top:12px"><button class="btn primary" id="opAgain" style="flex:1">تدرّب مجدداً</button><button class="btn" data-go="openings" style="flex:1">افتتاحيات أخرى</button></div>';
      bindGo(view);
      document.getElementById('opAgain').addEventListener('click',function(){ idx=0; mistakes=0; done=false; draw(); });
    }
    draw();
  }

  /* ===== التحليل ===== */
  function viewAnalysis(){
    var board=null;
    var html='<h1>لوحة التحليل</h1><p class="muted">حرّك القطع بحرية للطرفين، واستورد وضعية، واسأل المحرك عن أفضل نقلة.</p>'+
      boardHTML('anBoard')+
      '<div id="anEval"></div>'+
      '<div class="row" style="justify-content:center;margin-top:10px"><button class="btn primary" id="anBest">أفضل نقلة للمحرك</button><button class="btn" id="anPlayBest">العب أفضل نقلة</button>'+threatBtnHTML('anThreat')+'<button class="btn" id="anUndo">تراجع</button><button class="btn" id="anFlip">قلب اللوحة</button><button class="btn" id="anReset">إعادة البداية</button></div>'+
      '<label>استيراد وضعية</label><input type="text" id="fenIn" class="ltr" placeholder="الصق رمز الوضعية هنا"><div class="row" style="margin-top:8px"><button class="btn" id="fenLoad">تحميل الوضعية</button><button class="btn" id="fenCopy">نسخ وضعية اللوحة</button><button class="btn" id="pgnCopy">نسخ النقلات</button></div>'+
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
      {icon:'📖',t:'أول درس',cur:lessons,goal:1},{icon:'📚',t:'10 دروس',cur:lessons,goal:10},
      {icon:'🎓',t:'25 درساً',cur:lessons,goal:25},{icon:'🏆',t:'كل الدروس',cur:lessons,goal:73},
      {icon:'⭐',t:'100 نقطة خبرة',cur:st.xp,goal:100},{icon:'🌟',t:'500 نقطة خبرة',cur:st.xp,goal:500},
      {icon:'🔥',t:'سلسلة 3 أيام',cur:st.bestStreak,goal:3},{icon:'🔥',t:'سلسلة 7 أيام',cur:st.bestStreak,goal:7},
      {icon:'♞',t:'10 ألغاز محلولة',cur:solved,goal:10},{icon:'♜',t:'50 لغزاً محلولاً',cur:solved,goal:50},
      {icon:'♝',t:'3 افتتاحيات متقنة',cur:openingsDone,goal:3},{icon:'♟',t:'أول فوز على المحرك',cur:st.games.won,goal:1},
      {icon:'♛',t:'5 انتصارات',cur:st.games.won,goal:5}
    ];
  }
  function viewProgress(){
    var st=S(); var lp=Store.levelProgress();
    var acc=st.puzzles.attempts? Math.round(st.puzzles.correct/st.puzzles.attempts*100):0;
    var html='<h1>تقدمي</h1><div class="card"><div class="ring-wrap">'+UI.progressRing(lp.pct,lp.level)+'<div><h3 style="margin:0">المستوى '+lp.level+'</h3><p class="muted small">'+st.xp+' نقطة خبرة · 💎 '+(st.gems||0)+' جوهرة (تُكسب بالتعلم فقط)</p><p class="muted small">سلسلة حالية '+st.streak+' يوم · الأفضل '+st.bestStreak+' يوم</p></div></div></div>';
    html+='<h2>سلسلة الأيام</h2><div class="streak-cal">';
    for(var d=27;d>=0;d--){ var dt=new Date(); dt.setDate(dt.getDate()-d); var k=Store.todayKey(dt); html+='<i class="'+(st.activity[k]?'on':'')+(d===0?' today':'')+'">'+dt.getDate()+'</i>'; }
    html+='</div>';
    html+='<h2>الإنجازات</h2>'+achievements().map(function(a){
      var done=a.cur>=a.goal;
      return '<div class="ach '+(done?'unlocked':'')+'"><span class="ic">'+a.icon+'</span><div style="flex:1"><b>'+esc(a.t)+'</b><div class="progress"><i style="width:'+Math.min(100,a.cur/a.goal*100)+'%"></i></div><span class="muted small">'+Math.min(a.cur,a.goal)+' / '+a.goal+'</span></div>'+(done?'<span class="badge free">مفتوح</span>':'')+'</div>';
    }).join('');
    html+='<h2>أرقامك</h2><div class="card">'+
      '<div class="kv"><span>دقة الألغاز</span><b>'+acc+'٪ ('+st.puzzles.correct+' من '+st.puzzles.attempts+')</b></div>'+
      '<div class="kv"><span>تصنيف الألغاز</span><b>'+st.puzzles.rating+'</b></div>'+
      '<div class="kv"><span>ألغاز للمراجعة</span><b>'+st.puzzles.mistakes.length+'</b></div>'+
      '<div class="kv"><span>مباريات ضد المحرك</span><b>'+st.games.played+' (فوز '+st.games.won+' · تعادل '+st.games.drawn+' · خسارة '+st.games.lost+')</b></div>'+
      '<div class="kv"><span>هدف اليوم</span><b>'+st.daily.xp+' / '+(st.dailyGoal||15)+' نقطة</b></div></div>';
    html+='<h2>تقدم الدورات</h2>'+COURSES.map(function(c){ var cp=courseProgress(c);
      return '<div class="card" style="margin:8px 0"><div class="row between"><b>'+c.icon+' '+esc(c.title)+'</b><span class="muted small">'+cp.done+' / '+cp.total+'</span></div><div class="progress"><i style="width:'+cp.pct+'%"></i></div></div>';
    }).join('');
    /* الإعدادات */
    var set=st.settings||{};
    html+='<h2>إعدادات اللوحة</h2><div class="card"><h3>لون اللوحة (كل الألوان مجانية)</h3><div class="row">'+
      BOARD_THEMES.map(function(t){ return '<span style="text-align:center"><button class="swatch theme-swatch '+((set.boardTheme||'classic')===t[0]?'on':'')+'" data-theme="'+t[0]+'" aria-label="'+t[1]+'"><i style="background:'+t[2]+'"></i><i style="background:'+t[3]+'"></i><i style="background:'+t[3]+'"></i><i style="background:'+t[2]+'"></i></button><div class="muted small">'+t[1]+'</div></span>'; }).join('')+'</div>';
    html+='<h3>شكل القطع</h3><div class="row">'+PIECE_SETS.map(function(p){
      return '<button class="btn piece-set-btn '+((set.pieceSet||'cburnett')===p[0]?'primary':'')+'" data-set="'+p[0]+'">'+BoardUI.pieceSVG('n','w',p[0])+' '+p[1]+'</button>';
    }).join('')+'</div>';
    html+='<h3>خيارات</h3>'+
      '<div class="row"><button class="chip set-toggle '+(set.sound!==false?'on':'')+'" data-k="sound">الصوت: '+(set.sound!==false?'مفعّل':'معطّل')+'</button>'+
      '<button class="chip set-toggle '+(set.threatened?'on':'')+'" data-k="threatened">المربعات المهددة: '+(set.threatened?'مفعّلة':'معطّلة')+'</button>'+
      '<button class="chip set-toggle '+(set.perspective?'on':'')+'" data-k="perspective">منظور ثلاثي الأبعاد: '+(set.perspective?'مفعّل':'معطّل')+'</button>'+
      '<button class="chip set-toggle '+(set.coords!==false?'on':'')+'" data-k="coords">الإحداثيات: '+(set.coords!==false?'ظاهرة':'مخفية')+'</button></div>'+
      '<p class="muted small">المربعات المهددة تعرض هجمات الخصم باللون الأحمر وقطعك المهددة باللون الكهرماني، في اللعب والألغاز والتحليل.</p></div>';
    html+='<h2>بياناتك</h2><div class="card"><p class="muted small">تقدمك محفوظ في متصفح هذا الجهاز فقط، بلا حساب ولا خادم. صدّر نسخة احتياطية قبل تغيير الجهاز.</p>'+
      '<div class="row"><button class="btn" id="expBtn">تصدير التقدم</button><button class="btn" id="impBtn">استيراد التقدم</button><button class="btn danger" id="resetBtn">مسح كل شيء والبدء من صفر</button></div>'+
      '<label>نص التقدم (للتصدير والاستيراد)</label><textarea id="dataBox" class="ltr" placeholder="سيظهر هنا نص تقدمك عند التصدير، أو الصق نصاً لاستيراده"></textarea></div>'+
      '<div class="row" style="margin-top:12px"><button class="btn" data-go="glossary" style="flex:1">المعجم</button><button class="btn" id="planAgain" style="flex:1">تعديل خطتي</button></div>';
    view.innerHTML=html; bindGo(view);
    view.querySelectorAll('.theme-swatch').forEach(function(b){ b.addEventListener('click',function(){ S().settings.boardTheme=this.getAttribute('data-theme'); Store.save(); renderTop(); viewProgress(); }); });
    view.querySelectorAll('.piece-set-btn').forEach(function(b){ b.addEventListener('click',function(){ S().settings.pieceSet=this.getAttribute('data-set'); Store.save(); viewProgress(); UI.toast('تم تغيير شكل القطع'); }); });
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
      UI.modal('<h3>مسح كل التقدم؟</h3><p>سيُحذف كل تقدمك نهائياً من هذا الجهاز. هل أنت متأكد؟</p><div class="row"><button class="btn danger" id="resetYes" style="flex:1">نعم، امسح كل شيء</button><button class="btn" id="resetNo" style="flex:1">إلغاء</button></div>');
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
    var html='<h1>المعجم</h1><p class="muted">مصطلحات الشطرنج بالعربية مع مقابلها الإنجليزي. ابحث عن أي مصطلح.</p><input type="text" id="glossSearch" placeholder="ابحث عن مصطلح..."><div id="glossList"></div>';
    view.innerHTML=html;
    function draw(q){
      var list=GLOSSARY.filter(function(g){ return !q||g.term.indexOf(q)>=0||g.en.toLowerCase().indexOf(q.toLowerCase())>=0||g.def.indexOf(q)>=0; });
      document.getElementById('glossList').innerHTML=list.map(function(g){
        return '<div class="card" style="margin:8px 0"><div class="row between"><b>'+esc(g.term)+'</b><span class="muted small ltr">'+esc(g.en)+'</span></div><p class="muted" style="margin:4px 0">'+esc(g.def)+'</p></div>';
      }).join('')||'<div class="card"><p>لا نتائج. جرّب كلمة أخرى.</p></div>';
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
    var navMap={home:'home',path:'path',courses:'courses',course:'courses',lesson:'courses',quiz:'courses',cheat:'courses',puzzles:'puzzles',puzzle:'puzzles',play:'play',openings:'openings',opening:'openings',analysis:'analysis',progress:'progress',glossary:'progress'};
    document.body.classList.toggle('lesson-mode',page==='lesson');
    document.body.classList.toggle('play-mode',page==='play');
    renderNav(navMap[page]||'home'); renderTop(); applyBoardSettings();
    window.scrollTo(0,0);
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
  function renderPage(page,parts){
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
  }
  window.addEventListener('hashchange',route);
  route();
  function warmEngine(){ try{ Engine.warmup(); }catch(e){} }
  if(window.requestIdleCallback) requestIdleCallback(warmEngine,{timeout:1500}); else setTimeout(warmEngine,300);
  if('serviceWorker' in navigator){ navigator.serviceWorker.register('sw.js').catch(function(){}); }
})();
