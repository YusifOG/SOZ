import assert from 'node:assert/strict';
import test from 'node:test';
import fs from 'node:fs';
import {QUIZ_KEY,localDay,makeDailyQuestions,readQuizState,answerQuestion,quizScore,quizStats,mountDailyQuiz} from '../dist/quiz.mjs';
const data=JSON.parse(fs.readFileSync(new URL('../dist/data.json',import.meta.url),'utf8'));
const make=day=>({questions:makeDailyQuestions(data,day),answers:[]});
function completed(day,score){const s=make(day);s.answers=s.questions.map((q,i)=>i<score?q.correct:(q.correct+1)%4);return s;}

test('each daily test has exactly five balanced questions, four distinct choices, and one correct answer',()=>{
 const positions=new Set();
 for(let i=0;i<365;i++){
  const day=new Date(Date.UTC(2026,0,1+i)).toISOString().slice(0,10),questions=makeDailyQuestions(data,day);
  assert.equal(questions.length,5);assert.deepEqual(questions.map(q=>q.category).sort(),['daily','numbers','vocabulary','vocabulary','vocabulary']);
  assert.equal(new Set(questions.filter(q=>q.category==='vocabulary').map(q=>data.entries.find(e=>'vocabulary-'+e.id===q.id).level)).size,3);
  for(const q of questions){assert.equal(q.options.length,4);assert.equal(new Set(q.options).size,4);assert.equal(q.options[q.correct],q.english);assert.ok(q.explanation.includes(q.english));assert.doesNotMatch(q.explanation,/\.\.$/);positions.add(q.correct);}
 }
 assert.equal(positions.size,4);
 assert.deepEqual(makeDailyQuestions(data,'2026-10-17'),makeDailyQuestions(data,'2026-10-17'));
 assert.notDeepEqual(makeDailyQuestions(data,'2026-10-17').map(q=>q.id),makeDailyQuestions(data,'2026-10-18').map(q=>q.id));
 assert.throws(()=>makeDailyQuestions(data,'2026-02-30'));
});
test('local calendar date is built from local getters instead of UTC',()=>{
 assert.equal(localDay({getFullYear:()=>2026,getMonth:()=>9,getDate:()=>17}),'2026-10-17');
});
test('first answers are final; invalid or repeated submissions cannot increase the score',()=>{
 let s=make('2026-10-17');const first=answerQuestion(s,0,s.questions[0].correct);assert.equal(first.answers.length,1);assert.equal(s.answers.length,0);
 assert.equal(answerQuestion(first,0,2),first);assert.equal(answerQuestion(first,2,2),first);assert.equal(answerQuestion(first,1,-1),first);
 s=first;for(let i=1;i<5;i++)s=answerQuestion(s,i,s.questions[i].correct);assert.equal(quizScore(s),5);assert.equal(answerQuestion(s,5,0),s);
});
test('saved partial tests resume, invalid state is rejected, and scores and streaks use completed local dates',()=>{
 const day='2026-10-17';let s=make(day);s=answerQuestion(s,0,0);
 const raw=JSON.stringify({version:1,days:{[day]:s}});assert.deepEqual(readQuizState(raw).days[day],s);
 for(const raw of ['bad','null','{"version":2}',JSON.stringify({version:1,days:{[day]:{...s,answers:[9]}}})])assert.equal(Object.keys(readQuizState(raw).days).length,0);
 const broken=make(day);broken.questions[0].learn='javascript:alert(1)';assert.equal(Object.keys(readQuizState(JSON.stringify({version:1,days:{[day]:broken}})).days).length,0);
 const state={days:{'2026-10-14':completed('2026-10-14',1),'2026-10-16':completed('2026-10-16',3),'2026-10-17':completed('2026-10-17',5)}};
 assert.deepEqual(quizStats(state,day),{completed:3,average:60,streak:2,previous:{day:'2026-10-16',score:3},recent:[{day:'2026-10-17',score:5},{day:'2026-10-16',score:3},{day:'2026-10-14',score:1}]});
 assert.equal(quizStats(state,'2026-10-18').streak,2);assert.equal(quizStats(state,'2026-10-19').streak,0);
});
function harness({storage=new Map(),failWrite=false,start='2026-10-17',otherOpen=false}={}){
 const nodes=new Map(),hostEvents={},docEvents={},said=[];let day=start,stops=0;
 function node(id){return {id,innerHTML:'',textContent:'',open:false,events:{},focus(){},showModal(){this.open=true;},close(){this.open=false;for(const fn of this.events.close||[])fn({});},addEventListener(type,fn){(this.events[type]??=[]).push(fn);}};}
 for(const id of ['quiz-dialog','quiz-title','quiz-content','quiz-summary','quiz-storage-note','other'])nodes.set(id,node(id));nodes.get('other').open=otherOpen;
 const doc={activeElement:node('launcher'),hidden:false,querySelector(s){if(s==='dialog[open]')return [...nodes.values()].find(n=>n.open)||null;return nodes.get(s.slice(1));},querySelectorAll(){return [nodes.get('quiz-dialog'),nodes.get('other')];},addEventListener(type,fn){(docEvents[type]??=[]).push(fn);}};
 const host={localStorage:{getItem:key=>storage.get(key)||null,setItem(key,value){if(failWrite)throw new Error('full');storage.set(key,value);}},addEventListener(type,fn){(hostEvents[type]??=[]).push(fn);}};
 const api=mountDailyQuiz({data,host,doc,now:()=>new Date(day+'T12:00:00'),speak:text=>said.push(text),stop:()=>stops++});
 const click=(action,extra={})=>{const target={dataset:{quiz:action,...extra},closest:()=>target};for(const fn of nodes.get('quiz-dialog').events.click||[])fn({target});};
 return {api,nodes,storage,said,click,get stops(){return stops;},setDay:value=>{day=value;},visible:()=>{for(const fn of docEvents.visibilitychange||[])fn({});},pageshow:()=>{for(const fn of hostEvents.pageshow||[])fn({persisted:true});},storageEvent:()=>{for(const fn of hostEvents.storage||[])fn({key:QUIZ_KEY});},state:()=>readQuizState(storage.get(QUIZ_KEY))};
}
test('popup can be dismissed, resumes saved answers after reload, scores five answers, and does not nag after completion',()=>{
 const h=harness();assert.equal(h.nodes.get('quiz-dialog').open,true);h.click('close');assert.equal(h.nodes.get('quiz-dialog').open,false);h.api.open();h.click('start');
 h.click('listen');assert.equal(h.said.length,0);
 const first=h.state().days['2026-10-17'].questions[0];h.click('answer',{choice:String(first.correct)});h.click('listen');assert.equal(h.said.at(-1),first.english);
 h.click('answer',{choice:String((first.correct+1)%4)});assert.equal(h.state().days['2026-10-17'].answers.length,1);
 const resumed=harness({storage:h.storage});assert.match(resumed.nodes.get('quiz-content').innerHTML,/1 cavabınız saxlanılıb/);resumed.click('start');
 for(let i=1;i<5;i++){const q=resumed.state().days['2026-10-17'].questions[i];resumed.click('answer',{choice:String(q.correct)});resumed.click('next');}
 assert.equal(quizScore(resumed.state().days['2026-10-17']),5);assert.match(resumed.nodes.get('quiz-content').innerHTML,/Son nəticələr/);
 const done=harness({storage:h.storage});assert.equal(done.nodes.get('quiz-dialog').open,false);done.api.open();assert.match(done.nodes.get('quiz-content').innerHTML,/5<span> \/ 5/);
 done.click('close');done.pageshow();assert.equal(done.nodes.get('quiz-dialog').open,false);
 done.setDay('2026-10-18');done.visible();assert.equal(done.nodes.get('quiz-dialog').open,true);assert.equal(done.state().days['2026-10-18'].answers.length,0);
});
test('midnight rolls over safely; another modal delays auto-open; storage errors keep a usable in-memory quiz',()=>{
 const h=harness({otherOpen:true});assert.equal(h.nodes.get('quiz-dialog').open,false);h.nodes.get('other').close();assert.equal(h.nodes.get('quiz-dialog').open,true);
 h.click('start');h.setDay('2026-10-18');h.click('answer',{choice:'0'});assert.equal(h.state().days['2026-10-18'].answers.length,0);assert.match(h.nodes.get('quiz-content').innerHTML,/Testə başla/);
 const memory=harness({failWrite:true});memory.click('start');for(let i=0;i<5;i++){memory.click('answer',{choice:'0'});memory.click('next');}
 assert.match(memory.nodes.get('quiz-content').innerHTML,/Son nəticələr/);assert.match(memory.nodes.get('quiz-storage-note').textContent,/əlçatan deyil/);
});
test('another tab completion is respected and learner content is escaped',()=>{
 const h=harness();h.storage.set(QUIZ_KEY,JSON.stringify({version:1,days:{'2026-10-17':completed('2026-10-17',4)}}));h.storageEvent();assert.match(h.nodes.get('quiz-content').innerHTML,/4<span> \/ 5/);
 const s=make('2026-10-17');s.questions[0].prompt='<img src=x onerror=alert(1)>';
 const state=new Map([[QUIZ_KEY,JSON.stringify({version:1,days:{'2026-10-17':s}})]]);const safe=harness({storage:state});safe.click('start');assert.doesNotMatch(safe.nodes.get('quiz-content').innerHTML,/<img/);
});

