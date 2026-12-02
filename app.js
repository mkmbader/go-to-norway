new MutationObserver(()=>{for(const c of document.querySelectorAll('.stack td:not([data-l])')){let i=0,p=c;while(p=p.previousElementSibling)i+=p.colSpan;c.dataset.l=c.closest('table').rows[0].cells[i]?.textContent||''}}).observe(document,{childList:true,subtree:true})

const svg=document.getElementById('map'),box=document.getElementById('box');
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const path=pts=>'M'+pts.map(p=>P(p).map(v=>v.toFixed(1)).join(',')).join('L');

let h='<rect x="-100000" y="-100000" width="200000" height="200000" fill="var(--sea)"/>';
for(const [n,d] of Object.entries(LAND)) h+=`<path class="land${n==='Norway'?'':' o'}" d="${d}"/>`;
h+='<g>'+T.map(t=>`<path class="tr${t.f?' ferry':''}" d="${path(t.pts)}"/>`).join('')+'</g><g>';
for(const r of R){const id=r.parent||r.id;h+=`<g class="rg" data-g="${id}"><path class="rt${r.ref?' ref':''}" stroke="${r.col}" stroke-width="${r.ref?2:(r.id==='lof'||r.id==='tbt'?4.5:3.5)}" d="${path(r.pts)}"/>${r.ref?'':`<path class="hit" data-id="${r.id}" d="${path(r.pts)}"/>`}</g>`}
h+='</g><g>'+HUTS.map((u,i)=>{const [x,y]=P([u[1],u[2]]);return `<circle class="hut" data-h="${i}" data-r="${u[3]}" cx="${x}" cy="${y}" r="1" fill="${RM[u[3]].col}"><title>${esc(u[0])}</title></circle>`}).join('')+'</g><g id="labels"></g>';
svg.innerHTML=h;
const labels=document.getElementById('labels');

const LB=[];
const addL=(txt,lat,lon,cls,minZ,dx=0,dy=0,extra={})=>LB.push({txt,p:P([lat,lon]),cls,minZ,dx,dy,...extra});
addL('NORWAY',61.9,8.6,'country',0);addL('SWEDEN',64.2,16.3,'country',0);addL('FINLAND',67.2,26.0,'country',0);
CITIES.forEach(c=>addL(c[0],c[1],c[2],'city',c[3],1,0));
HUTS.forEach(u=>addL(u[0],u[1],u[2],'hutl',4.5,1,-.4,{r:u[3]}));
R.filter(r=>!r.ref).forEach(r=>{const m=r.pts[Math.floor(r.pts.length/2)];addL(r.name,m[0],m[1],'rn',1.8,1.2,-1,{r:r.id,col:r.col})});

