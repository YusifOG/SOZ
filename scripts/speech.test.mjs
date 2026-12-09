import assert from 'node:assert/strict';
import test from 'node:test';
import {canSpeakEnglish, chooseEnglishVoice, createEnglishSpeech, speechPreferences} from '../dist/speech.mjs';

const english = {name:'English', lang:'en-US', localService:true};
const other = {name:'Other', lang:'az-AZ', default:true, localService:true};

function setup(initialVoices = [], preferences = {}) {
  let voices = initialVoices, clock = 0, nextTimer = 1;
  const timers = new Map(), calls = [], utterances = [], states = [], errors = [];
  const synth = {
    paused:false, pending:false, speaking:false,
    getVoices:() => voices,
    speak(utterance) { calls.push('speak'); utterances.push(utterance); this.pending = true; },
    cancel() { calls.push('cancel'); this.pending = false; this.speaking = false; },
    resume() { calls.push('resume'); this.paused = false; }
  };
  const host = {
    speechSynthesis:synth,
    SpeechSynthesisUtterance:class { constructor(text) { this.text = text; } },
    setTimeout(fn, delay) { const id = nextTimer++; timers.set(id, {fn, at:clock + delay}); return id; },
    clearTimeout(id) { timers.delete(id); }
  };
  const player = createEnglishSpeech({host, getPreferences:() => preferences, onState:state => states.push(state), onError:error => errors.push(error)});
  return {host, synth, player, calls, utterances, states, errors, timers,
    setVoices(value) { voices = value; },
    tick(ms) { clock += ms; for (const [id, timer] of [...timers]) if (timer.at <= clock && timers.has(id)) { timers.delete(id); timer.fn(); } }
  };
}

test('an empty initial voice list still starts English synchronously from the tap', () => {
  const h = setup();
  assert.equal(canSpeakEnglish(h.host), true);
  assert.equal(h.player.play('Hello!'), true);
  assert.deepEqual(h.calls, ['speak']);
  assert.equal(h.utterances[0].text, 'Hello!');
  assert.equal(h.utterances[0].lang, 'en-US');
  assert.equal(h.utterances[0].voice, undefined);
  assert.equal(h.utterances[0].volume, 1);
  assert.equal(h.states.at(-1).status, 'starting');
});

test('late English voices are picked up on the next tap without voiceschanged', () => {
  const h = setup();
  h.player.play('apple');
  h.setVoices([other, english]);
  h.player.play('I eat an apple.');
  assert.equal(h.utterances.at(-1).voice, english);
  assert.equal(h.utterances.at(-1).text, 'I eat an apple.');
  assert.deepEqual(h.calls, ['speak', 'cancel', 'speak']);
});

test('an English local voice is preferred; another language is never forced', () => {
  const remote = {lang:'en-GB', default:true, localService:false};
  assert.equal(chooseEnglishVoice([other, remote, english]), english);
  assert.equal(chooseEnglishVoice([other]), null);
  const h = setup([other]);
  h.player.play('Thank you.');
  assert.equal(h.utterances[0].lang, 'en-US');
  assert.equal(h.utterances[0].voice, undefined);
});

test('underscore English locale tags are recognized and normalized', () => {
  const voice = {...english, lang:'en_US'};
  const h = setup([voice]);
  h.player.play('Hello');
  assert.equal(h.utterances[0].voice, voice);
  assert.equal(h.utterances[0].lang, 'en-US');
});

test('a paused engine resumes before synchronous playback', () => {
  const h = setup([english]);
  h.synth.paused = true;
  h.player.play('Good morning.');
  assert.deepEqual(h.calls, ['resume', 'speak']);
});

test('a stale native queue is canceled before the new request', () => {
  const h = setup();
  h.synth.pending = true;
  h.player.play('Hello');
  assert.deepEqual(h.calls, ['cancel', 'speak']);
});

test('start and end events restore the button state and clear timers', () => {
  const h = setup();
  h.player.play('Hello');
  const utterance = h.utterances[0];
  utterance.onstart();
  h.tick(7000);
  assert.equal(h.states.at(-1).status, 'speaking');
  assert.deepEqual(h.errors, []);
  utterance.onend();
  assert.equal(h.states.at(-1).status, 'idle');
  assert.equal(h.timers.size, 0);
});

test('rapid taps cannot let an old cancellation or end clear the new playback', () => {
  const h = setup();
  h.player.play('First');
  const first = h.utterances[0];
  h.player.play('Second');
  first.onerror({error:'canceled'});
  first.onend();
  first.onstart();
  assert.deepEqual(h.errors, []);
  assert.deepEqual(h.states.at(-1), {status:'starting', text:'Second'});
  h.utterances[1].onstart();
  assert.equal(h.states.at(-1).status, 'speaking');
});

test('explicit stop cancels speech without displaying a playback error', () => {
  const h = setup();
  h.player.play('Hello');
  h.player.stop();
  h.utterances[0].onerror({error:'interrupted'});
  h.tick(40000);
  assert.equal(h.states.at(-1).status, 'idle');
  assert.deepEqual(h.errors, []);
  assert.equal(h.timers.size, 0);
});

