/* Syncs saved theme and Spanish translation on the static credits page without touching saved progress. */
(function(){
 'use strict';
 function applyTheme(){
  let pref='system';
  try{const raw=localStorage.getItem('data-engineer-fieldnotes.v1');if(raw)pref=JSON.parse(raw)?.theme||'system';}catch{}
  document.documentElement.dataset.theme=pref==='system'?(matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light'):pref;
 }
 applyTheme();
 matchMedia('(prefers-color-scheme: dark)').addEventListener('change',applyTheme);
 let lang='en';
 try{lang=localStorage.getItem('data-engineer-fieldnotes.lang.v1')==='es'?'es':'en';}catch{}
 if(lang==='es'){
  document.documentElement.lang='es';
  const s=document.createElement('script');
  s.src='assets/i18n.js';
  s.onload=()=>{globalThis.FieldI18n?.start('');};
  document.head.append(s);
 }
})();
