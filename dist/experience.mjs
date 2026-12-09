import {normalize} from './core.mjs';
import {englishSenses, primaryEnglish} from './learning.mjs?v=meaning-labels-1';

export function translationView(item, {direction = 'az-en', sourceText = '', selectedEnglish = ''} = {}) {
  const meanings = item.machine ? [item.en] : englishSenses(item.en);
  const matchingSource = direction === 'en-az'
    ? meanings.find(meaning => normalize(meaning,'en') === normalize(sourceText,'en')) : '';
  const english = meanings.includes(selectedEnglish) ? selectedEnglish : matchingSource || meanings[0] || item.en;
  const exampleSense = item.exampleSense || primaryEnglish(item.en);
  const specific = item.meaningExamples?.[english];
  const example = specific ? {...specific, noteAz:specific.noteAz || (english === exampleSense ? item.exampleNoteAz || '' : '')} : (english === exampleSense && item.exampleEn && item.exampleAz
    ? {en:item.exampleEn, az:item.exampleAz, noteAz:item.exampleNoteAz || ''} : null);
  const displayExample = example || (item.exampleEn && item.exampleAz ? {en:item.exampleEn, az:item.exampleAz, noteAz:`Bu cümlə başqa qarşılığı göstərir: «${exampleSense}». ${item.exampleNoteAz || ''}`.trim()} : null);
  return {english, output:direction === 'az-en' ? english : item.az, meanings, example, displayExample};
}

// A modest delay keeps typing responsive without redrawing hundreds of cards.
export function debounce(callback, delay = 120) {
  let timer;
  return (...args) => {clearTimeout(timer);timer=setTimeout(() => callback(...args), delay);};
}
