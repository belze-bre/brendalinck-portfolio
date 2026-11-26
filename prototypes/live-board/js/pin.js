// Pinning. The first time, Pin is just an icon: one click and the dashboard opens beside the conversation.
// After that, a split button (main part pins with sensible defaults, arrow opens frequency and notifications).
import {h,icon,uid,toast} from './util.js';
import {state,set,fresh} from './store.js';
import {view,CADENCE,sim,TRUST,WIDE} from './data.js';

export const FREQS=['Hourly','Daily','Weekly','Monthly'];
const TZS=['PT','UTC','ET'];
export const boardOf=()=>'Northstar Workshop',tabOf=()=>'Overview';
export const onBoard=(metric,filter='All')=>state.cards.find(c=>c.metric===metric&&(!c.pinFilter||c.pinFilter===filter));
export const focusCard=id=>setTimeout(()=>document.dispatchEvent(new CustomEvent('focus-card',{detail:id})),60);
const finerBy=(metric,f)=>Math.max(0,FREQS.indexOf(CADENCE[metric])-FREQS.indexOf(f));
const cadenceText=c=>({Hourly:'every hour',Daily:'once a day',Weekly:'once a week',Monthly:'once a month'}[c]);
export function sentence(freq,tz){
  return {Hourly:'Updates every hour, on the hour',Daily:`Updates every day at 08:00 ${tz}`,Weekly:`Updates every Monday at 08:00 ${tz}`,Monthly:`Updates on the 1st of each month at 08:00 ${tz}`}[freq];
}
export const defaultFreq=metric=>FREQS[Math.max(1,FREQS.indexOf(CADENCE[metric]))];

export function unpinCard(id){
  const i=state.cards.findIndex(c=>c.id===id);if(i<0)return;
  const gone=state.cards[i];set({cards:state.cards.filter(c=>c.id!==id)});
  toast(`Unpinned “${gone.title}”`,[{label:'Undo',fn:()=>{const cs=[...state.cards];cs.splice(Math.min(i,cs.length),0,gone);set({cards:cs})}}],6000);
}
export function createCard(comp,d){
  const t=view(comp.metric,comp.filter).type;
  return{id:uid('c'),trust:TRUST[comp.metric]||'verified',metric:comp.metric,title:d.title||comp.title,freq:d.freq,tz:d.tz||'PT',notify:d.notify||null,
    updatedAt:sim.now().getTime(),span:(t==='line'||t==='table'||WIDE.includes(comp.metric))?2:1,source:comp.src,pinFilter:comp.filter!=='All'?comp.filter:undefined};
}
function done(cards,{skipped=0}={}){
  const first=!state.split;
  const ids=cards.map(c=>c.id);ids.forEach(i=>fresh.add(i));
  set({cards:[...state.cards,...cards],split:true});
  const msg=cards.length>1?`Pinned ${cards.length} answers${skipped?` (${skipped} already there)`:''}`:`Pinned · ${cards[0].freq}`;
  if(!first)toast(msg,[{label:'View',fn:()=>focusCard(ids[0])},{label:'Undo',fn:()=>set({cards:state.cards.filter(c=>!ids.includes(c.id))})}],5000);
  else focusCard(ids[0]);
}
export function pinQuick(comp){
  if(onBoard(comp.metric,comp.filter))return false;
  done([createCard(comp,{freq:defaultFreq(comp.metric)})]);return true;
}
export function pinMany(comps){
  const fresh=comps.filter(c=>!onBoard(c.metric,c.filter));
  if(!fresh.length){toast('Those are already on your dashboard.');return}
  done(fresh.map(c=>createCard(c,{freq:defaultFreq(c.metric)})),{skipped:comps.length-fresh.length});
}

/** First use: just the icon. It looks active once the answer is pinned, and clicking it again unpins. */
export function pinIcon(comp,after){
  const ex=onBoard(comp.metric,comp.filter);
  return h('button',{class:'icon-btn pin-icon'+(ex?' on':''),'aria-pressed':String(!!ex),'aria-label':ex?'Pinned to your dashboard. Click to unpin':'Pin to your dashboard','data-tip':ex?'Pinned. Click to unpin':'Pin to dashboard',
    onclick:()=>{if(ex)unpinCard(ex.id);else pinQuick(comp);after?.()}},icon('pin'));
}
/** After the first pin: a split button with frequency and notifications behind the arrow. */
export function splitPin(comp,after){
  if(!state.cards.length)return pinIcon(comp,after);
  const caret=h('button',{class:'caret','aria-haspopup':'dialog','aria-label':'Choose update frequency','data-tip':'Frequency and notifications',onclick:()=>openPopover(caret,comp,after)},icon('chevd',14));
  return h('div',{class:'split'},h('button',{class:'main','aria-label':'Pin to your dashboard with the default frequency',onclick:()=>{if(pinQuick(comp))after?.()}},icon('pin'),'Pin'),caret);
}

