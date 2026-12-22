'use strict';
const BASE='https://calc.domainepublic.net', ROOM='glo9m1jolj7l';
const HEADER=['record_type','id','date','title','place','type','status','notes','updated_at','deleted'];
const SEED_TS='2026-01-01T00:00:00.000Z', MINY=1900, MAXY=2200;
const MARKS=['star','beer','water','film','sweet','gym','book','pastry','run','people'];
const CATS=['mountain','city','exotic','place'];
const I18N={
ro:{album:'Albumul',intro:'Fiecare căsuță e o săptămână: zilele lucrătoare mic, weekendul mare.',showDays:'Arată zilele',week:'Săptămâna',weekS:'S',wishes:'Dorințe văzute',today:'Azi',allYear:'Tot anul',search:'Caută',hint:'Ați ajuns acolo? Bifează dorința. Creionul o modifică sau o șterge.',free:'liber',of:'din',and:'și',prevYear:'Anul anterior',nextYear:'Anul următor',prevWeek:'Săptămâna anterioară',nextWeek:'Săptămâna următoare',close:'Închide',save:'Salvează',delete:'Șterge',edit:'Modifică',addWish:'Adaugă o dorință',editWish:'Modifică dorința',event:'Ce facem / ce am făcut',place:'Loc',date:'Data',type:'Tip',status:'Stadiu',notes:'Notițe',also:'Ce am mai făcut în ziua asta',wish:'Dorința',category:'Categorie',ideas:'Idei:',other:'+ alt eveniment',export:'Descarcă CSV',syncNow:'Sincronizează acum',
daysS:['Lu','Ma','Mi','Jo','Vi','Sâ','Du'],months:['Ianuarie','Februarie','Martie','Aprilie','Mai','Iunie','Iulie','August','Septembrie','Octombrie','Noiembrie','Decembrie'],monthsS:['ian','feb','mar','apr','mai','iun','iul','aug','sep','oct','noi','dec'],
types:{event:'Eveniment',trip:'Călătorie',family:'Familie / prieteni',other:'Altele'},states:{planned:'Planificat',done:'Realizat',cancelled:'Anulat'},
marks:{star:'Zi specială',beer:'Bere',water:'Înot',film:'Film',sweet:'Dulce',gym:'Sală',book:'Citit',pastry:'Patiserie',run:'Alergat',people:'Prieteni'},
cats:{mountain:'Munte',city:'Orașe',exotic:'Vacanțe exotice',place:'Locuri anume'},
deleted:'Șters.',undo:'Anulează',missing:'Scrie ce faceți și alege data.',synced:'Sincronizat',syncing:'Se sincronizează…',pending:'Salvat local',offline:'Salvat local, EtherCalc indisponibil',blocked:'Foaia EtherCalc are alt format; nu o suprascriu',exported:'Fișierul CSV a fost descărcat.'},
en:{album:'Album',intro:'Each box is one week: weekdays small, the weekend large.',showDays:'Show days',week:'Week',weekS:'W',wishes:'Wishes seen',today:'Today',allYear:'The whole year',search:'Search',hint:'Been there? Tick the wish. The pencil edits or deletes it.',free:'free',of:'of',and:'and',prevYear:'Previous year',nextYear:'Next year',prevWeek:'Previous week',nextWeek:'Next week',close:'Close',save:'Save',delete:'Delete',edit:'Edit',addWish:'Add a wish',editWish:'Edit wish',event:'What we do / did',place:'Place',date:'Date',type:'Type',status:'Status',notes:'Notes',also:'Also on this day',wish:'Wish',category:'Category',ideas:'Ideas:',other:'+ another event',export:'Download CSV',syncNow:'Sync now',
daysS:['Mo','Tu','We','Th','Fr','Sa','Su'],months:['January','February','March','April','May','June','July','August','September','October','November','December'],monthsS:['jan','feb','mar','apr','may','jun','jul','aug','sep','oct','nov','dec'],
types:{event:'Event',trip:'Trip',family:'Family / friends',other:'Other'},states:{planned:'Planned',done:'Done',cancelled:'Cancelled'},
marks:{star:'Special day',beer:'Beer',water:'Swim',film:'Film',sweet:'Sweets',gym:'Gym',book:'Reading',pastry:'Pastry',run:'Running',people:'Friends'},
cats:{mountain:'Mountains',city:'Cities',exotic:'Exotic holidays',place:'Specific places'},
deleted:'Deleted.',undo:'Undo',missing:'Write what you are doing and pick a date.',synced:'Synced',syncing:'Syncing…',pending:'Saved locally',offline:'Saved locally, EtherCalc unavailable',blocked:'The EtherCalc sheet has another format; not overwriting it',exported:'CSV file downloaded.'}};

