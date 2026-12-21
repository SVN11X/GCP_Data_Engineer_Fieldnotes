/* Spec-first interactive diagram engine (decision 0010). Renders declarative JSON specs into CSS Grid/Flexbox + ResizeObserver SVG connectors. */
(function(root){
'use strict';
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const ICON_DIR='assets/icons/gcp/';
const states=new Map();
let layingOut=false,mo=null;

function stateOf(id){
 if(!states.has(id))states.set(id,{focusedId:null,stepIndex:-1});
 return states.get(id);
}

function nextState(spec,cur,action){
 const s=cur||{focusedId:null,stepIndex:-1};
 const steps=Array.isArray(spec?.steps)?spec.steps:[];
 if(!action||typeof action!=='object')return s;
 if(action.type==='reset')return {focusedId:null,stepIndex:-1};
 if(action.type==='select'){
  return s.focusedId===action.id&&s.stepIndex===-1?{focusedId:null,stepIndex:-1}:{focusedId:action.id,stepIndex:-1};
 }
 if(action.type==='next'){
  if(!steps.length)return s;
  const idx=s.stepIndex<0?0:(s.stepIndex+1<steps.length?s.stepIndex+1:-1);
  return {focusedId:null,stepIndex:idx};
 }
 if(action.type==='prev'){
  if(!steps.length)return s;
  const idx=s.stepIndex<0?steps.length-1:(s.stepIndex>0?s.stepIndex-1:-1);
  return {focusedId:null,stepIndex:idx};
 }
 return s;
}

function focusSet(spec,state){
 const s=state||{focusedId:null,stepIndex:-1};
 const edges=Array.isArray(spec?.edges)?spec.edges:[];
 const steps=Array.isArray(spec?.steps)?spec.steps:[];
 if(s.stepIndex>=0&&steps[s.stepIndex]){
  const st=steps[s.stepIndex];
  const nodes=new Set(st.focus||[]);
  const eSet=new Set(st.edges||[]);
  return {hasFocus:true,nodes,edges:eSet,caption:st.caption||'',selectedId:st.focus?.[0]||null,stepIndex:s.stepIndex,stepCount:steps.length};
 }
 if(s.focusedId){
  const nodes=new Set([s.focusedId]);
  const eSet=new Set();
  for(const ed of edges){
   if(ed.from===s.focusedId||ed.to===s.focusedId){
    eSet.add(ed.id);
    nodes.add(ed.from);
    nodes.add(ed.to);
   }
  }
  return {hasFocus:true,nodes,edges:eSet,caption:'',selectedId:s.focusedId,stepIndex:-1,stepCount:steps.length};
 }
 return {hasFocus:false,nodes:new Set(),edges:new Set(),caption:'',selectedId:null,stepIndex:-1,stepCount:steps.length};
}

function allNodesOf(spec){
 const list=[];
 if(spec.macro){
  list.push(spec.macro);
  if(spec.macro.inner)list.push(spec.macro.inner);
 }
 for(const n of spec.dataPlane||[])list.push(n);
 for(const n of spec.transversalPlane||[])list.push(n);
 return list.sort((a,b)=>(a.order||0)-(b.order||0));
}

function nodeCard(n,specId,f,nt){
 const isFocus=!f.hasFocus||f.nodes.has(n.id);
 const isSelected=f.selectedId===n.id;
 const cat=n.category||'storage';
 const ic=n.icon||'cloud-storage';
 const attrNT=nt?' data-no-translate':'';
 return `<button type="button" class="de-node de-cat-${esc(cat)} ${isFocus?'is-focus':'is-dim'} ${isSelected?'is-selected':''}" data-action="de-select" data-de-id="${esc(specId)}" data-id="${esc(n.id)}" data-de-node="${esc(n.id)}" aria-pressed="${isSelected}"><span class="de-order">${n.order}</span><span class="de-icon-tile" aria-hidden="true"><img src="${ICON_DIR}${esc(ic)}.svg" width="24" height="24" alt=""></span><span class="de-node-text"><span class="de-node-title"${attrNT}>${esc(n.title)}</span>${n.subtitle?`<span class="de-node-sub"${attrNT}>${esc(n.subtitle)}</span>`:''}</span></button>`;
}

function containerHead(n,specId,f,nt){
 const isFocus=!f.hasFocus||f.nodes.has(n.id);
 const isSelected=f.selectedId===n.id;
 const ic=n.icon||'google-cloud';
 const attrNT=nt?' data-no-translate':'';
 return `<button type="button" class="de-scope-btn ${isFocus?'is-focus':'is-dim'} ${isSelected?'is-selected':''}" data-action="de-select" data-de-id="${esc(specId)}" data-id="${esc(n.id)}" data-de-node="${esc(n.id)}" aria-pressed="${isSelected}"><span class="de-order">${n.order}</span><span class="de-icon-tile de-tile-sm" aria-hidden="true"><img src="${ICON_DIR}${esc(ic)}.svg" width="18" height="18" alt=""></span><span class="de-scope-title"${attrNT}>${esc(n.title)}</span>${n.subtitle?`<span class="de-scope-sub"${attrNT}>${esc(n.subtitle)}</span>`:''}</button>`;
}

function detailHTML(spec,f,allNodes,nt,hasToolbar){
 const attrNT=nt?' data-no-translate':'';
 if(!f.hasFocus){
  return `<div class="de-detail" aria-live="polite"><p class="small muted">${hasToolbar?'Click any node or press Next to step through this flow.':'Click any node to inspect its role in this flow.'}</p></div>`;
 }
 const sel=allNodes.find(n=>n.id===f.selectedId);
 const det=sel&&spec.details?spec.details[sel.id]:null;
 const title=sel?`<strong class="de-det-title">${sel.order}. <span${attrNT}>${esc(sel.title)}</span></strong>`:'';
 const caption=f.caption?`<p class="de-det-step"${attrNT}>${esc(f.caption)}</p>`:'';
 const summary=det?.summary?`<p${attrNT}>${esc(det.summary)}</p>`:'';
 const tip=det?.examTip?`<p class="de-det-tip"><span class="de-tip-label">Exam focus:</span> <span${attrNT}>${esc(det.examTip)}</span></p>`:'';
 const trade=det?.tradeoff?`<p class="de-det-tip"><span class="de-tip-label">Tradeoff:</span> <span${attrNT}>${esc(det.tradeoff)}</span></p>`:'';
 return `<div class="de-detail is-active" aria-live="polite">${title}${caption}${summary}${tip}${trade}</div>`;
}

function isFanOut(spec){
 if(spec.archetype==='decision-tree')return true;
 const dp=spec.dataPlane||[];
 if(dp.length<3)return false;
 const edges=(spec.edges||[]).filter(e=>e.plane!=='control');
 const outCount=new Map();
 for(const e of edges)outCount.set(e.from,(outCount.get(e.from)||0)+1);
 return [...outCount.values()].some(v=>v>=2);
}

function render(spec,opts={}){
 if(!spec)return '';
 const id=spec.id;
 const st=stateOf(id);
 const f=focusSet(spec,st);
 const nt=!!opts.noTranslate||!!spec.noTranslate;
 const allNodes=allNodesOf(spec);
 const dataNodes=spec.dataPlane||[];
 const transNodes=spec.transversalPlane||[];
 const fan=isFanOut(spec);
 const cols=fan?Math.max(2,Math.min(dataNodes.length-1,4)):spec.direction==='ttb'?1:dataNodes.length===5?3:Math.min(Math.max(dataNodes.length,1),4);
 const stepText=f.stepIndex>=0?`Step ${f.stepIndex+1} of ${f.stepCount}`:'Overview';

 let planeBody='';
 if(fan){
  const parent=dataNodes[0],children=dataNodes.slice(1);
  planeBody=`<div class="de-tree-grid" data-de-fan="${spec.archetype==='pipeline'?'ltr':'ttb'}"><div class="de-tree-root">${nodeCard(parent,id,f,nt)}</div><div class="de-tree-branches" style="--de-cols:${Math.min(children.length,4)}">${children.map(n=>nodeCard(n,id,f,nt)).join('')}</div></div>`;
 }else{
  planeBody=`<div class="de-plane-data" data-dir="${esc(spec.direction||'ltr')}" style="--de-cols:${cols}">${dataNodes.map(n=>nodeCard(n,id,f,nt)).join('')}</div>`;
 }

 const transBlock=transNodes.length?`<div class="de-channel" aria-hidden="true"></div><div class="de-plane-band"><span class="de-band-label">Security &amp; control plane</span><div class="de-plane-transversal" style="--de-tcols:${Math.min(transNodes.length,3)}">${transNodes.map(n=>nodeCard(n,id,f,nt)).join('')}</div></div>`:'';

 let coreContent=`<div class="de-plane-tag"><span>Data plane</span></div>${planeBody}${transBlock}`;
 if(spec.macro?.inner){
  const inn=spec.macro.inner;
  coreContent=`<div class="de-inner ${f.selectedId===inn.id?'is-scope-selected':''}">${containerHead(inn,id,f,nt)}${coreContent}</div>`;
 }
 if(spec.macro){
  const mac=spec.macro;
  coreContent=`<div class="de-macro ${f.selectedId===mac.id?'is-scope-selected':''}">${containerHead(mac,id,f,nt)}${coreContent}</div>`;
 }

 const edgesMeta=(spec.edges||[]).map(ed=>`<span class="de-verb ${(!f.hasFocus||f.edges.has(ed.id))?'is-focus':'is-dim'} ${ed.danger?'is-danger':(ed.plane==='control'?'is-control':'')}" data-de-verb="${esc(ed.id)}"${spec.verbNoTranslate?' data-no-translate':''}>${esc(ed.verb)}</span>`).join('');
 const chips=opts.hideChips?'':`<div class="de-chips" role="group" aria-label="Select a diagram element">${allNodes.map(n=>{const active=!f.hasFocus||f.nodes.has(n.id),sel=f.selectedId===n.id;return `<button type="button" class="de-chip de-cat-${esc(n.category||'storage')} ${active?'is-focus':'is-dim'} ${sel?'is-selected':''}" data-action="de-select" data-de-id="${esc(id)}" data-id="${esc(n.id)}" aria-pressed="${sel}"><span class="de-chip-num">${n.order}.</span> <span${nt?' data-no-translate':''}>${esc(n.title)}</span></button>`;}).join('')}</div>`;

 const hasToolbar=!!(f.stepCount&&!opts.hideToolbar);
 const resetBtn=opts.hideReset?'':`<button type="button" class="button small quiet" data-action="de-reset" data-de-id="${esc(id)}" ${!f.hasFocus?'disabled':''}>Reset</button>`;
 const toolbar=hasToolbar?`<div class="de-bar"><div class="de-bar-status"><span class="de-step-badge">${stepText}</span></div><div class="de-bar-actions"><button type="button" class="button small" data-action="de-prev" data-de-id="${esc(id)}">← Previous</button><button type="button" class="button small" data-action="de-next" data-de-id="${esc(id)}">Next →</button>${resetBtn}</div></div>`:'';

 const serializedEdges=esc(JSON.stringify(spec.edges||[]));
 const serializedNodes=esc(JSON.stringify(allNodes.map(n=>({id:n.id,plane:n.plane||'data'}))));
 const detail=opts.hideDetail?'':detailHTML(spec,f,allNodes,nt,hasToolbar);

 return `<section class="de-root" data-de-id="${esc(id)}" data-archetype="${esc(spec.archetype)}" data-direction="${esc(spec.direction)}" data-has-focus="${f.hasFocus}" aria-label="${esc(spec.title)}">${toolbar}${detail}<div class="de-canvas-wrap" data-de-edges="${serializedEdges}" data-de-nodes="${serializedNodes}"><svg class="de-svg" aria-hidden="true"></svg><div class="de-stage">${coreContent}</div><div class="de-verb-layer" aria-hidden="true">${edgesMeta}</div></div>${chips}</section>`;
}

const registry=new Map();
function register(spec,mountFn){registry.set(spec.id,{spec,renderFn:mountFn});}

function rerender(id){
 const host=document.querySelector(`.de-root[data-de-id="${id}"]`);
 const reg=registry.get(id);
 if(!host||!reg)return;
 const tmp=document.createElement('div');
 tmp.innerHTML=reg.renderFn();
 if(tmp.firstElementChild)host.replaceWith(tmp.firstElementChild);
 layoutAll();
}

function onAction(button){
 const a=button.dataset.action,id=button.dataset.deId;
 if(!id||!a?.startsWith('de-'))return false;
 const reg=registry.get(id);
 if(!reg)return false;
 const cur=stateOf(id);
 if(a==='de-select')states.set(id,nextState(reg.spec,cur,{type:'select',id:button.dataset.id}));
 else if(a==='de-next')states.set(id,nextState(reg.spec,cur,{type:'next'}));
 else if(a==='de-prev')states.set(id,nextState(reg.spec,cur,{type:'prev'}));
 else if(a==='de-reset')states.set(id,nextState(reg.spec,cur,{type:'reset'}));
 else return false;
 rerender(id);
 return true;
}

function boxOf(el,wr){
 const r=el.getBoundingClientRect();
 const left=r.left-wr.left,top=r.top-wr.top,w=r.width,h=r.height;
 return {left,top,right:left+w,bottom:top+h,w,h,cx:left+w/2,cy:top+h/2,isScope:el.classList.contains('de-scope-btn')};
}

function routeOne(wrap,svg,ed,boxes,meta,hasFocus,focusedEdges,idx){
 const a=boxes.get(ed.from),b=boxes.get(ed.to);
 if(!a||!b)return '';
 const isFocus=!hasFocus||focusedEdges.has(ed.id);
 const plane=ed.plane||'data',isControl=plane==='control'||ed.style==='dashed';
 const isDanger=!!ed.danger;
 const mid=meta.markerId;
 const marker=isDanger?`${mid}-d`:isControl?`${mid}-c`:`${mid}-p`;
 let d='',lx=0,ly=0;

 const xBlocked=(x,ya,yb)=>{
  const yMin=Math.min(ya,yb)+4,yMax=Math.max(ya,yb)-4;
  for(const [nid,o] of boxes){
   if(o.isScope||nid===ed.from||nid===ed.to)continue;
   if(x>o.left-6&&x<o.right+6&&yMax>o.top-3&&yMin<o.bottom+3)return true;
  }
  return false;
 };

 const railBypass=(preferLeft)=>{
  const useLeft=!!preferLeft;
  const rx=useLeft
   ?Math.max(6,Math.round(meta.minLeft-14-(idx%3)*5))
   :Math.min(Math.round(meta.wrWidth-6),Math.round(meta.maxRight+14+(idx%3)*5));
  const x1=useLeft?Math.round(a.left-2):Math.round(a.right+2);
  const y1=Math.round(a.cy+(idx%2===0?-8:8));
  const enterSide=meta.wrWidth<500;
  if(enterSide){
   const tx=useLeft?Math.round(b.left-5):Math.round(b.right+5);
   const ty=Math.round(b.cy+(idx%2===0?-10:10));
   d=`M${x1},${y1} L${rx},${y1} L${rx},${ty} L${tx},${ty}`;
   lx=useLeft?Math.round(b.left+44):Math.round(b.right-44);
   ly=Math.round(b.top-20);
  }else if(b.top>28){
   const tx=useLeft?Math.round(b.left+Math.min(28,b.w*0.24)):Math.round(b.right-Math.min(28,b.w*0.24));
   const gapY=Math.round(b.top-18);
   d=`M${x1},${y1} L${rx},${y1} L${rx},${gapY} L${tx},${gapY} L${tx},${Math.round(b.top-5)}`;
   lx=useLeft?Math.round(b.left+Math.min(54,b.w*0.32)):Math.round(b.right-Math.min(54,b.w*0.32));
   ly=gapY-10;
  }else{
   const tx=useLeft?Math.round(b.left-5):Math.round(b.right+5);
   const ty=Math.round(b.cy);
   d=`M${x1},${y1} L${rx},${y1} L${rx},${ty} L${tx},${ty}`;
   lx=rx;ly=Math.round((y1+ty)/2);
  }
 };

 const sameRow=Math.abs(a.cy-b.cy)<Math.max(a.h,b.h)*0.55;
 if(!isControl&&sameRow&&a.right+8<b.left){
  const y=Math.round((a.cy+b.cy)/2),x1=Math.round(a.right+2),x2=Math.round(b.left-5);
  d=`M${x1},${y} L${x2},${y}`;lx=(x1+x2)/2;ly=y;
 }else if(!isControl&&sameRow&&a.left>b.right+8){
  const y=Math.round((a.cy+b.cy)/2),x1=Math.round(a.left-2),x2=Math.round(b.right+5);
  d=`M${x1},${y} L${x2},${y}`;lx=(x1+x2)/2;ly=y;
 }else if(!isControl&&a.right+24<b.left){
  const x1=Math.round(a.right+2),y1=Math.round(a.cy),x2=Math.round(b.left-5),y2=Math.round(b.cy);
  const bx=Math.round(x1+(x2-x1)*0.42);
  d=`M${x1},${y1} L${bx},${y1} L${bx},${y2} L${x2},${y2}`;
  lx=Math.round(bx+(x2-bx)*0.52);ly=y2;
 }else if(!isControl&&a.bottom+6<b.top){
  const x1=Math.round(a.cx),y1=Math.round(a.bottom+2),x2=Math.round(b.cx),y2=Math.round(b.top-5);
  if(Math.abs(x1-x2)<8&&!xBlocked(x1,y1,y2)){d=`M${x1},${y1} L${x2},${y2}`;lx=x1;ly=Math.round(y1+(y2-y1)*0.34);}
  else if(xBlocked(x2,y1,y2))railBypass(false);
  else{
   const midY=Math.round(y1+(y2-y1)*0.5);
   d=`M${x1},${y1} L${x1},${midY} L${x2},${midY} L${x2},${y2}`;
   lx=Math.round((x1+x2)/2);ly=midY;
  }
 }else if(isControl&&a.top>=b.bottom+14){
  if(xBlocked(b.cx,b.bottom,a.top)||xBlocked(a.cx,b.bottom,a.top)){
   railBypass(idx%2===1);
  }else{
   const x1=Math.round(a.cx),y1=Math.round(a.top-2),x2=Math.round(b.cx),y2=Math.round(b.bottom+5);
   const gap=y1-y2,lane=(idx%3)*6-6,busY=Math.round(y2+gap*0.58+lane);
   d=`M${x1},${y1} L${x1},${busY} L${x2},${busY} L${x2},${y2}`;
   lx=x2;ly=Math.round((y2+busY)/2);
  }
 }else if(isControl&&b.top>=a.bottom+14){
  if(xBlocked(b.cx,a.bottom,b.top)){
   railBypass(idx%2===1);
  }else{
   const x1=Math.round(a.cx),y1=Math.round(a.bottom+2),x2=Math.round(b.cx),y2=Math.round(b.top-5);
   const gap=y2-y1,lane=(idx%3)*6-6,busY=Math.round(y1+gap*0.44+lane);
   d=`M${x1},${y1} L${x1},${busY} L${x2},${busY} L${x2},${y2}`;
   lx=x2;ly=Math.round((busY+y2)/2);
  }
 }else if(a.right+8<b.left){
  const x1=Math.round(a.right+2),y1=Math.round(a.cy),x2=Math.round(b.left-5),y2=Math.round(b.cy);
  const bx=Math.round(x1+(x2-x1)*0.48);
  d=`M${x1},${y1} L${bx},${y1} L${bx},${y2} L${x2},${y2}`;lx=Math.round((bx+x2)/2);ly=y2;
 }else if(sameRow&&a.left>b.right+8&&(a.left-b.right)<110){
  const y=Math.round((a.cy+b.cy)/2),x1=Math.round(a.left-2),x2=Math.round(b.right+5);
  d=`M${x1},${y} L${x2},${y}`;lx=Math.round((x1+x2)/2);ly=y;
 }else if(!sameRow&&a.top>b.bottom+14&&xBlocked(a.cx,b.bottom,a.top)){
  railBypass(true);
 }else{
  /* Same row or loop back along clean bottom/side rail outside nodes. */
  const x1=Math.round(a.cx),y1=Math.round(a.bottom+2),x2=Math.round(b.cx),y2=Math.round(b.bottom+5);
  const railY=Math.round(Math.max(a.bottom,b.bottom)+20+(idx%2)*14);
  d=`M${x1},${y1} L${x1},${railY} L${x2},${railY} L${x2},${y2}`;
  lx=Math.round((x1+x2)/2);ly=railY;
 }

 const verb=wrap.querySelector(`[data-de-verb="${ed.id}"]`);
 if(verb){
  const vw=Math.max(verb.offsetWidth||56,46),vh=Math.max(verb.offsetHeight||20,18);
  lx=Math.max(Math.round(vw/2+4),Math.min(Math.round(meta.wrWidth-vw/2-4),Math.round(lx)));
  ly=Math.round(ly);
  const placed=meta.placed||(meta.placed=[]);
  for(const p of placed){
   if(Math.abs(lx-p.x)<(vw+p.w)/2+4&&Math.abs(ly-p.y)<(vh+p.h)/2+2){
    const step=Math.round((vh+p.h)/2+4);
    ly=ly+step<b.top-10?p.y+step:p.y-step;
   }
  }
  placed.push({x:lx,y:ly,w:vw,h:vh});
  verb.style.left=lx+'px';
  verb.style.top=ly+'px';
 }
 const cls=`de-edge de-plane-${plane}${isControl?' is-dashed':''}${isDanger?' is-danger':''}${isFocus?' is-focus':' is-dim'}`;
 return `<path class="${cls}" d="${d}" marker-end="url(#${marker})"/>`;
}

function layoutRoot(rootEl){
 const wrap=rootEl.querySelector('.de-canvas-wrap');
 const svg=wrap?.querySelector('.de-svg');
 if(!wrap||!svg)return;
 const wr=wrap.getBoundingClientRect();
 if(!wr.width||!wr.height)return;
 const boxes=new Map();
 for(const el of wrap.querySelectorAll('[data-de-node]'))boxes.set(el.dataset.deNode,boxOf(el,wr));
 const meso=[...boxes.values()].filter(o=>!o.isScope);
 const minLeft=meso.length?Math.min(...meso.map(o=>o.left)):16;
 const maxRight=meso.length?Math.max(...meso.map(o=>o.right)):wr.width-16;
 let edges=[];
 try{edges=JSON.parse(wrap.dataset.deEdges||'[]');}catch{}
 const mid='de-mk-'+String(rootEl.dataset.deId||'x').replace(/[^a-z0-9_-]/gi,'');
 const hasFocus=rootEl.dataset.hasFocus==='true';
 const focusedEdges=new Set();
 if(hasFocus)for(const v of wrap.querySelectorAll('.de-verb.is-focus'))focusedEdges.add(v.dataset.deVerb);
 const defs=`<defs><marker id="${mid}-p" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto"><path d="M0 0 L8 4 L0 8 z" class="de-arrow de-arrow-data"/></marker><marker id="${mid}-c" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto"><path d="M0 0 L8 4 L0 8 z" class="de-arrow de-arrow-control"/></marker><marker id="${mid}-d" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto"><path d="M0 0 L8 4 L0 8 z" class="de-arrow de-arrow-danger"/></marker></defs>`;
 const paths=edges.map((ed,i)=>routeOne(wrap,svg,ed,boxes,{markerId:mid,minLeft,maxRight,wrWidth:wr.width,placed:[]},hasFocus,focusedEdges,i)).join('');
 const sig=Math.round(wr.width)+'x'+Math.round(wr.height)+'|'+paths;
 if(wrap.dataset.deLastSig!==sig){
  svg.setAttribute('viewBox',`0 0 ${Math.round(wr.width)} ${Math.round(wr.height)}`);
  svg.innerHTML=defs+paths;
  wrap.dataset.deLastSig=sig;
 }
}

function layoutAll(){
 if(typeof document==='undefined'||layingOut)return;
 layingOut=true;
 try{
  for(const r of document.querySelectorAll('.de-root'))layoutRoot(r);
 }finally{
  mo?.takeRecords?.();
  layingOut=false;
 }
}

/* Spec adapters converting legacy lesson blocks, architectures, and missions to the unified Spec-First schema. */
const iconFor=t=>root.FieldKnowledge?.gcpIcon?.(t)||root.FieldLessonBlock?.gcpIcon?.(t)||'cloud-storage';
const roleCat=t=>{
 const r=root.FieldKnowledge?.gcpRole?.(t)||root.FieldLessonBlock?.nodeRole?.(t)||'storage';
 return r==='identity'?'security':r;
};
function inferVerb(fromT,toT,edgeIndex,edgeTotal,split){
 const f=fromT.toLowerCase(),t=toT.toLowerCase();
 if(/reject|quarantine|hold|dead-letter|error|inválid|rechaz/.test(t))return 'Routes errors';
 if(/restrict|policy|política|iam|permis/.test(t)||/restrict|policy/.test(f))return 'Restricts';
 if(/reconcil/.test(t))return 'Reconciles';
 if(/valid|quality|assertion|check/.test(t))return 'Validates';
 if(/filter|prun/.test(f)||/filter|select/.test(t))return 'Filters';
 if(/service account|cuenta de servicio|worker|transform|dataflow|spark/.test(t))return 'Feeds';
 if(/dataset|table|tabla|warehouse|sink|curated|output|bigquery/.test(t))return 'Writes';
 if(edgeIndex===0)return 'Ingests';
 if(split&&edgeIndex===edgeTotal-1)return 'Branches';
 return 'Flows to';
}

function cleanTitleSub(lines){
 const raw=(Array.isArray(lines)?lines:[String(lines||'')]).map(s=>String(s).trim()).filter(Boolean);
 const first=(raw[0]||'Step').replace(/^\d+\.\s*/,'');
 const sub=(raw.slice(1).join(' ')||'').replace(/^\((.*)\)$/,'$1').trim();
 const words=sub.split(/\s+/).filter(Boolean);
 return {title:first,subtitle:words.slice(0,5).join(' ')};
}

function fromLessonBlock(lesson){
 const b=lesson?.block;if(!b)return null;
 const d=b.diagram,rawNodes=d.nodes||[],rawEdges=d.edges||[];
 const split=rawEdges.some(x=>rawEdges.filter(y=>y.from===x.from).length>1);
 const nodeMap=new Map(rawNodes.map(n=>[n.id,n]));
 const dataPlane=rawNodes.map((n,i)=>{
  const txt=n.lines.join(' ');
  const {title,subtitle}=cleanTitleSub(n.lines);
  return {id:n.id,order:i+1,icon:iconFor(txt),category:roleCat(txt),title,subtitle:subtitle||undefined};
 });
 const edges=rawEdges.map((ed,i)=>{
  const fTxt=nodeMap.get(ed.from)?.lines.join(' ')||'',tTxt=nodeMap.get(ed.to)?.lines.join(' ')||'';
  const verb=inferVerb(fTxt,tTxt,i,rawEdges.length,split);
  const danger=/dead-letter|reject|quarantine|error/.test(tTxt.toLowerCase());
  return {id:'le'+(i+1),from:ed.from,to:ed.to,plane:danger?'control':'data',style:danger?'dashed':undefined,danger,verb};
 });
 const details={};
 for(const n of dataPlane){
  const orig=nodeMap.get(n.id)?.lines.join(' ')||n.title;
  details[n.id]={summary:orig,examTip:b.keyFact};
 }
 const steps=dataPlane.map((n,i)=>({order:i+1,focus:[n.id,...edges.filter(e=>e.to===n.id).map(e=>e.from)],edges:edges.filter(e=>e.to===n.id||e.from===n.id).slice(0,1).map(e=>e.id),caption:`${n.order}. ${n.title}${n.subtitle?' ('+n.subtitle+')':''}`}));
 const spec={id:'lesson-'+lesson.id,archetype:split?'decision-tree':'pipeline',direction:split?'ttb':'ltr',title:d.title,description:d.description,macro:null,dataPlane,transversalPlane:[],edges,steps,details,noTranslate:!!root.FieldLessonEs?.overlay};
 register(spec,()=>render(spec,{noTranslate:spec.noTranslate,hideChips:true}));
 return spec;
}

const ARCH_ID_ICONS={source:'ms-sensors',transport:'pubsub',process:'dataflow',gate:'workflows',sink:'bigquery',reject:'ms-warning'};
function fromArchitecture(arch,failed){
 const m=root.FieldKnowledge.architectureState(arch,failed);
 const activeSet=new Set(m.edges.map(e=>e.from+'->'+e.to));
 const mainNodes=arch.nodes.filter(n=>n.id!=='reject');
 const rejNode=arch.nodes.find(n=>n.id==='reject');
 const mkNode=(n,ord,isRej)=>{
  const comb=(n.label+' '+n.caption).trim();
  let ic=ARCH_ID_ICONS[n.id]||iconFor(comb);
  if(/spark|dataproc/i.test(comb))ic='dataproc';
  else if(/datastream|cdc/i.test(comb))ic='datastream';
  else if(/sql|database|base de datos/i.test(comb))ic='cloud-sql';
  else if(/cloud storage|bucket/i.test(comb)&&n.id==='source')ic='cloud-storage';
  else if(/analyst|consulta|biglake|externa/i.test(comb)&&n.id==='source')ic='ms-person';
  const words=String(n.caption||'').split(/\s+/).filter(Boolean).slice(0,5).join(' ');
  const rawCat=roleCat(comb);
  const cat=isRej?(failed?'alert':'security'):(rawCat==='security'?(n.id==='process'?'compute':'storage'):rawCat);
  return {id:n.id,order:ord,plane:isRej?'security':'data',icon:ic,category:cat,title:n.label,subtitle:words};
 };
 const dataPlane=mainNodes.map((n,i)=>mkNode(n,i+1,false));
 const transversalPlane=rejNode?[mkNode(rejNode,mainNodes.length+1,true)]:[];
 const activeEdges=(arch.edges||[]).map((ed,i)=>{
  const onPath=activeSet.has(ed.from+'->'+ed.to);
  const isRejEdge=ed.to==='reject';
  const ctrl=isRejEdge||!onPath;
  return {id:'ae'+(i+1),from:ed.from,to:ed.to,plane:ctrl?'control':'data',style:ctrl?'dashed':undefined,danger:!!failed&&isRejEdge,verb:String(ed.label||'Flows').split(/\s+/).slice(0,3).join(' ')};
 });
 const allA=[...dataPlane,...transversalPlane];
 const details={};
 for(const n of arch.nodes)details[n.id]={summary:n.detail,examTip:arch.scope};
 const steps=allA.map((n,i)=>({order:i+1,focus:[n.id],edges:activeEdges.filter(e=>e.to===n.id||e.from===n.id).map(e=>e.id),caption:details[n.id].summary}));
 const spec={id:'arch-'+arch.id+(failed?'-fail':'-ok'),archetype:'pipeline',direction:'ltr',title:arch.title,description:m.outcome,macro:null,dataPlane,transversalPlane,edges:activeEdges,steps,details,noTranslate:true,verbNoTranslate:true};
 if(failed&&!states.has(spec.id)){
  states.set(spec.id,{focusedId:'reject',stepIndex:-1});
 }
 register(spec,()=>render(spec,{noTranslate:true,hideChips:true,hideReset:true}));
 return spec;
}

function fromMission(m,result,protectedOn){
 const labels=m.nodes;
 const icons=m.id==='scan'?['cloud-storage','bigquery','bigquery']:m.id==='quality'?['pubsub','workflows','bigquery']:['pubsub','dataflow','bigquery'];
 const cats=['storage','compute','analytics'];
 const sub1=m.id==='scan'?'300 GB fixed fixture':result.rows.length+' input records';
 const sub2=protectedOn?'Rule enabled':'Rule disabled';
 const sub3=result.result+' '+(m.id==='scan'?'GB scanned':m.id==='duplicates'?'amount units':'published rows');
 const subs=[sub1,sub2,sub3];
 const dataPlane=labels.map((lbl,i)=>({id:'m'+(i+1),order:i+1,icon:icons[i],category:cats[i],title:lbl,subtitle:subs[i]}));
 const edges=[
  {id:'me1',from:'m1',to:'m2',plane:'data',verb:'Reads'},
  {id:'me2',from:'m2',to:'m3',plane:'data',verb:protectedOn?'Filters':'Writes'}
 ];
 const details={m1:{summary:labels[0]+': '+sub1},m2:{summary:m.concept+' ('+sub2+')'},m3:{summary:sub3}};
 const steps=[
  {order:1,focus:['m1','m2'],edges:['me1'],caption:labels[0]+' feeds '+labels[1]+'.'},
  {order:2,focus:['m2','m3'],edges:['me2'],caption:protectedOn?m.takeaway:m.why}
 ];
 const spec={id:'mission-'+m.id,archetype:'pipeline',direction:'ltr',title:m.title,description:m.concept,macro:null,dataPlane,transversalPlane:[],edges,steps,details};
 register(spec,()=>render(spec,{hideChips:true}));
 return spec;
}

let observed=false;
if(typeof document!=='undefined'){
 const scheduleLayout=()=>typeof requestAnimationFrame==='function'?requestAnimationFrame(layoutAll):setTimeout(layoutAll,0);
 if(typeof ResizeObserver!=='undefined'){
  const ro=new ResizeObserver(scheduleLayout);
  const attach=()=>{for(const w of document.querySelectorAll('.de-canvas-wrap'))if(!w.dataset.deObserved){w.dataset.deObserved='1';ro.observe(w);}};
  if(typeof MutationObserver!=='undefined'){
   mo=new MutationObserver(records=>{
    if(layingOut||records.every(r=>r.target?.closest?.('.de-svg,.de-verb-layer')))return;
    attach();
    scheduleLayout();
   });
   mo.observe(document.documentElement,{childList:true,subtree:true,characterData:true});
  }
  observed=true;
 }
 document.addEventListener('toggle',scheduleLayout,true);
 root.addEventListener?.('resize',scheduleLayout);
}
void observed;

root.FieldDiagramEngine={render,register,onAction,nextState,focusSet,layoutAll,fromLessonBlock,fromArchitecture,fromMission,iconFor,roleCat};
})(globalThis);
