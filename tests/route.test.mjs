import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {byObjective} from '../src/app/store.js';
const read=f=>JSON.parse(fs.readFileSync(new URL('../'+f,import.meta.url),'utf8'));
const {parts}=read('content/route.json'),lessons=read('content/lessons.json'),boot=read('dist/data/boot-catalog.json');
const order=parts.flatMap(p=>p.lessons);

test('the route lists every lesson exactly once, in both languages',()=>{
 assert.deepEqual([...order].sort(),lessons.map(l=>l.id).sort());
 assert.equal(new Set(parts.map(p=>p.id)).size,parts.length);
 for(const p of parts)for(const f of [p.title,p.goal])assert.ok(f.en&&f.es,p.id);
});
test('the site opens the lessons in route order',()=>{
 assert.deepEqual(boot.lessons.map(l=>l.id),order);
 assert.deepEqual(boot.route,parts);
});
test('storage and BigQuery tables come before pipelines and permissions',()=>{
 const at=id=>order.indexOf(id);
 assert.ok(at('storage-choice')<at('warehouse-model'));
 assert.ok(at('warehouse-model')<at('pipeline-contract'));
 assert.ok(at('pipeline-contract')<at('least-privilege'));
});
test('a view about one domain follows the exam guide and leaves the catalog unchanged',()=>{
 const objectives=byObjective(boot.lessons).map(l=>l.objective);
 assert.deepEqual(objectives,[...objectives].sort());
 assert.deepEqual(boot.lessons.map(l=>l.id),order);
});
test('no lesson idea is presented as optional',()=>{
 assert.doesNotMatch(fs.readFileSync(new URL('../src/app/i18n.js',import.meta.url),'utf8'),/optional|opcional/i);
});
