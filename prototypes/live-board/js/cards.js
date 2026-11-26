// A live card: body + footer that always says how fresh the data is, when it updates next, and how often.
// States live inside the card: refreshing, stale, failed (with Retry) and paused. Per-card frequency, unpin and resize.
import {h,icon,toast,openMenu,popover} from './util.js';
import {state,set,fresh as justPinned} from './store.js';
import {renderBody,badge} from './components.js';
import {sim,fmtTime,rel,view,MIN_SPAN,TZ} from './data.js';
import {freqBlock,sentence,unpinCard} from './pin.js';
import {whyPanel} from './explain.js';
import {traceForMetric} from './trace.js';
import {alertFor} from './alerts.js';

const REGION_AWARE=m=>['flightCosts','attendeeBreakdown','travelStatus','registrationTrend'].includes(m);
const INTERVAL={Hourly:60,Daily:1440,Weekly:10080,Monthly:43200};
export function statusOf(c){
  if(c.paused)return'paused';if(c.refreshing)return'refreshing';if(c.failed)return'failed';
  return (sim.now().getTime()-c.updatedAt)/60000>INTERVAL[c.freq]*1.5?'stale':'ok';
}
export function nextLabel(freq){
  const now=sim.now();
  if(freq==='Hourly')return 'next at '+fmtTime(new Date(Math.ceil(now.getTime()/3600000)*3600000));
  if(freq==='Daily')return 'next at 08:00 tomorrow';
  if(freq==='Weekly')return 'next Mon 08:00';
  return 'next on the 1st, 08:00';
}
const ageMin=c=>(sim.now().getTime()-c.updatedAt)/60000;
const stamp=c=>{const d=new Date(c.updatedAt);return `${d.toLocaleDateString('en-GB',{weekday:'short',day:'numeric',month:'short',timeZone:'America/Los_Angeles'})}, ${fmtTime(d)} ${TZ}`};
/* the smallest width (in grid columns) at which this card still shows its information */
export function minSpan(c){const v=view(c.metric);const t=(v.type==='table'||v.prefer==='table')?'table':v.type;const wide=v.top?.some(b=>['media','sched','agenda','map','tzstrip','checklist'].includes(b.k));return wide?Math.max(2,MIN_SPAN[t]||1):(MIN_SPAN[t]||1)}

/* ---------- actions ---------- */
const save=()=>set({cards:state.cards});
export function refreshNow(c){
  if(c.refreshing)return;
  c.refreshing=true;save();
  setTimeout(()=>{c.refreshing=false;c.failed=false;c.updatedAt=sim.now().getTime();save();toast(`Refreshed “${c.title}”`)},/[?&]nt\b/.test(location.search)?50:1600);
}
function togglePause(c){c.paused=!c.paused;save();toast(c.paused?`Paused “${c.title}”. It keeps its last data.`:`Resumed “${c.title}”.`)}
export function editFrequency(anchor,c){
  const s={freq:c.freq,tz:c.tz||TZ},fb=freqBlock(c.metric,s);
  const el=h('div',{role:'dialog','aria-label':'Edit update frequency'},
    h('div',{class:'p-head'},h('b',{},'Update frequency'),h('button',{class:'icon-btn','aria-label':'Close',onclick:()=>close()},icon('x'))),
    h('div',{class:'p-sec'},h('span',{class:'mute'},c.title),fb.el),
    h('div',{class:'p-foot'},h('button',{class:'btn ghost',onclick:()=>close()},'Cancel'),h('button',{class:'btn acc',onclick:()=>{c.freq=s.freq;c.tz=s.tz;save();close();toast(sentence(c.freq,c.tz))}},icon('check'),'Save')));
  const close=popover(anchor,el,{width:340});
}
function whyPopover(anchor,c){
  let full=false;const host=h('div',{role:'dialog','aria-label':'Why this card'});
  const paint=()=>{const tr=traceForMetric(c.metric,'All');host.replaceChildren(h('div',{class:'p-head'},h('b',{},c.title),h('button',{class:'icon-btn','aria-label':'Close',onclick:()=>close()},icon('x'))),h('div',{class:'p-sec'},whyPanel(tr,{full,onTrace:()=>{full=!full;paint()}})))};
  paint();const close=popover(anchor,host,{width:420});
}
export function minToast(c){toast(`“${c.title}” is already at its smallest useful size. Any smaller and it would hide information, so it stays here.`,[],4600)}
export const STEP_H=140;
function cardMenu(anchor,c){
  openMenu(anchor,[
    {icon:'refresh',label:'Refresh now',fn:()=>refreshNow(c)},
    {icon:'pause',label:c.paused?'Resume updates':'Pause updates',fn:()=>togglePause(c)},
    {icon:'clock',label:'Edit frequency',fn:()=>editFrequency(anchor,c)},
    {icon:'at',label:'Ask about this',fn:()=>document.dispatchEvent(new CustomEvent('ask-about',{detail:c.id}))},
    {icon:'info',label:'Why this?',fn:()=>whyPopover(anchor,c)},
    {icon:'expand',label:'Make larger',fn:()=>document.dispatchEvent(new CustomEvent('resize-card',{detail:{id:c.id,by:1}}))},
    {icon:'shrink',label:'Make smaller',fn:()=>document.dispatchEvent(new CustomEvent('resize-card',{detail:{id:c.id,by:-1}}))},
    {icon:'chevd',label:'Make taller',fn:()=>document.dispatchEvent(new CustomEvent('resize-card',{detail:{id:c.id,dh:STEP_H}}))},
    {icon:'chevu',label:'Make shorter',fn:()=>document.dispatchEvent(new CustomEvent('resize-card',{detail:{id:c.id,dh:-STEP_H}}))},
    {icon:'x',label:'Unpin from board',fn:()=>unpinCard(c.id)},
  ],{align:'right'});
}

