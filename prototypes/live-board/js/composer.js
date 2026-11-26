// Rich composer: a contenteditable field where board cards become inline chips.
// Two ways in: type "@" (autocomplete) or use "Ask about this" on a card. Chips show the type, title and data time,
// can be removed without touching the text around them, and their scope (this message / whole conversation) is explicit.
import {h,icon} from './util.js';
import {state,set} from './store.js';
import {view,fmtTime,sim} from './data.js';

export const TYPE_ICON={line:'trend',bar:'chart',hbar:'chart',table:'table',status:'check',kpi:'spark'};

/* a context reference is "card:<id>" (a pinned card) or "ans:<msgId>" (an answer in the chat) */
export function ctxInfo(ref){
  const [k,id]=ref.split(':');
  if(k==='card'){
    const c=state.cards.find(x=>x.id===id);if(!c)return{title:'Removed card',icon:'info',time:'',gone:true,card:null};
    const live=c.freq==='Hourly'&&!c.paused,time=fmtTime(new Date(c.updatedAt));
    return{title:c.title,icon:TYPE_ICON[view(c.metric).type]||'chart',time,live,card:c.id,
      tip:live?`Live data from ${time} PT. It refreshes every hour; the answer uses the latest.`:`Snapshot of data from ${time} PT. The answer uses this version.`};
  }
  if(k==='alert'){const a=state.alerts.find(x=>x.id===id);if(!a)return{title:'Removed alert',icon:'info',time:'',gone:true,card:null};
    const time=fmtTime(new Date(a.raisedAt));return{title:a.title,icon:'alert',time,live:false,card:a.cardId,tip:`Alert raised at ${time} PT. The answer uses its current numbers.`}}
  for(const cv of state.convs){const m=cv.msgs.find(x=>x.id===id);if(m?.comp){
    const time=fmtTime(new Date(sim.now().getTime()-(m.comp.min||0)*60000));
    return{title:m.comp.title,icon:TYPE_ICON[view(m.comp.metric).type]||'chart',time,live:false,card:null,tip:`Snapshot of data from ${time} PT (answer in this chat).`}}}
  return{title:'Unavailable',icon:'info',time:'',gone:true,card:null};
}
/** A chip. inline=true gives the editor version (non-editable, with its own ×). */
export function chipEl(ref,{inline=false,onRemove=null}={}){
  const i=ctxInfo(ref);
  const el=h('span',{class:'mchip'+(i.gone?' gone':''),'data-ref':ref,'data-card':i.card,'data-tip':i.tip||null,tabindex:inline?null:'0'},
    icon(i.icon,13),h('span',{class:'mt'},i.title),i.time?h('span',{class:'mtime'},i.time):null,
    i.live?h('span',{class:'mlive'},'Live'):h('span',{class:'mlive snap'},'Snapshot'),
    onRemove?h('button',{class:'mx','aria-label':'Remove '+i.title,onclick:e=>{e.preventDefault();e.stopPropagation();onRemove()}},icon('x',11)):null);
  if(inline)el.contentEditable='false';
  return el;
}

