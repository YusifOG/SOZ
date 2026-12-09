import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {guideGroups,guideItems,guideSource} from '../dist/guide.mjs';
import {exactMatches} from '../dist/core.mjs';
const data=JSON.parse(fs.readFileSync(new URL('../dist/data.json',import.meta.url),'utf8'));
test('eight bounded lessons resolve 48 unique existing or added entries with valid source pages',()=>{
 assert.equal(guideGroups.length,8);const ids=new Set();
 for(const group of guideGroups){assert.equal(guideItems(data,group).length,6);assert.ok(group.pages.every(p=>Number.isInteger(p)&&p>=1&&p<=17));for(const item of guideItems(data,group)){assert.ok(!ids.has(item.id));ids.add(item.id);assert.ok(exactMatches(data,item.az).some(e=>e.id===item.id));}}
 assert.equal(ids.size,48);
 const additions=[...data.entries,...data.phrases].filter(e=>e.learningCollection==='peacecorps-adapted');assert.equal(additions.length,21);
 for(const e of additions){assert.ok(e.sourceUrl.startsWith(guideSource+'#page='));assert.ok(e.noteAz);assert.equal(e.source,'peacecorps');}
 assert.equal(data.phrases.find(e=>e.az==='Qarnım ağrıyır.').en,'I have a stomachache.');
 assert.equal(data.entries.find(e=>e.az==='açıq çay').en,'weak tea');
 assert.equal(data.entries.find(e=>e.az==='tünd çay').en,'strong tea');
});
