// Proactive alerts: what happened, impact as a range WITH its premise, expected vs actual, a recommendation, and clear actions.
// One alert at a time with a "+N pending" counter; a value threshold keeps small things out of the way.
import {h,icon,toast,openMenu,popover} from './util.js';
import {state,set} from './store.js';
import {badge} from './components.js';
import {sim,fmtTime} from './data.js';
import {focusCard} from './pin.js';
import {levelOf} from './agents.js';

const now=()=>sim.now().getTime();
const hhmm=t=>fmtTime(new Date(t));
const when=t=>{const d=new Date(t),today=new Date(now()).toDateString()===d.toDateString();return(today?'today ':d.toLocaleDateString('en-GB',{weekday:'short',day:'numeric',month:'short',timeZone:'America/Los_Angeles'})+' ')+hhmm(t)};
export const range=i=>`$${i.lo}k–${i.hi}k`;
const live=a=>state.cards.some(c=>c.id===a.cardId);
export const alertFor=cardId=>state.alerts.find(a=>a.cardId===cardId&&a.status==='pending'&&a.impact.hi*1000>=state.threshold&&levelOf(a.agent)!=='off'&&live(a));

const wake=()=>{let ch=false;state.alerts.forEach(a=>{if(a.status==='snoozed'&&a.snoozeUntil<=now()){a.status='pending';ch=true}});return ch};
export function logDecision(d){state.decisions.unshift({id:'d'+Math.random().toString(36).slice(2,7),at:now(),...d})}
const save=()=>set({alerts:state.alerts,decisions:state.decisions,alertFront:state.alertFront});

/* which alerts are in play */
function queue(){
  wake();
  const above=state.alerts.filter(a=>a.status==='pending'&&a.impact.hi*1000>=state.threshold&&levelOf(a.agent)!=='off'&&live(a)).sort((x,y)=>y.impact.hi-x.impact.hi);
  const front=state.alerts.find(a=>a.id===state.alertFront&&(a.status==='applied'||(a.status==='pending')));
  const current=front||above[0]||null;
  return{current,rest:above.filter(a=>a!==current),below:state.alerts.filter(a=>a.status==='pending'&&a.impact.hi*1000<state.threshold)};
}

/* ---------- actions ---------- */
const stepDone=a=>current(a).steps.every(s=>s.status==='applied');
function approveStep(a,s){
  s.status='applied';s.at=now();
  logDecision({agent:a.agent,kind:'approved',text:'Approved: '+s.text,alertId:a.id,cardId:a.cardId});
  if(stepDone(a)){a.status='applied';a.appliedAt=now();state.alertFront=a.id}
  save();toast(a.status==='applied'?'Applied and verified.':'Step applied.');
}
function undo(a){
  current(a).steps.forEach(s=>{s.status=null});a.status='pending';state.alertFront=a.id;
  logDecision({agent:a.agent,kind:'undone',text:'Undid: '+a.title,alertId:a.id,cardId:a.cardId});save();toast('Undone. Nothing is applied now.');
}
function snooze(a,kind){
  const card=state.cards.find(c=>c.id===a.cardId);
  const until=kind==='day'?now()+864e5:kind==='week'?now()+7*864e5:Math.ceil(now()/3600000)*3600000;
  const label=kind==='day'?'1 day':kind==='week'?'1 week':'until the next update';
  a.status='snoozed';a.snoozeUntil=until;state.alertFront=null;
  logDecision({agent:a.agent,kind:'snoozed',text:`Snoozed ${label}: ${a.title}`,alertId:a.id,cardId:a.cardId});save();
  toast(`Snoozed until ${when(until)}`,[{label:'Undo',fn:()=>{a.status='pending';state.alertFront=a.id;save()}}]);
}
function ignore(a){
  a.status='ignored';state.alertFront=null;
  logDecision({agent:a.agent,kind:'ignored',text:'Ignored: '+a.title,alertId:a.id,cardId:a.cardId});save();
  toast('Ignored. The agent keeps watching and raises a new one only if the number moves.',[{label:'Undo',fn:()=>{a.status='pending';state.alertFront=a.id;save()}}]);
}
const shown=a=>a.revealed??(a.altIndex>=0?a.altIndex+1:0);
function alternative(a){
  if(!a.alts?.length||shown(a)>=a.alts.length){toast('That is every option I found. Switch between them above.');return}
  a.thinking=true;save();
  setTimeout(()=>{a.thinking=false;a.revealed=shown(a)+1;a.altIndex=a.revealed-1;save()},FAST()?30:800); // reveals the next option; the user can move between all revealed ones
}
const goOption=(a,i)=>{a.altIndex=i;save()};
const FAST=()=>/[?&]nt\b/.test(location.search);
const current=a=>a.altIndex>=0&&a.alts?.[a.altIndex]?{...a.alts[a.altIndex]}:{text:a.rec.text,cost:a.rec.cost,steps:a.steps};
export const activeRec=a=>current(a);
function feedback(a,v){a.feedback=a.feedback===v?null:v;save();if(a.feedback)toast(v==='up'?'Thanks. We’ll keep alerts like this.':'Thanks. We’ll raise the bar for alerts like this.')}

