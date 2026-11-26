// Components built for the portfolio case. Each one stands on its own: no assistant text, no update-frequency tag
// (that belongs to a pinned card). They use the same tokens, badges and charts as the prototype.
import {h,icon} from './util.js';
import {badge} from './components.js';
import {ROSTER,REGIONS,HOTELS,AGENDA,MEALS,NIGHTS,CITY_INFO,hm,tzTxt,money,PLAN,flag} from './data.js';

const IMG='../../images/orchestrate/hotels/';
const shell=(title,source,...body)=>h('article',{class:'card sc'+(title==='Attendees'?' at':'')},h('header',{class:'card-head'},h('div',{class:'card-title'},h('b',{},title),h('span',{class:'mute'},source))),...body);
/* a small segmented switch; returns the element and a way to set the value */
const seg=(label,opts,value,on)=>{
  const el=h('div',{class:'sc-seg',role:'group','aria-label':label});
  const paint=v=>[...el.children].forEach(b=>{const o=b.dataset.v===v;b.classList.toggle('on',o);b.setAttribute('aria-pressed',String(o))});
  opts.forEach(([v,t])=>el.append(h('button',{type:'button','data-v':v,onclick:()=>{paint(v);on(v)}},t)));
  paint(value);return el;
};
const star=()=>icon('star',12);

/* ---------- attendees: the component the text can't be. Regions are collapsed groups inside the list ---------- */
export function attendees({pin=true}={}){
  const open=new Set(),counts=Object.fromEntries(REGIONS.map(r=>[r,ROSTER.filter(p=>p.region===r).length]));
  const tbody=h('tbody'),count=h('span',{class:'mute'},`${ROSTER.length} people · ${REGIONS.length} regions`);
  let scroller;
  const pinBtn=h('button',{type:'button',class:'btn sm','aria-pressed':'false',onclick:e=>{const b=e.currentTarget,on=b.getAttribute('aria-pressed')!=='true';b.setAttribute('aria-pressed',String(on));b.classList.toggle('acc',on);b.replaceChildren(icon('pin',13),on?'Pinned':'Pin')}},icon('pin',13),'Pin');
  const paint=()=>{
    const rows=[];
    REGIONS.forEach((r,i)=>{const on=open.has(r),g=ROSTER.filter(p=>p.region===r);
      rows.push(h('tr',{class:'at-group'+(on?' on':'')},h('td',{colspan:'5'},h('button',{type:'button',class:'at-tog','aria-expanded':String(on),onclick:()=>{on?open.delete(r):open.add(r);paint()}},
        icon(on?'chevd':'chevr',14),h('i',{class:'at-dot',style:{background:`var(--c${i+1})`},'aria-hidden':'true'}),h('b',{},r),h('span',{class:'mute'},`${g.length} people`)))));
      if(on)g.forEach(p=>rows.push(h('tr',{class:'at-row'},h('td',{class:'at-name'},p.name),h('td',{},p.role),h('td',{},`${p.city}, ${p.country}`),h('td',{class:'num'},hm(p.flight)),h('td',{class:'num'},tzTxt(p.tz)))));
    });
    tbody.replaceChildren(...rows);
  };
  const el=shell('Attendees','HR system',h('div',{class:'comp-body at-body'},
    scroller=h('div',{class:'at-scroll',tabindex:'0',role:'region','aria-label':'Attendees by region, scrollable'},h('table',{class:'tbl'},h('thead',{},h('tr',{},['Name','Role','Location','Flight','Time zone'].map((t,i)=>h('th',{class:i>2?'num':''},t)))),tbody)),
    h('div',{class:'at-foot'},count,pin?pinBtn:null)));
  paint();return el;
}

/* ---------- hotel options: photos, cards or list, never both ---------- */
export function hotels(){
  let mode='cards';
  const photos=['larkspur','cedar','northgate'],tags=[null,'Best rated','Lowest rate'];
  const stage=h('div',{class:'ho-stage'});
  const paint=()=>{
    stage.dataset.mode=mode;
    stage.replaceChildren(mode==='cards'
      ?h('div',{class:'ho-cards'},HOTELS.map((x,i)=>h('article',{class:'ho-card'},h('img',{src:IMG+photos[i]+'.jpg',alt:`${x.n}, exterior`,loading:'lazy'}),
        h('div',{class:'ho-body'},h('div',{class:'ho-top'},h('b',{},x.n),tags[i]?badge('muted','info',tags[i]):null),
          h('span',{class:'mute ho-sub'},star(),`${x.rating} · ${x.note}`),
          h('dl',{class:'ho-meta'},h('div',{},h('dt',{},'Per night'),h('dd',{},money(x.rate))),h('div',{},h('dt',{},'Total'),h('dd',{},money(x.rate*50*NIGHTS))))))))
      :h('table',{class:'tbl ho-list'},h('thead',{},h('tr',{},['Hotel','Nightly rate','Rating','Total'].map((t,i)=>h('th',{class:i?'num':''},t)))),
        h('tbody',{},HOTELS.map((x,i)=>h('tr',{},h('td',{},h('span',{class:'who'},h('img',{class:'ho-th',src:IMG+photos[i]+'.jpg',alt:''}),h('span',{},x.n,h('span',{class:'sub'},x.note)))),
          h('td',{class:'num'},money(x.rate)),h('td',{class:'num'},x.rating.toFixed(1)),h('td',{class:'num'},money(x.rate*50*NIGHTS)))))));
  };
  const el=shell('Hotel options','Procurement',h('div',{class:'comp-body'},
    h('div',{class:'sc-bar'},seg('View',[['cards','Cards'],['list','List']],mode,v=>{mode=v;paint()}),h('span',{class:'mute'},'50 attendees · 21 nights')),stage));
  paint();return el;
}

