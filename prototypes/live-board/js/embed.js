// One real prototype component at a time, for the portfolio case (?c=answer | freq | alert).
// Nothing here is copied UI: it mounts the same render functions the prototype uses.
const Q=new URLSearchParams(location.search),kind=Q.get('c')||'answer';
Storage.prototype.setItem=()=>{};Storage.prototype.getItem=()=>null;Storage.prototype.removeItem=()=>{}; // never touch the prototype's saved state
const theme=t=>{if(t==='light'||t==='dark')document.documentElement.dataset.theme=t};
theme(Q.get('theme'));
if(kind==='showcase')document.documentElement.style.colorScheme=matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light'; /* a transparent frame must share the page's scheme */
addEventListener('message',e=>{if(!e.data)return;if(e.data.theme)theme(e.data.theme);if(e.data.scheme&&kind==='showcase')document.documentElement.style.colorScheme=e.data.scheme});
document.body.className='embed-'+kind+(Q.has('print')?' print':'');
const {h}=await import('./util.js');
const {state,set,on}=await import('./store.js');
const {sim}=await import('./data.js');
const send=()=>parent.postMessage({orcEmbed:kind,h:Math.ceil(document.body.getBoundingClientRect().height)},'*');
new ResizeObserver(send).observe(document.body);

if(kind==='answer'){
  /* the component on its own: nothing around it, regions you can filter, Pin as the only action */
  const {attendees}=await import('./showcase.js');
  document.getElementById('app').remove();
  document.getElementById('root').append(attendees());
}
if(kind==='freq'){
  /* the editor, twice: asking for more than the source gives, and what it offers instead */
  const {freqBlock,sentence}=await import('./pin.js');
  const {icon}=await import('./util.js');
  const {badge}=await import('./components.js');
  document.getElementById('app').remove();
  const panel=(label,note,s,saved)=>{
    const msg=h('p',{class:'fq-note'},saved?sentence(s.freq,s.tz):'');
    const fb=freqBlock('flightCosts',s,()=>{msg.textContent=''});
    const el=h('div',{class:'fq-col'},h('p',{class:'fq-k'},label),
      h('div',{class:'fq-panel',role:'group','aria-label':'Edit update frequency'},
        h('div',{class:'p-head'},h('b',{},'Update frequency'),h('span',{class:'mute'},'Flight cost projection')),
        h('div',{class:'p-sec'},fb.el),
        h('div',{class:'p-foot'},h('button',{class:'btn ghost',onclick:()=>{}},'Cancel'),h('button',{class:'btn acc',onclick:()=>{msg.textContent=sentence(s.freq,s.tz)}},icon('check'),'Save')),msg),
      h('p',{class:'fq-cap'},note));
    return el;
  };
  document.getElementById('root').append(h('div',{class:'fq-stage fq-one'},
    panel('Ask for more than the source gives','Hourly is allowed, and the editor says what it would return. One click moves it to the source’s real rhythm.',{freq:'Hourly',tz:'PT'},false)));
}
if(kind==='alert'){
  const {_alertCard,_resultCard,TEMPLATES}=await import('./alerts.js');
  const {createCard}=await import('./pin.js');
  document.getElementById('app').remove();
  const card=createCard({metric:'hotelOptions',title:'Hotel options',src:'Procurement',filter:'All'},{freq:'Daily'});
  state.cards=[card];
  const a={status:'pending',altIndex:-1,feedback:null,how:false,id:'a-hotelOptions',cardId:card.id,raisedAt:sim.now().getTime()-20*60000,...structuredClone(TEMPLATES.hotelOptions)};
  state.alerts=[a];state.alertFront=a.id;state.decisions=[];
  for(const g of state.agents)if(g.name===a.agent)g.level='approval';
  const host=h('div',{});document.getElementById('root').append(host);
  const paint=()=>{const x=state.alerts[0];if(!x)return;
    if(x.status==='snoozed'){host.replaceChildren(h('p',{class:'mute'},'Snoozed. It comes back with a new number if the source changes.'));setTimeout(()=>{x.status='pending';paint()},2600);return}
    host.replaceChildren(x.status==='applied'||x.status==='resolved'?_resultCard(x):_alertCard(x,[]));
    [...host.querySelectorAll('button')].filter(b=>['Discuss in chat','Snooze'].includes(b.textContent.trim())).forEach(b=>b.remove());};
  paint();on(p=>{if('alerts' in p||'decisions' in p||'agents' in p||'alertFront' in p)paint()});
}


