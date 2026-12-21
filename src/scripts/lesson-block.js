/* Lesson block: Google Cloud architecture diagram with official service icons, key fact and quick check. Nothing is scored or saved. */
(function(root){
'use strict';
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
/* Data packets loop without a control (decision 0001, amendment 2). Reduced motion stops them in CSS. */
const FLOW={passMs:2200,packets:2};
const ICON_DIR='assets/icons/gcp/';
function nodeRole(lines){
 const t=(Array.isArray(lines)?lines.join(' '):String(lines||'')).toLowerCase();
 if(/trap|error|fail|malformed|drop|block|den[iy]|reject|alert|riesgo|fallo|rechaz|bloque|inválid/.test(t))return 'alert';
 if(/iam|service account|cuenta de servicio|identity|identidad|principal|role|rol|key|clave|secret|encrypt|cifr|policy|política|audit|permiso|acceso|privilege|privilegio/.test(t))return 'identity';
 if(/bigquery|dataset|table|tabla|warehouse|almacén|sql|view|vista|analytics|analít|metric|métrica|query|consulta|report|limpio|clean|curated|ml|model|modelo|ai|gemini/.test(t))return 'analytics';
 if(/dataflow|worker|spark|beam|transform|limpian|proceso|loader|nocturno|pipeline|canaliz|composer|airflow|workflow|job|trabajo|compute|cluster|function|run/.test(t))return 'compute';
 return 'storage';
}
/* Official Google Cloud icon (assets/icons/gcp/) that best names the service a diagram node describes. */
function gcpIcon(text){
 const t=(Array.isArray(text)?text.join(' '):String(text||'')).toLowerCase();
 if(/pub\/sub|pubsub|publish|subscri|topic|message|mensaj|event|evento|dead-letter|redeliver/.test(t))return 'pubsub';
 if(/dataproc|spark|hadoop/.test(t))return 'dataproc';
 if(/bigtable|sensor lookup|millisecond|milisegundo|keyed path/.test(t))return 'bigtable';
 if(/cloud sql|transaction|transacci|oltp|source database/.test(t))return 'cloud-sql';
 if(/datastream|change capture|captura de cambios|\bcdc\b/.test(t))return 'datastream';
 if(/composer|airflow|\bdag\b|separate tasks|logical input|intervalo/.test(t))return 'cloud-composer';
 if(/dataplex|catalog|lineage|linaje|governance|gobierno|domain team/.test(t))return 'dataplex';
 if(/vertex|\bml\b|model|modelo|feature|training|entrenamiento|accuracy|precision|recall|embed|chunk|fragment|predictor|generat|genera/.test(t))return 'vertex-ai';
 if(/monitor|observab|\bslo\b|backlog|recover|recupera|runbook|diagnos|execution graph|restore|restaura|rehearse|ensaya|hypothesis|hipótesis|query plan/.test(t))return 'cloud-monitoring';
 if(/\biam\b|service account|cuenta de servicio|identity|identidad|principal|\brole\b|\brol\b|policy|política|permission|permiso|privilege|privilegio|\bkey\b|clave|llave|connection|conexión|access|acceso/.test(t))return 'iam';
 if(/\bvpc\b|network|\bred\b|route|ruta|firewall/.test(t))return 'vpc';
 if(/workflow|dataform|assertion/.test(t))return 'workflows';
 if(/dataflow|beam|worker|window|ventana|watermark|drain|transform|dedup|pipeline|canaliz|loader|nocturno|proceso|click/.test(t))return 'dataflow';
 if(/bigquery|biglake|iceberg|dataset|table|tabla|warehouse|almacén|partition|partici|cluster|\bsql\b|view|vista|cache|slot|dry run|grain|reconcil|curated|staging|join|query|consulta/.test(t))return 'bigquery';
 if(/project|proyecto|google cloud/.test(t))return 'google-cloud';
 return 'cloud-storage';
}
/* White rounded tile so the multi-color official icon keeps its contrast in both themes. */
function iconTile(name,x,y,size){
 const pad=Math.round(size*.16),inner=size-pad*2;
 return `<g class="lb-node-icon" aria-hidden="true"><rect class="gcp-tile" x="${x}" y="${y}" width="${size}" height="${size}" rx="${Math.round(size/4.5)}"/><image href="${ICON_DIR}${esc(name)}.svg" x="${x+pad}" y="${y+pad}" width="${inner}" height="${inner}"/></g>`;
}
function layoutDiagram(d){
 const rows=[...new Set(d.nodes.map(n=>n.y))].sort((a,b)=>a-b);
 const per=new Map(rows.map(ry=>[ry,d.nodes.filter(n=>n.y===ry).sort((a,b)=>a.x-b.x)]));
 const maxCols=Math.max(...[...per.values()].map(r=>r.length));
 const vw=maxCols>1?Math.max(420,maxCols*210+(maxCols-1)*20+24):420;
 const placed=new Map();let y=12;
 for(const ry of rows){
  const row=per.get(ry),k=row.length,compact=k>1;
  const w=compact?Math.floor((vw-24-(k-1)*20)/k):380;
  const h=Math.max(...row.map(n=>compact?58+n.lines.length*18:Math.max(64,n.lines.length*19+26)));
  const x0=Math.round((vw-(k*w+(k-1)*20))/2);
  row.forEach((n,i)=>placed.set(n.id,{...n,x:x0+i*(w+20),y,w,h,compact,role:nodeRole(n.lines),icon:gcpIcon(n.lines)}));
  y+=h+68;
 }
 return {vw,vh:y-56,nodes:d.nodes.map(n=>placed.get(n.id))};
}
function flowPlan(reduced){return reduced?{animate:false,infinite:false,control:false}:{animate:true,infinite:true,control:false};}
function card(n){
 const head=`<rect class="lb-card" x="${n.x}" y="${n.y}" width="${n.w}" height="${n.h}" rx="12"/>`;
 if(n.compact){
  const cx=n.x+n.w/2;
  return `<g class="lb-node lb-role-${n.role}">${head}<rect class="lb-accent" x="${n.x+12}" y="${n.y}" width="${n.w-24}" height="5" rx="2.5"/>${iconTile(n.icon,Math.round(cx-19),n.y+12,38)}${n.lines.map((t,i)=>`<text class="${i?'lb-sub':'lb-title'}" x="${cx}" y="${n.y+70+i*18}" text-anchor="middle">${esc(t)}</text>`).join('')}</g>`;
 }
 const first=n.y+n.h/2-(n.lines.length-1)*9.5+5;
 return `<g class="lb-node lb-role-${n.role}">${head}<rect class="lb-accent" x="${n.x}" y="${n.y+12}" width="6" height="${n.h-24}" rx="3"/>${iconTile(n.icon,n.x+18,Math.round(n.y+(n.h-38)/2),38)}${n.lines.map((t,i)=>`<text class="${i?'lb-sub':'lb-title'}" x="${n.x+70}" y="${first+i*19}">${esc(t)}</text>`).join('')}</g>`;
}
function diagram(d,id){
 const layout=layoutDiagram(d),nodes=new Map(layout.nodes.map(n=>[n.id,n])),mark='lb-arrow-'+id;
 const geom=x=>{
  const a=nodes.get(x.from),b=nodes.get(x.to),sameRow=Math.abs(a.y-b.y)<12;
  const x1=sameRow?(a.x<b.x?a.x+a.w:a.x):a.x+a.w/2;
  const y1=sameRow?a.y+a.h/2:(a.y<b.y?a.y+a.h:a.y);
  const x2=sameRow?(a.x<b.x?b.x-4:b.x+b.w+4):b.x+b.w/2;
  const y2=sameRow?b.y+b.h/2:(a.y<b.y?b.y-4:b.y+b.h+4);
  const len=Math.hypot(x2-x1,y2-y1)||1,ux=(x2-x1)/len,uy=(y2-y1)/len;
  const sx=Math.round(x1+ux*6),sy=Math.round(y1+uy*6),ex=x2-ux*14,ey=y2-uy*14;
  return {x1,y1,x2,y2,sx,sy,dx:Math.round(ex-sx),dy:Math.round(ey-sy)};
 };
 const edges=d.edges.map(x=>{const g=geom(x);return `<line class="lb-rail" x1="${g.x1}" y1="${g.y1}" x2="${g.x2}" y2="${g.y2}"/><line class="lb-edge" x1="${g.x1}" y1="${g.y1}" x2="${g.x2}" y2="${g.y2}" marker-end="url(#${mark})"/>`;}).join('');
 const dots=d.edges.map(x=>{const g=geom(x);return [0,1].map(i=>`<circle class="lb-dot${i?' lb-dot-b':''}" r="5" cx="${g.sx}" cy="${g.sy}" style="--dx:${g.dx}px;--dy:${g.dy}px" aria-hidden="true"/>`).join('');}).join('');
 return `<svg class="lb-diagram" data-flow="playing" role="img" aria-labelledby="${mark}-t ${mark}-d" width="${layout.vw}" height="${layout.vh}" viewBox="0 0 ${layout.vw} ${layout.vh}"><title id="${mark}-t">${esc(d.title)}</title><desc id="${mark}-d">${esc(d.description)}</desc><defs><marker id="${mark}" markerWidth="9" markerHeight="9" refX="7" refY="4.5" orient="auto"><path class="lb-head" d="M0,0 L9,4.5 L0,9 z"/></marker></defs>${edges}${layout.nodes.map(card).join('')}${dots}</svg>`;
}
function video(v){
 if(!v)return '';
 const tracks=v.tracks.map(t=>`<track kind="captions" srclang="${esc(t.lang)}" label="${esc(t.label)}" src="${esc(t.src)}">`).join('');
 return `<figure class="lb-video"><video controls preload="none" width="${v.width}" height="${v.height}" poster="${esc(v.poster)}" aria-label="${esc(v.title)}"><source src="${esc(v.src)}" type="video/webm">${tracks}Your browser cannot play this video. ${esc(v.description)}</video><figcaption>${esc(v.title)}. It starts only when you press play and has captions in English and Spanish. ${esc(v.description)}</figcaption></figure>`;
}
function checkHTML(l){
 const c=l.block.check,q='lb-q-'+l.id;
 return `<div class="lb-check" role="group" aria-labelledby="${q}"><p id="${q}" class="lb-question" data-english><strong>Quick check:</strong> ${esc(c.question)}</p><div class="lb-choices">${c.choices.map((x,i)=>`<button type="button" class="lb-choice" data-lb-choice="${i}" data-english>${esc(x.text)}</button>`).join('')}</div><p class="lb-feedback" role="status" aria-live="polite" data-english></p></div>`;
}
function diagramHTML(l){
 const E=root.FieldDiagramEngine;
 return E?E.render(E.fromLessonBlock(l),{noTranslate:!!root.FieldLessonEs?.overlay,hideChips:true}):diagram(l.block.diagram,l.id);
}
function renderVisual(l){
 const b=l&&l.block;if(!b)return '';
 return `<section class="lesson-block lesson-visual" aria-label="Visual summary, ${b.minutes} minutes"><div class="mini-label">VISUAL SUMMARY · ${b.minutes} MINUTES</div>${diagramHTML(l)}${video(b.video)}<p class="lb-fact"><span class="key-fact" data-english>${esc(b.keyFact)}</span></p></section>`;
}
function renderCheck(l){
 const b=l&&l.block;if(!b)return '';
 return `<section class="lesson-block lesson-check-box" aria-label="Quick check">${checkHTML(l)}</section>`;
}
function render(l){
 const b=l&&l.block;if(!b)return '';
 return `<section class="lesson-block" aria-label="Quick lesson, ${b.minutes} minutes"><div class="mini-label">QUICK LESSON · ${b.minutes} MINUTES</div>${diagramHTML(l)}${video(b.video)}<p class="lb-fact"><span class="key-fact" data-english>${esc(b.keyFact)}</span></p>${checkHTML(l)}</section>`;
}
function answer(l,index){
 const x=l&&l.block&&l.block.check.choices[index];
 return x?{correct:x.correct===true,text:(x.correct===true?'Correct. ':'Not quite. ')+x.why}:null;
}
function onClick(ev){
 const btn=ev.target&&ev.target.closest&&ev.target.closest('[data-lb-choice]');if(!btn)return;
 const sec=btn.closest('.lesson-block'),lesson=root.FieldLessonBlock.current;
 const r=lesson&&answer(lesson,Number(btn.dataset.lbChoice));if(!r)return;
 for(const o of sec.querySelectorAll('.lb-choice')){o.classList.remove('right','wrong');o.removeAttribute('aria-pressed');}
 btn.classList.add(r.correct?'right':'wrong');btn.setAttribute('aria-pressed','true');
 const f=sec.querySelector('.lb-feedback');f.textContent=r.text;f.classList.toggle('right',r.correct);f.classList.toggle('wrong',!r.correct);
}
const api={render,renderVisual,renderCheck,diagram,layoutDiagram,nodeRole,gcpIcon,iconTile,answer,flowPlan,FLOW,current:null};
if(typeof document!=='undefined')document.addEventListener('click',onClick);
root.FieldLessonBlock=api;
})(globalThis);