/* ---------- render ---------- */
/* Decisions: first a count you can read at a glance, then the list, then one alert opened in full when you click it. */
export function renderAlertBar(){
  wake();
  const pend=state.alerts.filter(a=>a.status==='pending'&&a.impact.hi*1000>=state.threshold&&levelOf(a.agent)!=='off'&&live(a)).sort((x,y)=>y.impact.hi-x.impact.hi);
  const open=state.alerts.find(a=>a.id===state.alertFront&&(a.status==='pending'||a.status==='applied')&&live(a));
  if(!pend.length&&!open)return null;
  const lo=pend.reduce((s,a)=>s+a.impact.lo,0),hi=pend.reduce((s,a)=>s+a.impact.hi,0),r1=n=>Math.round(n*10)/10;
  const wrap=h('section',{class:'decide','aria-label':'Decisions waiting for you'});
  wrap.append(h('header',{class:'dec-head'},
    h('div',{class:'dec-n','aria-hidden':'true'},String(pend.length)),
    h('div',{class:'dec-t'},h('b',{},pend.length===1?'1 decision is waiting for you':`${pend.length} decisions are waiting for you`),
      h('span',{class:'mute'},pend.length?`About $${r1(lo)}k–${r1(hi)}k at stake. Open one to see the details.`:'Nothing else is waiting.')),
    h('span',{class:'grow'}),
    h('button',{class:'btn sm ghost',onclick:e=>historyPop(e.currentTarget)},icon('clock',13),'Approvals history'),
    h('button',{class:'btn sm ghost',onclick:e=>thresholdPop(e.currentTarget)},icon('filter',13),`Alert limit: $${state.threshold/1000}k`),
    h('button',{class:'btn sm',onclick:()=>set({view:'plan',agentOpen:null})},icon('calendar',13),'Next days')));
  if(pend.length)wrap.append(h('div',{class:'dec-list',role:'list'},pend.map(a=>{const on=open?.id===a.id;
    return h('button',{class:'dec-row'+(on?' on':''),role:'listitem','aria-expanded':String(on),onclick:()=>{state.alertFront=on?null:a.id;save()}},
      h('span',{class:'dec-ic'},icon('alert',14)),h('span',{class:'dec-title'},h('b',{},a.title),h('span',{class:'mute'},a.agent)),h('span',{class:'dec-range'},range(a.impact)),icon(on?'chevu':'chevd',14))})));
  if(open)wrap.append(open.status==='applied'?resultCard(open,h('span')):alertCard(open,[],[],h('span')));
  return wrap;
}
function alertCard(a,rest,below,tools){
  const rec=current(a),multi=rec.steps.length>1,canAct=levelOf(a.agent)==='approval';
  const el=h('article',{class:'alert-card','data-alert':a.id});
  el.append(h('header',{class:'ac-head'},
    h('div',{class:'ac-title'},h('div',{class:'ac-kicker'},badge('warn','alert','Needs your decision'),h('span',{class:'mute'},`${a.agent} · identified ${when(a.raisedAt)}`)),h('h2',{},a.title)),
    h('div',{class:'ac-side'},rest.length?h('button',{class:'btn sm','aria-label':`${rest.length} more alerts pending`,onclick:e=>queuePop(e.currentTarget,rest)},`+${rest.length} pending`):null,
      h('button',{class:'icon-btn','aria-label':'View the card this alert is about','data-tip':'View card',onclick:()=>focusCard(a.cardId)},icon('chevr')))));
  el.append(h('p',{class:'ac-what'},a.what));
  el.append(h('div',{class:'ac-nums'},
    h('div',{},h('span',{class:'k'},'Expected'),h('b',{},a.expected)),h('div',{},h('span',{class:'k'},'Actual'),h('b',{},a.actual)),
    h('div',{},h('span',{class:'k'},'Difference'),badge(a.bad?'bad':'ok',a.bad?'alert':'trend',a.variance)),
    h('div',{class:'impact'},h('span',{class:'k'},'Estimated impact'),h('b',{class:'serif'},range(a.impact)),h('span',{class:'per'},a.impact.per),
      h('span',{class:'assume'},icon('info',12),'Based on: '+a.impact.assume))));
  const nOpt=shown(a);
  if(nOpt>0){const opts=[{label:'Recommended',cost:a.rec.cost},...a.alts.slice(0,nOpt).map((x,i)=>({label:'Option '+String.fromCharCode(66+i),cost:x.cost}))],cur=a.altIndex+1;
    el.append(h('div',{class:'ac-opts',role:'tablist','aria-label':'Options for this alert'},
      h('button',{class:'icon-btn','aria-label':'Previous option',disabled:cur===0?true:null,onclick:()=>goOption(a,cur-2)},icon('chevl',14)),
      opts.map((o,i)=>h('button',{class:'opt'+(i===cur?' on':''),role:'tab','aria-selected':String(i===cur),onclick:()=>goOption(a,i-1)},h('b',{},o.label),h('span',{class:'dot '+o.cost.tone}),h('span',{class:'mute'},o.cost.text))),
      h('button',{class:'icon-btn','aria-label':'Next option',disabled:cur===opts.length-1?true:null,onclick:()=>goOption(a,cur)},icon('chevr',14)),
      h('span',{class:'grow'}),h('span',{class:'mute small'},`${cur+1} of ${opts.length}`)))}
  el.append(h('div',{class:'ac-rec'+(a.thinking?' busy':'')},
    h('div',{class:'ac-rec-h'},icon('spark',13),a.altIndex>=0?`Option ${String.fromCharCode(66+a.altIndex)}`:'Recommendation',badge(rec.cost.tone,rec.cost.tone==='ok'?'check':rec.cost.tone==='warn'?'alert':'info',rec.cost.text)),
    a.thinking?h('div',{class:'working-row'},h('span',{class:'spin'}),'Looking for another option…'):h('p',{},rec.text),
    h('ol',{class:'ac-steps'},rec.steps.map((s,i)=>h('li',{class:s.status==='applied'?'done':''},
      h('span',{class:'n'},s.status==='applied'?icon('check',12):String(i+1)),
      h('div',{class:'grow'},h('b',{},s.text),h('span',{class:'mute'},'Changes: '+s.change)),
      s.status==='applied'?h('span',{class:'badge ok'},icon('check'),'Applied '+hhmm(s.at)):(multi&&canAct?h('button',{class:'btn sm acc',onclick:()=>approveStep(a,s)},'Approve'):null))))));
  if(!canAct)el.append(h('div',{class:'suggest-note'},badge('info','spark','Suggest only'),h('span',{},`${a.agent} can’t apply changes at your current setting. Make the change yourself, then mark it as handled, or `),h('button',{class:'btn sm ghost',onclick:()=>document.dispatchEvent(new CustomEvent('open-agent',{detail:state.agents.find(x=>x.name===a.agent)?.id}))},'let it act with approval')));
  const act=h('div',{class:'ac-actions'});
  if(!canAct)act.append(h('button',{class:'btn acc',onclick:()=>{a.status='resolved';state.alertFront=null;logDecision({agent:a.agent,kind:'approved',text:'Handled manually: '+a.title,alertId:a.id,cardId:a.cardId});save();toast('Marked as handled.')}},icon('check'),'Mark as handled'));
  else if(!multi)act.append(h('button',{class:'btn acc',onclick:()=>approveStep(a,rec.steps[0])},icon('check'),'Approve'));
  else act.append(h('span',{class:'mute small'},`${rec.steps.filter(s=>s.status==='applied').length} of ${rec.steps.length} steps approved`));
  act.append(h('button',{class:'btn',onclick:()=>ignore(a)},icon('x'),'Ignore'),
    a.alts?.length&&shown(a)<a.alts.length?h('button',{class:'btn',onclick:()=>alternative(a)},icon('refresh'),nOpt?'Ask for another option':'Ask for alternative'):'',
    h('button',{class:'btn',onclick:()=>document.dispatchEvent(new CustomEvent('ask-about',{detail:'alert:'+a.id}))},icon('msg'),'Discuss in chat'));
  el.append(act);
  el.append(h('footer',{class:'ac-foot'},
    h('button',{class:'btn sm ghost','aria-expanded':String(!!a.how),onclick:()=>{a.how=!a.how;save()}},icon(a.how?'chevu':'chevd',13),'How was this identified?'),
    h('span',{class:'grow'}),h('span',{class:'mute small'},'Was this useful?'),
    h('button',{class:'icon-btn'+(a.feedback==='up'?' on':''),'aria-pressed':String(a.feedback==='up'),'aria-label':'Useful',onclick:()=>feedback(a,'up')},icon('up',14)),
    h('button',{class:'icon-btn'+(a.feedback==='down'?' on':''),'aria-pressed':String(a.feedback==='down'),'aria-label':'Not useful',onclick:()=>feedback(a,'down')},icon('down',14)),
    tools));
  if(a.how)el.append(h('div',{class:'ac-how'},a.why,h('div',{class:'mute small'},`Your alert limit is $${state.threshold/1000}k. Change it with “Alert limit”.`)));
  return el;
}
function resultCard(a,tools){
  const rec=current(a);
  return h('article',{class:'alert-card done','data-alert':a.id},
    h('header',{class:'ac-head'},h('div',{class:'ac-title'},h('div',{class:'ac-kicker'},badge('ok','check',`Applied, verified at ${hhmm(a.appliedAt+180000)}`),h('span',{class:'mute'},a.agent)),h('h2',{},a.title))),
    h('ol',{class:'ac-steps'},rec.steps.map(s=>h('li',{class:'done'},h('span',{class:'n'},icon('check',12)),h('div',{class:'grow'},h('b',{},s.text),h('span',{class:'mute'},'Changed: '+s.change))))),
    h('div',{class:'ac-actions'},h('button',{class:'btn',onclick:()=>undo(a)},icon('refresh'),'Undo'),
      h('button',{class:'btn acc',onclick:()=>{a.status='resolved';state.alertFront=null;save()}},icon('check'),'Done'),
      h('button',{class:'btn ghost',onclick:()=>focusCard(a.cardId)},'View card'),tools));
}

