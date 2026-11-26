// Mock data: the "Northstar Team Workshop" (50 people, Palo Alto, Apr 6–24 2026). Every name and number is invented.
export const REGIONS=['North America','EMEA','India','APJ'];
export const TZ='PT';
/* what the assistant has learned about the workshop during the conversation (persisted by the store) */
export const WS={name:'',dates:'',where:'',n:50,buffer:true,hotel:2};

const FARE={'North America':450,'EMEA':1200,'India':1400,'APJ':950};
const HEAD={'North America':18,'EMEA':15,'India':12,'APJ':5};
const STAT={'North America':[16,1,1],'EMEA':[13,2,0],'India':[10,2,0],'APJ':[4,0,1]}; // submitted, pending, booked
const WEEKS=['Feb 25','Mar 4','Mar 11','Mar 18','Mar 25'];
const REQ={'North America':[6,9,12,15,18],'EMEA':[3,6,9,12,15],'India':[2,4,6,9,12],'APJ':[1,2,3,4,5]}; // people registered, cumulative
export const HOTELS=[{n:'Larkspur Hotel',rate:189,rating:4.4,note:'6 min walk'},{n:'Cedar & Pine Resort',rate:236,rating:4.7,note:'Shuttle'},{n:'Northgate Inn',rate:152,rating:4.1,note:'Shuttle'}];
const NIGHTS=21;
const MEALS=[['Breakfast',3500],['Lunch',8750],['Snacks & beverages',2100],['Dinner events',4200]];
const RIDES=[{n:'Charter Bus',day:2400,av:'Available'},{n:'Van Fleet',day:3200,av:'Available'},{n:'Corporate Shuttle',day:1800,av:'Limited'}];
const VENDORS=[
  {name:'Venue · Palo Alto Labs',tone:'ok',text:'Confirmed',due:'Due Apr 6'},
  {name:'Hotel block · Northgate Inn',tone:'warn',text:'Awaiting contract',due:'Due Mar 30'},
  {name:'Caterer · Fresh Table Co.',tone:'ok',text:'Confirmed',due:'Due Apr 6'},
  {name:'Charter bus · Bay Area Charters',tone:'bad',text:'At risk',due:'Due Apr 1'},
];
/* The people. Name, role, home city, country, flight time and time zone offset to the Palo Alto office. Nobody has booked yet: the workshop is still being planned. */
const PEOPLE={
 'North America':['Avery Brooks','Jordan Lee','Casey Morgan','Riley Chen','Taylor Nguyen','Morgan Diaz','Quinn Foster','Parker Hayes','Reese Coleman','Cameron Price','Dana Whitfield','Elliot Grant','Harper Stone','Jamie Ortiz','Kendall Shaw','Logan Pierce','Maya Fischer','Noel Barrett'],
 'EMEA':['Sofia Rossi','Lukas Meyer','Emma Dubois','Oliver Hughes','Clara Jensen','Mateo Silva','Hannah Weber','Finn O’Neill','Elena Petrova','Jonas Becker','Lea Martin','Niko Laurent','Isla Murphy','Theo Marchand','Anika Roth'],
 'India':['Arjun Rao','Priya Nair','Rohan Mehta','Ananya Iyer','Vikram Shah','Kavya Reddy','Sameer Khan','Isha Kulkarni','Dev Patel','Meera Joshi','Nikhil Desai','Tara Menon'],
 'APJ':['Hiro Tanaka','Mei Lin','Jack Wilson','Aroha Ngata','Kenji Mori'],
};
/* city, travelers, round-trip fare to the Palo Alto office. Region totals add up to the figures used elsewhere. */
const CITIES={
 'North America':[['San Francisco',5,300],['Austin',4,450],['New York',6,570],['Toronto',3,460]],
 'EMEA':[['London',5,1100],['Berlin',4,1200],['Paris',4,1250],['Dublin',2,1350]],
 'India':[['Bengaluru',6,1400],['Pune',3,1400],['Hyderabad',3,1400]],
 'APJ':[['Sydney',2,1000],['Singapore',2,900],['Tokyo',1,950]],
};
/* country code, country, one-way flight hours, hours ahead of Palo Alto */
const CITY_INFO={'San Francisco':['US','United States',1,0],'Austin':['US','United States',4,2],'New York':['US','United States',6,3],'Toronto':['CA','Canada',5.5,3],'London':['GB','United Kingdom',11,8],'Berlin':['DE','Germany',12,9],'Paris':['FR','France',11.5,9],'Dublin':['IE','Ireland',11,8],'Bengaluru':['IN','India',21,12.5],'Pune':['IN','India',22,12.5],'Hyderabad':['IN','India',21,12.5],'Sydney':['AU','Australia',15,17],'Singapore':['SG','Singapore',17,15],'Tokyo':['JP','Japan',10,16]};
export const flag=cc=>String.fromCodePoint(...[...cc].map(c=>0x1F1E6+c.charCodeAt(0)-65));
const hm=n=>{const H=Math.floor(n),m=Math.round((n-H)*60);return H+'h'+(m?' '+m+'m':'')};
const tzTxt=o=>o?'+'+hm(o):'Same time';
const ROLE_COUNTS=[['Engineer',18],['Product Manager',7],['Designer',6],['Data Scientist',6],['Sales Engineer',5],['Researcher',4],['Manager',4]];
const ROLE_FLAT=ROLE_COUNTS.flatMap(([r,n])=>Array(n).fill(r));
export const ROSTER=(()=>{let i=0;const out=[];
  for(const r of Object.keys(PEOPLE)){const cities=CITIES[r].flatMap(([c,n])=>Array(n).fill(c));
    PEOPLE[r].forEach((name,j)=>{const c=cities[j],[cc,country,fl,tz]=CITY_INFO[c];out.push({name,region:r,city:c,cc,country,role:ROLE_FLAT[(i*7)%50],flight:fl,tz,travel:'Not booked'});i++})}
  return out})();

