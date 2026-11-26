// Side menu: new chat, the dashboard, the agents (each one opens its own page), and past chats. Collapses to icons.
import {h,icon} from './util.js';
import {state,set,on} from './store.js';
import {levelOf} from './agents.js';
import {newConv,openConv} from './chat.js';

export function mountSide(el){
  const paint=()=>{
    const c=state.side,pendN=state.alerts.filter(a=>a.status==='pending'&&a.impact.hi*1000>=state.threshold&&levelOf(a.agent)!=='off').length,pend=state.alerts.filter(a=>a.status==='pending'&&a.impact.hi*1000>=state.threshold&&levelOf(a.agent)!=='off').length;
    const item=(ic,label,fn,{on:isOn=false,badge=null,cls='',tip=null}={})=>h('button',{class:'nav-item '+cls+(isOn?' on':''),'aria-current':isOn?'page':null,'data-tip':c?(tip||label):null,'aria-label':label,onclick:fn},ic,h('span',{class:'lbl'},label),badge);
    const open=(patch)=>set({split:true,...patch});
    const agentsOn=state.split&&state.view==='agents';
    el.replaceChildren(
      h('div',{class:'brand'},h('span',{class:'mark'}),h('b',{},'Workshop HQ'),h('span',{class:'grow'}),
        h('button',{class:'icon-btn','aria-label':c?'Expand the menu':'Collapse the menu','aria-expanded':String(!c),'data-tip':c?'Expand menu':'Collapse menu',onclick:()=>set({side:!c})},icon('sidebar'))),
      item(icon('plus',16),'New chat',()=>{newConv()},{cls:'new'}),
      h('nav',{class:'nav main-nav','aria-label':'Main'},
        item(icon('board',16),'Dashboard',()=>open({view:'board',agentOpen:null}),{on:state.split&&state.view==='board'}),
        /^\?.*(scene|fresh)/.test(location.search)?null:item(icon('calendar',16),'Next days',()=>open({view:'plan',agentOpen:null}),{on:state.split&&state.view==='plan',badge:pendN?h('span',{class:'badge warn nav-badge'},String(pendN)):null}),
        item(icon('bot',16),'All agents',()=>open({view:'agents',agentOpen:null}),{on:agentsOn&&!state.agentOpen,badge:pend?h('span',{class:'badge warn nav-badge'},String(pend)):null})),
      h('div',{class:'s-grp agents-nav'},'Your agents'),
      h('nav',{class:'nav agents-nav','aria-label':'Agents'},state.agents.map(a=>item(h('span',{class:'a-dot '+a.level,'data-tip':a.level==='off'?'Off':a.level==='approval'?'Act with approval':'Suggest only'}),a.name,()=>open({view:'agents',agentOpen:a.id}),{on:agentsOn&&state.agentOpen===a.id,cls:'sub'}))),
      h('div',{class:'s-grp'},'Chats'),
      h('nav',{class:'nav chat-list','aria-label':'Chats'},state.convs.map(cv=>item(icon('msg',15),cv.title,()=>openConv(cv.id),{on:cv.id===state.active,cls:'sub'}))),
      h('div',{class:'side-bottom'},item(icon(state.theme==='dark'?'sun':'moon',16),state.theme==='dark'?'Light mode':'Dark mode',()=>document.dispatchEvent(new CustomEvent('toggle-theme')))));
  };
  paint();
  on(p=>{if(['side','view','agents','agentOpen','alerts','convs','active','split','threshold','theme'].some(k=>k in p))paint()});
}