test('silent startup failure produces a retry error instead of hanging forever', () => {
  const h = setup();
  h.player.play('Hello');
  h.tick(7000);
  assert.deepEqual(h.errors, ['start-timeout']);
  assert.equal(h.states.at(-1).status, 'error');
  assert.equal(h.timers.size, 0);
  h.utterances[0].onstart();
  assert.equal(h.states.at(-1).status, 'error');
  h.player.play('Hello again');
  assert.equal(h.utterances.length, 2);
});

test('a voice enumeration exception still allows the English language fallback', () => {
  const h = setup();
  h.synth.getVoices = () => { throw new Error('not ready'); };
  h.player.play('Hello');
  assert.equal(h.utterances[0].lang, 'en-US');
  assert.deepEqual(h.errors, []);
});

test('missing synthesis or utterance APIs provide actionable unsupported feedback', () => {
  for (const host of [{}, {speechSynthesis:{speak() {}}}]) {
    const errors = [];
    assert.equal(canSpeakEnglish(host), false);
    const player = createEnglishSpeech({host, onError:error => errors.push(error)});
    assert.equal(player.play('Hello'), false);
    assert.deepEqual(errors, ['unsupported']);
  }
});

test('native errors and synchronous exceptions clean up and permit a retry', () => {
  const h = setup();
  h.player.play('Hello');
  h.utterances[0].onerror({error:'not-allowed'});
  assert.deepEqual(h.errors, ['not-allowed']);
  assert.equal(h.timers.size, 0);
  h.synth.speak = () => { throw new Error('engine failed'); };
  assert.equal(h.player.play('Hello'), false);
  assert.deepEqual(h.errors, ['not-allowed', 'synthesis-failed']);
  assert.equal(h.timers.size, 0);
});

test('empty text does not enqueue meaningless audio', () => {
  const h = setup();
  assert.equal(h.player.play('  '), false);
  assert.deepEqual(h.calls, []);
});

test('American pronunciation is the default even when a British voice is marked default', () => {
  const uk = {...english, lang:'en-GB', default:true};
  const h = setup([uk, english]);
  h.player.play('Hello');
  assert.equal(h.utterances[0].voice, english);
  assert.equal(h.utterances[0].lang, 'en-US');
  assert.equal(h.utterances[0].rate, .95);
});

test('British pronunciation and a preferred voice are respected', () => {
  const uk = {...english, lang:'en-GB', voiceURI:'uk-choice'};
  const h = setup([english, uk], {accent:'en-GB', rate:.8, voiceURI:'uk-choice'});
  h.player.play('Good morning');
  assert.equal(h.utterances[0].voice, uk);
  assert.equal(h.utterances[0].lang, 'en-GB');
  assert.equal(h.utterances[0].rate, .8);
});

test('a missing regional voice uses the requested language without forcing another accent', () => {
  const h = setup([english], {accent:'en-GB'});
  h.player.play('Hello');
  assert.equal(h.utterances[0].voice, undefined);
  assert.equal(h.utterances[0].lang, 'en-GB');
});

test('one slow replay does not change the gentle default pace', () => {
  const h = setup([english]);
  h.player.play('Hello', {rate:.8});
  assert.equal(h.utterances[0].rate, .8);
  h.player.play('Hello');
  assert.equal(h.utterances[1].rate, .95);
});

test('corrupt stored preferences cannot choose another language or an unusable speed', () => {
  assert.deepEqual(speechPreferences(null), {accent:'en-US', rate:.95, voiceURI:''});
  assert.deepEqual(speechPreferences({accent:'az-AZ', rate:0, voiceURI:42}), {accent:'en-US', rate:.95, voiceURI:''});
});

test('natural online voices outrank basic local voices without changing the chosen accent',()=>{
 const basic={...english,name:'Basic US',default:true,voiceURI:'basic'};
 const natural={...english,name:'American English Natural',localService:false,voiceURI:'natural'};
 const uk={...natural,lang:'en-GB',name:'British Premium',voiceURI:'uk'};
 assert.equal(chooseEnglishVoice([basic,uk,natural]),natural);
 assert.equal(chooseEnglishVoice([basic,uk,natural],{accent:'en-GB'}),uk);
 assert.equal(chooseEnglishVoice([basic,natural],{voiceURI:'basic'}),basic);
 const h=setup([basic,natural]);h.player.play('Good morning. Take your time.');
 assert.equal(h.utterances[0].voice,natural);assert.equal(h.utterances[0].rate,.95);assert.equal(h.utterances[0].pitch,1);
});

test('enhanced local and Google English voices rank above basic voices, and saved normal pace is retained',()=>{
 const basic={...english,name:'Basic',default:true};
 const google={...english,name:'Google US English',localService:false};
 const enhanced={...english,name:'Samantha (Enhanced)'};
 assert.equal(chooseEnglishVoice([basic,google]),google);
 assert.equal(chooseEnglishVoice([google,basic,enhanced]),enhanced);
 const h=setup([enhanced],{rate:1});h.player.play('Hello.');assert.equal(h.utterances[0].rate,1);
 assert.equal(speechPreferences({rate:'0.95'}).rate,.95);
});
