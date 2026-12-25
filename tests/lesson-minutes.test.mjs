import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {lessonMinutes,WORDS_PER_MINUTE,EXERCISE_MINUTES} from '../scripts/lesson-minutes.mjs';
const lessons=JSON.parse(fs.readFileSync(new URL('../content/lessons.json',import.meta.url),'utf8'));

test('the minutes of a lesson grow with its text',()=>{
 const l=n=>({title:'',lead:'',trap:'',exercise:{},sections:[{title:'',body:'word '.repeat(n)}]});
 assert.equal(lessonMinutes(l(WORDS_PER_MINUTE)),1+EXERCISE_MINUTES);
 assert.equal(lessonMinutes(l(WORDS_PER_MINUTE+1)),2+EXERCISE_MINUTES);
});
test('every lesson shows the minutes that its text needs',()=>{
 for(const l of lessons)assert.equal(l.minutes,lessonMinutes(l),l.id+': run node scripts/lesson-minutes.mjs --write');
});
