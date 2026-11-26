import './scenes.js';
import {h,icon,$,closeMenus} from './util.js';
import {state,set,on} from './store.js';
import {mountBoard} from './board.js';
import {mountSide} from './side.js';
import {mountChat,toggleCollapse,setWidth,W,focusComposer,askAbout,send,applyPhase} from './chat.js';

/* the portfolio case can ask for a theme: ?theme=light|dark, or a postMessage({theme}) from the parent page */
{const q=new URLSearchParams(location.search).get('theme');if(q==='light'||q==='dark')set({theme:q})}
document.documentElement.dataset.theme=state.theme;
addEventListener('message',e=>{const t=e.data&&e.data.theme;if(t==='light'||t==='dark'){set({theme:t});document.documentElement.dataset.theme=t}});
const app=$('#app');

/* theme: a quiet button on the first screens, and in the dashboard header once it exists */
function toggleTheme(){set({theme:state.theme==='dark'?'light':'dark'});document.documentElement.dataset.theme=state.theme}
document.addEventListener('toggle-theme',toggleTheme);

mountBoard($('#canvas'));
mountSide($('#side'));
app.classList.toggle('side-c',!!state.side);on(p=>{if('side' in p)app.classList.toggle('side-c',!!state.side)});
mountChat($('#chat'));
applyPhase();

/* the dashboard and the chat share the room; focus mode hands it all to the dashboard */
function setFocus(on){
  set({focus:on});app.classList.toggle('focus',on);
  let b=$('#exit-focus');
  if(on&&!b){b=h('button',{id:'exit-focus',class:'btn',onclick:()=>setFocus(false)},icon('x'),'Exit focus',h('span',{class:'kbd'},'Esc'));document.body.append(b)}
  if(!on&&b)b.remove();
}
document.addEventListener('focus-toggle',()=>setFocus(!state.focus));
document.addEventListener('open-chat',()=>{if($('#chat').dataset.mode==='rail')setWidth(W.def);focusComposer()});
document.addEventListener('ask',e=>send(e.detail));
document.addEventListener('ask-about',e=>askAbout(String(e.detail).includes(':')?e.detail:'card:'+e.detail));

/* shortcuts: Ctrl/⌘+J toggles the assistant. It never opens by itself. */
document.addEventListener('keydown',e=>{
  if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='j'){e.preventDefault();toggleCollapse()}
  if(e.key==='Escape'){closeMenus();if(state.focus)setFocus(false)}
});

/* hidden state switcher (bottom-left): ready / loading / error / empty */
function demoCorner(){
  const states=['ready','loading','error','empty'];
  const box=h('div',{class:'demo-corner'});
  const btn=h('button',{class:'icon-btn','data-tip':'Demo states','aria-label':'Demo states',onclick:()=>panel.hidden=!panel.hidden},icon('layers'));
  const panel=h('div',{class:'demo-panel',hidden:true},h('b',{},'Demo state'),
    h('div',{class:'seg'},states.map(s=>h('button',{'data-s':s,class:state.demo===s?'on':'',onclick:()=>setDemo(s)},s[0].toUpperCase()+s.slice(1)))),
    h('button',{class:'btn sm',onclick:()=>{try{localStorage.clear()}catch(e){}location.reload()}},'Reset saved state'));
  box.append(panel,btn);document.body.append(box);
  function setDemo(s){set({demo:s});applyPhase();panel.querySelectorAll('[data-s]').forEach(b=>b.classList.toggle('on',b.dataset.s===s))}
  document.addEventListener('demo-set',e=>setDemo(e.detail));
}
demoCorner();

/* local test hook: ?do=ask:text|type:text|click:selector|wait:ms|drag:selector,dx|dump:  (used to take screenshots) */
const ops=new URLSearchParams(location.search).get('do');
if(ops){
  (async()=>{
    for(const op of ops.split('|')){
      const [k,...r]=op.split(':'),v=r.join(':');
      if(k==='wait')await new Promise(r=>setTimeout(r,+v));
      else if(k==='w')setWidth(+v);
      else if(k==='ask')send(v);
      else if(k==='type'){const ed=$('.rt');ed.focus();document.execCommand('insertText',false,v)}
      else if(k==='theme'){set({theme:v});document.documentElement.dataset.theme=v}
      else if(k==='adv'){const [{sim},{runCheck}]=await Promise.all([import('./data.js'),import('./alerts.js')]);sim.advance(17*3600e3+45*60e3);set({view:'board'});runCheck()}
      else if(k==='clicklast')[...document.querySelectorAll(v)].pop()?.click();
      else if(k==='clicktext'){const [sel,t]=v.split('~');[...document.querySelectorAll(sel)].find(e=>e.textContent.trim().startsWith(t))?.click()}
      else if(k==='pinall'){const [{COMPS},{createCard,},{defaultFreq}]=await Promise.all([import('./chat.js'),import('./pin.js'),import('./pin.js')]);const cs=Object.values(COMPS).map(f=>{try{return f().comp}catch(e){return null}}).filter(c=>c&&c.metric);set({cards:cs.map(c=>createCard(c,{freq:defaultFreq(c.metric)})),split:true})}
      else if(k==='toast'){const {toast}=await import('./util.js');toast(v,[{label:'View',fn:()=>{}},{label:'Undo',fn:()=>{}}],900000)}
      else if(k==='send')$('.send').click();
      else if(k==='focus')setFocus(true);
      else if(k==='click')document.querySelector(v)?.click();
      else if(k==='view')set({view:v.split(':')[0],agentOpen:r[1]||null});
      else if(k==='drag'){const [sel,dx,dy=0]=v.split(',');const rh=document.querySelector(sel);const rc=rh.getBoundingClientRect();const x0=rc.right-4,y0=rc.bottom-4;rh.dispatchEvent(new PointerEvent('pointerdown',{clientX:x0,clientY:y0,bubbles:true}));window.dispatchEvent(new PointerEvent('pointermove',{clientX:x0+(+dx),clientY:y0+(+dy)}));window.dispatchEvent(new PointerEvent('pointerup',{clientX:x0+(+dx),clientY:y0+(+dy)}))}
      else if(k==='dump')document.body.dataset.dump=JSON.stringify({cards:state.cards.length,alerts:state.alerts.length,msgs:state.convs.map(c=>c.msgs.length),view:state.view,split:state.split,toast:$('#toasts').textContent,spans:[...document.querySelectorAll('.card')].map(c=>c.dataset.span+'/'+c.dataset.min+'/'+(state.cards.find(x=>x.id===c.dataset.id)?.h||0)),cls:$('#app').className});
    }
  })();
}
if(/[?&]nt\b/.test(location.search))document.head.append(h('style',{},'*{transition:none!important;animation:none!important}'));
