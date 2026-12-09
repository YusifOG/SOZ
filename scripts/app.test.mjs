// Event wiring in a simulated DOM. This is not a device/browser audio test.
import assert from 'node:assert/strict';
import test from 'node:test';
import fs from 'node:fs';
import vm from 'node:vm';
import * as core from '../dist/core.mjs';
import * as learning from '../dist/learning.mjs';
import * as speechModule from '../dist/speech.mjs';
import * as experience from '../dist/experience.mjs';
import * as numbers from '../dist/numbers.mjs';
import * as topics from '../dist/topics.mjs';
import * as quiz from '../dist/quiz.mjs';
import * as microphone from '../dist/microphone.mjs';
import * as guide from '../dist/guide.mjs';

const read=name=>fs.readFileSync(new URL(`../dist/${name}`,import.meta.url),'utf8');
const data=JSON.parse(read('data.json'));

async function app({withMicrophone=false,onlineReply=null,collection=null}={}){
 const nodes=new Map(),windowEvents={},documentEvents={},utterances=[],storage=new Map(),copied=[],recognizers=[],fetchCalls=[];
 let document;
 function element(id='',dataset={}){
  const attrs=new Map(),classes=new Set(),events={};
  const node={id,dataset,events,isConnected:true,disabled:false,hidden:false,open:false,value:'',textContent:'',innerHTML:'',style:{},tagName:'BUTTON',
   classList:{add:(...names)=>names.forEach(x=>classes.add(x)),remove:(...names)=>names.forEach(x=>classes.delete(x)),toggle:(name,active)=>active?classes.add(name):classes.delete(name)},
   setAttribute:(key,value)=>attrs.set(key,String(value)),getAttribute:key=>attrs.get(key),removeAttribute:key=>attrs.delete(key),
   addEventListener:(name,fn)=>(events[name]??=[]).push(fn),
   querySelector:selector=>selector==='[data-listen-text]'&&id==='speak-output'?label:null,
   closest:selector=>selector.startsWith('button')?node:null,
   focus:()=>{document.activeElement=node;},scrollIntoView(options){node.lastScroll=options;},
   showModal:()=>{node.open=true;},close:()=>{node.open=false;(events.close||[]).forEach(fn=>fn());}
  };
  const label={textContent:'Dinlə'};
  return node;
 }
 const html=read('index.html');
 for(const match of html.matchAll(/\bid="([^"]+)"/g))nodes.set(match[1],element(match[1]));
 for(const match of html.matchAll(/<[^>]+\bid="([^"]+)"[^>]*>/g))if(/\bhidden(?:\s|>)/.test(match[0]))nodes.get(match[1]).hidden=true;
 for(const match of html.matchAll(/<textarea[^>]*id="([^"]+)"[^>]*>([^<]*)<\/textarea>/g))nodes.get(match[1]).value=match[2];
 for(const id of ['level-filter','register-filter'])nodes.get(id).value='all';
 const dialogs=['detail-dialog','about-dialog','sound-dialog'].map(id=>nodes.get(id));
 const pages=['translate','topics','dictionary','daily','phrases','saved','guide'].map(id=>nodes.get(`${id}-page`));
 const nav=['translate','topics','dictionary','daily','saved'].map(page=>element('',{page}));
 const special={'.translator':element(),'.keyboard':element()};
 document={hidden:false,activeElement:{tagName:'BODY'},title:'',
  querySelector(selector){if(selector.startsWith('#'))return nodes.get(selector.slice(1))||null;return special[selector]||null;},
  querySelectorAll(selector){return selector==='dialog'?dialogs:selector==='.page'?pages:selector==='.nav a'?nav:[];},
  addEventListener:(name,fn)=>(documentEvents[name]??=[]).push(fn)
 };
 let timerId=0;const timers=new Map();
 const schedule=(fn,ms)=>{timers.set(++timerId,{fn,ms});return timerId;};
 const clear=id=>timers.delete(id);
 const voices=[{name:'US voice',lang:'en-US',voiceURI:'us',localService:true},{name:'UK voice',lang:'en-GB',voiceURI:'uk',localService:true}];
 const window={setTimeout:schedule,clearTimeout:clear,scrollTo(){},addEventListener:(name,fn)=>(windowEvents[name]??=[]).push(fn),
  speechSynthesis:{getVoices:()=>voices,addEventListener(){},paused:false,pending:false,speaking:false,
   speak(utterance){utterances.push(utterance);this.speaking=true;utterance.onstart();},
   cancel(){this.speaking=false;utterances.at(-1)?.onerror?.({error:'canceled'});},resume(){}
  },SpeechSynthesisUtterance:class{constructor(text){this.text=text;}}
 };
 if(withMicrophone){window.isSecureContext=true;window.SpeechRecognition=class{constructor(){recognizers.push(this);}start(){this.started=true;}stop(){this.stopped=true;}abort(){this.aborted=true;this.onend?.();}};}
 storage.set('soz-collection-v1',JSON.stringify(collection||{ids:['w139'],custom:[]}));
 const context={...core,...learning,...speechModule,...experience,...numbers,...topics,...quiz,...microphone,...guide,window,document,
  location:{hash:''},localStorage:{getItem:key=>storage.get(key)||null,setItem:(key,value)=>storage.set(key,value)},
  navigator:{clipboard:{writeText:async text=>copied.push(text)}},
  fetch:async url=>{fetchCalls.push(url);if(onlineReply&&String(url).startsWith('https://api.mymemory'))return {ok:true,json:async()=>onlineReply(new URL(url).searchParams.get('q'))};return {ok:true,json:async()=>data};},setTimeout:schedule,clearTimeout:clear,URL,TextEncoder,AbortController,console,DOMParser:class{parseFromString(text){return {documentElement:{textContent:text}};}}
 };
 const source=read('app.js').replace(/^import .*?;\s*$/gm,'');
 vm.runInNewContext(source,context,{filename:'app.js'});
 await new Promise(resolve=>setImmediate(resolve));
 const event=(node,type)=>{const e={target:node,currentTarget:node,preventDefault(){}};for(const fn of node.events[type]||[])fn(e);if(type==='click')for(const fn of documentEvents.click||[])fn(e);};
 return {nodes,storage,utterances,copied,context,nav,recognizers,fetchCalls,
  click:id=>event(nodes.get(id),'click'),
  action:dataset=>event(element('',dataset),'click'),
  change:(id,value)=>{const node=nodes.get(id);node.value=value;event(node,'change');},
  input:(id,value)=>{const node=nodes.get(id);node.value=value;event(node,'input');},
  flushInputs:()=>new Promise(resolve=>setTimeout(resolve,160)),
  translate:value=>{nodes.get('source-text').value=value;event(nodes.get('translate-button'),'click');},
  route:page=>{context.location.hash=`#${page}`;for(const fn of windowEvents.hashchange||[])fn();}
 };
}