const EVENTS=[[6,'Welcome breakfast','Atrium',50,1750],[7,'Kickoff and strategy','Auditorium',50,800],[9,'Lunch and learn','Room A',50,2300],[15,'Demo day','Auditorium',70,1900],[17,'Team dinner','Off site',50,4200],[24,'Closing celebration','Atrium',50,3100]];
const DIET=[['No restrictions',26,'🍽️'],['Vegetarian',9,'🥦'],['Gluten-free',5,'🌾'],['Vegan',4,'🌱'],['Halal',3,'🍗'],['Nut allergy',2,'🥜'],['Kosher',1,'🥯']];
const ROOMS=[['Auditorium','120','Apr 7, 15, 24','Kickoff, demo day, closing','room'],['Atrium','80','Apr 6, 24','Meals and receptions','atrium'],['Workshop rooms A–D','16 each','All 15 weekdays','Breakout sessions','room'],['Quiet room','6','On request','Calls across time zones','room']];
const VISA=[{name:'India · 12 travelers',tone:'ok',text:'Letters sent',due:'Done Mar 20',n:12},{name:'APJ · 5 travelers',tone:'warn',text:'Awaiting approval',due:'Needed by Apr 1',n:5},{name:'EMEA · 15 travelers',tone:'ok',text:'Not needed',due:'No action',n:15},{name:'North America · 18 travelers',tone:'ok',text:'Not needed',due:'No action',n:18}];
const PLAN={'Flights':48,'Lodging':160,'Catering':20,'Ground transport':36,'Venue & AV':16}; // $k
const money=n=>'$'+Math.round(n).toLocaleString('en-US');
const k1=n=>Math.round(n/100)/10;
const sum=a=>a.reduce((s,x)=>s+x,0);
const COORD={'Palo Alto':[-122.1,37.4],'San Francisco':[-122.4,37.8],'Austin':[-97.7,30.3],'New York':[-74,40.7],'Toronto':[-79.4,43.7],'London':[-0.1,51.5],'Berlin':[13.4,52.5],'Paris':[2.3,48.9],'Dublin':[-6.3,53.3],'Bengaluru':[77.6,13],'Pune':[73.9,18.5],'Hyderabad':[78.5,17.4],'Sydney':[151.2,-33.9],'Singapore':[103.8,1.3],'Tokyo':[139.7,35.7]};
const MON=['','Jan','Feb','Mar','Apr'];
/* the workshop checklist: due is [month, day] */
export const CHECKLIST=[
 {t:'Venue confirmed',who:'Palo Alto Labs',done:true},
 {t:'Caterer confirmed',who:'Fresh Table Co.',done:true},
 {t:'Hotel contract signed',who:'Northgate Inn, waiting on the contract',due:[3,30]},
 {t:'Final headcount to the restaurant',who:'Team dinner, deposit at stake',due:[3,30]},
 {t:'Booking links sent to attendees',who:'You',due:[3,31]},
 {t:'APJ travel approvals',who:'People team, 5 travelers',due:[4,1]},
 {t:'Charter bus confirmed',who:'Bay Area Charters, at risk',due:[4,1],state:'risk'},
];
const hm12=h=>{h=((h%24)+24)%24;const H=Math.floor(h),m=Math.round((h-H)*60),ap=H<12?'AM':'PM';return (H%12||12)+(m?':'+String(m).padStart(2,'0'):'')+' '+ap};
const REGION_OF=Object.fromEntries(Object.entries(CITIES).flatMap(([r,cs])=>cs.map(c=>[c[0],r])));
const ZONES=[['San Francisco',0,5],['New York',3,6],['London',8,5],['Bengaluru',12.5,6],['Tokyo',16,1]];
const AGENDA=[['Mon 6',[['08:30','Welcome breakfast','Atrium','c2'],['10:00','Team intros','Room A','c1'],['14:00','Office tour','Main lobby','c3']]],['Tue 7',[['09:00','Kickoff and strategy','Auditorium','c1'],['13:00','Breakouts','Rooms A–D','c3']]],['Wed 8',[['09:30','Design sprint','Rooms A–D','c3'],['15:00','Office hours','Room B','c1']]],['Thu 9',[['12:00','Lunch and learn','Room A','c2'],['14:00','Breakouts','Rooms A–D','c3']]],['Fri 10',[['10:00','Retro','Room B','c1'],['16:00','Happy hour','Atrium','c2']]]];
const RESTS=[['Fig & Olive','Mediterranean',84,60,'Fits all requests','ok'],['Hearth Kitchen','Californian',92,52,'No kosher option','warn'],['Bamboo House','Pan-Asian',76,55,'Ask about nut allergies','warn']];
const POLL=[['Cooking class',14],['Escape room',11],['Hike at the Dish',10],['Bowling',6]];
const person=t=>({k:'person',t});
const loc=(city)=>{const i=CITY_INFO[city];return{k:'loc',flag:flag(i[0]),t:city,sub:i[1]}};

