export const LANGUAGE_KEY='agora-language';
export function currentLanguage(storage){try{return storage?.getItem(LANGUAGE_KEY)==='hy'?'hy':'ru'}catch{return 'ru'}}
export function localize(value,language){
 if(Array.isArray(value))return value.map(v=>localize(v,language));
 if(value&&typeof value==='object'){
  if(typeof value.ru==='string'&&typeof value.hy==='string'&&Object.keys(value).length===2)return value[language==='hy'?'hy':'ru'];
  return Object.fromEntries(Object.entries(value).map(([k,v])=>[k,localize(v,language)]));
 }
 return value;
}
export const escapeHTML=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