let vb={x:0,y:0,w:1,h:1};const base={w:1};
function fitPts(pts,padF=.08){
  const xy=pts.map(P);let x0=Math.min(...xy.map(p=>p[0])),x1=Math.max(...xy.map(p=>p[0])),y0=Math.min(...xy.map(p=>p[1])),y1=Math.max(...xy.map(p=>p[1]));
  let w=Math.max(x1-x0,40),hh=Math.max(y1-y0,30);x0=(x0+x1)/2-w/2;y0=(y0+y1)/2-hh/2;
  const W=box.clientWidth||800,H=box.clientHeight||600,ar=W/H;
  if(w/hh>ar){const nh=w/ar;y0-=(nh-hh)/2;hh=nh}else{const nw=hh*ar;x0-=(nw-w)/2;w=nw}
  vb={x:x0-w*padF,y:y0-hh*padF,w:w*(1+2*padF),h:hh*(1+2*padF)};draw();
}
const fitBox=b=>fitPts([b[0],b[1]],.04);
let active=new Set();
function draw(){
  svg.setAttribute('viewBox',`${vb.x} ${vb.y} ${vb.w} ${vb.h}`);
  const W=box.clientWidth||800,u=vb.w/W,z=W/vb.w;
  svg.querySelectorAll('.hut').forEach(c=>c.setAttribute('r',(z>2?6:4)*u));
  labels.innerHTML=LB.filter(l=>z>=l.minZ).map(l=>{
    const fs=(l.cls==='country'?15:l.cls==='rn'?14:13)*u;
    const off=active.size&&l.r&&!active.has(l.r)?' off':'';
    return `<text class="lbl ${l.cls}${off}" x="${l.p[0]+l.dx*u*6}" y="${l.p[1]+l.dy*u*6}" font-size="${fs}" stroke-width="${3*u}"${l.col?` style="fill:${l.col}"`:''}${l.cls==='country'?' text-anchor="middle"':''}>${esc(l.txt)}</text>`}).join('');
}
function zoom(f,cx,cy){
  const W=box.clientWidth,H=box.clientHeight,px=cx==null?.5:cx/W,py=cy==null?.5:cy/H;
  const nw=Math.min(Math.max(vb.w*f,base.w/70),base.w*1.6),nh=nw*vb.h/vb.w;
  vb.x+=(vb.w-nw)*px;vb.y+=(vb.h-nh)*py;vb.w=nw;vb.h=nh;draw();
}
document.getElementById('zin').onclick=()=>zoom(.6);
document.getElementById('zout').onclick=()=>zoom(1/.6);
box.addEventListener('wheel',e=>{e.preventDefault();const r=box.getBoundingClientRect();zoom(e.deltaY>0?1.18:1/1.18,e.clientX-r.left,e.clientY-r.top)},{passive:false});
const ptrs=new Map();let pinch=0,moved=0;
box.addEventListener('pointerdown',e=>{if(e.target.closest('button'))return;ptrs.set(e.pointerId,[e.clientX,e.clientY]);box.setPointerCapture(e.pointerId);moved=0;box.classList.add('drag')});
box.addEventListener('pointermove',e=>{
  if(!ptrs.has(e.pointerId))return;const prev=ptrs.get(e.pointerId);ptrs.set(e.pointerId,[e.clientX,e.clientY]);
  if(ptrs.size===2){const [a,b]=[...ptrs.values()];const d=Math.hypot(a[0]-b[0],a[1]-b[1]);if(pinch){const r=box.getBoundingClientRect();zoom(pinch/d,(a[0]+b[0])/2-r.left,(a[1]+b[1])/2-r.top)}pinch=d;moved=1;return}
  const dx=e.clientX-prev[0],dy=e.clientY-prev[1];if(Math.abs(dx)+Math.abs(dy)>3)moved=1;
  const u=vb.w/box.clientWidth;vb.x-=dx*u;vb.y-=dy*u;draw();
});
const up=e=>{ptrs.delete(e.pointerId);if(ptrs.size<2)pinch=0;if(!ptrs.size)box.classList.remove('drag')};
box.addEventListener('pointerup',up);box.addEventListener('pointercancel',up);

/* plans */
let plan=null,route=null;
const plansEl=document.getElementById('plans');
plansEl.innerHTML=PLANS.map(p=>{
  const tot=p.it.reduce((a,r)=>a+span(r[0]),0);
  const seg={};p.it.forEach(r=>seg[r[4]]=(seg[r[4]]||0)+span(r[0]));
  return `<button class="pc" data-p="${p.id}" aria-pressed="false">${p.fav?'<span class="fav">favourite</span>':''}<span class="code">${esc(p.code)}</span><h3>${esc(p.name)}</h3><p>${esc(p.sub)}</p><p><b>${tot} days</b> · ${seg.x||0} tent-hike days · ${seg.h||0} hut-hike days</p><div class="strip">${p.it.map(r=>`<span style="flex:${span(r[0])};background:${TYPE[r[4]][1]}"></span>`).join('')}</div></button>`}).join('');
plansEl.querySelectorAll('.pc').forEach(b=>b.onclick=()=>setPlan(plan===b.dataset.p?null:b.dataset.p));

function setPlan(id,fit=true){
  plan=id;route=null;
  active=new Set(id?PM[id].routes:[]);
  plansEl.querySelectorAll('.pc').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.p===id)));
  try{history.replaceState(null,'',id?'#plan-'+id:location.pathname+location.search)}catch(e){}
  applyDim();renderSide();renderItin();renderHuts();
  const st=document.getElementById('status');
  st.innerHTML=id?`Showing <b>${esc(PM[id].code)}: ${esc(PM[id].name)}</b>. <button id="clr">Show all routes</button>`:'Showing all routes. Pick a plan above to highlight its routes.';
  const c=document.getElementById('clr');if(c)c.onclick=()=>setPlan(null);
  if(fit){if(id)fitPts(PM[id].routes.flatMap(r=>RM[r].pts));else fitBox(VIEWS[0][1])}else draw();
}
function applyDim(){
  const any=active.size>0;svg.classList.toggle('dim',any);
  svg.querySelectorAll('.rg').forEach(g=>{g.classList.toggle('off',any&&!active.has(g.dataset.g));g.classList.toggle('hl',g.dataset.g===route)});
  svg.querySelectorAll('.hut').forEach(c=>{const r=c.dataset.r,n=HUTS[+c.dataset.h][0];const on=active.has(r)||(HUT_ALSO[n]||[]).some(x=>active.has(x));c.classList.toggle('off',any&&!on)});
}
function selectRoute(id,forceOpen=false){
  route=forceOpen?id:(route===id?null:id);applyDim();
  document.querySelectorAll('.item').forEach(i=>i.classList.toggle('on',i.dataset.id===route));
  document.querySelectorAll('.detail').forEach(d=>d.hidden=d.dataset.id!==route);
  if(route){const pts=RM[route].pts;fitPts(pts,.25)}
}
svg.addEventListener('click',e=>{if(moved)return;const t=e.target.closest('[data-id]');if(t)return selectRoute(t.dataset.id);const c=e.target.closest('.hut');if(c){const u=HUTS[+c.dataset.h];document.getElementById('hut-'+c.dataset.h)?.scrollIntoView({behavior:'smooth',block:'center'})}});