const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const store={get(k){try{return localStorage.getItem(k)}catch{return null}},set(k,v){try{localStorage.setItem(k,v)}catch(e){console.warn('storage',e)}}};
let showDays=store.get('wj-days')!=='0';
let lang=store.get('wj-lang')==='en'?'en':'ro';
let records=[], byDate=new Map(), marks=new Map(), dirty=false, blocked=false, busy=false, revision=0, saveTimer=null, retryTimer=null;
let year, sel='', editing=null, wishId=null, statusKey=['syncing','warn'];
const t=k=>I18N[lang][k]??k;
const uid=()=>globalThis.crypto?.randomUUID?.()||'r-'+Date.now()+'-'+Math.random().toString(36).slice(2);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fold=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
const words=s=>fold(s).split(/[^a-z0-9]+/).filter(Boolean);
const now=()=>new Date().toISOString();

/* ---------- Date: totul se calculează pe numărul zilei, fără probleme de fus orar ---------- */
const DAY=864e5, p2=n=>String(n).padStart(2,'0');
const toDay=iso=>{const[y,m,d]=iso.split('-').map(Number);return Math.round(Date.UTC(y,m-1,d)/DAY)};
const toISO=day=>new Date(day*DAY).toISOString().slice(0,10);
const weekOf=day=>Math.floor((day+3)/7), monday=w=>w*7-3;
const todayISO=()=>{const d=new Date();return d.getFullYear()+'-'+p2(d.getMonth()+1)+'-'+p2(d.getDate())};
const dow=iso=>((toDay(iso)+3)%7+7)%7;
const validDate=s=>/^\d{4}-\d\d-\d\d$/.test(s);