export function flightBase(regs=REGIONS){return sum(regs.map(r=>FARE[r]*HEAD[r]))}
export function flightTotal(regs=REGIONS){const b=flightBase(regs);return WS.buffer?Math.round(b*1.05/1000)*1000:b}
export const hotelTotal=i=>HOTELS[i].rate*WS.n*NIGHTS;
const budgetRows=()=>{const f=flightTotal()/1000,l=hotelTotal(WS.hotel)/1000,c=sum(MEALS.map(m=>m[1]))/1000,g=RIDES[2].day*NIGHTS/1000;
  return[['Flights',f],['Lodging',l],['Catering',c],['Ground transport',g],['Venue & AV',24]]};
const sched=(rows)=>({k:'sched',from:6,to:24,ticks:[[6,'Apr 6'],[13,'Apr 13'],[20,'Apr 20']],rows});

/** View model for a metric under an (optional) region filter. Every view has a `table`, so any chart can flip to a table.
 *  `top` is a list of visual blocks (tiles, media cards, schedules, progress…) that sit above the chart or table. */
export function view(metric,f='All'){
  const regs=f==='All'?REGIONS:[f];
  if(metric==='flightCosts'){
    const base=flightBase(regs),tot=f==='All'?flightTotal():base;
    const foot=f==='All'?[['Base estimate',money(base)],['Risk buffer (5%)',WS.buffer?money(tot-base):'None'],['Recommended budget',money(tot)]]:[['Projected total for '+f,money(base)]];
    return{type:'bar',prefer:'table',prefix:'$',unit:'k',x:regs,series:[{name:'Projected total',values:regs.map(r=>k1(FARE[r]*HEAD[r]))}],foot,
      top:[{k:'tiles',items:regs.map(r=>({label:r,value:money(FARE[r]*HEAD[r]),sub:`${HEAD[r]} travelers · median ${money(FARE[r])}`}))}],
      table:{head:['Region','Median fare','# Attendees','Projected total'],rows:regs.map(r=>[r,money(FARE[r]),String(HEAD[r]),money(FARE[r]*HEAD[r])])}};
  }
  if(metric==='attendeeBreakdown'){
    const list=ROSTER.filter(p=>regs.includes(p.region)),rows=[];
    regs.forEach(r=>{const ps=list.filter(p=>p.region===r);rows.push({group:r,count:ps.length,badge:{t:`0 of ${ps.length} booked`,tone:'muted',ic:'clock'}});
      ps.forEach(p=>rows.push([p.name,p.role,`${p.city}, ${p.country}`,hm(p.flight),tzTxt(p.tz)]))});
    const cs=[...new Set(list.map(p=>p.country))].map(c=>[c,list.filter(p=>p.country===c).length,flag(list.find(p=>p.country===c).cc)]).sort((a,b)=>b[1]-a[1]);
    return{type:'hbar',prefer:'table',unit:' people',x:cs.map(c=>c[2]+' '+c[0]),series:[{name:'Attendees',values:cs.map(c=>c[1])}],
      top:[{k:'segbar',unit:'people',items:regs.map(r=>({label:r,value:HEAD[r]}))}],
      foot:[['Total attendees',String(list.length)],['Booked so far','0 of '+list.length+' (still planning)']],table:{head:['Name','Role','Location','Flight','Time zone'],rows}};
  }
  if(metric==='attendeeByRole'){const list=ROSTER.filter(p=>regs.includes(p.region));const rs=ROLE_COUNTS.map(([r])=>[r,list.filter(p=>p.role===r).length]).filter(x=>x[1]).sort((a,b)=>b[1]-a[1]);
    return{type:'hbar',unit:'',x:rs.map(x=>x[0]),series:[{name:'People',values:rs.map(x=>x[1])}],center:{v:String(list.length),l:'people'},table:{head:['Role','People','Share'],rows:rs.map(x=>[x[0],String(x[1]),Math.round(x[1]/list.length*100)+'%'])}};}
  if(metric==='travelEstimate'){const rows=[];let total=0,n=0;
    regs.forEach(r=>CITIES[r].forEach(([c,k,fare])=>{rows.push([loc(c),r,String(k),money(fare),money(k*fare)]);total+=k*fare;n+=k}));
    return{type:'hbar',prefer:'table',prefix:'$',unit:'k',x:rows.map(r=>flag(CITY_INFO[r[0].t][0])+' '+r[0].t),series:[{name:'Estimated total',values:rows.map(r=>k1(+r[2]*+r[3].replace(/[$,]/g,'')))}],
      top:[{k:'segbar',unit:'$',money:true,items:regs.map(r=>({label:r,value:sum(CITIES[r].map(c=>c[1]*c[2]))}))}],
      foot:[['Travelers',String(n)],['Estimated round-trip total',money(total)]],table:{head:['From','Region','People','Fare','Total'],rows}};}
  if(metric==='officeEvents'){const tot=sum(EVENTS.map(e=>e[4]));
    return{type:'bar',prefer:'table',prefix:'$',unit:'k',x:EVENTS.map(e=>e[1].split(' ')[0]),series:[{name:'Cost',values:EVENTS.map(e=>k1(e[4]))}],
      top:[sched(EVENTS.map(e=>({label:e[1],sub:`Apr ${e[0]} · ${e[2]}`,marks:[[e[0],e[0],'c1']]})))],
      foot:[['Events',String(EVENTS.length)],['Total cost',money(tot)]],table:{head:['Date','Event','Where','People','Cost'],rows:EVENTS.map(e=>['Apr '+e[0],e[1],e[2],String(e[3]),money(e[4])])}};}
  if(metric==='dietaryNeeds')return{type:'donut',unit:' people',x:DIET.map(d=>d[0]),series:[{name:'People',values:DIET.map(d=>d[1])}],center:{v:'24',l:'with a request'},foot:[['People with a request','24 of 50']],table:{head:['Need','People','Share'],rows:DIET.map(d=>[d[2]+' '+d[0],String(d[1]),Math.round(d[1]*2)+'%'])}};
  if(metric==='roomBooking')return{type:'hbar',unit:' seats',x:['Auditorium','Atrium','Workshop room','Quiet room'],series:[{name:'Seats',values:[120,80,16,6]}],
    top:[sched([{label:'Auditorium',sub:'120 seats',marks:[[7,7,'c1'],[15,15,'c1'],[24,24,'c1']]},{label:'Atrium',sub:'80 seats',marks:[[6,6,'c2'],[24,24,'c2']]},{label:'Workshop rooms A–D',sub:'16 seats each',marks:[[6,24,'c3']]},{label:'Quiet room',sub:'On request',marks:[]}])],
    table:{head:['Room','Seats','When','Used for'],rows:ROOMS.map(r=>[{k:'thumb',scene:r[4],t:r[0]},r[1],r[2],r[3]])}};
  if(metric==='visaStatus'){const need=VISA.filter(v=>v.text!=='Not needed');
    return{type:'donut',unit:' people',x:['Letters sent','Awaiting approval','No action needed'],series:[{name:'Travelers',values:[12,5,33]}],center:{v:'17',l:'need documents'},
      top:[{k:'progress',items:VISA.map(v=>({label:v.name,value:v.text==='Letters sent'?v.n:v.text==='Not needed'?v.n:0,max:v.n,text:v.text,tone:v.tone}))}],
      table:{head:['Group','Status','Note'],rows:VISA.map(v=>[v.name,v.text,v.due])}};}
  if(metric==='travelStatus'){const n=sum(regs.map(r=>HEAD[r]));
    return{type:'kpi',value:'0',label:`of ${n} have booked travel`,chips:[{tone:'muted',icon:'clock',text:n+' not booked yet'},{tone:'info',icon:'info',text:'Planning phase'}],
      top:[{k:'progress',items:regs.map(r=>({label:r,value:0,max:HEAD[r],text:`0 of ${HEAD[r]} booked`,tone:'muted'}))}],
      table:{head:['Region','Booked','Not booked'],rows:regs.map(r=>[r,'0',String(HEAD[r])])}}}
  if(metric==='registrationTrend'){const last=r=>REQ[r].at(-1),prev=r=>REQ[r].at(-2);
    return{type:'area',unit:'',x:WEEKS,series:regs.map(r=>({name:r,values:REQ[r]})),
      top:[{k:'tiles',items:[{label:'Registered',value:`${sum(regs.map(last))} of ${sum(regs.map(r=>HEAD[r]))}`,sub:'people have confirmed'},{label:'Joined this week',value:'+'+sum(regs.map(r=>last(r)-prev(r))),sub:'since Mar 18'},{label:'Fastest growing',value:'North America',sub:'+3 this week'}]}],
      table:{head:['Week',...regs],rows:WEEKS.map((w,i)=>[w,...regs.map(r=>String(REQ[r][i]))])}};}
  if(metric==='hotelOptions')return{type:'bar',prefer:'table',prefix:'$',unit:'k',x:HOTELS.map(h=>h.n.split(' ')[0]),series:[{name:'Total',values:HOTELS.map((h,i)=>k1(hotelTotal(i)))}],
    top:[{k:'media',items:HOTELS.map((h,i)=>({scene:'hotel'+i,title:h.n,sub:'★ '+h.rating+' · '+h.note,meta:[['Per night',money(h.rate)],['Total',money(hotelTotal(i))]],badge:i===1?{t:'Best rated',tone:'ok',ic:'check'}:i===2?{t:'Cheapest',tone:'info',ic:'trend'}:null,sel:WS.hotel===i}))}],
    foot:[['Estimate',`${WS.n} attendees × ${NIGHTS} nights`]],
    table:{head:['Hotel','Nightly rate','Rating','Total'],rows:HOTELS.map((h,i)=>[{k:'thumb',scene:'hotel'+i,t:h.n+(WS.hotel===i?' · selected':'')},money(h.rate),'★ '+h.rating,money(hotelTotal(i))])}};
  if(metric==='cateringRoi'){const tot=sum(MEALS.map(m=>m[1]));
    return{type:'hbar',prefix:'$',unit:'k',x:MEALS.map(m=>m[0]),series:[{name:'Cost',values:MEALS.map(m=>k1(m[1]))}],
      top:[{k:'tiles',items:MEALS.map((m,i)=>({label:m[0],value:money(m[1]),sub:money(m[1]/WS.n)+' per person'}))}],
      foot:[['Total investment',money(tot)],['Per attendee',money(tot/WS.n)],['Satisfaction','4.5 / 5']],
      table:{head:['Meal','Cost','Per attendee'],rows:MEALS.map((m,i)=>[m[0],money(m[1]),money(m[1]/WS.n)])}}}
  if(metric==='groundTransport')return{type:'bar',prefer:'table',prefix:'$',unit:'k',x:['Charter Bus','Van Fleet','Shuttle'],series:[{name:'21-day total',values:RIDES.map(r=>k1(r.day*NIGHTS))}],
    top:[{k:'media',items:RIDES.map((r,i)=>({scene:['bus','van','shuttle'][i],title:r.n,sub:r.av==='Limited'?'Limited availability':'Available all 21 days',meta:[['Per day',money(r.day)],['21 days',money(r.day*NIGHTS)]],badge:{t:r.av,tone:r.av==='Limited'?'warn':'ok',ic:r.av==='Limited'?'alert':'check'}}))}],
    foot:[['Covers','Daily commute, hotel to venue, 21 days']],
    table:{head:['Option','Per day','21-day total','Availability'],rows:RIDES.map((r,i)=>[{k:'thumb',scene:['bus','van','shuttle'][i],t:r.n},money(r.day),money(r.day*NIGHTS),{t:r.av,tone:r.av==='Limited'?'warn':'ok',ic:r.av==='Limited'?'alert':'check'}])}};
  if(metric==='budgetOverview'){const rows=budgetRows(),fc=sum(rows.map(r=>r[1])),plan=sum(Object.values(PLAN)),d=fc-plan;
    return{type:'grouped',prefix:'$',unit:'k',x:rows.map(r=>r[0].replace(' transport','')),series:[{name:'Plan',values:rows.map(r=>PLAN[r[0]])},{name:'Forecast',values:rows.map(r=>Math.round(r[1]*10)/10)}],
      top:[{k:'tiles',items:[{label:'Forecast',value:money(fc*1000)},{label:'Plan',value:money(plan*1000)},{label:'Difference',value:(d>=0?'+':'−')+money(Math.abs(d)*1000),sub:(d/plan*100>=0?'+':'')+(d/plan*100).toFixed(1)+'% vs plan',tone:d>0?'warn':'ok'}]}],
      foot:[['Forecast',money(fc*1000)],['Plan',money(plan*1000)],['Difference',(d>=0?'+':'−')+money(Math.abs(d)*1000)+` (${(d/plan*100>=0?'+':'')+(d/plan*100).toFixed(1)}%)`]],
      table:{head:['Category','Plan','Forecast','Difference'],rows:rows.map(r=>[r[0],money(PLAN[r[0]]*1000),money(r[1]*1000),(r[1]>=PLAN[r[0]]?'+':'−')+money(Math.abs(r[1]-PLAN[r[0]])*1000)])}}}
  if(metric==='vendorStatus')return{type:'donut',unit:' vendors',x:['Confirmed','Awaiting contract','At risk'],series:[{name:'Vendors',values:[2,1,1]}],center:{v:'4',l:'vendors'},top:[{k:'status',items:VENDORS}],table:{head:['Vendor','Status','Due'],rows:VENDORS.map(v=>[v.name,v.text,v.due])}};
  if(metric==='routeMap'){const cs=Object.entries(CITIES).flatMap(([r,l])=>l.map(([c,k])=>({c,k,r}))),sorted=[...cs].sort((a,b)=>CITY_INFO[b.c][2]-CITY_INFO[a.c][2]);
    return{type:'hbar',unit:'h',x:sorted.map(o=>flag(CITY_INFO[o.c][0])+' '+o.c),series:[{name:'One-way flight',values:sorted.map(o=>CITY_INFO[o.c][2])}],
      top:[{k:'map',office:COORD['Palo Alto'],cities:cs.map(o=>({c:o.c,k:o.k,r:REGIONS.indexOf(o.r),at:COORD[o.c]})),legend:REGIONS}],
      foot:[['Cities','14'],['Within 12 hours','34 of 50 people']],
      table:{head:['From','Country','People','One-way flight'],rows:sorted.map(o=>[o.c,CITY_INFO[o.c][1],String(o.k),hm(CITY_INFO[o.c][2])])}};}
  if(metric==='arrivals'){const W=[['06–10',5],['10–14',16],['14–18',19],['18–22',10]];
    return{type:'bar',unit:'',x:W.map(w=>w[0]),series:[{name:'Arrivals',values:W.map(w=>w[1])}],
      top:[{k:'sched',hours:true,from:6,to:22,ticks:[[6,'06:00'],[10,'10:00'],[14,'14:00'],[18,'18:00'],[22,'22:00']],rows:[{label:'North America',sub:'18 people',marks:[[8,14,'c1']]},{label:'EMEA',sub:'15 people',marks:[[10,16,'c2']]},{label:'India',sub:'12 people',marks:[[14,20,'c3']]},{label:'APJ',sub:'5 people',marks:[[6,12,'c4']]}]}],
      foot:[['Busiest window','14:00–18:00 · 19 people'],['Airports','SFO and SJC']],
      table:{head:['Window','People','Mostly from'],rows:[['06–10','5','APJ'],['10–14','16','North America, EMEA'],['14–18','19','EMEA, India'],['18–22','10','India']]}};}
  if(metric==='timeZones')return{type:'table',
    top:[{k:'tzstrip',window:[9,10],rows:ZONES.map(z=>({label:z[0],off:z[1],people:z[2]})),note:'Bars show 9 AM to 6 PM in each city, on Palo Alto time. The highlight is where most of them overlap.'}],
    table:{head:['City','Ahead of Palo Alto','Their 9 AM is','People'],rows:ZONES.map(z=>[z[0],z[1]?'+'+hm(z[1]):'Same time',hm12(9-z[1])+' PT',String(z[2])])}};
  if(metric==='agendaWeek')return{type:'bar',unit:'',x:AGENDA.map(d=>d[0]),series:[{name:'Sessions',values:AGENDA.map(d=>d[1].length)}],
    top:[{k:'agenda',days:AGENDA}],foot:[['Sessions this week',String(sum(AGENDA.map(d=>d[1].length)))],['Rooms used','Atrium, Auditorium, A–D']],
    table:{head:['Day','Time','Session','Where'],rows:AGENDA.flatMap(d=>d[1].map(s=>[d[0],s[0],s[1],s[2]]))}};
  if(metric==='countdown'){const done=CHECKLIST.filter(c=>c.done).length,risk=CHECKLIST.filter(c=>c.state==='risk').length,open=CHECKLIST.length-done-risk;
    return{type:'donut',unit:'',x:['Done','Open','At risk'],series:[{name:'Milestones',values:[done,open,risk]}],center:{v:'12',l:'days to go'},
      top:[{k:'tiles',items:[{label:'Days to go',value:'12',sub:'Workshop starts Mon, Apr 6'},{label:'Done',value:`${done} of ${CHECKLIST.length}`,sub:'milestones'},{label:'Needs attention',value:String(risk),sub:'Charter bus',tone:'warn'}]},{k:'checklist',items:CHECKLIST.map(c=>({t:c.t,who:c.who,done:!!c.done,risk:c.state==='risk',due:c.due?MON[c.due[0]]+' '+c.due[1]:'Done'}))}],
      table:{head:['Milestone','Due','Status'],rows:CHECKLIST.map(c=>[c.t,c.due?MON[c.due[0]]+' '+c.due[1]:'—',c.done?'Done':c.state==='risk'?'At risk':'Open'])}};}
  if(metric==='weather'){const W=[['Apr 6–10','🌤️',66,47,20],['Apr 13–17','☀️',68,49,15],['Apr 20–24','☀️',71,50,10]];
    return{type:'line',unit:'°',min:40,x:W.map(w=>w[0]),series:[{name:'High (°F)',values:W.map(w=>w[2])},{name:'Low (°F)',values:W.map(w=>w[3])}],
      top:[{k:'tiles',items:W.map(w=>({emoji:w[1],label:w[0],value:`${w[2]}° / ${w[3]}°`,sub:`${w[4]}% chance of rain`}))}],
      foot:[['Packing tip','Layers: cool mornings, warm afternoons'],['Note','Typical April weather, not a forecast']],
      table:{head:['Week','High','Low','Rain'],rows:W.map(w=>[w[0],w[2]+'°F',w[3]+'°F',w[4]+'%'])}};}
  if(metric==='restaurants')return{type:'bar',prefix:'$',unit:'',x:RESTS.map(r=>r[0].split(' ')[0]),series:[{name:'Per person',values:RESTS.map(r=>r[2])}],
    top:[{k:'media',items:RESTS.map((r,i)=>({scene:'dinner'+i,title:r[0],sub:`${r[1]} · seats ${r[3]}`,meta:[['Per person','$'+r[2]],['For 50','$'+(r[2]*50).toLocaleString('en-US')]],badge:{t:r[4],tone:r[5],ic:r[5]==='ok'?'check':'alert'}}))}],
    table:{head:['Restaurant','Cuisine','Per person','Seats','Dietary fit'],rows:RESTS.map((r,i)=>[{k:'thumb',scene:'dinner'+i,t:r[0]},r[1],'$'+r[2],String(r[3]),{t:r[4],tone:r[5],ic:r[5]==='ok'?'check':'alert'}])}};
  if(metric==='breakoutGroups'){const G=['Room A','Room B','Room C','Room D','Atrium corner'],groups=G.map((r,i)=>({n:i+1,r,p:ROSTER.filter((_,j)=>j%5===i)})),rows=[];
    groups.forEach(g=>{rows.push({group:`Group ${g.n} · ${g.r}`,count:g.p.length,badge:{t:'4 regions',tone:'info',ic:'info'}});g.p.forEach(p=>rows.push([p.name,p.role,p.city,p.region]))});
    return{type:'table',top:[{k:'tiles',items:groups.map(g=>({label:`Group ${g.n}`,value:g.r,sub:`${g.p.length} people · ${new Set(g.p.map(p=>p.role)).size} roles`}))}],
      foot:[['Groups','5 of 10 people'],['Mix','All 4 regions in every group']],table:{head:['Name','Role','City','Region'],rows}};}
  if(metric==='carbon'){const per=r=>sum(CITIES[r].map(([c,k])=>k*CITY_INFO[c][2]*2*0.09)),tot=sum(REGIONS.map(per)),r1=n=>Math.round(n*10)/10;
    return{type:'donut',unit:' t',x:REGIONS,series:[{name:'tCO₂',values:REGIONS.map(r=>r1(per(r)))}],center:{v:r1(tot)+' t',l:'CO₂, round trips'},stat:{t:r1(tot),kg:Math.round(tot*1000/50),off:Math.round(tot*18)},
      top:[{k:'tiles',items:[{label:'Total',value:r1(tot)+' t CO₂',sub:'all round trips'},{label:'Per person',value:Math.round(tot*1000/50)+' kg',sub:'on average'},{label:'To offset',value:'$'+Math.round(tot*18),sub:'at about $18 per ton'}]}],
      foot:[['Method','Flight hours × 90 kg CO₂ per hour, both ways']],
      table:{head:['Region','People','Round-trip hours','Tons CO₂'],rows:REGIONS.map(r=>[r,String(HEAD[r]),String(Math.round(sum(CITIES[r].map(([c,k])=>k*CITY_INFO[c][2]*2)))),String(r1(per(r)))])}};}
  if(metric==='poll'){const tot=sum(POLL.map(p=>p[1]));
    return{type:'hbar',unit:' votes',x:POLL.map(p=>p[0]),series:[{name:'Votes',values:POLL.map(p=>p[1])}],
      top:[{k:'progress',items:[{label:'Responses',value:tot,max:50,text:`${tot} of 50 (${Math.round(tot/50*100)}%)`,tone:'ok'}]}],
      foot:[['Leading',`${POLL[0][0]} (${Math.round(POLL[0][1]/tot*100)}%)`],['Closes','in 3 days']],table:{head:['Activity','Votes','Share'],rows:POLL.map(p=>[p[0],String(p[1]),Math.round(p[1]/tot*100)+'%'])}};}
  return{type:'table',table:{head:['—'],rows:[]}};
}
/** What changed between two cuts of the same metric (used to answer follow-ups). */
export function diffViews(metric,fromF,toF){
  if(metric==='attendeeBreakdown'){const n=f=>view(metric,f).table.rows.filter(Array.isArray).length;return[{label:'People shown',from:String(n(fromF)),to:String(n(toF))}]}
  const txt=c=>typeof c==='object'?c.t:c;
  const a=view(metric,fromF).table.rows.filter(Array.isArray),b=view(metric,toF).table.rows.filter(Array.isArray);
  const old=Object.fromEntries(a.map(r=>[txt(r[0]),txt(r[1])]));
  return b.map(r=>({label:txt(r[0]),from:old[txt(r[0])],to:txt(r[1])})).filter(x=>x.from!==undefined&&x.from!==x.to).slice(0,4);
}