/* ---------- render ---------- */
export function renderCard(c,{filter='All',demo='ready',empty=false}={}){
  const st=statusOf(c),art=h('article',{class:'card st-'+st+(st==='paused'||st==='failed'||st==='stale'?' dim':''),'data-id':c.id,'data-span':c.span,'data-min':minSpan(c),tabindex:'-1'});
  const menuBtn=h('button',{class:'icon-btn','aria-label':`Card menu for ${c.title}`,'aria-haspopup':'menu',onclick:e=>cardMenu(e.currentTarget,c)},icon('more'));
  art.append(h('header',{class:'card-head'},
    h('div',{class:'card-title'},h('b',{},c.title),h('span',{class:'mute'},c.source)),
    h('div',{class:'card-tools'},filter!=='All'&&REGION_AWARE(c.metric)?badge('info','filter',filter):null,
      alertFor(c.id)?h('button',{class:'badge warn as-btn','data-tip':alertFor(c.id).title,onclick:()=>document.dispatchEvent(new CustomEvent('open-alert',{detail:c.id}))},icon('alert'),'Alert'):null,menuBtn)));
  if(c.h){art.style.minHeight=c.h+'px';art.style.setProperty('--ch',c.h+'px');art.classList.add('sized')}
  if(justPinned.has(c.id)){art.classList.add('enter');justPinned.delete(c.id)}
  art.append(h('div',{class:'rh','data-tip-left':'','data-tip':'Drag to resize','aria-hidden':'true'}),h('div',{class:'rb','data-tip':'Drag to make taller','aria-hidden':'true'}));
  if(demo==='loading'){art.append(h('div',{class:'card-state'},h('div',{class:'skeleton',style:{height:'18px',width:'60%'}}),h('div',{class:'skeleton',style:{height:'110px'}})));return art}
  if(empty){art.append(h('div',{class:'card-state'},badge('muted','info','No data'),h('p',{class:'mute'},'Nothing matches this card’s filters right now.'),h('button',{class:'btn sm'},'Clear filter')),h('footer',{class:'card-foot'},h('span',{},`Updated ${rel(ageMin(c))} · ${nextLabel(c.freq)}`),badge('info','clock',c.freq)));return art}
  if(demo==='error'){art.append(h('div',{class:'card-state err'},badge('bad','alert','Couldn’t update'),h('p',{class:'mute'},'The source didn’t answer.'),h('button',{class:'btn sm',onclick:()=>document.dispatchEvent(new CustomEvent('demo-set',{detail:'ready'}))},icon('refresh'),'Retry')));return art}
  if(st==='failed')art.append(h('div',{class:'card-banner bad',role:'alert'},badge('bad','alert','Couldn’t update'),h('span',{},`Showing data from ${rel(ageMin(c))}.`),h('button',{class:'btn sm',onclick:()=>refreshNow(c)},icon('refresh'),'Retry')));
  if(st==='stale')art.append(h('div',{class:'card-banner warn'},badge('warn','clock','Data is late'),h('span',{},`Expected by 08:00. Last data ${rel(ageMin(c))}.`),h('button',{class:'btn sm',onclick:()=>refreshNow(c)},icon('refresh'),'Refresh now')));
  if(st==='paused')art.append(h('div',{class:'card-banner'},badge('muted','pause','Paused'),h('span',{},'Updates are off. Showing the last data.'),h('button',{class:'btn sm',onclick:()=>togglePause(c)},'Resume')));
  art.append(renderBody(c.metric,{filter:REGION_AWARE(c.metric)?filter:'All',markers:c.marker?[{i:c.marker.i}]:[]}));
  const fresh=st==='refreshing'?h('span',{class:'refreshing','aria-live':'polite'},h('span',{class:'spin'}),'Refreshing…'):
    h('span',{'data-tip':'Data from '+stamp(c),tabindex:'0'},`Updated ${rel(ageMin(c))}`+(st==='paused'?' · updates paused':` · ${nextLabel(c.freq)}`));
  art.append(h('footer',{class:'card-foot'},fresh,
    h('button',{class:'badge info as-btn','aria-label':`Update frequency: ${c.freq}. Edit.`,'data-tip':sentence(c.freq,c.tz||TZ),onclick:e=>editFrequency(e.currentTarget,c)},icon(st==='paused'?'pause':'clock'),c.freq)));
  return art;
}
