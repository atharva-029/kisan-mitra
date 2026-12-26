(()=> {
 const key='kisan-farm-notebook-v1'; let tasks=[]; let storageError=false;
 const $=id=>document.getElementById(id);
 const hi=()=>document.documentElement.lang==='hi';
 const t=(en,h)=>hi()?h:en;
 function save(){try{localStorage.setItem(key,JSON.stringify(tasks));storageError=false;}catch{storageError=true;}render();window.dispatchEvent(new Event('km-data'));}
 function render(){
   document.querySelectorAll('[data-farm-en]').forEach(el=>el.textContent=hi()?el.dataset.farmHi:el.dataset.farmEn);
   const list=$('farm-list'); if(!list)return;
   $('farm-task').placeholder=t('e.g. Inspect wheat field','जैसे गेहूँ के खेत का निरीक्षण');
   const completed=tasks.filter(x=>x.done).length;
   $('farm-count').textContent=t(completed+' of '+tasks.length+' complete',tasks.length+' में '+completed+' पूरे');
   $('farm-progress-fill').style.width=(tasks.length?completed/tasks.length*100:0)+'%';
   $('farm-status').textContent=storageError?t('Storage unavailable. Changes will be lost on reload.','स्टोरेज उपलब्ध नहीं है। रीलोड पर बदलाव मिट जाएंगे।'):'';
   const filter=$('farm-filter').value;
   const shown=tasks.filter(x=>filter==='all'||((filter==='done')===x.done)).sort((a,b)=>a.date.localeCompare(b.date));
   list.replaceChildren();
   if(!shown.length){const empty=document.createElement('li');empty.className='farm-empty';empty.textContent=t('No tasks here yet. Add a task or change the filter.','अभी कोई काम नहीं है। काम जोड़ें या फ़िल्टर बदलें।');list.append(empty);}
   for(const task of shown){
     const li=document.createElement('li');li.className='farm-row'+(task.done?' done':'');
     const label=document.createElement('label'),check=document.createElement('input'),name=document.createElement('span'),date=document.createElement('time'),remove=document.createElement('button');
     check.type='checkbox';check.checked=task.done;check.addEventListener('change',()=>{task.done=check.checked;save();});
     name.className='farm-task';name.textContent=task.text;label.append(check,name);
     date.dateTime=task.date;date.textContent=task.date;
     remove.type='button';remove.className='farm-remove';remove.textContent=t('Remove','हटाएं');remove.setAttribute('aria-label',t('Remove task: ','काम हटाएं: ')+task.text);remove.onclick=()=>{tasks=tasks.filter(x=>x.id!==task.id);save();};
     li.append(label,date,remove);list.append(li);
   }
 }
 window.addEventListener('DOMContentLoaded',()=>{
   try{const parsed=JSON.parse(localStorage.getItem(key)||'[]');if(Array.isArray(parsed))tasks=parsed.filter(x=>x&&typeof x.id==='string'&&typeof x.text==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(x.date)&&typeof x.done==='boolean');}catch{storageError=true;}
   const now=new Date();$('farm-date').value=[now.getFullYear(),String(now.getMonth()+1).padStart(2,'0'),String(now.getDate()).padStart(2,'0')].join('-');
   $('farm-form').addEventListener('submit',e=>{e.preventDefault();const text=$('farm-task').value.trim(),date=$('farm-date').value;if(!text||!date)return;tasks.push({id:crypto.randomUUID?crypto.randomUUID():String(Date.now())+Math.random(),text,date,done:false});$('farm-task').value='';$('farm-filter').value='all';save();$('farm-task').focus();});
   $('farm-filter').addEventListener('change',render);render();
 });
 window.addEventListener('farm-language',render);
})();