import assert from 'node:assert/strict';
import test from 'node:test';
import fs from 'node:fs';
import {translationView} from '../dist/experience.mjs';
import {englishSenses} from '../dist/learning.mjs';
const data=JSON.parse(fs.readFileSync(new URL('../dist/data.json',import.meta.url),'utf8'));
const all=[...data.entries,...data.phrases];
const tea=all.find(x=>x.az==='çay');

test('choosing another meaning keeps displayed text, speech payload, and example consistent',()=>{
 const view=translationView(tea,{selectedEnglish:'river'});
 assert.equal(view.output,'river');assert.equal(view.english,'river');
 assert.match(view.example.en,/river/);assert.doesNotMatch(view.example.en,/tea/);
});
test('English-to-Azerbaijani playback pronounces the actual English input sense',()=>{
 const view=translationView(tea,{direction:'en-az',sourceText:'River!'});
 assert.equal(view.output,'çay');assert.equal(view.english,'river');
});
test('an alternative without its own example never shows the primary meaning example',()=>{
 const view=translationView({en:'bank; shore',az:'sahil',exampleEn:'The bank is closed.',exampleAz:'Bank bağlıdır.'},{selectedEnglish:'shore'});
 assert.equal(view.example,null);
});
test('online translations retain complete sentences and punctuation',()=>{
 const text="I'm ready; are you ready (too)?";
 const view=translationView({machine:true,en:text,az:'Hazıram.'});
 assert.equal(view.english,text);assert.equal(view.output,text);assert.equal(view.meanings.length,1);
});
test('every curated phrase and example has sentence capitalization and terminal punctuation',()=>{
 const check=(value,id)=>{assert.match(value,/^[A-Z]/,id);assert.match(value,/[.!?]$/,id);assert.doesNotMatch(value,/\s+[,.!?;:]|\s{2,}/,id);};
 for(const item of all){
  if(item.register)for(const phrase of englishSenses(item.en))check(phrase,item.id);
  if(item.exampleEn)check(item.exampleEn,item.id);
  for(const [meaning,example] of Object.entries(item.meaningExamples||{})){
   assert.ok(englishSenses(item.en).includes(meaning),`${item.id}: unknown sense ${meaning}`);
   assert.ok(example.az?.trim());check(example.en,item.id);
  }
 }
});
test('selected primary meanings retain their grammar notes',()=>{
 const work=all.find(x=>x.id==='w716');
 assert.ok(translationView(work).example.noteAz.includes('work'));
});

test('every dictionary word has a complete, playable bilingual example',()=>{
 assert.equal(data.entries.length,1055);
 for(const item of data.entries){
  assert.ok(item.exampleEn?.trim(),item.id+' English example');
  assert.ok(item.exampleAz?.trim(),item.id+' Azerbaijani example');
  const sense=item.exampleSense||englishSenses(item.en)[0];
  assert.ok(englishSenses(item.en).includes(sense),item.id+' valid example sense');
  const view=translationView(item,{selectedEnglish:sense});
  assert.equal(view.example?.en,item.exampleEn,item.id+' example reachable');
 }
});
test('examples for non-primary senses are never shown under an unrelated meaning',()=>{
 for(const id of ['w097','w370','w709','w855']){
  const item=data.entries.find(e=>e.id===id);
  assert.equal(translationView(item).example,null,id+' primary meaning');
  assert.equal(translationView(item,{selectedEnglish:item.exampleSense}).example.en,item.exampleEn);
  assert.equal(translationView(item,{direction:'en-az',sourceText:item.exampleSense}).example.en,item.exampleEn);
 }
});

test('all words have usage guidance and an immediately accessible labeled example',()=>{
 for(const item of data.entries){
  assert.ok(item.noteAz?.trim(),item.id+' usage note');
  const view=translationView(item);
  assert.ok(view.displayExample?.en,item.id+' visible example');
  if(!view.example)assert.ok(view.displayExample.noteAz.includes(item.exampleSense),item.id+' alternative label');
 }
});
