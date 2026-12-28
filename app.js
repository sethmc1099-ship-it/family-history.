// Family tree browser. Data comes from data.js (people, sources, lines) and layout.js (tree-map positions).
(function(){
'use strict';
const PK=window.FT_PK||{};const PKbuf={},PKurl={};const BL='data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==';
const PKimg={};function pkSheet(n){return PKimg[n]||(PKimg[n]=new Promise((ok,no)=>{const im=new Image();im.onload=()=>ok(im);im.onerror=no;im.src='ph/sh'+n+'.jpg'}))}
function pkURL(f){if(typeof PK[f]==='string')return Promise.resolve(PK[f]);if(!PK[f])return Promise.resolve(f);if(PKurl[f])return Promise.resolve(PKurl[f]);const[n,x,y,w,h]=PK[f];
 return PKurl['p'+f]||(PKurl['p'+f]=pkSheet(n).then(im=>new Promise(ok=>{const c=document.createElement('canvas');c.width=w;c.height=h;c.getContext('2d').drawImage(im,x,y,w,h,0,0,w,h);c.toBlob(b=>ok(PKurl[f]=URL.createObjectURL(b)),'image/jpeg',0.92)})))}
function pkSrc(f){if(typeof PK[f]==='string')return PK[f];return PK[f]?(PKurl[f]||BL):f}
const pkIO='IntersectionObserver'in window?new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){const im=e.target;pkIO.unobserve(im);pkURL(im.dataset.f).then(u=>{im.src=u})}}),{rootMargin:'400px'}):null;
function pkScan(root){(root||document).querySelectorAll('img[data-f]').forEach(im=>{if(im.dataset.pk)return;im.dataset.pk=1;if(!PK[im.dataset.f]||typeof PK[im.dataset.f]==='string')return;if(PKurl[im.dataset.f]){im.src=PKurl[im.dataset.f];return}pkIO?pkIO.observe(im):pkURL(im.dataset.f).then(u=>im.src=u)})}
new MutationObserver(ms=>{for(const m of ms)m.addedNodes.forEach(n=>{if(n.nodeType===1){if(n.matches&&n.matches('img[data-f]'))pkScan(n.parentNode);else pkScan(n)}})}).observe(document.documentElement,{childList:true,subtree:true});
const D=window.FT_DATA,LAYS=window.FT_LAY,$=s=>document.querySelector(s),$$=s=>document.querySelectorAll(s);
const PH=(window.FT_PHOTOS||[]).map((x,i)=>Object.assign({i},x));
if(!D||!LAYS){$('#boot').hidden=false;$('#app').hidden=true;return}
const {S,LN,P,LINES,ROOTS}=D;

// ---------- people ----------
const by={};P.forEach(p=>{p.sp=p.sp||[];p.bio=p.bio||[];p.src=p.src||[];by[p.id]=p});
P.forEach(p=>p.sp.forEach(s=>{const o=by[s.id];if(o&&!o.sp.some(x=>x.id===p.id))o.sp.push({id:p.id,m:s.m})}));
P.forEach(p=>p.sp.forEach(s=>{const o=by[s.id],r=o&&o.sp.find(x=>x.id===p.id);if(r&&!r.m&&s.m)r.m=s.m;if(r&&r.m&&!s.m)s.m=r.m}));
const kids=id=>P.filter(c=>c.fa===id||c.mo===id);
const sibs=p=>(p.fa||p.mo)?P.filter(c=>c.id!==p.id&&((p.fa&&c.fa===p.fa)||(p.mo&&c.mo===p.mo))):[];
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const lineName=k=>k&&LN[k]?LN[k].replace(/ line$/,''):'';
// one color per family line, used only as a small stripe or dot
const LC={mcintyre:'#2f6fb0',mciver:'#2e8f8a',gillis:'#7a6fb5',ellen:'#b9772e',lancaster:'#a65050',braswell:'#8a8f3b',hilliard:'#5a9440',boddie:'#2f8f6f',johnston:'#b05a8a',vaughn:'#6f8199',redwood:'#b8473d',taylor:'#4a62b0',gwathmey:'#93703d',parker:'#3d9ab8'};
const STAT={rec:['Confirmed','Backed by records or published family histories.'],tree:['Unconfirmed','From online and written family trees. Kept here, but no record backs it yet.'],unconf:['Unconfirmed','From online and written family trees. Kept here, but no record backs it yet.'],doubt:['Questionable','The evidence is mixed: sources point in different directions. Kept here; both sides are below.'],new:['Confirmed','Backed by records or published family histories.'],fam:['From the family','Told by a family member. Not yet checked against records.']};
// the living generations: shown by name only, without research tags
const LIVING=new Set(P.filter(p=>p.rc||(p.sp||[]).some(s=>by[s.id]&&by[s.id].rc)).map(p=>p.id));
const nick=p=>{const m=p.n.match(/“([^”]+)”/);if(!m)return p.n;const w=p.n.replace(/[“”]/g,'').split(' ');return m[1]+' '+w[w.length-1]};

// ---------- who is looking, and how everyone relates to them ----------
const VIEWERS=['seth-mcintyre','megan-mcintyre','robert-llewellyn-mcintyre','deborah-donahue','kenneth-daniel-mcintyre','susan-eleanor-mcintyre','donna-jones'].filter(i=>by[i]);
let me=VIEWERS[0]||P[0].id;
try{const s=localStorage.getItem('ft-me');if(VIEWERS.includes(s))me=s}catch(e){}
function upMap(id){const m=new Map([[id,{g:0}]]);const q=[id];
 while(q.length){const x=q.shift(),p=by[x],g=m.get(x).g;
  [['fa','m'],['mo','f']].forEach(([k,sx])=>{const a=p[k];if(a&&by[a]&&!m.has(a)){m.set(a,{g:g+1,sx});q.push(a)}})}
 return m}
let ANC=upMap(me);const relCache=new Map();
const ord=n=>n+(n%10===1&&n%100!==11?'st':n%10===2&&n%100!==12?'nd':n%10===3&&n%100!==13?'rd':'th');
function ancWord(g,sx){const b=sx==='m'?'father':sx==='f'?'mother':'parent';
 return g===1?b:g===2?'grand'+b:g===3?'great-grand'+b:g===4?'great-great-grand'+b:ord(g-2)+' great-grand'+b}
function genTitle(g){return g===1?'Parents':g===2?'Grandparents':g===3?'Great-grandparents':g===4?'Great-great-grandparents':ord(g-2)+' great-grandparents'}
function blood(id){
 if(id===me)return 'You';
 const a=ANC.get(id);if(a)return 'Your '+ancWord(a.g,a.sx);
 const up=upMap(id);
 if(up.has(me)){const d=up.get(me).g;return d===1?'Your son or daughter':d===2?'Your grandchild':'Your descendant'}
 let best=null;
 up.forEach((v,k)=>{const mine=ANC.get(k);if(k!==id&&mine&&mine.g>0){const s=v.g+mine.g;if(!best||s<best.s)best={s,d:v.g,g:mine.g,k}}});
 if(!best)return '';
 const d=best.d,g=best.g;
 if(d===1){
  if(g===1)return 'Your brother or sister';if(g===2)return 'Your aunt or uncle';if(g===3)return 'Your great-aunt or great-uncle';
  let sx=null;ANC.forEach((v,k)=>{if(v.g===g-1&&(by[k].fa===best.k||by[k].mo===best.k))sx=v.sx});
  return 'Brother or sister of your '+ancWord(g-1,sx)}
 if(g===1)return d===2?'Your niece or nephew':'Your great-niece or great-nephew';
 const deg=Math.min(d,g)-1,rem=Math.abs(d-g);
 return 'Your '+ord(deg)+' cousin'+(rem?', '+(rem===1?'once':rem===2?'twice':rem+' times')+' removed':'')}
function relation(id){
 if(relCache.has(id))return relCache.get(id);
 let r=blood(id);
 if(!r){for(const s of by[id].sp){const b=blood(s.id);if(b&&b!=='You'){r=b.startsWith('Your ')?'Married to your '+b.slice(5):'Married to a '+b.charAt(0).toLowerCase()+b.slice(1);break}if(b==='You'){r='Your husband or wife';break}}}
 relCache.set(id,r);return r}

// ---------- shared row ----------
const CHEV='<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg>';
function row(id,meta){const p=by[id];if(!p)return '';
 const m=meta!=null?meta:[p.y,lineName(p.ln)].filter(Boolean).join(' · ');
 const tag=LIVING.has(id)?'<span></span>':p.st==='doubt'?'<span class="tag doubt">questionable</span>':(p.st==='unconf'||p.st==='tree')?'<span class="tag unconf">unconfirmed</span>':(p.st==='rec'||p.st==='new')?'<span class="tag rec">confirmed</span>':'<span></span>';
 return `<button class="row${ANC.has(id)?' dl':''}" data-id="${p.id}" style="--c:${LC[p.ln]||'var(--rule)'}"><span class="bar"></span><span><span class="rn">${esc(p.n)}</span>${m?`<span class="rm">${esc(m)}</span>`:''}</span>${tag}${CHEV}</button>`}
const rows=h=>`<div class="rows">${h}</div>`;

// ---------- ancestors, one generation at a time ----------
let root=me,lineKey='';
function gensFor(r){const seen=new Set([r]);let cur=[r];const out=[];let g=0;
 while(cur.length){const next=[];cur.forEach(c=>{const p=by[c];[['fa','m'],['mo','f']].forEach(([k,sx])=>{const a=p[k];if(a&&by[a]&&!seen.has(a)){seen.add(a);next.push({id:a,sx,child:c})}})});
  if(!next.length)break;g++;out.push({g,items:next});cur=next.map(x=>x.id)}
 return out}
function renderAnc(){
 const mine=root===me,rp=by[root],gens=gensFor(root);
 $('#anc-h').textContent=mine?'Your ancestors':'Ancestors of '+nick(rp);
 $('#anc-reset').hidden=mine;if(document.activeElement!==$('#start'))$('#start').value=rp.n;
 const total=gens.reduce((n,g)=>n+g.items.length,0);
 $('#anc-sub').textContent=total?`${P.length.toLocaleString()} known relatives in the family history. ${total} are direct ancestors, going ${gens.length} generations back. Tap a name to read their story.`:'No parents are recorded for this person yet.';
 const present=new Set();gens.forEach(g=>g.items.forEach(it=>present.add(it.id)));
 const lines=LINES.filter(l=>l.ids.some(i=>present.has(i)));
 if(lineKey&&!lines.some(l=>l.k===lineKey))lineKey='';
 $('#linechips').innerHTML=lines.length?`<button class="chip" data-line="" aria-pressed="${!lineKey}">All lines</button>`+lines.map(l=>`<button class="chip" data-line="${l.k}" aria-pressed="${lineKey===l.k}" style="--c:${LC[l.k]||''}"><i></i>${esc(l.t)}</button>`).join(''):'';
 const L=lineKey&&LINES.find(l=>l.k===lineKey),set=L&&new Set(L.ids);
 $('#linecard').innerHTML=L?`<div class="linecard" style="--c:${LC[L.k]||''}"><h3>${esc(L.t)}</h3><p class="sub">${esc(L.sub)}</p><p>${esc(L.intro)}</p></div>`:'';
 let h='';
 gens.forEach(G=>{const items=set?G.items.filter(it=>set.has(it.id)):G.items;if(!items.length)return;
  const cnt=set?'':G.g<=5?`${items.length} of ${2**G.g} found`:`${items.length} found`;
  h+=`<section class="gen"><h3>${mine?'Your '+genTitle(G.g).toLowerCase():genTitle(G.g)}<span>${cnt}</span></h3>`;
  for(let i=0;i<items.length;){const a=items[i],b=items[i+1]&&items[i+1].child===a.child?items[i+1]:null;
   const ch=by[a.child];const cap=a.child===root?'':(b?'Parents of ':a.sx==='m'?'Father of ':'Mother of ')+nick(ch);
   h+=`<div class="fam">${cap?`<p class="cap">${esc(cap)}</p>`:''}${rows(row(a.id)+(b?row(b.id):''))}</div>`;i+=b?2:1}
  h+='</section>'});
 $('#gens').innerHTML=h||(L?'<p class="empty">Nobody in this line is a direct ancestor here.</p>':'');
 // family lines that are in the tree but not among this person's ancestors
 const others=mine?LINES.filter(l=>!lines.includes(l)):[];
 $('#morelines').innerHTML=others.length?`<section class="more"><h3>More families in this tree</h3><p>These lines join the family by marriage. Tap one to follow it back.</p>${rows(others.map(l=>`<button class="row" data-follow="${l.k}" style="--c:${LC[l.k]||'var(--rule)'}"><span class="bar"></span><span><span class="rn">${esc(l.t)}</span><span class="rm">${esc(l.sub)}</span></span><span></span>${CHEV}</button>`).join(''))}</section>`:''}