/* ---------- weather: three periods, °F or °C ---------- */
const WX=[['Apr 6–10','part',66,47,20],['Apr 13–17','sun',68,49,15],['Apr 20–24','sun',71,50,10]];
const wxIcon=k=>{const s=document.createElementNS('http://www.w3.org/2000/svg','svg');s.setAttribute('viewBox','0 0 32 32');s.setAttribute('class','wx-ic');s.setAttribute('aria-hidden','true');
  s.innerHTML=k==='sun'?'<circle cx="16" cy="16" r="6" fill="currentColor"/><g stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M16 3v4M16 25v4M3 16h4M25 16h4M6.8 6.8l2.8 2.8M22.4 22.4l2.8 2.8M25.2 6.8l-2.8 2.8M9.6 22.4l-2.8 2.8"/></g>'
    :'<circle cx="12" cy="12" r="5" fill="currentColor" opacity=".9"/><path d="M11 25a5 5 0 010-10 7 7 0 0113.5 1.5A4.2 4.2 0 0123 25z" fill="var(--surface)" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>';return s};
export function weather(){
  let u='F';const cv=f=>u==='F'?f:Math.round((f-32)*5/9);
  const row=h('div',{class:'wx-row'});
  const paint=()=>row.replaceChildren(...WX.map(w=>h('div',{class:'tile wx-tile'},wxIcon(w[1]),h('span',{class:'t-l'},w[0]),h('b',{class:'t-v'},`${cv(w[2])}° / ${cv(w[3])}°`),h('span',{class:'t-s mute'},`${w[4]}% chance of rain`))));
  const el=shell('Weather during the workshop','Weather service',h('div',{class:'comp-body'},
    h('div',{class:'sc-bar'},seg('Temperature unit',[['F','°F'],['C','°C']],u,v=>{u=v;paint()}),h('span',{class:'mute'},'Palo Alto · daily high / low')),row,
    h('dl',{class:'foot-rows'},h('div',{},h('dt',{},'Packing tip'),h('dd',{},'Layers: cool mornings, warm afternoons')),h('div',{class:'last'},h('dt',{},'Note'),h('dd',{},'Typical April weather, not a forecast')))));
  paint();return el;
}

/* ---------- agenda: the schedule, and what to do next ---------- */
export function agenda(){
  const act=h('button',{type:'button',class:'btn sm acc'},icon('door',13),'Reserve rooms'),note=h('span',{class:'mute'},'Auditorium, Atrium and Room A for the sessions above');
  let done=false;
  act.onclick=()=>{if(done){done=false;act.className='btn sm acc';act.replaceChildren(icon('door',13),'Reserve rooms');note.textContent='Auditorium, Atrium and Room A for the sessions above';return}
    act.disabled=true;act.replaceChildren(h('span',{class:'spin'}),'Reserving…');
    setTimeout(()=>{act.disabled=false;done=true;act.className='btn sm';act.replaceChildren(icon('check',13),'Rooms reserved · Undo');note.textContent='Confirmed with Facilities. You can undo this.'},900)};
  return shell('Agenda, week one','Events calendar',h('div',{class:'comp-body'},
    h('div',{class:'agenda'},AGENDA.map(d=>h('div',{class:'ag-col'},h('b',{class:'ag-d'},d[0]),d[1].map(s=>h('div',{class:'ag-it '+s[3]},h('span',{class:'ag-t'},s[0]),h('b',{},s[1]),h('span',{class:'mute'},s[2])))))),
    h('div',{class:'sc-next'},h('span',{class:'sc-next__k'},'Next action'),note,act)));
}