function renderSide(){
  let g0='',sh='';
  const list=[...R.filter(r=>!r.ref)].sort((a,b)=>(active.size?(active.has(b.id)-active.has(a.id)):0));
  for(const r of list){
    const grp=active.size?(active.has(r.id)?'In this plan':'Other routes'):r.g;
    if(grp!==g0){sh+=`<div class="grp">${esc(grp)}</div>`;g0=grp}
    const off=active.size&&!active.has(r.id)?' off':'';
    sh+=`<div class="item${off}" tabindex="0" role="button" data-id="${r.id}"><span class="sw" style="background:${r.col}"></span><div><h3>${esc(r.name)}</h3><small>${esc(r.days)} · ${esc(r.km)}</small></div><span class="tag${r.tent?' t':''}">${r.tent?'tent':'huts'}</span></div>
    <div class="detail" data-id="${r.id}" hidden><div>${esc(r.blurb)}</div><ul>${r.info.map(i=>`<li${/damaged|warn/i.test(i)?' class="warn"':''}>${esc(i)}</li>`).join('')}</ul>
    <div class="route-sources"><h4>Route guides & sources</h4><div class="travel-links">${r.sources.map(([label,url])=>`<a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(label)}</a>`).join('')}</div></div>
    <div class="travel"><h4>Car-free connections</h4><p><b>To the trail:</b> ${esc(r.travel.start)}</p><p><b>Between stages:</b> ${esc(r.travel.stages)}</p><p><b>From the finish:</b> ${esc(r.travel.finish)}</p><div class="travel-links">${r.travel.links.map(([label,url])=>`<a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(label)}</a>`).join('')}</div></div></div>`;
  }
  const side=document.getElementById('side');side.innerHTML=sh;
  side.querySelectorAll('.item').forEach(i=>{i.onclick=()=>selectRoute(i.dataset.id);i.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();selectRoute(i.dataset.id)}}});
}

