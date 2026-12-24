import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const text=f=>fs.readFileSync(new URL('../'+f,import.meta.url),'utf8');
const src=text('src/app/components/LessonScenes.jsx'),lessons=JSON.parse(text('content/lessons.json'));
const keys=[...src.matchAll(/^  '([\w-]+):sec-(\d+)': \{/gm)].map(m=>[m[1],Number(m[2])]);

test('every comparison in a lesson has its drawing, and so does the star schema',()=>{
 const compared=lessons.flatMap(l=>l.sections.map((s,i)=>/^Think of |\. Think of |^Imagine /.test(s.body)?l.id+':'+(i+1):null)).filter(Boolean);
 assert.deepEqual(keys.map(k=>k.join(':')).sort(),[...compared,'warehouse-model:8'].sort());
});
test('every drawing has a text alternative and as many parts in both languages',()=>{
 const blocks=src.split(/^  '[\w-]+:sec-\d+': \{/m).slice(1);
 for(const b of blocks){
  const [en,es]=b.split('\n    es: {');
  for(const t of [en,es])assert.match(t,/alt: '.{40,}'/);
  const parts=t=>(t.split('parts: [')[1].split('\n      ],')[0].match(/^ {8}\[/gm)||[]).length;
  assert.equal(parts(en),parts(es));assert.ok(parts(en)>=2);
 }
});
test('the images of the drawings exist, are safe and are credited',()=>{
 const used=new Set([...src.matchAll(/<Obj [^>]*?name="(\w+)"/g)].map(m=>m[1]).concat([...src.matchAll(/tool: '(\w+)'/g)].map(m=>m[1])));
 assert.deepEqual([...used].sort(),fs.readdirSync(new URL('../assets/icons/noto/',import.meta.url)).map(f=>f.replace('.svg','')).sort());
 for(const n of used)assert.doesNotMatch(text(`assets/icons/noto/${n}.svg`),/<script\b|\son\w+=/i,n);
 assert.match(text('docs/credits.md'),/Noto Emoji/);assert.match(text('LICENSES/Apache-2.0-Noto-Emoji.txt'),/Apache License/);
});
