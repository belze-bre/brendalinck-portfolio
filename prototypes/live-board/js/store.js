// One small observable store. Only user preferences and the board persist.
import {CARDS,BOARDS,ALERTS,DECISIONS,AGENTS,WS} from './data.js';
export const IS_FLOW=/flow/.test(location.pathname);
const KEY='workshop-live-board.v5'+(IS_FLOW?'.flow':'');
const PERSIST=['chatW','theme','filter','convs','active','cards','boards','board','tab','lastDest','alerts','decisions','threshold','alertFront','agents','view','agentOpen','workshop','split','model','effort','side'];
const defaults={split:false,cards:structuredClone(CARDS),boards:structuredClone(BOARDS),board:'Northstar Workshop',tab:'Overview',lastDest:{board:'Northstar Workshop',tab:'Overview'},
  alerts:structuredClone(ALERTS),decisions:structuredClone(DECISIONS),threshold:2000,alertFront:null,agents:structuredClone(AGENTS),view:'board',agentOpen:null,
  chatW:400,model:'Sonnet 5.5',effort:'Medium',side:false,theme:'dark',filter:'All',convs:[],active:null,focus:false,demo:'ready',unread:false,working:0};
function load(){
  let saved={};try{saved=JSON.parse(localStorage.getItem(KEY)||'{}')}catch(e){}
  const s={...defaults,...saved};
  Object.assign(WS,saved.workshop||{});s.workshop=WS;       // what the assistant has learned about the workshop
  (s.convs||[]).forEach(c=>c.msgs.forEach(m=>{if(m.status==='working'||m.status==='typing'){m.status='stopped';m.text='Stopped. Nothing was changed on your board.'}}));
  return s;
}
export const state=load();
export const fresh=new Set(); // cards that were just pinned: they animate in once
const subs=new Set();
export function set(patch){
  Object.assign(state,patch);
  try{localStorage.setItem(KEY,JSON.stringify(Object.fromEntries(PERSIST.map(k=>[k,state[k]]))))}catch(e){}
  subs.forEach(f=>f(patch));
}
export const on=f=>{subs.add(f);return()=>subs.delete(f)};
