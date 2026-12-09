// Exact matching deliberately preserves Azerbaijani ı/i and all accented letters.
export function normalize(value,lang='az') {return String(value).normalize('NFC').toLocaleLowerCase(lang).replace(/[’‘]/gu,"'").trim().replace(/[.!?,;:…]+$/gu,'').replace(/\s+/gu,' ').trim();}
export function loose(value) {return normalize(value).replace(/[əıöüğşç]/gu,c=>({'ə':'e','ı':'i','ö':'o','ü':'u','ğ':'g','ş':'s','ç':'c'}[c])).normalize('NFD').replace(/\p{M}/gu,'');}
const searchDocuments=new WeakMap();
let lastSearchQuery,lastLooseQuery;
export function searchMatches(item,query) {
 if(query!==lastSearchQuery){lastSearchQuery=query;lastLooseQuery=loose(query);}
 const q=lastLooseQuery;if(!q)return true;
 const aliases=(item.aliases||[]).join('\u0000');
 let cached=searchDocuments.get(item);
 if(!cached||cached.az!==item.az||cached.en!==item.en||cached.aliases!==aliases){
  cached={az:item.az,en:item.en,aliases,fields:[item.az,item.en,...(item.aliases||[])].map(loose)};
  searchDocuments.set(item,cached);
 }
 return cached.fields.some(value=>value.includes(q));
}
function englishForms(value) {return [value,...value.split(/;\s*|\s+\/\s+/u)].flatMap(x=>[normalize(x,'en'),normalize(x.replace(/\s*\([^)]*\)/gu,''),'en')]);}
export function exactMatches(data,input,direction='az-en') {const fromAz=direction==='az-en', key=normalize(input,fromAz?'az':'en');if(!key)return [];
 const all=[...data.phrases,...data.entries];
 return all.filter(item=>fromAz?normalize(item.az)===key:typeof item.en==='string'&&englishForms(item.en).includes(key));
}
export function selectOnlineTranslation(data,input,direction='az-en') {
 if(data.quotaFinished||Number(data.responseStatus)===429)throw new Error('Onlayn xidmətin gündəlik limiti dolub. Topludakı söz və ifadələrə baxa bilərsiniz.');
 if(Number(data.responseStatus)!==200)throw new Error('Onlayn xidmət bu mətni tərcümə edə bilmədi. Daha qısa cümlə yazın və ya lüğətdə söz axtarın.');
 const source=direction==='az-en'?'az':'en',target=direction==='az-en'?'en':'az';
 // MyMemory can rank a fuzzy corpus match above machine translation, adding words
 // that were never in the input. Never accept such a match as the translation.
 const candidates=(Array.isArray(data.matches)?data.matches:[]).filter(m=>typeof m.segment==='string'&&typeof m.translation==='string'&&m.translation.trim()&&normalize(m.segment,source)===normalize(input,source)&&String(m.source||'').toLowerCase().startsWith(source)&&String(m.target||'').toLowerCase().startsWith(target));
 candidates.sort((a,b)=>(String(b['created-by']).startsWith('MT')?1:0)-(String(a['created-by']).startsWith('MT')?1:0)||Number(b.match||0)-Number(a.match||0));
 if(!candidates.length)throw new Error('Xidmətin ilkin mətni sizin yazdığınıza tam uyğun gəlmədi. Yanlış nəticə göstərməmək üçün bu tərcümə qəbul edilmədi. Daha qısa cümlə yazın.');
 return candidates[0].translation.trim();
}
export function isAllowedLength(value) {return [...value].length<=240&&new TextEncoder().encode(value).length<=500;}
export function rankEntries(entries,query) {const q=loose(query);const exact=normalize(query);const rank=e=>normalize(e.az)===exact?0:loose(e.az)===q?1:loose(e.en)===q?2:loose(e.az).startsWith(q)?3:4;return entries.slice().sort((a,b)=>(query?rank(a)-rank(b):0)||a.az.localeCompare(b.az,'az'));}

// Larger drafts are sent only after Translate, in service-sized, whole-word parts.
export function splitTranslationText(value){
 const text=String(value).trim();
 if(text.length>6000)throw new Error('Mətn 6 000 işarədən uzundur. Yazdıqlarınız saxlanılıb; tərcümə üçün mətni hissələrə ayırın.');
 if(!text)return [];
 if(isAllowedLength(text))return [text];
 const chunks=[];let chunk='';
 function add(unit){const next=chunk?chunk+' '+unit:unit;if(!isAllowedLength(next)){chunks.push(chunk);chunk=unit;}else chunk=next;}
 for(const sentence of text.split(/(?<=[.!?…])\s+/u)){
  if(isAllowedLength(sentence)){add(sentence);continue;}
  for(const word of sentence.split(/\s+/u)){
   if(!isAllowedLength(word))throw new Error('Çox uzun söz və ya boşluqsuz mətn var. Tərcümə üçün boşluqları yoxlayın.');
   add(word);
  }
 }
 if(chunk)chunks.push(chunk);return chunks;
}