test('translation controls select, speak, copy, and reverse the same meaning',async()=>{
 const h=await app();
 assert.equal(h.nodes.get('load-error').hidden,true);
 assert.equal(h.nodes.get('output').textContent,'Could I have a glass of tea, please?');
 h.translate('çay');assert.equal(h.nodes.get('output').textContent,'tea');
 h.action({meaning:'1'});assert.equal(h.nodes.get('output').textContent,'river');
 assert.match(h.nodes.get('output-example-en').textContent,/river/);
 h.click('speak-output');assert.equal(h.utterances.at(-1).text,'river');
 h.click('copy-output');assert.equal(h.copied.at(-1),'river');
 h.click('swap');assert.equal(h.nodes.get('source-text').value,'river');assert.equal(h.nodes.get('output').textContent,'çay');
 h.click('speak-output');assert.equal(h.utterances.at(-1).text,'river');
});

test('audio controls preserve preferences, preview the chosen accent, and keep slow replay temporary',async()=>{
 const h=await app();
 h.action({action:'sound-settings'});assert.equal(h.nodes.get('sound-dialog').open,true);
 h.change('speech-accent','en-GB');h.change('speech-voice','uk');h.click('preview-voice');
 assert.equal(h.utterances.at(-1).voice.voiceURI,'uk');assert.equal(h.utterances.at(-1).lang,'en-GB');
 assert.equal(JSON.parse(h.storage.get('soz-audio-v1')).accent,'en-GB');
 h.click('slow-output');assert.equal(h.utterances.at(-1).rate,.8);
 h.click('speak-output');assert.equal(h.utterances.at(-1).rate,.95);
 assert.deepEqual(JSON.parse(h.storage.get('soz-collection-v1')).ids,['w139']);
});

