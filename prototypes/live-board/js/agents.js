// A personal view of your agents (not an IT console): what each one may do, how active it is, what it decided,
// and three clear levels instead of an on/off switch. Turning one off shows what depends on it first.
import {h,icon,toast,popover} from './util.js';
import {state,set} from './store.js';
import {badge} from './components.js';
import {sim,fmtTime,LEVELS,PRESETS,AGENT_OF} from './data.js';
import {focusCard} from './pin.js';

const now=()=>sim.now().getTime();
const agentByName=n=>state.agents.find(a=>a.name===n);
export const levelOf=name=>agentByName(name)?.level||'suggest';
const when=t=>{const d=new Date(t),days=Math.floor((now()-t)/864e5);return days<1?'today '+fmtTime(d):days===1?'yesterday '+fmtTime(d):days+' days ago'};
const lastDecision=a=>state.decisions.find(d=>d.agent===a.name);
const pendingFor=a=>state.alerts.filter(x=>x.agent===a.name&&x.status==='pending'&&x.impact.hi*1000>=state.threshold).length;
const dependsOn=a=>state.cards.filter(c=>AGENT_OF[c.metric]===a.id);
function statusOf(a){
  if(a.level==='off')return{tone:'muted',ic:'pause',text:'Off'};
  const p=pendingFor(a);
  if(a.level==='approval'&&p)return{tone:'warn',ic:'alert',text:`Waiting for your approval (${p})`};
  return a.level==='suggest'?{tone:'info',ic:'spark',text:'Suggesting'}:{tone:'ok',ic:'check',text:'Active'};
}
function spark(vals,w=120,hh=28){
  const mx=Math.max(...vals,1),pts=vals.map((v,i)=>[i*w/(vals.length-1),hh-2-v/mx*(hh-6)]);
  const d='M'+pts.map(p=>p.map(n=>n.toFixed(1)).join(' ')).join(' L');
  const el=document.createElement('span');el.className='spark';el.setAttribute('role','img');el.setAttribute('aria-label','Decisions per day, last 14 days');
  el.innerHTML=`<svg width="${w}" height="${hh}" viewBox="0 0 ${w} ${hh}"><path d="${d} L${w} ${hh} L0 ${hh}Z" fill="var(--c1)" opacity=".12"/><path d="${d}" fill="none" stroke="var(--c1)" stroke-width="1.6" stroke-linejoin="round"/></svg>`;return el;
}

/* ---------- level changes (with the impact shown first when turning off) ---------- */
function setLevel(a,level,anchor){
  if(level===a.level)return;
  if(level==='off'){
    const deps=dependsOn(a),pend=pendingFor(a);
    const el=h('div',{role:'dialog','aria-label':`Turn off ${a.name}`},
      h('div',{class:'p-head'},h('b',{},`Turn off ${a.name}?`),h('button',{class:'icon-btn','aria-label':'Close',onclick:()=>close()},icon('x'))),
      h('div',{class:'p-sec'},
        deps.length?h('div',{class:'impact-note'},icon('alert',14),h('div',{},h('b',{},`${deps.length} card${deps.length>1?'s':''} on your board depend${deps.length>1?'':'s'} on this agent`),
          h('ul',{class:'plain'},deps.map(c=>h('li',{},c.title))))):h('span',{class:'mute'},'No cards on your board depend on this agent.'),
        h('span',{class:'mute'},`They keep their last data, but ${pend?`${pend} pending alert${pend>1?'s':''} will be hidden and `:''}no new alerts will come from ${a.name}.`)),
      h('div',{class:'p-foot'},h('button',{class:'btn ghost',onclick:()=>close()},'Keep it on'),h('button',{class:'btn pri',onclick:()=>{apply(a,level);close()}},`Turn off ${a.name}`)));
    const close=popover(anchor,el,{width:380});return;
  }
  apply(a,level);
}
function apply(a,level){
  const was=a.level;a.level=level;set({agents:state.agents});
  const L=LEVELS.find(l=>l[0]===level);
  toast(`${a.name}: ${L[1]}`,[{label:'Undo',fn:()=>{a.level=was;set({agents:state.agents})}}]);
}
function level(a){
  return h('div',{class:'seg lvl',role:'radiogroup','aria-label':`Autonomy level for ${a.name}`},LEVELS.map(([id,lab,tip])=>
    h('button',{class:a.level===id?'on':'',role:'radio','aria-checked':String(a.level===id),'data-tip':tip,onclick:e=>setLevel(a,id,e.currentTarget)},lab)));
}

