// SVG charts that redraw to their container width AND height, so text stays the same size at any panel size
// and a card that is dragged taller gets a taller chart.
const COLORS=['var(--c1)','var(--c2)','var(--c3)','var(--c4)','#E879A6','#94A3B8','#60A5FA'];
const ns='http://www.w3.org/2000/svg';

function mount(draw,aria,h=180){
  const el=document.createElement('div');
  el.className='chart';el.setAttribute('role','img');el.setAttribute('aria-label',aria);el.style.minHeight=h+'px';
  const run=()=>{const w=Math.floor(el.clientWidth),hh=Math.max(h,Math.floor(el.clientHeight));if(w>60)el.innerHTML=draw(w,hh)};
  if('ResizeObserver' in window)new ResizeObserver(run).observe(el);
  requestAnimationFrame(run);
  return el;
}
const nice=m=>{const p=Math.pow(10,Math.floor(Math.log10(m)));const n=m/p;return(n<=1?1:n<=2?2:n<=2.5?2.5:n<=5?5:10)*p};
const txt=(x,y,s,a='start',c='var(--faint)',sz=10.5,wt=400)=>`<text x="${x}" y="${y}" fill="${c}" font-size="${sz}" font-weight="${wt}" text-anchor="${a}" font-family="Geist,Inter,system-ui,sans-serif">${s}</text>`;
const clip=(s,n)=>s.length>n?s.slice(0,n-1)+'…':s;