/* the components built for the case: each one stands alone, with no update-frequency tag */
if(kind==='showcase'){
  const {hotels,weather,agenda,arrivals,catering}=await import('./showcase.js');
  const {icon}=await import('./util.js');
  const {renderCard}=await import('./cards.js');
  document.getElementById('app').remove();
  const T0=sim.now().getTime();
  const META={budgetOverview:['Workshop budget','Budget sheet'],countdown:['Countdown and checklist','Workshop plan'],dietaryNeeds:['Dietary needs','Catering system'],attendeeByRole:['Attendees by role','HR system'],
    travelEstimate:['Estimated travel to the office','Travel system'],roomBooking:['Room bookings','Facilities system'],travelStatus:['Booking status','HR system']};
  const card=m=>{const [t,src]=META[m];const el=renderCard({id:'g-'+m,metric:m,title:t,source:src,freq:'Daily',updatedAt:T0-90*60000,span:1,trust:'verified'});return el};
  const ORDER=(Q.get('m')||'hotels,budgetOverview,weather,agenda,countdown,arrivals,catering,dietaryNeeds,attendeeByRole,travelEstimate,roomBooking,travelStatus').split(',');
  const make={hotels,weather,agenda,arrivals,catering};
  const NAMES={hotels:'Hotel options',budgetOverview:'Workshop budget',weather:'Weather',agenda:'Agenda',countdown:'Countdown and checklist',arrivals:'Arrivals',catering:'Catering',dietaryNeeds:'Dietary needs',attendeeByRole:'Attendees by role',travelEstimate:'Travel estimate',roomBooking:'Room bookings',travelStatus:'Booking status'};
  const track=h('div',{class:'cr-track',tabindex:'0',role:'group','aria-label':'Components in the catalogue'}),slides=[];
  ORDER.forEach(m=>{try{const el=make[m]?make[m]():card(m);el.dataset.m=m;const sl=h('div',{class:'cr-slide',role:'group','aria-roledescription':'slide'},el);slides.push([m,sl]);track.append(sl)}catch(e){console.error(m,e)}});
  slides.forEach(([m,sl],i)=>sl.setAttribute('aria-label',`${NAMES[m]||m}, ${i+1} of ${slides.length}`));
  const label=h('span',{class:'cr-label','aria-live':'polite'}),prev=h('button',{type:'button',class:'cr-btn','aria-label':'Previous component'},icon('chevl',16)),next=h('button',{type:'button',class:'cr-btn','aria-label':'Next component'},icon('chevr',16));
  const step=()=>{const a=slides[0][1],b=slides[1]&&slides[1][1];return b?b.offsetLeft-a.offsetLeft:a.offsetWidth};
  const idx=()=>Math.min(slides.length-1,Math.round(track.scrollLeft/step()));
  const sync=()=>{const i=idx(),end=track.scrollLeft+track.clientWidth>=track.scrollWidth-4;label.textContent=`Generated components · ${i+1} of ${slides.length}`;prev.disabled=track.scrollLeft<=2;next.disabled=end};
  const go=d=>track.scrollTo({left:(idx()+d)*step(),behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});
  prev.onclick=()=>go(-1);next.onclick=()=>go(1);
  {let down=false,moved=false,sx=0,sl=0; /* mouse and pen drag; touch already scrolls */
   track.addEventListener('pointerdown',e=>{if(e.pointerType==='touch'||e.button!==0)return;down=true;moved=false;sx=e.clientX;sl=track.scrollLeft});
   track.addEventListener('pointermove',e=>{if(!down)return;const dx=e.clientX-sx;if(!moved&&Math.abs(dx)>6){moved=true;track.classList.add('is-drag');try{track.setPointerCapture(e.pointerId)}catch(x){}}if(moved)track.scrollLeft=sl-dx});
   const end=e=>{if(!down)return;down=false;if(moved){track.classList.remove('is-drag');try{track.releasePointerCapture(e.pointerId)}catch(x){}go(0)}};
   track.addEventListener('pointerup',end);track.addEventListener('pointercancel',end);
   track.addEventListener('click',e=>{if(moved){e.preventDefault();e.stopPropagation();moved=false}},true);
   track.addEventListener('dragstart',e=>e.preventDefault())}track.addEventListener('scroll',()=>requestAnimationFrame(sync));
  track.addEventListener('keydown',e=>{if(e.key==='ArrowRight'){e.preventDefault();go(1)}if(e.key==='ArrowLeft'){e.preventDefault();go(-1)}});
  document.getElementById('root').append(h('div',{class:'cr-bar'},label,h('span',{class:'cr-btns'},prev,next)),track);
  requestAnimationFrame(sync);addEventListener('resize',sync);
}