/* ---------- popovers ---------- */
function queuePop(anchor,rest){
  const el=h('div',{role:'dialog','aria-label':'Other pending alerts'},h('div',{class:'p-head'},h('b',{},'Also pending'),h('button',{class:'icon-btn','aria-label':'Close',onclick:()=>close()},icon('x'))),
    h('div',{class:'p-sec'},rest.map(a=>h('button',{class:'p-row',onclick:()=>{state.alertFront=a.id;save();close()}},icon('alert',14),h('span',{class:'grow'},a.title),h('span',{class:'mute'},range(a.impact))))));
  const close=popover(anchor,el,{width:360});
}
function historyPop(anchor){
  const rows=state.decisions.slice(0,12);
  const el=h('div',{role:'dialog','aria-label':'Approvals history'},h('div',{class:'p-head'},h('b',{},'Approvals and decisions'),h('button',{class:'icon-btn','aria-label':'Close',onclick:()=>close()},icon('x'))),
    h('div',{class:'p-sec hist'},rows.length?rows.map(d=>h('div',{class:'hist-row'},badge(d.kind==='approved'?'ok':d.kind==='snoozed'?'warn':'muted',d.kind==='approved'?'check':d.kind==='snoozed'?'clock':'refresh',d.kind[0].toUpperCase()+d.kind.slice(1)),
      h('div',{class:'grow'},h('b',{},d.text),h('span',{class:'mute'},`${d.agent} · ${when(d.at)}`)),d.cardId?h('button',{class:'btn sm ghost',onclick:()=>{close();focusCard(d.cardId)}},'Card'):null)):h('span',{class:'mute'},'Nothing yet.')));
  const close=popover(anchor,el,{width:420});
}
function thresholdPop(anchor){
  let v=state.threshold;
  const sel=h('select',{class:'input','aria-label':'Alert limit',onchange:e=>{v=+e.target.value}},[0,1000,2000,5000,10000].map(n=>h('option',{value:n,selected:n===v?true:null},n?`$${n/1000}k`:'No limit')));
  const el=h('div',{role:'dialog','aria-label':'Alert limit'},h('div',{class:'p-head'},h('b',{},'Alert limit'),h('button',{class:'icon-btn','aria-label':'Close',onclick:()=>close()},icon('x'))),
    h('div',{class:'p-sec'},h('span',{class:'mute'},'Only alert me when the estimated impact (top of the range) is above:'),sel,h('span',{class:'mute small'},'Smaller things stay out of your way. You can still find them in the approvals history.')),
    h('div',{class:'p-foot'},h('button',{class:'btn ghost',onclick:()=>close()},'Cancel'),h('button',{class:'btn acc',onclick:()=>{set({threshold:v});close();toast(v?`Alerts now start at $${v/1000}k`:'Alerts show at any size')}},icon('check'),'Save')));
  const close=popover(anchor,el,{width:340});
}

