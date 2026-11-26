// Side chat: three snapped widths (rail / default / wide), tabs, a guided intake (dates + location), specialist agents
// working, answers as components, approvals, and chat actions that change the canvas immediately.
import {h,icon,uid,toast,openMenu,popover,rich} from './util.js';
import {state,set,on} from './store.js';
import {REGIONS,SOURCE_LINE,WS,view,diffViews,flightTotal,AGENT_OF} from './data.js';
import {renderBody,hasChart} from './components.js';
import {splitPin,pinIcon,pinMany,onBoard,focusCard,unpinCard} from './pin.js';
import {createComposer,chipEl,ctxInfo} from './composer.js';
import {whyPanel} from './explain.js';
import {traceFor} from './trace.js';
import {activeRec,range} from './alerts.js';

export const W={rail:56,def:400,wide:620};
export const STARTER='We have a workshop for the whole Northstar team. Run a breakdown of flight costs by region for everyone attending, so I can approve or deny the budget.';
const timers=new Map(),nodes=new Map();
const attached=[];let root,els={},lastOpen=W.def,selecting=false,awaiting=null,origin=null,busyIntake=false;const picked=new Set();
const nap=ms=>new Promise(r=>setTimeout(r,/[?&]nt\b/.test(location.search)?15:ms));
const money=n=>'$'+Math.round(n).toLocaleString('en-US');

/* ---------- conversations ---------- */
const conv=()=>{
  if(!state.convs.length){state.convs.push({id:uid('c'),title:'New chat',msgs:[]});state.active=state.convs[0].id}
  return state.convs.find(c=>c.id===state.active)||state.convs[0];
};
export function newConv(){const c={id:uid('c'),title:'New chat',msgs:[]};state.convs.push(c);set({convs:state.convs,active:c.id});renderAll()}

/* ---------- width + modes ---------- */
export const modeOf=w=>w<=W.rail+4?'rail':w>=560?'wide':'default';
function applyW(w){document.documentElement.style.setProperty('--chat-w',w+'px');root.dataset.mode=modeOf(w)}
export function setWidth(w){
  if(w>W.rail+4)lastOpen=w;
  set({chatW:w});applyW(w);
  if(modeOf(w)!=='rail'&&state.unread)set({unread:false});
  renderRail();
  els.expand?.classList.toggle('on',modeOf(w)==='wide');
  els.expand?.setAttribute('data-tip',modeOf(w)==='wide'?'Back to standard width':'Make the chat wider');
}
export const openConv=id=>{set({active:id});renderAll()};
export const toggleCollapse=()=>{setWidth(modeOf(state.chatW)==='rail'?lastOpen:W.rail);if(modeOf(state.chatW)!=='rail')focusComposer()};
export const toggleWide=()=>setWidth(modeOf(state.chatW)==='wide'?W.def:W.wide);
export const focusComposer=()=>setTimeout(()=>els.cmp?.focus(),30);
export function askAbout(ref){if(modeOf(state.chatW)==='rail')setWidth(lastOpen);setTimeout(()=>{els.cmp.insertChip(ref)},30)}