/* ---------- Date salvate ---------- */
function normalize(r){
  let d=String(r.date||'').trim(), m;
  if(/^\d{4,6}(\.\d+)?$/.test(d)&&+d>3000)d=toISO(Math.floor(+d)-25569);            // EtherCalc poate întoarce numărul de serie al datei
  else if((m=d.match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})/)))d=`${m[1]}-${p2(m[2])}-${p2(m[3])}`;
  else if((m=d.match(/^(\d{1,2})[- ]([a-z]{3})[a-z]*[- ](\d{4})$/i))){const i='janfebmaraprmayjunjulaugsepoctnovdec'.indexOf(m[2].toLowerCase())/3;d=Number.isInteger(i)&&i>=0?`${m[3]}-${p2(i+1)}-${p2(m[1])}`:''}   // sau 21-Nov-2026
  return {...r,date:validDate(d)?d:'',title:String(r.title??''),place:String(r.place??''),notes:String(r.notes??''),deleted:r.deleted===true||/^(true|1)$/i.test(String(r.deleted))};
}
const stamp=r=>Date.parse(r.updated_at)||0;
const known=r=>r&&r.id&&['event','wish','day'].includes(r.record_type)&&(r.record_type==='wish'||r.deleted||validDate(r.date));
function merge(a,b){const map=new Map();for(const r of[...a,...b]){const old=map.get(r.id);if(!old||stamp(r)>=stamp(old))map.set(r.id,r)}return[...map.values()]}
function seeds(){
  const mk=(record_type,id,o)=>({record_type,id,date:'',title:'',place:'',type:'',status:'',notes:'',updated_at:SEED_TS,deleted:false,...o}), n={};
  return[
    ...PAPER_EVENTS.map(([date,title,place,type,status='done',notes=''])=>{n[date]=(n[date]||0)+1;return mk('event',`foaie-${date}-${n[date]}`,{date,title,place,type,status,notes})}),
    ...Object.entries(PAPER_MARKS).map(([date,title])=>mk('day','day-'+date,{date,title})),
    ...PAPER_WISHES.map(([type,title,place,notes],i)=>mk('wish','foaie-dorinta-'+(i+1),{type,title,place,notes,status:'planned'}))];
}
/* Un rând de pe foaie dispare dacă evenimentul era deja trecut de mână în aplicație */
function dropDuplicates(){
  for(const s of records){
    if(s.record_type!=='event'||s.deleted||s.updated_at!==SEED_TS||!s.id.startsWith('foaie-'))continue;
    const w=words(s.title+' '+s.place);
    if(records.some(r=>r!==s&&r.record_type==='event'&&!r.deleted&&r.date===s.date&&!r.id.startsWith('foaie-')&&w.every(x=>words(r.title+' '+r.place).includes(x)))){s.deleted=true;s.updated_at=now();dirty=true}
  }
}
function index(){
  byDate=new Map();marks=new Map();
  for(const r of records){if(r.deleted)continue;
    if(r.record_type==='event'){if(!byDate.has(r.date))byDate.set(r.date,[]);byDate.get(r.date).push(r)}
    else if(r.record_type==='day')marks.set(r.date,new Set(r.title.split(' ').filter(Boolean)));}
}
function persist(){store.set('wj-events-v1',JSON.stringify(records));store.set('wj-dirty-v1',dirty?'1':'0')}
function restore(){
  try{const r=JSON.parse(store.get('wj-events-v1')||'[]');records=(Array.isArray(r)?r:[]).map(normalize).filter(known)}catch{records=[]}
  dirty=store.get('wj-dirty-v1')==='1';
  const before=records.length;records=merge(seeds(),records);if(records.length!==before)dirty=true;
  dropDuplicates();index();persist();
}
function mutate(list,undoable){
  list=[].concat(list);const prev=list.map(r=>records.find(x=>x.id===r.id)).filter(Boolean);
  const map=new Map(records.map(r=>[r.id,r]));for(const r of list)map.set(r.id,r);records=[...map.values()];
  dirty=true;revision++;index();persist();
  render();setStatus('pending','warn');if(!blocked)scheduleSync();
  if(undoable)toast(t('deleted'),()=>mutate(prev.map(r=>({...r,updated_at:now()}))));
}
const events=date=>byDate.get(date)||[];
const live=type=>records.filter(r=>r.record_type===type&&!r.deleted);

