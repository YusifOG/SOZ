import {numberToEnglish,numberToAzerbaijani,formatNumber} from './numbers.mjs?v=organized-learning-1';
import {primaryEnglish,englishSenses,escapeHTML as e} from './learning.mjs?v=meaning-labels-1';

export const QUIZ_KEY='soz-daily-quiz-v1';
export const localDay=(date=new Date())=>`${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,'0')}-${String(date.getDate()).padStart(2,'0')}`;
const validDay=day=>/^\d{4}-\d{2}-\d{2}$/.test(day)&&!Number.isNaN(Date.parse(day))&&new Date(day).toISOString().slice(0,10)===day;
const ordinal=day=>Math.floor(Date.parse(day+'T12:00:00Z')/86400000);
const previousDay=day=>new Date(Date.parse(day+'T12:00:00Z')-86400000).toISOString().slice(0,10);
const labels={vocabulary:'Söz ehtiyatı',months:'Aylar',seasons:'Fəsillər',colors:'Rənglər',numbers:'Saylar',daily:'Gündəlik cümlələr'};
function randomFor(day){let seed=2166136261;for(const c of day)seed=Math.imul(seed^c.charCodeAt(0),16777619);return ()=>{seed+=0x6D2B79F5;let t=seed;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return ((t^t>>>14)>>>0)/4294967296;};}
function shuffled(items,random){const result=[...items];for(let i=result.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[result[i],result[j]]=[result[j],result[i]];}return result;}
const numerals=[7,12,15,18,21,32,40,58,80,99,101,125,200,450,999,1000,1001,2500,10000,25000,100000,1000000];
const poolsCache=new WeakMap();
const wordKey=text=>String(text).toLocaleLowerCase('en').replace(/^to /,'').replace(/[^\p{L}\p{N} ]/gu,'').trim();
// Exclude known overlapping answers, even when entries have different headwords.
const equivalentGroups=[['person','individual','human being'],['happy','glad','joyful'],['sad','unhappy'],['big','large'],['small','little'],['smart','intelligent','clever'],['necessary','needed','essential','required'],['important','significant'],['kind','nice','friendly'],['begin','start'],['end','finish'],['speak','talk'],['think','consider'],['understand','comprehend'],['help','assist'],['job','work','task'],['gift','present'],['trip','journey','travel'],['fear','fright'],['angry','irritable'],['quick','fast','rapid'],['quickly','fast','rapidly'],['quiet','calm'],['way','road','path'],['opinion','view','idea','thought'],['suitable','appropriate'],['buy','purchase'],['child','kid'],['pretty','beautiful','lovely'],['free','vacant','empty'],['freedom','liberty'],['correct','right','proper'],['employee','worker','coworker','colleague','collaborator'],['wife','husband','spouse'],['thin','fine','slim'],['ill','sick'],['vocation','profession','occupation'],['money','cash'],['luggage','baggage']];
function answerKeys(item){
 const keys=new Set([...englishSenses(item.en),...(item.aliases||[])].map(wordKey));
 for(const group of equivalentGroups)if(group.some(key=>keys.has(key)))for(const key of group)keys.add(key);
 return keys;
}
function poolsFor(data){
 if(!poolsCache.has(data)){
  const prepare=item=>({...item,answer:primaryEnglish(item.en),keys:answerKeys(item)});
  const words=data.entries.map(prepare),daily=data.phrases.filter(p=>p.dailyGroup).map(prepare);
  poolsCache.set(data,{words,daily,levels:['Essential','Everyday','Expressive'].map(level=>words.filter(w=>w.level===level))});
 }
 return poolsCache.get(data);
}
const learnPath=q=>q.category==='vocabulary'?`#dictionary/${q.id.slice('vocabulary-'.length)}`:q.category==='daily'?'#daily':'#topics/'+q.category;
export function makeDailyQuestions(data,day){
 if(!validDay(day))throw new Error('Invalid quiz date');
 const random=randomFor(day),dateIndex=ordinal(day),questions=[],pools=poolsFor(data);
 function add(category,pool,offset,candidatePool=pool){
  const target=pool[((dateIndex+offset)%pool.length+pool.length)%pool.length];
  const candidates=candidatePool.filter(x=>x.id!==target.id && x.az!==target.az && x.answer!==target.answer && ![...x.keys].some(k=>target.keys.has(k)));
  // Prefer the same part of speech so grammar alone does not reveal the answer.
  const samePart=candidates.filter(x=>x.pos===target.pos);
  const available=shuffled(samePart.length>=3?samePart:candidates,random),distractors=[];
  for(const item of available){if(!distractors.includes(item.answer))distractors.push(item.answer);if(distractors.length===3)break;}
  if(distractors.length!==3)throw new Error('Quiz needs three unambiguous distractors');
  const choices=shuffled([target.answer,...distractors],random);
  const q={id:category+'-'+target.id,category,prompt:category==='numbers'?`${target.az} ədədi ingiliscə necə yazılır?`:`«${target.az}» ingiliscə necə deyilir?`,options:choices,correct:choices.indexOf(target.answer),explanation:`${target.answer} — ${(target.meaning||target.az).replace(/[.!?]+$/u,'')}.`,english:target.answer};
  q.learn=learnPath(q);questions.push(q);
 }
 // One word per level, one number, and one daily-life phrase. Every word rotates in.
 pools.levels.forEach((pool,i)=>add('vocabulary',pool,i*7,pools.words));
 add('numbers',numerals.map(n=>({id:String(n),answer:numberToEnglish(n),keys:new Set([numberToEnglish(n)]),az:formatNumber(n),meaning:numberToAzerbaijani(n)})),19);
 add('daily',pools.daily,23);
 return shuffled(questions,random);
}
export function readQuizState(raw){
 const state={version:1,days:{}};
 try{
  const parsed=JSON.parse(raw||'null');if(parsed?.version!==1||!parsed.days||typeof parsed.days!=='object')return state;
  for(const day of Object.keys(parsed.days).sort().slice(-365)){
   const s=parsed.days[day];
   if(!validDay(day)||!Array.isArray(s?.questions)||s.questions.length!==5||!Array.isArray(s.answers)||s.answers.length>5)continue;
   if(!s.questions.every(q=>q&&Object.hasOwn(labels,q.category)&&typeof q.id==='string'&&typeof q.prompt==='string'&&q.prompt.length<400&&typeof q.explanation==='string'&&q.explanation.length<600&&typeof q.english==='string'&&Array.isArray(q.options)&&q.options.length===4&&new Set(q.options).size===4&&q.options.every(x=>typeof x==='string'&&x.length<250)&&Number.isInteger(q.correct)&&q.correct>=0&&q.correct<4&&q.english===q.options[q.correct]&&q.learn===learnPath(q)&&(q.category!=='vocabulary'||/^vocabulary-w\d+$/.test(q.id))))continue;
   const categories=s.questions.map(q=>q.category),legacy=new Set(categories).size===5&&!categories.includes('vocabulary'),expanded=categories.filter(c=>c==='vocabulary').length===3&&categories.includes('numbers')&&categories.includes('daily');
   if((!legacy&&!expanded)||new Set(s.questions.map(q=>q.id)).size!==5||!s.answers.every(x=>Number.isInteger(x)&&x>=0&&x<4))continue;
   state.days[day]={questions:s.questions,answers:s.answers};
  }
 }catch{}
 return state;
}
export function answerQuestion(session,index,choice){
 if(index!==session.answers.length||index>=5||!Number.isInteger(choice)||choice<0||choice>3)return session;
 return {...session,answers:[...session.answers,choice]};
}
export const quizScore=session=>session.answers.reduce((sum,answer,i)=>sum+Number(answer===session.questions[i].correct),0);
export function quizStats(state,today){
 const completed=Object.entries(state.days).filter(([day,s])=>day<=today&&s.answers.length===5).sort(([a],[b])=>a.localeCompare(b));
 const previous=completed.filter(([day])=>day<today).at(-1);
 let cursor=state.days[today]?.answers.length===5?today:previousDay(today),streak=0;
 while(state.days[cursor]?.answers.length===5){streak++;cursor=previousDay(cursor);}
 const total=completed.reduce((sum,[,s])=>sum+quizScore(s),0);
 return {completed:completed.length,average:completed.length?Math.round(total/(completed.length*5)*100):0,streak,previous:previous?{day:previous[0],score:quizScore(previous[1])}:null,recent:completed.slice(-7).reverse().map(([day,s])=>({day,score:quizScore(s)}))};
}

