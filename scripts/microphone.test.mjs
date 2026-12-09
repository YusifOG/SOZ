import test from 'node:test';
import assert from 'node:assert/strict';
import {createAzerbaijaniMicrophone,supportsMicrophone,microphoneError} from '../dist/microphone.mjs';
import {splitTranslationText,isAllowedLength} from '../dist/core.mjs';
function setup({supported=true,secure=true,startError=false}={}){
 const states=[],previews=[],texts=[],finals=[],errors=[],timers=new Map(),instances=[];let timer=0;
 class Recognition{constructor(){instances.push(this);}start(){if(startError)throw {name:'NotAllowedError'};this.started=true;}stop(){this.stopped=true;}abort(){this.aborted=true;this.onerror?.({error:'aborted'});this.onend?.();}}
 const host={isSecureContext:secure,setTimeout:(fn,ms)=>{timers.set(++timer,{fn,ms});return timer;},clearTimeout:id=>timers.delete(id)};if(supported)host.webkitSpeechRecognition=Recognition;
 const mic=createAzerbaijaniMicrophone({host,onState:s=>states.push(s),onPreview:s=>previews.push(s),onFinal:s=>finals.push(s),onComplete:s=>texts.push(s),onError:s=>errors.push(s)});
 const emit=(parts,engine=instances.at(-1))=>engine.onresult({results:parts.map(([transcript,isFinal])=>Object.assign([{transcript}],{isFinal}))});
 return {mic,host,states,previews,texts,finals,errors,timers,instances,emit,fire:ms=>{for(const [id,t] of [...timers])if(t.ms===ms){timers.delete(id);t.fn();}}};
}
test('continuous Azerbaijani recognition streams each final segment once, and only Stop finishes the session',()=>{
 const h=setup();assert.equal(h.instances.length,0);h.mic.start();const r=h.instances[0];assert.equal(r.lang,'az-AZ');assert.equal(r.continuous,true);r.onstart();assert.equal(h.timers.size,0);
 h.emit([['Mən',false]]);assert.equal(h.finals.length,0);
 h.emit([['Mən hazıram.',true]]);h.emit([['Mən hazıram.',true],['İşığı söndürün.',true]]);assert.deepEqual(h.finals,['Mən hazıram.','İşığı söndürün.']);assert.equal(h.texts.length,0);
 h.mic.stop();r.onend();assert.deepEqual(h.texts,['Mən hazıram. İşığı söndürün.']);assert.equal(h.mic.active,false);
});
test('browser silence endings restart recognition and accumulate words across sessions without duplication',()=>{
 const h=setup();h.mic.start();let r=h.instances[0];r.onstart();h.emit([['Birinci fikir.',true]]);r.onend();assert.equal(h.mic.active,true);assert.equal(h.texts.length,0);h.fire(350);
 r=h.instances[1];r.onstart();h.emit([['İkinci fikir.',true]]);r.onend();h.fire(350);r=h.instances[2];r.onstart();h.emit([['Üçüncü fikir.',true]]);
 h.mic.stop();r.onend();assert.equal(h.texts[0],'Birinci fikir. İkinci fikir. Üçüncü fikir.');assert.equal(h.errors.length,0);
});
test('no-speech recovers, Stop while reconnecting cancels restart, and repeated immediate failures do not loop forever',()=>{
 const h=setup();h.mic.start();h.instances[0].onstart();h.emit([['Salam.',true]]);h.instances[0].onerror({error:'no-speech'});assert.equal(h.mic.active,true);h.mic.stop();h.fire(350);assert.equal(h.instances.length,1);assert.equal(h.texts[0],'Salam.');
 const f=setup();f.mic.start();for(let i=0;i<3;i++){f.instances[i].onend();f.fire(350);}assert.equal(f.mic.active,false);assert.equal(f.errors[0],'restart-blocked');assert.equal(f.instances.length,3);
});
test('cancel and permission errors prevent stale callbacks from changing the retained draft',()=>{
 const h=setup();h.mic.start();const old=h.instances[0];h.emit([['Mətn.',true]]);h.mic.abort();h.mic.start();h.emit([['Gecikmiş.',true]],old);old.onend();assert.deepEqual(h.finals,['Mətn.']);assert.equal(h.mic.active,true);h.instances[1].onerror({error:'not-allowed'});assert.equal(h.errors[0],'not-allowed');assert.equal(h.mic.active,false);
});
test('unsupported language fails explicitly; stop/startup watchdogs release a stalled engine',()=>{
 for(const options of [{supported:false},{secure:false},{startError:true}]){const h=setup(options);assert.equal(h.mic.start(),false);assert.equal(h.errors.length,1);}
 const h=setup();h.mic.start();h.instances[0].onerror({error:'language-not-supported'});assert.equal(h.instances.length,1);assert.equal(h.errors[0],'language-not-supported');assert.equal(supportsMicrophone({SpeechRecognition:class{}}),true);assert.match(microphoneError('language-not-supported'),/Dil avtomatik dəyişdirilmədi/);
 h.mic.start();h.fire(15000);assert.equal(h.errors.at(-1),'timeout');h.mic.start();h.instances.at(-1).onstart();h.emit([['Salam.',true]]);h.mic.stop();h.fire(4000);assert.equal(h.texts.at(-1),'Salam.');
});
test('long dictation is never auto-stopped or truncated; unconfirmed text is not promoted',()=>{
 const h=setup();h.mic.start();h.instances[0].onstart();const text='Azərbaycan '.repeat(100).trim();h.emit([[text,true],['ehtimal',false]]);assert.equal(h.instances[0].stopped,undefined);assert.equal(h.mic.active,true);h.mic.stop();h.instances[0].onend();assert.equal(h.texts[0],text);
 const empty=setup();empty.mic.start();empty.emit([['ehtimal',false]]);empty.mic.stop();empty.instances[0].onend();assert.equal(empty.errors[0],'unconfirmed');assert.equal(empty.texts.length,0);
});
test('long translation drafts split at word boundaries within both provider limits, preserving every word',()=>{
 for(const text of ['Əli sabah gələcək. '.repeat(100).trim(),'hello '.repeat(1000).trim(),'😀 '.repeat(800).trim()]){const chunks=splitTranslationText(text);assert.ok(chunks.every(isAllowedLength));assert.equal(chunks.join(' '),text);}
 assert.deepEqual(splitTranslationText('Salam.'),['Salam.']);assert.deepEqual(splitTranslationText(''),[]);assert.throws(()=>splitTranslationText('a'.repeat(6001)));assert.throws(()=>splitTranslationText('ə'.repeat(300)));
});