/* ---------- creating alerts (used by the end-to-end flow) ---------- */
export function raiseAlert(a){state.alerts.unshift({status:'pending',altIndex:-1,feedback:null,how:false,raisedAt:now(),...a});state.alertFront=a.id;save()}
document.addEventListener('open-alert',e=>{const a=state.alerts.find(x=>x.cardId===e.detail&&x.status==='pending');if(a){state.alertFront=a.id;save();document.querySelector('.alert-zone')?.scrollIntoView({behavior:'smooth',block:'center'})}});

export {alertCard as _alertCard,resultCard as _resultCard};

/* ---------- what the agents find when you check for updates ---------- */
const TEMPLATES={
 hotelOptions:{agent:'Lodging',title:'Hotel group rate rose by $2,190 (+1.4%)',what:'Northgate Inn raised its group rate for April 6–24. The room block for 50 people now costs $2,190 more than at the last check.',expected:'$159,600',actual:'$161,790',variance:'▲ 1.4%',bad:true,
  impact:{lo:2.2,hi:6.5,per:'extra cost',assume:'the new rate holds for all 50 rooms and 21 nights'},rec:{text:'Ask Northgate Inn to hold the original rate for the group block.',cost:{tone:'muted',text:'No cost'}},
  steps:[{id:1,text:'Send a rate-hold request to Northgate Inn',change:'Hotel contract · block HB-204'}],
  alts:[{text:'Shorten the block by 2 nights for the 12 India attendees who arrive late, then tell them.',cost:{tone:'ok',text:'Saves about $3.7k'},steps:[{id:1,text:'Remove 2 nights from the block for India attendees',change:'Hotel contract · block HB-204'},{id:2,text:'Notify the 12 India attendees of the new check-in date',change:'Comms · attendee emails'}]},
        {text:'Move 20 attendees to Larkspur Hotel.',cost:{tone:'warn',text:'Costs about $4.1k more'},steps:[{id:1,text:'Move 20 rooms to Larkspur Hotel',change:'Hotel contract · new block'}]}],
  why:'Lodging checks each hotel quote against your estimate. It raised this because the quote moved by more than 1% and the impact is above your alert limit.'},
 flightCosts:{agent:'Travel & Expenses',title:'EMEA fares rose about 6% in three days',what:'The median EMEA fare moved from $1,200 to $1,272. Nobody has booked yet, so all 15 EMEA tickets are exposed to the rise.',expected:'$1,200',actual:'$1,272',variance:'▲ 6.0%',bad:true,
  impact:{lo:1,hi:3,per:'extra cost',assume:'the 15 EMEA tickets are bought at the higher fare'},rec:{text:'Send the 15 EMEA travelers their booking links now, so tickets are bought before fares move again.',cost:{tone:'ok',text:'Saves about $1k–3k'}},
  steps:[{id:1,text:'Send booking links to the 15 EMEA travelers',change:'Comms · attendee emails'}],
  alts:[{text:'Move 3 EMEA travelers to a nearby hub airport with lower fares.',cost:{tone:'ok',text:'Saves about $2.4k'},steps:[{id:1,text:'Rebook 3 EMEA travelers via the hub airport',change:'Travel desk · batch TB-319'}]},{text:'Wait one more week and check again.',cost:{tone:'muted',text:'No cost, some risk'},steps:[{id:1,text:'Re-check EMEA fares next Wednesday',change:'Board · reminders'}]}],
  why:'Travel & Expenses compares fares with your estimate every day. It raised this because EMEA moved by more than 5% and nobody has booked yet.'},
 groundTransport:{agent:'Logistics',title:'Corporate Shuttle can only cover 14 of 21 days',what:'The shuttle operator replied with limited availability. The Charter Bus is free for all 21 days.',expected:'21 days',actual:'14 days',variance:'▼ 7 days',bad:true,
  impact:{lo:5,hi:12,per:'extra cost',assume:'the 7 uncovered days are filled with the Charter Bus'},rec:{text:'Use the shuttle for 14 days and the Charter Bus for the other 7.',cost:{tone:'warn',text:'Costs about $4.2k more'}},
  steps:[{id:1,text:'Reserve the Corporate Shuttle for 14 days',change:'Vendor portal · booking VT-77'},{id:2,text:'Reserve the Charter Bus for the other 7 days',change:'Vendor portal · booking VT-78'}],
  alts:[{text:'Skip the commute on the 6 remote days and keep the shuttle for the rest.',cost:{tone:'ok',text:'Saves about $10.8k'},steps:[{id:1,text:'Update the commute schedule to 15 days',change:'Vendor portal · schedule'}]},{text:'Ask the operator to add two vehicles.',cost:{tone:'muted',text:'No cost, if accepted'},steps:[{id:1,text:'Send a capacity request to the shuttle operator',change:'Comms · operator'}]}],
  why:'Logistics reads each operator’s latest reply. It raised this because availability fell below the days you need.'},
 budgetOverview:{agent:'Travel & Expenses',title:'Forecast is $9,950 over plan',what:'Venue and AV is $8,000 over plan after the late AV request. The other categories are close to plan.',expected:'$280,000',actual:'$289,950',variance:'▲ 3.6%',bad:true,
  impact:{lo:10,hi:14,per:'over plan',assume:'nothing else changes before April 6'},rec:{text:'Drop the optional AV upgrade and keep the basic package.',cost:{tone:'ok',text:'Saves about $6k'}},
  steps:[{id:1,text:'Remove the AV upgrade from the venue order',change:'Venue contract · AV package'}],
  alts:[{text:'Keep the upgrade and move $6k from the catering buffer.',cost:{tone:'muted',text:'Cost neutral'},steps:[{id:1,text:'Move $6k from catering to venue and AV',change:'Budget sheet · allocations'}]}],
  why:'Travel & Expenses compares the forecast with the plan each day. It raised this because the gap passed 3% and the impact is above your alert limit.'},
 cateringRoi:{agent:'Catering',title:'Two dietary requests have no matching meal',what:'Two attendees asked for meals the current menu doesn’t cover.',expected:'0 gaps',actual:'2 gaps',variance:'▲ 2',bad:true,impact:{lo:0.4,hi:0.9,per:'one-off',assume:'a special meal is ordered for each'},rec:{text:'Ask the caterer for two special meals.',cost:{tone:'muted',text:'About $0.6k'}},
  steps:[{id:1,text:'Request two special meals from the caterer',change:'Catering system · order CT-205'}],alts:[],why:'Raised from the dietary form. It is below your alert limit, so it stays out of the way.'},
};
export function checkForUpdates(btn){
  if(btn&&btn.disabled)return;
  if(btn){btn.disabled=true;btn.replaceChildren(document.createTextNode('Checking…'))}
  setTimeout(()=>{
    state.cards.forEach(c=>{if(!c.paused&&!c.failed)c.updatedAt=now()});
    const made=[];
    for(const c of state.cards){const t=TEMPLATES[c.metric];const id='a-'+c.metric;if(!t||state.alerts.some(a=>a.id===id))continue;
      made.push({status:'pending',altIndex:-1,feedback:null,how:false,id,cardId:c.id,raisedAt:now(),...structuredClone(t)})}
    if(made.length){state.alerts.unshift(...made);state.alertFront=null}
    set({cards:state.cards,alerts:state.alerts,alertFront:state.alertFront,decisions:state.decisions});
    const shown=made.filter(a=>a.impact.hi*1000>=state.threshold).length;
    toast(shown?`${shown} thing${shown>1?'s':''} found while checking.`:'Everything is up to date. Nothing changed since the last check.');
  },/[?&]nt\b/.test(location.search)?30:1300);
}
/** used by the walkthrough: the "next morning" check, with no button */
export const runCheck=()=>checkForUpdates(null);
export {TEMPLATES};

