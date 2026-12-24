import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {UI} from '../src/app/i18n.js';

const resources=JSON.parse(fs.readFileSync(new URL('../content/resources.json',import.meta.url),'utf8'));

test('home and mock exam name every official exam language, in both interface languages',()=>{
 assert.deepEqual(resources.standard.languages,['English','Japanese']);
 for(const text of [UI.en.home.examLanguage,UI.en.exam.language])for(const l of resources.standard.languages)assert.ok(text.includes(l),text);
 for(const text of [UI.es.home.examLanguage,UI.es.exam.language])assert.match(text,/inglés y japonés, no en español/);
 assert.ok(UI.es.exam.languageSwitch);
});
