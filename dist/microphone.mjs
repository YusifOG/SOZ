// One user-started dictation session may span several browser recognition sessions.
export function supportsMicrophone(host){return !!(host.SpeechRecognition||host.webkitSpeechRecognition)&&host.isSecureContext!==false;}
export function createAzerbaijaniMicrophone({host,onState=()=>{},onPreview=()=>{},onFinal=()=>{},onComplete=()=>{},onError=()=>{}}){
 let active=null;
 const clear=s=>{for(const timer of s.timers)host.clearTimeout(timer);s.timers=[];};
 function abort(){const s=active;if(!s)return;active=null;clear(s);try{s.engine?.abort();}catch{}onPreview('');onState('idle');}
 function fail(s,code){if(active!==s)return;abort();onError(code);}
 function finish(s){if(active!==s)return;active=null;clear(s);onPreview('');onState('idle');if(s.segments.length)onComplete(s.segments.join(' '));else onError(s.hadInterim?'unconfirmed':'no-speech');}
 function stop(){const s=active;if(!s||s.stopping)return;s.stopping=true;onState('stopping');clear(s);
  if(!s.cycleLive){finish(s);return;}
  s.timers.push(host.setTimeout(()=>{finish(s);try{s.engine?.abort();}catch{}},4000));
  try{s.engine.stop();}catch{finish(s);try{s.engine?.abort();}catch{}}
 }
 function beginCycle(s){
  if(active!==s||s.stopping)return;
  clear(s);let engine;
  try{engine=new (host.SpeechRecognition||host.webkitSpeechRecognition)();}catch{fail(s,'unsupported');return;}
  s.engine=engine;s.cycleLive=true;const started=Date.now();let delivered=0,ended=false,gotFinal=false;
  const current=()=>active===s&&s.engine===engine&&!ended;
  const restart=()=>{
   if(!current())return;ended=true;s.cycleLive=false;clear(s);onPreview('');
   if(s.stopping){finish(s);return;}
   s.fastEnds=!gotFinal&&Date.now()-started<1000?s.fastEnds+1:0;
   if(s.fastEnds>=3){fail(s,'restart-blocked');return;}
   onState('reconnecting');s.timers.push(host.setTimeout(()=>beginCycle(s),350));
  };
  engine.lang='az-AZ';engine.continuous=true;engine.interimResults=true;engine.maxAlternatives=1;
  engine.onstart=()=>{if(!current()||s.stopping)return;clear(s);onState('listening');};
  engine.onresult=event=>{
   if(!current())return;
   const interim=[];
   for(let i=0;i<event.results.length;i++){
    const result=event.results[i],text=result[0]?.transcript;
    if(typeof text!=='string')continue;
    if(result.isFinal){if(i>=delivered){const value=text.trim().normalize('NFC');if(value){s.segments.push(value);gotFinal=true;onFinal(value);}delivered=i+1;}}
    else if(text.trim())interim.push(text.trim());
   }
   const preview=interim.join(' ').normalize('NFC');s.hadInterim=s.hadInterim||!!preview;onPreview(preview);
  };
  engine.onerror=event=>{if(!current())return;if(event.error==='no-speech'){restart();try{engine.abort();}catch{}}else fail(s,event.error||'unknown');};
  engine.onnomatch=()=>{if(current())onPreview('');};
  engine.onend=restart;
  onState(s.cycles++?'reconnecting':'starting');s.timers.push(host.setTimeout(()=>{if(current())fail(s,'timeout');},15000));
  try{engine.start();}catch(error){fail(s,error.name==='NotAllowedError'?'not-allowed':'audio-capture');}
 }
 function start(){if(active)return false;if(!supportsMicrophone(host)){onError(host.isSecureContext===false?'insecure':'unsupported');return false;}
  const s={engine:null,segments:[],timers:[],stopping:false,cycleLive:false,cycles:0,fastEnds:0,hadInterim:false};active=s;beginCycle(s);return active===s;
 }
 return {start,stop,abort,get active(){return !!active;}};
}
export function microphoneError(code){return {
 'restart-blocked':'Brauzer davamlı dinləməni dayandırdı. Yazılan mətn saxlanılıb. Davam etmək üçün mikrofon düyməsinə yenidən toxunun.',
 unsupported:'Bu brauzerdə səslə yazma əlçatan deyil. Başqa uyğun brauzerdə sınayın və ya mətni klaviatura ilə yazın.',
 insecure:'Mikrofon üçün səhifəni təhlükəsiz HTTPS keçidindən açın.',
 'not-allowed':'Mikrofon icazəsi verilmədi. Brauzerin sayt ayarlarında mikrofon icazəsini yoxlayın, sonra yenidən toxunun.',
 'service-not-allowed':'Brauzer nitqin tanınması xidmətinə icazə vermir. Mətni klaviatura ilə yaza bilərsiniz.',
 'language-not-supported':'Bu brauzerin nitq xidməti Azərbaycan dilini dəstəkləmir. Dil avtomatik dəyişdirilmədi. Azərbaycanca mətni yazın və ya Azərbaycan dilini dəstəkləyən klaviatura diktəsindən istifadə edin.',
 'audio-capture':'Mikrofona qoşulmaq mümkün olmadı. Mikrofonu başqa tətbiqin istifadə edib-etmədiyini və cihaz ayarlarını yoxlayın.',
 network:'Nitqin tanınması üçün şəbəkə bağlantısı alınmadı. İnterneti yoxlayıb yenidən sınayın.',
 'no-speech':'Səsli mətn alınmadı. Düyməyə toxunub mikrofona yaxın, aydın danışın.',
 unconfirmed:'Eşidilən sözlər yekunlaşdırılmadı. Təxmin edilən mətn tərcüməyə verilmədi; yenidən danışın və ya mətni yazın.',
 timeout:'Mikrofon vaxtında başlamadı. İcazə və bağlantını yoxlayıb yenidən toxunun.',
 aborted:'Dinləmə dayandırıldı. Yenidən başlamaq üçün mikrofon düyməsinə toxunun.'
 }[code]||'Nitqi tanımaq mümkün olmadı. Mətni yazın və ya yenidən sınayın.';}
