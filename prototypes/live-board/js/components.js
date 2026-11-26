// Shared component renderer: the same body is used inside chat answers and inside board cards.
// A body is: optional visual blocks on top (tiles, media cards, schedules, progress…) + a chart or a table + summary rows.
import {h,icon} from './util.js';
import {view} from './data.js';
import {thumb,avatar} from './art.js';
import * as ch from './charts.js';

export const badge=(tone,ic,text)=>h('span',{class:'badge '+tone},icon(ic),text);
export const STATUS={ok:['check','ok'],warn:['clock','warn'],bad:['alert','bad']};
const money=n=>'$'+Math.round(n).toLocaleString('en-US');
const SEG=['var(--c1)','var(--c2)','var(--c3)','var(--c4)'];

/* ---------- table, with groups that collapse ---------- */
const COLL=new Set(); // collapsed groups survive re-renders
function cellEl(c,i,isNum){
  if(c&&typeof c==='object'){
    if(c.k==='person')return h('td',{},h('span',{class:'who'},avatar(c.t),c.t));
    if(c.k==='loc')return h('td',{},h('span',{class:'loc'},h('span',{class:'flag'},c.flag),h('span',{},c.t,h('span',{class:'sub'},c.sub))));
    if(c.k==='thumb')return h('td',{},h('span',{class:'who'},thumb(c.scene,'thumb sm'),c.t));
    if(c.k==='region')return h('td',{},h('span',{class:'loc'},h('span',{class:'flag'},c.flag),c.t));
    return h('td',{},badge(c.tone,c.ic,c.t));
  }
  return h('td',{class:i&&isNum(c)?'num':''},c);
}
export function tableEl(t,key=''){
  const isNum=s=>typeof s!=='object'&&/^[\d$▲▼+\-−–.,%★\s]+$/.test(String(s));
  const groups=t.rows.filter(r=>!Array.isArray(r)),grouped=groups.length>0;
  const body=h('tbody',{});let gi=-1;const sets=[];
  t.rows.forEach(r=>{
    if(Array.isArray(r)){const tr=h('tr',{'data-g':gi>=0?gi:null},r.map((c,i)=>cellEl(c,i,isNum)));if(gi>=0&&COLL.has(key+groups[gi].group))tr.hidden=true;body.append(tr);return}
    gi++;const g=r,idx=gi,isC=()=>COLL.has(key+g.group);
    const btn=h('button',{class:'grp-btn','aria-expanded':String(!isC()),onclick:()=>{isC()?COLL.delete(key+g.group):COLL.add(key+g.group);sync(idx,g,btn)}},
      h('span',{class:'chev'},icon('chevd',14)),g.flags?h('span',{class:'flag'},g.flags):null,h('b',{},g.group),g.count!=null?h('span',{class:'mute'},`${g.count} people`):null,h('span',{class:'grow'}),g.badge?badge(g.badge.tone,g.badge.ic,g.badge.t):null);
    const tr=h('tr',{class:'grp'+(isC()?' closed':'')},h('td',{colspan:t.head.length},btn));body.append(tr);sets.push({tr,btn,g});
  });
  function sync(idx,g,btn){const c=COLL.has(key+g.group);btn.setAttribute('aria-expanded',String(!c));btn.closest('tr').classList.toggle('closed',c);body.querySelectorAll(`tr[data-g="${idx}"]`).forEach(x=>x.hidden=c);tools()}
  const all=h('button',{class:'btn sm ghost',onclick:()=>{const open=groups.some(g=>!COLL.has(key+g.group));groups.forEach((g,i)=>{open?COLL.add(key+g.group):COLL.delete(key+g.group);sets[i]&&sync(i,g,sets[i].btn)});tools()}});
  function tools(){const open=groups.some(g=>!COLL.has(key+g.group));all.replaceChildren(icon(open?'chevu':'chevd',13),open?'Collapse all':'Expand all')}
  tools();
  const wrap=h('div',{class:'tbl-wrap'+(t.rows.length>9?' scroll':'')},h('table',{class:'tbl'},
    h('thead',{},h('tr',{},t.head.map((c,i)=>h('th',{class:i&&isNum(t.rows.find(Array.isArray)?.[i])?'num':''},c)))),body));
  return grouped?h('div',{class:'tbl-box'},h('div',{class:'tbl-tools'},all),wrap):wrap;
}