export function line(v,{markers=[],area=false}={}){
  return mount((w,h)=>{
    const m={l:34,r:12,t:10,b:22},iw=w-m.l-m.r,ih=h-m.t-m.b;
    const top=Math.max(...v.series.flatMap(s=>s.values)),lo=v.min??0,max=v.min!=null?Math.ceil(top*1.05/5)*5:nice(top*1.05);
    const X=i=>m.l+i*iw/(v.x.length-1),Y=val=>m.t+ih-((val-lo)/(max-lo))*ih;
    let g='';
    for(let i=0;i<=4;i++){const y=m.t+ih-i*ih/4;g+=`<line x1="${m.l}" x2="${w-m.r}" y1="${y}" y2="${y}" stroke="var(--line)"/>`+txt(m.l-6,y+3.5,(lo+(max-lo)*i/4).toFixed(max<10?1:0),'end')}
    const every=w<420?3:2;v.x.forEach((x,i)=>{if(i%every===0||i===v.x.length-1)g+=txt(X(i),h-6,x,i===v.x.length-1?'end':'middle')});
    v.series.forEach((s,k)=>{
      const d=s.values.map((y,i)=>(i?'L':'M')+X(i).toFixed(1)+' '+Y(y).toFixed(1)).join(' ');
      if(area)g+=`<path d="${d} L${X(s.values.length-1)} ${m.t+ih} L${X(0)} ${m.t+ih}Z" fill="${COLORS[k%4]}" opacity=".13"/>`;
      g+=`<path d="${d}" fill="none" stroke="${COLORS[k%4]}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" ${!area&&k%2?'stroke-dasharray="5 3"':''}/>`;
      const lx=X(s.values.length-1),ly=Y(s.values.at(-1));g+=`<circle cx="${lx}" cy="${ly}" r="3" fill="${COLORS[k%4]}"/>`;
    });
    markers.forEach(mk=>{const x=X(mk.i);g+=`<line x1="${x}" x2="${x}" y1="${m.t}" y2="${m.t+ih}" stroke="var(--ink)" stroke-opacity=".55" stroke-dasharray="3 3"/><path d="M${x} ${m.t-3}l5 5-5 5-5-5z" fill="var(--surface)" stroke="var(--ink)" stroke-width="1.6"/>`});
    return `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${g}</svg>`;
  },(area?'Area':'Line')+' chart: '+v.series.map(s=>s.name).join(', '));
}
export const area=v=>line(v,{area:true});
export function bar(v){
  return mount((w,h)=>{
    const m={l:30,r:8,t:18,b:22},iw=w-m.l-m.r,ih=h-m.t-m.b,vals=v.series[0].values,max=nice(Math.max(...vals)*1.1),bw=Math.min(46,iw/vals.length*.6),step=iw/vals.length;
    let g='';
    for(let i=0;i<=2;i++){const y=m.t+ih-i*ih/2;g+=`<line x1="${m.l}" x2="${w-m.r}" y1="${y}" y2="${y}" stroke="var(--line)"/>`+txt(m.l-6,y+3.5,Math.round(max*i/2),'end')}
    vals.forEach((val,i)=>{const bh=val/max*ih,x=m.l+step*i+(step-bw)/2,y=m.t+ih-bh;
      g+=`<rect x="${x}" y="${y}" width="${bw}" height="${bh}" rx="4" fill="var(--c1)" opacity=".9"/>`+txt(x+bw/2,y-5,(v.prefix||'')+val+v.unit,'middle','var(--ink)',11)+txt(x+bw/2,h-6,clip(v.x[i],12),'middle')});
    return `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${g}</svg>`;
  },'Bar chart: '+v.series[0].name,170);
}
/* two series side by side per category (plan vs forecast) */
export function grouped(v){
  return mount((w,h)=>{
    const m={l:34,r:8,t:26,b:22},iw=w-m.l-m.r,ih=h-m.t-m.b,all=v.series.flatMap(s=>s.values),max=nice(Math.max(...all)*1.1),step=iw/v.x.length,bw=Math.min(24,step*.32);
    let g='';
    for(let i=0;i<=2;i++){const y=m.t+ih-i*ih/2;g+=`<line x1="${m.l}" x2="${w-m.r}" y1="${y}" y2="${y}" stroke="var(--line)"/>`+txt(m.l-6,y+3.5,Math.round(max*i/2),'end')}
    v.x.forEach((lab,i)=>{const cx=m.l+step*i+step/2;
      v.series.forEach((s,k)=>{const val=s.values[i],bh=val/max*ih,x=cx+(k?2:-bw-2),y=m.t+ih-bh;
        g+=`<rect x="${x}" y="${y}" width="${bw}" height="${bh}" rx="3" fill="${k?'var(--c1)':'var(--line2)'}"/>`+(k||step>70?txt(x+bw/2,y-4,Math.round(val),'middle',k?'var(--ink)':'var(--faint)',10):'')});
      g+=txt(cx,h-6,clip(lab,12),'middle')});
    g+=`<rect x="${m.l}" y="4" width="9" height="9" rx="2" fill="var(--line2)"/>`+txt(m.l+14,12,v.series[0].name,'start','var(--mute)',11)+`<rect x="${m.l+80}" y="4" width="9" height="9" rx="2" fill="var(--c1)"/>`+txt(m.l+94,12,v.series[1].name,'start','var(--mute)',11);
    return `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${g}</svg>`;
  },'Grouped bar chart: '+v.series.map(s=>s.name).join(' and '),190);
}
export function hbar(v){
  const rows=v.x.length,rh=34;
  return mount((w,h)=>{
    const vals=v.series[0].values,max=nice(Math.max(...vals)*1.05),lw=Math.min(150,Math.max(96,w*.32)),iw=w-lw-64,step=Math.max(rh,(h-8)/rows);let g='';
    vals.forEach((val,i)=>{const y=i*step+6,bw=val/max*iw;
      g+=txt(0,y+15,clip(v.x[i],22),'start','var(--ink)',12)+`<rect x="${lw}" y="${y+4}" width="${iw}" height="12" rx="6" fill="var(--line)"/><rect x="${lw}" y="${y+4}" width="${bw}" height="12" rx="6" fill="var(--c2)"/>`+txt(lw+iw+8,y+15,(v.prefix||'')+val+v.unit,'start','var(--mute)',11.5)});
    return `<svg width="${w}" height="${Math.max(h,rows*rh+8)}" viewBox="0 0 ${w} ${Math.max(h,rows*rh+8)}">${g}</svg>`;
  },'Horizontal bar chart: '+v.series[0].name,rows*rh+8);
}
export function donut(v){
  const vals=v.series[0].values,tot=vals.reduce((s,x)=>s+x,0);
  return mount((w,h)=>{
    const d=Math.min(h-12,150),r=d/2-12,cx=d/2+6,cy=h/2,C=2*Math.PI*r;let off=0,g='';
    vals.forEach((val,i)=>{const len=val/tot*C;g+=`<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${COLORS[i%7]}" stroke-width="20" stroke-dasharray="${Math.max(0,len-2)} ${C-Math.max(0,len-2)}" stroke-dashoffset="${-off}" transform="rotate(-90 ${cx} ${cy})"/>`;off+=len});
    if(v.center)g+=txt(cx,cy+2,v.center.v,'middle','var(--ink)',v.center.v.length>5?15:21,600)+txt(cx,cy+17,v.center.l,'middle','var(--faint)',10.5);
    const lx=d+30,gap=Math.min(24,(h-8)/vals.length),y0=h/2-gap*vals.length/2+gap/2;
    vals.forEach((val,i)=>{const y=y0+i*gap,vt=(v.prefix||'')+val+(w>=380?(v.unit||''):'')+' · '+Math.round(val/tot*100)+'%';g+=`<rect x="${lx}" y="${y-6}" width="10" height="10" rx="3" fill="${COLORS[i%7]}"/>`+txt(lx+17,y+3.5,clip(v.x[i],Math.max(6,Math.floor((w-lx-17-vt.length*6.2-14)/6.6))),'start','var(--ink)',11.5)+txt(w-8,y+3.5,vt,'end','var(--mute)',11)});
    return `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${g}</svg>`;
  },'Donut chart: '+v.series[0].name,vals.length>6?190:165);
}
export const legend=v=>v.series.length>1?`<div class="legend">${v.series.map((s,k)=>`<span><i style="background:${COLORS[k%4]}"></i>${s.name}${k%2&&v.type==='line'?' (dashed)':''}</span>`).join('')}</div>`:'';

