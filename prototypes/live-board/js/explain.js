// "Why this?" opens from a menu, never in front of the user unasked. It explains the ANSWER:
// the question as understood, how the answer was worked out, the query, sources, filters and assumptions.
import {h,icon,popover,toast} from './util.js';

const HYP={confirmed:['check','ok','Confirmed'],discarded:['x','muted','Discarded'],inconclusive:['info','warn','Inconclusive']};
export function whyPanel(tr,{full=false,onTrace}={}){
  const row=(k,v)=>[h('dt',{},k),h('dd',{},v)];
  const el=h('div',{class:'why'});
  el.append(h('dl',{class:'why-dl'},
    ...row('The question',tr.q),
    ...row('How I got the answer',h('ol',{class:'plain'},tr.how.map(s=>h('li',{},s)))),
    ...row('Sources',tr.src.join(', ')),...row('Filters',tr.filters),
    ...row('Assumptions',tr.assume.length?h('ul',{class:'plain'},tr.assume.map(s=>h('li',{},s))):'None'),
    ...row('How much to rely on it',tr.trustText)));
  if(tr.query)el.append(h('div',{class:'query'},h('div',{class:'query-h'},h('b',{},'Query'),h('button',{class:'btn sm ghost',onclick:()=>{navigator.clipboard?.writeText(tr.query);toast('Query copied')}},icon('download',13),'Copy')),h('pre',{class:'code'},tr.query)));
  el.append(h('div',{class:'why-actions'},h('button',{class:'btn sm ghost','aria-expanded':String(full),onclick:onTrace},icon(full?'chevu':'chevd',13),full?'Hide full trace':'Full trace')));
  if(full)el.append(tracePanel(tr));
  return el;
}
export function tracePanel(tr){
  return h('div',{class:'trace'},
    h('div',{class:'t-h'},'What the agent did'),h('ol',{class:'t-steps'},tr.steps.map(s=>h('li',{},s))),
    tr.hyp.length?[h('div',{class:'t-h'},'What it tested'),h('ul',{class:'t-hyp'},tr.hyp.map(x=>{const [ic,tone,lab]=HYP[x.s];
      return h('li',{class:'hyp '+x.s},h('span',{class:'badge '+tone},icon(ic),lab),h('div',{},h('b',{},x.t),h('span',{class:'mute'},x.e)))}))]:h('p',{class:'mute small'},'No competing explanations were needed for this question.'),
    tr.concl?h('div',{class:'concl'},h('b',{},'Conclusion'),h('p',{},tr.concl),tr.evidence.length?h('ul',{class:'plain'},tr.evidence.map(e=>h('li',{},e))):null):null);
}