export function mountDailyQuiz({data,speak,stop,host=window,doc=document,now=()=>new Date()}){
 const dialog=doc.querySelector('#quiz-dialog'),content=doc.querySelector('#quiz-content'),title=doc.querySelector('#quiz-title'),summary=doc.querySelector('#quiz-summary'),storageNote=doc.querySelector('#quiz-storage-note');
 let storageOK=true,state={version:1,days:{}},day=localDay(now()),index=0,screen='intro',autoDay='',returnFocus=null;
 function load(){if(!storageOK)return;try{const raw=host.localStorage.getItem(QUIZ_KEY);if(raw!==null)state=readQuizState(raw);}catch{storageOK=false;}}
 function persist(){
  const keys=Object.keys(state.days).sort();for(const key of keys.slice(0,-365))delete state.days[key];
  try{host.localStorage.setItem(QUIZ_KEY,JSON.stringify(state));}catch{storageOK=false;}
 }
 function ensureDay(){
  const next=localDay(now()),changed=next!==day;day=next;load();
  if(!state.days[day]){state.days[day]={questions:makeDailyQuestions(data,day),answers:[]};persist();}
  if(changed){screen='intro';index=state.days[day].answers.length;}
  return changed;
 }
 const session=()=>state.days[day];
 function updateSummary(){
  const s=session(),stats=quizStats(state,day);
  summary.textContent=s.answers.length===5?`Bu gün: ${quizScore(s)} / 5 · ${stats.streak} günlük ardıcıllıq`:`Günün testi · ${s.answers.length} / 5 sual tamamlanıb`;
  storageNote.textContent=storageOK?'Nəticələr yalnız bu brauzerdə saxlanılır; başqa cihazlara ötürülmür. Brauzer məlumatları silindikdə nəticələr də silinir.':'Brauzer yaddaşı əlçatan deyil. Nəticələr səhifə bağlandıqda itə bilər.';
 }
 function render(focus=false,celebrate=false){
  const s=session();updateSummary();
  if(screen==='intro'&&s.answers.length===5)screen='result';
  if(screen==='question'&&index>=5)screen='result';
  if(screen==='intro'){
   title.textContent='Bu gün nə öyrəndiniz?';
   content.innerHTML=`<p class="quiz-intro">5 qısa sualla özünüzü yoxlayın. ${s.questions.some(q=>q.category==='vocabulary')?'Lüğətin müxtəlif mövzularından 3 söz, 1 say və 1 gündəlik cümlə. Sözlər əsas, gündəlik və irəli səviyyələrdən seçilir.':'Bu saxlanılmış test aylar, fəsillər, rənglər, saylar və gündəlik cümlələr üzrədir. Növbəti yeni test lüğətin bütün mövzularını da əhatə edəcək.'}</p><div class="quiz-facts"><span>5 sual</span><span>4 seçim</span><span>~2 dəqiqə</span></div><p class="quiz-instruction">Hər sual üçün bir cavab seçin. İlk cavabınız nəticəyə yazılır; sonra düzgün cavabı və izahını görəcəksiniz.</p>${s.answers.length?`<p class="quiz-resume">${s.answers.length} cavabınız saxlanılıb. Qaldığınız yerdən davam edin.</p>`:''}<div class="quiz-actions"><button class="primary-button" data-quiz="start">${s.answers.length?'Davam et':'Testə başla'} ↗</button><button class="secondary-button" data-quiz="close">Sonra</button></div>`;
  }else if(screen==='question'){
   const q=s.questions[index],answered=index<s.answers.length,correct=answered&&s.answers[index]===q.correct;
   title.textContent=`Sual ${index+1} / 5`;
   content.innerHTML=`<div class="quiz-progress" role="progressbar" aria-label="Cavablandırılmış suallar" aria-valuemin="0" aria-valuemax="5" aria-valuenow="${s.answers.length}"><span style="width:${s.answers.length*20}%"></span></div><span class="quiz-category">${labels[q.category]}</span><h3 class="quiz-question">${e(q.prompt)}</h3>${q.category==='numbers'?'<p class="quiz-instruction">Bu testdə saylar Amerika ingiliscəsinin yazılışı ilə verilir.</p>':''}<div class="quiz-options" role="group" aria-label="Cavab variantları">${q.options.map((option,i)=>`<button data-quiz="answer" data-choice="${i}" ${answered?'disabled':''} class="quiz-option ${answered&&i===q.correct?'correct':''} ${answered&&i===s.answers[index]&&i!==q.correct?'incorrect':''}"><span class="quiz-option-letter" aria-hidden="true">${'ABCD'[i]}</span><span lang="en">${e(option)}</span>${answered&&i===q.correct?'<small>✓ Düzgün cavab</small>':answered&&i===s.answers[index]?'<small>✕ Sizin cavabınız</small>':''}</button>`).join('')}</div>${answered?`<div class="quiz-feedback ${correct?'correct':'incorrect'}" role="status"><strong>${correct?'Düzgündür!':'Bu dəfə alınmadı — birlikdə öyrənək.'}</strong><p>${e(q.explanation)}</p></div><div class="quiz-actions"><button class="primary-button" data-quiz="next">${index===4?'Nəticəyə bax':'Növbəti sual'} ↗</button><button class="secondary-button" data-quiz="listen">Düzgün cavabı dinlə</button></div>`:'<p class="quiz-instruction">Uyğun ingiliscə qarşılığı seçin.</p>'}`;
  }else{
   const score=quizScore(s),stats=quizStats(state,day),delta=stats.previous?score-stats.previous.score:null;
   title.textContent='Təbriklər!';
   const compare=delta===null?'İlk nəticəniz hazırdır. Sabah yeni 5 sualla davam edin.':delta>0?`Əvvəlki tamamlanmış testdən ${delta} cavab daha çox düzgün cavablandırdınız.`:delta<0?`Əvvəlki testdə ${stats.previous.score} / 5 toplamışdınız. Aşağıdakı cavabları təkrar edin.`:'Əvvəlki tamamlanmış testlə eyni nəticə. Məşqə davam edin!';
   const confetti=celebrate?`<span class="quiz-confetti" aria-hidden="true">${Array.from({length:36},(_,i)=>`<i style="--x:${(i*29)%100}%;--drift:${(i%2?1:-1)*(20+i%7*9)}px;--delay:${i%9*35}ms;--turn:${(i%2?1:-1)*(180+i*17)}deg;--color:${['#517747','#d6a545','#bd7257','#80aaa5','#a896bd'][i%5]}"></i>`).join('')}</span>`:'';
   content.innerHTML=`<p class="quiz-congratulations">Günün 5 sualını tamamladınız. Hər məşq sizi irəli aparır!</p><div class="quiz-score">${confetti}<strong>${score}<span> / 5</span></strong><p>${score===5?'Əla nəticə!':score>=3?'Yaxşı nəticə!':'Hər məşq bir addımdır.'}</p></div><p class="quiz-comparison">${compare}</p><div class="quiz-stats"><div><strong>${stats.streak}</strong><span>gün ardıcıl</span></div><div><strong>${stats.completed}</strong><span>tamamlanmış test</span></div><div><strong>${stats.average}%</strong><span>orta nəticə</span></div></div><h3 class="quiz-subtitle">Cavablarınızı təkrar edin</h3><div class="quiz-review">${s.questions.map((q,i)=>`<details><summary><span>${s.answers[i]===q.correct?'✓':'✕'}</span>${e(labels[q.category])}<span>${s.answers[i]===q.correct?'Düzgün':'Təkrar et'}</span></summary><p>${e(q.prompt)}</p>${s.answers[i]!==q.correct?`<p class="quiz-wrong">Sizin cavabınız: <span lang="en">${e(q.options[s.answers[i]])}</span></p>`:''}<p><strong>Düzgün cavab:</strong> <span lang="en">${e(q.english)}</span></p><p>${e(q.explanation)}</p><div class="quiz-actions"><button class="secondary-button" data-quiz="review-listen" data-index="${i}">Dinlə</button><a class="text-button" href="${q.learn}" data-quiz="learn">Mövzunu öyrən ↗</a></div></details>`).join('')}</div><h3 class="quiz-subtitle">Son nəticələr</h3><ol class="quiz-history">${stats.recent.map(row=>`<li><span>${row.day.split('-').reverse().join('.')}</span><span class="quiz-history-track"><span style="width:${row.score*20}%"></span></span><strong>${row.score}/5</strong></li>`).join('')}</ol><p class="quiz-instruction">Suallar hər gün dəyişir. Nəticələrinizi müqayisə edin və səhvlərinizi təkrar edin. Son 365 günün nəticələri saxlanılır.</p><p class="quiz-next-day">Növbəti 5 sual cihazınızın yerli vaxtı ilə gecə yarısından sonra açılacaq.</p><button class="primary-button quiz-done" data-quiz="close">Öyrənməyə davam et ↗</button>`;
  }
  if(focus)title.focus({preventScroll:true});
 }
 function open(){ensureDay();stop();index=session().answers.length;screen=index===5?'result':'intro';returnFocus=doc.activeElement;render();if(!dialog.open)dialog.showModal();autoDay=day;title.focus({preventScroll:true});}
 function close(){stop();dialog.close();returnFocus?.focus?.({preventScroll:true});}
 function maybeOpen(){ensureDay();updateSummary();if(autoDay!==day&&session().answers.length<5&&!doc.querySelector('dialog[open]'))open();}
 doc.addEventListener('click',event=>{if(event.target.closest('[data-open-quiz]'))open();});
 dialog.addEventListener('click',event=>{
  const button=event.target.closest('[data-quiz]');if(!button)return;
  const action=button.dataset.quiz;
  if(action==='close'||action==='learn'){close();return;}
  if(ensureDay()){autoDay=day;render(true);return;}
  const s=session();
  if(action==='start'){screen='question';index=s.answers.length;render(true);}
  if(action==='answer'&&screen==='question'){
   const next=answerQuestion(s,index,Number(button.dataset.choice));if(next===s){render();return;}
   stop();state.days[day]=next;persist();render(true);
  }
  if(action==='next'&&screen==='question'&&index<s.answers.length){stop();index=s.answers.length;screen=index===5?'result':'question';render(true,screen==='result');if(screen==='result')dialog.scrollTop=0;}
  if(action==='listen'&&index<s.answers.length)speak(s.questions[index].english,button);
  if(action==='review-listen'&&s.answers.length===5){const q=s.questions[Number(button.dataset.index)];if(q)speak(q.english,button);}
 });
 dialog.addEventListener('close',()=>{stop();returnFocus?.focus?.({preventScroll:true});});
 host.addEventListener('storage',event=>{if(event.key===QUIZ_KEY){ensureDay();index=session().answers.length;screen=index===5?'result':'intro';stop();if(dialog.open)render();updateSummary();}});
 host.addEventListener('pageshow',event=>{if(event.persisted&&!dialog.open)autoDay='';maybeOpen();});
 doc.addEventListener('visibilitychange',()=>{if(!doc.hidden){const changed=ensureDay();if(changed&&dialog.open){autoDay=day;stop();render(true);}maybeOpen();}});
 // If another dialog was opened during loading, wait until it has closed.
 for(const other of doc.querySelectorAll('dialog'))if(other!==dialog)other.addEventListener('close',maybeOpen);
 ensureDay();maybeOpen();
 return {open};
}