test('phrase browsing renders a small first page and shows more on request',async()=>{
 const h=await app();h.route('phrases');
 const count=()=>[...h.nodes.get('phrase-grid').innerHTML.matchAll(/<article /g)].length;
 assert.equal(count(),24);assert.equal(h.nodes.get('load-more-phrases').hidden,false);
 h.click('load-more-phrases');assert.equal(count(),48);
 h.action({action:'reset-phrases'});assert.equal(count(),24);
});

test('topic links open the right ordered collection and preserve original bookmark IDs',async()=>{
 const h=await app();h.route('topics/months');
 assert.equal(h.nodes.get('topics-page').hidden,false);assert.equal(h.nodes.get('translate-page').hidden,true);
 assert.equal(h.nodes.get('topic-title').textContent,'Aylar');
 const months=h.nodes.get('topic-study-grid').innerHTML;
 assert.equal([...months.matchAll(/<article /g)].length,12);
 assert.ok(months.indexOf('January')<months.indexOf('February'));assert.ok(months.indexOf('November')<months.indexOf('December'));
 h.action({save:'w357'});assert.deepEqual(JSON.parse(h.storage.get('soz-collection-v1')).ids,['w139','w357']);
 h.route('topics/seasons');assert.equal(h.nodes.get('topic-title').textContent,'Fəsillər');
 assert.doesNotMatch(h.nodes.get('topic-study-grid').innerHTML,/bow|mechanical/);
 h.action({speakText:'summer'});assert.equal(h.utterances.at(-1).text,'summer');
 h.route('topics/colors');assert.match(h.nodes.get('topic-study-grid').innerHTML,/color-swatch/);
 h.route('topics/unknown');assert.equal(h.nodes.get('topic-title').textContent,'Aylar');
});

test('number controls keep display, English audio, copy, and regional preference aligned',async()=>{
 const h=await app();h.route('topics/numbers');
 assert.equal(h.nodes.get('number-learning').hidden,false);assert.equal(h.nodes.get('previous-number').disabled,true);
 h.input('number-input','1 001');assert.equal(h.nodes.get('number-english').textContent,'one thousand one');assert.equal(h.nodes.get('number-az').textContent,'min bir');
 h.click('listen-number');assert.equal(h.utterances.at(-1).text,'one thousand one');assert.equal(h.utterances.at(-1).lang,'en-US');
 h.change('speech-accent','en-GB');assert.equal(h.nodes.get('number-english').textContent,'one thousand and one');
 h.click('listen-number');assert.equal(h.utterances.at(-1).text,'one thousand and one');assert.equal(h.utterances.at(-1).lang,'en-GB');
 h.click('slow-number');assert.equal(h.utterances.at(-1).rate,.8);
 h.click('copy-number');assert.equal(h.copied.at(-1),'1 001\none thousand and one\nmin bir');
 h.click('next-number');assert.equal(h.nodes.get('number-input').value,'1 002');
 h.action({number:'1000000',numberScroll:'true'});assert.equal(h.nodes.get('number-english').textContent,'one million');assert.equal(h.nodes.get('number-az').textContent,'bir milyon');assert.equal(h.nodes.get('next-number').disabled,true);
 h.click('previous-number');assert.equal(h.nodes.get('number-input').value,'999 999');
 h.change('number-group','mixed');assert.match(h.nodes.get('number-examples').innerHTML,/one hundred and one/);
 h.action({numberSpeak:'101'});assert.equal(h.utterances.at(-1).text,'one hundred and one');
 h.input('number-input','1.5');assert.equal(h.nodes.get('number-result').hidden,true);assert.equal(h.nodes.get('number-actions').hidden,true);assert.equal(h.nodes.get('number-error').hidden,false);
 const count=h.utterances.length;h.click('listen-number');assert.equal(h.utterances.length,count);
 h.input('number-input','25');assert.equal(h.nodes.get('number-error').hidden,true);assert.equal(h.nodes.get('number-english').textContent,'twenty-five');
});