export function createComposer({placeholder,onSubmit,getConv}){
  const ed=h('div',{class:'rt',contenteditable:'true',role:'textbox','aria-multiline':'true','aria-label':'Message','aria-autocomplete':'list','data-ph':placeholder,spellcheck:'true'});
  const tags=h('div',{class:'ctx-tags',hidden:true});
  const host=h('div',{class:'mention-host'});
  let menu=null,active=0,items=[];

  /* ---- read the field: plain text + ordered parts (text and chips) ---- */
  function read(){
    const parts=[];let text='';
    const walk=n=>{
      for(const c of n.childNodes){
        if(c.nodeType===3){const v=c.textContent.replace(/ /g,' ');if(v){parts.push({t:'text',v});text+=v}}
        else if(c.classList?.contains('mchip')){const i=ctxInfo(c.dataset.ref);parts.push({t:'chip',ref:c.dataset.ref});text+='@'+i.title}
        else if(c.nodeName==='BR'){parts.push({t:'text',v:'\n'});text+='\n'}
        else walk(c)}
    };
    walk(ed);
    const inline=[...new Set(parts.filter(p=>p.t==='chip').map(p=>p.ref))];
    return{text:text.trim(),parts,refs:inline};
  }
  const empty=()=>{const r=read();return!r.text&&!r.refs.length};
  function clear(){ed.innerHTML='';closeMenu();paintTags()}
  function focus(end=true){ed.focus();if(end){const r=document.createRange();r.selectNodeContents(ed);r.collapse(false);const s=getSelection();s.removeAllRanges();s.addRange(r)}}

  /* ---- chips in the field ---- */
  function insertChip(ref,{replace=null}={}){
    if(replace){const {node,start,end}=replace;const before=node.textContent.slice(0,start),after=node.textContent.slice(end);node.textContent=before;
      const chip=chipEl(ref,{inline:true,onRemove:()=>removeChip(chip)}),sp=document.createTextNode(' '+after);
      node.after(chip);chip.after(sp);const r=document.createRange();r.setStart(sp,1);r.collapse(true);const s=getSelection();s.removeAllRanges();s.addRange(r);}
    else{
      const chip=chipEl(ref,{inline:true,onRemove:()=>removeChip(chip)}),sp=document.createTextNode(' ');
      ed.append(chip,sp);focus();}
    paintTags();
  }
  function removeChip(chip){ // remove only the chip; the words around it stay
    const next=chip.nextSibling;if(next&&next.nodeType===3&&next.textContent.startsWith(' '))next.textContent=next.textContent.slice(1);
    chip.remove();paintTags();focus(false);
  }
  /* ---- the tag row above the field: every context in play, with its scope ---- */
  function paintTags(){
    const conv=getConv(),inline=read().refs,keep=conv.ctx||[];
    const all=[...new Set([...keep,...inline])];
    tags.hidden=!all.length;tags.innerHTML='';
    if(!all.length)return;
    tags.append(h('span',{class:'ctx-label'},'Context'));
    all.forEach(ref=>{
      const inConv=keep.includes(ref);
      tags.append(h('span',{class:'ctx-item'},
        chipEl(ref,{onRemove:()=>{
          if(inConv){conv.ctx=keep.filter(r=>r!==ref);set({convs:state.convs})}
          ed.querySelectorAll(`.mchip[data-ref="${ref}"]`).forEach(c=>removeChip(c));paintTags()}}),
        h('button',{class:'scope'+(inConv?' on':''),'aria-pressed':String(inConv),'data-tip':inConv?'Used in every message of this chat. Click to use it only once.':'Used only for this message. Click to keep it for the whole chat.',
          onclick:()=>{conv.ctx=inConv?keep.filter(r=>r!==ref):[...keep,ref];set({convs:state.convs});paintTags()}},inConv?'Whole chat':'This message')));
    });
  }

  /* ---- @ autocomplete ---- */
  function tokenAtCaret(){
    const s=getSelection();if(!s.rangeCount||!s.isCollapsed)return null;
    const n=s.anchorNode;if(!n||n.nodeType!==3||!ed.contains(n))return null;
    const before=n.textContent.slice(0,s.anchorOffset),m=before.match(/(^|[\s ])@([^\s@]*)$/);
    return m?{node:n,start:before.length-m[2].length-1,end:s.anchorOffset,q:m[2]}:null;
  }
  function closeMenu(){menu?.remove();menu=null;items=[]}
  function openMenu(tok){
    const q=tok.q.toLowerCase();
    items=state.cards.map(c=>({ref:'card:'+c.id,c})).filter(x=>!q||x.c.title.toLowerCase().includes(q));
    active=Math.min(active,Math.max(0,items.length-1));
    menu?.remove();
    menu=h('div',{class:'mention-menu',role:'listbox','aria-label':'Mention a card'},
      h('div',{class:'mm-head'},'Cards on your board'),
      items.length?items.map((x,i)=>{const i2=ctxInfo(x.ref);return h('button',{class:'mm-row'+(i===active?' on':''),role:'option','aria-selected':String(i===active),'data-card':x.c.id,
        onmousedown:e=>{e.preventDefault();pick(tok,x.ref)}},icon(i2.icon,14),h('span',{class:'grow'},i2.title),h('span',{class:'mute'},i2.time))}):h('div',{class:'mm-none'},'No card matches “'+tok.q+'”'),
      h('div',{class:'mm-foot'},h('span',{class:'kbd'},'↑↓'),' move ',h('span',{class:'kbd'},'Enter'),' choose ',h('span',{class:'kbd'},'Esc'),' close'));
    host.append(menu);
  }
  const pick=(tok,ref)=>{closeMenu();insertChip(ref,{replace:tok})};
  function refresh(){const t=tokenAtCaret();if(t&&state.cards.length)openMenu(t);else closeMenu();paintTags()}

  ed.addEventListener('input',()=>{if(!ed.textContent&&!ed.querySelector('.mchip'))ed.innerHTML='';refresh()});
  ed.addEventListener('click',refresh);
  ed.addEventListener('keyup',e=>{if(['ArrowLeft','ArrowRight','Home','End'].includes(e.key))refresh()});
  ed.addEventListener('paste',e=>{e.preventDefault();document.execCommand('insertText',false,e.clipboardData.getData('text/plain'))});
  ed.addEventListener('keydown',e=>{
    if(menu){
      if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();active=(active+(e.key==='ArrowDown'?1:-1)+items.length)%Math.max(1,items.length);const t=tokenAtCaret();if(t)openMenu(t);return}
      if((e.key==='Enter'||e.key==='Tab')&&items.length){e.preventDefault();const t=tokenAtCaret();if(t)pick(t,items[active].ref);return}
      if(e.key==='Escape'){e.preventDefault();e.stopPropagation();closeMenu();return} // closes the list, keeps the text, keeps focus
    }
    if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing){e.preventDefault();onSubmit()}
  });
  ed.addEventListener('blur',()=>setTimeout(closeMenu,120));
  return{ed,tags,host,read,empty,clear,focus,paintTags,insertChip};
}

/* hovering any chip that points at a card outlines that card on the canvas */
const hl=(e,on)=>{const id=e.target.closest?.('[data-card]')?.dataset.card;if(!id)return;document.querySelector(`.card[data-id="${id}"]`)?.classList.toggle('hl',on)};
document.addEventListener('mouseover',e=>hl(e,true));document.addEventListener('mouseout',e=>hl(e,false));
document.addEventListener('focusin',e=>hl(e,true));document.addEventListener('focusout',e=>hl(e,false));