/* one card, every state, grouped by what is going on */
if(kind==='states'){
  const {renderCard}=await import('./cards.js');
  const {SAMPLE_CARDS}=await import('./data.js');
  document.getElementById('app').remove();
  const T0=sim.now().getTime(),old=3*24*3600e3,base=()=>({...structuredClone(SAMPLE_CARDS.find(c=>c.id==='c-status')),span:1});
  const G=[['Needs attention',[['Stale',()=>renderCard({...base(),updatedAt:T0-old})],['Failed',()=>renderCard({...base(),failed:true})]]],
    ['No data yet',[['Loading',()=>renderCard(base(),{demo:'loading'})],['Error',()=>renderCard(base(),{demo:'error'})],['Empty / Refreshing',()=>{const el=renderCard({...base(),refreshing:true},{empty:true});const hd=el.querySelector('.card-head');if(hd)hd.append(h('span',{class:'badge st-refresh'},h('span',{class:'spin'}),'Refreshing…'));return el}]]]];
  const root=document.getElementById('root');
  for(const [,items] of G){const row=h('div',{class:'st-row'});
    for(const [n,f] of items){let el;try{el=f()}catch(e){continue}row.append(h('div',{class:'st-cell'},h('div',{class:'st-label'},h('b',{},n)),el))}
    root.append(row)}
}

