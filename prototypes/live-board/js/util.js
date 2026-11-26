// Tiny DOM helpers + icon set (no framework, no build step).
export const $=(s,r=document)=>r.querySelector(s);
export const $$=(s,r=document)=>[...r.querySelectorAll(s)];

export function h(tag,attrs,...kids){
  const el=document.createElement(tag);
  for(const [k,v] of Object.entries(attrs||{})){
    if(v==null||v===false)continue;
    if(k==='class')el.className=v;
    else if(k==='html')el.innerHTML=v;
    else if(k==='style'&&typeof v==='object')Object.assign(el.style,v);
    else if(k.startsWith('on')&&typeof v==='function')el.addEventListener(k.slice(2).toLowerCase(),v);
    else el.setAttribute(k,v===true?'':v);
  }
  for(const c of kids.flat(Infinity)){if(c==null||c===false)continue;el.append(c.nodeType?c:document.createTextNode(String(c)))}
  return el;
}

const P={
 panel:'M3 5h18v14H3zM15 5v14',plus:'M12 5v14M5 12h14',search:'M11 4a7 7 0 100 14 7 7 0 000-14zM21 21l-4.3-4.3',
 pin:'M12 17v5M8 3h8l-1 6 3 3H6l3-3z',chevd:'M6 9l6 6 6-6',chevr:'M9 6l6 6-6 6',chevl:'M15 6l-6 6 6 6',chevu:'M6 15l6-6 6 6',
 x:'M6 6l12 12M18 6L6 18',check:'M5 12.5l4.5 4.5L19 7',alert:'M12 3l10 18H2L12 3zM12 10v5M12 18h.01',
 clock:'M12 7v5l3 2M21 12a9 9 0 11-18 0 9 9 0 0118 0z',refresh:'M20 11a8 8 0 10-2.3 5.7M20 5v6h-6',
 more:'M5 12h.01M12 12h.01M19 12h.01',at:'M16 12a4 4 0 11-8 0 4 4 0 018 0zM16 8v5a3 3 0 006 0v-1a10 10 0 10-4 8',
 send:'M12 19V5M5 12l7-7 7 7',stop:'M7 7h10v10H7z',spark:'M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z',
 table:'M3 5h18v14H3zM3 10h18M9 5v14',chart:'M4 20V10M10 20V4M16 20v-7M22 20H2',focus:'M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5',
 info:'M12 8h.01M11 12h1v5h1M21 12a9 9 0 11-18 0 9 9 0 0118 0z',download:'M12 4v11M7 11l5 5 5-5M4 20h16',
 up:'M7 10v11H3V10h4zM7 10l4-7c1.5 0 2.5 1 2.5 2.5V9h5.5a2 2 0 012 2.3l-1.2 7a2 2 0 01-2 1.7H7',
 down:'M17 14V3h4v11h-4zM17 14l-4 7c-1.5 0-2.5-1-2.5-2.5V15H5a2 2 0 01-2-2.3l1.2-7A2 2 0 016.2 4H17',
 pause:'M8 5v14M16 5v14',bolt:'M13 3L5 14h6l-1 7 8-11h-6z',filter:'M3 5h18l-7 8v6l-4-2v-4L3 5z',
 msg:'M4 5h16v11H9l-5 4V5z',sun:'M16 12a4 4 0 11-8 0 4 4 0 018 0zM12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4',
 moon:'M21 13A9 9 0 1111 3a7 7 0 0010 10z',bot:'M5 8h14v10H5zM12 8V4M9 13h.01M15 13h.01M3 12v3M21 12v3',
 trend:'M3 17l6-6 4 4 8-8M15 7h6v6',expand:'M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7',shrink:'M14 10l7-7M10 14l-7 7M15 3v6h6M9 21v-6H3',
 layers:'M12 3l9 5-9 5-9-5 9-5zM3 13l9 5 9-5',eyeoff:'M3 3l18 18M10.6 6.1A10 10 0 0122 12a15 15 0 01-3.2 4M6.5 7.6A15 15 0 002 12s4 7 10 7a9 9 0 004-1',
 board:'M3 4h8v8H3zM13 4h8v5h-8zM13 11h8v9h-8zM3 14h8v6H3z',
 clip:'M21 11.5l-8.6 8.6a5.5 5.5 0 01-7.8-7.8l9-9a3.7 3.7 0 015.2 5.2l-9 9a1.8 1.8 0 01-2.6-2.6l8.2-8.2',
 mic:'M12 3a3 3 0 00-3 3v6a3 3 0 006 0V6a3 3 0 00-3-3zM5 11a7 7 0 0014 0M12 18v3',
 file:'M6 3h8l5 5v13H6zM14 3v5h5',sidebar:'M3 4h18v16H3zM9 4v16',
 star:'M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z',door:'M6 21V4a1 1 0 011-1h10a1 1 0 011 1v17M4 21h16M14 12h.01',calendar:'M4 6h16v14H4zM4 10h16M8 3v4M16 3v4',mappin:'M12 21s7-6.2 7-12a7 7 0 10-14 0c0 5.8 7 12 7 12zM12 11.5a2.5 2.5 0 100-5 2.5 2.5 0 000 5z',
 home:'M4 11l8-7 8 7v9H4zM10 20v-5h4v5',
};
export function icon(name,size=16){
  const s=document.createElementNS('http://www.w3.org/2000/svg','svg');
  s.setAttribute('viewBox','0 0 24 24');s.setAttribute('class','ic');s.setAttribute('aria-hidden','true');
  if(size!==16){s.style.width=s.style.height=size+'px'}
  const p=document.createElementNS('http://www.w3.org/2000/svg','path');p.setAttribute('d',P[name]||P.info);s.append(p);return s;
}
/* tiny rich text: **bold**, `- ` bullets, blank line = new paragraph. Input is escaped first. */
export function rich(t=''){
  const inl=s=>s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/\*\*(.+?)\*\*/g,'<strong>$1</strong>');
  let out='',list=false;
  for(const line of String(t).split('\n')){
    if(/^- /.test(line)){if(!list){out+='<ul>';list=true}out+='<li>'+inl(line.slice(2))+'</li>';continue}
    if(list){out+='</ul>';list=false}
    if(line.trim())out+='<p>'+inl(line)+'</p>';
  }
  return out+(list?'</ul>':'');
}
export const uid=(p='id')=>p+'-'+Math.random().toString(36).slice(2,8);

