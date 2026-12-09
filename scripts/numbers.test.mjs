import assert from 'node:assert/strict';
import test from 'node:test';
import {numberToEnglish as en,numberToAzerbaijani as az,parseLearningNumber as parse,numberGroups,formatNumber} from '../dist/numbers.mjs';

test('cardinal spellings, hyphens, hundreds, thousands, and one million are correct',()=>{
 const cases=[
  [1,'one','bir'],[2,'two','iki'],[3,'three','üç'],[4,'four','dörd'],[5,'five','beş'],[6,'six','altı'],[7,'seven','yeddi'],[8,'eight','səkkiz'],[9,'nine','doqquz'],
  [10,'ten','on'],[11,'eleven','on bir'],[12,'twelve','on iki'],[13,'thirteen','on üç'],[14,'fourteen','on dörd'],[15,'fifteen','on beş'],[16,'sixteen','on altı'],[17,'seventeen','on yeddi'],[18,'eighteen','on səkkiz'],[19,'nineteen','on doqquz'],
  [20,'twenty','iyirmi'],[21,'twenty-one','iyirmi bir'],[30,'thirty','otuz'],[40,'forty','qırx'],[50,'fifty','əlli'],[60,'sixty','altmış'],[70,'seventy','yetmiş'],[80,'eighty','səksən'],[90,'ninety','doxsan'],[99,'ninety-nine','doxsan doqquz'],
  [100,'one hundred','yüz'],[101,'one hundred one','yüz bir'],[110,'one hundred ten','yüz on'],[120,'one hundred twenty','yüz iyirmi'],[256,'two hundred fifty-six','iki yüz əlli altı'],[999,'nine hundred ninety-nine','doqquz yüz doxsan doqquz'],
  [1000,'one thousand','min'],[1001,'one thousand one','min bir'],[1010,'one thousand ten','min on'],[1100,'one thousand one hundred','min yüz'],[1111,'one thousand one hundred eleven','min yüz on bir'],
  [10000,'ten thousand','on min'],[12345,'twelve thousand three hundred forty-five','on iki min üç yüz qırx beş'],[100000,'one hundred thousand','yüz min'],[101001,'one hundred one thousand one','yüz bir min bir'],
  [999999,'nine hundred ninety-nine thousand nine hundred ninety-nine','doqquz yüz doxsan doqquz min doqquz yüz doxsan doqquz'],[1000000,'one million','bir milyon']
 ];
 for(const [n,english,azerbaijani] of cases){assert.equal(en(n),english,String(n));assert.equal(az(n),azerbaijani,String(n));}
});

test('British and follows hundreds and final short thousands, without trailing or duplicate conjunctions',()=>{
 for(const [n,expected] of [[100,'one hundred'],[101,'one hundred and one'],[121,'one hundred and twenty-one'],[1000,'one thousand'],[1001,'one thousand and one'],[1020,'one thousand and twenty'],[1100,'one thousand one hundred'],[1121,'one thousand one hundred and twenty-one'],[100001,'one hundred thousand and one'],[101001,'one hundred and one thousand and one'],[1000000,'one million']])assert.equal(en(n,'en-GB'),expected);
});

test('input accepts complete thousand groups and rejects fractions, signs, exponents, junk, and out-of-range values',()=>{
 for(const [text,value] of [['1',1],[' 21 ',21],['001',1],['1,000',1000],['1.000',1000],['1 000 000',1000000],['1\u00a0000',1000],['1\u202f000',1000],['1000000',1000000]])assert.equal(parse(text),value,text);
 for(const text of ['',null,'0','-1','+1','1.5','1,5','1e3','1/2','12,34','1,000.000','1 00','1000001','1000000000000','NaN','Infinity','<script>1</script>'])assert.equal(parse(text),null,String(text));
 for(const value of [0,-1,1.5,1000001,NaN,Infinity,'10']){assert.throws(()=>en(value),RangeError);assert.throws(()=>az(value),RangeError);}
 assert.equal(formatNumber(1000000),'1 000 000');
 for(const group of numberGroups)assert.ok(group.values.every(n=>parse(n)===n));
});

test('every integer from 1 to 1,000,000 round-trips through English, British English, and Azerbaijani',()=>{
 // An independent word-to-number reader catches omissions, collisions, and misplaced scales.
 const english=Object.fromEntries('one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen'.split(' ').map((w,i)=>[w,i+1]));
 Object.assign(english,{twenty:20,thirty:30,forty:40,fifty:50,sixty:60,seventy:70,eighty:80,ninety:90});
 const azerbaijani={bir:1,iki:2,üç:3,dörd:4,beş:5,altı:6,yeddi:7,səkkiz:8,doqquz:9,on:10,iyirmi:20,otuz:30,qırx:40,əlli:50,altmış:60,yetmiş:70,səksən:80,doxsan:90};
 function read(text,words){
  let total=0,group=0;
  for(const token of text.split(/[ -]/)){
   if(token==='and')continue;
   if(token==='hundred'||token==='yüz')group=(group||1)*100;
   else if(token==='thousand'||token==='min'){total+=(group||1)*1000;group=0;}
   else if(token==='million'||token==='milyon'){total+=(group||1)*1000000;group=0;}
   else {if(!words[token])throw new Error(`Unexpected token ${token}`);group+=words[token];}
  }
  return total+group;
 }
 for(let n=1;n<=1000000;n++){
  assert.equal(read(en(n),english),n);assert.equal(read(en(n,'en-GB'),english),n);assert.equal(read(az(n),azerbaijani),n);
 }
});
