// "Next days": what you decided, and what is coming up, in one place. Dates come from the simulated clock.
import {h,icon} from './util.js';
import {state,set} from './store.js';
import {sim,fmtTime,CHECKLIST} from './data.js';
import {badge} from './components.js';
import {DUE,range} from './alerts.js';
import {focusCard} from './pin.js';

const D=(m,d)=>Date.UTC(2026,m-1,d,16,0); // 09:00 PT
const PT={timeZone:'America/Los_Angeles'};
const same=(x,y)=>x.toLocaleDateString('en-US',PT)===y.toLocaleDateString('en-US',PT);
const day=t=>{const now=sim.now(),a=new Date(t);
  if(same(a,now))return'Today';if(same(a,new Date(now.getTime()+864e5)))return'Tomorrow';
  return a.toLocaleDateString('en-US',{weekday:'long',month:'short',day:'numeric',...PT})};
const when=t=>new Date(t).toLocaleDateString('en-US',{weekday:'short',month:'short',day:'numeric',...PT})+' · '+fmtTime(new Date(t));

export function comingUp(){
  const out=[];
  state.alerts.forEach(a=>{const m=a.id.slice(2),due=DUE[m];
    if(a.status==='pending'&&due)out.push({at:D(...due),tone:'warn',tag:'You decide',title:a.title,sub:`${a.agent} · ${range(a.impact)}`,alert:a.id});
    if(a.status==='snoozed')out.push({at:a.snoozeUntil,tone:'info',tag:'Snoozed',title:a.title,sub:'Comes back to you then',alert:a.id})});
  CHECKLIST.filter(c=>!c.done&&c.due).forEach(c=>out.push({at:D(...c.due),tone:c.state==='risk'?'bad':'muted',tag:c.state==='risk'?'At risk':'Milestone',title:c.t,sub:c.who}));
  return out.filter(x=>x.at>=sim.now().getTime()-864e5).sort((x,y)=>x.at-y.at);
}
export function renderPlan(){
  const dec=state.decisions.slice(),up=comingUp();
  const pend=state.alerts.filter(a=>a.status==='pending'&&a.impact.hi*1000>=state.threshold).length;
  const week=up.filter(x=>x.at<sim.now().getTime()+7*864e5).length;
  const tile=(n,l,tone)=>h('div',{class:'a-stat'},h('div',{},h('b',{class:tone||''},String(n)),h('span',{class:'mute'},l)));
  const kinds={approved:['ok','check','Approved'],snoozed:['warn','clock','Snoozed'],ignored:['muted','x','Ignored'],undone:['muted','refresh','Undone']};
  const groups=[];up.forEach(x=>{const k=day(x.at);let g=groups.find(y=>y.k===k);if(!g){g={k,items:[]};groups.push(g)}g.items.push(x)});
  const ic={warn:'alert',info:'clock',bad:'alert',muted:'calendar'};
  return h('div',{class:'agents-page plan'},
    h('header',{class:'canvas-head'},h('button',{class:'btn ghost',onclick:()=>set({view:'board'})},icon('chevl',14),'Dashboard'),h('div',{class:'title-row'},h('h1',{class:'serif'},'Next days'),h('span',{class:'mute'},'What you decided, and what is coming'))),
    h('div',{class:'a-stats'},tile(pend,'to decide',pend?'warn':''),tile(dec.filter(d=>d.kind==='approved').length,'decided so far'),tile(week,'coming up in 7 days')),
    h('div',{class:'plan-cols'},
      h('section',{},h('h2',{class:'a-h2'},'Coming up'),
        groups.length?groups.map(g=>h('div',{class:'pl-day'},h('div',{class:'pl-k'},g.k),g.items.map(x=>h('div',{class:'pl-row'},badge(x.tone,ic[x.tone],x.tag),h('div',{class:'grow'},h('b',{},x.title),h('span',{class:'mute'},x.sub)),
          x.alert?h('button',{class:'btn sm',onclick:()=>set({view:'board',alertFront:x.alert})},'Open'):null)))):h('p',{class:'mute'},'Nothing is scheduled. Check for updates on the dashboard.')),
      h('section',{},h('h2',{class:'a-h2'},'What you decided'),
        dec.length?h('ol',{class:'timeline'},dec.map(d=>{const [t,i2,l]=kinds[d.kind]||kinds.approved;
          return h('li',{},h('span',{class:'tl-dot'}),h('div',{class:'tl-body'},h('div',{class:'tl-top'},badge(t,i2,l),h('span',{class:'mute'},`${d.agent} · ${when(d.at)}`)),h('b',{},d.text),
            d.cardId?h('div',{class:'tl-links'},h('button',{class:'btn sm ghost',onclick:()=>{set({view:'board'});focusCard(d.cardId)}},icon('board',13),'View card')):null))})):h('p',{class:'mute'},'Nothing decided yet. Approvals and snoozes will show up here.'))));
}
