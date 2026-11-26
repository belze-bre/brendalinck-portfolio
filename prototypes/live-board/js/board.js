// The canvas: header + responsive card grid. Columns come from the available width, so a wider chat pushes cards
// into fewer columns instead of squeezing them. Cards can be resized by dragging a corner, down to a minimum.
import {h,icon,popover,toast} from './util.js';
import {state,set,on} from './store.js';
import {REGIONS,WS} from './data.js';
import {renderCard,minToast,minSpan} from './cards.js';
import {onBoard} from './pin.js';
import {renderAlertBar,checkForUpdates} from './alerts.js';
import {renderAgents} from './agents.js';
import {renderPlan} from './plan.js';

const MIN_COL=340,GAP=16,PAD=48;
let root,grid,cols=3;

export function mountBoard(el){
  root=el;render();
  if('ResizeObserver' in window)new ResizeObserver(reflow).observe(root);
  on(p=>{if(['view','agents','agentOpen','decisions','filter','demo','cards','alerts','threshold','alertFront','workshop','theme'].some(k=>k in p))render()});
  root.addEventListener('pointerdown',e=>{const rh=e.target.closest('.rh,.rb');if(rh){e.preventDefault();startResize(e,rh.closest('.card'),rh.classList.contains('rb'))}});
  document.addEventListener('resize-card',e=>{
    const c=state.cards.find(x=>x.id===e.detail.id),el=root.querySelector(`.card[data-id="${e.detail.id}"]`);if(!c||!el)return;
    if(e.detail.dh){const nat=natural(el),cur=el.offsetHeight,n=Math.max(nat,cur+e.detail.dh);if(n===cur&&e.detail.dh<0){minToast(c);return}c.h=n>nat+4?Math.round(n):undefined;set({cards:state.cards});return}
    const lo=Math.min(+el.dataset.min,cols),cur=+el.dataset.span,n=Math.max(1,Math.min(cols,cur+e.detail.by));
    if(n<lo){minToast(c);return}c.span=n;set({cards:state.cards});
  });
}
export const columns=()=>cols;
document.addEventListener('focus-card',e=>{
  const el=root?.querySelector(`[data-id="${e.detail}"]`);if(!el)return;
  el.scrollIntoView({behavior:'smooth',block:'center'});el.classList.add('hl');setTimeout(()=>el.classList.remove('hl'),2200);
});
function reflow(){
  const c=Math.max(1,Math.floor((root.clientWidth-PAD+GAP)/(MIN_COL+GAP)));
  if(c!==cols){cols=c;apply()}
}
function apply(){
  if(!grid)return;
  grid.style.setProperty('--cols',cols);
  grid.querySelectorAll('.card').forEach(cd=>{const lo=Math.min(+cd.dataset.min||1,cols);cd.style.gridColumn='span '+Math.max(lo,Math.min(+cd.dataset.span,cols))});
  root.dataset.cols=cols;
}
/* drag the bottom-right corner: wider or narrower, but never below what the component needs */
/* the height a card needs to show everything it has: it can grow taller than this, never shorter */
function natural(el){const mh=el.style.minHeight;el.style.minHeight='0px';const n=el.offsetHeight;el.style.minHeight=mh;return n}
function startResize(e,el,vOnly=false){
  const c=state.cards.find(x=>x.id===el.dataset.id);if(!c||!grid)return;
  const colW=(grid.getBoundingClientRect().width+GAP)/cols,x0=e.clientX,span0=Math.max(Math.min(+el.dataset.min,cols),Math.min(+el.dataset.span,cols)),lo=Math.min(+el.dataset.min,cols);
  const y0=e.clientY,nat=natural(el),h0=el.offsetHeight;let hh=h0,warned=false,last=span0;el.classList.add('resizing');document.body.classList.add('resizing-card');
  const mv=ev=>{
    let n=vOnly?span0:Math.max(1,Math.min(cols,Math.round(span0+(ev.clientX-x0)/colW)));
    const wantH=h0+(ev.clientY-y0);
    if(n<lo||wantH<nat){if(!warned){minToast(c);warned=true}n=Math.max(n,lo)}else warned=false;
    hh=Math.max(nat,wantH);el.style.minHeight=hh+'px';el.style.setProperty('--ch',hh+'px');el.classList.add('sized');
    if(n!==last){last=n;el.style.gridColumn='span '+n;el.dataset.span=n}
  };
  const up=()=>{el.classList.remove('resizing');document.body.classList.remove('resizing-card');window.removeEventListener('pointermove',mv);window.removeEventListener('pointerup',up);const nh=hh>nat+4?Math.round(hh):undefined;if(last!==c.span||nh!==c.h){c.span=last;c.h=nh;set({cards:state.cards})}};
  window.addEventListener('pointermove',mv);window.addEventListener('pointerup',up);
}
function filtersBtn(){
  const btn=h('button',{class:'btn ghost'+(state.filter!=='All'?' on':''),'aria-haspopup':'dialog','data-tip':'Filters',onclick:()=>{
    const el=h('div',{role:'dialog','aria-label':'Filters'},h('div',{class:'p-head'},h('b',{},'Filters'),h('button',{class:'icon-btn','aria-label':'Close',onclick:()=>close()},icon('x'))),
      h('div',{class:'p-sec'},h('span',{class:'p-label'},'Region'),h('div',{class:'p-tabs'},['All',...REGIONS].map(r=>h('button',{class:'chip'+(state.filter===r?' on':''),'aria-pressed':String(state.filter===r),onclick:()=>{set({filter:r});close()}},r==='All'?'All regions':r)))));
    const close=popover(btn,el,{width:320});
  }},icon('filter'),state.filter!=='All'?state.filter:null);
  return btn;
}
const IDEAS=[['travelEstimate','Estimate the travel to the office','Travel by home city'],['officeEvents','Show the events during the workshop','Events at the office'],['cateringRoi','Show catering cost','Catering'],['hotelOptions','Compare hotel options','Hotels'],['groundTransport','Show ground transport options','Ground transport'],['dietaryNeeds','Show dietary needs','Dietary needs'],['roomBooking','Show room bookings at the office','Room bookings'],['visaStatus','Show visa status','Visas and documents'],['budgetOverview','Show the workshop budget','Budget vs plan'],['flightCosts','Break down flight costs by region','Flight costs'],['attendeeByRole','Break attendees down by role','Attendees by role'],['vendorStatus','Show vendor confirmations','Vendors'],['routeMap','Show where everyone flies in from','Flight map'],['arrivals','Show who lands when','Arrivals'],['timeZones','Show the time zones','Time zones'],['agendaWeek','Show the agenda for week one','Week one agenda'],['countdown','Show the countdown and checklist','Checklist'],['weather','What is the weather like in April?','Weather'],['restaurants','Suggest restaurants for the team dinner','Dinner options'],['breakoutGroups','Split everyone into breakout groups','Breakout groups'],['carbon','Estimate the carbon footprint of the trips','Carbon footprint'],['poll','Show the team activity poll','Team poll']];
export function render(){
  const demo=state.demo;
  root.innerHTML='';
  if(state.view==='agents'){grid=null;root.append(renderAgents());return}
  if(state.view==='plan'){grid=null;root.append(renderPlan());return}
  const pending=state.alerts.filter(a=>a.status==='pending'&&a.impact.hi*1000>=state.threshold).length;
  const sub=WS.where?`${WS.where} • ${WS.dates||'dates TBD'} • ${WS.n} attendees`:'';
  root.append(h('header',{class:'canvas-head'},
    h('div',{class:'title-row'},h('h1',{class:'serif'},'Northstar Workshop'),h('span',{class:'mute'},sub)),
    filtersBtn(),
    h('button',{class:'icon-btn','aria-label':'Focus on the dashboard','data-tip':'Focus (Esc to exit)',onclick:()=>document.dispatchEvent(new CustomEvent('focus-toggle'))},icon('focus'))));
  if(demo==='ready'&&state.cards.length){const z=renderAlertBar();if(z)root.append(z)}
  if(state.filter!=='All')root.append(h('div',{class:'filter-note'},icon('info'),`Showing ${state.filter} only. Cards that don’t depend on region are unchanged.`,h('button',{class:'btn sm ghost',onclick:()=>set({filter:'All'})},'Clear filter')));
  const shown=state.cards;
  if(demo==='empty'||!shown.length){
    grid=null;
    root.append(h('div',{class:'blank'},h('h2',{class:'serif'},'Nothing pinned'),h('p',{},'Pin an answer from the conversation and it will live here, updating on its own.')));
  }else{
    grid=h('div',{class:'grid'},shown.map(c=>renderCard(c,{filter:state.filter,demo})));
    root.append(grid);reflow();apply();
  }
  const ideas=IDEAS.filter(([m])=>!onBoard(m,'All')).slice(0,6);
  if(demo==='ready'&&ideas.length)root.append(h('section',{class:'ideas','aria-label':'More you can add'},h('div',{class:'ideas-h'},'More you can add'),
    h('div',{class:'ideas-grid'},ideas.map(([m,q,t])=>h('button',{class:'idea',onclick:()=>document.dispatchEvent(new CustomEvent('ask',{detail:q}))},icon('plus',14),h('span',{},h('b',{},t),h('span',{class:'mute'},q)))))));
}
