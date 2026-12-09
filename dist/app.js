import {guideGroups,guideItems,guideSource} from './guide.mjs?v=peacecorps-1';
import {createAzerbaijaniMicrophone,supportsMicrophone,microphoneError} from './microphone.mjs?v=continuous-voice-1';
import {mountDailyQuiz} from './quiz.mjs?v=meaning-labels-1';
import {normalize,searchMatches,exactMatches,selectOnlineTranslation,isAllowedLength,splitTranslationText} from './core.mjs?v=smooth-1';
import {canSpeakEnglish,createEnglishSpeech,speechPreferences,englishVoices,chooseEnglishVoice} from './speech.mjs?v=gentle-voice-1';
import {levelName,registerName,partOfSpeech,primaryEnglish,englishSenses,pronunciationText,rankLearningEntries,exampleMeaningNote,renderStudyCard,audioIcon} from './learning.mjs?v=meaning-labels-1';

import {translationView,debounce} from './experience.mjs?v=meaning-labels-1';
import {MAX_NUMBER,parseLearningNumber,numberToEnglish,numberToAzerbaijani,numberGroups,formatNumber} from './numbers.mjs?v=organized-learning-1';
import {topicDefinitions,topicItems,renderTopicCard,dailyGroups,dailyPhrases} from './topics.mjs?v=meaning-labels-1';

const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const bookmark='<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 4h12v17l-6-4-6 4z"/></svg>';
let data,byId=new Map(),current=null,currentTranslation=null,currentMatches=[],direction='az-en',page='translate',dictionaryCategory='all',phraseCategory='all',visibleWords=24,visiblePhrases=24,pending=null,sequence=0,typingTimer,toastTimer,dialogId=null;
let saved={ids:[],custom:[]};
let speechButton=null;
let learningTopic='months',dailyCategory='all',visibleDaily=24,currentNumber=1;
let audioSettings=speechPreferences();
try{audioSettings=speechPreferences(JSON.parse(localStorage.getItem('soz-audio-v1')||'{}'));}catch{}
const speech=createEnglishSpeech({host:window,getPreferences:()=>audioSettings,onState:updateSpeechState,onError:showSpeechError});
let microphone,dictationHasText=false;
function setMicState(status){
 const active=status!=='idle';$('#microphone-button').setAttribute('aria-pressed',String(active));$('#microphone-button').classList.toggle('recording',active);
 $('#microphone-label').textContent=status==='starting'?'İcazə gözlənilir…':status==='listening'?'Dayandır':status==='stopping'?'Tamamlanır…':status==='reconnecting'?'Dayandır':'Azərbaycanca danış';
 $('#microphone-button').disabled=status==='stopping';$('#microphone-cancel').hidden=!['starting','stopping'].includes(status);$('#source-text').readOnly=false;$('#microphone-mode').disabled=active;
 $('#translate-button').disabled=active||!data;$('#swap').disabled=active;
 if(active)$('#microphone-status').textContent=status==='starting'?'Brauzerin mikrofon icazəsini təsdiqləyin.':status==='listening'?'Dinlənilir · Fikirləşmək üçün fasilə verə bilərsiniz. Bitirdikdə «Dayandır» düyməsinə basın.':status==='reconnecting'?'Dinləmə davam etdirilir… Yazılan mətn saxlanılıb.':'Eşidilən sözlər yekunlaşdırılır…';
}
microphone=createAzerbaijaniMicrophone({host:window,onState:setMicState,onPreview:text=>{$('#microphone-preview').textContent=text;$('#microphone-preview').hidden=!text;},onError:code=>{$('#microphone-status').textContent=microphoneError(code);},onFinal:text=>{
 const input=$('#source-text');if(!dictationHasText){input.value='';dictationHasText=true;}
 const cursor=input.selectionStart,end=input.selectionEnd;
 input.value=input.value+(input.value&&!/\s$/.test(input.value)?' ':'')+text;
 if(document.activeElement===input&&typeof input.setSelectionRange==='function')input.setSelectionRange(cursor,end);
 updateInputCount();
 $('#microphone-mode').value='append';
},onComplete:()=>{
 $('#source-text').focus();
 $('#microphone-status').textContent=$('#source-text').value.length<=6000?'Mətn hazırdır. Lazım olan düzəlişləri edin, sonra «Tərcümə et» düyməsinə basın.':'Bütün sözlər saxlanıldı. Mətn 6 000 işarədən uzundur; tərcümə üçün hissələrə ayırın.';
 placeholder('Eşidilən mətni yoxlayın.','Adları, rəqəmləri və cümlələrin mənasını yoxladıqdan sonra tərcümə edin.');
}});
function cancelMicrophone(){if(microphone?.active){microphone.abort();$('#microphone-status').textContent='Dinləmə dayandırıldı. Yazılan mətn və düzəlişləriniz saxlanıldı.';}}
let collectionSnapshot;
function syncSavedCollection(){
 try{
  const raw=localStorage.getItem('soz-collection-v1');
  if(raw===collectionSnapshot)return false;
  const parsed=JSON.parse(raw||'null');
  if(parsed===null)saved={ids:[],custom:[]};
  else if(parsed&&Array.isArray(parsed.ids)&&Array.isArray(parsed.custom)){
   saved={ids:[...new Set(parsed.ids.filter(x=>typeof x==='string'&&(!data||byId.has(x))))],custom:parsed.custom.filter(x=>x&&typeof x.id==='string'&&x.id.startsWith('custom-')&&typeof x.az==='string'&&typeof x.en==='string'&&x.az.length<=6000&&x.en.length<=24000)};
  }else return false;
  collectionSnapshot=raw;return true;
 }catch{return false;}
}
syncSavedCollection();
window.addEventListener('storage',event=>{
 if((event.key==='soz-collection-v1'||event.key===null)&&syncSavedCollection()&&data){
  updateSavedUI();
  if(dialogId){if(byId.has(dialogId)||saved.custom.some(item=>item.id===dialogId))showDetails(dialogId,false);else{$('#detail-dialog').close();dialogId=null;}}
 }
});

