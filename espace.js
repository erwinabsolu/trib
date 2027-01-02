'use strict';
const statusEl=document.querySelector('#status'),dest=document.querySelector('#entries');
const login=document.querySelector('#login'),logout=document.querySelector('#logout');
const date=v=>{
 const d=new Date(v);
 return Number.isFinite(v)&&v>0&&Number.isFinite(d.getTime())?d.toLocaleDateString('fr-FR',{timeZone:'Europe/Paris',day:'numeric',month:'long',year:'numeric'}):'';
};
const escaped=x=>String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
function hasDraft(){
 const local=TribMemory.read();
 return !!local.p.expenses?.length&&!local.full;
}
document.querySelector('#resume').hidden=!hasDraft();
document.querySelector('#fresh').onclick=e=>{
 if(hasDraft()&&!confirm('Remplacer ton bilan en cours ? Tes plans déjà obtenus seront conservés.'))e.preventDefault();
};
function calendar(project,list,remind){
 const fmt=x=>x.replaceAll('-','');
 const lines=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Tribartist//EP//FR','CALSCALE:GREGORIAN'];
 for(const [i,d] of list.entries()){
  lines.push('BEGIN:VEVENT','UID:'+project+'-'+i+'@tribartist.fr','DTSTAMP:'+new Date().toISOString().replaceAll(/[-:]/g,'').slice(0,15)+'Z','DTSTART;VALUE=DATE:'+fmt(d.date),'SUMMARY:Tribartist · '+d.name.replace(/[,;]/g,' '),'DESCRIPTION:Vérifie les conditions et le calendrier officiel avant le dépôt.');
  if(remind)lines.push('BEGIN:VALARM','ACTION:DISPLAY','DESCRIPTION:Prépare ton dossier','TRIGGER:-P7D','END:VALARM');
  lines.push('END:VEVENT');
 }
 lines.push('END:VCALENDAR');
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([lines.join('\r\n')+'\r\n'],{type:'text/calendar'}));a.download='Tribartist.ics';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);
}
function clearSpace(){
 login.hidden=logout.hidden=true;
 dest.replaceChildren();
}
let serial=0;
async function loadProjects(){
 const turn=++serial;
 clearSpace();
 statusEl.textContent='Ouverture de tes projets…';
 const account=TribPay.token();
 let warning='';
 if(TribPay.pending()){
  try{
   const plan=await TribPay.recover();
   if(plan){TribMemory.eraseDraft();TribMemory.save(plan)}
  }catch(e){warning=e.message}
 }
 const {authenticated,projects}=account?await epRequest('space'):{authenticated:false,projects:[]};
 if(!authenticated&&account&&account===TribPay.token())try{localStorage.removeItem('trib-account')}catch{}
 if(!authenticated){
  for(const id of Object.keys(TribPay.receipts())){
   try{
    const plan=await epRequest('open',{project:id});
    if(plan.full&&plan.project===id)projects.push({id,name:plan.name,reminders:plan.reminders});
   }catch(e){if(e.status!==403)warning=e.message}
  }
 }
 if(turn!==serial)return;
 login.hidden=!!authenticated;
 logout.hidden=!authenticated&&!projects.length;
 if(!authenticated&&projects.length)logout.textContent='Fermer ma session sur cet appareil';
 else logout.textContent='Me déconnecter';
 document.querySelector('#resume').hidden=!hasDraft();
 statusEl.textContent=warning||(projects.length||!login.hidden?'':'Tes plans apparaîtront ici après le paiement.');
 for(const p of projects){
  const card=document.createElement('section');card.className='ep-project';
  const name=escaped(p.name||'Mon EP'),purchased=date(p.purchased);
  if(p.recovery){
   card.innerHTML='<h2>'+name+'</h2><p>Ton achat doit être vérifié. Ne paie pas à nouveau.</p>';
   dest.appendChild(card);
   continue;
  }
  const label=p.legacy?'Ancien plan':'Plan détaillé';
  const action=p.legacy?'Reprendre mon plan':'Ouvrir mon plan';
  card.innerHTML='<div class="between"><div><h2>'+name+'</h2><p>'+label+(purchased?' · '+purchased:'')+'</p></div><a class="primary" href="'+(p.legacy?"ancien.html":"projet.html")+'?projet='+encodeURIComponent(p.id)+'">'+action+'</a></div>'+
   '<details><summary>Nom du projet et rappels</summary><form><label>Nom du projet<input type="text" name="title" value="'+name+'" maxlength="65" required></label>'+
   '<label><input type="checkbox" name="alerts" '+(p.reminders?'checked':'')+'>Rappel dans mon calendrier 7 jours avant chaque échéance connue</label><p>Pour recevoir les rappels, importe le calendrier téléchargé.</p>'+
   '<button type="submit" class="primary">Enregistrer</button> <button class="text" type="button" data-ics>Ajouter à mon calendrier</button><p role="status"></p></form></details>';
  if(p.legacy){card.querySelector('details').remove();dest.appendChild(card);continue}
  const f=card.querySelector('form'),msg=f.querySelector('[role=status]');
  f.onsubmit=async e=>{e.preventDefault();
   const name=f.elements.title.value.trim(),reminders=f.elements.alerts.checked;
   try{await epRequest('settings',{project:p.id,name,reminders});card.querySelector('h2').textContent=name;msg.textContent='Enregistré.'}catch(err){msg.textContent=err.message}
  };
  f.querySelector('[data-ics]').onclick=async()=>{
   try{const a=await epRequest('open',{project:p.id});if(!a.agenda?.length){msg.textContent='Aucune échéance confirmée pour le moment.';return}
    calendar(p.id,a.agenda,f.elements.alerts.checked);msg.textContent='Importe le fichier dans ton calendrier.'}catch(err){msg.textContent=err.message}
  };
  dest.appendChild(card);
 }
}
function refreshSpace(){
 return loadProjects().catch(e=>{statusEl.textContent=e.message;login.hidden=!!TribPay.token();logout.hidden=!login.hidden});
}
logout.onclick=async()=>{
 if(logout.disabled)return;
 logout.disabled=true;
 statusEl.textContent='Déconnexion…';
 try{
  if(TribPay.token())await epRequest('logout');
 }catch(e){if(e.status!==401){statusEl.textContent=e.message;return}}
 finally{logout.disabled=false}
 TribPay.clear();clearSpace();location.replace('/');
};
window.addEventListener('pagehide',()=>{++serial;clearSpace()});
window.addEventListener('pageshow',e=>{if(e.persisted)refreshSpace()});
window.addEventListener('storage',e=>{if(e.key==='trib-account')refreshSpace()});
refreshSpace();
