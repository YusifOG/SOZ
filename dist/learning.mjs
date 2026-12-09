import {normalize,loose} from './core.mjs';

export const escapeHTML=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const e=escapeHTML;
export const levelName=level=>({Essential:'Əsas',Everyday:'Gündəlik',Expressive:'İrəli səviyyə',Online:'Onlayn'}[level]||'Söz');
export const registerName=register=>({Neutral:'Adi ünsiyyət',Informal:'Qeyri-rəsmi',Polite:'Nəzakətli'}[register]||'İfadə');
const parts={pronoun:'əvəzlik',adverb:'zərf',particle:'ədat',conjunction:'bağlayıcı',postposition:'qoşma',adjective:'sifət',noun:'isim',verb:'feil',number:'say',phrase:'ifadə','machine translation':'avtomatik tərcümə'};
export const partOfSpeech=pos=>String(pos||'phrase').split(/\s*\/\s*/u).map(x=>parts[x]||'söz').join(' / ');
export function englishSenses(text){return String(text).split(/;\s*|\s+\/\s+/u).map(x=>x.replace(/\s*\([^)]*\)/gu,'').trim()).filter(Boolean);}
export function primaryEnglish(text){return englishSenses(text)[0]||String(text);}
export function exampleMeaningNote(item){
 const sense=item.exampleSense;
 return sense&&sense!==primaryEnglish(item.en)?`Bu nümunədə işlənən qarşılıq: «${sense}».`:'';
}
export function pronunciationText(item,example=false){return example?String(item.exampleEn||'').replace(/\s*\([^)]*\)/gu,'').trim():item.machine?item.en:primaryEnglish(item.en);}
const compareEnglish=new Intl.Collator('en').compare,compareAzerbaijani=new Intl.Collator('az').compare;
const searchKeys=new WeakMap();
function entryKeys(item){
 if(!searchKeys.has(item))searchKeys.set(item,{head:primaryEnglish(item.en),english:normalize(item.en,'en'),forms:englishSenses(item.en).map(loose),az:normalize(item.az),looseAz:loose(item.az),looseEn:loose(item.en)});
 return searchKeys.get(item);
}
export function rankLearningEntries(entries,query){
 const q=loose(query),exact=normalize(query),enExact=normalize(query,'en');
 return entries.map(item=>{const keys=entryKeys(item);const rank=!query?0:keys.english===enExact||keys.forms.includes(q)?0:keys.az===exact?1:keys.looseAz===q?2:keys.looseEn.startsWith(q)?3:4;return {item,keys,rank};})
  .sort((a,b)=>a.rank-b.rank||compareEnglish(a.keys.head,b.keys.head)||compareAzerbaijani(a.item.az,b.item.az)).map(x=>x.item);
}
export const audioIcon='<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="m11 4-6 5H2v6h3l6 5zM15 8c3 2 3 6 0 8m3-11c5 4 5 10 0 14"/></svg>';
const bookmark='<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 4h12v17l-6-4-6 4z"/></svg>';
export function renderStudyCard(item,{saved=false,category=''}){
 const phrase=!!item.register,badge=phrase?item.register:item.level;
 const senses=item.machine?[item.en]:englishSenses(item.en),head=item.machine?item.en:primaryEnglish(item.en),alternatives=senses.slice(1);
 return `<article class="word-card study-card ${phrase?'phrase-card':''}">
 <div class="word-card-top"><span class="${phrase?'register-badge':'level-badge'} ${e((badge||'Everyday').toLowerCase())}">${e(item.machine?'Onlayn':phrase?registerName(badge):levelName(badge))}</span><div class="card-tools"><button class="icon-button" data-speak="${e(item.id)}" data-lang="en" aria-label="İngiliscə dinlə: ${e(head)}">${audioIcon}</button><button class="icon-button ${saved?'is-saved':''}" data-save="${e(item.id)}" aria-label="${saved?'Saxlanılanlardan sil':'Saxla'}: ${e(head)}" aria-pressed="${saved}">${bookmark}</button></div></div>
 <button class="word-link" data-detail="${e(item.id)}" aria-label="İzahı aç: ${e(head)}"><h3 lang="en">${e(head)}</h3>${phrase?'':`<span class="pos">${e(partOfSpeech(item.pos))}</span>`}<p class="word-meaning" lang="az">${e(item.az)}</p>${alternatives.length?`<p class="other-meanings"><span>Digər qarşılıqlar:</span> <span lang="en">${e(alternatives.join(' · '))}</span></p>`:''}</button>
 ${phrase&&item.noteAz?`<p class="phrase-note" lang="az">${e(item.noteAz)}</p>`:''}
 ${item.exampleEn&&item.exampleAz?`<div class="card-example"><span class="example-label">NÜMUNƏ</span>${exampleMeaningNote(item)?`<p class="example-usage">${e(exampleMeaningNote(item))}</p>`:''}<p lang="en">${e(item.exampleEn)}</p><p lang="az">${e(item.exampleAz)}</p>${item.exampleNoteAz?`<p class="example-usage">${e(item.exampleNoteAz)}</p>`:''}<button class="example-audio" data-speak-example="${e(item.id)}" data-lang="en" aria-label="İngiliscə nümunəni dinlə">${audioIcon} Cümləni dinlə</button></div>`:''}
 <button class="word-footer" data-detail="${e(item.id)}"><span>${e(category)}${item.noteAz&&!phrase?' · İzah':''}</span><span aria-hidden="true">↗</span></button></article>`;
}