function toast(message,duration=3400){$('#toast').textContent=message;$('#toast').classList.add('visible');clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('#toast').classList.remove('visible'),duration);}
function persist(){try{const raw=JSON.stringify(saved);localStorage.setItem('soz-collection-v1',raw);collectionSnapshot=raw;return true;}catch{toast('Brauzer yaddaşı əlçatan deyil. Seçimləriniz yalnız bu ziyarət ərzində qalacaq.');return false;}}
function allSaved(){return [...saved.ids.map(id=>byId.get(id)).filter(Boolean),...saved.custom];}
function isSaved(item){return !!item&&(saved.ids.includes(item.id)||saved.custom.some(x=>x.id===item.id||(x.az===item.az&&x.en===item.en)));}
function updateSavedUI(){const count=allSaved().length;$('#saved-count').textContent=count;$$('[data-save]').forEach(button=>{const item=byId.get(button.dataset.save)||saved.custom.find(x=>x.id===button.dataset.save);const active=isSaved(item);button.classList.toggle('is-saved',active);button.setAttribute('aria-pressed',String(active));button.setAttribute('aria-label',`${active?'Saxlanılanlardan sil':'Saxla'}: ${item?.en||'söz'}`);});if(current){const active=isSaved(current);$('#save-output').classList.toggle('is-saved',active);$('#save-output').setAttribute('aria-pressed',String(active));$('#save-output').setAttribute('aria-label',active?'Tərcüməni saxlanılanlardan sil':'Tərcüməni saxla');}if(page==='saved')renderSaved();}
function toggleSave(item){if(!item)return;syncSavedCollection();const existed=isSaved(item);if(existed){saved.ids=saved.ids.filter(x=>x!==item.id);saved.custom=saved.custom.filter(x=>x.id!==item.id&&!(x.az===item.az&&x.en===item.en));}else if(byId.has(item.id)){saved.ids.push(item.id);}else{const custom={id:item.id||`custom-${Date.now()}-${Math.random().toString(16).slice(2)}`,az:item.az,en:item.en,category:'custom',level:'Online',pos:'machine translation',machine:true};saved.custom.push(custom);item.id=custom.id;}const stored=persist();updateSavedUI();if(dialogId===item.id){if(existed&&!byId.has(item.id)){$('#detail-dialog').close();dialogId=null;}else showDetails(item.id,false);}if(stored)toast(existed?'Saxlanılanlardan silindi.':'Saxlanılanlara əlavə edildi.');}
function categoryName(id){return data.categories.find(c=>c.id===id)?.az||(id==='custom'?'Onlayn tərcümə':'Sözlər');}
function safeURL(value){try{const u=new URL(value);return ['https:','http:'].includes(u.protocol)?esc(u.href):'';}catch{return '';}}