/* ---------- the list ---------- */
const FILTERS=[['all','All'],['active','Active'],['approval','Needs approval'],['off','Off']];
let filter='all';
export function renderAgents(){
  if(state.agentOpen)return detail(state.agents.find(a=>a.id===state.agentOpen));
  const week=state.decisions.filter(d=>now()-d.at<7*864e5).length;
  const pend=state.alerts.filter(a=>a.status==='pending'&&a.impact.hi*1000>=state.threshold&&levelOf(a.agent)!=='off').length;
  const active=state.agents.filter(a=>a.level!=='off').length;
  const stat=(ic,n,l)=>h('div',{class:'a-stat'},h('span',{class:'a-ic'},icon(ic,16)),h('div',{},h('b',{},String(n)),h('span',{class:'mute'},l)));
  const list=state.agents.filter(a=>filter==='all'||(filter==='active'&&a.level!=='off')||(filter==='approval'&&a.level==='approval')||(filter==='off'&&a.level==='off'));
  return h('div',{class:'agents-page'},
    h('header',{class:'canvas-head'},h('button',{class:'btn ghost',onclick:()=>set({view:'board',agentOpen:null})},icon('chevl',14),'Dashboard'),h('div',{class:'title-row'},h('h1',{class:'serif'},'Your agents'),h('span',{class:'mute'},'What each one may do for you'))),
    h('div',{class:'a-stats'},stat('bot',active,'agents active'),stat('check',week,'decisions this week'),stat('alert',pend,'approvals pending')),
    h('div',{class:'a-bar'},
      h('div',{class:'filters',role:'group','aria-label':'Filter agents'},FILTERS.map(([id,l])=>h('button',{class:'chip'+(filter===id?' on':''),'aria-pressed':String(filter===id),onclick:()=>{filter=id;set({view:'agents'})}},l)))),
    h('div',{class:'a-list'},list.length?list.map(a=>row(a)):h('div',{class:'empty-board'},h('p',{class:'mute'},'No agents match this filter.'))));
}
function row(a){
  const st=statusOf(a),ld=lastDecision(a),deps=dependsOn(a).length;
  return h('article',{class:'a-row'+(a.level==='off'?' off':'')},
    h('div',{class:'a-main'},h('div',{class:'a-name'},h('b',{},a.name),badge(st.tone,st.ic,st.text)),h('p',{class:'mute'},a.scope),
      h('div',{class:'a-meta'},spark(a.activity),h('span',{class:'mute'},ld?`Last decision: ${ld.text.replace(/^(Approved|Snoozed[^:]*|Undid): ?/,'$1: ')} · ${when(ld.at)}`:'No decisions yet'))),
    h('div',{class:'a-side'},level(a),h('div',{class:'a-links'},h('span',{class:'mute small'},deps?`${deps} card${deps>1?'s':''} depend on it`:'No cards depend on it'),
      h('button',{class:'btn sm ghost',onclick:()=>set({agentOpen:a.id})},'Decisions ',icon('chevr',12)))));
}

/* ---------- agent detail: timeline of decisions, each linked to what caused it ---------- */
function detail(a){
  const st=statusOf(a);
  const items=[...state.decisions.filter(d=>d.agent===a.name).map(d=>({kind:d.kind,text:d.text,at:d.at,cardId:d.cardId,alertId:d.alertId})),
    ...state.alerts.filter(x=>x.agent===a.name).map(x=>({kind:'raised',text:'Raised an alert: '+x.title,at:x.raisedAt,cardId:x.cardId,alertId:x.id,status:x.status}))].sort((x,y)=>y.at-x.at);
  const tone={approved:['ok','check','Approved'],snoozed:['warn','clock','Snoozed'],ignored:['muted','x','Ignored'],undone:['muted','refresh','Undone'],raised:['info','alert','Raised']};
  return h('div',{class:'agents-page'},
    h('header',{class:'canvas-head'},h('button',{class:'btn ghost',onclick:()=>set({agentOpen:null})},icon('chevl',14),'All agents'),h('div',{class:'title-row'},h('h1',{class:'serif'},a.name),badge(st.tone,st.ic,st.text))),
    h('div',{class:'a-detail-top'},h('p',{class:'mute'},a.scope),level(a)),
    h('h2',{class:'a-h2'},'Decision timeline'),
    h('ol',{class:'timeline'},items.length?items.map(it=>{const [t,ic,l]=tone[it.kind]||tone.raised;
      return h('li',{},h('span',{class:'tl-dot'}),h('div',{class:'tl-body'},h('div',{class:'tl-top'},badge(t,ic,l),h('span',{class:'mute'},when(it.at))),h('b',{},it.text),
        h('div',{class:'tl-links'},it.cardId?h('button',{class:'btn sm ghost',onclick:()=>{set({view:'board'});focusCard(it.cardId)}},icon('board',13),'View card'):null,
          it.alertId?h('button',{class:'btn sm ghost',onclick:()=>{const al=state.alerts.find(x=>x.id===it.alertId);if(al&&al.status==='pending'){state.alertFront=al.id;set({view:'board',alertFront:al.id});setTimeout(()=>document.querySelector('.alert-zone')?.scrollIntoView({behavior:'smooth',block:'center'}),80)}else toast('This alert is already resolved.')}},icon('alert',13),'View alert'):null)))}):h('li',{},h('span',{class:'mute'},'No decisions yet.'))));
}
document.addEventListener('open-agent',e=>set({view:'agents',agentOpen:e.detail,split:true}));

export {row as _agentRow};
