/* Dashboard, market table analytics, farm profile, and opt-in photo review. */
(() => {
'use strict';
const $=id=>document.getElementById(id), hi=()=>document.documentElement.lang==='hi', t=(en,h)=>hi()?h:en;
const profileKey='km-farm-profile', taskKey='kisan-farm-notebook-v1';
const safelyRead=(key,fallback)=>{try{return JSON.parse(localStorage.getItem(key)||'null')??fallback}catch{return fallback}};
const readTasks=()=>{const data=safelyRead(taskKey,[]);return Array.isArray(data)?data.filter(x=>x&&typeof x.text==='string'&&typeof x.date==='string'&&typeof x.done==='boolean'):[]};
let profile=safelyRead(profileKey,{});
if(!profile||typeof profile!=='object'||Array.isArray(profile))profile={};
const cropLabel=id=>typeof cropsDb!=='undefined'&&Object.prototype.hasOwnProperty.call(cropsDb,id)?(hi()?cropsDb[id].nameHi:cropsDb[id].nameEn):'';
const set=(id,value)=>{const el=$(id);if(el)el.textContent=value;};
const dateToday=()=>{const d=new Date();return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')};
function profileOptions(){
 const select=$('farm-profile-crop'); if(!select)return;
 const current=select.value||profile.crop||'';
 select.replaceChildren(new Option(t('Choose crop','फसल चुनें'),''));
 for(const key of Object.keys(cropsDb)){select.append(new Option(cropLabel(key),key))}
 if([...select.options].some(o=>o.value===current))select.value=current;
}
function renderDashboard(){
 const region=[activeLocation.district,activeLocation.state].filter(Boolean).join(', ');
 const temp=window.currentWeatherMetrics?.temp;
 set('hero-farm-name',typeof profile.name==='string'&&profile.name.trim()?profile.name:t('Your farm','आपका खेत'));
 set('hero-farm-location',region||t('Choose your location','अपना स्थान चुनें'));
 set('hero-farm-crop',[cropLabel(profile.crop),Number.isFinite(profile.area)&&profile.area>0?profile.area+' '+t('acres','एकड़'):''].filter(Boolean).join(' · '));
 set('snapshot-weather',weatherSource==='live'&&Number.isFinite(temp)?temp+'°C':weatherSource==='loading'?'…':'—');
 set('snapshot-weather-note',weatherSource==='live'?weatherPlace:weatherSource==='loading'?t('Loading forecast','पूर्वानुमान लोड हो रहा है'):t('No verified forecast','सत्यापित पूर्वानुमान नहीं'));
 const market=latestMandiBasePrices?Object.values(latestMandiBasePrices):[];
 const recorded=market.filter(x=>x.source==='record').length;
 set('snapshot-mandi',mandiStatus==='loading'?'…':String(recorded));
 set('snapshot-mandi-note',mandiStatus==='loading'?t('Loading records','रिकॉर्ड लोड हो रहे हैं'):recorded?t('Crops with government records','सरकारी रिकॉर्ड वाली फसलें'):t('Demo only · no verified records','केवल नमूने · सत्यापित रिकॉर्ड नहीं'));
 const tasks=readTasks(),pending=tasks.filter(x=>!x.done);
 const due=pending.filter(x=>x.date<=dateToday()).length;
 set('snapshot-tasks',String(pending.length));
 set('snapshot-tasks-note',pending.length?t(due+' due today or earlier',due+' आज या पहले बाकी'):t('No pending tasks','कोई बाकी काम नहीं'));
 const el=$('connection-pill');if(el){el.dataset.online=String(navigator.onLine);el.textContent=navigator.onLine?t('Connected','कनेक्टेड'):t('Offline','ऑफ़लाइन');}
}
function updateRoute(){
 for(const button of document.querySelectorAll('[data-route]')){
   if(button.dataset.route===currentRoute)button.setAttribute('aria-current','page');else button.removeAttribute('aria-current');
 }
 renderDashboard();
}
function updateTranslations(){
 for(const el of document.querySelectorAll('[data-km-en]'))el.textContent=hi()?el.dataset.kmHi:el.dataset.kmEn;
 profileOptions();renderDashboard();refreshMarket();updatePhotoAvailability();
 if($('ai-availability'))set('ai-availability',onlineAIReady?t('Online AI configured.','ऑनलाइन AI उपलब्ध है।'):t('Online AI not configured.','ऑनलाइन AI कॉन्फ़िगर नहीं है।'));
}
function csvCell(value){let s=String(value??'');if(/^[=+\-@\t\r]/.test(s))s="'"+s;return '"'+s.replaceAll('"','""')+'"'}
function downloadCSV(name,rows){
 const blob=new Blob(['\ufeff'+rows.map(row=>row.map(csvCell).join(',')).join('\r\n')],{type:'text/csv;charset=utf-8'});
 const link=document.createElement('a');const url=URL.createObjectURL(blob);link.href=url;link.download=name;link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
}
function getFilteredKeys(){
 if(!latestMandiBasePrices||mandiStatus==='loading')return [];
 const source=$('market-filter')?.value||'all', sort=$('market-sort')?.value||'name',search=($('market-search')?.value||'').trim().toLowerCase();
 const keys=(activeMandiCrops.length?activeMandiCrops:Object.keys(latestMandiBasePrices)).filter(k=>{
  const p=latestMandiBasePrices[k],crop=cropsDb[k];return p&&crop&&(source==='all'||p.source===source)&&(!search||[crop.nameEn,crop.nameHi,k].some(s=>s.toLowerCase().includes(search)));
 });
 return keys.sort((a,b)=>{const x=latestMandiBasePrices[a],y=latestMandiBasePrices[b];return sort==='modal'?y.market-x.market:sort==='spread'?(y.market-y.wholesale)-(x.market-x.wholesale):cropLabel(a).localeCompare(cropLabel(b),hi()?'hi':'en')});
}
window.getFilteredMarketKeys=getFilteredKeys;
function refreshMarket(){
 if(typeof populateMandiTable!=='function'||!$('market-summary'))return;
 const keys=getFilteredKeys(), count=keys.filter(k=>latestMandiBasePrices[k].source==='record').length;
 set('market-summary',mandiStatus==='loading'?t('Loading…','लोड हो रहा है…'):t(keys.length+' shown · '+count+' government records · '+(keys.length-count)+' demo',keys.length+' फसलें · '+count+' सरकारी रिकॉर्ड · '+(keys.length-count)+' नमूने'));
 $('export-market').disabled=!keys.length;
 if(latestMandiBasePrices)populateMandiTable();
 else{const body=$('mandi-table-body');if(body)body.replaceChildren();}
}
let photoData='',photoVersion=0,photoBusy=false;
function updatePhotoAvailability(){
 const button=$('photo-submit'); if(!button)return;
 button.disabled=photoBusy||!onlineAIReady||!photoData||!$('photo-consent')?.checked;
 set('lab-availability',onlineAIReady?t('Online AI configured · photos sent only when submitted.','ऑनलाइन AI उपलब्ध · भेजने पर ही फोटो साझा होगी।'):t('Photo analysis unavailable until the owner enables online AI.','ऑनलाइन AI चालू होने पर फोटो जाँच उपलब्ध होगी।'));
}
async function convertPhoto(file){
 if(!file||!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size>8*1024*1024)throw new Error('invalid file');
 const u=URL.createObjectURL(file);
 try{
  const img=new Image();img.src=u;await img.decode();
  if(!img.naturalWidth||!img.naturalHeight||img.naturalWidth*img.naturalHeight>50000000)throw new Error('invalid dimensions');
  const scale=Math.min(1,960/Math.max(img.naturalWidth,img.naturalHeight));
  const canvas=document.createElement('canvas');canvas.width=Math.max(1,Math.round(img.naturalWidth*scale));canvas.height=Math.max(1,Math.round(img.naturalHeight*scale));
  const ctx=canvas.getContext('2d');if(!ctx)throw new Error('canvas unavailable');ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(img,0,0,canvas.width,canvas.height);
  return canvas.toDataURL('image/jpeg',.8);
 }finally{URL.revokeObjectURL(u);}
}
document.addEventListener('DOMContentLoaded',()=>{
 profileOptions();
 $('farm-profile-name').value=typeof profile.name==='string'?profile.name:'';
 $('farm-profile-area').value=Number.isFinite(profile.area)?profile.area:'';
 $('farm-profile-form').addEventListener('submit',e=>{
  e.preventDefault();const area=$('farm-profile-area').value;
  profile={name:$('farm-profile-name').value.trim().slice(0,50),crop:$('farm-profile-crop').value,area:area===''?null:Number(area)};
  try{localStorage.setItem(profileKey,JSON.stringify(profile));set('profile-status',t('Profile saved on this device.','जानकारी इस उपकरण पर सहेजी गई।'))}catch{set('profile-status',t('Storage unavailable. Profile lasts only this session.','स्टोरेज उपलब्ध नहीं। जानकारी केवल इस सत्र में रहेगी।'))}renderDashboard();
 });
 $('export-tasks').onclick=()=>downloadCSV('kisan-mitra-tasks.csv',[['Task','Date','Status'],...readTasks().map(x=>[x.text,x.date,x.done?'Completed':'Pending'])]);
 for(const id of ['market-search','market-filter','market-sort'])$(id).addEventListener(id==='market-search'?'input':'change',refreshMarket);
 $('export-market').onclick=()=>downloadCSV('kisan-mitra-mandi.csv',[['Crop','Modal INR/quintal','Minimum INR/quintal','Spread (not profit)','Source','Sample count','Region','Retrieved UTC'],...getFilteredKeys().map(k=>{const p=latestMandiBasePrices[k];return [cropLabel(k),p.market,p.wholesale,p.market-p.wholesale,p.source,p.count||0,mandiScope,mandiFetchedAt];})]);
 $('refresh-dashboard').onclick=()=>updateDashboardMetrics();
 $('sidebar-assistant').onclick=()=>{if(!$('chat-wrapper').classList.contains('open'))toggleChat();};
 $('crop-photo').addEventListener('change',async e=>{
  const version=++photoVersion;photoData='';$('crop-photo-preview').hidden=true;$('photo-result').hidden=true;updatePhotoAvailability();
  if(!e.target.files?.length)return;
  try{const data=await convertPhoto(e.target.files[0]);if(version!==photoVersion)return;photoData=data;$('crop-photo-preview').src=data;$('crop-photo-preview').hidden=false;set('photo-status',t('Photo ready. Nothing sent yet.','फोटो तैयार है। अभी भेजी नहीं गई।'));}
  catch{if(version!==photoVersion)return;set('photo-status',t('Choose a valid JPEG, PNG or WebP image under 8 MB.','8 MB से कम की सही JPEG, PNG या WebP फोटो चुनें।'));e.target.value='';}
  updatePhotoAvailability();
 });
 $('photo-consent').addEventListener('change',updatePhotoAvailability);
 $('crop-photo-form').addEventListener('submit',async e=>{
  e.preventDefault();if(!photoData||!onlineAIReady||!$('photo-consent').checked||photoBusy)return;
  const version=photoVersion;photoBusy=true;updatePhotoAvailability();$('photo-result').hidden=true;
  set('photo-status',t('Checking photo…','फोटो की जाँच हो रही है…'));
  try{
    const r=await fetch('/api/assistant',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({kind:'photo',language:hi()?'hi':'en',query:$('photo-context').value.slice(0,500),image:photoData.split(',')[1]}),signal:AbortSignal.timeout(26000)});
    const result=await r.json();if(!r.ok||typeof result.text!=='string')throw Error('No result');
    if(version!==photoVersion)return;
    set('photo-result',result.text+'\n\n'+t('Not a confirmed diagnosis. Verify with a qualified local adviser.','यह पक्का निदान नहीं है। स्थानीय विशेषज्ञ से जाँच कराएँ।'));
    $('photo-result').hidden=false;set('photo-status',t('Photo reviewed by AI.','AI द्वारा फोटो की समीक्षा की गई।'));
  }catch{if(version===photoVersion)set('photo-status',t('AI unavailable or rate limit reached. No diagnosis generated. Try later.','AI उपलब्ध नहीं या सीमा पूरी हो गई। कोई निदान नहीं हुआ। बाद में कोशिश करें।'));}
  finally{photoBusy=false;updatePhotoAvailability();}
 });
 window.addEventListener('km-route',updateRoute);window.addEventListener('km-market',refreshMarket);window.addEventListener('km-data',()=>{renderDashboard();refreshMarket();});window.addEventListener('km-language',updateTranslations);window.addEventListener('km-ai',updatePhotoAvailability);
 window.addEventListener('online',()=>{renderDashboard();refreshAIAvailability();});window.addEventListener('offline',()=>{renderDashboard();onlineAIReady=false;updatePhotoAvailability();updateChatModeNotice();});
 updateTranslations();updateRoute();
 let installPrompt;
 window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();installPrompt=e;$('install-app').hidden=false;});
 $('install-app').onclick=async()=>{if(!installPrompt)return;await installPrompt.prompt();installPrompt=null;$('install-app').hidden=true;};
 window.addEventListener('appinstalled',()=>{$('install-app').hidden=true;});
 if('serviceWorker' in navigator&&window.isSecureContext)navigator.serviceWorker.register('/sw.js').catch(()=>{});
});
})();