function cancelPending(){sequence++;if(pending)pending.abort();pending=null;setLoading(false);}
function updateInputCount(){const length=$('#source-text').value.length;$('#char-count').textContent=`${length.toLocaleString('az')} / 6 000`;$('#char-count').classList.toggle('over-limit',length>6000);$('#source-text').setAttribute('aria-invalid',String(length>6000));}
function setLoading(value){$('.translator').classList.toggle('loading',value);$('#translate-button').disabled=value||!data||Boolean(microphone?.active);$('#cancel-translation').hidden=!value;$('#translate-button').innerHTML=value?'Tərcümə olunur…':'Tərcümə et <span aria-hidden="true">↗</span>';$('#output').setAttribute('aria-busy',String(value));}
function placeholder(message='Tərcümə burada görünəcək.',note='Söz və ya ifadə yazın. Yeni mətn üçün «Tərcümə et» düyməsinə basın.'){
 if(speechButton===$('#speak-output')||speechButton===$('#slow-output')||speechButton===$('#speak-output-example'))speech.stop();
 current=null;currentTranslation=null;currentMatches=[];
 $('#output').textContent=message;$('#output').lang='az';$('#output').classList.add('placeholder');
 $('#translation-meta').textContent='';$('#translation-meta').classList.remove('machine');
 $('#translation-note').textContent=note;$('#translation-actions').hidden=true;
 $('#translation-senses').hidden=true;$('#translation-example').hidden=true;$('#audio-preference-summary').hidden=true;
}
function renderTranslation(item,matches=[item],selectedEnglish=''){
 speech.stop();current=item;currentMatches=matches;
 currentTranslation=translationView(item,{direction,sourceText:$('#source-text').value,selectedEnglish});
 const {output,english,meanings,displayExample:example}=currentTranslation;
 const isPhrase=!!item.register,machine=!!item.machine;
 $('#output').textContent=output;$('#output').lang=direction==='az-en'?'en':'az';$('#output').classList.remove('placeholder');
 $('#translation-meta').innerHTML='<span class="dot"></span>'+(machine?'AVTOMATİK TƏRCÜMƏ · MƏNANI YOXLAYIN':isPhrase?'TOPLUDAN İFADƏ · '+esc(registerName(item.register)):'SÖZ TOPLUSU · '+esc(partOfSpeech(item.pos)));
 $('#translation-meta').classList.toggle('machine',machine);
 const choices=$('#translation-senses');choices.hidden=meanings.length<2;
 choices.innerHTML=meanings.length>1?'<span>Mənaya uyğun ingiliscə qarşılığı seçin</span><div class="meaning-options" role="group" aria-label="İngiliscə mənalar">'+meanings.map((meaning,index)=>`<button data-meaning="${index}" lang="en" aria-pressed="${meaning===english}">${esc(meaning)}</button>`).join('')+'</div>':'';
 let notes=item.noteAz||'';
 if(machine)notes='Avtomatik tərcümədir. Məna və qrammatika səhvləri ola bilər; vacib mətni dili yaxşı bilən biri ilə yoxlayın.';
 else if(direction==='en-az'&&matches.length>1)notes=`Digər qarşılıqlar: ${matches.slice(1,5).map(x=>x.az).join(' · ')}. ${notes}`;
 $('#translation-note').textContent=notes;
 $('#output-source').textContent=machine?'MyMemory':isPhrase?'Söz · ifadələr':'Söz · lüğət';
 $('#translation-actions').hidden=false;$('#audio-preference-summary').hidden=false;
 $('#translation-example').hidden=!example;
 $('#output-example-en').textContent=example?.en||'';
 $('#output-example-az').textContent=example?.az||'';
 $('#output-example-note').textContent=example?.noteAz||'';
 $('#output-example-note').hidden=!example?.noteAz;
 updateSavedUI();updateSpeechButtons();
}
function refreshLocal(){const text=$('#source-text').value;updateInputCount();const matches=data?exactMatches(data,text,direction):[];if(matches.length){renderTranslation(matches[0],matches);return true;}placeholder(text.trim()?'Tərcüməyə hazırdır.':'Tərcümə burada görünəcək.',text.trim()?'Mətn topluda tapılmadı. Bu mətni MyMemory xidmətinə göndərmək üçün «Tərcümə et» düyməsinə basın.':'Söz və ya ifadə yazın. Yeni mətn üçün «Tərcümə et» düyməsinə basın.');return false;}
function inputChanged(){if(microphone?.active){dictationHasText=true;updateInputCount();return;}if(speechButton===$('#speak-output'))speech.stop();cancelPending();clearTimeout(typingTimer);updateInputCount();placeholder('Topluda axtarılır…','');typingTimer=setTimeout(refreshLocal,140);}
async function translate(){
 if(!data||microphone?.active)return;clearTimeout(typingTimer);cancelPending();if(refreshLocal())return;
 const text=$('#source-text').value.trim();if(!text){$('#source-text').focus();return;}
 let chunks;try{chunks=splitTranslationText(text);}catch(error){placeholder('Mətni yoxlayın.',error.message);return;}
 const id=sequence,activeDirection=direction;pending=new AbortController();const controller=pending;setLoading(true);placeholder('Uyğun qarşılıq axtarılır…',chunks.length>1?'Uzun mətn hissələrlə tərcümə olunur. Məna əlaqələrini nəticədə yoxlayın.':'Onlayn tərcümə · MyMemory');
 try{
  const translatedParts=[];
  for(let i=0;i<chunks.length;i++){
   if(id!==sequence||activeDirection!==direction)return;
   $('#translate-button').textContent=chunks.length>1?`Tərcümə olunur · ${i+1} / ${chunks.length}`:'Tərcümə olunur…';
   const url=new URL('https://api.mymemory.translated.net/get');url.searchParams.set('q',chunks[i]);url.searchParams.set('langpair',activeDirection==='az-en'?'az|en':'en|az');url.searchParams.set('mt','1');
   const timer=setTimeout(()=>controller.abort(),18000);
   try{
    const response=await fetch(url,{signal:controller.signal,credentials:'omit',referrerPolicy:'no-referrer'});
    if(id!==sequence)return;
    if(!response.ok)throw new Error(response.status===429?'Onlayn xidmətin gündəlik limiti dolub. Mətniniz saxlanılıb.':'Onlayn xidmət hazırda işləmir. Mətniniz saxlanılıb; sonra yenidən cəhd edin.');
    const payload=await response.json();if(id!==sequence)return;
    const translated=selectOnlineTranslation(payload,chunks[i],activeDirection);
    translatedParts.push(new DOMParser().parseFromString(translated,'text/html').documentElement.textContent||translated);
   }finally{clearTimeout(timer);}
  }
  if(id!==sequence||activeDirection!==direction)return;
  const translated=translatedParts.join(' ');
  renderTranslation({id:`custom-${Date.now()}-${Math.random().toString(16).slice(2)}`,az:activeDirection==='az-en'?text:translated,en:activeDirection==='az-en'?translated:text,machine:true});
  if(chunks.length>1)$('#translation-note').textContent+=' Uzun mətn hissələrlə tərcümə edilib; cümlələr arasındakı məna əlaqələrini yoxlayın.';
 }catch(error){if(id!==sequence)return;placeholder('Tərcüməni tamamlamaq mümkün olmadı.',error.name==='AbortError'?'Xidmət vaxtında cavab vermədi. Mətniniz saxlanılıb; yenidən cəhd edin.':error instanceof TypeError?'İnternet bağlantısını yoxlayın. Mətniniz saxlanılıb.':error.message||'Yenidən cəhd edin.');}
 finally{if(id===sequence){pending=null;setLoading(false);}}
}
function usePhrase(text,item=null){
 cancelPending();
 clearTimeout(typingTimer);
 setDirection('az-en');
 $('#source-text').value=text;
 if(item){
  updateInputCount();
  const matches=exactMatches(data,text,direction).filter(match=>match.id!==item.id);
  renderTranslation(item,[item,...matches]);
 }else refreshLocal();
 location.hash='translate';
}
function setDirection(value){
 cancelMicrophone();
 speech.stop();
 direction=value;
 const forward=value==='az-en';
 $('#input-code').textContent=forward?'AZ':'EN';
 $('#output-code').textContent=forward?'EN':'AZ';
 $('#input-language').textContent=forward?'Azərbaycan dili':'İngilis dili';
 $('#output-language').textContent=forward?'İngilis dili':'Azərbaycan dili';
 $('#direction-label').textContent=forward?'Azərbaycan dilindən ingilis dilinə':'İngilis dilindən Azərbaycan dilinə';
 $('#source-text').lang=forward?'az':'en';
 $('#microphone-panel').hidden=!forward;
 $('.keyboard').style.visibility=forward?'visible':'hidden';
}
function swap(){const previous=currentTranslation?.output??$('#source-text').value;cancelPending();clearTimeout(typingTimer);setDirection(direction==='az-en'?'en-az':'az-en');$('#source-text').value=previous;refreshLocal();$('#source-text').focus();}
function updateSpeechState({status}){
 const button=speechButton;
 if(!button)return;
 const active=status==='starting'||status==='speaking';
 button.classList.toggle('is-speaking',active);
 button.setAttribute('aria-pressed',String(active));
 button.setAttribute('aria-busy',String(status==='starting'));
 button.setAttribute('aria-label',active?'Səsləndirməni dayandır':button.dataset.listenLabel||'İngiliscə dinlə');
 const label=button.querySelector('[data-listen-text]');if(label)label.textContent=active?'Dayandır':button.dataset.listenText||'Dinlə';
 button.title=active?'Səsləndirməni dayandır':'İngiliscə dinlə';
 if(!active)speechButton=null;
}
function showSpeechError(code){
 const message=code==='unsupported'?'Bu brauzerdə səs əlçatan deyil. Səhifəni Safari və ya Chrome-da açıb yenidən dinləyin.':code==='not-allowed'?'Səsləndirmə bloklandı. Dinləmə düyməsinə yenidən toxunun. Alınmasa, səhifəni Safari və ya Chrome-da açın.':['voice-unavailable','language-unavailable'].includes(code)?'İngilis dili səsi yüklənmədi. Yenidən cəhd edin və ya səhifəni Safari və ya Chrome-da açın.':'Səs başlamadı və ya yarımçıq dayandı. Yenidən toxunun; alınmasa, səhifəni Safari və ya Chrome-da açın.';
 const dialogError=$('dialog[open] [data-audio-error]');
 if(dialogError){dialogError.textContent=message;dialogError.hidden=false;}
 toast(message,9000);
}
function speak(text,button,overrides={}){
 cancelMicrophone();
 if(speechButton===button){speech.stop();return;}
 speech.stop();
 $$('[data-audio-error]').forEach(el=>{el.hidden=true;el.textContent='';});
 speechButton=button;
 if(button&&!button.dataset.listenLabel)button.dataset.listenLabel=button.getAttribute('aria-label')||'İngiliscə dinlə';
 const label=button?.querySelector('[data-listen-text]');if(label&&!button.dataset.listenText)button.dataset.listenText=label.textContent;
 if(!speech.play(text,overrides))updateSpeechState({status:'idle'});
}
function updateSpeechButtons(){
 if(speechButton&&!speechButton.isConnected)speech.stop();
 const message=canSpeakEnglish(window)?'İngiliscə dinlə':'Səsi dinləmək üçün Safari və ya Chrome-da açın';
 [$('#speak-output'),$('#slow-output'),$('#speak-output-example'),$('#preview-voice'),...$$('[data-speak],[data-speak-example],[data-speak-text],[data-number-speak]')].forEach(button=>{
  // Do not disable audio just because voices have not been enumerated yet.
  button.disabled=false;
  if(!button.dataset.listenLabel)button.dataset.listenLabel=button.getAttribute('aria-label')||'İngiliscə dinlə';
  button.title=button===speechButton?'Səsləndirməni dayandır':message;
  button.setAttribute('aria-pressed',String(button===speechButton));
 });
}
function syncSoundSettings(){
 $('#speech-accent').value=audioSettings.accent;$('#speech-rate').value=String(audioSettings.rate);
 const available=englishVoices(speech.voices(),audioSettings.accent);
 const voiceId=voice=>voice.voiceURI||voice.name;
 $('#speech-voice').innerHTML='<option value="">Avtomatik · təbii səsə üstünlük</option>'+available.map(voice=>`<option value="${esc(voiceId(voice))}">${esc(voice.name)}${voice.localService?'':' · onlayn'}</option>`).join('');
 $('#speech-voice').value=available.some(voice=>voiceId(voice)===audioSettings.voiceURI)?audioSettings.voiceURI:'';
 const selected=chooseEnglishVoice(available,audioSettings);
 $('#speech-voice-note').textContent=!canSpeakEnglish(window)?'Bu brauzerdə səs əlçatan deyil. Səhifəni Safari və ya Chrome-da açın.':selected?`Hazırkı səs: ${selected.name}. «Səsi yoxla» düyməsi ilə dinləyin.${selected.localService?'':' Bu onlayn səs üçün internet lazım ola bilər.'}`:'Bu aksent üçün səs siyahısı hazır deyil. Dinləmə aktivdir; cihaz uyğun səsi seçməyə çalışacaq.';
 $('#audio-preference-summary').textContent=`${audioSettings.accent==='en-GB'?'Britaniya':'Amerika'} · ${audioSettings.rate===.8?'yavaş':audioSettings.rate===.95?'rahat':'normal'} sürət · ayarları dəyiş`;
}
function saveSoundSettings(changes){
 speech.stop();audioSettings=speechPreferences({...audioSettings,...changes});
 try{localStorage.setItem('soz-audio-v1',JSON.stringify(audioSettings));}catch{toast('Səs seçiminiz yalnız bu ziyarət üçün yadda qaldı.');}
 syncSoundSettings();
 if(page==='topics'&&learningTopic==='numbers'){renderNumberResult();renderNumberExamples();}
}
async function copy(text){try{await navigator.clipboard.writeText(text);toast('Tərcümə köçürüldü.');}catch{toast('Burada avtomatik köçürmə əlçatan deyil. Mətni seçərək köçürə bilərsiniz.');}}

