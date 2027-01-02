'use strict';
const TribMemory=(()=>{
 const key='trib-v11:draft',selected='trib-v11:project';
 const fresh=()=>({p:{},done:{},full:false,step:'expenses',lastAid:''});
 function read(){
  try{
   const project=localStorage.getItem(selected);
   if(project)return {...fresh(),project,p:{},full:true,step:'plan'};
   const v=JSON.parse(localStorage.getItem(key)||localStorage.getItem('tribartist-studio-2027-v1:draft')||'null');
   if(v?.p)return {...fresh(),p:v.p,step:v.step,draftDay:v.day};
  }catch{}
  return fresh();
 }
 function save(state){
  try{
   if(state.full&&state.project)localStorage.setItem(selected,state.project);
   else{localStorage.removeItem(selected);localStorage.setItem(key,JSON.stringify({p:state.p,step:state.step,day:state.draftDay}));}
   return true;
  }catch{return false}
 }
 function eraseDraft(){try{TribPay.resetDraft();localStorage.removeItem(key);localStorage.removeItem('tribartist-studio-2027-v1:draft');return true}catch{return false}}
 function leave(){try{localStorage.removeItem(selected)}catch{}}
 return {read,save,eraseDraft,fresh,leave};
})();

const TribPay=(()=>{
 const endpoint='https://gnpzjmvxguuitaidupth.supabase.co/functions/v1/tribartist-projet',apiKey='sb_publishable_WtuyxCCwco06y19cIjhFDQ_TdlKpE_G';
 const uuid=v=>typeof v==='string'&&/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(v);
 const live=v=>typeof v==='string'&&/^cs_live_[a-zA-Z0-9_]{1,247}$/.test(v);
 const read=k=>{try{return JSON.parse(sessionStorage.getItem('trib-v11:'+k))}catch{return null}};
 function save(k,value){
  try{
   if(value==null)sessionStorage.removeItem('trib-v11:'+k);
   else sessionStorage.setItem('trib-v11:'+k,JSON.stringify(value));
  }catch{throw Error('Autorise le stockage de session pour retrouver ton plan après paiement.')}
 }
 function token(){
  try{const t=JSON.parse(localStorage.getItem('trib-account'))?.token;return uuid(t)?t:null}catch{return null}
 }
 async function scope(t){
  if(!t)return 'guest';
  const data=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(t));
  return [...new Uint8Array(data)].map(x=>x.toString(16).padStart(2,'0')).join('');
 }
 const resetDraft=()=>{try{save('draft',null)}catch{}};
 const pending=()=>read('checkout');
 const receipts=()=>read('receipts')||{};
 function clear(){
  for(const k of ['trib-account','trib-profil','trib-chat','trib-offer','trib-unlock','trib-reconnect','trib-v11:project','trib-v11:draft','tribartist-studio-2027-v1:draft']){
   try{localStorage.removeItem(k)}catch{}
  }
  for(const k of ['trib-guest-checkout','trib-checkout-key','trib-payment-pending','trib-otp-pending','trib-v11:checkout','trib-v11:receipts','trib-v11:return','trib-v11:draft']){
   try{sessionStorage.removeItem(k)}catch{}
  }
 }
 async function request(op,params={}){
  const t=token(),b={...params,action:'v11',op,origin:location.origin};
  if(t)b.token=t;
  if(op==='checkout'){
   const account=await scope(t);
   let draft=read('draft');
   if(draft?.scope!==account)draft={scope:account};
   if(t){
    if(uuid(draft.project))b.project=draft.project;
   }else{
    if(!uuid(draft.guest_key))draft.guest_key=crypto.randomUUID();
    b.guest_key=draft.guest_key;
   }
   save('draft',draft);
   try{Object.assign(b,window.TribStats?.checkoutChoices?.())}catch{}
  }else if(!t&&uuid(b.project)&&['open','save','settings'].includes(op)){
   const proof=receipts()[b.project];
   if(!live(proof?.session_id)||!uuid(proof.guest_key))throw Object.assign(Error('Connecte-toi avec l’adresse utilisée lors du paiement pour retrouver ce plan.'),{status:403});
   b.session_id=proof.session_id;b.guest_key=proof.guest_key;
  }
  const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),30000);
  let r,j;
  try{
   r=await fetch(endpoint,{method:'POST',headers:{'Content-Type':'application/json',apikey:apiKey},body:JSON.stringify(b),redirect:'error',cache:'no-store',credentials:'omit',referrerPolicy:'strict-origin',signal:controller.signal});
   j=await r.json();
  }catch{throw Error('Connexion interrompue. Vérifie ton réseau puis réessaie.')}
  finally{clearTimeout(timer)}
  if(t!==token()&&op!=='logout')throw Error('Ton compte a changé. Rouvre ton espace.');
  if(op==='checkout'&&t&&uuid(j?.project)&&!j.full)save('draft',{scope:await scope(t),project:j.project});
  if(!r.ok||!j||j.error){
   if(r.status===401&&t)try{localStorage.removeItem('trib-account')}catch{}
   throw Object.assign(Error(typeof j?.error==='string'?j.error:'Impossible de vérifier ton projet. Réessaie.'),{status:r.status});
  }
  if(op==='checkout'){
   if(j.full){resetDraft();return j}
   const url=new URL(j.url);
   if(j.mode!=='live'||j.amount!==999||url.origin!=='https://checkout.stripe.com'||url.username||url.password||!live(j.session_id)||
      !url.pathname.includes(j.session_id)||(t&&!uuid(j.project)))throw Error('Adresse de paiement invalide.');
   save('checkout',{scope:await scope(t),session_id:j.session_id,project:j.project||null,...(!t?{guest_key:b.guest_key}:{})});
  }
  return j;
 }
 // La présence d'un retour, d'un achat mémorisé ou d'une URL ne vaut jamais confirmation.
 async function recover(){
  const order=pending(),back=read('return'),t=token();
  if(!order||order.scope!==await scope(t)||!live(order.session_id))return null;
  if(back==='cancelled'){
   save('return',null);
   try{window.TribStats?.signal('checkout_cancel')}catch{}
  }
  if(back&&back!=='cancelled'&&back!==order.session_id){
   save('return',null);throw Error('Ce paiement ne correspond pas au projet en cours. Retrouve tes plans dans ton espace.');
  }
  const proof={session_id:order.session_id};
  if(!t&&uuid(order.guest_key))proof.guest_key=order.guest_key;
  if(t&&uuid(order.project))proof.project=order.project;
  let result;
  const returned=back===order.session_id;
  for(const delay of returned?[0,650,1600]:[0]){
   if(delay)await new Promise(r=>setTimeout(r,delay));
   result=await request('claim',proof);
   if(result.full)break;
   if(result.status!=='open')throw Error('Impossible de vérifier ce paiement. Retrouve tes projets dans ton espace.');
  }
  if(!result.full){
   if(returned)throw Error('Confirmation en attente. Ne paie pas à nouveau. Réessaie dans un instant.');
   return null;
  }
  if(!uuid(result.project)||t!==token()||pending()?.session_id!==order.session_id)throw Error('Rouvre ton espace pour retrouver ton plan.');
  if(!t)save('receipts',{...receipts(),[result.project]:proof});
  try{await window.TribStats?.confirmed(order.session_id)}catch{}
  save('return',null);save('checkout',null);resetDraft();
  return result;
 }
 return {request,token,clear,resetDraft,recover,pending,receipts,returned:()=>read('return')};
})();
async function epRequest(action,params={}){return TribPay.request(action,params)}
