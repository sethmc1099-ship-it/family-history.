// Places map: the family's places as pins on a drawn map (no outside tiles; land and borders come from geo/*.json).
(function(){
'use strict';
const box=document.getElementById('plmap');if(!box)return;
const GRP={there:['Still there','#3f5c3a'],graves:['Graves','#5b4a3a'],battles:['Battlefields','#8a2b1e'],gone:['Gone','#b07a1c']};
let map=null,started=false;
function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
function load(src){return new Promise((ok,no)=>{const s=document.createElement('script');s.src=src;s.onload=ok;s.onerror=no;document.head.appendChild(s)})}
function css(href){const l=document.createElement('link');l.rel='stylesheet';l.href=href;document.head.appendChild(l)}
async function start(){if(started)return;started=true;
 box.innerHTML='<p class="plmap-wait">Loading the map…</p>';
 try{
  css('https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.css');
  await load('https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.js');
  await load('https://cdnjs.cloudflare.com/ajax/libs/topojson/3.0.2/topojson.min.js');
  const [w,us,pl]=await Promise.all(['geo/world.json','geo/states.json','geo/places.json'].map(u=>fetch(u).then(r=>r.json())));
  box.innerHTML='';
  map=L.map(box,{zoomControl:true,attributionControl:false,worldCopyJump:false,minZoom:2,maxZoom:14,zoomSnap:.5});
  const unwrap=r=>{const o=r.reduce((o,c,i)=>{let x=c[0];if(i){const px=o[i-1][0];while(x-px>180)x-=360;while(x-px<-180)x+=360}o.push([x,c[1]]);return o},[]);return Math.abs(o[o.length-1][0]-o[0][0])>1?r:o};
  const fixG=g=>{if(!g)return g;if(g.type==='Polygon')g.coordinates=g.coordinates.map(unwrap);else if(g.type==='MultiPolygon')g.coordinates=g.coordinates.map(p=>p.map(unwrap));return g};
  const wf=topojson.feature(w,w.objects.countries);wf.features=wf.features.filter(f=>!/Antarctica/.test((f.properties||{}).name||''));wf.features.forEach(f=>{f.geometry=fixG(f.geometry)});
  L.geoJSON(wf,{style:{color:'#b5a07a',weight:.8,fillColor:'#efe3c8',fillOpacity:1},interactive:false}).addTo(map);
  L.geoJSON(topojson.mesh(us,us.objects.states,(a,b)=>a!==b),{style:{color:'#c3ae88',weight:.7,dashArray:'3 3'},interactive:false}).addTo(map);
  // place names: countries when zoomed out, US states in between, towns and cities as you zoom in
  const lp=map.createPane('names');lp.style.zIndex=450;lp.style.pointerEvents='none';
  const cx=document.createElement('canvas').getContext('2d');const tw=(t,f)=>{cx.font=f;return cx.measureText(t).width};
  let CO=null,coL=null,coBusy=false;const loadCo=()=>{if(CO||coBusy)return;coBusy=true;fetch('geo/counties.json').then(r=>r.json()).then(j=>{CO=j;coL=L.geoJSON(j.m,{style:{color:'#cdbb98',weight:.6,dashArray:'2 3'},interactive:false});draw()}).catch(()=>{})};
  let LB=null;fetch('geo/labels.json').then(r=>r.json()).then(j=>{LB=j;draw()}).catch(()=>{});
  const townMin=z=>z<4.5?Infinity:z<5.5?1e6:z<6.5?25e4:z<7.5?6e4:z<8.5?15e3:z<9.5?5e3:0;
  function draw(){if(!LB){return}const z=map.getZoom(),bd=map.getBounds().pad(.15),it=[];
   const inb=(la,lo)=>bd.contains([la,lo]);
   if(z<7.5){const mA=z<3?3:z<4?.8:z<5?.15:z<6?.05:.01;LB.c.forEach(c=>{if(c.a>=mA&&inb(c.lat,c.lon))it.push({t:c.n,la:c.lat,lo:c.lon,k:'c',pr:2e12+c.a})})}
   if(z>=3.5&&z<10)LB.s.forEach(s=>{if(inb(s.lat,s.lon))it.push({t:s.n,la:s.lat,lo:s.lon,k:'s',pr:1e12+s.a})});
   if(z>=7){loadCo();if(coL&&!map.hasLayer(coL))coL.addTo(map)}else if(coL&&map.hasLayer(coL))map.removeLayer(coL);
   if(CO&&z>=8&&z<12.5)CO.l.forEach(c=>{if(inb(c[1],c[2]))it.push({t:c[0],la:c[1],lo:c[2],k:'co',pr:1500})});
   if(z>=9)pts.forEach(q=>{if(inb(q[0],q[1]))it.push({t:q[3],la:q[0],lo:q[1],k:'tp',pr:2e4})});
   const mp=townMin(z);if(mp<Infinity)LB.t.forEach(t=>{if((t[3]>=mp||(t[4]&&z>=5))&&inb(t[1],t[2]))it.push({t:t[0],la:t[1],lo:t[2],k:t[4]?'tc':'t',pr:t[3]+(t[4]?5e7:0)})});
   it.sort((a,b)=>b.pr-a.pr);
   const box=[],out=[];const pinB=pts.filter(q=>inb(q[0],q[1])).map(q=>{const pp=map.latLngToLayerPoint([q[0],q[1]]);return [pp.x-10,pp.y-10,pp.x+10,pp.y+10]});const cs=Math.round(Math.min(17,11+z*.9));
   for(const o of it){if(out.length>450)break;
    const f=o.k==='c'?'600 '+cs+'px Georgia':o.k==='s'?'italic '+(z<4.5?11.5:13)+'px Georgia':o.k==='co'?'italic 12px Georgia':o.k==='tp'?'600 12.5px Georgia':o.k==='tc'?'600 13px Georgia':'12.5px Georgia';
    const txt=o.k==='c'?o.t.toUpperCase():o.k==='tp'&&o.t.length>30?o.t.slice(0,28).replace(/\s+\S*$/,'')+'…':o.t;const w=tw(txt,f)*(o.k==='c'?1.12:1)+4,h=o.k==='c'?cs+4:16;
    const p=map.latLngToLayerPoint([o.la,o.lo]);const isT=o.k[0]==='t';
    const hit=(b,np)=>box.some(q=>b[0]<q[2]&&b[2]>q[0]&&b[1]<q[3]&&b[3]>q[1])||isT&&!np&&pinB.some(q=>b[0]<q[2]&&b[2]>q[0]&&b[1]<q[3]&&b[3]>q[1]);
    let b,left=false;
    if(o.k==='tp'){const R=[p.x+8,p.y-h/2-1,p.x+w+12,p.y+h/2+1],Lb=[p.x-w-12,p.y-h/2-1,p.x-8,p.y+h/2+1];if(!hit(R,1))b=R;else if(!hit(Lb,1)){b=Lb;left=true}else continue}
    else if(isT){const R=[p.x-4,p.y-h/2-1,p.x+w+6,p.y+h/2+1],Lb=[p.x-w-6,p.y-h/2-1,p.x+4,p.y+h/2+1];if(!hit(R))b=R;else if(!hit(Lb)){b=Lb;left=true}else if(o.pr>=1e4&&!hit(R,1))b=R;else if(o.pr>=1e4&&!hit(Lb,1)){b=Lb;left=true}else continue}
    else{b=[p.x-w/2-3,p.y-h/2-2,p.x+w/2+3,p.y+h/2+2];if(hit(b))continue}
    box.push(b);
    out.push(isT?`<div class="nm nm-${o.k}${left?' nm-l':''}" style="transform:translate(${Math.round(p.x)}px,${Math.round(p.y)}px)"><i></i><span>${esc(txt)}</span></div>`
     :`<div class="nm nm-${o.k}" style="transform:translate(${Math.round(p.x-w/2)}px,${Math.round(p.y-h/2)}px);font-size:${o.k==='c'?cs:o.k==='co'?12:(z<4.5?11.5:13)}px">${esc(txt)}</div>`)}
   lp.innerHTML=out.join('');lp.style.display=''}
  map.on('zoomstart',()=>{lp.style.display='none'});map.on('zoomend moveend resize',draw);
  const seen={},pts=[];
  pl.forEach(p=>{const d=document.getElementById(p.id);if(!d)return;
   const k=p.lat.toFixed(3)+','+p.lon.toFixed(3),n=seen[k]=(seen[k]||0)+1;
   let la=p.lat,lo=p.lon;if(n>1){const a=n*2.4,r=.0035*Math.sqrt(n);la+=r*Math.cos(a);lo+=r*Math.sin(a)*1.3}
   const g=GRP[d.dataset.g]||GRP.there,t=d.querySelector('.h').textContent,sub=(d.querySelector('.sub')||{}).textContent||'';
   const ic=L.divIcon({className:'pin',html:`<span style="background:${g[1]}"></span>`,iconSize:[18,18],iconAnchor:[9,9]});
   const m=L.marker([la,lo],{icon:ic,title:t}).addTo(map);
   m.bindPopup(`<b>${esc(t)}</b><small>${esc(g[0])}${p.ap?' · approximate spot':''}</small><p>${esc(sub)}</p><button class="btn p" data-plk="${p.id}">Read about it</button>`,{maxWidth:260});
   pts.push([la,lo,p.id,t])});
  const usPts=pts.filter(p=>p[1]<-66&&p[0]>24);
  const fitUS=()=>map.fitBounds(L.latLngBounds((usPts.length?usPts:pts).map(p=>[p[0],p[1]])).pad(.08));fitUS();
  let touched=false;map.on('dragstart zoomstart',e=>{if(e.originalEvent||e.hard)touched=true});box.addEventListener('pointerdown',()=>touched=true);
  new ResizeObserver(()=>{if(!box.clientWidth)return;map.invalidateSize();if(!touched)fitUS()}).observe(box);
  const ctl=L.control({position:'topright'});ctl.onAdd=()=>{const d=L.DomUtil.create('div','plmap-ctl');d.innerHTML='<button data-mz="us">America</button><button data-mz="eu">Britain &amp; Europe</button><button data-mz="all">Everywhere</button>';L.DomEvent.disableClickPropagation(d);return d};ctl.addTo(map);
  box.addEventListener('click',e=>{const b=e.target.closest('[data-mz]');if(!b)return;const z=b.dataset.mz;
   const sel=z==='us'?pts.filter(p=>p[1]<-66&&p[0]>24):z==='eu'?pts.filter(p=>p[1]>-35&&p[1]<40&&p[0]>30):pts;
   if(sel.length)map.flyToBounds(L.latLngBounds(sel.map(p=>[p[0],p[1]])).pad(.12),{duration:.6})});
  const lg=L.control({position:'bottomleft'});lg.onAdd=()=>{const d=L.DomUtil.create('div','plmap-key');d.innerHTML=Object.values(GRP).map(g=>`<span><i style="background:${g[1]}"></i>${g[0]}</span>`).join('');return d};lg.addTo(map);
  window.FT_MAP=map;window.FT_PLMAP={focus:id=>{const p=pts.find(x=>x[2]===id);if(p){box.scrollIntoView({block:'start'});map.flyTo([p[0],p[1]],11,{duration:.6})}}};
 }catch(err){box.innerHTML='<p class="plmap-wait">The map could not load. The places are all listed below.</p>'}}
// start once the Places view is showing
const v=document.getElementById('v-places');
const go=()=>{if(!v.hidden){start();if(map)setTimeout(()=>map.invalidateSize(),60)}};
new MutationObserver(go).observe(v,{attributes:true,attributeFilter:['hidden']});go();
})();
