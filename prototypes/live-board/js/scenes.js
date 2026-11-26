// Ready-made screens for the portfolio: ?scene=hero | ask | decision | approved | board | agents | plan | thinking | nextday
// Loaded before the app mounts. It fills the store with a composed state and never touches saved data.
// Usage: index.html?scene=hero&theme=light   (add &nt to turn animations off for screenshots)
const Q=new URLSearchParams(location.search),scene=Q.get('scene'),fresh=Q.has('fresh');
/* ?fresh starts from the blank page and never reads or saves state (used when the prototype is embedded in the portfolio) */
if(scene||fresh){Storage.prototype.setItem=()=>{};Storage.prototype.getItem=()=>null;Storage.prototype.removeItem=()=>{}}
if(scene){
  const {state}=await import('./store.js');
  const {sim,AGENTS}=await import('./data.js');
  const {TEMPLATES}=await import('./alerts.js');
  const T0=sim.now().getTime(),min=n=>T0-n*60000,clone=o=>structuredClone(o);

  /* ---- cards: each one earns its place at a glance ---- */
  const CARD={
    budget:{id:'k-budget',trust:'verified',metric:'budgetOverview',title:'Workshop budget',freq:'Daily',tz:'PT',updatedAt:min(14),span:2,source:'Budget sheet'},
    status:{id:'k-status',trust:'verified',metric:'travelStatus',title:'Booking status',freq:'Hourly',tz:'PT',updatedAt:min(12),span:1,source:'HR system'},
    hotel:{id:'k-hotel',trust:'verified',metric:'hotelOptions',title:'Hotel options',freq:'Hourly',tz:'PT',updatedAt:min(26),span:2,source:'Procurement'},
    trend:{id:'k-trend',trust:'verified',metric:'registrationTrend',title:'Registrations over time',freq:'Daily',tz:'PT',updatedAt:min(55),span:1,source:'HR system'},
    flights:{id:'k-flights',trust:'verified',metric:'flightCosts',title:'Flight cost projection',freq:'Daily',tz:'PT',updatedAt:min(130),span:2,source:'Travel system'},
    transport:{id:'k-ride',trust:'verified',metric:'groundTransport',title:'Ground transportation',freq:'Daily',tz:'PT',updatedAt:min(180),span:2,source:'Vendor portal'},
    countdown:{id:'k-count',trust:'verified',metric:'countdown',title:'Countdown and checklist',freq:'Daily',tz:'PT',updatedAt:min(40),span:2,source:'Workshop plan'},
    weather:{id:'k-wx',trust:'verified',metric:'weather',title:'Weather during the workshop',freq:'Daily',tz:'PT',updatedAt:min(70),span:1,source:'Weather service'},
    diet:{id:'k-diet',trust:'verified',metric:'dietaryNeeds',title:'Dietary needs',freq:'Weekly',tz:'PT',updatedAt:min(300),span:1,source:'Catering system'},
    map:{id:'k-map',trust:'verified',metric:'routeMap',title:'Where everyone flies in from',freq:'Weekly',tz:'PT',updatedAt:min(90),span:2,source:'Travel system'},
    carbon:{id:'k-co2',trust:'verified',metric:'carbon',title:'Carbon footprint of the trips',freq:'Weekly',tz:'PT',updatedAt:min(500),span:1,source:'Travel system'},
  };
  const cards=(...ks)=>ks.map(k=>clone(CARD[k]));
  const alertFor=(metric,cardId,extra={})=>({status:'pending',altIndex:-1,feedback:null,how:false,id:'a-'+metric,cardId,raisedAt:min(20),...clone(TEMPLATES[metric]),...extra});

  /* ---- chat messages ---- */
  const user=(text)=>({id:'u'+Math.random(),role:'user',text});
  const ai=(o)=>({id:'a'+Math.random(),role:'assistant',status:'done',secs:6,steps:['Travel & Expenses: reading fares for 4 regions','Budget sheet: comparing with the plan'],...o});
  const conv=(msgs,title='Workshop budget')=>[{id:'c1',title,msgs}];

  const base={theme:Q.get('theme')==='light'?'light':'dark',filter:'All',focus:false,demo:'ready',alertFront:null,decisions:[],agents:clone(AGENTS),view:'board',agentOpen:null,threshold:2000,unread:false,working:0,workshop:{name:'Northstar Team Workshop',dates:'April 6 to 24',where:'Palo Alto, CA',n:50,buffer:true,hotel:2}};
  Object.assign(state.workshop||{},base.workshop);

  const SCENES={
    /* The hero: a quiet chat, one small answer, a dashboard that carries the news, the menu folded away. */
    hero:()=>({side:true,split:true,chatW:430,cards:cards('budget','diet','hotel','trend'),
      alerts:[alertFor('hotelOptions','k-hotel'),alertFor('budgetOverview','k-budget')],
      convs:conv([
        user('Has anyone booked their travel yet?'),
        ai({secs:3,steps:['People & Locations: checking 50 travel requests'],q:'Has anyone booked their travel yet?',
          text:'**Nobody has booked yet**, which is expected while the plan is still open.\n- All 50 trips are still to be booked.\n- Booking can open once the dates and the hotel are final.',
          comp:{metric:'travelStatus',title:'Booking status',filter:'All',src:'HR system',min:20,filters:'All regions · 50 attendees'}}),
      ])}),
    /* First answer: no dashboard yet. A greeting turned into one component, Pin is only an icon. */
    ask:()=>({side:false,split:false,chatW:620,cards:[],alerts:[],
      convs:conv([
        user('Can you give me a breakdown of the attendees for our workshop?'),
        ai({secs:7,steps:['People & Locations: reading the team roster (50 people)','People & Locations: matching each person to their home location','People & Locations: grouping by region'],q:'Can you give me a breakdown of the attendees for our workshop?',
          text:'Here is everyone coming to **Palo Alto, CA**, **April 6 to 24**, grouped by region.\n- **50 people** from 4 regions and 10 countries.\n- North America has the most (18), then EMEA (15), India (12) and APJ (5).',
          comp:{metric:'attendeeBreakdown',title:'Attendees by region',filter:'All',src:'HR system',min:20,filters:'All regions · 50 attendees'}}),
      ],'Attendees')}),
    /* One decision opened in full: a range, its premise, three exits. The chat is out of the way. */
    decision:()=>({side:true,split:true,chatW:56,cards:cards('budget','diet','hotel','trend'),
      alerts:[alertFor('hotelOptions','k-hotel'),alertFor('budgetOverview','k-budget'),alertFor('flightCosts','k-flights')],alertFront:'a-hotelOptions',convs:conv([])}),
    /* After approving: the step is applied, verified, undoable, and logged. */
    approved:()=>{const a=alertFor('hotelOptions','k-hotel',{status:'applied',appliedAt:min(2)});a.steps.forEach(s=>{s.status='applied';s.at=min(2)});
      return{side:true,split:true,chatW:56,cards:cards('budget','diet','hotel','trend'),alerts:[a,alertFor('budgetOverview','k-budget')],alertFront:'a-hotelOptions',
        decisions:[{id:'d1',at:min(2),agent:'Lodging',kind:'approved',text:'Approved: Send a rate-hold request to Northgate Inn',cardId:'k-hotel'},{id:'d2',at:min(130),agent:'Travel & Expenses',kind:'snoozed',text:'Snoozed 1 day: EMEA fares rose about 6%',cardId:'k-flights'}],convs:conv([])}},
    /* A full board, in focus mode, with a dozen kinds of component side by side. */
    board:()=>({side:true,split:true,chatW:56,cards:cards('budget','diet','flights','weather','map','hotel','countdown','carbon','trend'),
      alerts:[alertFor('hotelOptions','k-hotel'),alertFor('flightCosts','k-flights')],convs:conv([])}),
    /* The assistant is working: the send button becomes a spinning Stop. */
    thinking:()=>({side:true,split:false,chatW:620,cards:[],alerts:[],working:1,
      convs:conv([user('Run a breakdown of flight costs by region for everyone attending, so I can approve or deny the budget.'),
        ai({status:'working',agentRun:true,title:'Working on it…',steps:['People & Locations: reading the team roster (50 people)','Travel & Expenses: pricing round trips for 4 regions','Budget sheet: comparing with the plan']})],'Flight costs')}),
    /* The day before the alert: a board of pinned cards. A button jumps to the next morning and the agents check. */
    nextday:()=>({side:true,split:true,chatW:56,cards:cards('budget','hotel','flights','diet'),alerts:[alertFor('hotelOptions','k-hotel',{raisedAt:min(25)})],alertFront:Q.has('open')?'a-hotelOptions':null,convs:conv([])}),
    agents:()=>({side:false,split:true,chatW:56,cards:cards('budget','status','hotel'),alerts:[],view:'agents',convs:conv([])}),
    plan:()=>({side:true,split:true,chatW:56,cards:cards('budget','status','hotel','flights'),
      alerts:[alertFor('hotelOptions','k-hotel'),alertFor('flightCosts','k-flights'),alertFor('groundTransport','k-ride'),alertFor('budgetOverview','k-budget')],view:'plan',convs:conv([])}),
  };
  document.documentElement.classList.add('is-scene');
  const s=(SCENES[scene]||SCENES.hero)();
  Object.assign(state,base,s);
  if(scene==='nextday'&&!Q.has('nobar')){
    const bar=document.createElement('div');bar.className='scene-bar';
    bar.innerHTML='<span><b>Thursday 8:05 AM</b> The agents checked the new data. One decision is waiting.</span>';
    document.body.append(bar);
  }
  if(scene==='board'&&!/[?&]do=/.test(location.search))history.replaceState(null,'',location.href+'&do=focus');
}