/* Board cards. The board starts empty and is built from the conversation. updatedAt is on the simulated clock. */
const T0=Date.UTC(2026,2,25,21,20),at=m=>T0-m*60000; // Wed 25 Mar 2026, 14:20 PT
export const CARDS=[];
export const SAMPLE_CARDS=[ // used by /states only
  {id:'c-flight',trust:'verified',metric:'flightCosts',title:'Flight cost projection',freq:'Daily',updatedAt:at(130),span:2,source:'Travel system'},
  {id:'c-status',trust:'verified',metric:'travelStatus',title:'Travel requests',freq:'Hourly',updatedAt:at(12),span:1,source:'HR system'},
  {id:'c-hotel',trust:'verified',metric:'hotelOptions',title:'Hotel options',freq:'Hourly',updatedAt:at(3000),span:2,source:'Procurement'},
  {id:'c-cater',trust:'verified',metric:'cateringRoi',title:'Catering ROI',freq:'Weekly',updatedAt:at(1500),span:1,source:'Catering system',paused:true},
  {id:'c-ride',trust:'generated',metric:'groundTransport',title:'Ground transportation',freq:'Daily',updatedAt:at(1500),span:2,source:'Vendor portal',failed:true},
];
export const BOARDS=[{name:'Northstar Workshop',tabs:['Overview','Logistics']},{name:'Budget Review',tabs:['Overview']},{name:'Travel Desk',tabs:['Overview']}];
/* how often each source really changes (a pin can't usefully refresh faster than this) */
export const CADENCE={routeMap:'Weekly',arrivals:'Daily',timeZones:'Weekly',agendaWeek:'Weekly',countdown:'Daily',weather:'Daily',restaurants:'Weekly',breakoutGroups:'Weekly',carbon:'Weekly',poll:'Hourly',attendeeByRole:'Daily',travelEstimate:'Daily',officeEvents:'Weekly',dietaryNeeds:'Daily',roomBooking:'Weekly',visaStatus:'Daily',flightCosts:'Daily',attendeeBreakdown:'Hourly',travelStatus:'Hourly',registrationTrend:'Daily',hotelOptions:'Hourly',cateringRoi:'Weekly',groundTransport:'Daily',budgetOverview:'Daily',vendorStatus:'Daily'};
export const TRUST={attendeeByRole:'verified',travelEstimate:'verified',officeEvents:'verified',dietaryNeeds:'verified',roomBooking:'verified',visaStatus:'generated',flightCosts:'verified',attendeeBreakdown:'verified',travelStatus:'verified',registrationTrend:'verified',hotelOptions:'verified',cateringRoi:'verified',groundTransport:'generated',budgetOverview:'verified',vendorStatus:'generated'};
/* the smallest width (in grid columns) at which each kind of component still shows its information */
export const WIDE=['attendeeBreakdown','travelEstimate','routeMap','agendaWeek','arrivals','timeZones','breakoutGroups','countdown','officeEvents','hotelOptions','groundTransport','restaurants','roomBooking'];
export const MIN_SPAN={table:2,bar:1,hbar:1,line:2,kpi:1,status:1};