test('daily sentences filter by real situations, search in both languages, and paginate',async()=>{
 const h=await app();h.route('daily');
 assert.equal(h.nodes.get('daily-page').hidden,false);assert.equal(h.nav.find(x=>x.dataset.page==='daily').getAttribute('aria-current'),'page');
 const count=()=>[...h.nodes.get('daily-grid').innerHTML.matchAll(/<article /g)].length;
 assert.equal(count(),24);h.click('load-more-daily');assert.equal(count(),48);
 h.action({dailyGroup:'shopping'});assert.equal(h.nodes.get('daily-group-title').textContent,'Alış-veriş');assert.ok(count()>=10&&count()<24);assert.equal(h.nodes.get('load-more-daily').hidden,true);
 h.input('daily-search','qebz');await h.flushInputs();assert.equal(count(),1);assert.match(h.nodes.get('daily-grid').innerHTML,/receipt/);
 h.input('daily-search','receipt');await h.flushInputs();assert.equal(count(),1);
 h.input('daily-search','nomatchingphrase');await h.flushInputs();assert.equal(count(),0);assert.match(h.nodes.get('daily-grid').innerHTML,/reset-daily/);
 h.action({action:'reset-daily'});assert.equal(count(),24);
 h.action({speak:'p178'});assert.equal(h.utterances.at(-1).text,"I'll call later.");
 h.route('phrases');assert.equal(h.nav.find(x=>x.dataset.page==='daily').getAttribute('aria-current'),'page');
 h.route('dictionary');h.change('dictionary-topic','months');assert.equal([...h.nodes.get('word-grid').innerHTML.matchAll(/<article /g)].length,12);
});


test('microphone integration shows live draft, requires review before translation, and cancels on navigation',async()=>{
 const h=await app({withMicrophone:true});
 h.click('microphone-button');const r=h.recognizers[0];assert.equal(r.started,true);assert.equal(r.lang,'az-AZ');r.onstart();
 assert.equal(h.nodes.get('translate-button').disabled,true);assert.equal(h.nodes.get('source-text').readOnly,false);
 r.onresult({results:[Object.assign([{transcript:'Mən hazıram.'}],{isFinal:false})]});assert.equal(h.nodes.get('microphone-preview').textContent,'Mən hazıram.');assert.equal(h.fetchCalls.length,1);
 r.onresult({results:[Object.assign([{transcript:'Mən hazıram.'}],{isFinal:true})]});h.click('microphone-button');r.onend();
 assert.equal(h.nodes.get('source-text').value,'Mən hazıram.');assert.equal(h.nodes.get('output').textContent,'Eşidilən mətni yoxlayın.');assert.equal(h.nodes.get('source-text').readOnly,false);assert.equal(h.fetchCalls.length,1);
 h.click('translate-button');assert.equal(h.nodes.get('output').textContent,"I'm ready.");
 h.click('microphone-button');const stale=h.recognizers[1];h.route('dictionary');assert.equal(stale.aborted,true);stale.onresult({results:[Object.assign([{transcript:'Yanlış mətn'}],{isFinal:true})]});stale.onend();assert.equal(h.nodes.get('source-text').value,'Mən hazıram.');
 h.route('translate');h.click('microphone-button');h.recognizers[2].onerror({error:'not-allowed'});assert.equal(h.nodes.get('source-text').value,'Mən hazıram.');assert.match(h.nodes.get('microphone-status').textContent,/icazəsi verilmədi/);
});