TEMPLATES.travelEstimate=TEMPLATES.flightCosts;
TEMPLATES.attendeeBreakdown={agent:'People & Locations',title:'Nobody has booked travel yet',what:'Booking opens now for April 6. Fares for India and EMEA tend to rise in the last six weeks.',expected:'10 booked',actual:'0 booked',variance:'▼ 10',bad:true,
  impact:{lo:2,hi:4.5,per:'extra cost',assume:'the 27 India and EMEA travelers book a month later, at higher fares'},rec:{text:'Open booking for everyone and set a deadline of Mar 31.',cost:{tone:'muted',text:'No cost'}},
  steps:[{id:1,text:'Send booking links and the Mar 31 deadline to all 50 attendees',change:'Comms · attendee emails'}],alts:[],why:'People & Locations compares the roster with booked trips every hour. It raised this because no one has booked and the first trips are under two weeks away.'};
TEMPLATES.officeEvents={agent:'Logistics',title:'The team dinner needs a final headcount by Mar 30',what:'The restaurant holds the booking until Mar 30. After that the deposit is not refundable.',expected:'Headcount by Mar 30',actual:'Not sent yet',variance:'▲ 5 days left',bad:true,
  impact:{lo:2.1,hi:4.2,per:'at risk',assume:'the deposit is lost if the headcount is late'},rec:{text:'Confirm 50 people with the restaurant now.',cost:{tone:'muted',text:'No cost'}},
  steps:[{id:1,text:'Send the final headcount of 50 to the restaurant',change:'Vendor portal · booking RS-40'}],alts:[],why:'Logistics watches vendor deadlines. It raised this because the deadline is within a week.'};

/* when each thing has to be decided by (used by the Next days page) */
export const DUE={hotelOptions:[3,30],flightCosts:[3,31],travelEstimate:[3,31],groundTransport:[4,1],budgetOverview:[4,3],cateringRoi:[3,29],attendeeBreakdown:[3,31],officeEvents:[3,30]};
