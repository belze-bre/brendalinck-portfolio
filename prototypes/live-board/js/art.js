// Small illustrated thumbnails (SVG) so components can show a hotel, a vehicle or a room without real photos.
// They are drawn here on purpose: no external images, nothing to load. Swap for real photos in a real product.
const PAL=[
  {sky:['#f6c9a8','#f0a0a0'],b:['#3d4466','#4f5780','#2e3452'],lit:'#ffe9a8',sun:'#fff3d6'},
  {sky:['#a8d8f0','#d8ecf8'],b:['#5b7a6a','#46665a','#6f8f7f'],lit:'#fff6c9',sun:'#ffffff'},
  {sky:['#c9b8f0','#f0c8e0'],b:['#6a5a8f','#554877','#7d6ca3'],lit:'#ffe1f0',sun:'#fff0f8'},
];
const wins=(x,y,w,h,lit,seed)=>{let g='';const cols=Math.max(2,Math.floor(w/9)),rows=Math.max(2,Math.floor(h/10));
  for(let r=0;r<rows;r++)for(let c=0;c<cols;c++){const on=((r*7+c*3+seed)%5)<2;g+=`<rect x="${x+4+c*(w-8)/cols}" y="${y+5+r*(h-8)/rows}" width="${Math.max(3,(w-8)/cols-3)}" height="${Math.max(3,(h-8)/rows-4)}" rx="1" fill="${on?lit:'rgba(255,255,255,.14)'}"/>`}return g};