function renderHome(){
 $('#home-topics').innerHTML=topicDefinitions.map(topic=>`<a class="topic-card" href="#topics/${topic.id}"><span class="topic-icon" aria-hidden="true">${topic.symbol}</span><span class="topic-info"><strong>${esc(topic.az)}</strong><small>${esc(topic.count)}</small></span><span class="topic-arrow" aria-hidden="true">↗</span></a>`).join('');
 $('#vocab-count').textContent=`${data.entries.length.toLocaleString('az')} söz · ${data.phrases.length} ifadə`;
 $('#about-count').textContent=`Topluda ${data.entries.length.toLocaleString('az')} söz və ${data.phrases.length} ifadə var. Onlardan ${dailyPhrases(data).length}-u gündəlik cümlələr bölməsindədir. Aylar, fəsillər və rənglər ayrıca öyrənmə mövzularında verilir. Saylar aləti 1-dən 1 000 000-a qədər bütün tam ədədləri əhatə edir.`;
 $('#guide-topic').innerHTML=guideGroups.map((g,i)=>`<option value="${g.id}">${i+1}. ${esc(g.title)}</option>`).join('');
 $('#reference-list').innerHTML=data.references.map(r=>`<div class="reference"><a href="${safeURL(r.url)}" target="_blank" rel="noopener noreferrer">${esc(r.titleAz||r.title)} ↗</a>${r.noteAz?`<small>${esc(r.noteAz)}</small>`:''}</div>`).join('');
}
function renderTopics(){
 if(!data)return;
 const topic=topicDefinitions.find(item=>item.id===learningTopic)||topicDefinitions[0];
 if(!$('#learning-topics').innerHTML)$('#learning-topics').innerHTML=topicDefinitions.map(item=>`<a href="#topics/${item.id}" data-learning-topic="${item.id}"><span class="topic-nav-symbol" aria-hidden="true">${item.symbol}</span><span><strong>${esc(item.az)}</strong><small lang="en">${esc(item.en)}</small></span></a>`).join('');
 $$('[data-learning-topic]').forEach(link=>{if(link.dataset.learningTopic===topic.id)link.setAttribute('aria-current','page');else link.removeAttribute('aria-current');});
 $('#topic-title').textContent=topic.az;$('#topic-english').textContent=topic.en;$('#topic-note').textContent=topic.note;
 $('#topic-study-grid').hidden=topic.id==='numbers';$('#number-learning').hidden=topic.id!=='numbers';
 $('#topic-study-grid').innerHTML=topicItems(data,topic.id).map(item=>renderTopicCard(item,{topic:topic.id,saved:isSaved(item)})).join('');
 if(topic.id==='numbers'){renderNumberResult();renderNumberExamples();}
 updateSpeechButtons();
}
function renderNumberResult(){
 const number=parseLearningNumber($('#number-input').value);currentNumber=number;
 $('#number-input').setAttribute('aria-invalid',String(number===null));
 $('#number-error').hidden=number!==null;
 $('#number-error').textContent=number===null?'1-dən 1 000 000-a qədər tam ədəd yazın. Kəsrlər və mənfi ədədlər qəbul edilmir.':'';
 $('#number-result').hidden=number===null;$('#number-actions').hidden=number===null;
 if(number===null){speech.stop();return;}
 $('#number-numeral').textContent=formatNumber(number);
 $('#number-english').textContent=numberToEnglish(number,audioSettings.accent);
 $('#number-az').textContent=numberToAzerbaijani(number);
 $('#number-variant').textContent=audioSettings.accent==='en-GB'?'Britaniya ingiliscəsi · yazılış və oxunuş':'Amerika ingiliscəsi · yazılış və oxunuş';
 $('#previous-number').disabled=number===1;$('#next-number').disabled=number===MAX_NUMBER;
}
function renderNumberExamples(){
 const selected=numberGroups.find(group=>group.id===$('#number-group').value)||numberGroups[0];
 $('#number-examples').innerHTML=selected.values.map(number=>`<article class="number-example"><button class="number-example-text" data-number="${number}" data-number-scroll="true" aria-label="${formatNumber(number)} ədədini aç"><strong>${formatNumber(number)}</strong><span lang="en">${esc(numberToEnglish(number,audioSettings.accent))}</span><small lang="az">${esc(numberToAzerbaijani(number))}</small></button><button class="icon-button" data-number-speak="${number}" aria-label="İngiliscə dinlə: ${esc(numberToEnglish(number,audioSettings.accent))}">${audioIcon}</button></article>`).join('');
 updateSpeechButtons();
}
function showNumber(number,scroll=false){
 if(!Number.isInteger(number)||number<1||number>MAX_NUMBER)return;
 speech.stop();$('#number-input').value=formatNumber(number);renderNumberResult();
 if(scroll){$('#number-form').scrollIntoView({block:'center'});$('#number-input').focus({preventScroll:true});}
}
function renderDaily(){
 if(!data)return;
 const query=$('#daily-search').value.trim();
 const phrases=dailyPhrases(data,dailyCategory,item=>searchMatches(item,query));
 const group=dailyGroups.find(item=>item.id===dailyCategory);
 if(!$('#daily-categories').innerHTML)$('#daily-categories').innerHTML=[{id:'all',az:'Hamısı'},...dailyGroups].map(item=>`<button data-daily-group="${item.id}" aria-pressed="${item.id===dailyCategory}">${esc(item.az)}<span>${dailyPhrases(data,item.id).length}</span></button>`).join('');
 $$('[data-daily-group]').forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.dailyGroup===dailyCategory)));
 $('#daily-group-title').textContent=group?.az||'Bütün gündəlik cümlələr';
 $('#daily-group-hint').textContent=group?.hint||'Vəziyyət seçin və ya axtarışdan istifadə edin.';
 $('#daily-count').textContent=`${phrases.length} cümlə${query?' tapıldı':''}`;
 $('#daily-grid').innerHTML=phrases.slice(0,visibleDaily).map(item=>renderStudyCard({...item,en:primaryEnglish(item.en),exampleEn:undefined,exampleAz:undefined},{saved:isSaved(item),category:dailyGroups.find(group=>group.id===item.dailyGroup)?.az||'Gündəlik cümlələr'})).join('')||empty('Uyğun cümlə tapılmadı.','Başqa söz yazın və ya bütün vəziyyətlər üzrə axtarın.','<button class="secondary-button" data-action="reset-daily">Axtarışı və filtrləri təmizlə</button>');
 $('#load-more-daily').hidden=phrases.length<=visibleDaily;updateSpeechButtons();
}
function renderCategories(type){
 const selected=type==='dictionary'?dictionaryCategory:phraseCategory;
 const existing=type==='dictionary'?$('#dictionary-topic'):$('#phrase-categories');
 if(existing.dataset.ready==='true'){if(type==='dictionary'){existing.value=selected;}else{$$('[data-filter="phrases"]').forEach(button=>{const active=button.dataset.category===selected;button.classList.toggle('active',active);button.setAttribute('aria-pressed',String(active));});}return;}
 existing.dataset.ready='true';
 const source=type==='dictionary'?data.entries:data.phrases;
 const categories=[{id:'all',az:'Bütün mövzular'},...data.categories.filter(c=>source.some(e=>e.category===c.id))];
 if(type==='dictionary'){$('#dictionary-topic').innerHTML=categories.map(c=>`<option value="${esc(c.id)}">${esc(c.az)}</option>`).join('');$('#dictionary-topic').value=selected;return;}
 $('#phrase-categories').innerHTML=categories.map(c=>`<button data-filter="phrases" data-category="${esc(c.id)}" class="${selected===c.id?'active':''}" aria-pressed="${selected===c.id}">${esc(c.az)}</button>`).join('');
}
function card(item){return renderStudyCard(item,{saved:isSaved(item),category:categoryName(item.category)});}
function empty(title,body,action=''){return `<div class="empty-state"><h3>${esc(title)}</h3><p>${esc(body)}</p>${action}</div>`;}
function renderDictionary(){if(!data)return;const query=$('#dictionary-search').value.trim(),level=$('#level-filter').value;const entries=rankLearningEntries(data.entries.filter(e=>(dictionaryCategory==='all'||e.category===dictionaryCategory)&&(level==='all'||e.level===level)&&(!$('#new-vocabulary-only').checked||e.vocabularyBatch==='everyday-01')&&searchMatches(e,query)),query);$('#dictionary-count').textContent=`${entries.length.toLocaleString('az')} söz${query?' tapıldı':''}`;$('#word-grid').innerHTML=entries.slice(0,visibleWords).map(e=>card(e)).join('')||empty('Uyğun söz tapılmadı.','Başqa yazılışla axtarın və ya seçdiyiniz filtrləri təmizləyin.','<button class="secondary-button" data-action="reset-dictionary">Axtarışı və filtrləri təmizlə</button>');$('#load-more').hidden=entries.length<=visibleWords;renderCategories('dictionary');updateSpeechButtons();}
function renderPhrases(){if(!data)return;const query=$('#phrase-search').value.trim(),register=$('#register-filter').value;const phrases=data.phrases.filter(e=>(phraseCategory==='all'||e.category===phraseCategory)&&(register==='all'||e.register===register)&&searchMatches(e,query));$('#phrase-count').textContent=`${phrases.length} ifadə`;$('#phrase-grid').innerHTML=phrases.slice(0,visiblePhrases).map(e=>card(e)).join('')||empty('Uyğun ifadə tapılmadı.','Daha qısa mətnlə axtarın və ya başqa mövzu seçin.','<button class="secondary-button" data-action="reset-phrases">Axtarışı və filtrləri təmizlə</button>');$('#load-more-phrases').hidden=phrases.length<=visiblePhrases;renderCategories('phrases');updateSpeechButtons();}
function renderGuide(){if(!data)return;const requested=location.hash.split('/')[1];const group=guideGroups.find(g=>g.id===requested)||guideGroups[0];$('#guide-topic').value=group.id;$('#guide-title').textContent=group.title;$('#guide-note').textContent=group.note;$('#guide-cards').innerHTML=guideItems(data,group).map(card).join('');$('#guide-source').innerHTML=group.pages.map(p=>`<a href="${guideSource}#page=${p}" target="_blank" rel="noopener noreferrer">PDF · səhifə ${p} ↗</a>`).join(' · ');const index=guideGroups.indexOf(group);$('#guide-progress').textContent=`Dərs ${index+1} / ${guideGroups.length} · 6 söz və ifadə`;$('#guide-previous').hidden=index===0;$('#guide-previous').setAttribute('href',`#guide/${guideGroups[Math.max(0,index-1)].id}`);$('#guide-next').hidden=index===guideGroups.length-1;$('#guide-next').setAttribute('href',`#guide/${guideGroups[(index+1)%guideGroups.length].id}`);updateSpeechButtons();}
function renderSaved(){if(!data)return;const query=$('#saved-search').value.trim();const items=allSaved().filter(e=>searchMatches(e,query));$('#saved-grid').innerHTML=items.map(e=>card(e)).join('')||empty(query?'Uyğun saxlanılan söz tapılmadı.':'Söz toplunuzu yaradın.',query?'Başqa söz axtarın və ya axtarışı təmizləyin.':'Söz, ifadə və ya tərcümənin yanındakı yadda saxlama işarəsinə basın. Seçimləriniz burada görünəcək.',query?'':'<a class="primary-button" href="#dictionary">Sözləri öyrən <span>↗</span></a>');updateSpeechButtons();}
let lastLessonHash='';
function route(){
 cancelMicrophone();speech.stop();const previousPage=page;const lessonChanged=page==='guide'&&location.hash!==lastLessonHash;
 const [hash,topic]=location.hash.slice(1).split('/');
 page=['translate','topics','dictionary','daily','phrases','saved','guide'].includes(hash)?hash:'translate';
 if(previousPage!==page&&pending){cancelPending();placeholder('Tərcümə dayandırıldı.','Mətniniz saxlanıldı. Yenidən tərcümə edə bilərsiniz.');}
 if(page==='topics'&&topic)learningTopic=topicDefinitions.some(item=>item.id===topic)?topic:'months';
 $$('.page').forEach(el=>{const active=el.id===page+'-page';el.hidden=!active;el.classList.toggle('active',active);});
 $$('.nav a').forEach(a=>{const active=a.dataset.page===(['phrases','guide'].includes(page)?'daily':page);a.classList.toggle('active',active);if(active)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');});
 document.title=`${{translate:'İngilis dilinə daha yaxın',topics:topicDefinitions.find(item=>item.id===learningTopic)?.az||'Mövzular',dictionary:'Sözlər',daily:'Gündəlik cümlələr',phrases:'Bütün ifadələr',guide:'Söhbət dərsləri',saved:'Saxlanılanlar'}[page]} — Söz`;
 if(page==='guide')renderGuide();if(page==='topics')renderTopics();if(page==='dictionary')renderDictionary();if(page==='daily')renderDaily();if(page==='phrases')renderPhrases();if(page==='saved')renderSaved();
 if(previousPage!==page)window.scrollTo(0,0);
 else if(page==='guide'&&lessonChanged){$('#guide-title').scrollIntoView({block:'start',behavior:'instant'});$('#guide-title').focus({preventScroll:true});}
 if(page==='guide')lastLessonHash=location.hash;
 if(page==='dictionary'&&byId.has(topic))showDetails(topic);
}
function showDetails(id,open=true){const item=byId.get(id)||saved.custom.find(x=>x.id===id);if(!item)return;if(open){cancelMicrophone();speech.stop();}dialogId=id;const baseReference=data.references.find(r=>r.id===item.source);const reference=item.sourceUrl&&baseReference?{...baseReference,url:item.sourceUrl,titleAz:item.source==='peacecorps'?`Peace Corps vəsaiti — ${item.az}`:`AZLEKS — ${item.az} · lüğət maddəsi`}:baseReference;const alternatives=item.machine?[]:englishSenses(item.en).slice(1);$('#detail-content').innerHTML=`<div class="eyebrow">${esc(categoryName(item.category))} · ${esc(item.register?registerName(item.register):levelName(item.level))}</div><h2 id="detail-title" class="detail-title" lang="en">${esc(item.machine?item.en:primaryEnglish(item.en))}</h2><div class="detail-pos">${esc(partOfSpeech(item.pos||(item.register?'phrase':'machine translation')))}</div><p class="detail-meaning" lang="az">${esc(item.az)}</p>${alternatives.length?`<p class="detail-alternatives">Digər ingiliscə qarşılıqlar: <span lang="en">${esc(alternatives.join(' · '))}</span></p>`:''}${item.noteAz?`<div class="detail-note" lang="az">${esc(item.noteAz)}</div>`:''}${item.machine?'<div class="detail-note">MyMemory xidmətindən avtomatik tərcümədir. Mənada uyğunsuzluq və ya səhvlər ola bilər.</div>':''}${item.exampleAz&&item.exampleEn?`<div class="detail-example"><span>CÜMLƏDƏ İŞLƏNMƏSİ</span>${exampleMeaningNote(item)?`<small class="example-usage">${esc(exampleMeaningNote(item))}</small>`:''}<p lang="en">${esc(item.exampleEn)}</p><small lang="az">${esc(item.exampleAz)}</small>${item.exampleNoteAz?`<small class="example-usage">${esc(item.exampleNoteAz)}</small>`:''}<button class="example-audio" data-speak-example="${esc(item.id)}" data-lang="en" aria-label="İngiliscə nümunə cümləsini dinlə">${audioIcon} Cümləni dinlə</button></div>`:''}<div class="detail-actions"><button class="primary-button" data-save-detail="${esc(item.id)}">${isSaved(item)?'Saxlanılıb · Sil':'Saxlanılanlara əlavə et'}</button><button class="secondary-button" data-speak="${esc(item.id)}" data-lang="en">İngiliscə dinlə</button><button class="secondary-button" data-use="${esc(item.id)}">Tərcümədə aç ↗</button></div><p class="speech-error" data-audio-error role="status" hidden></p>${reference?`<p class="detail-reference">İstifadə olunan mənbə: <a href="${safeURL(reference.url)}" target="_blank" rel="noopener noreferrer">${esc(reference.titleAz||reference.title)}</a></p>`:''}`;if(open&&!$('#detail-dialog').open)$('#detail-dialog').showModal();updateSpeechButtons();}

document.addEventListener('click',event=>{const button=event.target.closest('button,[data-topic]');if(!button)return;const {action,letter,try:tryText,topic,filter,category,save,detail,saveDetail,speak:speakId,speakExample,use,word}=button.dataset;
 if(action==='sound-settings'){cancelMicrophone();speech.stop();syncSoundSettings();$('#sound-dialog').showModal();return;}
 if(action==='about'){cancelMicrophone();speech.stop();$('#about-dialog').showModal();return;}if(action==='close-dialog'){button.closest('dialog').close();dialogId=null;return;}
 if(!data)return;
 if(button.dataset.speakText){speak(button.dataset.speakText,button);return;}
 if(button.dataset.number){showNumber(Number(button.dataset.number),button.dataset.numberScroll==='true');return;}
 if(button.dataset.numberSpeak){const number=Number(button.dataset.numberSpeak);if(Number.isInteger(number)&&number>=1&&number<=MAX_NUMBER)speak(numberToEnglish(number,audioSettings.accent),button);return;}
 if(button.dataset.dailyGroup){dailyCategory=dailyGroups.some(group=>group.id===button.dataset.dailyGroup)?button.dataset.dailyGroup:'all';visibleDaily=24;speech.stop();renderDaily();return;}
 if(action==='reset-daily'){$('#daily-search').value='';dailyCategory='all';visibleDaily=24;speech.stop();renderDaily();return;}
 if(button.dataset.meaning!==undefined&&current&&currentTranslation){const meaning=currentTranslation.meanings[Number(button.dataset.meaning)];if(meaning)renderTranslation(current,currentMatches,meaning);return;}
 if(letter){const input=$('#source-text');input.focus();const start=input.selectionStart,end=input.selectionEnd;if(input.value.length-(end-start)>=6000)return;input.setRangeText(letter,start,end,'end');inputChanged();}
 if(tryText)usePhrase(tryText);
 if(topic){dictionaryCategory=topic;$('#dictionary-search').value='';$('#level-filter').value='all';$('#new-vocabulary-only').checked=false;visibleWords=24;location.hash='dictionary';renderDictionary();}
 if(filter){if(filter==='dictionary'){dictionaryCategory=category;visibleWords=24;renderDictionary();}else{phraseCategory=category;visiblePhrases=24;renderPhrases();}}
 if(save||saveDetail){const id=save||saveDetail;toggleSave(byId.get(id)||saved.custom.find(x=>x.id===id));}
 if(detail)showDetails(detail);
 if(speakId){const item=byId.get(speakId)||saved.custom.find(x=>x.id===speakId);if(item)speak(pronunciationText(item),button);}
 if(speakExample){const item=byId.get(speakExample)||saved.custom.find(x=>x.id===speakExample);if(item?.exampleEn)speak(pronunciationText(item,true),button);}
 if(use){const item=byId.get(use)||saved.custom.find(x=>x.id===use);if(item){$('#detail-dialog').close();dialogId=null;usePhrase(item.az,item);}}
 if(action==='featured'){const found=data.entries.find(e=>normalize(e.az)===normalize(word));if(found)showDetails(found.id);}
 if(action==='reset-dictionary'){$('#dictionary-search').value='';$('#level-filter').value='all';$('#new-vocabulary-only').checked=false;dictionaryCategory='all';visibleWords=24;renderDictionary();}
 if(action==='reset-phrases'){$('#phrase-search').value='';$('#register-filter').value='all';phraseCategory='all';visiblePhrases=24;renderPhrases();}
});
$('#microphone-button').addEventListener('click',()=>{
 if(!data)return;
 if(microphone.active){microphone.stop();return;}
 if(!supportsMicrophone(window)){$('#microphone-status').textContent=microphoneError(window.isSecureContext===false?'insecure':'unsupported');return;}
 cancelPending();clearTimeout(typingTimer);setDirection('az-en');speech.stop();dictationHasText=$('#microphone-mode').value==='append';
 // Recognition starts inside this explicit tap; audio never starts on page load.
 placeholder('Səsli mətn gözlənilir.','Dinləmə bitdikdən sonra eşidilən mətni yoxlayıb tərcümə edin.');
 microphone.start();
});
$('#microphone-cancel').addEventListener('click',cancelMicrophone);
$('#microphone-mode').value='replace';
if(!supportsMicrophone(window))$('#microphone-status').textContent=microphoneError('unsupported');
$('#source-text').addEventListener('input',inputChanged);
$('#source-text').addEventListener('keydown',e=>{if(e.key==='Enter'&&(e.metaKey||e.ctrlKey)){e.preventDefault();translate();}});
$('#translate-button').addEventListener('click',translate);
$('#cancel-translation').addEventListener('click',()=>{cancelPending();placeholder('Tərcümə dayandırıldı.','Mətniniz saxlanıldı. Yenidən tərcümə edə bilərsiniz.');});
$('#clear-input').addEventListener('click',()=>{cancelMicrophone();cancelPending();clearTimeout(typingTimer);$('#source-text').value='';refreshLocal();$('#source-text').focus();});
$('#swap').addEventListener('click',swap);
$('#copy-output').addEventListener('click',()=>{if(currentTranslation)copy(currentTranslation.output);});
$('#speak-output').addEventListener('click',event=>{if(currentTranslation)speak(currentTranslation.english,event.currentTarget);});
$('#slow-output').addEventListener('click',event=>{if(currentTranslation)speak(currentTranslation.english,event.currentTarget,{rate:.8});});
$('#speak-output-example').addEventListener('click',event=>{if(currentTranslation?.displayExample)speak(currentTranslation.displayExample.en,event.currentTarget);});
$('#speech-accent').addEventListener('change',event=>saveSoundSettings({accent:event.target.value,voiceURI:''}));
$('#speech-rate').addEventListener('change',event=>saveSoundSettings({rate:Number(event.target.value)}));
$('#speech-voice').addEventListener('change',event=>saveSoundSettings({voiceURI:event.target.value}));
$('#gentle-voice').addEventListener('click',()=>{saveSoundSettings({accent:'en-US',rate:.95,voiceURI:''});toast('Amerika aksenti və rahat temp seçildi. «Səsi yoxla» düyməsinə basın.');});
$('#preview-voice').addEventListener('click',event=>speak("Hello! Let's learn English together.",event.currentTarget));
$('#save-output').addEventListener('click',()=>toggleSave(current));
$('#dictionary-topic').addEventListener('change',event=>{dictionaryCategory=event.target.value;visibleWords=24;renderDictionary();});
$('#dictionary-search').addEventListener('input',debounce(()=>{visibleWords=24;renderDictionary();}));
$('#level-filter').addEventListener('change',()=>{visibleWords=24;renderDictionary();});
$('#guide-topic').addEventListener('change',event=>{location.hash=`guide/${event.target.value}`;});
$('#new-vocabulary-only').addEventListener('change',()=>{visibleWords=24;renderDictionary();});
$('#load-more').addEventListener('click',()=>{visibleWords+=24;renderDictionary();});
$('#phrase-search').addEventListener('input',debounce(()=>{visiblePhrases=24;renderPhrases();}));
$('#load-more-phrases').addEventListener('click',()=>{visiblePhrases+=24;renderPhrases();});
$('#register-filter').addEventListener('change',()=>{visiblePhrases=24;renderPhrases();});
$('#saved-search').addEventListener('input',renderSaved);
$('#number-input').value='1';
$('#number-group').innerHTML=numberGroups.map(group=>`<option value="${group.id}">${esc(group.az)}</option>`).join('');
$('#number-group').value=numberGroups[0].id;
$('#number-form').addEventListener('submit',event=>{event.preventDefault();speech.stop();renderNumberResult();});
$('#number-input').addEventListener('input',()=>{speech.stop();renderNumberResult();});
$('#number-group').addEventListener('change',()=>{speech.stop();renderNumberExamples();});
$('#listen-number').addEventListener('click',event=>{if(currentNumber!==null)speak(numberToEnglish(currentNumber,audioSettings.accent),event.currentTarget);});
$('#slow-number').addEventListener('click',event=>{if(currentNumber!==null)speak(numberToEnglish(currentNumber,audioSettings.accent),event.currentTarget,{rate:.8});});
$('#copy-number').addEventListener('click',()=>{if(currentNumber!==null)copy(`${formatNumber(currentNumber)}\n${numberToEnglish(currentNumber,audioSettings.accent)}\n${numberToAzerbaijani(currentNumber)}`);});
$('#previous-number').addEventListener('click',()=>{if(currentNumber!==null)showNumber(currentNumber-1);});
$('#next-number').addEventListener('click',()=>{if(currentNumber!==null)showNumber(currentNumber+1);});
$('#daily-search').addEventListener('input',debounce(()=>{visibleDaily=24;renderDaily();}));
$('#load-more-daily').addEventListener('click',()=>{visibleDaily+=24;renderDaily();});
$('#skip-main').addEventListener('click',event=>{event.preventDefault();$('#main').focus({preventScroll:true});$('#main').scrollIntoView({block:'start'});});
window.addEventListener('hashchange',route);
document.addEventListener('keydown',e=>{if(e.key==='/'&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&!e.isComposing&&!['INPUT','TEXTAREA','SELECT'].includes(document.activeElement.tagName)&&!$('dialog[open]')){e.preventDefault();location.hash='dictionary';route();$('#dictionary-search').focus();}});
$$('dialog').forEach(dialog=>{dialog.addEventListener('click',e=>{if(e.target===dialog){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close();}});dialog.addEventListener('close',()=>{if(dialog.id==='detail-dialog')dialogId=null;speech.stop();});});
window.addEventListener('pagehide',()=>{cancelMicrophone();speech.stop();});
document.addEventListener('visibilitychange',()=>{if(document.hidden){cancelMicrophone();speech.stop();}});
try{window.speechSynthesis?.addEventListener?.('voiceschanged',syncSoundSettings);}catch{}
window.addEventListener('pageshow',syncSoundSettings);
syncSoundSettings();
async function init(){setLoading(false);placeholder('Söz toplusu yüklənir…','');route();try{const response=await fetch('./data.json?v=complete-usage-1');if(!response.ok)throw new Error('data unavailable');data=await response.json();if(!Array.isArray(data.entries)||!Array.isArray(data.phrases)||!Array.isArray(data.categories)||!Array.isArray(data.references))throw new Error('bad data');byId=new Map([...data.entries,...data.phrases].map(e=>[e.id,e]));saved.ids=saved.ids.filter(id=>byId.has(id));renderHome();updateSavedUI();setLoading(false);setDirection('az-en');refreshLocal();route();mountDailyQuiz({data,speak,stop:()=>{cancelMicrophone();speech.stop();},host:window,doc:document});}catch(error){$('#load-error').hidden=false;$('#translate-button').disabled=true;placeholder('Söz toplusu yüklənmədi.','İnternet bağlantısı olduqda tətbiqi yenidən yükləyin.');}}
init();
