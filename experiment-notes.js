/* Physica favorites & private notes (localStorage, per-browser) */
(function(){
  if(window.__physicaFN)return; window.__physicaFN=1;
  var KF='physica.favorites', KN='physica.notes';
  var id=(location.pathname.split('/').pop()||'index.html').toLowerCase();
  function load(k,d){ try{return JSON.parse(localStorage.getItem(k))||d;}catch(e){return d;} }
  function save(k,v){ try{localStorage.setItem(k,JSON.stringify(v));return true;}catch(e){return false;} }
  function favs(){ return load(KF,[]); }
  function isFav(){ return favs().indexOf(id)>-1; }
  function toggleFav(){ var f=favs(),i=f.indexOf(id); if(i>-1)f.splice(i,1); else f.push(id); save(KF,f); paintFav(); }
  function notesAll(){ return load(KN,{}); }
  function getNote(){ return notesAll()[id]||''; }
  function setNote(t){ var n=notesAll(); if(t)n[id]=t; else delete n[id]; return save(KN,n); }
  var title=(document.title||id).split(/\s+·\s+/)[0].trim();
  function E(tag,css,htmlv){ var e=document.createElement(tag); if(css)e.style.cssText=css; if(htmlv!=null)e.innerHTML=htmlv; return e; }

  var BTN='display:flex;align-items:center;gap:7px;background:rgba(18,22,40,.86);color:#eef1fb;border:1px solid rgba(150,170,230,.35);font:500 13px Inter,system-ui,sans-serif;padding:9px 13px;border-radius:10px;cursor:pointer;-webkit-backdrop-filter:blur(8px);backdrop-filter:blur(8px);box-shadow:0 8px 24px -14px rgba(0,0,0,.85)';
  var wrap=E('div','position:fixed;right:18px;bottom:18px;z-index:9998;display:flex;gap:8px');
  var favBtn=E('button',BTN), noteBtn=E('button',BTN);
  favBtn.setAttribute('aria-label','Save this experiment as a favorite');
  noteBtn.setAttribute('aria-label','Open your private notes for this experiment');
  function paintFav(){ var on=isFav(); favBtn.setAttribute('aria-pressed', String(on)); favBtn.innerHTML=(on?'★':'☆')+' <span>'+(on?'Favorited':'Favorite')+'</span>';
    favBtn.style.borderColor=on?'rgba(255,210,122,.7)':'rgba(150,170,230,.35)'; favBtn.style.color=on?'#ffd27a':'#eef1fb'; }
  function paintNote(){ var has=!!getNote(); noteBtn.innerHTML='✎ <span>Notes</span>'+(has?' <b style="color:#7cc4ff">•</b>':''); }
  favBtn.addEventListener('click',toggleFav);
  wrap.appendChild(favBtn); wrap.appendChild(noteBtn);

  var panel=E('div','position:fixed;top:0;right:0;height:100%;width:min(390px,92vw);z-index:10000;transform:translateX(106%);transition:transform .28s ease;background:rgba(12,16,28,.98);border-left:1px solid rgba(150,170,230,.25);box-shadow:-24px 0 70px -34px rgba(0,0,0,.95);display:flex;flex-direction:column');
  var head=E('div','padding:22px 22px 14px;border-bottom:1px solid rgba(150,170,230,.16)');
  head.appendChild(E('div','font-family:Fraunces,Georgia,serif;font-size:20px;color:#eef1fb;margin-bottom:5px','Your notes'));
  head.appendChild(E('div','font-size:12.5px;color:#9aa6cc;line-height:1.55','<b style="color:#cfd6ee;font-weight:600">'+title.replace(/</g,'&lt;')+'</b><br>Private to this browser · saved automatically'));
  var ta=E('textarea','flex:1;border:0;outline:none;resize:none;background:transparent;color:#eef1fb;font:14.5px/1.7 Inter,system-ui,sans-serif;padding:18px 22px');
  ta.setAttribute('placeholder','Jot anything — observations, formulas to remember, questions to revisit…');
  var foot=E('div','padding:12px 22px 18px;border-top:1px solid rgba(150,170,230,.16);display:flex;justify-content:space-between;align-items:center');
  var stat=E('span','font-size:11.5px;color:#6b76a0;font-family:JetBrains Mono,monospace','');
  var closeB=E('button','background:rgba(124,196,255,.14);color:#dcebff;border:1px solid rgba(124,196,255,.4);font:500 13px Inter,system-ui,sans-serif;padding:8px 15px;border-radius:9px;cursor:pointer','Close');
  foot.appendChild(stat); foot.appendChild(closeB);
  panel.appendChild(head); panel.appendChild(ta); panel.appendChild(foot);
  panel.id='experiment-notes';
  panel.inert=true;
  panel.setAttribute('role','region');
  panel.setAttribute('aria-label','Your notes');
  ta.setAttribute('aria-label','Experiment notes');
  stat.setAttribute('role','status');
  wrap.className='experiment-tools';
  noteBtn.setAttribute('aria-controls',panel.id);
  noteBtn.setAttribute('aria-expanded','false');
  var open=false, tmr=null, dirty=false;
  function flush(){
    clearTimeout(tmr);
    if(!dirty)return;
    dirty=!setNote(ta.value.trim());
    stat.textContent=dirty?'Could not save to this browser':'Saved';
    paintNote();
  }
  window.addEventListener('pagehide',flush);
  document.addEventListener('visibilitychange',function(){if(document.hidden)flush();});
  function openP(){
    if(!dirty){ ta.value=getNote();stat.textContent=ta.value?'Saved':''; }
    open=true;panel.inert=false;panel.style.transform='none';
    noteBtn.setAttribute('aria-expanded','true');ta.focus({preventScroll:true});
  }
  function closeP(){
    flush();open=false;panel.inert=true;panel.style.transform='translateX(106%)';
    noteBtn.setAttribute('aria-expanded','false');noteBtn.focus({preventScroll:true});
  }
  noteBtn.addEventListener('click',function(){ open?closeP():openP(); });
  closeB.addEventListener('click',closeP);
  ta.addEventListener('input',function(){
    dirty=true;stat.textContent='Saving…';clearTimeout(tmr);tmr=setTimeout(flush,300);
  });
  document.addEventListener('keydown',function(e){ if(e.key==='Escape'&&open)closeP(); });

  function mount(){ if(!document.body)return; var speed=document.querySelector('.experiment-speed');
    if(speed)wrap.prepend(speed);
    var resume=document.querySelector('header .experiment-resume');
    if(resume)wrap.prepend(resume);
    var header=document.querySelector('header:has(h1)');
    if(header)header.after(wrap);else document.body.appendChild(wrap);
    document.body.appendChild(panel); paintFav(); paintNote(); }
  window.addEventListener('physica:change',function(){ paintFav(); paintNote(); if(open&&!dirty&&document.activeElement!==ta){ ta.value=getNote(); stat.textContent=getNote()?'saved':''; } });
  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',mount); else mount();
})();