const hutIdx=n=>HUTS.findIndex(u=>u[0]===n);
function sleepCell(s){
  const i=hutIdx(s);
  if(i>=0&&HUTS[i][4])return `<a href="${UT(HUTS[i][4])}" target="_blank" rel="noopener">${esc(s)}</a>`;
  return s==='Tent'?`<span class="k-tent">Tent</span>`:esc(s);
}
function itineraryTitle(row){
  if(row[5]&&row[6])return `<span class="hike-kicker">HIKE START · ${esc(RM[row[5]].name)}</span><button type="button" class="hike-jump" data-route="${esc(row[5])}" aria-label="Open ${esc(RM[row[5]].name)} route details">${esc(row[1])} · Route details</button>`;
  return `<b>${esc(row[1])}</b>`;
}
function itineraryLinks(row){
  if(row[4]!=='t')return '';
  const text=(row[1]+' '+row[2]).toLowerCase(),links=[['Entur trip planner','https://entur.no/']];
  const add=(label,url)=>links.push([label,url]);
  if(/gjendesheim|valdres|otta/.test(text))add('Valdresekspressen','https://www.nor-way.no/en/routes/line-nw150/');
  if(/oppdal/.test(text))add('SJ trains','https://www.sj.no/en/train-schedules/');
  if(/finse|bergen line|bergen railway/.test(text))add('Vy trains to Finse','https://www.vy.no/en/train/finse');
  if(/aurlandsdalen|vassbygdi|\u00f8sterb\u00f8|fl\u00e5m/.test(text)){
    add('DNT Aurlandsdalen buses','https://www.dnt.no/hytter/betjente/aurlandsdalen-turisthytte/busstider/');
    add('Norway\u2019s Best shuttle','https://www.norwaysbest.com/no/flam/aktiviteter/buss-aurlandsdalen/');
  }
  if(/bod\u00f8|moskenes|lofoten|svolv\u00e6r/.test(text)){
    add('Bod\u00f8\u2013Moskenes ferry','https://www.torghatten.no/en/our-routes/18-782');
    add('Reis Nordland buses','https://www.reisnordland.no/rutetabeller-buss-lofoten');
  }
  if(/narvik/.test(text))add('Reis Nordland trip planner','https://reise.reisnordland.no/');
  if(/signaldalen|rognli|skibotn/.test(text))add('Svipper buses','https://svipper.no/menu/travel/timetables-and-maps/bus-routes/');
  if(/kilpisj|troms\u00f8/.test(text))add('Summer bus via Kilpisj\u00e4rvi','https://bestarctic.com/the-arctic-route/arctic-summer-routes-explore-the-arctic/bus-between-tromso-and-rovaniemi-summer/');
  if(/bj\u00f6rkliden|katterat|ofotbanen|riksgr\u00e4nsen/.test(text)){
    add('Ofotbanen and regional trains','https://www.visitnarvik.com/en/plan-your-trip/travel-around-narvik/train');
    add('SJ train schedules','https://www.sj.se/en');
  }
  if(/\u00e5lesund|standal|\u00f8rsta|\u00f8ye/.test(text)){
    add('FRAM regional transport','https://frammr.no/reise/reiseplanlegger/');
    add('Fjord1 Hjørundfjord ferry','https://www.fjord1.no/eng/routes-and-timetables/moere-og-romsdal/standal-trandal-valderoeya-store-kalvoey');
  }
  if(/nerdal|innerdalen|trondheim/.test(text))add('FRAM regional transport','https://frammr.no/reise/reiseplanlegger/');
  if(/gjende|memurubu/.test(text))add('Gjende boat','https://www.gjende.no/en/');
  if(/sogndal|\u00f8vre \u00e5rdal|hjelle|vettisfossen/.test(text)){
    add('\u00c5rdal summer bus','https://www.visitardal.no/transportation/the-mountain-bus-summer-route');
    add('Skyss journey planner','https://reise.skyss.no/en');
  }
  return `<span class="sources">${links.map(([label,url])=>`<a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(label)}</a>`).join('')}</span>`;
}
function renderItin(){
  const el=document.getElementById('itin');
  if(!plan){
    el.innerHTML=`<h2>Compare the plans</h2><p class="lead" style="margin-bottom:14px">Select a plan above, or below, to see its day-by-day draft.</p>
    <table class="stack cmp"><thead><tr><th>Plan</th><th>South</th><th>Long</th><th>North</th><th>Days</th><th>Tent-hike days</th></tr></thead><tbody>${PLANS.map(p=>{
      const tot=p.it.reduce((a,r)=>a+span(r[0]),0),tent=p.it.filter(r=>r[4]==='x').reduce((a,r)=>a+span(r[0]),0);
      const south=p.routes.filter(r=>['tri','inn','omv','aur','hjo'].includes(r)).map(r=>RM[r].name).join(' + ')||'—';
      const north=p.routes.filter(r=>['tre','nar','ofo','tbt'].includes(r)).map(r=>RM[r].name).join(', ');
      return `<tr><td><button data-p="${p.id}">${esc(p.code)}: ${esc(p.name)}</button></td><td>${esc(south)}</td><td>Lofoten Long Crossing</td><td>${esc(north)}</td><td>${tot}</td><td>${tent}</td></tr>`}).join('')}</tbody></table>`;
    el.querySelectorAll('button[data-p]').forEach(b=>b.onclick=()=>{setPlan(b.dataset.p);window.scrollTo({top:0,behavior:'smooth'})});
    return;
  }
  const p=PM[plan],tot=p.it.reduce((a,r)=>a+span(r[0]),0);
  const seg={};p.it.forEach(r=>seg[r[4]]=(seg[r[4]]||0)+span(r[0]));
  el.innerHTML=`<div class="ithead"><div><h2>${esc(p.code)}: ${esc(p.name)}</h2><p class="lead">${esc(p.sub)} Draft itinerary; huts in the last column link to ut.no.</p></div>
  <div class="facts"><span>${tot} days</span>${Object.entries(TYPE).map(([k,v])=>seg[k]?`<span><i class="pill" style="background:${v[1]}"></i>${v[0]}: ${seg[k]}</span>`:'').join('')}</div></div>
  <section class="arrival"><h3>Arriving from abroad without domestic flights</h3><p>${esc(p.arrival.text)}</p><div class="arrival-links">${p.arrival.links.map(([label,url])=>`<a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(label)}</a>`).join('')}</div></section>
  <div class="bar" aria-hidden="true">${p.it.map(r=>`<span style="flex:${span(r[0])};background:${TYPE[r[4]][1]}" title="${esc(r[1])}"></span>`).join('')}</div>
  <table class="stack"><thead><tr><th>Day</th><th>Plan</th><th>Type</th><th>Sleep</th></tr></thead><tbody>
  ${p.it.map(r=>`<tr><td class="d">${esc(r[0])}</td><td class="t">${itineraryTitle(r)}${r[2]?`<span>${esc(r[2])}</span>`:''}${itineraryLinks(r)}</td><td class="s"><i class="pill" style="background:${TYPE[r[4]][1]}"></i>${TYPE[r[4]][0]}</td><td class="s">${sleepCell(r[3])}</td></tr>`).join('')}
  </tbody></table>
  <p class="note">With all of July and August you have spare days: use them as weather buffers, a second rest stop (Senja is on the way to Troms), or a slower Lofoten.</p>`;
  el.querySelectorAll('.hike-jump').forEach(button=>button.onclick=()=>{
    selectRoute(button.dataset.route,true);
    const item=[...document.querySelectorAll('.item')].find(item=>item.dataset.id===button.dataset.route);
    if(item){item.scrollIntoView({behavior:'smooth',block:'center'});item.focus({preventScroll:true})}
  });
}
function renderHuts(){
  const list=HUTS.map((u,i)=>[u,i]).filter(([u])=>!plan||active.has(u[3])||(HUT_ALSO[u[0]]||[]).some(x=>active.has(x)));
  document.getElementById('hutsTitle').textContent=plan?'Huts on this plan':'All huts';
  document.getElementById('hutsLead').textContent=plan?`${list.length} huts on ${PM[plan].name}. Each link opens the hut's page on ut.no with seasons, beds and booking.`:'Every hut on the map, grouped by route. Each link opens the hut\'s page on ut.no.';
  document.getElementById('huts').innerHTML=list.map(([u,i])=>`<div class="hc" id="hut-${i}"><h3 style="color:${RM[u[3]].col}">${esc(u[0])}</h3><span class="meta">${esc(u[6])} · ${esc(RM[u[3]].name)}</span><p>${esc(u[5])}</p><button data-z="${i}">Show on map</button>${u[4]?`<a class="go" href="${UT(u[4])}" target="_blank" rel="noopener">Open on ut.no →</a>`:''}</div>`).join('');
  document.querySelectorAll('[data-z]').forEach(b=>b.onclick=()=>{const u=HUTS[+b.dataset.z];fitPts([[u[1]-.12,u[2]-.3],[u[1]+.12,u[2]+.3]],0);box.scrollIntoView({behavior:'smooth',block:'center'})});
}