/* one square per person, grouped by category: a unit chart instead of a pie */
export function waffle(v){
  const vals=v.series[0].values,tot=vals.reduce((a,b)=>a+b,0),cols=10;
  return mount((w,h)=>{
    const gap=4,sq=Math.max(10,Math.min(26,Math.floor((w*.46-gap*(cols-1))/cols))),rows=Math.ceil(tot/cols),gh=rows*sq+(rows-1)*gap,y0=Math.max(8,(h-gh)/2);
    let g='',n=0;
    vals.forEach((val,k)=>{for(let j=0;j<val;j++,n++){const x=6+(n%cols)*(sq+gap),y=y0+Math.floor(n/cols)*(sq+gap);
      g+=`<rect class="wf-r" x="${x}" y="${y}" width="${sq}" height="${sq}" rx="4" fill="${COLORS[k%7]}"><title>${v.x[k]}: ${val}</title></rect>`}});
    const lx=6+cols*(sq+gap)+22,lg=Math.min(26,(h-8)/vals.length),ly=h/2-lg*vals.length/2+lg/2;
    vals.forEach((val,k)=>{const y=ly+k*lg;g+=`<rect x="${lx}" y="${y-6}" width="10" height="10" rx="3" fill="${COLORS[k%7]}"/>`+txt(lx+17,y+3.5,clip(v.x[k],w<420?14:22),'start','var(--ink)',12)+txt(w-8,y+3.5,String(val),'end','var(--mute)',12,600)});
    return `<svg class="wf" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${g}</svg>`;
  },'Unit chart, one square per person: '+vals.map((x,i)=>v.x[i]+' '+x).join(', '),230);
}