/* ---------- arrivals: who lands when ---------- */
const ARR=ROSTER.map((p,i)=>{const long=p.flight>=9||p.region==='APJ',day=long&&i%3?5:6,t=day===5?11+((i*53)%100)/100*10:6+((i*37)%100)/100*9;return{...p,day,min:Math.round(t*12)*5}});
const clock=min=>{const H=Math.floor(min/60),M=min%60,ap=H<12?'AM':'PM';return `${(H%12)||12}:${String(M).padStart(2,'0')} ${ap}`};
export function arrivals(){
  let day=5;
  const list=h('div',{class:'ar-list'}),head=h('span',{class:'mute'});
  const paint=()=>{const rows=ARR.filter(p=>p.day===day).sort((a,b)=>a.min-b.min);
    head.textContent=`${rows.length} arrivals · ${day===5?'Sunday, April 5':'Monday, April 6 (day one)'}`;
    list.replaceChildren(...rows.map(p=>h('div',{class:'ar-row'},h('b',{class:'ar-t'},clock(p.min)),h('span',{class:'ar-n'},p.name),h('span',{class:'mute ar-c'},`from ${p.city}`))))};
  const n5=ARR.filter(p=>p.day===5).length,n6=ARR.length-n5;
  const el=shell('Arrivals','Travel system',h('div',{class:'comp-body'},
    h('div',{class:'sc-bar'},seg('Arrival day',[['5',`Apr 5 · ${n5}`],['6',`Apr 6 · ${n6}`]],'5',v=>{day=+v;paint()}),head),list));
  paint();return el;
}

/* ---------- catering: edit the price, inside what the policy allows ---------- */
const MEAL=[['Breakfast',5,14,10,18],['Lunch',7,25,18,32],['Snacks & beverages',14,3,2,5],['Dinner events',2,42,35,60]]; // name, per person, price, min, max
export function catering(){
  const budget=20000,state=MEAL.map(m=>m[2]);
  const rows=h('div',{class:'ct-rows'}),totalEl=h('b',{class:'ct-total'}),statusEl=h('span',{}),fill=h('i');
  const total=()=>MEAL.reduce((s,m,i)=>s+m[1]*state[i]*50,0);
  const upd=()=>{const t=total();totalEl.textContent=money(t);fill.style.width=Math.min(100,t/budget*100)+'%';const over=t>budget;fill.className=over?'over':'';
    statusEl.replaceChildren(badge(over?'bad':'ok',over?'alert':'check',over?`${money(t-budget)} over the plan`:`${money(budget-t)} under the plan`))};
  MEAL.forEach((m,i)=>{
    const [name,n,,lo,hi]=m,inp=h('input',{type:'number',inputmode:'decimal',min:lo,max:hi,step:'1',value:String(state[i]),'aria-label':`${name}, price per person`,'aria-describedby':'ct-r'+i}),
      msg=h('span',{class:'ct-range mute',id:'ct-r'+i},`Policy: ${money(lo)}–${money(hi)}`),sub=h('span',{class:'mute ct-sub'}),
      line=()=>{sub.textContent=`${n} ${n===1?'meal':'meals'} per person · ${money(n*state[i]*50)}`};
    let timer;
    const check=commit=>{let v=Number(inp.value);const bad=!isFinite(v)||v<lo||v>hi;
      clearTimeout(timer);inp.parentNode&&inp.parentNode.classList.toggle('alert',bad&&!commit);
      if(bad&&!commit)timer=setTimeout(()=>check(true),1100); /* stop typing and it snaps back */
      msg.className='ct-range '+(bad&&!commit?'bad':'mute');
      if(bad){msg.textContent=`Outside the policy. Allowed: ${money(lo)}–${money(hi)}`;if(commit){v=Math.min(hi,Math.max(lo,isFinite(v)?v:state[i]));inp.value=String(v);msg.className='ct-range mute';msg.textContent=`Adjusted to the nearest allowed price (${money(lo)}–${money(hi)})`;state[i]=v}}
      else{msg.textContent=`Policy: ${money(lo)}–${money(hi)}`;state[i]=v}
      line();upd()};
    inp.addEventListener('input',()=>check(false));inp.addEventListener('change',()=>check(true));inp.addEventListener('blur',()=>check(true));
    line();rows.append(h('div',{class:'ct-row'},h('div',{class:'ct-l'},h('b',{},name),sub),h('label',{class:'ct-in'},h('span',{'aria-hidden':'true'},'$'),inp),msg));
  });
  const el=shell('Catering','Catering system',h('div',{class:'comp-body'},rows,
    h('div',{class:'ct-sum'},h('div',{class:'ct-bar','aria-hidden':'true'},fill),h('div',{class:'ct-line'},h('span',{class:'mute'},`Plan ${money(budget)} · 50 attendees`),totalEl,statusEl))));
  upd();return el;
}