/* ---------- what the assistant answers (scripted for the demo) ---------- */
const C=(metric,title,src,min,filters,filter='All')=>({metric,title,filter,src,min,filters});
export const COMPS={
  attendeeBreakdown:()=>({text:'Here is everyone who is coming, grouped by region, with their role, home location and flight time to the office.',comp:C('attendeeBreakdown','Attendees by region','HR system',12,'All regions · 50 attendees')}),
  attendeeByRole:()=>({text:'**Engineers are the largest group**, 18 of the 50 people, a bit over a third.\n- Product managers (7), designers (6) and data scientists (6) follow.\n- Useful for sizing breakouts: the workshop rooms hold 16 people each.',comp:C('attendeeByRole','Attendees by role','HR system',12,'All regions · 50 attendees')}),
  flightCosts:()=>({text:'**EMEA and India drive most of the cost**, even with fewer travelers than North America.\n- Together they are about **73%** of the flight budget.\n- The recommended budget adds a **5% buffer** for fare swings. You can approve or deny it below.',comp:C('flightCosts','Flight cost breakdown by region','Travel system',20,'All regions · 50 attendees · Apr 6–24')}),
  travelEstimate:()=>({text:'Estimated round trips to the **Palo Alto office**, by where each person is based.\n- **North America** is the cheapest to bring in, about $8.1k.\n- **EMEA and India** cost over $1,000 per person.\n- The total is **$47,650**, before any buffer.',comp:C('travelEstimate','Estimated travel to the office, by home city','Travel system',20,'All cities · 50 attendees')}),
  travelStatus:()=>({text:'**Nobody has booked yet**, which is expected while the plan is still open.\n- All 50 trips are still to be booked.\n- Once the dates and the hotel are final, booking can open for everyone.',comp:C('travelStatus','Booking status','HR system',12,'All regions · 50 attendees')}),
  registrationTrend:()=>({text:'**Registrations grew every week**, from 12 people to all 50.\n- North America moved first.\n- India caught up in the last two weeks.',comp:C('registrationTrend','Registrations over time','HR system',30,'All regions · last 5 weeks')}),
  hotelOptions:()=>({text:'**Three options fit the budget.**\n- **Cedar & Pine** rates best (4.7), and costs the most.\n- **Northgate** is the cheapest, $84 less per night than Cedar & Pine.\n- Totals assume 50 people for 21 nights.',comp:C('hotelOptions','Hotel options for 50 attendees, 21 nights','Procurement',8,'Within 10 miles of the office')}),
  officeEvents:()=>({text:'**Six events** are planned at or near the office, about **$14,050** in total.\n- The **team dinner** is the largest single cost ($4,200), and it is off site.\n- **Demo day** has the biggest crowd: 70 people.',comp:C('officeEvents','Events during the workshop','Events calendar',40,'Apr 6–24 · office and off site')}),
  cateringRoi:()=>({text:'**Lunch is the biggest cost**, 47% of catering spend.\n- Catering totals **$18,550**, about $371 per person.\n- Attendees rate the food **4.5 out of 5**.',comp:C('cateringRoi','Catering cost and satisfaction','Catering system',60,'All meals · 21 days')}),
  dietaryNeeds:()=>({text:'**24 of the 50 people have a dietary request**, so the menu needs variety.\n- Vegetarian is the most common (9 people).\n- Two people have a **nut allergy**, worth flagging to the caterer.',comp:C('dietaryNeeds','Dietary needs','Catering system',60,'All attendees')}),
  groundTransport:()=>({text:'**The shuttle is the cheapest option**, but its availability is limited.\n- The Charter Bus and the Van Fleet cover all 21 days.\n- The shuttle can cover only part of them.',comp:C('groundTransport','Ground transportation options','Vendor portal',45,'Hotel to office · daily')}),
  roomBooking:()=>({text:'**The auditorium is booked for the three big days**: Apr 7, 15 and 24.\n- The workshop rooms are held for the full run.\n- The quiet room is on request, for calls across time zones.',comp:C('roomBooking','Room bookings at the office','Facilities system',70,'Apr 6–24')}),
  visaStatus:()=>({text:'**APJ is the one group still waiting on approval.**\n- India’s letters are done (12 travelers).\n- EMEA and North America don’t need documents.\n- APJ’s approval is needed by **Apr 1**.',comp:C('visaStatus','Visa and travel documents','HR system',30,'International travelers')}),
  budgetOverview:()=>({text:'**The forecast is $9,950 over plan** (+3.6%), mostly because of venue and AV.\n- Lodging is the biggest line, close to plan.\n- Dropping the optional AV upgrade would close most of the gap.',comp:C('budgetOverview','Workshop budget: forecast vs plan','Budget sheet',25,'All categories')}),
  routeMap:()=>({text:'**Everyone flies in to Palo Alto**, from 14 cities.\n- The longest trips start in **India** (about 21 hours).\n- **Tokyo** is the shortest from APJ, at 10 hours.\n- About two thirds of the group (34 people) is within 12 hours.',comp:C('routeMap','Where everyone flies in from','Travel system',20,'14 cities · 50 attendees')}),
  arrivals:()=>({text:'**Most people land between 14:00 and 18:00** on Sunday, Apr 5.\n- 19 people arrive in that window, mostly from EMEA and India.\n- Plan **two airport shuttles** for that afternoon.\n- Only 5 people arrive before 10:00.',comp:C('arrivals','Who lands when','Travel system',20,'Sunday, Apr 5 · SFO and SJC')}),
  timeZones:()=>({text:'**There is one good window for a call with most of the team: 9 to 10 AM Pacific.**\n- It covers North America and Europe.\n- **India and Japan** need an early or late slot, on either side of it.\n- Once everyone is in Palo Alto, time zones stop mattering.',comp:C('timeZones','Time zones and call windows','HR system',60,'5 representative cities')}),
  agendaWeek:()=>({text:'**Week one is built around three big moments.**\n- **Monday:** welcome breakfast and team intros.\n- **Tuesday:** kickoff and strategy in the auditorium.\n- **Thursday:** lunch and learn.\n\nBreakout sessions fill most afternoons.',comp:C('agendaWeek','Agenda, week one','Events calendar',40,'Apr 6–10')}),
  countdown:()=>({text:'**12 days to go**, and 2 of 7 milestones are done.\n- The **charter bus** is the one at risk, due Apr 1.\n- Four more are open. The next two are due **Mar 30**.',comp:C('countdown','Countdown and checklist','Workshop plan',15,'7 milestones')}),
  weather:()=>({text:'**Expect mild, dry weather.** Typical April in Palo Alto:\n- Highs from **66°F** to **71°F**, with cool mornings.\n- Rain is unlikely, and gets less likely each week.\n- Tell people to pack **layers**. This is typical weather, not a forecast.',comp:C('weather','Weather during the workshop','Weather service',120,'Palo Alto · Apr 6–24')}),
  restaurants:()=>({text:'**Three restaurants can host the team dinner.**\n- **Fig & Olive** fits every dietary request.\n- **Hearth Kitchen** is the most central, but has no kosher option.\n- **Bamboo House** is the cheapest, and needs care with nut allergies.',comp:C('restaurants','Team dinner options','Vendor portal',90,'Seats 50 or more · within 8 miles')}),
  breakoutGroups:()=>({text:'**I split the 50 people into 5 groups of 10**, mixing regions and roles.\n- Every group has people from all four regions.\n- Each group gets its own room for the breakout days.\n- You can move people around later.',comp:C('breakoutGroups','Breakout groups','HR system',12,'5 groups · 50 attendees')}),
  carbon:()=>{const st=view('carbon').stat;return{text:`**The trips add up to about ${st.t} tons of CO₂.**\n- India and EMEA are most of it, because of the long flights.\n- That is about ${st.kg} kg per person.\n- Offsetting would cost around $${st.off}, if you decide to.`,comp:C('carbon','Carbon footprint of the trips','Travel system',20,'Round trips · 50 attendees')}},
  poll:()=>({text:'**Cooking class is ahead**, with 14 of 41 votes.\n- 41 of 50 people have answered (82%).\n- The hike and the escape room are close behind.\n- The poll closes in 3 days.',comp:C('poll','Team activity poll','Survey tool',30,'41 responses')}),
  vendorStatus:()=>({text:'**The venue and the caterer are confirmed.**\n- The hotel block is waiting on a contract (due Mar 30).\n- The **charter bus is the one to watch**: at risk, due Apr 1.',comp:C('vendorStatus','Vendor confirmations','Vendor portal',90,'All vendors')}),
};
const STEPS={routeMap:['Reading your question','Locating the 14 home cities','Drawing each route to the office'],arrivals:['Reading your question','Estimating arrival times from flight lengths'],timeZones:['Reading your question','Converting working hours to Palo Alto time','Finding the overlap'],agendaWeek:['Reading your question','Reading the events calendar for week one'],countdown:['Reading your question','Checking each milestone against its due date'],weather:['Reading your question','Reading typical April weather for Palo Alto'],restaurants:['Reading your question','Checking seats and dietary fit','Comparing price per person'],breakoutGroups:['Reading your question','Mixing regions and roles across 5 groups'],carbon:['Reading your question','Adding up flight hours','Converting to CO₂'],poll:['Reading your question','Counting the survey votes'],attendeeBreakdown:['Reading your question','Matching each person to their home location','Grouping by region'],attendeeByRole:['Reading your question','Counting people by role'],flightCosts:['Reading your question','Checking the Travel system for 4 routes','Choosing a table so you can compare regions'],travelEstimate:['Reading your question','Pricing a round trip from each home city to the office'],travelStatus:['Reading your question','Checking booking status for each traveler'],registrationTrend:['Reading your question','Counting registrations per week','Choosing an area chart'],hotelOptions:['Reading your question','Comparing rates and ratings near the office','Estimating 50 people × 21 nights'],officeEvents:['Reading your question','Reading the events calendar','Adding up the costs'],cateringRoi:['Reading your question','Summing meal costs','Reading the survey (42 responses)'],dietaryNeeds:['Reading your question','Reading the dietary forms'],groundTransport:['Reading your question','Querying operators','Comparing cost and availability'],roomBooking:['Reading your question','Checking room availability'],visaStatus:['Reading your question','Checking who needs documents'],budgetOverview:['Reading your question','Adding up every category','Comparing with the plan'],vendorStatus:['Reading your question','Checking each vendor’s confirmation']};
const answer=(metric)=>({steps:STEPS[metric],...COMPS[metric]()});

