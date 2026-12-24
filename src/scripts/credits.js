/* Syncs saved theme and Spanish translation on the static credits page without touching saved progress. */
(function(){
 'use strict';
 const ES_EXTRA={
  'Open-source frontend libraries':'Librerías frontend de código abierto',
  'React and React DOM (Meta Platforms, Inc., MIT License) power the interactive studio UI.':'React y React DOM (Meta Platforms, Inc., licencia MIT) impulsan la interfaz interactiva del estudio.',
  'Vite and Tailwind CSS v4 (MIT License) compile the static bundle deployed to GitHub Pages.':'Vite y Tailwind CSS v4 (licencia MIT) compilan el paquete estático publicado en GitHub Pages.',
  'Motion (MIT License) powers accessible transitions with prefers-reduced-motion support.':'Motion (licencia MIT) impulsa las transiciones accesibles respetando prefers-reduced-motion.',
  'React Flow (@xyflow/react, webkid GmbH, MIT License) renders the interactive architecture canvases.':'React Flow (@xyflow/react, webkid GmbH, licencia MIT) dibuja los lienzos interactivos de arquitectura.',
  'Lucide (lucide-react, ISC License) provides crisp interface icons.':'Lucide (lucide-react, licencia ISC) aporta los íconos limpios de la interfaz.',
  'Plus Jakarta Sans (by The Plus Jakarta Sans Project Authors) and Roboto Mono (by The Roboto Mono Project Authors), under the SIL Open Font License 1.1. Both ship as self-hosted Web Open Font Format 2 files in assets/fonts/.':'Plus Jakarta Sans y Roboto Mono bajo licencia SIL Open Font License 1.1, alojadas localmente en formato WOFF2 dentro de assets/fonts/.',
  'Caveat (by The Caveat Project Authors, SIL Open Font License 1.1) remains archived in assets/fonts/.':'Caveat (licencia SIL Open Font License 1.1) se conserva archivada en assets/fonts/.',
  'Material Symbols Outlined vector icons by Google LLC under the Apache License 2.0, stored in assets/icons/ui/ and assets/icons/gcp/.':'Íconos vectoriales Material Symbols Outlined de Google LLC bajo licencia Apache 2.0, guardados en assets/icons/ui/ y assets/icons/gcp/.',
  'Official 2025/2026 Google Cloud product icons from the Google Cloud Icon Library, stored in assets/icons/gcp/ to identify Google Cloud services in educational diagrams.':'Íconos oficiales 2025/2026 de productos de Google Cloud desde la biblioteca oficial, usados en assets/icons/gcp/ para identificar servicios en diagramas educativos.',
  'This site bundles no third-party scripts or decorative illustrations. Product icons in assets/icons/gcp/ identify Google Cloud services in educational diagrams without implying affiliation with or endorsement by Google LLC.':'Este sitio no incluye scripts de terceros ni ilustraciones decorativas. Los íconos de productos en assets/icons/gcp/ identifican servicios de Google Cloud en diagramas educativos sin implicar afiliación ni respaldo de Google LLC.'
 };
 function applyExtraEs(){
  for(const el of document.querySelectorAll('h2, li, p')){
   const txt=el.textContent.replace(/\s+/g,' ').trim();
   if(ES_EXTRA[txt])el.textContent=ES_EXTRA[txt];
  }
 }
 function applyTheme(){
  let pref='system';
  try{const raw=localStorage.getItem('data-engineer-fieldnotes.v1');if(raw)pref=JSON.parse(raw)?.theme||'system';}catch{}
  document.documentElement.dataset.theme=pref==='system'?(matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light'):pref;
 }
 applyTheme();
 matchMedia('(prefers-color-scheme: dark)').addEventListener('change',applyTheme);
 let lang=null;
 try{lang=localStorage.getItem('data-engineer-fieldnotes.lang.v1');}catch{}
 if(lang!=='es'&&lang!=='en')lang=/^es\b/i.test(navigator.languages?.[0]??navigator.language??'')?'es':'en';
 if(lang==='es'){
  document.documentElement.lang='es';
  const s=document.createElement('script');
  s.src='assets/i18n.js';
  s.onload=()=>{
   if(globalThis.FieldI18n?.start){
    Promise.resolve(globalThis.FieldI18n.start('')).finally(applyExtraEs);
   }else applyExtraEs();
  };
  document.head.append(s);
 }
})();