/* ------------------------------ popover ------------------------------ */
let open=null;
export function closePopover(){if(open){open.el.remove();document.removeEventListener('pointerdown',open.off,true);document.removeEventListener('keydown',open.key,true);open.anchor.focus?.();open=null}}
function openPopover(anchor,comp,after){
  closePopover();
  const s={title:comp.title,freq:defaultFreq(comp.metric),tz:'PT',notifyOn:false,notifyWhen:'Change over 5%'};
  const fb=freqBlock(comp.metric,s);
  const el=h('div',{class:'pin-pop',role:'dialog','aria-label':'Pin to dashboard'});
  const notifyEl=h('div',{class:'p-notify'}),goBtn=h('button',{class:'btn acc'},icon('pin'),'Pin to dashboard');
  const titleIn=h('input',{class:'input',value:s.title,'aria-label':'Card title',oninput:e=>{s.title=e.target.value;goBtn.disabled=!s.title.trim()}});
  function paintNotify(){
    notifyEl.innerHTML='';
    notifyEl.append(h('div',{class:'p-label'},icon('bolt',13),'Tell me when it changes',h('span',{class:'mute'},'(separate from refreshing)')),
      h('div',{class:'p-nrow'},h('button',{class:'sw'+(s.notifyOn?' on':''),role:'switch','aria-checked':String(s.notifyOn),'aria-label':'Notify me when this changes',onclick:()=>{s.notifyOn=!s.notifyOn;paintNotify()}}),
        h('span',{class:s.notifyOn?'':'mute'},s.notifyOn?'Notify me when':'Off. Data still refreshes on schedule.'),
        s.notifyOn?h('select',{class:'tz','aria-label':'Notify when',onchange:e=>{s.notifyWhen=e.target.value}},['Any change','Change over 5%','Change over 10%'].map(o=>h('option',{selected:o===s.notifyWhen?true:null},o))):null));
  }
  goBtn.onclick=()=>{
    if(onBoard(comp.metric,comp.filter)){toast('This is already on your dashboard.');return}
    closePopover();done([createCard(comp,{title:s.title.trim(),freq:s.freq,tz:s.tz,notify:s.notifyOn?s.notifyWhen:null})]);after?.();
  };
  el.append(h('div',{class:'p-head'},h('b',{},'Pin to dashboard'),h('button',{class:'icon-btn','aria-label':'Close',onclick:closePopover},icon('x'))),
    h('div',{class:'p-sec'},h('label',{class:'p-label'},'Card title'),titleIn),h('div',{class:'p-sec'},fb.el),h('div',{class:'p-sec'},notifyEl),
    h('div',{class:'p-foot'},h('button',{class:'btn ghost',onclick:closePopover},'Cancel'),goBtn));
  paintNotify();document.body.append(el);
  const r=anchor.getBoundingClientRect(),W=340;
  el.style.width=W+'px';el.style.left=Math.max(12,Math.min(innerWidth-W-12,r.right-W))+'px';
  const hgt=el.offsetHeight;el.style.top=Math.max(12,(r.top-hgt-8>12)?r.top-hgt-8:Math.min(r.bottom+8,innerHeight-hgt-12))+'px';
  const off=e=>{if(!el.contains(e.target)&&!anchor.contains(e.target))closePopover()};
  const key=e=>{if(e.key==='Escape'){e.stopPropagation();closePopover()}};
  document.addEventListener('pointerdown',off,true);document.addEventListener('keydown',key,true);
  open={el,off,key,anchor};titleIn.focus();titleIn.select();
}

/** Frequency control shared by the pin popover and the per-card editor. s = {freq,tz}. */
export function freqBlock(metric,s,onChange=()=>{}){
  const el=h('div',{class:'p-freq'});
  const paint=()=>{
    el.innerHTML='';const cad=CADENCE[metric]||'Daily';
    el.append(h('div',{class:'p-label'},icon('refresh',13),'Refresh the data'),
      h('div',{class:'seg wide',role:'radiogroup','aria-label':'Refresh frequency'},FREQS.map(f=>{
        const n=finerBy(metric,f),blocked=n>=2;
        return h('button',{class:(s.freq===f?'on':'')+(n===1?' warn':''),role:'radio','aria-checked':String(s.freq===f),disabled:blocked,'data-tip':blocked?`Source updates ${cadenceText(cad)}`:null,onclick:()=>{s.freq=f;paint();onChange()}},n===1?icon('alert',12):null,f)})),
      h('div',{class:'p-sentence'},icon('clock',13),sentence(s.freq,s.tz),
        h('select',{class:'tz','aria-label':'Time zone',onchange:e=>{s.tz=e.target.value;paint();onChange()}},TZS.map(z=>h('option',{value:z,selected:z===s.tz?true:null},z)))));
    const n=finerBy(metric,s.freq);
    el.append(h('div',{class:'p-source'+(n?' warn':'')},icon(n?'alert':'info',13),
      n?`This source updates ${cadenceText(cad)}. ${s.freq} refreshes would return the same data.`:`This source updates ${cadenceText(cad)}.`,
      n?h('button',{class:'btn sm',onclick:()=>{s.freq=cad;paint();onChange()}},'Use '+cad):null));
    if(FREQS.some(f=>finerBy(metric,f)>=2))el.append(h('div',{class:'p-hint'},'Finer options are turned off because the source can’t deliver them.'));
  };
  paint();return{el,paint};
}
