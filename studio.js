'use strict';
const one=s=>document.querySelector(s),all=s=>[...document.querySelectorAll(s)];
const dark=all('.dark'),btn=one('.cta'),logo=one('.brand');
const voices=one('#temoignages .block');
const cookies=one('#trib-cookie-banner');
let tick=false;
function refresh(){
  tick=false;
  const bands=dark.map(section=>section.getBoundingClientRect());
  const top=logo.getBoundingClientRect().bottom+12;
  // Le bouton fixe cède la place au bouton du comparatif.
  const link=apply.getBoundingClientRect();
  const choices=one('.selection').getBoundingClientRect();
  const inSection=choices.top<innerHeight-32&&link.bottom>top;
  const inline=link.top<innerHeight-12&&link.bottom>top;
  const quotes=voices.getBoundingClientRect(),floating=btn.getBoundingClientRect();
  const reading=quotes.top<floating.bottom+12&&quotes.bottom>floating.top-12;
  // Avec le bandeau, le lien fixe reste disponible jusqu'à ce que le lien intégré soit utilisable.
  const banner=cookies&&!cookies.hidden?cookies.getBoundingClientRect():null;
  const limit=banner&&link.left<banner.right&&link.right>banner.left?banner.top:innerHeight;
  const usable=link.top>=top&&link.bottom<=limit-8;
  btn.classList.toggle('away',banner?usable:inline||inSection||reading);
  logo.classList.toggle("page-logo",bands[0].bottom<logo.getBoundingClientRect().bottom);
  for(const node of [logo,btn]){
    const r=node.getBoundingClientRect(),at=r.top+.5*r.height;
    node.classList.toggle('inverse',bands.some(b=>at>=b.top&&at<=b.bottom));
  }
}
function schedule(){if(!tick){tick=true;requestAnimationFrame(refresh)}}
['scroll','resize','pageshow'].forEach(n=>addEventListener(n,schedule,{passive:true}));
const layoutObserver=new ResizeObserver(schedule);
layoutObserver.observe(document.body);
if(cookies)layoutObserver.observe(cookies);
const films=all('video'), motion=one('#motion');
const reduce=matchMedia('(prefers-reduced-motion: reduce)');
let stop=reduce.matches;
const shown=new Set([films[0]]);
function playOrStop(v){
  v.muted=true;
  if(stop||!shown.has(v)||document.hidden||v.dataset.paused){v.pause();return}
  v.play().then(()=>v.parentElement.classList.remove('play-needed')).catch(err=>{if(err.name==='NotAllowedError')v.parentElement.classList.add('play-needed')});
}
function sync(){
  motion.textContent=stop?'Lire les vidéos':'Mettre les vidéos en pause';
  films.forEach(playOrStop);
}
const watch=new IntersectionObserver(entries=>{
  for(const e of entries){const v=e.target;
    if(e.isIntersecting)shown.add(v);else shown.delete(v);
    playOrStop(v);
  }
},{threshold:0});
films.forEach(v=>{
  v.defaultMuted=true;v.muted=true;
  if(stop)v.removeAttribute('autoplay');
  watch.observe(v);
  if('requestVideoFrameCallback' in v)v.requestVideoFrameCallback(()=>v.classList.add('started'));
  v.addEventListener('playing',()=>v.parentElement.classList.remove('play-needed'));
  v.addEventListener('click',()=>{
    if(!v.paused){v.dataset.paused='true';v.pause()}
    else {delete v.dataset.paused;if(stop){stop=false;sync()}else playOrStop(v)}
  });
});
const prime=new IntersectionObserver(entries=>{
 for(const e of entries)if(e.isIntersecting){
   const v=e.target;v.preload='auto';
   if(!v.readyState&&v.paused)v.load();
   if(shown.has(v))playOrStop(v);
   prime.unobserve(v);
 }
},{rootMargin:'500px 0px'});
films.slice(1).forEach(v=>prime.observe(v));
document.addEventListener('visibilitychange',sync);
window.addEventListener('pageshow',sync);
motion.onclick=()=>{stop=!stop;films.forEach(v=>delete v.dataset.paused);sync()};
reduce.addEventListener?.('change',()=>{stop=reduce.matches;sync()});
const erase=one('.erase'), note=one('#storage-note'), storageNote=note.textContent;
const query=new URLSearchParams(location.search);
function isTime(q){
  for(const k of ['angle','utm_content','utm_campaign','variante','variant']){
    const value=(q.get(k)||'').toLowerCase();
    if(/(^|[^a-z])(temps|dates?|delai|délais?|time)([^a-z]|$)|^b$/.test(value))return true;
    if(/(^|[^a-z])(argent|budget|money|financement)([^a-z]|$)|^a$/.test(value))return false;
  }
  return false;
}
if(isTime(query)){
  one('.selection .why').textContent='Avant de réserver le studio ou de tourner ton clip, repère les demandes à faire à temps pour ton EP.';
}
// Le défilement natif garde le geste horizontal sur mobile et la lecture au rythme de chacun.
function mountVoices(){
  const rail=one('#entretiens'),slides=all('#entretiens figure');
  if(slides.length<2)return;
  const nav=one('.voice-nav'),status=one('#voice-status'),steps=one('.voice-steps');
  const dots=slides.map(()=>steps.appendChild(document.createElement('i')));
  const total=slides.length;
  let active=-1,destination=null;
  function show(index){
    if(active===index)return;
    active=index;
    slides.forEach((slide,i)=>{
      dots[i].classList.toggle('current',i===active);
      slide.setAttribute('aria-hidden',String(i!==active));
    });
    const currentSlide=slides[active];
    status.textContent=(active+1)+' sur '+total+'. '+currentSlide.querySelector('figcaption').textContent+'. '+currentSlide.querySelector('blockquote').textContent;
  }
  function syncVoice(){
    if(!rail.clientWidth)return;
    const index=Math.max(0,Math.min(total-1,Math.round(rail.scrollLeft/rail.clientWidth)));
    if(destination!==null&&Math.abs(rail.scrollLeft-destination*rail.clientWidth)<1)destination=null;
    show(index);
  }
  function move(to){
    const wrapped=to<0||to>=total;
    destination=(to+total)%total;
    rail.scrollTo({left:rail.clientWidth*destination,behavior:reduce.matches||wrapped?'instant':'smooth'});
  }
  function step(increment){move((destination??active)+increment)}
  one('.voice-prev').onclick=()=>step(-1);
  one('.voice-next').onclick=()=>step(1);
  voices.addEventListener('keydown',e=>{
    if(e.ctrlKey||e.altKey||e.metaKey)return;
    const actions={ArrowLeft:()=>step(-1),ArrowRight:()=>step(1),Home:()=>move(0),End:()=>move(total-1)};
    if(Object.hasOwn(actions,e.key)){e.preventDefault();actions[e.key]()}
  });
  for(const name of ['pointerdown','wheel','scrollend'])rail.addEventListener(name,()=>{destination=null},{passive:true});
  rail.addEventListener('scroll',syncVoice,{passive:true});
  new ResizeObserver(()=>{
    destination=null;
    rail.scrollLeft=active*rail.clientWidth;
  }).observe(rail);
  // Commencer par Mando pour toutes les campagnes.
  rail.scrollLeft=0;
  rail.classList.add('ready');
  nav.hidden=false;
  show(0);
}
mountVoices();
const boxes=all('#depenses input'),apply=one('.apply'),fields=one('#depenses');
const selected=()=>boxes.filter(el=>el.checked).map(el=>el.value);
const draftOnly=s=>!s.full&&!Object.keys(s.p).some(key=>key!=='expenses');
function syncStart(s){
  const editable=draftOnly(s);
  fields.hidden=!editable;
  for(const el of boxes)el.checked=editable&&!!s.p.expenses?.includes(el.value);
  const key=selected().join(',');
  // Pour un projet entamé, le bouton de reprise suffit. Le bilan reste dans le diagnostic.
  btn.href=apply.href='projet.html'+(key?'?choix='+key:'');
  if(key)btn.querySelector('span').textContent='Continuer gratuitement';
  apply.querySelector('span').textContent=btn.querySelector('span').textContent;
  schedule();
}
fields.addEventListener('change',()=>{
  const state=TribMemory.read();
  if(!draftOnly(state))return label();
  const ids=selected();
  if(ids.length)state.p.expenses=ids;else delete state.p.expenses;
  state.step=ids.length?'structure':'expenses';
  TribMemory.save(state);
  label(state);
});
function label(local){
  const state=local?.p?local:TribMemory.read(), started=!!state?.p?.expenses?.length;
  const paid=state?.full===true;
  const resume=state?.step==='results'?'Voir mon bilan':'Reprendre mon bilan';
  one('.cta span').textContent=paid?'Reprendre mon plan':started?resume:'Faire mon bilan gratuit';
  note.textContent=paid?'Ton plan et tes réponses sont conservés dans ton espace privé.':storageNote;
  erase.hidden=paid||!started;
  syncStart(state);
}
erase.onclick=()=>{
  if(TribMemory.read()?.full)return label();
  if(!confirm('Effacer tes réponses dans ce navigateur ?'))return;
  const erased=TribMemory.eraseDraft();
  label();
  if(erased)note.textContent='Tes réponses ont été effacées.';
  else if(!erase.hidden)note.textContent='Impossible d’effacer tes réponses dans ce navigateur.';
};
window.addEventListener('pageshow',label);
window.addEventListener('storage',label);
label();refresh();sync();