function plan(t,last){
  const s=t.toLowerCase();
  const region=REGIONS.find(r=>s.includes(r.toLowerCase()))||(/\bna\b/.test(s)?'North America':null)||(/europe/.test(s)?'EMEA':null)||(/asia/.test(s)?'APJ':null);
  const all=/all regions|clear filter|remove filter/.test(s);
  if(/(why|higher|expensive|jump|rose|increase)/.test(s)&&region==='EMEA'&&/(fare|flight|cost|price)/.test(s))
    return{steps:['Reading your question','Comparing EMEA fares with the other regions','Testing three explanations','Checking what I can confirm'],inconclusive:true,
      text:'I can’t tell yet. A few explanations fit the data, and none can be confirmed with the sources I can read.',comp:C('flightCosts','Flight cost, EMEA','Travel system',20,'EMEA · 15 attendees','EMEA'),
      next:['Ask the travel agency for the EMEA fare history','Add a fare-tracking source for EMEA','Check again after the next fare refresh']};
  if(last&&region&&/^(and|what about|how about|now|only)\b/i.test(t.trim())&&['flightCosts','attendeeBreakdown','travelStatus','registrationTrend','travelEstimate','attendeeByRole'].includes(last.metric)){
    const base=last.title.replace(/, (EMEA|North America|India|APJ)$/,'');
    return{steps:['Reading your question','Reusing the previous answer with a new region'],text:`Here it is for ${region}. What changed is marked below.`,
      comp:{...last,filter:region,title:`${base}, ${region}`,filters:`${region} · ${(last.filters||'').split(' · ').slice(1).join(' · ')}`,collapsed:false,view:undefined},diff:diffViews(last.metric,last.filter,region),diffFrom:last.filter==='All'?'All regions':last.filter,diffTo:region};}
  if(/filter|only|just|focus on/.test(s)&&(region||all)){
    const to=all?'All':region;
    return{steps:['Reading your request','Checking which cards depend on region'],effect:{filter:to},
      text:to==='All'?'Showing all regions again.':`Filtered your dashboard to ${to}. Cards that don’t depend on region stay as they are.`};
  }
  if(/summar|where.*stand|status of the workshop/.test(s))return{steps:['Reading your dashboard','Comparing the plan with the forecast','Picking what needs you'],
    text:'**Three things need you:**\n- The forecast is slightly **over plan**.\n- The **charter bus** is at risk.\n- **Nobody has booked travel** yet.'};
  if(/\bmap\b|route|flight path|fl(y|ies|ying)\b/.test(s))return answer('routeMap');
  if(/arriv|\blands?\b|airport|pick.?up/.test(s))return answer('arrivals');
  if(/time ?zones?|call window|overlap|working hours/.test(s))return answer('timeZones');
  if(/agenda|week one|first week|sessions|timetable|program/.test(s))return answer('agendaWeek');
  if(/countdown|checklist|milestone|days (to go|left)|deadlines?|to-?do/.test(s))return answer('countdown');
  if(/weather|rain|temperature|pack\b|packing/.test(s))return answer('weather');
  if(/restaurant|where to eat|dinner (spot|place|option)|team dinner/.test(s))return answer('restaurants');
  if(/breakout|break out|small groups|split.*(groups|teams)/.test(s))return answer('breakoutGroups');
  if(/carbon|co2|emission|footprint|offset/.test(s))return answer('carbon');
  if(/\bpoll\b|\bvote|activit|team.?building/.test(s))return answer('poll');
  if(/visa|passport|letter/.test(s))return answer('visaStatus');
  if(/diet|allerg|vegan|vegetarian|halal|gluten/.test(s))return answer('dietaryNeeds');
  if(/cater|food|meal|roi/.test(s))return answer('cateringRoi');
  if(/hotel|lodg|stay\b|accommodat/.test(s))return answer('hotelOptions');
  if(/event|schedule|social|during the (workshop|week|stay)|at the office/.test(s))return answer('officeEvents');
  if(/\broom|space|auditorium|booking/.test(s))return answer('roomBooking');
  if(/transport|bus|shuttle|commute|ground/.test(s))return answer('groundTransport');
  if(/vendor|venue|confirm/.test(s))return answer('vendorStatus');
  if(/trend|over time|week by week|per week/.test(s))return answer('registrationTrend');
  if(/estimate.*(travel|trip)|travel.*(office|estimate)|trip.*(office|cost)|by (home )?city|from each|origin/.test(s))return answer('travelEstimate');
  if(/flight|fare|airfare/.test(s)||(/breakdown/.test(s)&&/cost/.test(s)))return answer('flightCosts');
  if(/budget|over plan|forecast|total cost|overall/.test(s))return answer('budgetOverview');
  if(/\brole|job title|function/.test(s))return answer('attendeeByRole');
  if(/status|submitted|pending|booked|travel request/.test(s))return answer('travelStatus');
  if(/attend|headcount|who is|who's|people|names?|roster|breakdown|team/.test(s))return answer('attendeeBreakdown');
  if(/when|where|how many|dates?|location/.test(s))return{steps:['Reading your question'],text:`The workshop runs **${WS.dates||'April 6 to 24'}** in **${WS.where||'Palo Alto, CA'}**, for **${WS.n} attendees**.`};
  return{steps:['Reading your question'],text:'I’m not sure what you’d like to see. I can show:\n- **People**: attendees by region or role, dietary needs\n- **Travel**: flight costs, travel to the office, visas\n- **At the office**: events, rooms, catering, ground transport\n- **Money**: hotels, vendors, the budget\n\nTry “estimate the travel to the office”.'};
}
function planCtx(text,refs){
  const al=refs.find(r=>r.startsWith('alert:'));
  if(al){
    const a=state.alerts.find(x=>x.id===al.split(':')[1]);
    if(a){
      if(/alternativ|instead|other|cheaper|different|option/i.test(text)&&a.alts?.length){
        const n=a.revealed??(a.altIndex>=0?a.altIndex+1:0);
        if(n>=a.alts.length)return{steps:['Reading the alert','Checking for more options'],text:'Those are all the options I found. You can switch between them on the alert, and each one keeps its own steps to approve.'};
        a.revealed=n+1;a.altIndex=n;const r=activeRec(a);set({alerts:state.alerts});
        return{steps:['Reading the alert','Looking for options that don’t add spend','Comparing cost and effect'],text:`Option ${String.fromCharCode(66+n)}: ${r.text} ${r.cost.text}. It is now on the alert next to the first plan, so you can switch between them. Each one has its own Approve.`};
      }
      return{steps:['Reading the alert','Checking the numbers behind it'],text:`${a.what} The estimated impact is ${range(a.impact)} ${a.impact.per}, assuming ${a.impact.assume}.`};
    }
  }
  const says={attendeeByRole:'Engineers are the biggest group.',travelEstimate:'North America is the cheapest to bring in; EMEA and India cost the most per person.',officeEvents:'The team dinner is the largest single cost.',dietaryNeeds:'24 of 50 people have a dietary request.',roomBooking:'The auditorium is held for the three big days.',visaStatus:'APJ is the one group still waiting on approval.',flightCosts:'EMEA and India are the most expensive regions per traveler.',attendeeBreakdown:'North America is the largest group, with 18 people. Nobody has booked yet.',travelStatus:'Nobody has booked yet: all 50 trips are still to be booked.',
    registrationTrend:'Registrations have grown every week, fastest in North America.',hotelOptions:'Cedar & Pine rates best at 4.7. Northgate is the cheapest, and $84 less per night.',cateringRoi:'Lunch is 47% of catering spend, with 4.5 out of 5 satisfaction.',
    groundTransport:'The Corporate Shuttle is the cheapest, but only part of the days are available.',budgetOverview:'Venue and AV is the main reason the forecast is over plan.',vendorStatus:'The charter bus is the only vendor at risk.'};
  const infos=refs.map(ctxInfo);
  const metrics=refs.map(r=>{const [k,id]=r.split(':');return k==='card'?state.cards.find(c=>c.id===id)?.metric:state.convs.flatMap(c=>c.msgs).find(m=>m.id===id)?.comp?.metric}).filter(Boolean);
  return{steps:['Reading your question','Loading '+(infos.length>1?'the '+infos.length+' cards you mentioned':'the card you mentioned'),'Checking what changed'],text:metrics.map(m=>says[m]).filter(Boolean).join(' ')||'I looked at it and nothing stands out.'};
}

/* ---------- sending ---------- */
const pushMsg=m=>{conv().msgs.push({id:uid('m'),...(m.role==='assistant'?{model:state.model}:{}),...m});set({convs:state.convs})};
function pushUser(text,{parts=null,refs=[]}={}){const c=conv();setTimeout(applyPhase,0);if(!c.msgs.length)c.title=text.length>22?text.slice(0,22)+'…':text;const files=attached.splice(0).map(f=>({name:f.name,size:f.size,type:f.type}));paintFiles();pushMsg({role:'user',text,parts,refs,files,kept:[...(c.ctx||[])]});renderList()}
export function send(text,{resend=false,parts=null,refs=[]}={}){
  text=(text||'').trim();if(!text||busyIntake)return;
  if(awaiting&&!resend)return handleAnswer(text,{parts,refs});
  const c=conv();
  if(!resend)pushUser(text,{parts,refs});
  if(!WS.name&&!resend)return startIntake(text,{parts,refs});
  const all=[...new Set([...(c.ctx||[]),...refs])];
  const lastComp=[...c.msgs].reverse().find(m=>m.comp)?.comp;
  const p=all.length?planCtx(text,all):plan(text,lastComp);
  if(p.comp){const ex=onBoard(p.comp.metric,p.comp.filter);if(ex&&(p.comp.filter==='All'||p.comp.filter===state.filter)){p.exists=ex.id;delete p.comp;p.text='You already track this one, so I didn’t build a second copy.'}}
  const a={id:uid('m'),role:'assistant',status:'working',steps:[],plan:p,q:text,used:all};
  c.msgs.push(a);set({convs:state.convs,working:state.working+1});renderAll();
  let i=0;
  const quick=!p.comp,gap=quick?380:650;
  const tick=()=>{
    if(i<p.steps.length){a.steps.push(p.steps[i++]);paint(a);timers.set(a.id,setTimeout(tick,gap))}
    else timers.set(a.id,setTimeout(()=>finish(a),quick?250:500));
  };
  timers.set(a.id,setTimeout(tick,quick?250:450));
}
function finish(a){
  timers.delete(a.id);const p=a.plan;
  Object.assign(a,{status:'done',text:p.text,comp:p.comp,exists:p.exists,inconclusive:p.inconclusive,next:p.next,diff:p.diff,diffFrom:p.diffFrom,diffTo:p.diffTo,secs:p.comp?p.steps.length*3+1:Math.max(1,p.steps.length),model:state.model});delete a.plan;
  if(p.effect){const before=state.filter;a.applied={label:p.effect.filter==='All'?'Board filter cleared':`Board filtered to ${p.effect.filter}`,before,undone:false};set({filter:p.effect.filter})}
  if(p.comp?.metric==='flightCosts'&&p.comp.filter==='All'&&!state.convs.some(c=>c.msgs.some(m=>m.approval)))a.approval='pending';
  set({convs:state.convs,working:Math.max(0,state.working-1)});
  if(modeOf(state.chatW)==='rail')set({unread:true});
  paint(a);renderRail();
}
function stopAll(){
  conv().msgs.forEach(m=>{if(m.status==='working'&&!m.agentRun){clearTimeout(timers.get(m.id));timers.delete(m.id);m.status='stopped';m.text='Stopped. Nothing was changed on your board.';delete m.plan}});
  set({convs:state.convs,working:0});renderAll();
}

/* ---------- guided intake: follow-up questions in plain text, answered in plain text ---------- */
async function say(agent,text,{think=['Checking what you already told me','Working out what is still missing'],...extra}={}){
  const t={id:uid('m'),role:'assistant',status:'typing',agent};conv().msgs.push(t);renderList();await nap(900);
  conv().msgs=conv().msgs.filter(x=>x!==t);pushMsg({role:'assistant',status:'done',agent,text,plain:true,steps:think,secs:Math.max(1,think.length-1),...extra});renderList();
}
const KNOWN={where:/palo alto|san francisco|new york|london|berlin|austin|bengaluru|singapore|sydney|tokyo|main office|headquarters|\bhq\b|office in/i,dates:/\b(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.?\s*\d|\d+\s*(day|week)s?/i,scope:/whole team|entire team|everyone|all of us|the team|only (the )?\w+/i};
/* every follow-up is ONE message: a friendly lead, why I need it, then the question */
const ASKS={
  where:first=>`${first?'Happy to help with that. ':''}To break down the attendees I first need to know **where the workshop takes place**.\n- It decides who has to travel, and how far.\n- It also sets the time zones and flight times I show.\n\nWhere will it be held?`,
  dates:()=>`Thanks, that helps. Next I need **the dates**.\n- Fares and hotel nights depend on which weeks it runs.\n- Pick a start and an end below, or just type them.`,
  scope:()=>`Got it. One last thing: **who is it for?**\n- The whole team, or only some groups?\n- It changes the headcount, and every cost I estimate after this.`,
};
const nextMissing=()=>['where','dates','scope'].find(k=>!intake[k]);
let intake={};
async function startIntake(text,o){
  busyIntake=true;origin={text,...o};intake={};first=true;
  for(const k of ['where','dates','scope'])if(KNOWN[k].test(text))intake[k]=text;
  await askNext();busyIntake=false;
}
let first=true;
async function askNext(){
  const k=nextMissing();
  if(k){const lead=first;first=false;awaiting={q:k};
    await say('Assistant',ASKS[k](lead),{q:k,inputs:k==='dates'?'dates':null})}
  else{awaiting=null;await research()}
}
const datesLabel=t=>{const m=t.match(/(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.?\s*\d+[^,.;]*(to|-|–|until)?[^,.;]*/i);return m?m[0].trim():t.trim()};
async function handleAnswer(text,o){
  if(busyIntake||!awaiting)return;busyIntake=true;
  const q=awaiting.q;pushUser(text,o);
  if(q==='deny'){const ref=awaiting.ref;awaiting=null;await applyDeny(text,ref);busyIntake=false;return}
  intake[q]=text;
  if(q==='where')WS.where=/palo alto/i.test(text)?'Palo Alto, CA':text.replace(/^(it'?s|at|in)\s+/i,'').replace(/[.]+$/,'').slice(0,40);
  if(q==='dates')WS.dates=datesLabel(text);
  if(q==='scope')WS.scope=text;
  WS.name='Northstar Team Workshop';set({workshop:WS});
  await askNext();busyIntake=false;
}
const AGENT_NAME={travel:'Travel & Expenses',people:'People & Locations',lodging:'Lodging',catering:'Catering',logistics:'Logistics'};
/* the first answer is ONE message: the agents' work shows as its thinking, then the answer arrives in the same place */
async function research(){
  if(!WS.where)WS.where='Palo Alto, CA';if(!WS.dates)WS.dates='Apr 6–24';WS.name='Northstar Team Workshop';set({workshop:WS});
  const p=plan(origin.text,null);const use=p.comp?p:answer('attendeeBreakdown');
  const ag=AGENT_NAME[AGENT_OF[use.comp?.metric]];
  const steps=['People & Locations: reading the team roster (50 people)','People & Locations: matching each person to their home location','People & Locations: grouping by region (North America 18 · EMEA 15 · India 12 · APJ 5)'];
  if(ag&&ag!=='People & Locations')use.steps.slice(1).forEach(x=>steps.push(`${ag}: ${x[0].toLowerCase()+x.slice(1)}`));
  const m={id:uid('m'),role:'assistant',status:'working',agentRun:true,title:'Working on it…',steps:[],q:origin.text,model:state.model};conv().msgs.push(m);renderList();
  for(const x of steps){await nap(750);m.steps.push(x);paint(m)}
  await nap(500);
  const isPeople=use.comp?.metric==='attendeeBreakdown';
  Object.assign(m,{status:'done',text:isPeople?`Here is everyone coming to **${WS.where}**, **${WS.dates}**, grouped by region.\n- **50 people** from 4 regions and 10 countries: North America has the most (18), then EMEA (15), India (12) and APJ (5).\n- Each person shows their role, home city and **flight time** to the office.\n- **Nobody has booked yet**, which fits a plan that is still open. Pin this and I’ll tell you when that changes.`:use.text,comp:use.comp,secs:steps.length*2,inconclusive:use.inconclusive,next:use.next});
  if(use.comp?.metric==='flightCosts'&&use.comp.filter==='All')m.approval='pending';
  set({convs:state.convs});paint(m);applyPhase();
  if(modeOf(state.chatW)==='rail'&&state.split)set({unread:true});
}
async function approve(m){
  m.approval='approved';touch(m);toast(`<b>Budget approved</b> · ${money(flightTotal())}`.replace(/<\/?b>/g,''));
  await say('Travel & Expenses',`Approved at ${money(flightTotal())}. Pin this to your board and I’ll keep it up to date, and tell you if fares move.`);
}
function answerChip(m,v){m.picked=v;touch(m);handleAnswer(v,{})}
async function deny(m){
  m.approval='denied';touch(m);awaiting={q:'deny',ref:m.id};
  await say('Travel & Expenses','Understood. What should change?',{chips:['Remove the 5% buffer','Keep it open for now'],q:'deny'});
}
async function applyDeny(text,ref){
  const m=conv().msgs.find(x=>x.id===ref);if(m)m.approval='pending';
  if(/buffer/i.test(text)){WS.buffer=false;set({workshop:WS});await say('Travel & Expenses',`Updated: ${money(flightTotal())} without the buffer. Approve when you’re ready.`)}
  else await say('Travel & Expenses','No problem. The proposal stays open whenever you’re ready.');
  if(m)paint(m,true);
}

/* ---------- rendering ---------- */
function msgEl(m){
  if(m.role==='user'){
    const body=m.parts?m.parts.map(p=>p.t==='chip'?chipEl(p.ref):document.createTextNode(p.v)):[m.text];
    const kept=(m.kept||[]).filter(r=>!(m.refs||[]).includes(r));
    return h('div',{class:'msg user'},m.files?.length?h('div',{class:'ufiles'},m.files.map(f=>fileChip(f))):null,h('div',{class:'bubble'},body),kept.length?h('div',{class:'kept'},h('span',{class:'mute'},'Context from this chat:'),kept.map(r=>chipEl(r))):null);
  }
  const box=h('div',{class:'msg ai'},selecting&&m.comp?h('div',{class:'ai-head'},h('input',{type:'checkbox',class:'pick','aria-label':'Select this answer',checked:picked.has(m.id)?true:null,onchange:e=>{e.target.checked?picked.add(m.id):picked.delete(m.id);paintBatch()}})):null);
  if(m.status==='typing'){box.append(h('div',{class:'thinking'},h('span',{class:'spin'}),h('span',{},'Thinking…')));return box}
  if(m.status==='working'){
    box.append(h('div',{class:'working'},h('div',{class:'working-row'},h('span',{class:'spin'}),h('b',{},m.title||'Working…'),m.agentRun?null:h('button',{class:'btn sm',onclick:stopAll,'aria-label':'Stop the assistant'},icon('stop',12),'Stop')),
      h('ul',{class:'steps'},m.steps.map(s=>h('li',{},icon('check',12),s)))));
    return box;
  }
  if(m.status==='loading'){box.append(h('div',{class:'skeleton',style:{height:'14px',width:'80%'}}),h('div',{class:'skeleton',style:{height:'130px'}}));return box}
  if(m.status==='error'){box.append(h('div',{class:'exists'},h('span',{class:'badge bad'},icon('alert'),'Couldn’t build this answer'),h('button',{class:'btn sm',onclick:()=>{}},icon('refresh'),'Try again')),h('p',{class:'mute'},'The source didn’t answer in time. Nothing was changed.'));return box}
  if(m.status==='stopped'){box.append(h('p',{},m.text),h('button',{class:'btn sm',onclick:()=>{const c=conv();c.msgs=c.msgs.filter(x=>x!==m);send(m.q,{resend:true})}},icon('refresh'),'Try again'));return box}
  if(m.secs)box.append(h('details',{class:'thought'},h('summary',{},icon('chevr',12),`Thought for ${m.secs} second${m.secs>1?'s':''}`),h('ul',{class:'steps'},(m.steps||[]).map(s=>h('li',{},icon('check',12),s)))));
  box.append(h('div',{class:'summary rich',html:rich(m.text)}));
  if(m.inputs==='dates')box.append(dateForm(m));
  if(m.chips)box.append(h('div',{class:'chips'},m.chips.map(c=>h('button',{class:'chip'+(m.picked===c?' on':''),disabled:m.picked?true:null,onclick:()=>answerChip(m,c)},c))));
  if(m.used?.length)box.append(h('div',{class:'used'},h('span',{class:'mute'},'Based on'),m.used.map(r=>chipEl(r))));
  if(m.exists){const c=state.cards.find(x=>x.id===m.exists);box.append(h('div',{class:'exists',role:'status'},h('span',{class:'badge info'},icon('pin'),'This is already on your board'),c?h('button',{class:'btn sm',onclick:()=>focusCard(c.id)},'View card ',icon('chevr',12)):h('span',{class:'mute'},'It was removed since.')))}
  if(m.diff?.length)box.append(h('div',{class:'diff'},h('b',{},icon('refresh',13),`What changed since the last answer (${m.diffFrom} → ${m.diffTo})`),h('ul',{},m.diff.map(d=>h('li',{},h('span',{},d.label),h('span',{class:'mute'},`${d.from} → `),h('b',{},d.to))))));
  if(m.comp)box.append(compFrame(m));
  if(m.approval)box.append(approvalRow(m));
  if(m.next?.length)box.append(h('div',{class:'next'},h('b',{},'What I’d do next'),m.next.map(t=>h('button',{class:'chip',onclick:()=>toast('Noted: “'+t+'”. This is a concept, so nothing is sent.')},icon('chevr',12),t))));
  if(m.applied)box.append(h('div',{class:'applied'},h('span',{class:'badge ok'},icon('check'),m.applied.undone?'Undone':'Applied to board'),h('span',{class:'mute'},m.applied.label),
      m.applied.undone?null:h('button',{class:'btn sm ghost',onclick:()=>{m.applied.undone=true;set({filter:m.applied.before,convs:state.convs});paint(m,true)}},'Undo')));
  if(m.why)box.append(whyBlock(m));
  if(!m.plain)box.append(actionBar(m));
  return box;
}
const fmtD=v=>new Date(v+'T12:00:00').toLocaleDateString('en-US',{month:'long',day:'numeric'});
function dateForm(m){
  const st=h('input',{type:'date','aria-label':'Start date',value:m.start||'',disabled:m.picked?true:null}),en=h('input',{type:'date','aria-label':'End date',value:m.end||'',disabled:m.picked?true:null}),len=h('span',{class:'len mute'});
  const ok=h('button',{class:'btn acc',disabled:true,onclick:()=>{m.start=st.value;m.end=en.value;m.picked=true;touch(m);handleAnswer(`${fmtD(st.value)} to ${fmtD(en.value)}`,{})}},icon('check'),'Confirm dates');
  const upd=()=>{const a=st.value,b=en.value,good=a&&b&&b>=a;ok.disabled=!good;en.min=a||'';len.textContent=good?`${Math.round((new Date(b)-new Date(a))/864e5)+1} days`:''};
  st.oninput=en.oninput=upd;upd();
  return h('div',{class:'dform'+(m.picked?' done':'')},h('label',{},'Starts',st),h('label',{},'Ends',en),len,m.picked?h('span',{class:'badge ok'},icon('check'),'Confirmed'):ok);
}
const sizeTxt=n=>n>1048576?(n/1048576).toFixed(1)+' MB':Math.max(1,Math.round(n/1024))+' KB';
const fileChip=(f,onRemove)=>h('span',{class:'fchip'},icon(/^image/.test(f.type||'')?'chart':'file',13),h('span',{class:'fn'},f.name),h('span',{class:'mute'},sizeTxt(f.size)),onRemove?h('button',{class:'mx','aria-label':'Remove '+f.name,onclick:onRemove},icon('x',11)):null);
function paintFiles(){if(!els.files)return;els.files.hidden=!attached.length;els.files.replaceChildren(...attached.map((f,i)=>fileChip(f,()=>{attached.splice(i,1);paintFiles()})))}
const TRANSCRIPTS=['Estimate the travel to the office','Show the events during the workshop','Show catering cost','Compare hotel options'];
let listening=null,tcount=0;
function toggleMic(){
  if(listening){clearTimeout(listening);listening=null;els.mic.classList.remove('rec');els.cbox.classList.remove('listening');els.mic.setAttribute('aria-label','Dictate');
    const t=conv().msgs.length?TRANSCRIPTS[tcount++%TRANSCRIPTS.length]:'Can you give me a breakdown of the attendees for our workshop?';
    els.cmp.focus();document.execCommand('insertText',false,t);return}
  els.mic.classList.add('rec');els.cbox.classList.add('listening');els.mic.setAttribute('aria-label','Stop dictation');
  if(!toggleMic.told){toast('Voice is simulated in this prototype. It types a sample sentence.');toggleMic.told=true}
  listening=setTimeout(()=>{if(listening)toggleMic()},4200);
}
const EFFORTS=['Low','Medium','High'];
const MODELS=[['Fable 5.2','Most capable, for long and hard questions'],['Opus 5.5','Deep reasoning'],['Sonnet 5.5','Balanced. Good for most things'],['Haiku 5.5','Fastest, for quick lookups']];
function modelPicker(){
  const btn=h('button',{class:'model-btn','aria-haspopup':'listbox','aria-label':'Choose the model',onclick:()=>{
    const el=h('div',{role:'listbox','aria-label':'Models'},h('div',{class:'p-head'},h('b',{},'Model')),h('div',{class:'p-sec'},h('div',{class:'seg wide',role:'radiogroup','aria-label':'Effort'},EFFORTS.map(e=>h('button',{class:state.effort===e?'on':'',role:'radio','aria-checked':String(state.effort===e),onclick:()=>{set({effort:e});close();label()}},e))),MODELS.map(([n,d])=>h('button',{class:'p-row'+(state.model===n?' on':''),role:'option','aria-selected':String(state.model===n),onclick:()=>{set({model:n});close();label()}},h('span',{class:'grow'},h('b',{},n),h('br'),h('span',{class:'mute small'},d)),state.model===n?icon('check',14):null))));
    const close=popover(btn,el,{width:270})}});
  const label=()=>btn.replaceChildren(h('span',{},state.model),h('span',{class:'mute'},state.effort),icon('chevd',13));label();return btn;
}
function approvalRow(m){
  if(m.approval==='approved')return h('div',{class:'approval'},h('span',{class:'badge ok'},icon('check'),`Budget approved · ${money(flightTotal())}`));
  if(m.approval==='denied')return h('div',{class:'approval'},h('span',{class:'badge bad'},icon('x'),'Budget denied'));
  return h('div',{class:'approval'},h('button',{class:'btn acc',onclick:()=>approve(m)},icon('check'),'Approve budget'),h('button',{class:'btn',onclick:()=>deny(m)},'Deny'));
}
function whyBlock(m){
  const tr=traceFor(m);
  return h('div',{class:'trust'},h('div',{class:'trust-head'},h('b',{},'Why this?'),h('button',{class:'icon-btn','aria-label':'Close','data-tip':'Close',onclick:()=>{m.why=false;m.full=false;touch(m)}},icon('x',14))),
    whyPanel(tr,{full:!!m.full,onTrace:()=>{m.full=!m.full;touch(m)}}));
}
function touch(m){set({convs:state.convs});paint(m,true)}
function paint(m,keep){const old=nodes.get(m.id),n=msgEl(m);if(old&&old.isConnected)old.replaceWith(n);else if(!old){els.list.append(n)}nodes.set(m.id,n);if(!keep)els.list.scrollTop=els.list.scrollHeight}

/* answer = summary sentence + component (title, toggle, collapse, source) + action bar */
function compFrame(m){
  const c=m.comp,v=view(c.metric,c.filter),eff=c.view||(v.prefer==='table'?'table':'chart'),toggle=hasChart(c.metric);
  const seg=toggle?h('div',{class:'seg',role:'group','aria-label':'Show as'},
    h('button',{class:eff==='chart'?'on':'','aria-label':'Chart','aria-pressed':String(eff==='chart'),'data-tip':'Chart',onclick:()=>{c.view='chart';touch(m)}},icon('chart',14)),
    h('button',{class:eff==='table'?'on':'','aria-label':'Table','aria-pressed':String(eff==='table'),'data-tip':'Table',onclick:()=>{c.view='table';touch(m)}},icon('table',14))):null;
  const head=h('header',{},h('b',{},c.title),seg,h('button',{class:'icon-btn','aria-expanded':String(!c.collapsed),'aria-label':c.collapsed?'Expand component':'Collapse component','data-tip':c.collapsed?'Expand':'Collapse',onclick:()=>{c.collapsed=!c.collapsed;touch(m)}},icon(c.collapsed?'chevd':'chevu',14)));
  const sec=h('section',{class:'answer-comp'+(c.collapsed?' collapsed':'')},head);
  if(!c.collapsed&&c.empty)sec.append(h('div',{class:'card-state'},h('span',{class:'badge info'},icon('info'),'No data for these filters'),h('p',{class:'mute'},'Try “All regions” or a longer period.')));
  else if(!c.collapsed){sec.append(renderBody(c.metric,{filter:c.filter,mode:eff}));sec.append(h('footer',{class:'source'},SOURCE_LINE(c.src,c.min)))}
  return sec;
}
function actionBar(m){
  const bar=h('div',{class:'actions'});
  if(m.comp){
    bar.append(splitPin(m.comp,()=>paint(m,true)),
      h('button',{class:'btn sm ask-about',onclick:()=>els.cmp.insertChip('ans:'+m.id)},icon('at'),'Ask about this'),
      h('button',{class:'icon-btn','data-tip':'Download CSV','aria-label':'Download data as CSV',onclick:()=>download(m)},icon('download')));
  }
  bar.append(h('button',{class:'icon-btn','aria-label':'More','aria-haspopup':'menu','data-tip':'More',onclick:e=>openMenu(e.currentTarget,[{icon:'info',label:'Why this?',fn:()=>{m.why=true;touch(m)}}],{align:'left'})},icon('more')),
    h('span',{class:'grow'}),
    h('button',{class:'icon-btn'+(m.fb==='up'?' on':''),'aria-pressed':String(m.fb==='up'),'data-tip':'Helpful','aria-label':'Helpful',onclick:()=>feedback(m,'up')},icon('up')),
    h('button',{class:'icon-btn'+(m.fb==='down'?' on':''),'aria-pressed':String(m.fb==='down'),'data-tip':'Not helpful','aria-label':'Not helpful',onclick:()=>feedback(m,'down')},icon('down')));
  return bar;
}
function feedback(m,v){m.fb=m.fb===v?null:v;touch(m);if(m.fb)toast(v==='up'?'Thanks. Good answers like this one are kept in mind.':'Thanks. We’ll look at what was off.')}
function download(m){
  const t=view(m.comp.metric,m.comp.filter).table,csv=[t.head,...t.rows.map(r=>Array.isArray(r)?r:[r.group])].map(r=>r.map(c=>'"'+String(typeof c==='object'?c.t:c).replace(/"/g,'""')+'"').join(',')).join('\n');
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([csv],{type:'text/csv'}));a.download=m.comp.metric+'.csv';a.click();toast('Downloaded '+a.download);
}
function emptyState(){
  return h('div',{class:'hero'},h('h2',{class:'serif'},'What can I help you plan?'));
}
function renderTabs(){
  conv();els.tabs.innerHTML='';
  state.convs.forEach(c=>els.tabs.append(h('button',{class:'tab'+(c.id===state.active?' on':''),role:'tab','aria-selected':String(c.id===state.active),onclick:()=>{set({active:c.id});renderAll()}},h('span',{},c.title),
    state.convs.length>1?h('span',{class:'tab-x','aria-label':'Close conversation',role:'button',onclick:e=>{e.stopPropagation();state.convs=state.convs.filter(x=>x!==c);if(state.active===c.id)state.active=state.convs[0]?.id;set({convs:state.convs,active:state.active});renderAll()}},icon('x',12)):null)));
  els.tabs.append(h('button',{class:'icon-btn','data-tip':'New conversation','aria-label':'New conversation',onclick:newConv},icon('plus')));
}
function renderList(){
  const c=conv();els.list.innerHTML='';nodes.clear();
  if(state.demo==='empty'||(!c.msgs.length&&state.demo!=='error')){els.list.append(emptyState());return}
  c.msgs.forEach(m=>{const n=msgEl(m);nodes.set(m.id,n);els.list.append(n)});
  if(state.demo==='loading')els.list.append(h('div',{class:'msg ai'},h('div',{class:'skeleton',style:{height:'14px',width:'80%'}}),h('div',{class:'skeleton',style:{height:'130px'}})));
  els.list.scrollTop=els.list.scrollHeight;
}
function renderRail(){
  if(!els.badge)return;
  const w=state.working>0,u=state.unread;
  els.badge.hidden=!(w||u);els.badge.className='rail-badge '+(w?'busy':'new');
  els.badge.replaceChildren(w?h('span',{class:'spin'}):icon('check',12),h('span',{class:'rail-badge-t'},w?'Working':'New'));
  els.badge.setAttribute('data-tip-left','');els.badge.setAttribute('data-tip',w?'The assistant is working…':'New answer ready');
}
function renderComposer(){
  const busy=state.working>0;
  els.send.replaceChildren(icon(busy?'stop':'send',busy?14:16));
  els.send.setAttribute('aria-label',busy?'Stop':'Send');els.send.setAttribute('data-tip',busy?'Stop':'Send (Enter)');els.send.classList.toggle('stop',busy);
  els.banner.hidden=state.demo!=='error';
}
function paintBatch(){
  els.batch.hidden=!selecting;if(!selecting)return;
  const n=picked.size;els.batch.replaceChildren(h('b',{},n?`${n} selected`:'Select answers to pin together'),h('span',{class:'grow'}),
    h('button',{class:'btn sm ghost',onclick:()=>toggleSelect(false)},'Cancel'),
    h('button',{class:'btn sm acc',disabled:n?null:true,onclick:()=>{pinMany([...picked].map(id=>conv().msgs.find(m=>m.id===id)?.comp).filter(Boolean));toggleSelect(false)}},icon('pin'),`Pin ${n||''} to dashboard`));
}
function toggleSelect(on){selecting=on;picked.clear();els.sel?.classList.toggle('on',on);els.sel?.setAttribute('aria-pressed',String(on));renderList();paintBatch()}
export function applyPhase(){
  const a=document.getElementById('app');if(!a)return;
  const has=(conv().msgs.length>0)&&state.demo!=='empty';
  a.classList.toggle('p-split',!!state.split);a.classList.toggle('p-chat',!state.split&&has);a.classList.toggle('p-intro',!state.split&&!has);
}
function renderAll(){renderTabs();renderList();renderComposer();renderRail();paintBatch();applyPhase()}

/* ---------- mount ---------- */
export function mountChat(el){
  root=el;
  const ib=(ic,tip,fn)=>h('button',{class:'icon-btn','data-tip':tip,'aria-label':tip,onclick:fn},icon(ic));
  els.badge=h('span',{class:'rail-badge',hidden:true});
  els.rail=h('div',{class:'rail'},ib('panel','Open assistant (Ctrl/⌘ J)',()=>setWidth(lastOpen)),ib('plus','New conversation',()=>{newConv();setWidth(lastOpen)}),els.badge);
  els.tabs=h('div',{class:'tabs',role:'tablist'});
  els.expand=ib('expand','Make the chat wider',toggleWide);
  els.sel=ib('check','Select answers to pin together',()=>toggleSelect(!selecting));els.sel.setAttribute('aria-pressed','false');
  els.batch=h('div',{class:'batch',hidden:true});
  const head=h('header',{class:'chat-head'},els.tabs,els.sel,els.expand,ib('panel','Collapse assistant (Ctrl/⌘ J)',toggleCollapse));
  els.list=h('div',{class:'msgs',role:'log','aria-live':'polite'});
  els.banner=h('div',{class:'chat-error',hidden:true,role:'alert'},h('span',{class:'badge bad'},icon('alert'),'Can’t reach the assistant'),h('button',{class:'btn sm',onclick:()=>document.dispatchEvent(new CustomEvent('demo-set',{detail:'ready'}))},icon('refresh'),'Retry'));
  els.cmp=createComposer({placeholder:'Ask anything',onSubmit:()=>submit(),getConv:conv});
  els.send=h('button',{class:'send',onclick:()=>state.working>0?stopAll():submit()});
  els.files=h('div',{class:'ufiles in',hidden:true});
  const inp=h('input',{type:'file',multiple:true,hidden:true,'aria-label':'Add files',onchange:e=>{[...e.target.files].forEach(f=>attached.push({name:f.name,size:f.size,type:f.type}));e.target.value='';paintFiles()}});
  els.mic=h('button',{class:'icon-btn mic','aria-label':'Dictate','data-tip':'Dictate',onclick:toggleMic},icon('mic'),h('span',{class:'wave','aria-hidden':'true'},h('i'),h('i'),h('i'),h('i')));
  const attach=h('button',{class:'icon-btn','aria-label':'Add files','data-tip':'Add files',onclick:()=>inp.click()},icon('plus'));
  els.cbox=h('div',{class:'cbox'},els.files,els.cmp.ed,h('div',{class:'crow'},attach,modelPicker(),h('span',{class:'listen mute'},'Listening… click the mic to stop'),h('span',{class:'grow'}),h('span',{class:'mute hint'},'Enter to send'),els.mic,els.send),inp);
  const composer=h('div',{class:'composer'},els.cmp.host,els.cmp.tags,els.cbox);
  els.grip=h('div',{class:'grip',role:'separator','aria-orientation':'vertical','aria-label':'Resize assistant. Arrow keys change size.',tabindex:'0'});
  root.append(els.grip,els.rail,h('div',{class:'chat-main'},head,els.banner,els.list,els.batch,composer));
  grip();
  setWidth(state.chatW);renderAll();els.cmp.paintTags();
  on(p=>{
    if('split' in p||'convs' in p)applyPhase();
    if('cards' in p){els.cmp?.paintTags();conv().msgs.forEach(m=>{if(m.comp||m.exists)paint(m,true)})}
    if('demo' in p||'working' in p){renderComposer();renderRail();if('demo' in p)renderList()}
  });
}
function submit(){
  const v=els.cmp.read();if(!v.text&&!v.refs.length&&!attached.length)return;
  els.cmp.clear();
  send(v.text||(attached.length?'Take a look at the attached file'+(attached.length>1?'s':''):'Summarize this'),{parts:v.parts,refs:v.refs});
  setTimeout(()=>els.cmp.paintTags(),0);
}
function grip(){
  const app=document.getElementById('app');
  els.grip.addEventListener('pointerdown',e=>{
    els.grip.setPointerCapture(e.pointerId);app.classList.add('dragging');els.grip.classList.add('drag');
    let w=state.chatW;
    const move=ev=>{w=Math.max(w<200?W.rail:340,Math.min(innerWidth-ev.clientX,innerWidth*.7));if(w<340&&w>=200)w=340;applyW(w)};
    const up=()=>{els.grip.removeEventListener('pointermove',move);els.grip.removeEventListener('pointerup',up);app.classList.remove('dragging');els.grip.classList.remove('drag');setWidth(w<200?W.rail:Math.round(w))};
    els.grip.addEventListener('pointermove',move);els.grip.addEventListener('pointerup',up);
  });
  els.grip.addEventListener('keydown',e=>{
    const order=[W.rail,W.def,W.wide],i=order.indexOf(modeOf(state.chatW)==='rail'?W.rail:modeOf(state.chatW)==='wide'?W.wide:W.def);
    if(e.key==='ArrowLeft'){e.preventDefault();setWidth(Math.min(Math.round(innerWidth*.7),state.chatW+40))}
    if(e.key==='ArrowRight'){e.preventDefault();setWidth(Math.max(340,state.chatW-40))}
  });
}
export {msgEl as _msgEl};