test('rotation reaches every dictionary word and every daily-life phrase',()=>{
 const wordIds=new Set(),phraseIds=new Set();
 const cycle=Math.max(...['Essential','Everyday','Expressive'].map(level=>data.entries.filter(e=>e.level===level).length),data.phrases.filter(p=>p.dailyGroup).length);
 for(let i=0;i<cycle;i++){
  const day=new Date(Date.UTC(2026,0,1+i)).toISOString().slice(0,10);
  for(const q of makeDailyQuestions(data,day)){
   if(q.category==='vocabulary')wordIds.add(q.id.slice('vocabulary-'.length));
   if(q.category==='daily')phraseIds.add(q.id.slice('daily-'.length));
  }
 }
 assert.deepEqual([...wordIds].sort(),data.entries.map(e=>e.id).sort());
 assert.deepEqual([...phraseIds].sort(),data.phrases.filter(p=>p.dailyGroup).map(e=>e.id).sort());
});
test('legacy quiz history survives the expanded format without resetting answers',()=>{
 const categories=['months','seasons','colors','numbers','daily'];
 const questions=categories.map((category,i)=>({id:category+'-old'+i,category,prompt:'Old question '+i,options:['A','B','C','D'],correct:0,english:'A',explanation:'A is correct.',learn:category==='daily'?'#daily':'#topics/'+category}));
 const session={questions,answers:[0,1]};
 const raw=JSON.stringify({version:1,days:{'2026-10-17':session}});
 assert.deepEqual(readQuizState(raw).days['2026-10-17'],session);
 const h=harness({storage:new Map([[QUIZ_KEY,raw]])});
 assert.match(h.nodes.get('quiz-content').innerHTML,/2 cavabınız saxlanılıb/);
 assert.match(h.nodes.get('quiz-content').innerHTML,/saxlanılmış test/);
});

test('completion celebrates every score once without replaying on reopening results',()=>{
 for(const score of [0,3,5]){
  const h=harness();h.click('start');
  for(let i=0;i<5;i++){
   const q=h.state().days['2026-10-17'].questions[i];
   h.click('answer',{choice:String(i<score?q.correct:(q.correct+1)%4)});
   assert.doesNotMatch(h.nodes.get('quiz-content').innerHTML,/class="quiz-confetti"/);
   h.click('next');
  }
  assert.equal(h.nodes.get('quiz-title').textContent,'Təbriklər!');
  assert.match(h.nodes.get('quiz-content').innerHTML,/class="quiz-confetti" aria-hidden="true"/);
  assert.equal(quizScore(h.state().days['2026-10-17']),score);
  h.click('close');h.api.open();
  assert.equal(h.nodes.get('quiz-title').textContent,'Təbriklər!');
  assert.doesNotMatch(h.nodes.get('quiz-content').innerHTML,/class="quiz-confetti"/);
 }
});