test('live corrections survive new words and stopping; later dictation appends to the edited draft',async()=>{
 const h=await app({withMicrophone:true});h.click('microphone-button');let r=h.recognizers[0];r.onstart();
 r.onresult({results:[Object.assign([{transcript:'Mən gəlirəm.'}],{isFinal:true})]});
 h.input('source-text','Mən sabah gəlirəm.');assert.equal(r.aborted,undefined);
 r.onresult({results:[Object.assign([{transcript:'Mən gəlirəm.'}],{isFinal:true}),Object.assign([{transcript:'Sizi görmək istəyirəm.'}],{isFinal:true})]});
 assert.equal(h.nodes.get('source-text').value,'Mən sabah gəlirəm. Sizi görmək istəyirəm.');
 h.click('microphone-button');r.onend();assert.equal(h.nodes.get('source-text').value,'Mən sabah gəlirəm. Sizi görmək istəyirəm.');
 h.click('microphone-button');r=h.recognizers[1];r.onstart();r.onresult({results:[Object.assign([{transcript:'Çox sağ olun.'}],{isFinal:true})]});
 assert.equal(h.nodes.get('source-text').value,'Mən sabah gəlirəm. Sizi görmək istəyirəm. Çox sağ olun.');
 h.click('microphone-cancel');assert.equal(h.nodes.get('source-text').value,'Mən sabah gəlirəm. Sizi görmək istəyirəm. Çox sağ olun.');
});

test('long drafts translate all service-sized parts and a failure never displays a partial result as complete',async()=>{
 const replies=[];
 const h=await app({onlineReply:q=>{const translated=`Part ${replies.length+1}.`;replies.push(q);return {responseStatus:200,matches:[{segment:q,translation:translated,source:'az',target:'en',match:1}]};}});
 const source='Sabah dostlarımla Bakıya getmək istəyirəm. '.repeat(25).trim();h.translate(source);await new Promise(resolve=>setImmediate(resolve));
 assert.ok(replies.length>1);assert.equal(replies.join(' '),source);assert.ok(replies.every(q=>core.isAllowedLength(q)));
 assert.equal(h.nodes.get('output').textContent,replies.map((_,i)=>`Part ${i+1}.`).join(' '));assert.equal(h.nodes.get('source-text').value,source);
 let calls=0;const bad=await app({onlineReply:q=>++calls===2?{responseStatus:429}:{responseStatus:200,matches:[{segment:q,translation:'First part.',source:'az',target:'en'}]}});
 bad.translate(source);await new Promise(resolve=>setImmediate(resolve));assert.equal(bad.nodes.get('output').textContent,'Tərcüməni tamamlamaq mümkün olmadı.');assert.equal(bad.nodes.get('source-text').value,source);
});

test('swapping preserves an untranslated draft and never truncates a long result',async()=>{
 const h=await app();const draft='Sabah yeni planlarımı sizinlə bölüşmək istəyirəm.';
 h.input('source-text',draft);h.click('swap');assert.equal(h.nodes.get('source-text').value,draft);
 const long='A complete translated sentence. '.repeat(210);
 const translated=await app({onlineReply:q=>({responseStatus:200,matches:[{segment:q,translation:long,source:'az',target:'en',match:1}]})});
 translated.translate(draft);await new Promise(resolve=>setImmediate(resolve));translated.click('swap');
 assert.equal(translated.nodes.get('source-text').value,long.trim());assert.equal(translated.nodes.get('source-text').getAttribute('aria-invalid'),'true');
});