/* ---------- visual blocks ---------- */
const pct=(v,t)=>Math.round(v/t*100)+'%';
const BLOCKS={
  segbar:b=>{const tot=b.items.reduce((s,x)=>s+x.value,0),f=x=>b.money?money(x):x;
    return h('div',{class:'segbar'},h('div',{class:'sb-bar',role:'img','aria-label':b.items.map(x=>`${x.label} ${f(x.value)}`).join(', ')},b.items.map((x,i)=>h('span',{style:{width:(x.value/tot*100)+'%',background:SEG[i%4]},'data-tip':`${x.label}: ${f(x.value)}`}))),
      h('div',{class:'sb-legend'},b.items.map((x,i)=>h('div',{},h('i',{style:{background:SEG[i%4]}}),h('span',{class:'flag'},x.flag||''),h('b',{},x.label),h('span',{class:'mute'},`${f(x.value)} · ${pct(x.value,tot)}`)))))},
  tiles:b=>h('div',{class:'tiles'},b.items.map(x=>h('div',{class:'tile'+(x.tone?' '+x.tone:'')},
    (x.flag||x.emoji)?h('span',{class:'t-ic'},x.flag||x.emoji):null,h('span',{class:'t-l'},x.label),h('b',{class:'t-v'},x.value),x.sub?h('span',{class:'t-s mute'},x.sub):null))),
  media:b=>h('div',{class:'media'},b.items.map(x=>h('article',{class:'m-card'+(x.sel?' sel':'')},thumb(x.scene,'thumb'),
    h('div',{class:'m-body'},h('div',{class:'m-top'},h('b',{},x.title),x.badge?badge(x.badge.tone,x.badge.ic,x.badge.t):null),h('span',{class:'mute'},x.sub),
      h('dl',{class:'m-meta'},x.meta.map(([k,v])=>h('div',{},h('dt',{},k),h('dd',{},v)))))))),
  sched:b=>{const span=b.to-b.from+(b.hours?0:1),pos=d=>(d-b.from)/span*100;
    return h('div',{class:'sched',role:'img','aria-label':'Schedule from April '+b.from+' to '+b.to},
      h('div',{class:'s-axis'},h('span',{}),h('div',{class:'s-track'},b.ticks.map(([d,l])=>h('span',{class:'s-tick',style:{left:pos(d)+'%'}},l)))),
      b.rows.map(r=>h('div',{class:'s-row'},h('div',{class:'s-lab'},h('b',{},r.label),h('span',{class:'mute'},r.sub)),
        h('div',{class:'s-track'},b.ticks.map(([d])=>h('i',{class:'s-grid',style:{left:pos(d)+'%'}})),r.marks.length?r.marks.map(([a,z,c])=>h('span',{class:'s-mark '+(c||'c1')+(z>a?' range':''),style:{left:pos(a)+'%',width:Math.max(2.4,(z-a+1)/span*100)+'%'}})):h('span',{class:'s-none mute'},'On request')))))},
  map:b=>{const X=lon=>lon+180,Y=lat=>90-lat,[ox,oy]=[X(b.office[0]),Y(b.office[1])],col=['var(--c1)','var(--c2)','var(--c3)','var(--c4)'];
    const lab=['New York','London','Berlin','Bengaluru','Singapore','Tokyo','Sydney','Austin'];let g='';
    for(const lon of [-150,-120,-90,-60,-30,0,30,60,90,120,150])g+=`<line x1="${X(lon)}" x2="${X(lon)}" y1="18" y2="136" stroke="var(--line)" stroke-width=".4"/>`;
    for(const lat of [60,30,0,-30])g+=`<line y1="${Y(lat)}" y2="${Y(lat)}" x1="0" x2="360" stroke="var(--line)" stroke-width=".4"/>`;
    b.cities.forEach(c=>{const x=X(c.at[0]),y=Y(c.at[1]),d=Math.hypot(x-ox,y-oy);g+=`<path d="M${x} ${y}Q${(x+ox)/2} ${(y+oy)/2-d*.16} ${ox} ${oy}" fill="none" stroke="${col[c.r]}" stroke-width="${(.5+c.k*.12).toFixed(2)}" opacity=".55"/>`});
    b.cities.forEach(c=>{const x=X(c.at[0]),y=Y(c.at[1]);g+=`<rect x="${x-1.4}" y="${y-1.4}" width="2.8" height="2.8" fill="${col[c.r]}"/>`+(lab.includes(c.c)?`<text x="${x+3}" y="${y+1.6}" font-size="4.6" fill="var(--mute)" font-family="Geist,Inter,sans-serif">${c.c}</text>`:'')});
    g+=`<rect x="${ox-2.4}" y="${oy-2.4}" width="4.8" height="4.8" fill="var(--ink)"/><text x="${ox+4}" y="${oy+1.6}" font-size="5" font-weight="600" fill="var(--ink)" font-family="Geist,Inter,sans-serif">Palo Alto</text>`;
    const el=h('div',{class:'routemap',role:'img','aria-label':'Map of flights from '+b.cities.length+' cities to Palo Alto'});
    el.innerHTML=`<svg viewBox="0 18 360 118" preserveAspectRatio="xMidYMid meet">${g}</svg>`;
    el.append(h('div',{class:'legend'},b.legend.map((r,i)=>h('span',{},h('i',{style:{background:col[i]}}),r))));return el},
  tzstrip:b=>{const pos=x=>x/24*100,segs=o=>{const s=(((9-o)%24)+24)%24,e=s+9;return e<=24?[[s,e]]:[[s,24],[0,e-24]]};
    return h('div',{class:'sched',role:'img','aria-label':'Working hours of each city on Palo Alto time'},
      h('div',{class:'s-axis'},h('span',{}),h('div',{class:'s-track'},[0,6,12,18].map(t=>h('span',{class:'s-tick',style:{left:pos(t)+'%'}},String(t).padStart(2,'0')+':00 PT')))),
      b.rows.map(r=>h('div',{class:'s-row'},h('div',{class:'s-lab'},h('b',{},r.label),h('span',{class:'mute'},`${r.people} ${r.people>1?'people':'person'} · ${r.off?'+'+r.off+'h':'same time'}`)),
        h('div',{class:'s-track'},[6,12,18].map(t=>h('i',{class:'s-grid',style:{left:pos(t)+'%'}})),h('span',{class:'s-win',style:{left:pos(b.window[0])+'%',width:pos(b.window[1]-b.window[0])+'%'}}),segs(r.off).map(([a,z])=>h('span',{class:'s-mark c2',style:{left:pos(a)+'%',width:pos(z-a)+'%'}}))))),
      h('div',{class:'mute small'},b.note))},
  agenda:b=>h('div',{class:'agenda'},b.days.map(d=>h('div',{class:'ag-col'},h('b',{class:'ag-d'},d[0]),d[1].map(s=>h('div',{class:'ag-it '+s[3]},h('span',{class:'ag-t'},s[0]),h('b',{},s[1]),h('span',{class:'mute'},s[2])))))),
  checklist:b=>h('div',{class:'checklist'},b.items.map(x=>h('div',{class:'ck-row'+(x.done?' done':'')},h('span',{class:'ck-ic '+(x.done?'ok':x.risk?'bad':'')},icon(x.done?'check':x.risk?'alert':'clock',13)),h('div',{class:'grow'},h('b',{},x.t),h('span',{class:'mute'},x.who)),h('span',{class:'ck-due'+(x.risk?' bad':'')},x.due)))),
  progress:b=>h('div',{class:'progress'},b.items.map(x=>h('div',{class:'p-row2'},h('div',{class:'p-top'},h('span',{},x.label),h('span',{class:'mute'},x.text)),
    h('div',{class:'p-bar',role:'progressbar','aria-valuemin':'0','aria-valuemax':String(x.max),'aria-valuenow':String(x.value),'aria-label':x.label+': '+x.text},h('i',{class:x.tone,style:{width:(x.max?x.value/x.max*100:0)+'%'}}))))),
  status:b=>h('div',{class:'status-list'},b.items.map(s=>h('div',{class:'status-row'},h('div',{},h('b',{},s.name),h('span',{class:'mute'},s.due)),badge(STATUS[s.tone][1],STATUS[s.tone][0],s.text)))),
};
const CHARTS={bar:ch.bar,hbar:ch.hbar,line:ch.line,area:ch.area,donut:ch.donut,grouped:ch.grouped,waffle:ch.waffle};

