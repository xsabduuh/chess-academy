/* محمّل البيانات الكسول: تُحمَّل ملفات البيانات عند فتح قسمها أول مرة فقط */
(function(){
  var loaded={}, loading={};
  var FILES={ courses:'js/data/courses.js', puzzles:'js/data/puzzles.js', openings:'js/data/openings.js', glossary:'js/data/glossary.js', quizzes:'js/data/quizzes.js' };
  var GLOBALS={ courses:'COURSES', puzzles:'PUZZLES', openings:'OPENINGS', glossary:'GLOSSARY', quizzes:'QUIZZES' };
  function isLoaded(name){ return !!window[GLOBALS[name]]; }
  function load(name){
    if(isLoaded(name)) return Promise.resolve();
    if(loading[name]) return loading[name];
    loading[name]=new Promise(function(resolve,reject){
      var s=document.createElement('script');
      s.src=FILES[name];
      s.onload=function(){ loaded[name]=true; resolve(); };
      s.onerror=function(){ delete loading[name]; reject(new Error('load failed: '+name)); };
      document.head.appendChild(s);
    });
    return loading[name];
  }
  function loadMany(names){
    return Promise.all((names||[]).map(load));
  }
  function idleLoad(names){
    var run=function(){ loadMany(names).catch(function(){}); };
    if(window.requestIdleCallback) requestIdleCallback(run,{timeout:2500});
    else setTimeout(run,600);
  }
  window.Loader={ load:load, loadMany:loadMany, idleLoad:idleLoad, isLoaded:isLoaded };
})();