/* Simulated clock so "2h ago" and "tomorrow" stay consistent. Base: Wed 25 Mar 2026, 14:20 PT. */
export const sim={base:T0,offset:0,now(){return new Date(this.base+this.offset)},advance(ms){this.offset+=ms}};
export const fmtTime=d=>d.toLocaleTimeString('en-GB',{hour:'2-digit',minute:'2-digit',timeZone:'America/Los_Angeles'});
export function rel(min){if(min<2)return'just now';if(min<60)return Math.round(min)+' min ago';if(min<60*24)return Math.round(min/60)+'h ago';return Math.round(min/1440)+' d ago'}
export const SOURCE_LINE=(src,minAgo=0)=>`Source: ${src} · data from ${fmtTime(new Date(sim.now().getTime()-minAgo*60000))} ${TZ}`;

export const ALERTS=[];
export const DECISIONS=[];

/* Personal agents. level: off | suggest | approval. Scope is written in plain language. */
export const AGENTS=[
  {id:'travel',name:'Travel & Expenses',level:'approval',scope:'Reads fares and flight budgets. Can suggest bookings and budget changes, can’t book a flight on its own.',activity:[1,2,1,3,2,4,3,2,3,5,3,2,4,3]},
  {id:'people',name:'People & Locations',level:'suggest',scope:'Reads the team roster and travel requests. Can flag missing requests, can’t email attendees on its own.',activity:[2,1,2,2,3,2,1,3,2,2,3,4,2,3]},
  {id:'lodging',name:'Lodging',level:'approval',scope:'Reads hotel rates and room blocks. Can suggest changes to a block, can’t sign a contract on its own.',activity:[0,1,1,0,2,1,1,2,1,2,2,1,3,2]},
  {id:'catering',name:'Catering',level:'suggest',scope:'Reads meal costs and the satisfaction survey. Can suggest menu changes, can’t place an order.',activity:[0,0,1,0,1,0,1,1,0,1,0,1,1,0]},
  {id:'logistics',name:'Logistics',level:'suggest',scope:'Reads ground transport and vendor confirmations. Can suggest alternatives, can’t book a vehicle on its own.',activity:[1,0,1,1,0,2,1,0,1,2,1,1,2,1]},
];
export const AGENT_OF={routeMap:'travel',arrivals:'logistics',timeZones:'people',agendaWeek:'logistics',countdown:'logistics',weather:'logistics',restaurants:'catering',breakoutGroups:'people',carbon:'travel',poll:'people',attendeeByRole:'people',travelEstimate:'travel',officeEvents:'logistics',dietaryNeeds:'catering',roomBooking:'logistics',visaStatus:'people',flightCosts:'travel',attendeeBreakdown:'people',travelStatus:'people',registrationTrend:'people',hotelOptions:'lodging',cateringRoi:'catering',groundTransport:'logistics',vendorStatus:'logistics',budgetOverview:'travel'};
export const LEVELS=[['off','Off','Does nothing and raises no alerts.'],['suggest','Suggest only','Raises alerts and ideas. Can’t change anything.'],['approval','Act with approval','Prepares changes. Each one waits for your Approve.']];
export const PRESETS={Conservative:{travel:'suggest',people:'suggest',lodging:'suggest',catering:'suggest',logistics:'suggest'},Balanced:{travel:'approval',people:'suggest',lodging:'approval',catering:'suggest',logistics:'suggest'},Permissive:{travel:'approval',people:'approval',lodging:'approval',catering:'approval',logistics:'approval'}};

/* shared with the portfolio showcase */
export {AGENDA,MEALS,DIET,ROLE_COUNTS,NIGHTS,CITY_INFO,hm,tzTxt,money,PLAN,CITIES,ZONES,k1,sum};