test('cancel and navigation keep the draft and ignore late online replies',async()=>{
 for(const navigate of [false,true]){
  let resolveReply;const h=await app({onlineReply:q=>new Promise(resolve=>{resolveReply=()=>resolve({responseStatus:200,matches:[{segment:q,translation:'Late reply.',source:'az',target:'en',match:1}]});})});
  const draft='Sabah yeni planlarımı sizinlə bölüşmək istəyirəm.';h.translate(draft);await new Promise(resolve=>setImmediate(resolve));
  assert.equal(h.nodes.get('cancel-translation').hidden,false);
  if(navigate)h.route('dictionary');else h.click('cancel-translation');
  assert.equal(h.nodes.get('source-text').value,draft);assert.equal(h.nodes.get('cancel-translation').hidden,true);assert.equal(h.nodes.get('translate-button').disabled,false);
  resolveReply();await new Promise(resolve=>setImmediate(resolve));assert.equal(h.nodes.get('output').textContent,'Tərcümə dayandırıldı.');
 }
});

test('opening a word detail stops dictation while preserving committed words',async()=>{
 const h=await app({withMicrophone:true});h.click('microphone-button');const r=h.recognizers[0];r.onstart();
 r.onresult({results:[Object.assign([{transcript:'Mən hazıram.'}],{isFinal:true})]});
 h.action({detail:'w139'});assert.equal(r.aborted,true);assert.equal(h.nodes.get('source-text').value,'Mən hazıram.');
});

test('new vocabulary filter composes with topics and each entry exposes its direct source',async()=>{
 const h=await app();h.route('dictionary');h.nodes.get('new-vocabulary-only').checked=true;h.change('new-vocabulary-only','on');
 assert.equal(h.nodes.get('dictionary-count').textContent,'100 söz');
 assert.equal([...h.nodes.get('word-grid').innerHTML.matchAll(/<article /g)].length,24);
 h.change('dictionary-topic','body');assert.equal(h.nodes.get('dictionary-count').textContent,'13 söz');
 h.action({action:'reset-dictionary'});assert.equal(h.nodes.get('new-vocabulary-only').checked,false);
 assert.equal(h.nodes.get('dictionary-count').textContent,data.entries.length.toLocaleString('az')+' söz');
 h.translate('çaydan');assert.equal(h.nodes.get('output').textContent,'kettle');h.click('speak-output');assert.equal(h.utterances.at(-1).text,'kettle');
 h.action({detail:'w952'});assert.match(h.nodes.get('detail-content').innerHTML,/https:\/\/azleks.az\/en\/dictionary\/kettle/);assert.match(h.nodes.get('detail-content').innerHTML,/I filled the kettle with water\./);
});

