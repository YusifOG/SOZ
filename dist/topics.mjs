import {escapeHTML as e,audioIcon} from './learning.mjs?v=meaning-labels-1';

export const topicDefinitions=[
 {id:'months',az:'Aylar',en:'Months',count:'12 ay · ilin ardıcıllığı ilə',symbol:'12',note:'İngilis dilində ay adları həmişə böyük hərflə başlayır: January, February. Aylarla «in» işlənir: in May — may ayında.'},
 {id:'seasons',az:'Fəsillər',en:'Seasons',count:'4 fəsil · sadə nümunələrlə',symbol:'☀',note:'Fəsil adları cümlənin əvvəlində olmadıqda kiçik hərflə yazılır. «Autumn» və «fall» payız deməkdir; «fall» Amerika ingiliscəsində daha çox işlənir.'},
 {id:'colors',az:'Rənglər',en:'Colors',count:'11 əsas rəng · rəng nümunələri ilə',symbol:'●',note:'Rəng adları cümlənin əvvəlində olmadıqda kiçik hərflə yazılır. Amerika ingiliscəsində «color, gray», Britaniya ingiliscəsində «colour, grey» yazılır.'},
 {id:'numbers',az:'Saylar',en:'Numbers',count:'1-dən 1 000 000-a qədər',symbol:'123',note:'İstənilən tam ədədi yazın, ingiliscə və azərbaycanca oxunuşunu görün. Aşağıdakı qruplarla addım-addım məşq edin.'}
];
const months=[
 ['w357','January','My birthday is in January.','Ad günüm yanvar ayındadır.'],
 ['w358','February','February is a short month.','Fevral qısa aydır.'],
 ['w359','March','Spring begins in March.','Yaz mart ayında başlayır.'],
 ['w360','April','We are going to Baku in April.','Aprel ayında Bakıya gedirik.'],
 ['w361','May','My birthday is in May.','Ad günüm may ayındadır.'],
 ['w362','June','Our holiday starts in June.','Tətilimiz iyun ayında başlayır.'],
 ['w363','July','July is a hot month.','İyul isti aydır.'],
 ['w364','August','We travel in August.','Biz avqust ayında səyahət edirik.'],
 ['w365','September','School starts in September.','Məktəb sentyabr ayında başlayır.'],
 ['w366','October','My birthday is in October.','Ad günüm oktyabr ayındadır.'],
 ['w367','November','November comes after October.','Noyabr oktyabrdan sonra gəlir.'],
 ['w368','December','December is the last month of the year.','Dekabr ilin son ayıdır.']
];
const seasons=[
 ['w353','spring','The flowers bloom in spring.','Yazda çiçəklər açır.'],
 ['w354','summer','It is hot in summer.','Yayda hava isti olur.'],
 ['w355','autumn','The leaves fall in autumn.','Payızda yarpaqlar tökülür.'],
 ['w356','winter','It is cold in winter.','Qışda hava soyuq olur.']
];
const colors=[
 ['w580','white','My shirt is white.','Köynəyim ağdır.','#fffefa'],
 ['w581','black','My shoes are black.','Ayaqqabılarım qaradır.','#292e32'],
 ['w582','red','This apple is red.','Bu alma qırmızıdır.','#d74e49'],
 ['w590','orange','This carrot is orange.','Bu kök narıncıdır.','#ef9241'],
 ['w583','yellow','This flower is yellow.','Bu çiçək sarıdır.','#efd34c'],
 ['w584','green','The grass is green.','Ot yaşıldır.','#5e9f6a'],
 ['w585','blue','My bag is blue.','Çantam mavidir.','#5588ca'],
 ['w587','purple','This dress is purple.','Bu don bənövşəyidir.','#9270b7'],
 ['w586','pink','This flower is pink.','Bu çiçək çəhrayıdır.','#e89cae'],
 ['w588','brown','This table is brown.','Bu masa qəhvəyidir.','#967254'],
 ['w589','gray','My coat is gray.','Paltom bozdur.','#959b9b']
];
export function topicItems(data,topic){
 return ({months,seasons,colors}[topic]||[]).map(([id,en,exampleEn,exampleAz,color],index)=>{
  const item=data.entries.find(entry=>entry.id===id);
  if(!item)throw new Error(`Missing learning word ${id}`);
  return {...item,en,exampleEn,exampleAz,color,order:index+1};
 });
}
export function renderTopicCard(item,{topic,saved=false}={}){
 const regional=item.id==='w355'?'ABŞ: fall · Britaniya: autumn':item.id==='w589'?'ABŞ: gray · Britaniya: grey':'';
 return `<article class="topic-study-card">
 <div class="topic-study-top">${item.color?`<span class="color-swatch" style="background:${item.color}" aria-hidden="true"></span>`:`<span class="topic-order">${topic==='months'?String(item.order).padStart(2,'0'):['✿','☀','❧','❄'][item.order-1]}</span>`}
 <button class="icon-button ${saved?'is-saved':''}" data-save="${e(item.id)}" aria-label="${saved?'Saxlanılanlardan sil':'Saxla'}: ${e(item.en)}" aria-pressed="${saved}"><svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 4h12v17l-6-4-6 4z"/></svg></button></div>
 <h3 lang="en">${e(item.en)}</h3><p class="topic-meaning" lang="az">${e(item.az)}</p>
 ${regional?`<p class="regional-note">${e(regional)}</p>`:''}
 <button class="topic-listen" data-speak-text="${e(item.en)}" aria-label="İngiliscə dinlə: ${e(item.en)}">${audioIcon}<span data-listen-text>Dinlə</span></button>
 <div class="topic-example"><p lang="en">${e(item.exampleEn)}</p><p lang="az">${e(item.exampleAz)}</p><button class="example-audio" data-speak-text="${e(item.exampleEn)}" aria-label="İngiliscə nümunəni dinlə: ${e(item.exampleEn)}">Cümləni dinlə ↗</button></div></article>`;
}
export const dailyGroups=[
 {id:'greetings',az:'Salamlaşma və tanışlıq',hint:'Salam verin, özünüzü təqdim edin.'},
 {id:'politeness',az:'Nəzakətli ünsiyyət',hint:'Xahiş edin, təşəkkür edin.'},
 {id:'understanding',az:'Danışmaq və anlamaq',hint:'Soruşun, təkrar etməyi xahiş edin.'},
 {id:'food',az:'Yemək və içmək',hint:'Kafedə və süfrə arxasında.'},
 {id:'shopping',az:'Alış-veriş',hint:'Qiyməti soruşun, ödəniş edin.'},
 {id:'travel',az:'Yol və nəqliyyat',hint:'Ünvan tapın, nəqliyyatdan istifadə edin.'},
 {id:'routine',az:'Evdə və gündəlik işlər',hint:'Evdə, işdə və telefonda.'},
 {id:'time',az:'Vaxt və görüşlər',hint:'Vaxtı soruşun, görüş təyin edin.'},
 {id:'help',az:'Kömək və sağlamlıq',hint:'Kömək istəyin, halınızı bildirin.'}
];
export function dailyPhrases(data,group='all',matches=()=>true){
 return data.phrases.filter(item=>item.dailyGroup&&(group==='all'||item.dailyGroup===group)&&matches(item));
}