function hotel(i){
  const p=PAL[i%3];
  const bs=[[18,34,38,66],[54,18,46,82],[102,40,34,60]];
  return `<defs><linearGradient id="sk${i}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${p.sky[0]}"/><stop offset="1" stop-color="${p.sky[1]}"/></linearGradient></defs>
  <rect width="160" height="100" fill="url(#sk${i})"/><circle cx="${120-i*30}" cy="24" r="11" fill="${p.sun}" opacity=".9"/>
  ${bs.map((b,k)=>`<rect x="${b[0]}" y="${b[1]}" width="${b[2]}" height="${b[3]}" fill="${p.b[k]}"/>${wins(b[0],b[1],b[2],b[3],p.lit,k+i)}`).join('')}
  <rect x="0" y="88" width="160" height="12" fill="rgba(20,20,30,.35)"/><circle cx="12" cy="84" r="8" fill="#3c8f5f"/><circle cx="146" cy="85" r="7" fill="#3c8f5f"/>
  <rect x="68" y="80" width="18" height="20" rx="2" fill="${p.lit}" opacity=".85"/>`;
}
const road=`<rect width="160" height="100" fill="#cfe3f5"/><rect y="64" width="160" height="36" fill="#4a4d57"/><rect y="80" width="160" height="2" fill="#f4f1e6" opacity=".8" stroke-dasharray="12 8"/>`;
const wheels=(a,b,y)=>`<circle cx="${a}" cy="${y}" r="7" fill="#1d1e24"/><circle cx="${a}" cy="${y}" r="3" fill="#9a9aa3"/><circle cx="${b}" cy="${y}" r="7" fill="#1d1e24"/><circle cx="${b}" cy="${y}" r="3" fill="#9a9aa3"/>`;
const vehicle={
  bus:()=>road+`<rect x="14" y="30" width="132" height="42" rx="8" fill="#f0a93b"/><rect x="22" y="38" width="22" height="16" rx="3" fill="#dff1fb"/><rect x="48" y="38" width="22" height="16" rx="3" fill="#dff1fb"/><rect x="74" y="38" width="22" height="16" rx="3" fill="#dff1fb"/><rect x="100" y="38" width="22" height="16" rx="3" fill="#dff1fb"/><rect x="126" y="38" width="14" height="26" rx="3" fill="#dff1fb"/><rect x="14" y="58" width="132" height="4" fill="#c9821c"/>${wheels(40,118,74)}`,
  van:()=>road+`<path d="M30 70V42a8 8 0 018-8h54l22 16 12 6v14z" fill="#6aa8e8"/><path d="M96 38l16 12H92z" fill="#dff1fb"/><rect x="42" y="40" width="40" height="14" rx="3" fill="#dff1fb"/><rect x="30" y="58" width="104" height="4" fill="#4d86c4"/>${wheels(52,112,74)}`,
  shuttle:()=>road+`<rect x="22" y="36" width="116" height="36" rx="10" fill="#7ac79a"/><rect x="32" y="43" width="20" height="14" rx="3" fill="#e5f6ee"/><rect x="56" y="43" width="20" height="14" rx="3" fill="#e5f6ee"/><rect x="80" y="43" width="20" height="14" rx="3" fill="#e5f6ee"/><rect x="108" y="43" width="22" height="22" rx="3" fill="#e5f6ee"/><rect x="22" y="60" width="116" height="3" fill="#4f9f74"/>${wheels(46,114,74)}`,
};
const room=()=>`<rect width="160" height="100" fill="#3a3f5c"/><rect y="70" width="160" height="30" fill="#2a2e46"/><rect x="40" y="16" width="80" height="34" rx="3" fill="#e8ecf8"/><rect x="48" y="24" width="30" height="4" rx="2" fill="#8a93c4"/><rect x="48" y="32" width="50" height="4" rx="2" fill="#b9c0e4"/>${[0,1,2].map(r=>[0,1,2,3,4,5].map(c=>`<rect x="${22+c*22-r*0}" y="${62+r*12}" width="16" height="8" rx="3" fill="${['#6b73a8','#7b84bc','#8b95d0'][r]}"/>`).join('')).join('')}`;
const atrium=()=>`<rect width="160" height="100" fill="#f0e6d8"/><rect y="74" width="160" height="26" fill="#d9c9b2"/>${[0,1,2,3].map(i=>`<path d="M${14+i*38} 74V34a14 14 0 0128 0v40z" fill="#fff8ee" stroke="#d9c9b2"/>`).join('')}<circle cx="30" cy="70" r="9" fill="#5aa874"/><circle cx="130" cy="70" r="9" fill="#5aa874"/>`;
const dinner=i=>{const c=[['#3b2a24','#e9a15b'],['#26323b','#8cc3a6'],['#33273b','#e07a8c']][i%3];
  return `<rect width="160" height="100" fill="${c[0]}"/><rect y="62" width="160" height="38" fill="rgba(255,255,255,.08)"/>${[0,1,2,3].map(k=>`<circle cx="${28+k*35}" cy="74" r="12" fill="#f4efe6"/><circle cx="${28+k*35}" cy="74" r="7" fill="${c[1]}" opacity=".85"/>`).join('')}${[0,1,2].map(k=>`<rect x="${44+k*35}" y="28" width="4" height="22" fill="#f4efe6"/><ellipse cx="${46+k*35}" cy="25" rx="3" ry="5" fill="${c[1]}"/>`).join('')}<circle cx="130" cy="22" r="18" fill="${c[1]}" opacity=".18"/>`};
export function scene(kind){
  let inner;
  if(kind.startsWith('hotel'))inner=hotel(+kind.slice(5)||0);
  else if(vehicle[kind])inner=vehicle[kind]();
  else if(kind.startsWith('dinner'))inner=dinner(+kind.slice(6)||0);
  else if(kind==='atrium')inner=atrium();
  else inner=room();
  return `<svg viewBox="0 0 160 100" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${inner}</svg>`;
}
export function thumb(kind,cls='thumb'){const d=document.createElement('span');d.className=cls;d.innerHTML=scene(kind);return d}
/* initials avatar with a stable colour */
const AV=['#6d5bd0','#2f8fbf','#2f9d78','#c77d1f','#c2527a','#5b7fa8'];
export function avatar(name){const d=document.createElement('span');d.className='av';const n=[...name].reduce((s,c)=>s+c.charCodeAt(0),0);d.style.background=AV[n%AV.length];d.textContent=name.split(/\s+/).map(w=>w[0]).slice(0,2).join('');return d}