// ---------- everyone ----------
const sortName=p=>{const w=p.n.replace(/[“”"()?.,]/g,'').split(' ');return (w[w.length-1]+' '+p.n).toLowerCase()};
const MON={jan:1,feb:2,mar:3,apr:4,may:5,jun:6,jul:7,aug:8,sep:9,oct:10,nov:11,dec:12};
function bkey(p){let t=String(p.b||'');let m=t.match(/\b(1[3-9]\d\d|20[0-2]\d)\b/);
 if(!m){const y=String(p.y||'');if(!/^\s*(–|-|died|d\.)/i.test(y))m=y.match(/\b(1[3-9]\d\d|20[0-2]\d)\b/);t=''}
 if(!m)return null;const yr=+m[1];const mo=(t.match(/\b(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*/i)||[])[1];const dy=(t.match(/\b(\d{1,2})\s+(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)/i)||[])[1];
 return yr*10000+(mo?MON[mo.toLowerCase()]*100:0)+(dy?+dy:0)}
P.forEach(p=>{p._bk=bkey(p)});
const everyone=[...P].sort((a,b)=>(a._bk??1e9)-(b._bk??1e9)||sortName(a).localeCompare(sortName(b)));
let pf='all';
function renderPeople(){
 const q=$('#q').value.trim().toLowerCase();
 const r=everyone.filter(p=>(pf==='all'||(pf==='direct'&&ANC.has(p.id))||(pf===p.st)||(pf==='unconf'&&p.st==='tree'))&&(!q||[p.n,p.y,p.b,p.d,LN[p.ln],...p.bio,...(p.ms||[]),...(p.tl||[]).map(e=>e[1])].join(' ').toLowerCase().includes(q)));
 $('#cnt').textContent=r.length===P.length?`${P.length} people, oldest first`:`${r.length} of ${P.length} people, oldest first`;
 const meta=p=>[p.y,relation(p.id)||lineName(p.ln)].filter(Boolean).join(' · ');
 let h='';
 if(q){h=r.length?rows(r.map(p=>row(p.id,meta(p))).join('')):''}
 else{let L='',buf='';const flush=()=>{if(buf){h+=`<p class="letter">${L}</p>`+rows(buf);buf=''}};
  r.forEach(p=>{const c=p._bk==null?'Birth year unknown':'Born in the '+Math.floor(p._bk/1e6)*100+'s';if(c!==L){flush();L=c}buf+=row(p.id,meta(p))});flush()}
 $('#list').innerHTML=h||'<p class="empty">No one matches that. Try a shorter word or a different spelling.</p>'}

// ---------- one person ----------
// the shortest blood chain from whoever is looking to this person (through a spouse when there is none)
function chainTo(id){if(id===me)return null;const prev=new Map([[me,null]]),q=[me];
 const nb=x=>{const p=by[x],o=[];if(p.fa&&by[p.fa])o.push(p.fa);if(p.mo&&by[p.mo])o.push(p.mo);(KIDS[x]||[]).forEach(c=>o.push(c));return o};
 while(q.length){const x=q.shift();if(x===id)break;for(const y of nb(x))if(!prev.has(y)){prev.set(y,x);q.push(y)}}
 const path=t=>{const a=[];for(let x=t;x!=null;x=prev.get(x))a.unshift(x);return a};
 if(prev.has(id))return {p:path(id)};
 for(const s of by[id].sp)if(prev.has(s.id))return {p:path(s.id),m:id};
 return null}
function chainHTML(id){const c=chainTo(id);if(!c)return '';const a=c.p,n=a.length;
 const nm=x=>x===me?'You':nick(by[x]),el=(x,i)=>x===me?`<span class="cme">You</span>`:x===id?`<span class="cnow">${esc(nm(x))}</span>`:`<button data-id="${x}">${esc(nm(x))}</button>`;
 const ar='<i>→</i>';let parts=a.map(el);
 if(n>7){const hid=parts.slice(3,n-3);parts=[...parts.slice(0,3),`<button class="cgap" data-cexp="1">… ${hid.length} more …</button><span class="cmore" hidden>${hid.join(ar)}</span>`,...parts.slice(n-3)]}
 let h=parts.join(ar);if(c.m)h+=`<i>⚭</i><span class="cnow">${esc(nick(by[c.m]))}</span>`;
 return `<nav class="chain" aria-label="How you are related">${h}</nav>`}
function fcard(x,meta){const p=by[x];if(!p)return '';const u=portOf(x);
 return `<button class="fcard${ANC.has(x)?' dl':''}" data-id="${x}"><span class="fp">${u?`<img src="${u}" alt="">`:esc(p.n.replace(/[“”"]/g,'').charAt(0))}</span><b>${esc(nick(p))}</b><small>${esc(meta!=null?meta:p.y||'')}</small></button>`}
function famHTML(id){const p=by[id],par=[p.fa,p.mo].filter(x=>by[x]),sp=p.sp.filter(s=>by[s.id]),ks=kids(id);
 const g=(t,h,n)=>h?`<h4>${t}</h4><div class="fcards${n>3?' scroll':''}">${h}</div>`:'';
 const h=g('Parents',par.map(x=>fcard(x)).join(''),par.length)+g(sp.length>1?'Married':'Married to',sp.map(s=>fcard(s.id,[by[s.id].y,s.m?'m. '+s.m:''].filter(Boolean).join(' · '))).join(''),sp.length)+g(`Children (${ks.length})`,ks.map(c=>fcard(c.id)).join(''),ks.length);
 return h?`<div class="fam3">${h}</div>`:''}
let person=null;const stack=[];

// "Confirmed using …": the kinds of records behind a confirmed person
const CTY=[['wills',/\bwills?\b|testament/i],['estate papers',/estate|inventor|probate|administrat/i],['deeds',/\bdeeds?\b|indenture|conveyance/i],['land grants and patents',/patent|land grant|land office|land entr|warrant|\bsurvey|land register|sasine/i],['court records',/court|order book|minutes|chancery|lawsuit|\bsuit\b|petition|trial/i],['parish and church registers',/parish regist|church regist|register of|registers? of|baptis|christen|vestry|church book|meeting minutes|quaker|parish/i],['family Bibles',/\bbible/i],['marriage records',/marriage|\bbond\b|licen[cs]e/i],['census records',/census/i],['tax lists',/\btax|tithable|rent roll|quit ?rent/i],['military and pension records',/pension|muster|military|regiment|bounty|draft card|service record/i],['birth and death certificates',/(birth|death|marriage) certificate|death record|birth record|vital record|social security|numident/i],['gravestones and monuments',/grave|tomb|cemetery|monument|memorial|brass|effigy|epitaph/i],['newspapers',/newspaper|gazette|\bherald\b|journal\b|\btimes\b|obituar/i],['letters',/\bletters?\b|founders online/i],['heralds’ pedigrees',/visitation|pedigree|herald/i],['published histories',/histor|encyclopedia|dictionary|wikipedia|biograph|genealog|\bbook\b|quarterly|magazine|society/i]];
function ctypes(texts){const t=texts.join(' ');let r=CTY.filter(c=>c[1].test(t)).map(c=>c[0]);if(!r.length)r=['published histories'];r=r.slice(0,6);return r.length===1?r[0]:r.slice(0,-1).join(', ')+' and '+r[r.length-1]}
function cboxHTML(p,SB){const cf=p.cf||[];const one=cf.length===1&&!cf[0][1]&&/^(His|Her|Their|Named|The|Born|Daughter|Son)\b/.test(cf[0][0]);
 const src=cf.map(c=>c[0]).concat(SB.rec.map(r=>r[1]));
 const lead=`<p class="cuse">Confirmed using ${esc(ctypes(src.length?src:(p.bio||[])))}.</p>`;
 const list=cf.filter(c=>!one||c[1]);
 return`<div class="qbox cbox"><b>How it’s confirmed</b>${lead}${one?`<p>${esc(cf[0][0])}</p>`:''}${list.length?`<p>From these records:</p><ul>${list.map(c=>`<li>${c[1]?`<a href="${esc(c[1])}" target="_blank" rel="noopener">${esc(c[0])}</a>`:esc(c[0])}</li>`).join('')}</ul>`:(SB.rec.length?'<p>The records are listed below.</p>':'')}</div>`}
function renderPerson(id){const p=by[id];
 const rel=relation(id),st=STAT[p.st]||STAT.rec;
 const facts=[];
 if(p.b)facts.push(['Born',esc(p.b)]);
 if(p.d)facts.push(['Died',esc(p.d)]);
 p.sp.forEach(s=>{if(by[s.id])facts.push(['Married',esc(by[s.id].n)+(s.m?', '+esc(s.m):'')])});
 (p.ms||[]).forEach(m=>facts.push(['Married',esc(m)]));
 const bio=p.rc?['This page keeps the living generations to names and family links.',...p.bio]:p.bio;const SB=splitBio(bio);
 const sec=(t,h)=>h?`<h3>${t}</h3>${rows(h)}`:'';
 const par=[p.fa,p.mo].filter(x=>by[x]);
 const ks=kids(id),sb=sibs(p);
 $('#pbody').innerHTML=
  (rel?`<p class="rel">${esc(rel)}</p>`:'')+
  phPortrait(p.id)+`<h2 id="p-name" tabindex="-1">${esc(p.n)}</h2>`+
  (p.y?`<p class="yrs">${esc(p.y)}</p>`:'')+
  `<p class="stat"><span class="tag ${p.st==='new'?'rec':p.st==='tree'?'unconf':p.st}">${st[0]}</span>${p.ln?`<span class="lchip" style="--c:${LC[p.ln]||''}"><i></i>${esc(lineName(p.ln))}</span>`:''}<span>${st[1]}</span></p>`+
  chainHTML(id)+famHTML(id)+
  (facts.length?`<dl class="facts">${facts.map(f=>`<dt>${f[0]}</dt><dd>${f[1]}</dd>`).join('')}</dl>`:'')+
  `<div class="story">${SB.life.length?SB.life.map(t=>`<p>${esc(t)}</p>`).join(''):`<p>${p.st==='tree'?'No details found yet beyond the family chart.':(SB.rec.length?'The records found for this person are listed below.':'Only the name, dates and family links are on record so far.')}</p>`}</div>`+
  (p.tl&&p.tl.length?`<h3>In the records</h3><ol class="tl">${p.tl.map(e=>`<li><b>${esc(e[0])}</b><span>${esc(e[1])}</span></li>`).join('')}</ol>`:'')+
  ((p.st==='rec'||p.st==='new')&&!LIVING.has(p.id)?cboxHTML(p,SB):'')+(p.q&&!(p.st==='rec'||p.st==='new')?`<div class="qbox"><b>${p.st==='doubt'?'Why it’s questionable':'Why it’s unconfirmed'}</b>${esc(p.q)}</div>`:'')+
  recHTML(SB.rec)+(SB.tales.length||SB.chk.length?`<div class="recs">${foldHTML('Stories from family trees',SB.tales)}${foldHTML('Research notes',SB.chk)}</div>`:'')+
  `<div class="acts"><button class="btn p" data-map="${id}">Show on the family tree</button>${par.length?`<button class="btn" data-anc="${id}">See ${id===me?'your':'their'} ancestors</button>`:''}</div>`+
  sec(`Brothers and sisters (${sb.length})`,sb.map(c=>row(c.id,c.y||'')).join(''))+
  sec('Also connected',(p.rel||[]).filter(r=>by[r[0]]).map(r=>row(r[0],r[1])).join(''))+
  sec('Places',(PLACES[id]||[]).map(x=>`<button class="row prow" data-place="${x[0]}"><svg class="pin" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 21s-6.5-6.1-6.5-11a6.5 6.5 0 0 1 13 0c0 4.9-6.5 11-6.5 11z"/><circle cx="12" cy="10" r="2.4"/></svg><span><span class="rn">${esc(x[1])}</span><span class="rm">${PSEGN[x[2]]}</span></span>${CHEV}</button>`).join(''))+
  stPerson(p.id)+plPerson(p.id)+phPerson(p.id)+(p.src.length?`<h3>Sources</h3><ul class="srcl">${p.src.filter(k=>S[k]).map(k=>`<li><a href="${esc(S[k][1])}" target="_blank" rel="noopener">${esc(S[k][0])}</a>${docBtn(k)}</li>`).join('')}</ul>`:'<h3>Source</h3><p style="margin:0;color:var(--mute)">The hand-drawn family chart.</p>')}

// split a person's notes into the life story, grouped records, family-tree stories and checks
const RECG=[['Census',/census|enumerat/i],['Birth and baptism',/birth|baptis|christen/i],['Marriage',/marriage|married|wedding|licen[cs]e|bond/i],['Death and burial',/death|burial|buried|grave|cemetery|obituar|funeral|numident|social security/i],['Wills, estates and court',/\bwill\b|estate|probate|inventory|court|chancery|petition|heirs/i],['Land and tax',/deed|land|patent|grant|tax|tithable|personal property|survey/i],['Military and pensions',/draft|military|pension|war\b|enlist|discharge|regiment|muster|veteran/i],['Church and Bible',/bible|church|parish|vestry|meeting|quaker/i],['Newspapers',/newspaper|gazette|journal|herald|times\b/i]];
const RECM=[0,4,6,5,3,1,2,7,8];
function splitBio(bio){const life=[],rec=[],tales=[],chk=[];
 for(const t of bio){
  if(/^(Born|Died|Buried|Married):/.test(t))continue;
  if(/^(Life sketch on FamilySearch|Story on FamilySearch|From a FamilySearch story|Family story)/i.test(t)){tales.push(t);continue}
  if(/^(Record check|From the FamilySearch page:|From the parent.s FamilySearch|FamilySearch ID only|Notes on FamilySearch|Collaborate)/i.test(t)){chk.push(t);continue}
  if(/word for word|^From (the )?[“"]|^From \d{4} |^From .{0,160}(Census|Index|Records|Register|Book|Marriages|Deaths|Births|Baptisms|Wills|Deeds|Files|Rolls|Cards)/.test(t)){
   const head=t.split(/word for word/)[0];const g=(RECM.map(i=>RECG[i]).find(r=>r[1].test(head))||['Other records'])[0];rec.push([g,t]);continue}
  life.push(t)}
 return{life,rec,tales,chk}}
function recHTML(rec){if(!rec.length)return'';const G={};rec.forEach(([g,t])=>(G[g]=G[g]||[]).push(t));
 const order=[...RECG.map(r=>r[0]),'Other records'].filter(g=>G[g]);const yr=t=>{const m=t.split('word for word')[0].match(/\b(1[5-9]\d\d|20[0-2]\d)\b/);return m?+m[1]:9999};Object.values(G).forEach(a=>a.sort((x,y)=>yr(x)-yr(y)));
 return`<h3>Records (${rec.length})</h3><div class="recs">${order.map(g=>`<details class="recg"><summary><span>${g}</span><span class="rc">${G[g].length}</span></summary>${G[g].map(t=>{const m=t.match(/^(.*?), word for word: (.*)$/s);const u=(t.match(/https?:\/\/[^\s)”"]+/)||[])[0];return`<div class="rec">${m?`<b>${esc(m[1].replace(/^From /,'').replace(/\s*\(attached [^)]*\)/,'').replace(/\s*\[source \d+ of \d+\]/,''))}</b><q>${esc(m[2].replace(/^[“"]|[”"]\.?$/g,''))}</q>`:`<p>${esc(t)}</p>`}${u?`<a href="${esc(u)}" target="_blank" rel="noopener">Open the record</a>`:''}</div>`}).join('')}</details>`).join('')}</div>`}
function foldHTML(title,arr){return arr.length?`<details class="recg fold"><summary><span>${title}</span><span class="rc">${arr.length}</span></summary>${arr.map(t=>`<div class="rec"><p>${esc(t)}</p></div>`).join('')}</details>`:''}
// documents the family holds a copy of (built into the page, keyed by source)
const DOCS={};$$('#docs .doc').forEach(a=>{DOCS[a.dataset.src]=a});
const docBtn=k=>DOCS[k]?`<button class="docb" data-doc="${k}">Read it here, word for word</button>`:'';
function openDoc(k){const a=DOCS[k];if(!a)return;
 $('#dbody').innerHTML=a.innerHTML+(S[k]?`<p class="send"><a class="btn" href="${esc(S[k][1])}" target="_blank" rel="noopener">Go to where the original is kept</a></p>`:'');
 $('#docv').hidden=false;$('#dscroll').scrollTop=0;const h=$('#dbody h2');if(h){h.tabIndex=-1;h.focus({preventScroll:true})}}
function closeDoc(){$('#docv').hidden=true}
const VIEWS=['home','ancestors','tree','people','stories','places','photos','notes'],VNAME={home:'Home',ancestors:'Ancestors',tree:'Family tree',people:'Everyone',stories:'Stories',places:'Places',photos:'Photos',notes:'About'};
const TABOF={home:'home',ancestors:'people',people:'people',tree:'tree',stories:'stories',places:'places',photos:'photos',notes:''};
const LASTV={people:'ancestors'};
let view='home';const VHIST=[];let vback=false;const VY={};
const setHash=n=>{if(decodeURIComponent(location.hash.slice(1))!==n){try{location.hash=n}catch(e){}}};
function openPerson(id,opts){if(!by[id])return;opts=opts||{};if(person==null){const cur=$('#v-'+view);if(cur)VY['@'+view]=cur.scrollTop}
 if(stack[stack.length-1]!==id)stack.push(id);
 person=id;renderPerson(id);
 $('#person').hidden=false;$('#app').classList.add('has-person');
 $('#p-back-t').textContent='Back';
 $('#p-close').hidden=stack.length<2;
 $('#pscroll').scrollTop=0;
 if(!opts.quiet){const n=$('#p-name');if(n)n.focus({preventScroll:true})}
 setHash(id)}
function closePerson(){if(person==null)return;person=null;stack.length=0;$('#person').hidden=true;$('#app').classList.remove('has-person');setHash(view);const y=VY['@'+view],el=$('#v-'+view);if(el&&y!=null){el.scrollTop=y;requestAnimationFrame(()=>{el.scrollTop=y})}}
function backPerson(){stack.pop();if(stack.length){const id=stack.pop();openPerson(id)}else closePerson()}
function setView(v){if(!VIEWS.includes(v))return;const backTo=vback;let restore=null;
 if(v!==view){const cur=$('#v-'+view);if(cur)VY[view]=cur.scrollTop;if(vback){vback=false;restore=VY[v]}else{VHIST.push(view);if(VHIST.length>30)VHIST.shift()}}
 if(v==='home'&&!backTo)VHIST.length=0;view=v;
 $$('.vbar').forEach(e=>e.hidden=!VHIST.length);
 if(restore!=null){const el=$('#v-'+v);el.hidden=false;el.scrollTop=restore;requestAnimationFrame(()=>{el.scrollTop=restore})}
 VIEWS.forEach(x=>{$('#v-'+x).hidden=x!==v});
 const tb=TABOF[v];if(LASTV[tb])LASTV[tb]=v;
 $$('.tabs [role=tab]').forEach(b=>b.setAttribute('aria-selected',String((b.dataset.tab||b.dataset.v)===tb)));
 $$('.vseg button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.v===v)));
 if(v!=='tree')hideTCard();
 if(v==='tree')requestAnimationFrame(initMap);
 if(person==null)setHash(v);else $('#p-back-t').textContent='Back'}

// ---------- tree map ----------
const stage=$('#stage'),svg=$('#big'),vp=$('#vp'),gbar=$('#gbar');
let LAY=null,mode='',mapInit=false,kMin=.05,lastFs=0,anim=0;const kMax=1.7,T={x:0,y:0,k:1};
function wrapN(s,m,n){const L=[];let c='';s.split(' ').forEach(x=>{if(c&&(c+' '+x).length>m){L.push(c);c=x}else c=c?c+' '+x:x});if(c)L.push(c);
 if(L.length>n){let t=L.slice(n-1).join(' ');if(t.length>m)t=t.slice(0,m-1)+'…';L.length=n-1;L.push(t)}return L}
const wrapName=(s,m)=>wrapN(s,m,2);
// Direct line as a pedigree chart: the start person on the left, one column per generation back, father above mother.
// Branches open and close, so the chart only grows where someone is looking.
const PED={root:null};
function pedDefault(){const to=1;PED.open=new Set(Object.keys(PED.dep).filter(i=>PED.dep[i]<to&&PED.par[i].length))}
function pedInit(r){const par={},child={},dep={},cnt={},seen=new Set([r]);
 (function walk(id,d){dep[id]=d;const p=by[id],ps=[p.fa,p.mo].filter(a=>a&&by[a]&&!seen.has(a));ps.forEach(a=>{seen.add(a);child[a]=id});par[id]=ps;
  let n=ps.length;ps.forEach(a=>{n+=walk(a,d+1)});cnt[id]=n;return n})(r,0);
 const sib={};Object.keys(dep).forEach(id=>{const ps=par[id];if(!ps.length)return;sib[id]=P.filter(c=>c.id!==id&&!(c.id in dep)&&ps.some(a=>c.fa===a||c.mo===a)).sort((a,b)=>(parseInt(a.y)||9999)-(parseInt(b.y)||9999)).map(c=>c.id)});
 Object.assign(PED,{root:r,par,child,dep,cnt,sib});pedDefault()}
const pedAllOpen=()=>Object.keys(PED.dep).every(i=>!PED.par[i].length||PED.open.has(i));
function pedReveal(id){if(PED.root!==root)pedInit(root);if(!(id in PED.dep))return false;for(let c=PED.child[id];c;c=PED.child[c])PED.open.add(c);return true}
let PORT=null;
function portOf(id){if(!PORT){PORT={};PH.forEach(x=>{if(x.pt&&x.f&&x.ids&&x.ids[0]&&!PORT[x.ids[0]])PORT[x.ids[0]]=pkSrc(x.f)})}return PORT[id]}
function cameo(id,H){const u=portOf(id);if(!u)return '';const r=nCam(),cy=H/2;return `<g class="cam"><circle class="cr" cx="${r-6}" cy="${cy}" r="${r+2}"/><image href="${u}" x="${-6}" y="${cy-r}" width="${2*r}" height="${2*r}" preserveAspectRatio="xMidYMid slice" clip-path="url(#camc)"/></g>`}
const nCam=()=>box().width<700?17:20;
function pedLayout(ws){const {root:r,par,open}=PED,nar=box().width<700,W=nar?132:172,H=nar?78:62,HG=nar?10:14,VG=nar?50:56,PX=nar?70:96,PY=44,pitch=H+VG,pos={},spos={},SH=nar?60:50,dep={};let x=PX,maxD=0;
 const FG=HG+10,ps=id=>open.has(id)?par[id]:[],yr=id=>parseInt(by[id].y)||9999,
  mem=id=>{if(!(ws&&ps(id).length&&PED.sib[id].length))return [id];return PED.sib[id].concat([id]).sort((a,b)=>yr(a)-yr(b)||(a===id?-1:1))},
  WD={},wid=id=>{if(id in WD)return WD[id];const p=ps(id),g=mem(id).length*(W+HG)-HG,pw=p.length?p.reduce((t,a)=>t+wid(a),0)+(p.length-1)*FG:0;return WD[id]=Math.max(g,pw)};
 (function place(id,d,left){if(d>maxD)maxD=d;dep[id]=d;const span=wid(id),m=mem(id),gw=m.length*(W+HG)-HG,me_=m.indexOf(id);let gl=left+(span-gw)/2;
  const p=ps(id);if(p.length){const pw=p.reduce((t,a)=>t+wid(a),0)+(p.length-1)*FG;let pl=left+(span-pw)/2;p.forEach(a=>{place(a,d+1,pl);pl+=wid(a)+FG});
   const mid=(pos[p[0]][0]+pos[p[p.length-1]][0])/2,want=m.length>1?mid-gw/2:mid-W/2-me_*(W+HG);gl=Math.min(left+span-gw,Math.max(left,want))}
  m.forEach(k=>{const c=Math.round(gl+W/2);if(k===id)pos[id]=[c,d];else spos[k]=[c,d];gl+=W+HG})})(r,0,PX);
 x=PX+wid(r);
 const rowY=d=>PY+(maxD-d)*pitch+H/2;
 Object.keys(pos).forEach(id=>pos[id][1]=rowY(pos[id][1]));Object.keys(spos).forEach(k=>spos[k][1]=rowY(spos[k][1]));
 return {ped:true,vert:true,ws,nar,root:r,W,H,SH,HG,VG,PX,PY,pitch,pos,spos,maxD,rowY,w:x+PX,h:PY+(maxD+1)*pitch}}
function buildPed(ws){if(PED.root!==root)pedInit(root);LAY=pedLayout(ws);mode=ws?'all':'ped';const {W,H,VG,pitch,pos,maxD,nar,rowY}=LAY,{par,child,dep,cnt,open}=PED,lh=nar?15.5:16.5;let s='',hs='';
 for(let d=1;d<=maxD;d+=2)s+=`<rect class="band" x="-4000" y="${rowY(d)-H/2-VG/2}" width="${LAY.w+8000}" height="${pitch}"/>`;
 const ids=Object.keys(pos);
 ids.forEach(id=>{const ps=par[id];if(!ps.length)return;const q=pos[id],y1=q[1]-H/2,my=y1-VG/2,nm=esc(nick(by[id]));
  if(open.has(id)){const ks=ws?(PED.sib[id]||[]).map(k=>LAY.spos[k]):[],xs=ps.map(a=>pos[a][0]).concat(ks.map(k=>k[0]));
   s+=`<path class="ed" d="M${q[0]},${y1}V${my}M${Math.min(q[0],...xs)},${my}H${Math.max(q[0],...xs)}${ps.map(a=>`M${pos[a][0]},${my}V${pos[a][1]+H/2}`).join('')}"/>`;
   if(ks.length)s+=`<path class="ed sb" d="${ks.map(k=>`M${k[0]},${my}V${k[1]-LAY.SH/2}`).join('')}"/>`;
   hs+=`<g class="hd op" data-tog="${id}" transform="translate(${q[0]},${my})" tabindex="0" role="button" aria-label="Hide the ancestors of ${nm}"><circle class="ht" r="21"/><circle class="hb" r="9"/><path class="hm" d="M-4,0H4"/></g>`}
  else{s+=`<path class="ed" d="M${q[0]},${y1}V${y1-5}"/>`;
   hs+=`<g class="hd" data-tog="${id}" transform="translate(${q[0]},${y1-19})" tabindex="0" role="button" aria-label="Show the parents of ${nm}. ${cnt[id]} more ancestors."><circle class="ht" r="24"/><rect class="hb" x="-19" y="-12" width="38" height="24" rx="12"/><text y="4.5" text-anchor="middle">+${cnt[id]}</text></g>`}});
 ids.forEach(id=>{const p=by[id],q=pos[id],d=dep[id];
  const role=d===0?(id===me?'You':'Start'):by[child[id]].fa===id?'Father':'Mother';
  const mm=nar?21:27;let meta=role+(p.y?' · '+p.y:'');if(meta.length>mm)meta=meta.slice(0,mm-1)+'…';
  const pc=!!portOf(id),cx=pc?W/2+nCam()-2:W/2+2,nl=wrapN(p.n,pc?(nar?12:18):(nar?15:21),nar?3:2);let y=(H-(nl.length*lh+13))/2+11.5,t='';
  if(pc&&meta.length>(nar?17:23))meta=meta.slice(0,nar?16:22)+'…';
  nl.forEach(l=>{t+=`<text x="${cx}" y="${y}" text-anchor="middle">${esc(l)}</text>`;y+=lh});
  t+=`<text class="yy" x="${cx}" y="${y}" text-anchor="middle">${esc(meta)}</text>`;
  s+=`<g class="nd ped ${p.st}${d===0?' me':''}" data-id="${id}" style="--c:${LC[p.ln]||'var(--mute)'}" transform="translate(${q[0]-W/2},${q[1]-H/2})" tabindex="0" role="button" aria-label="${esc(p.n+', '+meta)}"><rect class="bx" width="${W}" height="${H}" rx="3"/><rect class="bi" x="3" y="3" width="${W-6}" height="${H-6}" rx="2"/>${t}${cameo(id,H)}</g>`});
 if(ws)Object.keys(pos).forEach(id=>{if(!open.has(id)||!(PED.sib[id]||[]).length)return;
  PED.sib[id].forEach(k=>{const p=by[k],q=LAY.spos[k],SH=LAY.SH;const nl=wrapN(p.n,nar?16:22,2);let y=(SH-(nl.length*lh+12))/2+11,t='';
   nl.forEach(l=>{t+=`<text x="${W/2+2}" y="${y}" text-anchor="middle">${esc(l)}</text>`;y+=lh});
   t+=`<text class="yy" x="${W/2+2}" y="${y-1}" text-anchor="middle">${esc('Sibling'+(p.y?' · '+p.y:''))}</text>`;
   s+=`<g class="nd ped sib ${p.st}" data-id="${k}" style="--c:${LC[p.ln]||'var(--mute)'}" transform="translate(${q[0]-W/2},${q[1]-SH/2})" tabindex="0" role="button" aria-label="${esc(p.n+', sibling')}"><rect class="bx" width="${W}" height="${SH}" rx="3"/>${t}</g>`})});
 vp.innerHTML=s+hs}
// open or close one branch, keeping the tapped person where they are on screen
function pedToggle(id,keys){cancelAnimationFrame(anim);const r=box(),q0=LAY.pos[id],sx=T.x+q0[0]*T.k,sy=T.y+q0[1]*T.k,was=new Set(Object.keys(LAY.pos)),opening=!PED.open.has(id);
 if(opening)PED.open.add(id);else{const shut=a=>{PED.open.delete(a);(PED.par[a]||[]).forEach(shut)};shut(id)}
 build(mode,true);limits();const q=LAY.pos[id],k=T.k;T.x=sx-q[0]*k;T.y=sy-q[1]*k;apply();
 if(keys){const h=svg.querySelector(`.hd[data-tog="${id}"]`);if(h)h.focus()}
 if(!opening)return;
 const add=Object.keys(LAY.pos).filter(i=>!was.has(i));add.forEach(i=>{const n=svg.querySelector(`.nd[data-id="${i}"]`);if(n)n.classList.add('in')});
 const pts=add.concat([id]).map(i=>LAY.pos[i]),x0=Math.min(...pts.map(p=>p[0]))-LAY.W/2,x1=Math.max(...pts.map(p=>p[0]))+LAY.W/2,y0=Math.min(...pts.map(p=>p[1]))-LAY.H/2-30,y1=q[1]+LAY.H/2,t=topIn(),aw=r.width-20,ah=r.height-t-90;
 let k2=Math.min(k,aw/(x1-x0),ah/(y1-y0));k2=Math.max(kMin,Math.min(k,k2<k?Math.max(k2,.45):k));
 let nx=T.x*(k2/k)+(sx-sx*(k2/k)),ny=T.y*(k2/k)+(sy-sy*(k2/k));
 const L=nx+x0*k2,R=nx+x1*k2,Tp=ny+y0*k2,B=ny+y1*k2;
 if(R>r.width-10)nx-=R-(r.width-10);if(nx+x0*k2<10)nx+=10-(nx+x0*k2);if(Tp<t+6)ny+=t+6-Tp;if(ny+y1*k2>r.height-80)ny-=ny+y1*k2-(r.height-80);
 if(nx!==T.x||ny!==T.y||k2!==k)glide({k:k2,x:nx,y:ny},260)}
// Everyone as family lines: each line's oldest person on the left, their children to the right. Tap + to open a family.
const KIDS={};P.forEach(p=>[p.fa,p.mo].forEach(a=>{if(a&&by[a]){const k=KIDS[a]=KIDS[a]||[];if(!k.includes(p.id))k.push(p.id)}}));
Object.values(KIDS).forEach(k=>k.sort((a,b)=>(parseInt(by[a].y)||9999)-(parseInt(by[b].y)||9999)));
const DROOT=[];{const seen=new Set();ROOTS.forEach(r=>{if(by[r[0]]&&!seen.has(r[0])){seen.add(r[0]);DROOT.push(r)}})}
const DS={open:new Set()};
function descLayout(){const nar=box().width<700,W=nar?132:172,H=nar?78:62,CG=nar?34:44,RG=10,PX=24,PY=26,pitch=W+CG,pos={},node={},kk={};let y=PY,maxD=0;
 function place(key,id,d){if(d>maxD)maxD=d;node[key]=[id,d];const ks=(KIDS[id]||[]),on=DS.open.has(key)&&ks.length;let cy;
  if(!on){cy=y+H/2;y+=H+RG}else{const ys=ks.map(c=>place(c+'@'+key,c,d+1));kk[key]=ks.map(c=>c+'@'+key);cy=(ys[0]+ys[ys.length-1])/2;y+=8}
  pos[key]=[PX+d*pitch+W/2,Math.round(cy)];return cy}
 DROOT.forEach(r=>{place(r[0]+'@',r[0],0);y+=14});
 return {desc:true,nar,W,H,CG,PX,pitch,pos,node,kk,maxD,w:PX*2+(maxD+1)*pitch,h:y+8}}
function buildAll(){LAY=descLayout();mode='all';const {W,H,CG,pitch,pos,node,kk,nar}=LAY,lh=nar?15.5:16.5,lab={};DROOT.forEach(r=>lab[r[0]+'@']=r[1]);let s='',hs='';
 Object.keys(pos).forEach(key=>{const id=node[key][0],n=(KIDS[id]||[]).length;if(!n)return;const q=pos[key],x1=q[0]+W/2,mx=x1+CG/2,nm=esc(nick(by[id]));
  if(kk[key]){const ys=kk[key].map(c=>pos[c][1]);
   s+=`<path class="ed" d="M${x1},${q[1]}H${mx}M${mx},${Math.min(q[1],...ys)}V${Math.max(q[1],...ys)}${kk[key].map(c=>`M${mx},${pos[c][1]}H${pos[c][0]-W/2}`).join('')}"/>`;
   hs+=`<g class="hd op" data-dtog="${key}" transform="translate(${mx},${q[1]})" tabindex="0" role="button" aria-label="Hide the children of ${nm}"><circle class="ht" r="21"/><circle class="hb" r="9"/><path class="hm" d="M-4,0H4"/></g>`}
  else{s+=`<path class="ed" d="M${x1},${q[1]}H${x1+5}"/>`;
   hs+=`<g class="hd" data-dtog="${key}" transform="translate(${x1+22},${q[1]})" tabindex="0" role="button" aria-label="Show the ${n} children of ${nm}"><circle class="ht" r="24"/><rect class="hb" x="-17" y="-12" width="34" height="24" rx="12"/><text y="4.5" text-anchor="middle">+${n}</text></g>`}});
 Object.keys(pos).forEach(key=>{const id=node[key][0],p=by[id],q=pos[key],a=ANC.get(id);
  const mm=nar?21:27;let meta=lab[key]?lab[key]+' family':(id===me?'You':a?'Your '+ancWord(a.g,a.sx):'')+'';meta=(meta&&p.y?meta+' · ':meta)+(p.y||'');if(lab[key]&&p.y)meta=lab[key]+' · '+p.y;if(meta.length>mm)meta=meta.slice(0,mm-1)+'…';
  const nl=wrapN(p.n,nar?15:21,nar?3:2);let y=(H-(nl.length*lh+13))/2+11.5,t='';
  nl.forEach(l=>{t+=`<text x="${W/2+2}" y="${y}" text-anchor="middle">${esc(l)}</text>`;y+=lh});
  t+=`<text class="yy" x="${W/2+2}" y="${y}" text-anchor="middle">${esc(meta)}</text>`;
  s+=`<g class="nd ped ${p.st}${ANC.has(id)?' dl':''}${id===me?' me':''}" data-id="${id}" style="--c:${LC[p.ln]||'var(--mute)'}" transform="translate(${q[0]-W/2},${q[1]-H/2})" tabindex="0" role="button" aria-label="${esc(p.n+', '+meta)}"><rect class="bx" width="${W}" height="${H}" rx="3"/><rect class="bi" x="3" y="3" width="${W-6}" height="${H-6}" rx="2"/>${t}</g>`});
 vp.innerHTML=s+hs}
function descToggle(key){cancelAnimationFrame(anim);const q0=LAY.pos[key],sx=T.x+q0[0]*T.k,sy=T.y+q0[1]*T.k;if(DS.open.has(key))DS.open.delete(key);else DS.open.add(key);
 build('all',true);limits();const q=LAY.pos[key];T.x=sx-q[0]*T.k;T.y=sy-q[1]*T.k;apply()}
// open the families along your own direct line
function descMine(){DS.open.clear();DROOT.forEach(r=>{(function go(key,id){if(!ANC.has(id)&&id!==me)return;if(!(KIDS[id]||[]).some(c=>ANC.has(c)||c===me))return;DS.open.add(key);KIDS[id].forEach(c=>go(c+'@'+key,c))})(r[0]+'@',r[0])})}
// open a path from a family line's top down to one person
function descReveal(id){const roots=new Set(DROOT.map(r=>r[0])),seen=new Set();
 const up=x=>{if(roots.has(x))return [x];if(seen.has(x))return null;seen.add(x);const p=by[x];for(const a of [p.fa,p.mo])if(a&&by[a]){const r=up(a);if(r)return [...r,x]}return null};
 const path=up(id);if(!path)return null;let key=path[0]+'@';for(let i=0;i<path.length-1;i++){DS.open.add(key);key=path[i+1]+'@'+key}return key}
function build(m,quiet){buildPed(m==='all');lastFs=0;
 $$('[data-lay]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.lay===mode)));
 $('#z-me').textContent=mode==='ped'&&root!==me?'Start':'You';$('#z-fit').setAttribute('aria-label',mode==='ped'?'Open every branch and show the whole chart':'Show the whole tree');
 if(!quiet){$('#legend-t').textContent=mode==='all'?'Like Direct line, but each family you open also shows all the brothers and sisters. Tap + to open more. Tap a name for their story.':'One row per generation, with each person’s father and mother above them. Tap a + to open more. Tap a name for their story.';
  $('#legend').classList.remove('gone')}
 if(LAY.ped){const v=d=>d===0?(root===me?['You']:[nick(by[root]),'Start']):d===1?['Parents']:d===2?['Grandparents','Grandp.']:d===3?['Great-grandparents','Great-grandp.','Great']:[genTitle(d),ord(d-2)+' great-grandp.',ord(d-2)+' great'];
  gbar.innerHTML=Array.from({length:LAY.maxD+1},(_,d)=>`<span data-v="${esc(v(d).join('|'))}"></span>`).join('')}
 gbar.hidden=!LAY.ped}
const box=()=>stage.getBoundingClientRect();
function apply(){const r=box(),m=90;
 T.x=Math.min(r.width-m,Math.max(m-LAY.w*T.k,T.x));T.y=Math.min(r.height-m,Math.max(m-LAY.h*T.k,T.y));
 vp.setAttribute('transform',`translate(${T.x.toFixed(1)},${T.y.toFixed(1)}) scale(${T.k.toFixed(4)})`);
 stage.classList.toggle('far',T.k<.45);stage.classList.toggle('vfar',T.k<.2);
 if(LAY.ped){const t0=topIn(),room=(LAY.PX-8)*T.k;[...gbar.children].forEach((el,d)=>{const y=T.y+LAY.rowY(d)*T.k,vs=el.dataset.v.split('|'),t=vs.find(w=>w.length*7.2+20<=Math.max(60,LAY.pitch*T.k-8))||vs[vs.length-1],on=T.k>.3&&y>t0+30&&y<r.height-40;el.hidden=!on;
   if(on){el.style.transform=`translateY(${y.toFixed(1)}px) translateY(-50%) rotate(180deg)`;if(el.textContent!==t)el.textContent=t}})}
 else{const fs=Math.round(Math.min(64,Math.max(20,15/T.k)));if(fs!==lastFs){lastFs=fs;svg.querySelectorAll('.lnl').forEach(t=>{t.style.fontSize=fs+'px'})}}}
function zoomAt(px,py,f){const k2=Math.min(kMax,Math.max(kMin,T.k*f));T.x=px-(px-T.x)*k2/T.k;T.y=py-(py-T.y)*k2/T.k;T.k=k2;apply()}
function limits(){const r=box();if(r.width&&r.height)kMin=Math.min(1,r.width/LAY.w,(r.height-topIn())/LAY.h)*.85}
const still=()=>window.matchMedia&&matchMedia('(prefers-reduced-motion:reduce)').matches;
function glide(to,ms){cancelAnimationFrame(anim);if(still()||ms===0){Object.assign(T,to);apply();return}
 const from={x:T.x,y:T.y,k:T.k},t0=performance.now(),d=ms||260;
 const step=now=>{const u=Math.min(1,(now-t0)/d),e=1-Math.pow(1-u,3);T.x=from.x+(to.x-from.x)*e;T.y=from.y+(to.y-from.y)*e;T.k=from.k+(to.k-from.k)*e;apply();if(u<1)anim=requestAnimationFrame(step)};
 anim=requestAnimationFrame(step)}
const topIn=()=>LAY&&LAY.ped?64:0;
function fitAll(ms){const r=box(),t=topIn(),k=Math.min(r.width/LAY.w,(r.height-t)/LAY.h)*.96;glide({k,x:(r.width-LAY.w*k)/2,y:t+(r.height-t-LAY.h*k)/2},ms)}
function mark(id){svg.querySelectorAll('.hit').forEach(n=>n.classList.remove('hit'));const n=id&&svg.querySelector(`[data-id="${id}"]`);if(n)n.classList.add('hit')}
function focusOn(id,k,ms){const q=LAY.pos[id]||(LAY.spos||{})[id];if(!q)return;const r=box(),t=topIn();k=Math.min(kMax,Math.max(kMin,k||Math.max(T.k,.8)));
 glide({k,x:r.width/2-q[0]*k,y:t+(r.height-t)/2-q[1]*k},ms);mark(String(id).split("@")[0])}
const startK=()=>box().width<700?.8:1;
// opening position: pedigree starts with the start person at the left edge, the full tree starts on you
function focusStart(ms){const r=box(),k=Math.max(kMin,startK());mark(null);
 if(LAY.ped){const q=LAY.pos[LAY.root],t=topIn(),room=r.height-t-(LAY.nar?12:64),k=Math.max(kMin,Math.min(startK(),Math.max(.72,room/LAY.h)));
  glide({k,x:r.width/2-q[0]*k,y:LAY.h*k<=room?t+(room-LAY.h*k)*.7:r.height-(LAY.nar?150:170)-(q[1]+LAY.H/2)*k},ms)}
 else glide({k,x:(LAY.nar?10:24)-(LAY.PX)*k,y:118},ms)}
function initMap(){const r=box();if(mapInit||!r.width||!r.height)return;mapInit=true;build(mode||'ped');limits();focusStart(0)}
function resetMap(){LAY=null;mapInit=false;mode='';if(view==='tree')initMap()}
function switchLay(m){if(m===mode||!mapInit)return;build(m);limits();focusStart(0)}
function showOnMap(id){if($('#app').offsetWidth<900)closePerson();setView('tree');
 requestAnimationFrame(()=>{initMap();if(!LAY)return;
  if(PED.root!==root)pedInit(root);let ok=pedReveal(id);
  if(!ok){const k=Object.keys(PED.sib||{}).find(x=>PED.sib[x].includes(id));if(k&&pedReveal(k)){PED.open.add(k);build('all',true);limits();focusOn(id,Math.max(T.k,.85),0);return}}
  build(ok?mode:mode,true);limits();focusOn(id,Math.max(T.k,.85),0)})}
// gestures: one finger moves, two fingers zoom about their midpoint, double tap zooms in
const ptr=new Map();let moved=0,pinch=null,lastTap=0;
stage.addEventListener('pointerdown',e=>{cancelAnimationFrame(anim);$('#legend').classList.add('gone');try{stage.setPointerCapture(e.pointerId)}catch(err){}
 ptr.set(e.pointerId,[e.clientX,e.clientY]);if(ptr.size===1)moved=0;
 if(ptr.size===2){const v=[...ptr.values()];pinch={d:Math.hypot(v[0][0]-v[1][0],v[0][1]-v[1][1]),m:null};moved=99}});
stage.addEventListener('pointermove',e=>{if(!ptr.has(e.pointerId)||!LAY)return;const o=ptr.get(e.pointerId),n=[e.clientX,e.clientY];ptr.set(e.pointerId,n);
 if(ptr.size===1&&!pinch){T.x+=n[0]-o[0];T.y+=n[1]-o[1];moved+=Math.abs(n[0]-o[0])+Math.abs(n[1]-o[1]);apply()}
 else if(ptr.size===2&&pinch){const v=[...ptr.values()],r=box(),d=Math.hypot(v[0][0]-v[1][0],v[0][1]-v[1][1])||1;
  const mx=(v[0][0]+v[1][0])/2-r.left,my=(v[0][1]+v[1][1])/2-r.top;
  if(pinch.m){T.x+=mx-pinch.m[0];T.y+=my-pinch.m[1]}zoomAt(mx,my,d/pinch.d);pinch.d=d;pinch.m=[mx,my]}});
const ptrUp=e=>{if(!ptr.has(e.pointerId))return;ptr.delete(e.pointerId);if(ptr.size<2)pinch=null;
 if(ptr.size===0&&LAY){
  if(moved<8&&e.type==='pointerup'){const el=document.elementFromPoint(e.clientX,e.clientY),nd=el&&el.closest?el.closest('.nd'):null,hd=el&&el.closest?el.closest('.hd'):null;
   if(T.k<.3){const r=box(),px=e.clientX-r.left,py=e.clientY-r.top,k2=startK();glide({k:k2,x:r.width/2-(px-T.x)*k2/T.k,y:r.height/2-(py-T.y)*k2/T.k},280);lastTap=0}
   else if(hd){if(hd.dataset.dtog)descToggle(hd.dataset.dtog);else pedToggle(hd.dataset.tog);lastTap=0}
   else if(nd){showTCard(nd.dataset.id);lastTap=0}
   else{const now=Date.now(),r=box();if(now-lastTap<320){const px=e.clientX-r.left,py=e.clientY-r.top,k2=Math.min(kMax,T.k*1.9);glide({k:k2,x:px-(px-T.x)*k2/T.k,y:py-(py-T.y)*k2/T.k},220);lastTap=0}else lastTap=now}}}};
stage.addEventListener('pointerup',ptrUp);
function hideTCard(){const c=$('#tcard');if(c)c.hidden=true;mark(null)}
function showTCard(id){const p=by[id];if(!p)return;const u=portOf(id),rel=relation(id);mark(id);
 $('#tcard').innerHTML=`<div class="tp">${u?`<img src="${u}" alt="">`:esc(p.n.replace(/[“”"]/g,'').charAt(0))}</div><b>${esc(p.n)}</b><small>${esc([p.y,rel].filter(Boolean).join(' · '))}</small><button class="tx" data-tclose="1" aria-label="Close">×</button><div class="tb"><button class="btn p" data-id="${id}">Open their page</button>${(p.fa||p.mo)?`<button class="btn" data-anc="${id}">Their ancestors</button>`:''}</div>`;
 $('#tcard').hidden=false}stage.addEventListener('pointercancel',ptrUp);
stage.addEventListener('wheel',e=>{if(!LAY)return;e.preventDefault();const r=box();zoomAt(e.clientX-r.left,e.clientY-r.top,Math.exp(-e.deltaY*(e.ctrlKey?.01:.0016)))},{passive:false});
['gesturestart','gesturechange','gestureend'].forEach(t=>stage.addEventListener(t,e=>e.preventDefault()));
svg.addEventListener('keydown',e=>{if(e.key!=='Enter'&&e.key!==' '||!e.target.closest)return;const hd=e.target.closest('.hd'),nd=e.target.closest('.nd');
 if(hd){e.preventDefault();if(hd.dataset.dtog)descToggle(hd.dataset.dtog);else pedToggle(hd.dataset.tog,true)}else if(nd){e.preventDefault();openPerson(nd.dataset.id)}});
new ResizeObserver(()=>{if(view!=='tree')return;if(!mapInit)initMap();else{limits();apply()}}).observe(stage);

// ---------- stories: how a person is related to whoever is using the page ----------
const SETH='seth-mcintyre',STORYWHO=['seth-mcintyre','megan-mcintyre','robert-llewellyn-mcintyre','deborah-donahue','susan-eleanor-mcintyre','donna-jones'].filter(i=>by[i]);
const upC=new Map(),upOf=id=>{let m=upC.get(id);if(!m){m=upMap(id);upC.set(id,m)}return m};
const CARD=['','first','second','third','fourth','fifth','sixth','seventh','eighth','ninth','tenth'],TIMES=['','once','twice','three times','four times','five times','six times','seven times','eight times','nine times','ten times'];
const firstName=id=>{const n=by[id].n,m=n.match(/“([^”]+)”/);return m?m[1]:n.split(' ')[0]};
// kin(v,id,down,sx): what the person `down` generations below `id` is to v ('' if no blood tie)
function kin(v,id,down,sx){
 const uv=upOf(v),ux=upOf(id);let best=null;
 ux.forEach((x,k)=>{const m=uv.get(k);if(m){const s=x.g+m.g;if(!best||s<best.s)best={s,d:x.g+down,g:m.g}}});
 if(!best)return '';
 const d=best.d,g=best.g,w=(m,f,n)=>sx==='m'?m:sx==='f'?f:n;
 if(d===0)return g===0?'':ancWord(g,uv.get(id).sx);
 if(g===0)return d===1?w('son','daughter','child'):d===2?w('grandson','granddaughter','grandchild'):'descendant';
 if(d===1){
  if(g===1){const a=by[v],b=by[id],half=!down&&a.fa&&a.mo&&b.fa&&b.mo&&((a.fa===b.fa)!==(a.mo===b.mo));return (half?'half-':'')+w('brother','sister','brother or sister')}
  const u=w('uncle','aunt','aunt or uncle');
  return g===2?u:g===3?'great-'+u:g===4?'great-grand'+u:g===5?'great-great-grand'+u:ord(g-3)+' great-grand'+u}
 if(g===1)return (d===2?'':d===3?'great-':'great-great-')+w('nephew','niece','niece or nephew');
 const deg=Math.min(d,g)-1,rem=Math.abs(d-g);
 return (CARD[deg]||ord(deg))+' cousin'+(rem?', '+(TIMES[rem]||rem+' times')+' removed':'')}
// the viewer's own tie first, then their husband's or wife's, then Seth's
function kinFor(v,id,down,sx){
 let r=kin(v,id,down,sx);if(r)return [v,r];
 for(const s of by[v].sp||[]){if(by[s.id]){r=kin(s.id,id,down,sx);if(r)return [s.id,r]}}
 r=kin(SETH,id,down,sx);return r?[SETH,r]:null}
const storyWho=()=>VIEWERS.includes(root)?root:SETH;
// a person's sex, when the story doesn't say: from being someone's father or mother, a spouse's, or a first name that only men or only women carry in the tree
const SEXC=(()=>{const m={},fn=n=>(n||'').replace(/^(Capt|Col|Lt|Maj|Rev|Dr|Gen|Sir|Mr|Mrs|Hon|Judge|Gov)\.?\s+/g,'').split(/[\s“"]/)[0].toLowerCase(),nm={};
 P.forEach(p=>{if(p.fa&&by[p.fa])m[p.fa]='m';if(p.mo&&by[p.mo])m[p.mo]='f'});
 P.forEach(p=>{if(!m[p.id])(p.sp||[]).forEach(s=>{const o=m[s.id];if(o)m[p.id]=o==='m'?'f':'m'})});
 P.forEach(p=>{if(m[p.id]){const f=fn(p.n);if(f){nm[f]=nm[f]||{m:0,f:0};nm[f][m[p.id]]++}}});
 const BM=new Set(['adam','atlas','andrew','andreas','robert']),BF=new Set(['joyce','temperance']);
 P.forEach(p=>{if(!m[p.id]){const f=fn(p.n),c=nm[f];if(c&&c.m>=3*c.f&&c.m)m[p.id]='m';else if(c&&c.f>=3*c.m&&c.f)m[p.id]='f';else if(BM.has(f))m[p.id]='m';else if(BF.has(f))m[p.id]='f'}});return m})();
function fillStories(){const v=storyWho();
 $$('#v-stories [data-rel],#v-places [data-rel]').forEach(el=>{const d=el.dataset,r=kinFor(v,d.rel,+d.down||0,d.sx||(+d.down?null:SEXC[d.rel]));
  el.textContent=r?firstName(r[0])+'’s '+r[1]+(d.pl!=null?'s':''):'a relative'});
 $('#st-name').textContent=nick(by[v]);
 $('#st-who').innerHTML=STORYWHO.map(i=>`<button class="chip" data-start="${i}" aria-pressed="${i===v}">${esc(firstName(i))}</button>`).join('')}
document.addEventListener('toggle',e=>{const d=e.target;if(!d.classList||!d.classList.contains('tale')||d.open)return;
 const vw=d.closest('.view'),dy=d.getBoundingClientRect().top-vw.getBoundingClientRect().top;if(dy<8)vw.scrollTop+=dy-8},true);

// ---------- places: four groups, and which places each person is tied to ----------
const PSEG=[['there','Still there'],['graves','Graves'],['battles','Battlefields'],['gone','Gone']],PSEGN=Object.fromEntries(PSEG);
const PLACES={};let pseg='there';
$$('#v-places .tale').forEach(d=>{const t=d.querySelector('.h').textContent,seen=new Set();
 d.querySelectorAll('[data-id],[data-rel]').forEach(el=>{const i=el.dataset.id||el.dataset.rel;if(by[i]&&!seen.has(i)){seen.add(i);(PLACES[i]=PLACES[i]||[]).push([d.id,t,d.dataset.g])}})});
function setSeg(g){pseg=g;
 $('#pl-seg').innerHTML=PSEG.map(([k,l])=>`<button data-seg="${k}" aria-pressed="${k===g}">${l}<b>${$$('#v-places .tale[data-g="'+k+'"]').length}</b></button>`).join('');
 $$('#v-places .tale').forEach(d=>{d.hidden=d.dataset.g!==g;if(d.hidden)d.open=false})}
function openPlace(pid){const d=document.getElementById(pid);if(!d)return;{const q=$('#plq');if(q&&q.value){q.value='';$('#pl-seg').hidden=false;$('#pl-none').hidden=true}}closePerson();setView('places');setSeg(d.dataset.g);d.open=true;
 requestAnimationFrame(()=>{const vw=$('#v-places');vw.scrollTop+=d.getBoundingClientRect().top-vw.getBoundingClientRect().top-8})}

// ---------- start-person picker: type any name ----------
const startIn=$('#start'),startList=$('#start-list');
const norm=s=>s.toLowerCase().replace(/[“”"'.,()]/g,'');
function sugg(){const raw=startIn.value.trim(),q=norm(raw);
 const item=(p,yr)=>`<button role="option" data-start="${p.id}"><b>${esc(p.n)}</b>${yr&&p.y?`<span>${esc(p.y)}</span>`:''}</button>`;
 let h;
 if(!q||raw===by[root].n)h='<p class="hd">Family today</p>'+VIEWERS.map(i=>item(by[i],0)).join('')+`<p class="hd">Or type any of the ${P.length} names</p>`;
 else{const ws=q.split(/\s+/),r=everyone.filter(p=>{const n=norm(p.n);return ws.every(w=>n.includes(w))}).slice(0,12);
  h=r.length?r.map(p=>item(p,1)).join(''):'<p class="hd">No one by that name. Try fewer letters.</p>'}
 startList.innerHTML=h;startList.hidden=false;startIn.setAttribute('aria-expanded','true')}
function closeSugg(){startList.hidden=true;startIn.setAttribute('aria-expanded','false');startIn.value=by[root].n}
function setStart(id){
 if(VIEWERS.includes(id)&&id!==me){me=id;ANC=upMap(me);relCache.clear();try{localStorage.setItem('ft-me',me)}catch(e){}renderPeople();if(person)renderPerson(person)}
 root=id;lineKey='';startList.hidden=true;startIn.setAttribute('aria-expanded','false');
 if(document.activeElement===startIn)startIn.blur();
 renderAnc();resetMap();fillStories();$('#v-ancestors').scrollTop=0}
function fitSugg(){const vv=window.visualViewport,h=(vv?vv.height:innerHeight)-startIn.getBoundingClientRect().bottom-16;startList.style.maxHeight=Math.max(150,Math.min(h,innerHeight*.5,430))+'px'}
startIn.addEventListener('focus',()=>{startIn.value='';sugg();const v=$('#v-ancestors');v.scrollTop=Math.max(0,startIn.getBoundingClientRect().top-v.getBoundingClientRect().top+v.scrollTop-40);fitSugg()});
if(window.visualViewport)visualViewport.addEventListener('resize',()=>{if(!startList.hidden)fitSugg()});
startIn.addEventListener('input',sugg);
startIn.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();const b=startIn.value.trim()&&startList.querySelector('[data-start]');if(b)setStart(b.dataset.start);else startIn.blur()}else if(e.key==='Escape')startIn.blur()});
startIn.addEventListener('blur',()=>setTimeout(()=>{if(document.activeElement!==startIn)closeSugg()},200));
startList.addEventListener('mousedown',e=>e.preventDefault());

// ---------- wiring ----------
document.addEventListener('click',e=>{const t=e.target.closest('button');if(!t)return;const d=t.dataset;
 if(t.id==='d-back'){closeDoc();return}
 if(d.doc){openDoc(d.doc);return}
 if(t.id==='p-back'){backPerson();return}
 if(t.id==='p-close'){closePerson();return}
 if(t.id==='anc-reset'){setStart(me);return}
 if(d.start){setStart(d.start);return}
 if(d.sclose){t.closest('details').open=false;return}
 if(d.seg){setSeg(d.seg);return}
 if(d.place){openPlace(d.place);return}
 if(t.closest('.tabs')||t.closest('.vseg')){closeDoc();closePerson();const nv=d.tab&&LASTV[d.tab]?LASTV[d.tab]:d.v;const cur=$('#v-'+view);if(cur)VY[view]=cur.scrollTop;VHIST.length=0;vback=true;setView(nv);if(t.closest('.tabs'))$('#v-'+nv).scrollTop=0;$$('.vbar').forEach(e=>e.hidden=true);return}
 if(d.tab&&LASTV[d.tab]){closeDoc();closePerson();setView(view!==LASTV[d.tab]&&TABOF[view]===d.tab?view:LASTV[d.tab]);return}
 if(d.v){closeDoc();closePerson();setView(d.v);$('#v-'+d.v).scrollTop=0;return}
 if(d.tclose){hideTCard();return}
 if(d.vback){const pv=VHIST.pop()||'home';vback=true;setView(pv);return}
 if(d.cexp){t.nextElementSibling.hidden=false;t.remove();return}
 if(d.hstory){openStory(+d.hstory);return}
 if(d.go){setView(d.go);if(d.go==='people')$('#q').focus();return}
 if(d.line!=null){lineKey=d.line;renderAnc();return}
 if(d.follow){const l=LINES.find(x=>x.k===d.follow);setStart(l.ids[l.ids.length-1]);lineKey=l.k;renderAnc();return}
 if(d.pf){pf=d.pf;$$('[data-pf]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.pf===pf)));renderPeople();return}
 if(d.lay){switchLay(d.lay);return}
 if(d.z){if(!LAY)return;const r=box();if(d.z==='fit'){if(!pedAllOpen()){Object.keys(PED.dep).forEach(i=>{if(PED.par[i].length)PED.open.add(i)});build('ped',true);limits()}fitAll()}
  else if(d.z==='me'){focusStart()}else{const f=d.z==='in'?1.6:1/1.6,k2=Math.min(kMax,Math.max(kMin,T.k*f)),px=r.width/2,py=r.height/2;glide({k:k2,x:px-(px-T.x)*k2/T.k,y:py-(py-T.y)*k2/T.k},200)}return}
 if(d.map){showOnMap(d.map);return}
 if(d.anc){closePerson();setView('ancestors');setStart(d.anc);return}
 if(d.id){closeDoc();openPerson(d.id);return}});
$('#q').addEventListener('input',renderPeople);
document.addEventListener('keydown',e=>{if(e.key!=='Escape')return;if(!$('#docv').hidden)closeDoc();else if(person!=null)backPerson()});
function route(){const h=decodeURIComponent(location.hash.slice(1));closeDoc();
 if(by[h]){if(person!==h)openPerson(h,{quiet:true})}
 else if(!h&&view!=='home'){if(person!=null){person=null;stack.length=0;$('#person').hidden=true;$('#app').classList.remove('has-person')}setView('home')}
 else if(VIEWS.includes(h)){if(person!=null){person=null;stack.length=0;$('#person').hidden=true;$('#app').classList.remove('has-person')}if(view!==h)setView(h)}}
window.addEventListener('hashchange',route);

{const yrs=[];P.forEach(p=>{const m=(p.y||'').match(/(?<!\d)\d{3,4}(?!\d)/g);if(m)m.forEach(v=>{v=+v;if(v>=500&&v<=2100)yrs.push(v)})});const first=yrs.length?Math.min(...yrs):635;$('#count').textContent=`${P.length} people (${first}–${new Date().getFullYear()})`;}
$('#srcs').innerHTML=Object.keys(S).map(k=>`<li><a href="${esc(S[k][1])}" target="_blank" rel="noopener">${esc(S[k][0])}</a>${docBtn(k)}</li>`).join('');
$('#doclist').innerHTML=Object.keys(DOCS).map(k=>`<button class="row prow" data-doc="${k}"><svg class="pin" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 3h9l4 4v14H6z"/><path d="M14 3v5h5M9 12h7M9 16h7"/></svg><span><span class="rn">${esc(DOCS[k].querySelector('h2').textContent)}</span><span class="rm">${esc(DOCS[k].dataset.meta||'')}</span></span>${CHEV}</button>`).join('');
const IC={tree:'<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M12 21v-7"/><path d="M12 14l-3-3M12 15l3.5-3.5"/><path d="M7.5 15.5a4 4 0 0 1-.9-7.6 5.5 5.5 0 0 1 10.8 0 4 4 0 0 1-.9 7.6z"/></svg>',anc:'<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><rect x="8" y="3" width="8" height="5" rx="1"/><rect x="2" y="16" width="8" height="5" rx="1"/><rect x="14" y="16" width="8" height="5" rx="1"/><path d="M12 8v4M6 16v-4h12v4"/></svg>',
 map:'<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6.5l6-2.5 6 2.5 6-2.5v13.5l-6 2.5-6-2.5-6 2.5z"/><path d="M9 4v13.5M15 6.5V20"/></svg>',
 st:'<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M12 6.6C10 5.2 7 4.7 4 5.1v13.5c3-.4 6 .1 8 1.5 2-1.4 5-1.9 8-1.5V5.1c-3-.4-6 .1-8 1.5z"/><path d="M12 6.6v13.5"/></svg>',
 pl:'<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M12 21s-6.5-6.1-6.5-11a6.5 6.5 0 0 1 13 0c0 4.9-6.5 11-6.5 11z"/><circle cx="12" cy="10" r="2.4"/></svg>',
 ph:'<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="14" rx="1.5"/><circle cx="9" cy="10" r="2"/><path d="M21 16l-5-5-8 8"/></svg>',
 q:'<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/></svg>'};
function srcCount(){const nm=u=>u.replace(/[.,;]+$/,'').replace(/^http:/,'https:').replace(/\/$/,''),U=new Set(),N=new Set(),add=t=>{for(const m of String(t||'').matchAll(/https?:\/\/[^\s"'<>\])]+/g)){if(!/google\.com\/maps/.test(m[0]))U.add(nm(m[0].replace(/&amp;/g,'&')))}};
 P.forEach(p=>{(p.bio||[]).forEach(add);(p.cf||[]).forEach(c=>c[1]?add(c[1]):N.add(c[0]))});Object.values(S).forEach(x=>x[1]?add(x[1]):N.add(x[0]));
 ['#v-stories','#v-places'].forEach(q=>{const e=$(q);if(e)add(e.innerHTML)});return U.size+N.size}
function renderHome(){const tales=$$('#v-stories details.tale'),places=$$('#v-places details.tale').length,day=Math.floor(Date.now()/864e5);
 const anc=ANC.size-1,gens=Math.max(0,...[...ANC.values()].map(v=>v.g));
 const yrs=[];P.forEach(p=>{const m=(p.y||'').match(/(?<!\d)\d{3,4}(?!\d)/g);if(m)m.forEach(v=>{v=+v;if(v>=500&&v<=2100)yrs.push(v)})});const first=yrs.length?Math.min(...yrs):'';
 const arms=PH.find(x=>x.f==='ph/fam_mcintyre_arms.jpg');
 const n=tales.length>1?1+day%(tales.length-1):0,t=tales[n];
 const tk=t&&t.querySelector('.sub'),th=t&&t.querySelector('.h');
 const pool=PH.filter(x=>x.f&&x.pt&&x.ids.some(i=>ANC.has(i)));const pick=[];for(let i=0;i<Math.min(10,pool.length);i++)pick.push(pool[(day*7+i*13)%pool.length]);
 const album=[...new Set(pick)];
 const go=(attr,ic,b,sp,w)=>`<button ${attr}${w?' class="wide"':''}>${ic}<b>${b}</b><span>${sp}</span></button>`;
 $('#home').innerHTML=`<h2>The McIntyre Family Genealogy</h2>`+(arms?`<button class="hm-arms" data-ph="${arms.i}" aria-label="The McIntyre coat of arms"><img src="crest.webp" alt=""></button>`:'')+

  `<div class="hm-stats"><span><b>${P.length.toLocaleString()}</b> Ancestors &amp; their siblings, Going back <b>${gens}</b> generations</span>${first?`<span class="hm-yrs">(${first}–2002)</span>`:''}<span class="hm-yrs">Built from over ${(Math.floor(srcCount()/100)*100).toLocaleString()} sources</span></div>`+
  `<div class="hm-h">Start here</div><div id="hm-pick"></div>`+
  `<div class="hm-h">How to use this app</div><p class="hm-sub hm-how-lead">Use the tabs at the bottom of the screen to move around.</p><ul class="hm-how">`+
  [[IC.q,'Search','Search for any ancestor or their sibling.'],
   [IC.tree,'Family tree','View your family tree and follow each branch.'],
   [IC.st,'Stories','Read '+tales.length+' unique, true stories about your ancestors.'],
   [IC.pl,'Places','View '+places+' locations on a map, see their photos, and read about each location and its link to your family.'],
   [IC.ph,'Photos','View over '+(Math.floor(PH.filter(x=>x.f).length/100)*100).toLocaleString()+' photos of people, locations, maps and documents, all linked to your family.']].map(([ic,b,sp])=>`<li>${ic}<b>${b}</b><span>${sp}</span></li>`).join('')+`</ul>`+
  (t?`<div class="hm-h">A story to read</div><div class="hm-rot"><div class="hm-story">${hmStory(n)}</div></div>`:'')+
  (album.length?`<div class="hm-h">From the album</div><div class="hm-rot"><div class="hm-album">${hmAlbum(album)}</div></div><button class="linkbtn hm-more" data-v="photos">See all photos</button>`:'')+
  `<div class="hm-h">About</div><p class="hm-sub" style="font-size:16px">How this tree was built, what each mark means, and every source used.</p><button class="btn" data-v="notes">How to read this tree</button>`;
 {const pk=document.querySelector('.pick'),sl=$('#hm-pick');if(pk&&sl)sl.appendChild(pk)}
 pkScan($('#home'));hmRotate(n,day,pool)}
function hmStory(n){const t=$$('#v-stories details.tale')[n];if(!t)return'';const tk=t.querySelector('.sub'),th=t.querySelector('.h');
 return `<div class="k">${esc((t.querySelector('.tg')||{}).textContent||'Family story')}</div><h3>${esc(th.textContent)}</h3>${tk?`<p>${esc(tk.textContent)}</p>`:''}<button class="btn p" data-hstory="${n}">Read the story</button>`}
function hmAlbum(a){return a.map(x=>`<button data-ph="${x.i}"><img loading="lazy" src="${pkSrc(x.f)}" data-f="${esc(x.f)}" alt=""><span>${esc(by[x.ids.find(i=>ANC.has(i))]?nick(by[x.ids.find(i=>ANC.has(i))]):'')}</span></button>`).join('')}
let HMT=[],HM_TOUCH=0;
function hmSwap(el,html){if(!el)return;el.classList.add('hm-out');setTimeout(()=>{el.innerHTML=html;pkScan(el);el.scrollLeft=0;el.classList.remove('hm-out');el.classList.add('hm-in');void el.offsetWidth;el.classList.remove('hm-in')},450)}
function hmRotate(n,day,pool){HMT.forEach(h=>{clearInterval(h);clearTimeout(h)});HMT=[];const tales=$$('#v-stories details.tale');
 const live=()=>view==='home'&&!document.hidden;
 const alb=$('#home .hm-album');if(alb)['touchstart','pointerdown','wheel','scroll'].forEach(e=>alb.addEventListener(e,()=>{HM_TOUCH=Date.now()},{passive:true}));
 let sn=n;if(tales.length>1)HMT.push(setInterval(()=>{if(!live())return;sn=1+(sn%(tales.length-1));hmSwap($('#home .hm-story'),hmStory(sn))},15000));
 let off=0;if(pool.length>10)HMT.push(setTimeout(()=>HMT.push(setInterval(()=>{if(!live()||Date.now()-HM_TOUCH<10000)return;off++;const a=[];for(let i=0;i<10;i++)a.push(pool[(day*7+(off*10+i)*13)%pool.length]);hmSwap($('#home .hm-album'),hmAlbum([...new Set(a)]))},15000)),7500))}
renderAnc();renderPeople();fillStories();setSeg('there');renderHome();route();if(!location.hash)setView('home');

// ---- Photos ----
function phNames(x){const n=x.ids.filter(id=>by[id]).map(id=>nick(by[id]));return n.length?(n.length>3?n.slice(0,3).join(', ')+' +'+(n.length-3)+' more':n.join(', ')):''}
function phCard(x){const nm=phNames(x);return `<button class="phc" data-ph="${x.i}"><img loading="lazy"${x.w&&x.h?` width="${x.w}" height="${x.h}"`:''} src="${pkSrc(x.f)}" data-f="${esc(x.f)}" alt="${esc(x.c)}"><span>${esc(x.c.length>90?x.c.slice(0,88)+'…':x.c)}${x.d?' · '+esc(x.d):''}${nm?`<em>${esc(nm)}</em>`:''}</span></button>`}
function phLink(x){return `<li><a href="${esc(x.u)}" target="_blank" rel="noopener">${esc(x.c)}</a><small>${[x.d,x.by].filter(Boolean).map(esc).join(' · ')}${x.ids.length?' · '+x.ids.slice(0,4).map(id=>by[id]?esc(by[id].n):'').filter(Boolean).join(', '):''}</small></li>`}
function phBlock(list){const s=list.filter(x=>x.f),l=list.filter(x=>!x.f&&x.u);if(!s.length&&!l.length)return '';
 return (s.length?`<div class="phstrip">${s.map(phCard).join('')}</div>`:'')+(l.length?`<ul class="phlinks">${l.slice(0,12).map(x=>`<li><a href="${esc(x.u)}" target="_blank" rel="noopener">${esc(x.c)}</a></li>`).join('')}</ul>`:'')}
function phPortrait(id){const x=PH.find(x=>x.pt&&x.f&&x.ids[0]===id)||PH.find(x=>x.pt&&x.f&&x.ids.includes(id));return x?`<button class="pport" data-ph="${x.i}" aria-label="Portrait of ${esc(by[id].n)}"><img src="${pkSrc(x.f)}" data-f="${esc(x.f)}" alt=""></button>`:''}
function stPerson(id){const ts=[...document.querySelectorAll('#v-stories details.tale')].filter(d=>d.querySelector('.sbody a[href="#'+id+'"],.sbody [data-id="'+id+'"]'));
 if(!ts.length)return'';return `<h3>Stories</h3><ul class="srcl">${ts.map((d,i)=>`<li><a href="#" data-stn="${[...document.querySelectorAll('#v-stories details.tale')].indexOf(d)}">${esc(d.querySelector('.h').textContent)}</a></li>`).join('')}</ul>`}
function openStory(n){const d=document.querySelectorAll('#v-stories details.tale')[n];if(!d)return;closePerson();setView('stories');d.open=true;
 requestAnimationFrame(()=>{const vw=$('#v-stories');vw.scrollTop+=d.getBoundingClientRect().top-vw.getBoundingClientRect().top-8})}
document.addEventListener('click',e=>{const a=e.target.closest('[data-stn]');if(a){e.preventDefault();openStory(+a.dataset.stn)}},true);
function plPerson(id){const ts=[...document.querySelectorAll('#v-places details.tale[id]')].filter(d=>d.querySelector('.sbody a[href="#'+id+'"],.sbody [data-id="'+id+'"]'));
 if(!ts.length)return'';return `<h3>Places</h3><ul class="srcl">${ts.map(d=>`<li><a href="#" data-plk="${d.id}">${esc(d.querySelector('.h').textContent)}</a></li>`).join('')}</ul>`}
document.addEventListener('click',e=>{const a=e.target.closest('[data-plk]');if(a){e.preventDefault();openPlace(a.dataset.plk)}},true);
function phPerson(id){const b=phBlock(PH.filter(x=>x.ids.includes(id)));return b?`<h3>Photos</h3>${b}`:''}
function phOpen(i){const x=PH[i];if(!x)return;$('#lb-img').src=x.f?pkSrc(x.f):'';if(x.f)pkURL(x.f).then(u=>{if(PH[i]===x)$('#lb-img').src=u});$('#lb-img').alt=x.c;$('#lb-img').hidden=!x.f;
 const ppl=x.ids.filter(id=>by[id]).map(id=>`<a href="#${id}" data-pid="${id}">${esc(by[id].n)}</a>`).join(', ');
 $('#lb-t').innerHTML=`${esc(x.c)}<small>${[x.d,x.by].filter(Boolean).map(esc).join(' · ')}</small>${ppl?`<small>People: ${ppl}</small>`:''}${x.pl&&document.getElementById(x.pl)?`<small>Place: <a href="#" data-plc="${x.pl}">${esc(document.getElementById(x.pl).querySelector('.h').textContent)}</a></small>`:''}${x.u?`<small><a href="${esc(x.u)}" target="_blank" rel="noopener">Where this picture comes from</a></small>`:''}`;
 $('#lb').hidden=false;$('#lb-x').focus()}
function phClose(){$('#lb').hidden=true;$('#lb-img').src=''}
// year of what a picture shows: the record's own date; gravestones by the death year; places by when the family was there
const yrs=s=>(String(s||'').match(/\b(1[5-9]\d\d|20[0-2]\d)\b/g)||[]).map(Number);
const life=id=>{const p=by[id];if(!p)return null;const b=yrs(p.b)[0]||yrs(p.y)[0],d=yrs(p.d)[0]||yrs(p.y)[1];return{b,d}};
function phYear(x){const c=x.c||'',dy=yrs(x.d),L=x.ids.map(life).filter(Boolean);
 if(/grave|headstone|tombstone|gravestone|burial|buried|cemetery stone|memorial stone/i.test(c)){const d=L.map(l=>l.d).filter(Boolean);if(d.length)return Math.min(...d)}
 const place=/church|house|home|courthouse|marker|monument|memorial|cemetery|graveyard|site of|view of|ruins|farm|plantation|chapel|street|village|town|river|creek|spring|station|mill|tavern|school|hall|building|map/i.test(c);
 const old=dy.filter(y=>y<1990);
 if(place||!dy.length){const m=L.map(l=>l.b&&l.d?Math.round((l.b+l.d)/2):l.d||(l.b?l.b+30:null)).filter(Boolean);if(m.length)return Math.min(...m);if(old.length)return Math.min(...old);return dy.length?Math.min(...dy):null}
 return Math.min(...dy)}
PH.forEach(x=>{x.yr=phYear(x)});
// documents (records, pages, letters) vs photos (people, places, gravestones, pictures)
const PH_SD=/\b(booklet|printout|buys|bought|sells?|close view|family tree|baptized|story of|story|makes over|visit home|memoir|note|sheet|close-up|justices|suits?|died|answers|orders?|proof|copy|study|story|sketch of|announc\w*|wills?|deeds?|court|register|census|bonds?|bible|typescript|typed|transcri\w*|pages?|index|clipping|newspapers?|obituary|letters?|lease|patents?|statements?|depositions?|jury|inventory|accounts?|list|report|article|chart|form|screenshot|pdf|power of attorney|sells|sold|gives|gave|tax|minutes|licen[cs]e|certificate|baptisms?|marriages?|funeral|service|record|records|order|petition|grant|indenture|signature|signed|abstract|notice|gazette|ledger|receipt|probate|entry|entries|journal|manuscript|book|survey|plat|warrant|muster|pension|essay|draft|title page|notes|memo|agreement|codicil|estate|summons|writ|suit|lawsuit|appraisal|parish|vestry|visitation|pedigree|ahnentafel|genealogy|history of|biography|family record|death record|birth record|military|passenger|naturali[sz]\w*|passport|draft card|yearbook|diploma|program|announcement|invitation|telegram)\b/i;
const PH_SP=/\b(churchyard|headstones?|gravestones?|grave|graves|tombstones?|tomb|markers?|portraits?|painting|painted|miniature|snapshot|photographs? of (him|her|them|the family|a man|a woman)|studio photo|church|chapel|house|home|courthouse|arms|crest|badge|monument|memorial|statue|plaque|tablet|ruins|castle|hall|farm|plantation|cemetery|graveyard|river|creek|spring|view|landscape|street|building|bridge|mill|tavern|school|mansion|cabin|log|barn|window|stained glass|sketch|drawing|engraving|silhouette|daguerreotype|tintype|wedding photo|group photo|family photo|map|maps)\b/i;
const PH_FORCE_DOC=[/^TALIAFERRO FAMILY \//];
const PH_KEY_PH=new Set(["https://www.oocities.org/heartland/meadows/9791/pics1.htm","https://www.hmdb.org/m.asp?m=30181","ph/plsrc_43.jpg","ph/b19.jpg","ph/p48.jpg","ph/b410.jpg","https://www.cestujlevne.com/pruvodce/portugalsko/pico/santa-barbara","https://en.wikipedia.org/wiki/Burlington_(Aylett,_Virginia)","https://www.dhr.virginia.gov/?p=14616","https://www.greybeardrealty.com/property/90-cumberland-avenue-asheville-nc-28801/10408376/","ph/p141.jpg","https://www.loc.gov/item/va0599","ph/p205.jpg","ph/p208.jpg","ph/p214.jpg","https://archive.org/details/rockymountgatewa00rock","https://her.highland.gov.uk/Monument/MHG4073","https://trove.scot/place/99415","https://civilwartalk.com/threads/escape-from-fort-fisher.133390/","https://history.navy.mil/our-collections/photography/numerical-list-of-images/nhhc-series/nh-series/NH-50000/NH-50469-KN.html","https://tompkins.historyforge.net/buildings/3998","https://tompkins.historyforge.net/buildings/3047","https://tompkins.historyforge.net/buildings/3110","ph/b322.jpg","https://www.pritzkermilitary.org/node/590","ph/p313.jpg","ph/p314.jpg","ph/plsrc_23.jpg","https://www.dhr.virginia.gov/historic-registers/098-0026/","ph/b24.jpg","ph/p350.jpg","ph/b44.jpg","ph/pt1_1.jpg","ph/pt1_2.jpg","ph/plsrc_31.jpg","ph/plsrc_34.jpg","ph/plsrc_35.jpg","ph/plsrc_49.jpg","ph/plsrc_52.jpg","ph/plsrc_53.jpg","ph/plsl_1.jpg","ph/fsb1p_66.jpg","ph/fs6p_6.jpg","ph/fs6p_7.jpg","ph/fs6p_8.jpg","ph/fs7p_8.jpg","ph/fsb4p_11.jpg","ph/fsb4p_23.jpg","ph/fs9p_10.jpg","ph/pc2_29.jpg","ph/pc2_52.jpg","ph/pc3_99.jpg","https://www.lykensvalley.org/?p=51785","https://commons.wikimedia.org/wiki/File:Jersey,_IL_County_courthouse_19th_century.JPG","https://commons.wikimedia.org/wiki/File:Colebrook_NH.JPG","ph/p325.jpg","ph/fsb1p_65.jpg","ph/fs6p_3.jpg","ph/b317.jpg","https://www.weku.org/podcast/off-the-beaten-path-with-sam-dick/2022-11-23/saving-choctaw-academy","ph/p293.jpg","https://wiki.riteme.site/wiki/File:Starke_Louisiana_Brigade_fighting_with_stones_at_the_embankment_near_the_Deep_Cut.jpg","https://www.loc.gov/item/2017647768","https://www.abmc.gov/multimedia/u-s-soldiers-fire-on-german-forces-encircling-bastogne","https://rocklib.omeka.net/items/show/4944","https://visitculpeperva.com/uncovered-content/quest-for-religious-freedom-baptists-on-davis-street","ph/b37.jpg","ph/plsrc_15.jpg","ph/plsrc_16.jpg","ph/plsrc_33.jpg","ph/plsrc_42.jpg","ph/plsrc_51.jpg","ph/fs4p_5.jpg","ph/fsb1p_10.jpg","ph/fsb1p_32.jpg","ph/fsb4p_10.jpg","ph/fsb7p_1.jpg","ph/fsb8p_12.jpg","ph/pc1_55.jpg","ph/pc1_57.jpg","ph/pc1_60.jpg","ph/p142.jpg","ph/b316.jpg","ph/p292.jpg","ph/p301.jpg","ph/plsrc_17.jpg","ph/plsrc_25.jpg","ph/plsrc_29.jpg","ph/fs8p_12.jpg","ph/fs11p_47.jpg","ph/fs11s_1.jpg","ph/fs11s_3.jpg","ph/fs11s_3_2.jpg","ph/fs11s_3_3.jpg","ph/fs11s_3_4.jpg","ph/fs11s_3_5.jpg","ph/fs11s_3_6.jpg","ph/fs11s_3_7.jpg","ph/fs11s_4.jpg","ph/fs11s_4_3.jpg","ph/fs11s_6.jpg","ph/fs11s_6_2.jpg","ph/fs11s_6_3.jpg","ph/fs11s_6_5.jpg","ph/fs11s_6_6.jpg","ph/fs11s_6_7.jpg","ph/fsb8p_7.jpg","ph/fsb8p_20.jpg","ph/pc1_52.jpg","ph/pc1_53.jpg","ph/pc2_39.jpg","ph/pc3_75.jpg"]),PH_KEY_DOC=new Set(["https://archive.org/details/battlesleadersof03john/page/319/mode/2up", "\"from 1 January 1638 to 1700\"", "1741 to 1750 (the years on the map)", "6 January 2022 (comment)", "2025 (added)", "ph/pa2d_28.jpg"]);
const phIsDoc=x=>{const c=x.c||'',kk=x.f||x.u;if(PH_KEY_PH.has(kk))return false;if(PH_KEY_DOC.has(kk))return true;if(x.pg||PH_FORCE_DOC.some(r=>r.test(c)))return true;const subj=c.split(/[:(,;.]| - | – | — /)[0];
 if(/\b(left to right|wearing|in (a |her |his )?(hat|hats|dress|uniform|suit|coat)|graduation|portrait|standing since|aerial)\b/i.test(c)&&!/\b(will|deed|bond|register|page|typed|clipping)\b/i.test(subj))return false;
 if(PH_SD.test(subj))return true;if(PH_SP.test(subj))return false;
 if(/^(headstone|gravestone|tombstone|grave|portrait|photo of (him|her)|black-and-white|colou?r photo|snapshot|outdoor|studio|upright|flat|marble|granite|bronze)/i.test(c))return false;
 if(PH_SD.test(c))return true;if(PH_SP.test(c))return false;return !PH_SP.test(c)&&!/\b(photo|picture|image of (a|the) (man|woman|house))\b/i.test(c)};
PH.forEach(x=>{x.doc=phIsDoc(x)});
const cent=y=>y==null?'Date unknown':(Math.floor(y/100)*100)+'s';
const phGroups=(S,L)=>{L=L||[];const k=x=>cent(x.yr),keys=[...new Set([...S,...L].sort((a,b)=>(a.yr??1e4)-(b.yr??1e4)).map(k))];
 return keys.map(c=>{const sh=S.filter(x=>k(x)===c).sort((a,b)=>(a.yr??1e4)-(b.yr??1e4)),ln=L.filter(x=>k(x)===c).sort((a,b)=>(a.yr??1e4)-(b.yr??1e4));
  return `<h3 class="phcent">${c}</h3>`+(sh.length?`<div class="phgrid">${sh.map(phCard).join('')}</div>`:'')+[[ln.filter(x=>!x.doc),'images'],[ln.filter(x=>x.doc),'documents']].map(([a,w])=>a.length?`<h4 class="phmore">More ${w} from the ${c==='Date unknown'?'unknown years':c}</h4><ul class="phlist">${a.map(phLink).join('')}</ul>`:'').join('')}).join('')};
{const g=$('#ph-grid');g.innerHTML=phGroups(PH.filter(x=>x.f),PH.filter(x=>!x.f&&x.u));
 let phk='show';const phk2={ph:true,doc:true};const norm=v=>v.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[’‘]/g,"'");
 const hay=x=>norm([x.c,x.d,x.by,...x.ids.map(id=>by[id]?by[id].n:''),x.pl&&document.getElementById(x.pl)?document.getElementById(x.pl).querySelector('.h').textContent:'',x.st].join(' '));
 const HAY=PH.map(hay);
 const draw=()=>{const v=norm($('#phq').value.trim()),w=v?v.split(/\s+/):[];const ok=x=>(x.doc?phk2.doc:phk2.ph)&&w.every(z=>HAY[x.i].includes(z));
  const S=PH.filter(x=>x.f&&ok(x)),L=PH.filter(x=>!x.f&&x.u&&ok(x));g.innerHTML=phGroups(S,L);
  const nn=(S.length+L.length)>0;$('#ph-none').hidden=nn;$('#ph-none').textContent=v?'No pictures match that search.':'No pictures of this kind here.'};
 $('#phq').addEventListener('input',draw);
 $('#ph-kind').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const k=b.dataset.k;phk2[k]=!phk2[k];if(!phk2.ph&&!phk2.doc)phk2[k==='ph'?'doc':'ph']=true;$$('#ph-kind button').forEach(z=>z.setAttribute('aria-pressed',String(phk2[z.dataset.k])));draw()});$('#phq').addEventListener('search',draw);
 // strips inside places and stories
 document.querySelectorAll('#v-places details.tale[id]').forEach(d=>{const s=d.querySelector('.sbody');if(!s)return;const all=PH.filter(x=>x.pl===d.id),sh=all.filter(x=>x.f),ln=all.filter(x=>!x.f&&x.u);
  if(sh.length)s.insertAdjacentHTML('afterbegin',`<div class="reel" role="region" aria-label="Pictures of this place"><div class="reeltrack">${sh.map((x,k)=>`<figure class="reelslide"><button class="reelimg" data-ph="${x.i}" aria-label="Open picture ${k+1} of ${sh.length}"><img loading="lazy" src="${pkSrc(x.f)}" data-f="${esc(x.f)}" alt="${esc(x.c)}"></button><figcaption>${esc(x.c.length>140?x.c.slice(0,138)+'…':x.c)}${x.d?' · '+esc(x.d):''}<span class="reeln">${k+1} of ${sh.length}</span></figcaption></figure>`).join('')}</div>${sh.length>1?'<button class="reelnav prev" aria-label="Previous picture">‹</button><button class="reelnav next" aria-label="Next picture">›</button>':''}</div>`);
  if(ln.length)s.insertAdjacentHTML('beforeend','<h4>More pictures (open on another site)</h4><ul class="phlinks">'+ln.map(x=>`<li><a href="${esc(x.u)}" target="_blank" rel="noopener">${esc(x.c)}</a></li>`).join('')+'</ul>')});
 document.addEventListener('click',e=>{const b=e.target.closest('.reelnav');if(!b)return;e.preventDefault();const tr=b.parentElement.querySelector('.reeltrack');tr.scrollBy({left:(b.classList.contains('next')?1:-1)*tr.clientWidth,behavior:'smooth'})});
 const reel=(sh,lab)=>`<div class="reel" role="region" aria-label="${lab}"><div class="reeltrack">${sh.map((x,k)=>`<figure class="reelslide"><button class="reelimg" data-ph="${x.i}" aria-label="Open picture ${k+1} of ${sh.length}"><img loading="lazy" src="${pkSrc(x.f)}" data-f="${esc(x.f)}" alt="${esc(x.c)}"></button><figcaption>${esc(x.c.length>140?x.c.slice(0,138)+'…':x.c)}${x.d?' · '+esc(x.d):''}<span class="reeln">${k+1} of ${sh.length}</span></figcaption></figure>`).join('')}</div>${sh.length>1?'<button class="reelnav prev" aria-label="Previous picture">‹</button><button class="reelnav next" aria-label="Next picture">›</button>':''}</div>`;
 document.querySelectorAll('#v-stories details.tale').forEach(d=>{const h=d.querySelector('.h'),s=d.querySelector('.sbody');if(!h||!s)return;const all=PH.filter(x=>x.st===h.textContent),sh=all.filter(x=>x.f),ln=all.filter(x=>!x.f&&x.u);
  if(sh.length)s.insertAdjacentHTML('afterbegin',reel(sh,'Pictures for this story'));
  if(ln.length)s.insertAdjacentHTML('beforeend','<h4>More pictures (open on another site)</h4><ul class="phlinks">'+ln.map(x=>`<li><a href="${esc(x.u)}" target="_blank" rel="noopener">${esc(x.c)}</a></li>`).join('')+'</ul>')});
 document.addEventListener('click',e=>{const c=e.target.closest('[data-ph]');if(c){e.preventDefault();phOpen(+c.dataset.ph);return}
  if(e.target.closest('#lb-x')||e.target.id==='lb'){phClose();return}
  const a=e.target.closest('#lb [data-pid]');if(a){e.preventDefault();phClose();openPerson(a.dataset.pid);return}
  const q=e.target.closest('#lb [data-plc]');if(q){e.preventDefault();phClose();openPlace(q.dataset.plc)}},true);
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('#lb').hidden)phClose()})}

// search on the Places tab: matches a place's name or anything written about it, across every group
{const q=$('#plq');if(q){const norm=x=>x.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
 const tales=[...$$('#v-places .tale')],txt=new Map(tales.map(d=>[d,norm(d.textContent)]));
 const run=()=>{const v=norm(q.value.trim());const seg=$('#pl-seg');
  if(!v){seg.hidden=false;$('#pl-none').hidden=true;setSeg(pseg);return}
  const words=v.split(/\s+/);let n=0;seg.hidden=true;
  tales.forEach(d=>{const t=txt.get(d),hit=words.every(w=>t.includes(w));d.hidden=!hit;if(hit)n++;else d.open=false});
  $('#pl-none').hidden=n>0};
 q.addEventListener('input',run);q.addEventListener('search',run)}}
})();
