import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import '../dist/assets/core.js';
import '../dist/assets/lesson-block.js';
import '../dist/assets/i18n.js';
import '../dist/assets/knowledge.js';
import '../dist/assets/study-ui.js';

const L=globalThis.FieldLessonBlock,I=globalThis.FieldI18n;
const read=f=>fs.readFileSync(new URL('../'+f,import.meta.url),'utf8');
const dict=JSON.parse(read('content/i18n-es.json')),c=I.compile(dict);
const lessons=JSON.parse(read('content/lessons.json'));

test('lesson-block split helpers separate visual summary from quick check while keeping combined render',()=>{
 const lp=lessons.find(l=>l.id==='least-privilege');
 const vis=L.renderVisual(lp),chk=L.renderCheck(lp),full=L.render(lp);
 assert.ok(vis.includes('VISUAL SUMMARY')&&vis.includes('<svg')&&vis.includes('key-fact')&&!vis.includes('lb-choice'));
 assert.ok(chk.includes('lb-choice')&&chk.includes('Quick check:')&&!chk.includes('<svg'));
 assert.ok(full.includes('<svg')&&full.includes('lb-choice'));
 assert.equal(L.renderVisual(null),'');
 assert.equal(L.renderCheck(null),'');
});

test('Chapter 1 diagram flows from raw bucket through service account to dataset',()=>{
 const lp=lessons.find(l=>l.id==='least-privilege');
 assert.deepEqual(lp.block.diagram.edges,[{from:'b',to:'sa'},{from:'sa',to:'d'}]);
});

test('renderLearn renders primer, situation, visual, core, check, deep dive and provenance in order',()=>{
 const appSrc=read('src/scripts/app.js');
 const idxPrimer=appSrc.indexOf("U.renderPrimer(!done)");
 const idxBrief=appSrc.indexOf("A.briefingPanel(l)");
 const idxVis=appSrc.indexOf("renderVisual(l)");
 const idxCore=appSrc.indexOf("coreSections.map(sectionHTML)");
 const idxCheck=appSrc.indexOf("renderCheck(l)");
 const idxDeep=appSrc.indexOf("lesson-deep-dive");
 const idxTrap=appSrc.indexOf("Common exam trap");
 const idxProv=appSrc.indexOf("U.evidencePanel(l)");
 assert.ok(idxPrimer>0&&idxPrimer<idxBrief&&idxBrief<idxVis&&idxVis<idxCore&&idxCore<idxCheck&&idxCheck<idxDeep&&idxDeep<idxTrap&&idxTrap<idxProv);
});

test('primer, new lesson chrome and credits strings translate cleanly to Spanish',()=>{
 const dot=' '+String.fromCharCode(183)+' ';
 assert.equal(I.translate('New to Google Cloud? Read the 8 basic building blocks first (3 min)',c),'¿Nuevo en Google Cloud? Lee primero las 8 piezas básicas (3 min)');
 assert.equal(I.translate('VISUAL SUMMARY'+dot+'2 MINUTES',c),'RESUMEN VISUAL'+dot+'2 MINUTOS');
 assert.equal(I.translate('Go deeper for the exam'+dot+'3 advanced topics',c),'Profundiza para el examen'+dot+'3 temas avanzados');
 assert.equal(I.translate('Common exam trap',c),'Trampa común del examen');
 assert.equal(I.translateTitle('Credits'+dot+'Data Engineer Fieldnotes',c),'Créditos'+dot+'Data Engineer Fieldnotes');
});

test('study-ui renderPrimer returns all 8 building blocks',()=>{
 const D={services:[],architectures:[],domains:[],lessons:[],workshops:[],sources:{},glossary:[]};
 const U=globalThis.FieldStudyUI.create({D,e:s=>String(s),refs:()=>'',tag:()=>'',doclink:()=>'',getState:()=>({}),save:()=>{},render:()=>{}});
 const htmlOpen=U.renderPrimer(true),htmlClosed=U.renderPrimer(false);
 assert.match(htmlOpen,/<details class="details primer-card" open>/);
 assert.doesNotMatch(htmlClosed,/<details class="details primer-card" open>/);
 assert.equal((htmlOpen.match(/<article class="primer-item">/g)||[]).length,8);
});
