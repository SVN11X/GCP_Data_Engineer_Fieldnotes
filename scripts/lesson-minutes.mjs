/* Study minutes of a lesson, from the words that the page shows. Run with --write to update content/lessons.json. */
import fs from 'node:fs';
import {fileURLToPath} from 'node:url';

/* Assumptions, not measurements: slow reading for a first contact with the topic, and time to think about the exercise. */
export const WORDS_PER_MINUTE=100,EXERCISE_MINUTES=3;
const words=v=>typeof v==='string'?v.replace(/<[^>]+>/g,' ').split(/\s+/).filter(Boolean).length:v&&typeof v==='object'?Object.values(v).reduce((n,x)=>n+words(x),0):0;
export const lessonWords=l=>words([l.title,l.lead,l.trap,l.exercise,l.briefing?.context,l.briefing?.whyItMatters,l.block?.keyFact,l.sections.map(s=>[s.title,s.body])]);
export const lessonMinutes=l=>Math.ceil(lessonWords(l)/WORDS_PER_MINUTE)+EXERCISE_MINUTES;

if(process.argv[1]===fileURLToPath(import.meta.url)&&process.argv.includes('--write')){
 const file=new URL('../content/lessons.json',import.meta.url),lessons=JSON.parse(fs.readFileSync(file,'utf8'));
 for(const l of lessons)l.minutes=lessonMinutes(l);
 fs.writeFileSync(file,JSON.stringify(lessons,null,2)+'\n');
 console.log(`${lessons.length} lessons, ${lessons.reduce((n,l)=>n+l.minutes,0)} minutes`);
}
