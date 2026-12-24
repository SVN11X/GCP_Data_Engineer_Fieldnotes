import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {loadLang,LANG_KEY} from '../src/app/store.js';

const creditsSource=fs.readFileSync(new URL('../src/scripts/credits.js',import.meta.url),'utf8');

function withBrowser({saved,languages,blocked=false},run){
 const names=['localStorage','navigator'];
 const before=names.map(n=>Object.getOwnPropertyDescriptor(globalThis,n));
 const storage={getItem:k=>{if(blocked)throw new Error('blocked');return k===LANG_KEY?saved??null:null;}};
 const values=[storage,{languages,language:languages?.[0]}];
 names.forEach((n,i)=>Object.defineProperty(globalThis,n,{value:values[i],configurable:true,writable:true}));
 try{return run(...values);}
 finally{names.forEach((n,i)=>before[i]?Object.defineProperty(globalThis,n,before[i]):delete globalThis[n]);}
}

function creditsLang(localStorage,navigator){
 const documentElement={lang:'en',dataset:{}};
 const document={documentElement,createElement:()=>({}),head:{append(){},appendChild(){}},body:{append(){},appendChild(){}},querySelectorAll:()=>[],querySelector:()=>null,getElementById:()=>null,addEventListener(){}};
 const matchMedia=()=>({matches:false,addEventListener(){}});
 vm.runInNewContext(creditsSource,{localStorage,navigator,document,matchMedia});
 return documentElement.lang;
}

const cases=[
 ['a first visit with a Spanish browser opens in Spanish',{languages:['es-CL','en']},'es'],
 ['plain es counts as Spanish',{languages:['es']},'es'],
 ['a first visit with an English browser opens in English',{languages:['en-US','es']},'en'],
 ['another language opens in English',{languages:['fr-FR']},'en'],
 ['a code that only starts with the same letters is not Spanish',{languages:['est']},'en'],
 ['a saved English choice wins over a Spanish browser',{saved:'en',languages:['es-CL']},'en'],
 ['a saved Spanish choice wins over an English browser',{saved:'es',languages:['en-US']},'es'],
 ['a damaged saved value falls back to the browser',{saved:'xx',languages:['es-MX']},'es'],
 ['blocked storage falls back to the browser',{blocked:true,languages:['es-CL']},'es'],
 ['a browser that reports no language opens in English',{languages:undefined},'en'],
];
for(const [name,browser,expected] of cases)test(name,()=>withBrowser(browser,(storage,navigator)=>{
 assert.equal(loadLang(),expected);
 assert.equal(creditsLang(storage,navigator),expected,'the credits page follows the same rule');
}));
