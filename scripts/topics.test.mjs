import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import {topicDefinitions,topicItems,renderTopicCard,dailyGroups,dailyPhrases} from '../dist/topics.mjs';
const data=JSON.parse(fs.readFileSync(new URL('../dist/data.json',import.meta.url),'utf8'));

test('months retain calendar order, correct bilingual labels, and original saved-word IDs',()=>{
 const months=topicItems(data,'months');
 assert.deepEqual(months.map(x=>x.en),'January February March April May June July August September October November December'.split(' '));
 assert.deepEqual(months.map(x=>x.az),'yanvar fevral mart aprel may iyun iyul avqust sentyabr oktyabr noyabr dekabr'.split(' '));
 assert.equal(new Set(months.map(x=>x.id)).size,12);
 assert.ok(months.every(x=>x.category==='months'));
});
test('season and color lessons show the intended senses and valid regional variants',()=>{
 assert.deepEqual(topicItems(data,'seasons').map(x=>[x.az,x.en]),[['yaz','spring'],['yay','summer'],['payız','autumn'],['qış','winter']]);
 assert.deepEqual(topicItems(data,'colors').map(x=>[x.az,x.en]),[['ağ','white'],['qara','black'],['qırmızı','red'],['narıncı','orange'],['sarı','yellow'],['yaşıl','green'],['mavi','blue'],['bənövşəyi','purple'],['çəhrayı','pink'],['qəhvəyi','brown'],['boz','gray']]);
 for(const topic of topicDefinitions){
  for(const item of topicItems(data,topic.id)){
   assert.equal(item.category,topic.id);assert.match(item.exampleEn,/^[A-Z].*[.!?]$/);assert.match(item.exampleAz,/^[A-ZƏİÖÜĞŞÇ].*[.!?]$/u);
   const card=renderTopicCard(item,{topic:topic.id,saved:true});assert.ok(card.includes(`data-save="${item.id}"`));assert.ok(card.includes(`data-speak-text="${item.en}"`));assert.doesNotMatch(card,/mechanical|orange \(color\)/);
  }
 }
});
test('daily collection has useful distinct groups, short English sentences, and safe card escaping',()=>{
 const daily=dailyPhrases(data);assert.equal(daily.length,109);assert.equal(new Set(daily.map(x=>x.id)).size,daily.length);
 for(const group of dailyGroups)assert.ok(dailyPhrases(data,group.id).length>=6,group.id);
 for(const item of daily){assert.ok(dailyGroups.some(g=>g.id===item.dailyGroup));assert.ok(item.en.split(/\s+/).length<=17,`${item.id}: ${item.en}`);assert.match(item.en,/^[A-Z].*[.!?]$/);assert.match(item.az,/^[A-ZƏİÖÜĞŞÇ].*[.!?]$/u);}
 const card=renderTopicCard({...topicItems(data,'months')[0],en:'<img onerror=alert(1)>',exampleEn:'<script>bad</script>'},{topic:'months'});assert.doesNotMatch(card,/<img|<script/);
});