/* building a component: what the person sees from the question to the answer, one state at a time */
if(kind==='build'){
  const {_msgEl}=await import('./chat.js');
  const {whyPanel}=await import('./explain.js');
  const {traceFor}=await import('./trace.js');
  const {renderCard}=await import('./cards.js');
  const {SAMPLE_CARDS}=await import('./data.js');
  document.getElementById('app').remove();
  const T0=sim.now().getTime(),old=3*24*3600e3,base=()=>({...structuredClone(SAMPLE_CARDS.find(c=>c.id==='c-status')),span:1}),cw=f=>()=>h('div',{class:'bd-card'},f());
  const comp=(o={})=>({metric:'flightCosts',title:'Flight cost breakdown by region',filter:'All',src:'Travel system',min:20,filters:'All regions · 50 attendees · Apr 6–24',...o});
  const msg=o=>({id:'x'+Math.random(),role:'assistant',status:'done',secs:9,steps:['Reading your question','Checking the Travel system'],text:'**EMEA and India drive most of the cost**, even with fewer travelers than North America.\n- Together they are about **73%** of the flight budget.\n- The recommended budget adds a **5% buffer**.',q:'Run a breakdown of flight costs by region',...o});
  const clean=el=>{el.querySelectorAll('button').forEach(b=>{const t=b.textContent.trim(),l=b.getAttribute('aria-label')||'';if(t==='Ask about this'||/Download/i.test(l))b.remove()});return el};
  const wrap=el=>h('div',{class:'bd-chat'},clean(el));
  const trace=traceFor({comp:comp({filter:'EMEA',title:'Flight cost, EMEA'}),inconclusive:true});
  const STATES=[
    ['Loading','The assistant is working. The person sees the steps, not a blank screen.',()=>wrap(_msgEl(msg({status:'working',agentRun:true,title:'Working on it…',steps:['People & Locations: reading the team roster (50 people)','People & Locations: matching each person to their home location']})))],
    ['Stop button','While the agents work, the send button becomes a Stop. Nothing changes on the board until the person approves.',()=>h('img',{class:'bd-img',src:'../../images/orchestrate/scenes/thinking-dark.jpg',alt:'The chat box while the assistant is working: the send button has become a spinning stop button'})],
    ['Error','A source didn’t answer. Say so, and offer a way forward.',()=>wrap(_msgEl(msg({status:'error'})))],
    ['Empty data','The filters matched nothing. The component stays, and says why.',()=>wrap(_msgEl(msg({text:'Nothing to show for those filters.',comp:comp({empty:true,filter:'India'})}))) ],
    ['Text only','Not every answer needs a component.',()=>wrap(_msgEl(msg({q:'When is the workshop?',secs:1,steps:['Reading your question'],text:'The workshop runs **April 6 to 24** in **Palo Alto, CA**, for **50 attendees**.'})))],
    ['Full trace','How it was worked out: the question, the steps and the query.',()=>wrap(whyPanel(trace,{full:true,onTrace:()=>{}}))],
    ['Inconclusive','When the data can’t settle it, the assistant lists what it tried and what would.',()=>wrap(_msgEl(msg({q:'Why are flights from EMEA so expensive?',inconclusive:true,text:'**I can’t tell yet.** A few explanations fit the data, and none can be confirmed with the sources I can read.',comp:comp({filter:'EMEA',title:'Flight cost, EMEA'}),next:['Ask the travel agency for the EMEA fare history','Add a fare-tracking source for EMEA']})))],
    ['Stale','A source is late. The card says so and offers a refresh.',cw(()=>renderCard({...base(),updatedAt:T0-old}))],
    ['Failed','A refresh failed. The card keeps the last data and says how old it is.',cw(()=>renderCard({...base(),failed:true}))],
    ['Empty / Refreshing','Nothing matches yet, and the card is checking again.',cw(()=>{const el=renderCard({...base(),refreshing:true},{empty:true});const hd=el.querySelector('.card-head');if(hd)hd.append(h('span',{class:'badge st-refresh'},h('span',{class:'spin'}),'Refreshing…'));return el})],
  ];
  const tabs=h('div',{class:'bd-tabs',role:'tablist','aria-label':'States'}),cap=h('p',{class:'bd-cap'}),stage=h('div',{class:'bd-stage'});
  const show=i=>{[...tabs.children].forEach((b,j)=>{b.setAttribute('aria-selected',String(i===j));b.tabIndex=i===j?0:-1});cap.textContent=STATES[i][1];stage.replaceChildren(STATES[i][2]());stage.classList.remove('in');void stage.offsetWidth;stage.classList.add('in');send()};
  STATES.forEach(([n],i)=>tabs.append(h('button',{type:'button',role:'tab',onclick:()=>show(i),onkeydown:e=>{if(e.key==='ArrowRight')tabs.children[(i+1)%STATES.length].click(),tabs.children[(i+1)%STATES.length].focus();if(e.key==='ArrowLeft')tabs.children[(i+STATES.length-1)%STATES.length].click(),tabs.children[(i+STATES.length-1)%STATES.length].focus()}},n)));
  document.getElementById('root').append(tabs,cap,stage);show(0);
}
send();
