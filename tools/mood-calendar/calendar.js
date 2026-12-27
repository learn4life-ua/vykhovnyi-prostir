(function () {
'use strict';
const START='2026-12-24', END='2027-12-31', UNIT=86400000;
const DATA=window.MOOD_CARDS_DATA;
const revisedArt=new Set(["f24","ua_extra_lantern","d20270226","d20270503","d20270509","d20270518","d20270624","d20270628","d20270810","d20270930","d20271231"]);
// Vertical position of the new artwork in wide previews and PNG cards (0 = top, 1 = bottom).
const artPosition={
 winter_nature:0.2,d20270122:0.5,
 ua_spring_ceramic:0.5,ua_spring_rain:0.5,ua_spring_cottage:0.5,ua_spring_snowdrops:0.5,spring_rest:0.08,
 ua_spring_orchard:0.5,ua_spring_lilac:0.5,d20270420:0.6,d20270421:0.12,d20270513:0.5,
 ua_summer_mallows:0.66,summer_reflect:0.7,summer_nature:0.55,d20270625:0.5,
 d20270701:0.5,d20270706:0.34,ua_summer_cycling:0.7,d20270715:0.5,d20270824:0.05,d20270827:0.62,
 d20270901:0.5,ua_autumn_apples:0.1,ua_autumn_rain:0.5,ua_autumn_reading:0.4,
 ua_autumn_friends:0.5,ua_autumn_pond:0.5,autumn_people:0.2,ua_autumn_tea:0.48,
 ua_autumn_harvest:0.4,ua_autumn_embroidery:0.4,autumn_nature:0.27,
 d20271003:0.1,d20271117:0.22,d20271121:0.5,d20271128:0.74,
 d20271203:0.55,d20271210:0.5,d20271214:0.17,d20271217:0.5,d20271224:0.32,d20271225:0.3
};
const params=new URLSearchParams(location.search);
const embed=params.get('embed')==='1';
const fullEmbed=params.get('embed')==='full';
const link='https://learn4life-ua.github.io/vykhovnyi-prostir/tools/mood-calendar/';
const $=id=>document.getElementById(id);
const months=['Січень','Лютий','Березень','Квітень','Травень','Червень','Липень','Серпень','Вересень','Жовтень','Листопад','Грудень'];
const gen=['січня','лютого','березня','квітня','травня','червня','липня','серпня','вересня','жовтня','листопада','грудня'];
const weekdays=['неділя','понеділок','вівторок','середа','четвер','п’ятниця','субота'], wd=['Пн','Вт','Ср','Чт','Пт','Сб','Нд'];
const palettes={
 festive:{accent:'#9b4b2a',g1:'#9e6441',g2:'#b1835b',g3:'#7c8990'},
 winter:{accent:'#2b5e73',g1:'#355c70',g2:'#5f8799',g3:'#8fa4ad'},
 gold:{accent:'#9a6324',g1:'#8e6234',g2:'#b89056',g3:'#7a848a'},
 spring:{accent:'#2c6e49',g1:'#3d7456',g2:'#759e83',g3:'#9ab0a2'},
 summer:{accent:'#9b4b20',g1:'#a86b32',g2:'#cf9b5a',g3:'#859c93'},
 autumn:{accent:'#96472c',g1:'#8c4e38',g2:'#b87a54',g3:'#7b8082'}
};
const parse=iso=>new Date(iso+'T00:00:00Z');
const isoDate=d=>d.toISOString().slice(0,10);
const addDays=(iso,n)=>isoDate(new Date(parse(iso).getTime()+n*UNIT));
const pad=n=>String(n).padStart(2,'0');
const toISO=(y,m,d)=>`${y}-${pad(m+1)}-${pad(d)}`;
function validISO(s){return typeof s==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(s)&&Number.isFinite(parse(s).getTime())&&isoDate(parse(s))===s;}
const inRange=s=>validISO(s)&&s>=START&&s<=END;
const clamp=s=>s<START?START:s>END?END:s;
const escape=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function getKyivTodayISO(){
 const formatter=new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Kyiv',year:'numeric',month:'2-digit',day:'2-digit'});
 const parts=Object.fromEntries(formatter.formatToParts(new Date()).map(p=>[p.type,p.value]));
 return `${parts.year}-${parts.month}-${parts.day}`;
}
function season(y,m){return y===2026?['святковий старт','festive'] : m===11||m<2?['зима','winter']:m<5?['весна','spring']:m<8?['літо','summer']:['осінь','autumn'];}
function getCard(iso){
 const d=parse(iso),m=d.getUTCMonth(),y=d.getUTCFullYear(),card=DATA[iso];
 if(!card||!/^[-a-zA-Z0-9_]+$/.test(card.art))throw Error('Неповна картка: '+iso);
 const focusY=artPosition[card.art];
 const version=focusY!==undefined?'?v=20261227-art':card.art==='d20271231'?'?v=20261223-5':revisedArt.has(card.art)?'?v=20261223-4':'';
 return {...card,iso,day:d.getUTCDate(),year:y,month:gen[m],weekday:weekdays[d.getUTCDay()],image:'art/'+card.art+'.webp'+version,focusY:focusY??0.5,palette:palettes[card.palette]||palettes[season(y,m)[1]]};
}
const formatterDate=iso=>{const d=parse(iso);return d.getUTCDate()+' '+gen[d.getUTCMonth()]+' '+d.getUTCFullYear();};
const preview=params.get('preview');
const isPreview=inRange(preview);
const linkedDay=params.get('date');
const hasLinkedDay=!isPreview&&inRange(linkedDay);
const monthIds=[...new Set(Object.keys(DATA||{}).map(iso=>iso.slice(0,7)))].sort();
const monthSelect=$('monthSelect');
const card=document.querySelector('.calendar');
const state={realISO:getKyivTodayISO(),todayISO:'',lastISO:'',currentISO:START,viewMonth:'',followToday:!hasLinkedDay,busy:false,saving:false};
state.todayISO=isPreview?preview:state.realISO;
state.lastISO=clamp(state.todayISO);
state.currentISO=hasLinkedDay?linkedDay:state.lastISO;
function realOpen(iso){return inRange(iso);}
function setView(iso){state.viewMonth=iso.slice(0,7);}
function changeMonth(id){
 if(state.busy||!monthIds.includes(id))return;
 state.viewMonth=id;renderGrid();
}
function updateAddress(){
 if(embed||fullEmbed||!window.history?.replaceState)return;
 const url=new URL(location.href);
 url.searchParams.delete(isPreview?'date':'preview');
 if(isPreview)url.searchParams.set('preview',state.currentISO);
 else if(state.followToday)url.searchParams.delete('date');
 else url.searchParams.set('date',state.currentISO);
 // A restricted frame must still allow card navigation.
 try{window.history.replaceState(window.history.state,'',url);}catch{}
}
function renderLeaf(el,iso){
 const c=getCard(iso);
 el.style.setProperty('--accent',c.palette.accent);el.style.setProperty('--grad-1',c.palette.g1);el.style.setProperty('--grad-2',c.palette.g2);el.style.setProperty('--grad-3',c.palette.g3);
 const safe=escape,mark='<span class="mark" aria-hidden="true"><i></i><i></i><i></i><i></i></span>';
 const counter=c.year===2026?'Святкова картка '+(c.day-23)+' із 8':'День '+(Math.round((parse(c.iso)-parse('2027-01-01'))/UNIT)+1)+' із 365';
 el.innerHTML=`<div class="art"><img src="${safe(c.image)}" style="object-position:50% ${c.focusY*100}%" alt="" loading="lazy" decoding="async" width="640" height="450"></div>
 <div class="page-lower"><div class="glass"><div class="row"><div class="date"><span class="day">${c.day}</span><span class="month">${safe(c.month)}</span><span class="weekday">${safe(c.weekday)} · ${c.year}</span></div><p class="quote">${safe(c.quote)}</p></div><div class="little"><b>${safe(c.actionLabel||'Маленька радість дня')}</b><span>${safe(c.action)}</span></div><div class="footbrand"><span class="footbrand-left">${mark}<span>Цифровий виховний простір</span></span><span class="card-badge">${safe(c.badge||counter)}</span></div></div></div>`;
 const img=el.querySelector('img');img?.addEventListener('error',()=>{img.hidden=true;},{once:true});
}
function renderControls(){
 const before=state.todayISO<START;
 $('prevBtn').disabled=state.busy||state.currentISO<=START;
 const hasNext=realOpen(addDays(state.currentISO,1));
 $('nextBtn').disabled=state.busy||!hasNext;
 $('tearBtn').disabled=state.busy||!hasNext;
 $('tearBtn').textContent=hasNext?'Відірвати аркуш ↘':'Останній аркуш';
 $('todayBtn').hidden=state.currentISO===state.lastISO;
 $('todayBtn').textContent=isPreview?'До початкової дати':before?'До першої картки':state.todayISO>END?'До останньої картки':'Повернутися до сьогодні';
 $('todayBtn').disabled=state.busy;
 $('copy').disabled=state.busy;$('download').disabled=state.busy||state.saving;
 monthSelect.disabled=state.busy;
 if(state.busy){
  $('prevMonthBtn').disabled=$('nextMonthBtn').disabled=true;
  closeSaveOptions();
 }
}
function renderGrid(){
 const first=parse(state.viewMonth+'-01'),y=first.getUTCFullYear(),m=first.getUTCMonth();
 monthSelect.value=state.viewMonth;
 $('seasonTag').textContent=season(y,m)[0];
 $('prevMonthBtn').disabled=state.viewMonth===monthIds[0];
 $('nextMonthBtn').disabled=state.viewMonth===monthIds[monthIds.length-1];
 let markup=wd.map(w=>'<span class="w" aria-hidden="true">'+w+'</span>').join('');
 const offset=(new Date(Date.UTC(y,m,1)).getUTCDay()+6)%7,total=new Date(Date.UTC(y,m+1,0)).getUTCDate();
 markup+='<span class="blank" aria-hidden="true"></span>'.repeat(offset);
 for(let day=1;day<=total;day++){
  const iso=toISO(y,m,day),opened=realOpen(iso),selected=iso===state.currentISO,actual=!isPreview&&iso===state.todayISO;
  const label=escape(formatterDate(iso)+(!opened?', поза календарем':''));
  if(opened)markup+='<button type="button" data-iso="'+iso+'" aria-label="'+label+'" aria-pressed="'+selected+'" '+(actual?'aria-current="date" ':'')+'class="'+[selected?'current':'unlocked',actual?'is-today':''].filter(Boolean).join(' ')+'">'+day+'</button>';
  else markup+='<span class="locked" title="'+label+'">'+day+'</span>';
 }
 $('grid').innerHTML=markup;
 $('grid').querySelectorAll('button[data-iso]').forEach(btn=>btn.addEventListener('click',()=>navigate(btn.dataset.iso,false,'grid')));
}
function renderAll(){
 renderLeaf($('leafCurrent'),state.currentISO);
 $('manualCopy').hidden=true;
 if(isPreview){
  $('previewNote').textContent='Демо-перегляд: '+formatterDate(state.currentISO);
 }
 if(embed)$('fullLink').href='./?'+(isPreview?'preview':'date')+'='+state.currentISO;
 renderControls();renderGrid();
}
function revealSelection(source,reduce){
 if(!source)return;
 // When the controls sit below the card, the day picker is further down the page.
 if(card.contains($('prevBtn'))){
  card.scrollIntoView({block:'start',behavior:reduce?'instant':'smooth'});
 }else if(source==='grid'){
  $('grid').querySelector('button[aria-pressed="true"]')?.focus({preventScroll:true});
 }
}
function navigate(iso,tear=false,source=''){
 if(embed||state.busy||!realOpen(iso))return;
 const current=$('leafCurrent'),under=$('leafUnder'),didTear=tear&&iso===addDays(state.currentISO,1);
 const reduce=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
 if(iso===state.currentISO){revealSelection(source,reduce);return;}
 state.busy=true;
 state.followToday=iso===state.lastISO;
 state.currentISO=iso;setView(iso);renderControls();
 function done(){
  current.classList.remove('tearing','switching');under.classList.remove('visible');under.innerHTML='';
  state.busy=false;renderAll();$('status').textContent='';refresh();
  updateAddress();revealSelection(source,reduce);
 }
 if(didTear&&!reduce){
  renderLeaf(under,iso);const nextImage=under.querySelector('img');
  const startTear=()=>{under.classList.add('visible');current.classList.add('tearing');setTimeout(done,560);};
  // Load only the requested next illustration now. On a slow connection the
  // gesture still continues promptly, instead of waiting indefinitely for art.
  if(nextImage&&typeof nextImage.decode==='function'){
   nextImage.loading='eager';Promise.race([nextImage.decode().catch(()=>{}),new Promise(resolve=>setTimeout(resolve,400))]).then(startTear);
  }else startTear();
 }else if(!reduce){current.classList.add('switching');setTimeout(done,90);}
 else done();
}
function refresh(){
 if(isPreview||state.busy)return;
 const now=getKyivTodayISO();if(now===state.realISO)return;
 state.realISO=state.todayISO=now;state.lastISO=clamp(now);

 if(state.followToday||!realOpen(state.currentISO)){state.currentISO=state.lastISO;setView(state.currentISO);}
 renderAll();
}
function notify(message){$('status').textContent=message;}
function shareText(){
 const c=getCard(state.currentISO);
 return 'Календар теплих моментів 2027 · '+formatterDate(c.iso)+'\n'+c.quote+'\n'+(c.actionLabel||'Маленька радість дня')+': '+c.action+'\n'+link+'?date='+c.iso;
}
async function copy(){
 const day=state.currentISO,text=shareText(),field=$('manualCopy');
 let copied=false;
 try{await navigator.clipboard.writeText(text);copied=true;}
 catch{
  if(day!==state.currentISO)return;
  field.value=text;field.hidden=false;field.focus({preventScroll:true});field.select();
  try{copied=document.execCommand('copy');}catch{}
  if(copied)$('copy').focus({preventScroll:true});
 }
 if(day!==state.currentISO)return;
 field.hidden=copied;
 notify(copied?'Текст і посилання скопійовано!':'Скопіюй виділений текст і посилання вручну.');
}
function wrap(ctx,text,max){
 const lines=[];let row='';for(const word of text.split(/\s+/)){const tmp=row?row+' '+word:word;if(row&&ctx.measureText(tmp).width>max){lines.push(row);row=word;}else row=tmp;}if(row)lines.push(row);return lines;
}
let exportFont='Arial, sans-serif';
function fit(ctx,text,max,size,rows,weight=700){let lines;do{ctx.font=weight+' '+size+'px '+exportFont;lines=wrap(ctx,text,max);if(lines.length<=rows||size<=24)break;size-=2;}while(true);return {size,lines};}
function drawCover(ctx,img,x,y,w,h,focusY=0.5){
 const ratio=Math.max(w/img.naturalWidth,h/img.naturalHeight),sw=w/ratio,sh=h/ratio;
 ctx.drawImage(img,(img.naturalWidth-sw)/2,(img.naturalHeight-sh)*focusY,sw,sh,x,y,w,h);
}
function image(src){return new Promise((resolve,reject)=>{const img=new Image();img.onload=()=>resolve(img);img.onerror=reject;img.src=src;});}
function closeSaveOptions(){
 $('saveOptions').hidden=true;$('download').setAttribute('aria-expanded','false');
}
function toggleSaveOptions(){
 if(state.busy||state.saving)return;
 const open=$('saveOptions').hidden;
 $('saveOptions').hidden=!open;$('download').setAttribute('aria-expanded',String(open));
 if(open)$('saveCard').focus();
}
function exportText(ctx,weight,size){ctx.font=weight+' '+size+'px '+exportFont;}
function fillRounded(ctx,x,y,w,h,r,color){
 ctx.fillStyle=color;ctx.beginPath();
 if(typeof ctx.roundRect==='function'){ctx.roundRect(x,y,w,h,r);ctx.fill();}else ctx.fillRect(x,y,w,h);
}
function cardBackground(ctx,c,w,h,y=0){
 const g=ctx.createLinearGradient(0,y,w,y+h);g.addColorStop(0,c.palette.g1);g.addColorStop(.58,c.palette.g2);g.addColorStop(1,c.palette.g3);return g;
}
function drawCard(ctx,c,artwork,previewMode){
 ctx.fillStyle='#203740';ctx.fillRect(0,0,1080,1350);
 ctx.textAlign='center';ctx.fillStyle='#f6f9f8';exportText(ctx,700,25);ctx.fillText('Календар теплих моментів • '+c.year,540,46);ctx.textAlign='left';
 drawCover(ctx,artwork,0,72,1080,600,c.focusY);
 ctx.fillStyle=cardBackground(ctx,c,1080,678,672);ctx.fillRect(0,672,1080,678);
 fillRounded(ctx,38,701,1004,613,28,'#f7f5ef');
 ctx.fillStyle=c.palette.accent;exportText(ctx,700,126);ctx.fillText(String(c.day),77,850);
 ctx.fillStyle='#152731';exportText(ctx,700,31);ctx.fillText(c.month,80,891,170);exportText(ctx,400,26);ctx.fillText(c.weekday,80,925,170);
 ctx.strokeStyle='#d0d4d3';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(258,752);ctx.lineTo(258,939);ctx.stroke();
 const q=fit(ctx,c.quote,704,45,4);ctx.fillStyle='#152731';let y=760+q.size;
 for(const l of q.lines){ctx.fillText(l,294,y);y+=q.size*1.17;}
 const separator=Math.max(978,y+7);
 ctx.strokeStyle=c.palette.accent;ctx.beginPath();ctx.moveTo(77,separator);ctx.lineTo(1000,separator);ctx.stroke();
 ctx.fillStyle=c.palette.accent;exportText(ctx,700,29);ctx.fillText(c.actionLabel||'Маленька радість дня',77,separator+43);
 // Reserve the lower band for the brand and commemorative label.
 let aSize=32,lines=[];
 do{exportText(ctx,400,aSize);lines=wrap(ctx,c.action,925);if(separator+72+aSize+(lines.length-1)*aSize*1.22<=1220||aSize<=23)break;aSize--;}while(true);
 ctx.fillStyle='#152731';y=separator+72+aSize;
 for(const l of lines){ctx.fillText(l,77,y);y+=aSize*1.22;}
 ctx.save();ctx.translate(93,1244);ctx.rotate(-8*Math.PI/180);
 for(const [x,y,col] of [[0,0,'#152731'],[16,0,'#ae2220'],[0,16,'#009846'],[16,16,'#ffed00']]){ctx.fillStyle=col;ctx.fillRect(x,y,13,13);}ctx.restore();
 ctx.fillStyle='#536367';exportText(ctx,700,24);ctx.fillText('Цифровий виховний простір',137,1266,420);
 ctx.textAlign='right';let size=23;const badge=previewMode?'Демо-перегляд':c.badge||String(c.year);
 do{exportText(ctx,700,size);if(ctx.measureText(badge).width<=440||size<=17)break;size--;}while(true);
 ctx.fillText(badge,1003,1266,440);ctx.textAlign='left';
}
async function download(format){
 if(state.busy||state.saving)return;
 const c=getCard(state.currentISO),btn=$('download'),story=format==='story';
 closeSaveOptions();state.saving=true;btn.disabled=true;btn.textContent='Готуємо картку…';notify('Готуємо картку…');
 try{
 if(document.fonts?.ready)await document.fonts.ready;
 exportFont=getComputedStyle(document.body).fontFamily||'Arial, sans-serif';
 const artwork=await image(c.image);
 const card=document.createElement('canvas');card.width=1080;card.height=1350;
 const cardCtx=card.getContext('2d');if(!cardCtx)throw Error('Canvas');
 drawCard(cardCtx,c,artwork,isPreview);
 let canvas=card;
 if(story){
  canvas=document.createElement('canvas');canvas.width=1080;canvas.height=1920;
  const ctx=canvas.getContext('2d');if(!ctx)throw Error('Canvas');
  ctx.fillStyle=cardBackground(ctx,c,1080,1920);ctx.fillRect(0,0,1080,1920);
  const glaze=ctx.createLinearGradient(0,0,0,1920);glaze.addColorStop(0,'rgba(21,39,49,.27)');glaze.addColorStop(.5,'rgba(21,39,49,.06)');glaze.addColorStop(1,'rgba(21,39,49,.25)');ctx.fillStyle=glaze;ctx.fillRect(0,0,1080,1920);
  // A 996×1245 card centered in the safe area, away from Story controls.
  const x=42,y=300,w=996,h=1245;
  ctx.save();ctx.shadowColor='rgba(21,39,49,.25)';ctx.shadowBlur=34;ctx.shadowOffsetY=10;fillRounded(ctx,x,y,w,h,24,'#203740');ctx.restore();
  ctx.save();ctx.beginPath();if(typeof ctx.roundRect==='function')ctx.roundRect(x,y,w,h,24);else ctx.rect(x,y,w,h);ctx.clip();ctx.drawImage(card,x,y,w,h);ctx.restore();
 }
 const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'));if(!blob)throw Error('PNG');
 const url=URL.createObjectURL(blob),aTag=document.createElement('a');aTag.href=url;aTag.download='kalendar-'+c.iso+(story?'-story':'')+'.png';document.body.append(aTag);aTag.click();aTag.remove();setTimeout(()=>URL.revokeObjectURL(url),1500);notify('Збережено ✓');
 setTimeout(()=>{if($('status').textContent==='Збережено ✓')notify('');},2200);
 }catch{notify('Не вдалося зберегти картку. Спробуй ще раз.');}finally{state.saving=false;btn.disabled=state.busy;btn.innerHTML='Зберегти картку <span aria-hidden="true">⌄</span>';}
}

$('prevBtn').addEventListener('click',()=>navigate(addDays(state.currentISO,-1)));
$('nextBtn').addEventListener('click',()=>navigate(addDays(state.currentISO,1),true));
$('tearBtn').addEventListener('click',()=>navigate(addDays(state.currentISO,1),true));
$('todayBtn').addEventListener('click',()=>navigate(state.lastISO,false,'return'));
$('prevMonthBtn').addEventListener('click',()=>changeMonth(monthIds[monthSelect.selectedIndex-1]));
$('nextMonthBtn').addEventListener('click',()=>changeMonth(monthIds[monthSelect.selectedIndex+1]));
monthSelect.addEventListener('change',()=>changeMonth(monthSelect.value));
$('copy').addEventListener('click',copy);$('download').addEventListener('click',toggleSaveOptions);
$('saveCard').addEventListener('click',()=>download('card'));$('saveStory').addEventListener('click',()=>download('story'));
document.addEventListener('click',e=>{if(!$('saveWrap').contains(e.target))closeSaveOptions();});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('saveOptions').hidden){closeSaveOptions();$('download').focus();}});
document.addEventListener('keydown',e=>{if(embed||e.altKey||e.ctrlKey||e.metaKey||['INPUT','TEXTAREA','SELECT','BUTTON','A'].includes(e.target?.tagName))return;if(e.key==='ArrowLeft'){e.preventDefault();navigate(addDays(state.currentISO,-1));}if(e.key==='ArrowRight'){e.preventDefault();navigate(addDays(state.currentISO,1),true);}});
let touch=null;
$('stack').addEventListener('touchstart',e=>{touch=e.touches.length===1?{x:e.touches[0].clientX,y:e.touches[0].clientY}:null;},{passive:true});
$('stack').addEventListener('touchcancel',()=>{touch=null;},{passive:true});
$('stack').addEventListener('touchend',e=>{if(!touch||!e.changedTouches.length)return;const dx=e.changedTouches[0].clientX-touch.x,dy=e.changedTouches[0].clientY-touch.y;touch=null;if(Math.abs(dx)>48&&Math.abs(dx)>1.3*Math.abs(dy))navigate(addDays(state.currentISO,dx<0?1:-1),dx<0);},{passive:true});
if(embed)document.body.classList.add('embed');
if(!embed){
 if(fullEmbed)document.body.classList.add('full-embed');
 const side=document.querySelector('.layout > div');
 const controls=[...card.querySelectorAll(':scope > .controls,:scope > .share-tools,:scope > .status,:scope > .quick-bar,:scope > .help')];
 const panel=document.createElement('div');panel.className='embed-tools';side.append(panel);
 const mq=window.matchMedia('(min-width:801px)');
 let parentWidth=null;
 function placeControls(){if((parentWidth===null?mq.matches:parentWidth>=801)){panel.append(...controls);panel.hidden=false;}else{card.append(...controls);panel.hidden=true;}}
 placeControls();mq.addEventListener('change',placeControls);
 if(fullEmbed)window.addEventListener('message',e=>{const d=e.data;if(e.origin!=='https://vykhovna.agrokoledg.poltava.ua'||e.source!==window.parent||!d||d.type!=='vykhovnyi-mood-calendar-width'||!Number.isFinite(d.width)||d.width<240||d.width>1800)return;parentWidth=Math.floor(d.width);document.body.style.setProperty('--embed-width',parentWidth+'px');document.body.classList.toggle('embed-narrow',parentWidth<=480);placeControls();});
}
if(!DATA||Object.keys(DATA).length!==373){notify('Поки не вдалося завантажити календар. Онови сторінку.');return;}
for(const id of monthIds){
 const d=parse(id+'-01');
 monthSelect.append(new Option(months[d.getUTCMonth()]+' '+d.getUTCFullYear(),id));
}
$('previewNote').hidden=!isPreview;
$('fullLink').hidden=!embed;
setView(state.currentISO);renderAll();
// A shared card should be readable immediately, even below the tall mobile header.
if(hasLinkedDay&&!embed&&!fullEmbed&&!location.hash)revealSelection('link',true);
setInterval(refresh,30000);document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh();});window.addEventListener('pageshow',refresh);window.addEventListener('focus',refresh);
if(fullEmbed&&window.parent!==window){
 let old=0;
 const wrap=document.querySelector('.wrap');
 const emit=()=>{const h=Math.ceil(wrap.getBoundingClientRect().height)+4;if(h>=250&&h<=3000&&h!==old){old=h;window.parent.postMessage({type:'vykhovnyi-mood-calendar-full-height',height:h},'https://vykhovna.agrokoledg.poltava.ua');}};
 if(typeof ResizeObserver==='function')new ResizeObserver(emit).observe(wrap);
 window.addEventListener('load',emit);window.addEventListener('resize',emit);emit();
}
if(embed&&window.parent!==window){
 let old=0;
 const emit=()=>{const h=Math.ceil(document.querySelector('.calendar').getBoundingClientRect().height)+2;if(h>=250&&h<=1500&&h!==old){old=h;window.parent.postMessage({type:'vykhovnyi-mood-calendar-height',height:h},'*');}};
 if(typeof ResizeObserver==='function')new ResizeObserver(emit).observe(document.querySelector('.calendar'));
 window.addEventListener('load',emit);window.addEventListener('resize',emit);emit();
}
})();
