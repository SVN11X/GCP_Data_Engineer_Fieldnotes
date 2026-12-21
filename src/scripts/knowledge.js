/* Pure search and architecture rules, shared with the behavior tests. */
(function(root){
  'use strict';
  const normalize=value=>String(value??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9/+.-]+/g,' ').trim();
  function search(documents,query,{type='all',domain=0}={}){
    const tokens=[...new Set(normalize(query).split(/\s+/).filter(Boolean))].slice(0,12);
    if(!tokens.length)return [];
    return documents.filter(d=>(type==='all'||d.type===type)&&(!domain||d.domain===Number(domain)))
      .map(d=>{const title=normalize(d.title),text=normalize(d.search+' '+d.summary);return {document:d,score:tokens.every(t=>title.includes(t)||text.includes(t))?tokens.reduce((n,t)=>n+(title===t?30:title.includes(t)?10:1),0)+(tokens.some(t=>title.includes(t))?(d.type==='Service'?5:d.type==='Lesson'?3:0):0):0};})
      .filter(r=>r.score>0).sort((a,b)=>b.score-a.score||a.document.title.localeCompare(b.document.title)).map(r=>r.document);
  }
  function architectureState(architecture,failed=false){
    const edges=architecture.edges.filter(edge=>edge.when==='always'||edge.when===(failed?'failure':'success'));
    return {edges,activeNodes:[...new Set(edges.flatMap(edge=>[edge.from,edge.to]))],outcome:failed?architecture.failure:architecture.success};
  }
  function pendingByDomain(domains,lessons,completed){
    const done=new Set(completed);
    return domains.map(d=>({id:d.id,weight:d.weight,total:lessons.filter(l=>l.domain===d.id).length,pending:lessons.filter(l=>l.domain===d.id&&!done.has(l.id)).map(l=>l.id)}));
  }
  function gcpRole(text){
    const t=String(text||'').toLowerCase();
    if(/trap|error|fail|malformed|drop|block|den[iy]|reject|alert|riesgo|fallo|rechaz|bloque|inválid|quarantine|hold /.test(t))return 'alert';
    if(/iam|service account|cuenta de servicio|identity|identidad|principal|role|rol|key|clave|secret|encrypt|cifr|policy|política|audit|permiso|acceso|privilege|privilegio|connection/.test(t))return 'identity';
    if(/bigquery|biglake|iceberg|dataset|table|tabla|warehouse|almacén|sql|view|vista|analytics|analít|metric|métrica|query|consulta|report|limpio|clean|curated|staging|ml|model|modelo|ai|gemini|feature|embed|rag/.test(t))return 'analytics';
    if(/dataflow|worker|spark|dataproc|beam|transform|limpian|proceso|loader|nocturno|pipeline|canaliz|composer|airflow|workflow|dataform|job|trabajo|compute|cluster|function|run|datastream|cdc/.test(t))return 'compute';
    return 'storage';
  }
  function gcpIcon(text){
    const t=String(text||'').toLowerCase();
    if(/pub\/sub|pubsub|publish|subscrib|topic|message|mensaj|event producer|dead-letter|order source|retri.*purchase|deliver/.test(t))return 'pubsub';
    if(/dataproc|spark|hadoop/.test(t))return 'dataproc';
    if(/bigtable|sensor lookup|millisecond|keyed path/.test(t))return 'bigtable';
    if(/cloud sql|transaction|oltp|source database/.test(t))return 'cloud-sql';
    if(/datastream|change capture|cdc/.test(t))return 'datastream';
    if(/dataform|assertion|quality gate|workflow|validation/.test(t))return 'workflows';
    if(/composer|airflow|dag|separate tasks|logical.*interval/.test(t))return 'cloud-composer';
    if(/dataplex|catalog|lineage|governance|domain team/.test(t))return 'dataplex';
    if(/vertex|ml|model|feature|training data|accuracy|precision|embed|rag|chunk|predictor|generat/.test(t))return 'vertex-ai';
    if(/monitor|observability|slo|backlog|recovery|rpo|runbook|diagnosis|execution graph|restore|rehearse|measure/.test(t))return 'cloud-monitoring';
    if(/\biam\b|service account|cuenta de servicio|principal|\brole\b|\brol\b|policy|política|permission|permiso|privilege|privilegio|\bkey\b|clave|llave|connection identity|access decision|access denied|authorized|quarantine/.test(t))return 'iam';
    if(/\bvpc\b|network|\bred\b|route|ruta|firewall/.test(t))return 'vpc';
    if(/dataflow|beam|worker|window|ventana|watermark|drain|transform|dedup|pipeline|canaliz|loader|nocturno|click made/.test(t))return 'dataflow';
    if(/bigquery|biglake|iceberg|dataset|table|tabla|warehouse|almacén|partition|cluster|\bsql\b|view|vista|cache|slot|dry run|grain|reconcil|curated|staging/.test(t))return 'bigquery';
    if(/project|proyecto|google cloud/.test(t))return 'google-cloud';
    return 'cloud-storage';
  }
  root.FieldKnowledge={normalize,search,architectureState,pendingByDomain,gcpRole,gcpIcon};
})(globalThis);
