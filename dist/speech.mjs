// Keep speech synchronous with the tap: iOS requires user activation to start it.
// An empty getVoices() result is normal during startup, not a capability check.
export function canSpeakEnglish(host) {
  return !!host?.speechSynthesis &&
    typeof host.speechSynthesis.speak === 'function' &&
    typeof host.SpeechSynthesisUtterance === 'function';
}

export function speechPreferences(value = {}) {
  return {
    accent:value?.accent === 'en-GB' ? 'en-GB' : 'en-US',
    rate:[.8,.95,1].includes(Number(value?.rate)) ? Number(value.rate) : .95,
    voiceURI:typeof value?.voiceURI === 'string' ? value.voiceURI.slice(0, 500) : ''
  };
}

// Voice names are provider hints, not a guarantee of perceptual quality.
function voiceScore(voice){
 const name=String(voice.name||'');
 const quality=/premium/i.test(name)?500:/natural|neural/i.test(name)?450:/enhanced/i.test(name)?400:/google.*english/i.test(name)?300:/siri/i.test(name)?250:0;
 return quality+(voice.localService?20:0)+(voice.default?10:0);
}
export function englishVoices(voices, accent = 'en-US') {
  return Array.from(voices || []).filter(voice =>
    String(voice.lang).replaceAll('_','-').toLowerCase() === accent.toLowerCase()
  ).sort((a,b)=>voiceScore(b)-voiceScore(a));
}

export function chooseEnglishVoice(voices, preferences = {}) {
  const {accent, voiceURI} = speechPreferences(preferences);
  const matching = englishVoices(voices, accent);
  // Never silently substitute a different accent for the learner's selection.
  return matching.find(voice => voiceURI && (voice.voiceURI || voice.name) === voiceURI) || matching[0] || null;
}

export function createEnglishSpeech({host, getPreferences = () => ({}), onState = () => {}, onError = () => {}}) {
  const synth = host.speechSynthesis;
  let active = null;

  function voices() {
    try { return synth?.getVoices?.() || []; } catch { return []; }
  }
  // Trigger lazy voice loading, but never wait for it before allowing playback.
  voices();

  function clearTimers(request) {
    host.clearTimeout(request.startTimer);
    host.clearTimeout(request.endTimer);
  }

  function stop() {
    if (!active) return;
    const request = active;
    active = null; // Ignore cancel/end events from the previous utterance.
    clearTimers(request);
    try { synth.cancel(); } catch {}
    onState({status:'idle', text:''});
  }

  function fail(request, error) {
    if (active !== request) return;
    active = null;
    clearTimers(request);
    try { synth.cancel(); } catch {}
    onState({status:'error', text:request.text});
    onError(error);
  }

  function play(value, overrides = {}) {
    const text = String(value ?? '').trim();
    if (!text) return false;
    stop();
    if (!canSpeakEnglish(host)) {
      onState({status:'error', text});
      onError('unsupported');
      return false;
    }
    // Retain the utterance until completion, including on mobile WebKit.
    const request = {text, utterance:null, startTimer:null, endTimer:null};
    active = request;
    onState({status:'starting', text});
    try {
      const utterance = new host.SpeechSynthesisUtterance(text);
      request.utterance = utterance;
      const preferences = speechPreferences({...getPreferences(), ...overrides});
      const voice = chooseEnglishVoice(voices(), preferences);
      utterance.lang = preferences.accent;
      if (voice) utterance.voice = voice;
      // Without an enumerated voice, let the engine resolve English from lang.
      utterance.volume = 1;
      utterance.rate = preferences.rate;
      utterance.pitch = 1;
      utterance.onstart = () => {
        if (active !== request) return;
        host.clearTimeout(request.startTimer);
        onState({status:'speaking', text});
      };
      utterance.onend = () => {
        if (active !== request) return;
        active = null;
        clearTimers(request);
        onState({status:'idle', text:''});
      };
      utterance.onerror = event => fail(request, event.error || 'synthesis-failed');
      // Some embedded browsers fail silently: surface a retry instead of hanging.
      request.startTimer = host.setTimeout(() => fail(request, 'start-timeout'), 7000);
      request.endTimer = host.setTimeout(() => fail(request, 'playback-timeout'), Math.max(30000, text.length * 180));
      if (synth.speaking || synth.pending) synth.cancel();
      if (synth.paused) synth.resume();
      synth.speak(utterance); // Do not move behind a Promise, fetch, or timeout.
      return active === request;
    } catch {
      fail(request, 'synthesis-failed');
      return false;
    }
  }

  return {play, stop, voices};
}