test('Peace Corps lessons reuse saved entries, route correctly, speak English, and show corrected source material',async()=>{
 const h=await app();h.route('guide');assert.equal(h.nodes.get('guide-page').hidden,false);assert.equal(h.nodes.get('daily-page').hidden,true);
 assert.equal(h.nav.find(x=>x.dataset.page==='daily').getAttribute('aria-current'),'page');
 assert.equal([...h.nodes.get('guide-cards').innerHTML.matchAll(/<article /g)].length,6);
 assert.match(h.nodes.get('guide-cards').innerHTML,/data-save="p001"/);
 h.route('guide/home');assert.equal(h.nodes.get('guide-topic').value,'home');assert.match(h.nodes.get('guide-cards').innerHTML,/I have a stomachache\./);assert.doesNotMatch(h.nodes.get('guide-cards').innerHTML,/diarrhea/);
 h.action({speak:'p200'});assert.equal(h.utterances.at(-1).text,'I have a stomachache.');
 h.action({save:'p200'});assert.ok(JSON.parse(h.storage.get('soz-collection-v1')).ids.includes('p200'));
 h.action({detail:'p200'});assert.match(h.nodes.get('detail-content').innerHTML,/#page=16/);assert.match(h.nodes.get('detail-content').innerHTML,/Peace Corps vəsaiti/);assert.doesNotMatch(h.nodes.get('detail-content').innerHTML,/AZLEKS/);
 h.route('guide/taste');assert.equal(h.nodes.get('guide-next').hidden,true);assert.match(h.nodes.get('guide-cards').innerHTML,/strong tea/);
 h.route('guide/unknown');assert.equal(h.nodes.get('guide-topic').value,'greetings');h.route('dictionary');assert.equal(h.nodes.get('guide-page').hidden,true);
});

test('lesson navigation moves to the new heading and has correct previous and next links',async()=>{
 const h=await app();h.route('guide/greetings');assert.equal(h.nodes.get('guide-previous').hidden,true);
 h.route('guide/introductions');assert.equal(h.nodes.get('guide-previous').hidden,false);assert.equal(h.nodes.get('guide-previous').getAttribute('href'),'#guide/greetings');
 assert.equal(h.nodes.get('guide-next').getAttribute('href'),'#guide/politeness');
 assert.equal(h.context.document.activeElement,h.nodes.get('guide-title'));assert.equal(h.nodes.get('guide-title').lastScroll.block,'start');
 h.route('guide/taste');assert.equal(h.nodes.get('guide-next').hidden,true);assert.equal(h.nodes.get('guide-previous').getAttribute('href'),'#guide/language');
});

test('browsing retains filter elements instead of rebuilding them on every search or selection',async()=>{
 const h=await app();h.route('dictionary');h.route('phrases');let rewrites=0;
 for(const id of ['dictionary-topic','phrase-categories']){const node=h.nodes.get(id);let html=node.innerHTML;Object.defineProperty(node,'innerHTML',{get:()=>html,set:value=>{rewrites++;html=value;}});}
 h.change('dictionary-topic','food');h.action({filter:'phrases',category:'food'});h.change('register-filter','Polite');h.click('load-more-phrases');
 assert.equal(rewrites,0);
 h.click('speak-output');assert.equal(h.context.window.speechSynthesis.speaking,true);h.action({action:'about'});assert.equal(h.context.window.speechSynthesis.speaking,false);
});

test('gentle American preset resets the voice override, saves the pace, and waits for preview tap',async()=>{
 const h=await app();h.change('speech-accent','en-GB');h.change('speech-voice','uk');h.change('speech-rate','1');
 const before=h.utterances.length;h.click('gentle-voice');assert.equal(h.utterances.length,before);
 assert.deepEqual(JSON.parse(h.storage.get('soz-audio-v1')),{accent:'en-US',rate:.95,voiceURI:''});
 assert.equal(h.nodes.get('speech-rate').value,'0.95');h.click('preview-voice');
 assert.equal(h.utterances.at(-1).lang,'en-US');assert.equal(h.utterances.at(-1).rate,.95);
 h.change('speech-rate','1');h.click('preview-voice');assert.equal(h.utterances.at(-1).rate,1);
});

test('more than 500 saved translations survive reload and subsequent saves',async()=>{
 const custom=Array.from({length:601},(_,i)=>({id:'custom-'+i,az:'Mətn '+i,en:'Text '+i,machine:true}));
 const h=await app({collection:{ids:['w139'],custom}});
 h.route('saved');
 assert.match(h.nodes.get('saved-grid').innerHTML,/Text 600/);
 h.action({save:'w140'});
 const stored=JSON.parse(h.storage.get('soz-collection-v1'));
 assert.equal(stored.custom.length,601);assert.ok(stored.ids.includes('w140'));
 const reloaded=await app({collection:stored});reloaded.route('saved');
 assert.match(reloaded.nodes.get('saved-grid').innerHTML,/Text 600/);
 assert.equal(Number(reloaded.nodes.get('saved-count').textContent),603);
});
test('alternate-sense examples remain visible, labeled, and play their displayed sentence',async()=>{
 const h=await app();h.translate('nişanlı');
 assert.equal(h.nodes.get('output').textContent,'fiancé');
 assert.equal(h.nodes.get('translation-example').hidden,false);
 assert.match(h.nodes.get('output-example-note').textContent,/başqa qarşılığı.*engaged/);
 assert.equal(h.nodes.get('output-example-en').textContent,'They are engaged.');
 h.click('speak-output-example');assert.equal(h.utterances.at(-1).text,'They are engaged.');
});
test('quiz study links open the exact dictionary word detail',async()=>{
 const h=await app();h.route('dictionary/w107');
 assert.equal(h.nodes.get('detail-dialog').open,true);
 assert.match(h.nodes.get('detail-content').innerHTML,/personality/);
 assert.match(h.nodes.get('detail-content').innerHTML,/Everyone has a unique personality/);
});

test('saving from an older tab preserves words and custom translations saved by another tab',async()=>{
 const h=await app();
 const custom={id:'custom-other-tab',az:'Sınaq',en:'Test',machine:true};
 h.storage.set('soz-collection-v1',JSON.stringify({ids:['w139','w357'],custom:[custom]}));
 h.action({save:'w358'});
 const saved=JSON.parse(h.storage.get('soz-collection-v1'));
 assert.deepEqual(saved.ids,['w139','w357','w358']);
 assert.deepEqual(saved.custom,[custom]);
 // A removal in the other tab must not be brought back by this tab.
 h.storage.set('soz-collection-v1',JSON.stringify({ids:['w357'],custom:[custom]}));
 h.action({save:'w359'});
 assert.deepEqual(JSON.parse(h.storage.get('soz-collection-v1')).ids,['w357','w359']);
});

test('skip navigation focuses content without leaving the dictionary',async()=>{
 const h=await app();h.route('dictionary');h.click('skip-main');
 assert.equal(h.context.location.hash,'#dictionary');
 assert.equal(h.nodes.get('dictionary-page').hidden,false);
 assert.equal(h.context.document.activeElement,h.nodes.get('main'));
});
test('alternate example meanings are explicit in dictionary cards and details',async()=>{
 const h=await app();const item=data.entries.find(e=>e.az==='görə');
 const card=learning.renderStudyCard(item,{});
 assert.match(card,/Bu nümunədə işlənən qarşılıq: «because of»/);
 h.action({detail:item.id});
 assert.match(h.nodes.get('detail-content').innerHTML,/Bu nümunədə işlənən qarşılıq: «because of»/);
 assert.match(h.nodes.get('detail-content').innerHTML,/We stayed home because of the rain/);
});

test('reverse translation shows the matching direction and dictation controls',async()=>{
 const h=await app();
 h.click('swap');
 assert.equal(h.nodes.get('microphone-panel').hidden,true);
 assert.equal(h.nodes.get('direction-label').textContent,'İngilis dilindən Azərbaycan dilinə');
 h.click('swap');
 assert.equal(h.nodes.get('microphone-panel').hidden,false);
 assert.equal(h.nodes.get('direction-label').textContent,'Azərbaycan dilindən ingilis dilinə');
});

test('opening a saved online result uses its stored translation',async()=>{
 const item={id:'custom-test',az:'Bu mənim saxladığım cümləmdir.',en:'This is my saved sentence.',machine:true};
 const h=await app({collection:{ids:[],custom:[item]}});
 h.action({use:item.id});
 assert.equal(h.nodes.get('source-text').value,item.az);
 assert.equal(h.nodes.get('output').textContent,item.en);
 assert.equal(h.fetchCalls.length,1);
});
