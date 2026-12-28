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
  const seen={},pts=[];
  pl.forEach(p=>{const d=document.getElementById(p.id);if(!d)return;
   const k=p.lat.toFixed(3)+','+p.lon.toFixed(3),n=seen[k]=(seen[k]||0)+1;
   let la=p.lat,lo=p.lon;if(n>1){const a=n*2.4,r=.0035*Math.sqrt(n);la+=r*Math.cos(a);lo+=r*Math.sin(a)*1.3}
   const g=GRP[d.dataset.g]||GRP.there,t=d.querySelector('.h').textContent,sub=(d.querySelector('.sub')||{}).textContent||'';
   const ic=L.divIcon({className:'pin',html:`<span style="background:${g[1]}"></span>`,iconSize:[18,18],iconAnchor:[9,9]});
   const m=L.marker([la,lo],{icon:ic,title:t}).addTo(map);
   m.bindPopup(`<b>${esc(t)}</b><small>${esc(g[0])}${p.ap?' · approximate spot':''}</small><p>${esc(sub)}</p><button class="btn p" data-plk="${p.id}">Read about it</button>`,{maxWidth:260});
   pts.push([la,lo,p.id])});
  const usPts=pts.filter(p=>p[1]<-66&&p[0]>24);
  const fitUS=()=>map.fitBounds(L.latLngBounds((usPts.length?usPts:pts).map(p=>[p[0],p[1]])).pad(.08));fitUS();
  let touched=false;map.on('dragstart zoomstart',e=>{if(e.originalEvent||e.hard)touched=true});box.addEventListener('pointerdown',()=>touched=true);
  new ResizeObserver(()=>{if(!box.clientWidth)return;map.invalidateSize();if(!touched)fitUS()}).observe(box);
  const ctl=L.control({position:'topright'});ctl.onAdd=()=>{const d=L.DomUtil.create('div','plmap-ctl');d.innerHTML='<button data-mz="us">America</button><button data-mz="eu">Britain &amp; Europe</button><button data-mz="all">Everywhere</button>';L.DomEvent.disableClickPropagation(d);return d};ctl.addTo(map);
  box.addEventListener('click',e=>{const b=e.target.closest('[data-mz]');if(!b)return;const z=b.dataset.mz;
   const sel=z==='us'?pts.filter(p=>p[1]<-66&&p[0]>24):z==='eu'?pts.filter(p=>p[1]>-35&&p[1]<40&&p[0]>30):pts;
   if(sel.length)map.flyToBounds(L.latLngBounds(sel.map(p=>[p[0],p[1]])).pad(.12),{duration:.6})});
  const lg=L.control({position:'bottomleft'});lg.onAdd=()=>{const d=L.DomUtil.create('div','plmap-key');d.innerHTML=Object.values(GRP).map(g=>`<span><i style="background:${g[1]}"></i>${g[0]}</span>`).join('');return d};lg.addTo(map);
  window.FT_PLMAP={focus:id=>{const p=pts.find(x=>x[2]===id);if(p){box.scrollIntoView({block:'start'});map.flyTo([p[0],p[1]],11,{duration:.6})}}};
 }catch(err){box.innerHTML='<p class="plmap-wait">The map could not load. The places are all listed below.</p>'}}
// start once the Places view is showing
const v=document.getElementById('v-places');
const go=()=>{if(!v.hidden){start();if(map)setTimeout(()=>map.invalidateSize(),60)}};
new MutationObserver(go).observe(v,{attributes:true,attributeFilter:['hidden']});go();
})();