/** mode: 'chart' | 'table' | 'auto' (auto = what suits the data: some answers are tables first) */
export function renderBody(metric,{filter='All',mode='auto',markers=[]}={}){
  const v=view(metric,filter),wrap=h('div',{class:'comp-body'});
  v.top?.forEach(b=>wrap.append(BLOCKS[b.k](b)));
  const asTable=v.type==='table'||mode==='table'||(mode==='auto'&&v.prefer==='table');
  if(asTable)wrap.append(tableEl(v.table,metric));
  else if(v.type==='kpi'){
    wrap.append(h('div',{class:'kpi'},h('div',{class:'kpi-v serif'},v.value),h('div',{class:'kpi-d'},v.chips.map(c=>badge(c.tone,c.icon,c.text)),h('span',{class:'mute'},v.label))));
  }else{
    wrap.append(v.type==='line'?ch.line(v,{markers}):CHARTS[v.type](v));
    if((v.type==='line'||v.type==='area')&&v.series.length>1)wrap.insertAdjacentHTML('beforeend',ch.legend(v));
  }
  if(v.foot)wrap.append(h('dl',{class:'foot-rows'},v.foot.map(([k,val],i)=>h('div',{class:i===v.foot.length-1&&v.foot.length>1?'last':''},h('dt',{},k),h('dd',{},val)))));
  return wrap;
}
export const hasChart=metric=>!!CHARTS[view(metric).type];
