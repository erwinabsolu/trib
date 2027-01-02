'use strict';
(()=>{
 const q=new URLSearchParams(location.search);
 const read=k=>{try{return JSON.parse(sessionStorage.getItem(k))}catch{return null}};
 const paid=q.get('paid'),sid=q.get('session_id'),pending=read('trib-v11:checkout');
 const legacy=()=>location.replace('/ancien.html'+location.search);
 if(paid==='3'||paid==='0'){
  if(!pending||!/^cs_live_[a-zA-Z0-9_]{1,247}$/.test(pending.session_id||'')||
    (paid==='3'&&pending.session_id!==sid)||(paid==='0'&&read('trib-payment-pending')?.sid))return legacy();
  history.replaceState(null,'','/');
  try{sessionStorage.setItem('trib-v11:return',JSON.stringify(paid==='0'?'cancelled':sid))}
  catch{return location.replace('/espace.html')}
  return location.replace('/projet.html');
 }
 if(q.has('plan')||['plan','abonnement'].includes(q.get('go'))||read('trib-payment-pending')?.sid)return legacy();
 const otp=read('trib-otp-pending');
 if(!location.search&&Number.isSafeInteger(otp?.sentAt)&&history.state?.codeAt===otp.sentAt&&otp.sentAt<=Date.now()&&Date.now()-otp.sentAt<600000){
  try{sessionStorage.setItem('trib-otp-transfer',JSON.stringify(history.state))}catch{}
  return legacy();
 }
})();