export function toast(msg,actions=[],ms=4200){
  const box=document.getElementById('toasts');if(!box)return;
  const t=h('div',{class:'toast',role:'status'},msg,actions.map(a=>h('button',{onclick:()=>{a.fn();t.remove()}},a.label)));
  box.append(t);setTimeout(()=>t.remove(),ms);return t;
}
/* open a small menu anchored under a button; closes on outside click / Esc */
export function openMenu(anchor,items,{align='left'}={}){
  closeMenus();
  const m=h('div',{class:'menu',role:'menu'},items.map(i=>h('button',{role:'menuitem',onclick:()=>{closeMenus();i.fn()}},i.icon?icon(i.icon):null,i.label)));
  const r=anchor.getBoundingClientRect();document.body.append(m);
  m.style.top=(r.bottom+6)+'px';
  if(align==='right')m.style.right=(innerWidth-r.right)+'px';else m.style.left=r.left+'px';
  const off=e=>{if(!m.contains(e.target)){closeMenus()}};
  setTimeout(()=>document.addEventListener('pointerdown',off,{once:true}),0);
  m.querySelector('button')?.focus();
  m.addEventListener('keydown',e=>{if(e.key==='Escape'){closeMenus();anchor.focus()}});
  return m;
}
export const closeMenus=()=>document.querySelectorAll('body > .menu').forEach(m=>m.remove());

/* anchored popover with outside-click + Esc dismissal. Returns close(). */
export function popover(anchor,el,{width=320}={}){
  el.classList.add('pin-pop');el.style.width=width+'px';document.body.append(el);
  const r=anchor.getBoundingClientRect(),hgt=el.offsetHeight;
  el.style.left=Math.max(12,Math.min(innerWidth-width-12,r.left))+'px';
  el.style.top=Math.max(12,(r.bottom+8+hgt<innerHeight)?r.bottom+8:r.top-hgt-8)+'px';
  const close=()=>{el.remove();document.removeEventListener('pointerdown',off,true);document.removeEventListener('keydown',key,true);anchor.focus?.()};
  const off=e=>{if(!el.contains(e.target)&&!anchor.contains(e.target))close()};
  const key=e=>{if(e.key==='Escape'){e.stopPropagation();close()}};
  document.addEventListener('pointerdown',off,true);document.addEventListener('keydown',key,true);
  return close;
}
