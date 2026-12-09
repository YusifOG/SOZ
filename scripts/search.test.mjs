import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {loose,searchMatches,exactMatches} from '../dist/core.mjs';
const data=JSON.parse(fs.readFileSync(new URL('../dist/data.json',import.meta.url),'utf8'));
test('prepared search preserves bilingual, accent-insensitive and alias matches across repeated queries',()=>{
 const all=[...data.entries,...data.phrases];
 for(const query of ['','çay','cay','İNGİLİS','water','weak tea','qayci','does not exist','cay']){
  const q=loose(query);for(const item of all)assert.equal(searchMatches(item,query),!q||[item.az,item.en,...(item.aliases||[])].some(value=>loose(value).includes(q)),item.id+' '+query);
 }
 assert.equal(exactMatches(data,'cay').length,0);
});
test('prepared search refreshes edited text and aliases without stale results',()=>{
 const item={az:'çay',en:'tea',aliases:['drink']};assert.equal(searchMatches(item,'tea'),true);
 item.en='river';assert.equal(searchMatches(item,'tea'),false);assert.equal(searchMatches(item,'river'),true);
 item.aliases[0]='stream';assert.equal(searchMatches(item,'drink'),false);assert.equal(searchMatches(item,'stream'),true);
 item.az='su';assert.equal(searchMatches(item,'cay'),false);assert.equal(searchMatches(item,'su'),true);
});