/* ---------- CSV + EtherCalc ---------- */
function parseCSV(src){src=String(src||'').replace(/^\uFEFF/,'');const rows=[];let row=[],cell='',q=false;for(let i=0;i<src.length;i++){const c=src[i];if(q){if(c==='"'&&src[i+1]==='"'){cell+='"';i++}else if(c==='"')q=false;else cell+=c}else if(c==='"')q=true;else if(c===','){row.push(cell);cell=''}else if(c==='\n'){row.push(cell.replace(/\r$/,''));rows.push(row);row=[];cell=''}else cell+=c}if(cell!==''||row.length){row.push(cell.replace(/\r$/,''));rows.push(row)}return rows.filter(r=>r.some(x=>x.trim()))}
const makeCSV=rows=>rows.map(r=>r.map(v=>{const s=String(v??'');return/[,"\r\n]/.test(s)?'"'+s.replace(/"/g,'""')+'"':s}).join(',')).join('\r\n')+'\r\n';
const serialize=arr=>makeCSV([HEADER,...arr.slice().sort((a,b)=>a.record_type.localeCompare(b.record_type)||a.date.localeCompare(b.date)||a.id.localeCompare(b.id)).map(r=>HEADER.map(k=>r[k]??''))]);
function decodeCSV(s){const rows=parseCSV(s);if(!rows.length)return{safe:true,data:[]};const head=rows[0].map(v=>v.trim().toLowerCase());if(!HEADER.every(h=>head.includes(h)))return{safe:false,data:[]};return{safe:true,data:rows.slice(1).map(row=>normalize(Object.fromEntries(HEADER.map(k=>[k,row[head.indexOf(k)]||''])))).filter(known)}}
async function request(url,options={}){const ctrl=new AbortController(),timer=setTimeout(()=>ctrl.abort(),15000);try{const res=await fetch(url,{...options,signal:ctrl.signal,cache:'no-store'});if(!res.ok)throw Error('HTTP '+res.status);return await res.text()}finally{clearTimeout(timer)}}
async function remoteRead(){let error;for(const url of[`${BASE}/_/${ROOM}/csv?ts=${Date.now()}`,`${BASE}/${ROOM}.csv?ts=${Date.now()}`]){try{return decodeCSV(await request(url))}catch(e){error=e}}throw error}
const same=(a,b)=>a.length===b.length&&JSON.stringify(a)===JSON.stringify(b);
function absorb(remote){const before=records;records=merge(remote,records).map(r=>({...r}));dropDuplicates();if(!same(before,records)){index();persist();render()}}
async function sync(manual=false){
  if(busy)return;busy=true;clearTimeout(retryTimer);if(manual||dirty)setStatus('syncing','warn');
  try{
    const remote=await remoteRead();
    if(!remote.safe){blocked=true;setStatus('blocked','bad');return}
    blocked=false;absorb(remote.data);
    const rm=new Map(remote.data.map(r=>[r.id,r]));
    if(records.some(r=>!rm.has(r.id)||stamp(rm.get(r.id))<stamp(r))){
      dirty=true;const rev=revision,snap=records.map(r=>({...r}));
      await request(`${BASE}/_/${ROOM}`,{method:'PUT',headers:{'Content-Type':'text/csv;charset=UTF-8'},body:serialize(snap)});
      const check=await remoteRead(),cm=new Map(check.data.map(r=>[r.id,r]));
      const missing=snap.filter(r=>!cm.has(r.id)||stamp(cm.get(r.id))<stamp(r));
      if(!check.safe||missing.length)throw Error('unconfirmed: '+missing.length);
      absorb(check.data);dirty=revision!==rev;
    }else dirty=false;
    persist();setStatus(dirty?'pending':'synced',dirty?'warn':'ok');if(manual)toast(t('synced'));if(dirty)scheduleSync();
  }catch(e){console.warn('EtherCalc sync',e);setStatus('offline','bad');if(manual)toast(t('offline'))}
  finally{busy=false}
}
function scheduleSync(){clearTimeout(saveTimer);saveTimer=setTimeout(()=>busy?scheduleSync():sync(),1200)}
function setStatus(k,kind){statusKey=[k,kind];$('#syncStatus').textContent=t(k);$('#syncBtn').className=kind;$('#syncBtn').title=t('syncNow')}

const ICON={
beer:'<path d="M5 9h10v11H5zM15 11h3v6h-3M8.500 12v5M11.500 12v5M5 9c-1-3 2-5 4-4 2-2 6-1 6 4"/>',
water:'<path d="M2 17c3 0 3-2 6-2s3 2 6 2 3-2 7-2M2 21c3 0 3-2 6-2s3 2 6 2 3-2 7-2M4 13C5 6 12 3 18 7c-4 0-6 2-5 6"/>',
film:'<rect x="3" y="10" width="12" height="9"/><path d="M15 13l6-3v9l-6-3"/><circle cx="6" cy="6.500" r="2.800"/><circle cx="12" cy="6.500" r="2.800"/>',
sweet:'<circle cx="12" cy="12" r="8.500"/><circle cx="12" cy="12" r="3"/>',
gym:'<path d="M3 9v6M6.500 6v12M17.500 6v12M21 9v6M6.500 12h11"/>',
book:'<path d="M12 6C9 4 6 4 3 5v13c3-1 6-1 9 1 3-2 6-2 9-1V5c-3-1-6-1-9 1zM12 6v13"/>',
pastry:'<path d="M4 18C1 11 6 4 13 4c5 0 8 3 8 6-5-2-9 0-10 5 0 4-5 5-7 3zM7 7l5 5M14 4v5M3 13l7 2"/>',
run:'<circle cx="15" cy="4" r="2"/><path d="M13 8l-4 6 4 2v5M9 14l-2 4H3M13 8H8l-2 3M13 8l2 4h4"/>',
people:'<circle cx="8" cy="8" r="3"/><circle cx="16.500" cy="8" r="3"/><path d="M2 20c0-5 3-7 6-7s6 2 6 7M15 13.500c4-1 7 2 7 6.500"/>',
star:'<path d="M12 3l2.700 5.900 6.300.700-4.700 4.300 1.300 6.300-5.600-3.200-5.600 3.200 1.300-6.300L3 9.600l6.300-.700z"/>'};
const svg=k=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.800" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICON[k]}</svg>`;

/* ---------- Tabelul anului: fiecare lună o coloană, fiecare weekend o căsuță cu toată săptămâna lui ---------- */
const week=sat=>Array.from({length:7},(_,i)=>toISO(sat-5+i));           // luni … duminică
const satOf=iso=>toDay(iso)-dow(iso)+5;
function summary(sat){
  const ev=week(sat).flatMap(events).filter(e=>e.status!=='cancelled').sort((a,b)=>(a.type==='other')-(b.type==='other')),seen=new Set(),out=[];
  const add=x=>{x=x.trim();const k=fold(x);if(x&&!seen.has(k)){seen.add(k);out.push(x)}};
  for(const e of ev){e.title.split(/,|\s\/\s/).forEach(add);if(e.place&&!words(e.place).every(w=>words(e.title).includes(w)))add(e.place)}
  return out.join(', ');
}
const isoWeek=sat=>{const thu=new Date((sat-2)*DAY);return 1+Math.floor((+thu-Date.UTC(thu.getUTCFullYear(),0,1))/DAY/7)};
const spanShort=sat=>{const a=toISO(sat-5),b=toISO(sat+1),one=a.slice(5,7)===b.slice(5,7),f=x=>+x.slice(8)+(one?'':'.'+x.slice(5,7));return f(a)+'–'+f(b)};
const spanLong=sat=>{const a=toISO(sat-5),b=toISO(sat+1),m=x=>t('months')[+x.slice(5,7)-1].toLowerCase();return `${+a.slice(8)}${a.slice(5,7)===b.slice(5,7)?'–':` ${m(a)} – `}${+b.slice(8)} ${m(b)} ${b.slice(0,4)}`};
/* Zi cu zi: cifrele săptămânii sus, apoi ce s-a făcut; luni–vineri mic, sâmbătă și duminică mare */
function dayParts(iso){const out=[],seen=new Set(),add=x=>{x=x.trim();const k=fold(x);if(x&&!seen.has(k)){seen.add(k);out.push(x)}};
  for(const e of events(iso)){if(e.status==='cancelled')continue;e.title.split(/,|\s\/\s/).forEach(add);if(e.place&&!words(e.place).every(w=>words(e.title).includes(w)))add(e.place)}return out}
function daysHTML(sat,days){
  const td=todayISO(),parts=days.map(dayParts),strip=days.map((d,i)=>`<i class="${i>4?'we ':''}${parts[i].length?'on ':''}${marks.get(d)?.has('star')?'star ':''}${d===td?'td':''}"><s>${+d.slice(8)}</s><u>${t('daysS')[i][0]}</u></i>`).join('');
  const groups=[];parts.forEach((p,i)=>{if(!p.length)return;const g=groups.at(-1);
    if(g&&g.to===i-1&&i!==5&&(i<5?fold(g.p[0])===fold(p[0]):fold(g.p.join())===fold(p.join()))){g.to=i;p.forEach(x=>{if(!g.p.some(y=>fold(y)===fold(x)))g.p.push(x)})}else groups.push({from:i,to:i,p:[...p]})});
  const D=t('daysS'),line=(c,from,to,text)=>`<span class="${c}"><b>${D[from]}${to>from?'–'+D[to]:''}</b> ${esc(text)}</span>`;
  let h=groups.map(g=>line(g.from>4?'big':'small',g.from,g.to,g.p.join(', '))).join('');
  if(!parts[5].length&&!parts[6].length)h+=line('big none',5,6,t('free'));
  return `<em><b>${t('weekS')}${isoWeek(sat)}</b> <u class="span">${spanShort(sat)}</u></em><div class="strip">${strip}</div>${h}`;
}
function renderYear(){
  const td=todayISO(),next=satOf(td),q=fold($('#search').value.trim());
  $('#yearTitle').textContent=`${t('album')} ${year}`;
  $('#year').innerHTML=Array.from({length:12},(_,m)=>{
    const pre=`${year}-${p2(m+1)}`;let s=satOf(pre+'-01'),h='';if(!toISO(s).startsWith(pre))s+=7;
    for(;toISO(s).startsWith(pre);s+=7){
      const text=summary(s),days=week(s),star=days.some(d=>marks.get(d)?.has('star')),all=days.flatMap(events),match=!q||all.some(e=>fold([e.title,e.place,e.notes].join(' ')).includes(q));
      const inner=showDays?daysHTML(s,days):`<em><b>${t('weekS')}${isoWeek(s)}</b> <u>${spanShort(s)}</u></em><span>${star?'<i class="st">★</i> ':''}${esc(text||t('free'))}</span>`;
      h+=`<button class="w${text?'':' free'}${s===next?' next':''}${match?'':' dim'}" data-sat="${s}" title="${esc(text)}">${inner}</button>`;
    }
    return `<div class="m${td.startsWith(pre)?' now':''}"><h3>${t('monthsS')[m]}</h3>${h}</div>`}).join('');
}

/* ---------- Dorințele: tabel pe categorii ---------- */
function renderWishes(){
  const all=live('wish').sort((x,y)=>x.title.localeCompare(y.title,lang)),seen=a=>a.filter(r=>r.status==='done').length;
  $('#wishTitle').textContent=`${t('wishes')}, ${seen(all)} ${t('of')} ${all.length}`;
  $('#wishes').innerHTML=CATS.map(c=>{const a=all.filter(r=>r.type===c);
    return `<div><h3>${esc(t('cats')[c])}, ${seen(a)} ${t('of')} ${a.length}</h3>${a.map(r=>`<div class="wish${r.status==='done'?' done':''}"><button class="tick" data-wish="${esc(r.id)}" aria-pressed="${r.status==='done'}" title="${esc([r.title,r.place,r.notes].filter(Boolean).join('\n'))}"><i></i><span>${esc(r.title)}</span></button><button class="edit" data-edit="${esc(r.id)}" aria-label="${esc(t('edit')+': '+r.title)}" title="${esc(t('edit'))}">✎</button></div>`).join('')}<button class="plus" data-add="${c}">+ ${esc(t('addWish'))}</button></div>`}).join('');
}
function render(){
  const a=document.activeElement,k=a&&['data-sat','data-wish','data-edit','data-add'].find(x=>a.hasAttribute?.(x)),v=k&&a.getAttribute(k);
  renderYear();renderWishes();if($('#weekDialog').open)paintWeek();
  if(k)$(`[${k}="${CSS.escape(v)}"]`)?.focus({preventScroll:true});
}

/* ---------- Fereastra weekendului ---------- */
const options=(o,v)=>Object.entries(o).map(([k,l])=>`<option value="${k}"${k===v?' selected':''}>${esc(l)}</option>`).join('');
const blank=(date,title='')=>({record_type:'event',id:uid(),date,title,place:'',type:'event',status:date>todayISO()?'planned':'done',notes:'',updated_at:now(),deleted:false});
function paintWeek(){
  $('#weekTitle').textContent=`${t('week')} ${isoWeek(satOf(sel))}, ${spanLong(satOf(sel))}`;
  $('#days').innerHTML=week(satOf(sel)).map((d,i)=>`<button type="button" data-day="${d}" class="${events(d).length?'has':''}" aria-pressed="${d===sel}">${t('daysS')[i]}<b>${+d.slice(8)}</b></button>`).join('');
  const ev=events(sel);$('#chips').hidden=!ev.length;
  $('#chips').innerHTML=ev.map(e=>`<button type="button" data-ev="${esc(e.id)}" class="${esc(e.status)}" aria-pressed="${e.id===editing}">${esc(e.title)}</button>`).join('')+`<button type="button" data-ev="" aria-pressed="${!editing}">${esc(t('other'))}</button>`;
  const m=marks.get(sel);$('#marks').innerHTML=MARKS.map(k=>`<button type="button" data-mark="${k}" aria-pressed="${!!m?.has(k)}">${svg(k)}${esc(t('marks')[k])}</button>`).join('');
}
function openDay(date,id){
  sel=date;const ev=events(date),e=id===''?null:ev.find(x=>x.id===id)||ev.find(x=>x.status!=='cancelled')||ev[0]||null,r=e||blank(date);editing=e?.id||null;
  $('#fTitle').value=r.title;$('#fPlace').value=r.place;$('#fDate').value=r.date;$('#fNotes').value=r.notes;$('#fType').innerHTML=options(t('types'),r.type);$('#fState').innerHTML=options(t('states'),r.status);$('#delEvent').hidden=!e;
  $('#places').innerHTML=[...new Set(live('event').map(x=>x.place).filter(Boolean))].sort().map(p=>`<option value="${esc(p)}">`).join('');
  paintWeek();const d=$('#weekDialog');if(!d.open){d.showModal();if(matchMedia('(hover:hover)').matches)$('#fTitle').focus()}
}
/* Salvează singur ce ai scris când schimbi ziua, săptămâna sau închizi */
function commit(strict){
  const title=$('#fTitle').value.trim(),date=$('#fDate').value,old=records.find(r=>r.id===editing&&!r.deleted);
  const v={title,date,place:$('#fPlace').value.trim(),type:$('#fType').value,status:$('#fState').value,notes:$('#fNotes').value.trim()};
  if(!title||!validDate(date)){if(strict&&(old||v.place||v.notes)){toast(t('missing'));return false}return true}
  if(old&&Object.keys(v).every(k=>old[k]===v[k]))return true;
  const r={...(old||blank(date)),...v,updated_at:now()};editing=r.id;mutate(r);return true;
}
function toggleMark(k){const s=new Set(marks.get(sel)||[]);s.has(k)?s.delete(k):s.add(k);mutate({record_type:'day',id:'day-'+sel,date:sel,title:[...s].join(' '),place:'',type:'',status:'',notes:'',updated_at:now(),deleted:false});$(`[data-mark="${k}"]`).focus()}
const remove=r=>{if(r)mutate({...r,deleted:true,updated_at:now()},true)};

/* ---------- Fereastra dorinței ---------- */
function paintIdeas(){const have=new Set(live('wish').map(r=>fold(r.title))),k=$('#wType').value,a=wishId?[]:WISH_IDEAS[k].map((x,i)=>[x,i]).filter(([x])=>!have.has(fold(x[0])));$('#ideas').hidden=!a.length;$('#ideas').innerHTML=`<p>${t('ideas')}</p>`+a.map(([x,i])=>`<button type="button" data-idea="${i}">${esc(x[0])}</button>`).join('')}
function openWish(id,type){const r=records.find(x=>x.id===id)||{title:'',place:'',notes:'',type};wishId=id||null;$('#wishDialogTitle').textContent=t(id?'editWish':'addWish');$('#wTitle').value=r.title;$('#wPlace').value=r.place;$('#wNotes').value=r.notes;$('#wType').innerHTML=options(t('cats'),r.type);$('#delWish').hidden=!id;paintIdeas();$('#wishDialog').showModal();if(matchMedia('(hover:hover)').matches)$('#wTitle').focus()}
function saveWish(e){e.preventDefault();const title=$('#wTitle').value.trim();if(!title)return;const old=records.find(r=>r.id===wishId);
  $('#wishDialog').close();mutate({record_type:'wish',id:old?.id||uid(),date:old?.date||'',title,place:$('#wPlace').value.trim(),type:$('#wType').value,status:old?.status||'planned',notes:$('#wNotes').value.trim(),updated_at:now(),deleted:false})}

/* ---------- Cadru ---------- */
let toastTimer;function toast(msg,undo){const el=$('#toast');el.textContent=msg;if(undo){const b=document.createElement('button');b.type='button';b.textContent=t('undo');b.onclick=()=>{undo();el.className=''};el.append(b)}
  ($('dialog[open]')||document.body).append(el);el.className='show';clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.className='',undo?7000:3500)}
function setYear(y){if(y<MINY||y>MAXY)return;year=y;renderYear()}
function goToday(){$('#search').value='';setYear(+toISO(satOf(todayISO())).slice(0,4));const c=$(`[data-sat="${satOf(todayISO())}"]`);if(!c)return;const m=c.closest('.m'),b=m.getBoundingClientRect();if(b.top<0||b.bottom>innerHeight)m.scrollIntoView({block:'center'});c.focus({preventScroll:true})}
function applyLang(){$('#daysBtn').setAttribute('aria-pressed',showDays);document.documentElement.lang=lang;$$('[data-i]').forEach(e=>e.textContent=t(e.dataset.i));$('#search').placeholder=t('search');$('#search').setAttribute('aria-label',t('search'));$('#langBtn').textContent=lang==='ro'?'English':'Română';
  for(const k of['prevYear','nextYear','prevWeek','nextWeek'])$('#'+k).setAttribute('aria-label',t(k));$$('[data-close]').forEach(b=>b.setAttribute('aria-label',t('close')));setStatus(...statusKey)}
function downloadCSV(){const url=URL.createObjectURL(new Blob(['\uFEFF'+serialize(records)],{type:'text/csv;charset=utf-8'})),a=document.createElement('a');a.href=url;a.download=`weekend-journal-${todayISO()}.csv`;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),2000);toast(t('exported'))}
function wire(){
  $('#prevYear').onclick=()=>setYear(year-1);$('#nextYear').onclick=()=>setYear(year+1);$('#todayBtn').onclick=goToday;$('#search').oninput=renderYear;
  $('#year').onclick=e=>{const w=e.target.closest('[data-sat]');if(!w)return;const s=+w.dataset.sat,d=week(s);openDay([d[5],d[6],...d.slice(0,5)].find(x=>events(x).some(v=>v.status!=='cancelled'))||d[5])};
  $('#wishes').onclick=e=>{const w=e.target.closest('[data-wish]'),ed=e.target.closest('[data-edit]'),ad=e.target.closest('[data-add]');
    if(ed)openWish(ed.dataset.edit);else if(ad)openWish(null,ad.dataset.add);else if(w){const r=records.find(x=>x.id===w.dataset.wish),done=r.status!=='done';mutate({...r,status:done?'done':'planned',updated_at:now()})}};
  const wd=$('#weekDialog');
  $('#weekForm').onsubmit=e=>{e.preventDefault();const d=$('#fDate').value;if(!$('#fTitle').value.trim()&&!editing&&!$('#fPlace').value.trim()&&!$('#fNotes').value.trim())return wd.close();if(!commit(true))return;wd.close();const y=+toISO(satOf(d)).slice(0,4);if(y!==year)setYear(y)};
  wd.onclick=e=>{const c=s=>e.target.closest(s);if(e.target===wd||c('[data-close]')){if(commit(true))wd.close();return}
    const day=c('[data-day]'),ev=c('[data-ev]'),mk=c('[data-mark]');
    if(mk)toggleMark(mk.dataset.mark);else if(day){if(commit(true))openDay(day.dataset.day)}else if(ev){if(commit(true))openDay(sel,ev.dataset.ev)}};
  wd.addEventListener('cancel',e=>{if(!commit(true))e.preventDefault()});
  const shift=n=>{if(!commit(true))return;const s=satOf(sel)+n*7,y=+toISO(s).slice(0,4);if(y<MINY||y>MAXY)return;if(y!==year)setYear(y);openDay(toISO(s))};
  $('#prevWeek').onclick=()=>shift(-1);$('#nextWeek').onclick=()=>shift(1);
  $('#delEvent').onclick=()=>{const r=records.find(x=>x.id===editing);editing=null;wd.close();remove(r)};
  const wi=$('#wishDialog');$('#wishForm').onsubmit=saveWish;$('#wType').onchange=paintIdeas;$('#delWish').onclick=()=>{wi.close();remove(records.find(r=>r.id===wishId))};
  wi.onclick=e=>{if(e.target===wi||e.target.closest('[data-close]'))return wi.close();const i=e.target.closest('[data-idea]');if(i){const x=WISH_IDEAS[$('#wType').value][i.dataset.idea];$('#wTitle').value=x[0];$('#wPlace').value=x[1]}};
  $('#daysBtn').onclick=()=>{showDays=!showDays;store.set('wj-days',showDays?'1':'0');applyLang();renderYear()};$('#syncBtn').onclick=()=>sync(true);$('#exportBtn').onclick=downloadCSV;$('#langBtn').onclick=()=>{lang=lang==='ro'?'en':'ro';store.set('wj-lang',lang);applyLang();render()};
  let day=todayISO();const tick=()=>{if(document.hidden)return;if(day!==todayISO()){day=todayISO();render()}sync()};
  addEventListener('online',()=>sync());document.addEventListener('visibilitychange',tick);setInterval(tick,60000);
}
restore();year=+toISO(satOf(todayISO())).slice(0,4);applyLang();wire();render();goToday();document.activeElement?.blur();sync();