const VIEWS=[['All',[[58.0,4.5],[70.2,21.5]]],['South',[[60.4,6.0],[63.1,10.9]]],['North',[[67.6,12.6],[69.8,21.0]]],['Lofoten',[[67.80,12.8],[68.42,15.2]]],['Troms',[[68.2,17.4],[69.4,21.0]]]];
const vw=document.getElementById('views');
vw.innerHTML=VIEWS.map((v,i)=>`<button data-i="${i}">${v[0]}</button>`).join('');
vw.querySelectorAll('button').forEach(b=>b.onclick=()=>fitBox(VIEWS[+b.dataset.i][1]));

fitBox(VIEWS[0][1]);base.w=vb.w;
const fromHash=()=>{const m=location.hash.match(/^#plan-(\w+)$/);return m&&PM[m[1]]?m[1]:null};
setPlan(fromHash());
window.addEventListener('hashchange',()=>{const id=fromHash();if(id!==plan)setPlan(id)});
const ro=new ResizeObserver(()=>{const cx=vb.x+vb.w/2,cy=vb.y+vb.h/2,W=box.clientWidth,H=box.clientHeight;if(!W||!H)return;vb.h=vb.w*H/W;vb.x=cx-vb.w/2;vb.y=cy-vb.h/2;draw()});
ro.observe(box);
