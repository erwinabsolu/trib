// Tribartist V11 publique. Aucune mesure avant accord spécifique.
(()=>{
'use strict';
if(window.TribStats||document.getElementById('trib-privacy'))return;
const SB_URL = 'https://gnpzjmvxguuitaidupth.supabase.co';
const SB_KEY = 'sb_publishable_WtuyxCCwco06y19cIjhFDQ_TdlKpE_G';
const PROJECT_CENTS = 999;
const AD_VARIANT = (() => {
  const q = new URLSearchParams(location.search);
  const one = key => q.getAll(key).length === 1 ? q.get(key) : null;
  if (q.has('paid') || q.has('session_id') || one('utm_source') !== 'meta' ||
      one('utm_medium') !== 'paid_social' || one('utm_campaign') !== 'trib_ep_v2') return null;
  const code = one('utm_content');
  return code && /^(budget|dates|label|temps)_(fil|story)$/.test(code) ? code : null;
})();
const CHOICE_KEY = 'trib-privacy-v1', CHOICE_TTL = 180 * 86400000;
const META_PIXEL_ID = '2452959698806223';
const metaEnabled = /^[1-9][0-9]{5,23}$/.test(META_PIXEL_ID) &&
  /^https:\/\/(?:www\.)?tribartist\.(?:fr|com)$/.test(location.origin);
const paymentReturn = ['paid','session_id'].some(k=>new URLSearchParams(location.search).has(k));
const sessionRead = key => { try { return sessionStorage.getItem(key); } catch { return null; } };

function sessionWrite(k,v){try{if(v)sessionStorage.setItem(k,v);else sessionStorage.removeItem(k)}catch{}}
const localRead=k=>{try{return JSON.parse(localStorage.getItem(k))}catch{return null}};
const readSession=k=>{try{return JSON.parse(sessionRead(k))}catch{return null}};
const sleep=n=>new Promise(resolve=>setTimeout(resolve,n));
const path=location.pathname;
const home=/^\/(?:index(?:\.html)?)?$/.test(path),projectPage=/^\/projet(?:\.html)?$/.test(path);
const campaignLink=[...new URLSearchParams(location.search).keys()].some(k=>k.startsWith('utm_'));
const verifiedHost=metaEnabled;
const projectSelected=()=>{try{return !!localStorage.getItem('trib-v11:project')}catch{return true}};
const activeAccount=()=>!!localRead('trib-account')?.token;
const returnFlow=paymentReturn||!!sessionRead('trib-v11:return');
const projectLink=projectPage&&new URLSearchParams(location.search).has('projet');
const adEntry=projectPage&&!projectLink&&(campaignLink||new URLSearchParams(location.search).has('fbclid'));
const pixelCheck=home&&!returnFlow&&new URLSearchParams(location.search).get('test_pixel')==='1';
if(home&&!paymentReturn&&location.search&&(campaignLink||pixelCheck||new URLSearchParams(location.search).has('fbclid'))){
  try{history.replaceState(history.state,'',location.pathname+location.hash)}catch{}
}
const uuid=v=>typeof v==='string'&&/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(v);
const clean=()=>{
 if(!verifiedHost||!(home||projectPage)||location.search||location.hash||location.pathname!==path)return false;
 if(document.referrer)try{
   const prev=new URL(document.referrer);
   if(prev.search||prev.hash||/cs_(test|live)_|%40|@/i.test(prev.pathname))return false;
 }catch{return false}
 return true;
};
function request(path,payload){
 if(!verifiedHost)return;
 try{fetch(SB_URL+path,{method:'POST',credentials:'omit',cache:'no-store',redirect:'error',
   keepalive:true,referrerPolicy:'no-referrer',headers:{apikey:SB_KEY,'Content-Type':'application/json'},
   body:JSON.stringify(payload)}).catch(()=>{})}catch{}
}
function withdraw(internal_revoked){
 const send=proof=>request('/functions/v1/tribartist-projet',{action:'revoke_measurement',origin:location.origin,internal_revoked,...proof});
 const token=localRead('trib-account')?.token;
 if(uuid(token))send({token});
 if(internal_revoked)for(const guest_key of new Set([readSession('trib-v11:checkout')?.guest_key,readSession('trib-guest-checkout')?.key])){
   if(uuid(guest_key))send({guest_key});
 }
}
let consent = loadChoices();
let landingSeen = false, metaPageSeen = false, lastView = '', volatileSid = null;
let metaReady = null, metaInitialized = false, metaGranted = false, metaGeneration = 0;
let metaPagePending = null;
function loadChoices() {
  try {
    const record = JSON.parse(localStorage.getItem(CHOICE_KEY));
    if (record && typeof record.internal==='boolean' && typeof record.meta==='boolean' &&
        Number.isSafeInteger(record.at) && record.at<=Date.now() && Date.now()-record.at<CHOICE_TTL) return record;
    if (record) localStorage.removeItem(CHOICE_KEY);
  } catch {}
  return null;
}

function hasConsent(purpose){
 if(!verifiedHost||!consent||consent[purpose]!==true||consent.at>Date.now()||Date.now()-consent.at>=CHOICE_TTL)return false;
 if(purpose==='meta')return consent.pixel===META_PIXEL_ID;
 return purpose==='internal';
}

const internalNav=(()=>{try{return new URL(document.referrer).origin===location.origin}catch{return false}})();
const flowKey = 'trib-flow-v3';
const sameReload = !location.search && !location.hash &&
  performance.getEntriesByType?.('navigation')?.[0]?.type==='reload';
let journey=null, neverReuseAd=false;
if (verifiedHost && !consent?.internal) {
  sessionWrite('trib-sid',null); sessionWrite(flowKey,null);
  neverReuseAd=consent?.internal===false;
}
function clearJourney() {
  journey=null; neverReuseAd=true;
  volatileSid=null; lastView=''; landingSeen=false;
  sessionWrite('trib-sid',null);
  sessionWrite(flowKey,null);
}
function visit() {
  if (!hasConsent('internal')) return null;
  try {
    const now=Date.now();
    if (journey && now>=journey.at && now-journey.at<86400000) return journey;
    if (journey) clearJourney();
    let former;
    try { former=JSON.parse(sessionRead(flowKey)); } catch {}
    const saved=sessionRead('trib-sid');
    const good=former && saved===former.sid && typeof saved==='string' &&
      /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/.test(saved) &&
      Number.isSafeInteger(former.at) && now>=former.at && now-former.at<86400000 &&
      Number.isSafeInteger(former.seq) && former.seq>=0 && former.seq<100000 &&
      (former.ad===null || (typeof former.ad==='string' && /^(budget|temps|label|dates)_(fil|story)$/.test(former.ad)));
    // Un parcours multipage reste dans son onglet. Un nouveau lien publicitaire remplace la source.
    journey=good && (sameReload || returnFlow || !home || internalNav) && !AD_VARIANT && !campaignLink
      ? {sid:saved,seq:former.seq,ad:former.ad,at:former.at}
      : {sid:crypto.randomUUID(),seq:0,ad:neverReuseAd?null:AD_VARIANT,at:now};
    volatileSid=journey.sid;
    sessionWrite('trib-sid',journey.sid);
    sessionWrite(flowKey,JSON.stringify(journey));
    return journey;
  } catch {return null;}
}
function visitId() { return visit()?.sid || null; }
const replayKit=(()=>{
  const project={"host": "https://eu.i.posthog.com", "token": "phc_rapL3xHXiDS2pcVzEsyTFZJRS4JUeCK9yNi8pkbcP4Nt"};
  const allowed=new Set(['landing_view','chat_start','question_view','question_back','question_answered',
    'question_error','extra_view','extra_answered','extra_error','chat_done','offer_view','buy_click',
    'price_view','cta_click','checkout_start','checkout_error','checkout_cancel','checkout_done','paid_plan_view',
    'scroll_depth','page_load','first_aid_open','aid_open','aid_link','out_of_scope','no_offer']);
  const props=new Set(['token','distinct_id','$device_id','$user_id','$session_id','$window_id','$lib','$lib_version',
    '$session_recording_start_reason','$process_person_profile','$is_identified','$insert_id','$time','$timestamp',
    '$browser','$browser_version','$os','$device_type','$screen_height','$screen_width','$viewport_height','$viewport_width',
    '$snapshot_bytes','$snapshot_data','$snapshot_items','$snapshot_source','$snapshot_format','$snapshot_version',
    'ad_variant','step','elapsed_ms','depth','flow_version']);
  let sdk=null, pending=false, recording=false, optedOut=false, buffer=[], timeout=0;
  function permits() {
    return metaEnabled && consent?.internal===true && consent.replay===true && consent.replayProject===428557 &&
      consent.at<=Date.now() && Date.now()-consent.at<CHOICE_TTL;
  }

  function recordable(){
    if(!permits()||!clean()||returnFlow||activeAccount()||document.hidden||document.querySelector('dialog[open]'))return false;
    if(home)return !projectSelected();
    return projectPage&&!projectSelected()&&!sessionRead('trib-v11:checkout')&&
      !!document.querySelector('#app .guide,#app .results');
  }
  function stop(){
    recording=false;
    try{sdk?.stopSessionRecording();}catch{}
  }
  function revoke(){
    buffer=[]; clearTimeout(timeout); timeout=0; stop();
    if(sdk && !optedOut) {
      optedOut=true;
      try{sdk.reset(true);}catch{}
      try{sdk.opt_out_capturing({clear_persistence:true});}catch{}
    }
  }
  function guard(event){
    if (!permits() || !clean() || !event || (event.event==='$snapshot'&&!recordable()) || (event.event!=='$snapshot' && !allowed.has(event.event))) return null;
    const out=event.properties||{};
    for (const k of Object.keys(out)) if (!props.has(k)) delete out[k];
    out.$process_person_profile=false;
    return event;
  }
  function push(event,fields) {
    if (!permits() || !clean() || !sdk) return;
    try{sdk.capture(event,fields);}catch{}
  }
  function ready(client){
    sdk=client;pending=false;
    if (!permits()) return revoke();
    sync();
  }
  function init(){
    if (pending || sdk || !permits() || !clean()) return;
    pending=true;
    const options={
      api_host:project.host,ui_host:'https://eu.posthog.com',autocapture:false,
      persistence:'sessionStorage',disable_cookie:true,cross_subdomain_cookie:false,
      person_profiles:'never',save_referrer:false,save_campaign_params:false,
      capture_performance:false,capture_pageview:false,capture_pageleave:false,capture_dead_clicks:false,
      capture_exceptions:false,capture_heatmaps:false,enable_recording_console_log:false,
      disable_surveys:true,disable_web_experiments:true,disable_external_dependency_loading:false,
      enable_heatmaps:false,disable_session_recording:true,disable_toolbar:true,
      mask_personal_data_properties:true,custom_personal_data_properties:['session_id','paid','email','fbclid','token'],
      session_recording:{
        maskAllInputs:true,maskAllElementAttributes:true,maskTextSelector:'*',maskInputFn:()=> '***',
        maskTextFn:()=> '***',selectMaskingFn:()=> 'masked',maskCapturedNetworkRequestFn:()=>null,
        blockSelector:'#app .plan,#answer,#app .review,.outcomeBlock,.private,.ep-account,.ep-portal,dialog,#notice,#trib-privacy,#depenses,[data-trib-legal],input,textarea,select,form,.form,.sheet,.scrim,.qr,.studioPlan,.ph-no-capture,#privacy,iframe,canvas,video,audio,img,object,[contenteditable],[data-private]',
        recordCrossOriginIframes:false,recordCanvas:false,inlineImages:false,collectFonts:false
      },
      before_send:guard,loaded:ready
    };
    if(window.posthog?.init && !Array.isArray(window.posthog)) {
      window.posthog.init(project.token,options);
      return;
    }
    const stub=[];
    stub._i=[[project.token,options,'posthog']];stub.__SV=1;stub.people=[];
    window.posthog=stub;
    const script=document.createElement('script');
    script.src='https://eu-assets.i.posthog.com/static/array.js';
    script.async=true;script.crossOrigin='anonymous';script.referrerPolicy='no-referrer';
    script.onerror=()=>{buffer=[];};
    document.head.appendChild(script);
  }
  function sync(){
    try{
      if(!permits()) return revoke();
      if(!clean())return stop();
      if(!sdk) {init();return;}
      if(optedOut){optedOut=false;sdk.opt_in_capturing({captureEventName:false});}
      if(!timeout) timeout=setTimeout(()=>{timeout=0;sync();},Math.min(1800000,Math.max(1,consent.at+CHOICE_TTL-Date.now())));
      if(recordable()){
        if(!recording){sdk.startSessionRecording();recording=true;}
      } else if(recording)stop();
      const items=buffer;buffer=[];
      for(const row of items) push(...row);
    }catch{}
  }
  function emit(name,step,ms,n,ad){
    if(!permits() || !allowed.has(name))return;
    const fields={ad_variant:ad||'sans_code',flow_version:11};
    if(step)fields.step=step;
    if(ms!=null)fields.elapsed_ms=ms;
    if(n!=null)fields.depth=n;
    if(sdk && clean() && !optedOut) push(name,fields);
    else { if(buffer.length<40)buffer.push([name,fields]);sync(); }
  }
  return {sync,emit,stop,revoke};
})();
function checkoutChoices() {
  try {
    const v=visit();
    if(v) return {analytics_consent:true, analytics_sid:v.sid, ...(v.ad?{ad_variant:v.ad}:{})};
  } catch {}
  return {};
}
// Le repère de paiement reste dans l’onglet. La référence Stripe ne va jamais dans le pixel.
async function orderKey(sid) {
  const h=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(sid));
  return Array.from(new Uint8Array(h), b=>b.toString(16).padStart(2,'0')).join('');
}
async function rememberMetaOrder(data) {
  try {
    sessionWrite('trib-meta-order',null);
    if (!hasConsent('meta')) return;
    const parsed=new URL(data.url);
    if(parsed.origin!=='https://checkout.stripe.com'||parsed.username||parsed.password)return;
    const sid=parsed.pathname.match(/^\/c\/pay\/(cs_live_[a-zA-Z0-9_]+)$/)?.[1];
    if (!sid || data.price !== PROJECT_CENTS) return;
    const saved={key:await orderKey(sid), at:Date.now(), amount:data.price/100, id:crypto.randomUUID()};
    if (hasConsent('meta')) sessionWrite('trib-meta-order',JSON.stringify(saved));
  } catch {}
}
// Seulement après confirmation du serveur et dans l'onglet qui a ouvert ce paiement.
async function confirmedMetaOrder(sid) {
  try {
    if (!hasConsent('meta') || !/^cs_live_[a-zA-Z0-9_]+$/.test(sid)) return;
    const key=await orderKey(sid);
    const order=JSON.parse(sessionRead('trib-meta-order') || 'null');
    if (!order || order.key!==key || !hasConsent('meta')) return;
    sessionWrite('trib-meta-order',null);
    // Les deux anciens montants servent uniquement aux retours déjà en cours avant le changement.
    if (![PROJECT_CENTS / 100, 24, 44].includes(order.amount) || !/^[0-9a-f-]{36}$/.test(order.id) ||
        !Number.isSafeInteger(order.at) || order.at>Date.now() || Date.now()-order.at>=86400000) return;
    await Promise.race([metaEvent('Purchase',order),sleep(400)]);
  } catch {}
}
function revokeMeta() {
  metaGeneration++;
  sessionWrite('trib-meta-order',null);
  if (metaGranted) {
    metaGranted=false;
    try { window.fbq('consent','revoke'); } catch {}
  }
  if (!metaEnabled) return;
  for (const name of ['_fbp','_fbc']) {
    for (const domain of ['', '; Domain='+location.hostname.replace(/^www\./,'')]) {
      try { document.cookie=name+'=; Path=/; Max-Age=0; Secure; SameSite=Lax'+domain; } catch {}
    }
  }
}
function canUseMeta(){return hasConsent('meta')&&clean()}
function loadMetaPixel() {
  if (metaReady) return metaReady;
  if (!canUseMeta()) return Promise.resolve(false);
  // Amorce officielle, uniquement après accord. Aucun événement en attente dans le SDK.
  metaReady=new Promise(resolve=>{
    if (window.fbq) { resolve(false); return; }
    const fbq=window.fbq=function() {
      if (fbq.callMethod) fbq.callMethod.apply(fbq,arguments);
      else fbq.queue.push(arguments);
    };
    if (!window._fbq) window._fbq=fbq;
    fbq.push=fbq;
    fbq.loaded=true;
    fbq.version='2.0';
    fbq.queue=[];
    fbq('consent','revoke');
    const script=document.createElement('script');
    script.async=true;
    script.referrerPolicy='no-referrer';
    script.onload=()=>resolve(typeof fbq.callMethod==='function' ||
      (window.fbq!==fbq && typeof window.fbq==='function'));
    script.onerror=()=>resolve(false);
    script.src='https://connect.facebook.net/en_US/fbevents.js';
    document.head.appendChild(script);
  }).catch(()=>false);
  return metaReady;
}
async function metaEvent(event,order) {
  try {
    if (!canUseMeta() || !['PageView','InitiateCheckout','Purchase'].includes(event)) return false;
    const generation=metaGeneration;
    if (!await loadMetaPixel() || generation!==metaGeneration || !canUseMeta()) return false;
    const fbq=window.fbq;
    if (!metaInitialized) {
      fbq('set','autoConfig',false,META_PIXEL_ID);
      fbq('init',META_PIXEL_ID);
      metaInitialized=true;
    }
    if (!metaGranted) {
      fbq('consent','grant');
      metaGranted=true;
    }
    if (event==='Purchase') {
      fbq('track','Purchase',{value:order.amount,currency:'EUR'},{eventID:order.id});
    } else if (event==='InitiateCheckout') {
      fbq('track','InitiateCheckout',{value:PROJECT_CENTS/100,currency:'EUR'});
    } else {
      fbq('track','PageView');
    }
    return true;
  } catch { return false; }
}
async function reportCheckout() {
  // Laisser le navigateur émettre avant la navigation, sans dépendre de la réponse de Meta.
  if (!canUseMeta()) return;
  await Promise.race([
    metaEvent('InitiateCheckout').then(sent=>sent ? sleep(150) : undefined),
    sleep(400)
  ]);
}

const questionGroups={
 expenses:'finance',finance:'finance',structure:'structure',region:'region',dept:'dept',birth:'birth',created:'months',months:'months',
 quote:'budget',audio:'budget',promo:'budget',clip:'budget',budget:'budget',tracks:'titres',titres:'titres',release:'release',
 shoot:'shoot',shootDate:'shoot',catalog:'labelAlbum',labelAlbum:'labelAlbum',members:'members'
};
const names=new Set(['landing_view','chat_start','chat_done','out_of_scope','offer_view','no_offer','preview_view','plan_view',
 'aid_open','aid_link','step_open','follow_click','signup_open','signup_done','code_request','email_confirmed','auth_ok','plan_saved',
 'reminders_on','offers_view','lock_click','buy_click','checkout_start','checkout_done','checkout_cancel','project_new',
 'checkout_error','paid_plan_view','first_aid_open','page_load','scroll_depth']);
let questionAt=0,pageLoaded=false,chatSeen=false,firstAid=false,depth=0,lastScreen='';
function signal(name,step=null,elapsed=null,metric=null){
 try{
   if(!hasConsent('internal'))return;
   if(['question_view','question_back','question_answered','question_error'].includes(name)){
     if(typeof step!=='string'||!Object.hasOwn(questionGroups,step))return;
     step=questionGroups[step];
     if(name==='question_view')questionAt=performance.now();
     else if(questionAt)elapsed=Math.round(performance.now()-questionAt);
   }else if(['cta_click','price_view'].includes(name)){
     if(!['hero','bottom','offer'].includes(step))return;
   }else if(!names.has(name)||step!==null)return;
   if(!Number.isSafeInteger(elapsed)||elapsed<0||elapsed>1800000)elapsed=null;
   if(name!=='scroll_depth'||![25,50,75,100].includes(metric))metric=null;
   const visitNow=visit();if(!visitNow||visitNow.seq>=100000)return;
   const seq=++visitNow.seq;
   sessionWrite(flowKey,JSON.stringify(visitNow));
   request('/rest/v1/rpc/tribartist_signal',{p_event:name,p_step:step,p_variant:visitNow.ad,p_sid:visitNow.sid,
     p_diag:null,p_seq:seq,p_elapsed:elapsed,p_metric:metric});
   replayKit.emit(name,step,elapsed,metric,visitNow.ad);
 }catch{}
}
async function opened(url){
 try{
   if(typeof url==='object')url=url?.url;
   const u=new URL(url);
   if(u.origin!=='https://checkout.stripe.com'||u.username||u.password||!/^\/c\/pay\/cs_live_[a-zA-Z0-9_]+$/.test(u.pathname))return;
   signal('checkout_start');
   replayKit.stop();
   await rememberMetaOrder({url,price:PROJECT_CENTS});
   await reportCheckout();
 }catch{}
}
const confirmedHere=new Set();
async function confirmed(sid){
 try{
   if(typeof sid!=='string'||!/^cs_live_[a-zA-Z0-9_]{1,247}$/.test(sid))return;
   if(hasConsent('internal')){
     const order=await orderKey(sid);
     if(!confirmedHere.has(order)&&hasConsent('internal')){
       confirmedHere.add(order);
       signal('checkout_done');
     }
   }
   await confirmedMetaOrder(sid);
 }catch{}
}
window.TribStats=Object.freeze({checkoutChoices,opened,confirmed,signal});
  const actions=`<div class="trib-privacy-actions">
      <button type="button" data-choice="reject">Tout refuser</button>
      <button type="button" data-choice="accept">Tout accepter</button>
    </div>`;
  // Le premier niveau reste dans la page, sans capture du focus ni blocage du défilement.
  const banner=document.createElement('aside');
  banner.id='trib-cookie-banner';
  banner.hidden=true;
  banner.setAttribute('aria-labelledby','trib-cookie-title');
  banner.innerHTML=`
    <div class="trib-cookie-head">
      <strong id="trib-cookie-title">Cookies</strong>
      <span>Choix modifiable à tout moment.</span>
      <button type="button" data-choice="close" aria-label="Continuer sans accepter">×</button>
    </div>
    <p>Mesure des visites, des achats et de l’efficacité des pubs.</p>
    <p>Relecture de ta navigation pour améliorer le site.</p>
    ${actions}
    <div class="trib-privacy-links">
      <a href="/confidentialite#cookies" target="_blank" rel="noopener noreferrer">En savoir plus</a>
      <button type="button" data-choice="customize" aria-haspopup="dialog" aria-controls="trib-privacy">Personnaliser</button>
    </div>
    <p role="status" hidden></p>`;
  const first=document.querySelector('body > .skip');
  if(first)first.after(banner);else document.body.prepend(banner);
  const dialog = document.createElement('dialog');
  dialog.id='trib-privacy';
  dialog.setAttribute('aria-labelledby','trib-privacy-title');
  dialog.innerHTML=`
    <div class="trib-privacy-top">
      <h2 id="trib-privacy-title" tabindex="-1" autofocus>Personnaliser mes cookies</h2>
      <button type="button" class="trib-privacy-close" aria-label="Fermer sans modifier mes choix" data-choice="close">×</button>
    </div>
    <div id="trib-privacy-options">
    <label><input type="checkbox" autocomplete="off" name="internal"><span>Mesure du parcours et des achats par Tribartist<small>Un identifiant de visite et le code de l’annonce relient les étapes à l’achat éventuel, dans cet onglet pendant 24 h.</small></span></label>
    <label><input type="checkbox" autocomplete="off" name="replay"><span>Relecture masquée avec PostHog<small>L’accueil, les questions et l’offre peuvent être rejoués. Textes et saisies sont masqués. Nécessite la mesure du parcours.</small></span></label>
    <label><input type="checkbox" autocomplete="off" name="meta"><span>Partage publicitaire avec Meta<small>Le pixel Meta mesure la visite, le début du paiement et le montant de l’achat. Il peut déposer des cookies Facebook et Instagram.</small></span></label>
    <p class="trib-privacy-info">Refuser ne change ni l’accès ni le prix. Tes choix sont conservés 180 jours et modifiables à tout moment. <a href="/confidentialite#cookies" target="_blank" rel="noopener noreferrer">Politique de confidentialité</a></p>
    </div>
    ${actions}
    <button type="button" data-choice="save">Enregistrer mes choix</button>
    <p role="status" hidden></p>`;
  document.body.append(dialog);
  const internal=dialog.querySelector('[name=internal]'), replay=dialog.querySelector('[name=replay]');
  const meta=dialog.querySelector('[name=meta]');
  const title=dialog.querySelector('h2');
  const dismissedKey='trib-privacy:dismissed';
  const root=document.documentElement;
  let stopWatchingHero=()=>{};
  function measureBanner(){
    if(banner.hidden)return;
    const height=Math.ceil(banner.getBoundingClientRect().height+parseFloat(getComputedStyle(banner).bottom||0));
    if(Number.isFinite(height))root.style.setProperty('--trib-cookie-space',height+'px');
  }
  const sizeObserver=typeof ResizeObserver==='function'?new ResizeObserver(measureBanner):null;
  function openBanner(){
    banner.hidden=false;
    root.classList.add('trib-cookie-visible');
    measureBanner();
    sizeObserver?.observe(banner);
    window.addEventListener('resize',measureBanner);
  }
  function closeBanner(){
    if(banner.hidden)return;
    banner.hidden=true;
    sizeObserver?.disconnect();
    window.removeEventListener('resize',measureBanner);
    root.classList.remove('trib-cookie-visible');
    root.style.removeProperty('--trib-cookie-space');
  }
  function watchHero(hero){
    const heading=hero.querySelector('h1'), cta=document.querySelector('#accueil .cta');
    let threshold=0, lastY=Math.max(0,window.scrollY);
    // Garder le titre à sa place. Attendre qu'il ait naturellement libéré
    // l'espace nécessaire au bandeau et au bouton fixe, même en gros caractères.
    function revealAt(y){
      openBanner();
      const sideBySide=matchMedia('(min-width:900px), (min-width:540px) and (max-height:500px) and (orientation:landscape)').matches;
      const top=Math.min(banner.getBoundingClientRect().top,sideBySide||!cta?Infinity:cta.getBoundingClientRect().top);
      const bottom=heading?.getBoundingClientRect().bottom??0;
      threshold=Math.ceil(Math.max(hero.offsetHeight/4,y+bottom+12-top));
      if(y<threshold)closeBanner();
    }
    function onScroll(){
      const y=Math.max(0,window.scrollY);
      const down=y>lastY;
      lastY=y;
      if(dialog.open)return;
      if(!threshold)threshold=Math.ceil(hero.offsetHeight/4);
      if(!banner.hidden){
        if(y<threshold-8)closeBanner();
        return;
      }
      if(!down||y<threshold||consent||sessionRead(dismissedKey))return;
      revealAt(y);
    }
    function reset(event){
      if(event.type==='pageshow'&&!event.persisted)return;
      threshold=0;
      lastY=Math.max(0,window.scrollY);
      if(!banner.hidden){
        threshold=Math.ceil(hero.offsetHeight/4);
        if(lastY<threshold)closeBanner();
        else revealAt(lastY);
      }
    }
    window.addEventListener('scroll',onScroll,{passive:true});
    window.addEventListener('resize',reset);
    window.addEventListener('pageshow',reset);
    stopWatchingHero=()=>{
      window.removeEventListener('scroll',onScroll);
      window.removeEventListener('resize',reset);
      window.removeEventListener('pageshow',reset);
    };
  }
  function syncReplay() {
    replay.disabled=!internal.checked;
    if (replay.disabled) replay.checked=false;
  }

let expiry=0;
function refresh(){
 internal.checked=hasConsent('internal');meta.checked=hasConsent('meta');
 replay.checked=internal.checked&&consent?.replay===true&&consent.replayProject===428557;
 syncReplay();
}
internal.addEventListener('change',syncReplay);
function save(i,m,r){
 const status=(dialog.open?dialog:banner).querySelector('[role=status]');
 if(!verifiedHost){status.hidden=false;status.textContent='Mesure désactivée sur cette version.';return}
 const old=loadChoices();
 const next={at:Date.now(),internal:i===true,meta:m===true,replay:i===true&&r===true,replayProject:428557,pixel:META_PIXEL_ID};
 if((old?.internal&&!i)||(old?.meta&&!m))withdraw(!!old?.internal&&!i);
 let stored=false;
 try{localStorage.setItem(CHOICE_KEY,JSON.stringify(next));stored=true}
 catch{try{localStorage.removeItem(CHOICE_KEY)}catch{}}
 if(!stored){
   consent=null;clearJourney();replayKit.revoke();revokeMeta();
   status.hidden=false;status.textContent='Tes choix ne peuvent pas être enregistrés dans ce navigateur. La mesure est désactivée sur cette page.';
   return;
 }
 sessionWrite(dismissedKey,null);
 if(dialog.open)dialog.close();
 closeBanner();
 syncChoices();
}
function show(){
 replayKit.stop();
 refresh();dialog.querySelector('[role=status]').hidden=true;
 if(!dialog.open)dialog.showModal();
 dialog.scrollTop=0;title.focus({preventScroll:true});
}
function dismiss(){
 if(dialog.open){dialog.close();return}
 if(!consent)sessionWrite(dismissedKey,'1');
 stopWatchingHero();
 closeBanner();
}
dialog.addEventListener('cancel',e=>{e.preventDefault();dismiss()});
dialog.addEventListener('close',()=>replayKit.sync());
banner.addEventListener('keydown',e=>{if(e.key==='Escape')dismiss()});
document.addEventListener('click',e=>{
 const button=e.target.closest('[data-privacy],[data-choice]');
 if(!button)return;
 if(button.hasAttribute('data-privacy')){e.preventDefault();show();return}
 if(!dialog.contains(button)&&!banner.contains(button))return;
 switch(button.dataset.choice){
  case 'customize':show();break;
  case 'save':save(internal.checked,meta.checked,replay.checked);break;
  case 'reject':save(false,false,false);break;
  case 'accept':save(true,true,true);break;
  case 'close':dismiss();break;
 }
});
function mount(){
 let nav=document.querySelector('[data-trib-legal]');
 if(!nav){
  const footer=document.querySelector('.faq footer, #app footer.footer, footer.ohfoot, body > footer');
  const guide=document.querySelector('#app .guide');
  if(!footer&&!guide)return;
  nav=document.createElement('nav');nav.dataset.tribLegal='';
  if(footer)footer.append(nav);else guide.after(nav);
 }
 if(!nav.childElementCount){
  nav.setAttribute('aria-label','Informations légales');
  nav.innerHTML='<a href="/mentions-legales">Mentions légales</a><a href="/confidentialite">Confidentialité</a>'+
   '<button type="button" data-privacy aria-haspopup="dialog" aria-controls="trib-privacy">Mes choix de confidentialité · Gérer mes cookies</button>'+
   '<a href="/cgv">Conditions de vente</a><a href="/retractation">Se rétracter du contrat</a>';
 }
}
function syncChoices(){
 if(!verifiedHost)return;
 clearTimeout(expiry);
 const previous=consent;
 consent=loadChoices();
 if(!hasConsent('internal')){
   if(consent||journey)clearJourney();
   else{sessionWrite(flowKey,null);sessionWrite('trib-sid',null)}
   confirmedHere.clear();
   pageLoaded=false;chatSeen=false;firstAid=false;depth=0;lastScreen='';questionAt=0;
 }
 if(!hasConsent('meta')){revokeMeta();metaPageSeen=false}
 if(!hasConsent('internal')||consent?.replay!==true||consent.replayProject!==428557)replayKit.revoke();
 if(consent)expiry=setTimeout(syncChoices,Math.min(1800000,Math.max(1,consent.at+CHOICE_TTL-Date.now())));
 if(consent||sessionRead(dismissedKey)){stopWatchingHero();closeBanner()}
 if(dialog.open&&previous?.at!==consent?.at)refresh();
 mount();observe();
}
function screenMeta(){
 if(returnFlow||metaPageSeen||metaPagePending||!canUseMeta())return;
 if(!home&&!(adEntry&&!activeAccount()&&!projectSelected()&&document.querySelector('#app .guide,#app .results')))return;
 metaPagePending=metaEvent('PageView').then(ok=>{
   metaPagePending=null;
   if(hasConsent('meta'))metaPageSeen=ok;
   if(pixelCheck){
     const n=document.createElement('p');n.setAttribute('role','status');
     n.textContent=ok?'PageView transmis au pixel. Réception à vérifier dans Meta.':'Le pixel ne répond pas. Vérifie les protections du navigateur.';
     document.querySelector('[data-trib-legal]')?.prepend(n);
   }
 });
}
const seenPrice=new Set();
function scroll(){
 if(!hasConsent('internal')||document.hidden)return;
 if(home){
   const h=Math.max(document.documentElement.scrollHeight,1);
   const p=Math.min(100,Math.floor(100*(Math.max(0,scrollY)+innerHeight+1)/h));
   while(depth+25<=p){depth+=25;signal('scroll_depth',null,null,depth)}
 }
 for(const [key,sel] of [['bottom','.scope-price'],['offer','.offer [data-act="pay"]']]){
   const r=document.querySelector(sel)?.getBoundingClientRect();
   if(r&&!seenPrice.has(key)&&r.height&&r.top>=0&&r.top<innerHeight){
     seenPrice.add(key);signal('price_view',key);
   }
 }
}
function observe(){
 if(!verifiedHost)return;
 try{
   replayKit.sync();
   if(document.hidden)return;
   screenMeta();
   if(!hasConsent('internal'))return;
   if(home&&!returnFlow&&!landingSeen){landingSeen=true;signal('landing_view')}
   if(home&&!pageLoaded){
     const nav=performance.getEntriesByType?.('navigation')?.[0];
     if(nav?.loadEventEnd>0){pageLoaded=true;signal('page_load',null,Math.round(nav.loadEventEnd-nav.startTime))}
   }
   if(projectPage){
     const app=document.getElementById('app');
     const state=history.state,step=state?.current;
     const screen=app?.querySelector('.guide')?'q':app?.querySelector('main.plan')?'plan':app?.querySelector('main.results')?'results':'';
     const key=screen==='q'?'q:'+step:screen;
     if(key!==lastScreen){
       lastScreen=key;
       if(screen==='q'){
         if(!chatSeen){chatSeen=true;signal('chat_start')}
         signal('question_view',step);
       }else if(screen==='results'){
         if(chatSeen)signal('chat_done');
         signal(app.querySelector('[data-act="pay"]')?'offer_view':'no_offer');
       }else if(screen==='plan')signal('paid_plan_view');
     }
   }
   scroll();
 }catch{}
}
document.addEventListener('click',e=>{
 if(!hasConsent('internal'))return;
 const t=e.target.closest('button,a,summary');
 if(!t)return;
 if(home&&t.matches('.cta,.apply'))signal('cta_click',t.matches('.apply')?'bottom':'hero');
 if(t.matches('[data-act=pay]')&&!t.disabled){
   signal('cta_click','offer');signal('lock_click');signal('buy_click');
 }
 if(t.closest('main.plan')){
   if(t.matches('summary')&&!t.parentElement.open){
     if(!firstAid){firstAid=true;signal('first_aid_open')}
     signal('aid_open');
   }
   if(t.matches('a.source'))signal('aid_link');
 }
},true);
window.addEventListener('storage',e=>{
 if(!e.key||e.key===CHOICE_KEY)syncChoices();
 if(!e.key||e.key==='trib-account'||e.key==='trib-v11:project')replayKit.sync();
});
window.addEventListener('pageshow',e=>{if(e.persisted)syncChoices();else observe()});
window.addEventListener('pagehide',()=>replayKit.stop());
window.addEventListener('load',()=>setTimeout(observe,0));
window.addEventListener('scroll',scroll,{passive:true});
document.addEventListener('visibilitychange',()=>{if(document.hidden)replayKit.stop();else syncChoices()});
const app=document.getElementById('app');
if(app)new MutationObserver(()=>{mount();observe()}).observe(app,{subtree:true,childList:true});
mount();syncChoices();
// Accueil : laisser découvrir la vidéo. Accès direct au diagnostic : proposer le choix sans attendre.
const savedPlan=projectPage&&!new URLSearchParams(location.search).has('nouveau')&&!!localRead('trib-v11:project');
if(verifiedHost&&(home||projectPage)&&!returnFlow&&!projectLink&&!savedPlan&&!consent&&!sessionRead(dismissedKey)){
 const hero=home&&document.querySelector('#accueil .hero');
 if(hero)watchHero(hero);
 else openBanner();
}
})();
