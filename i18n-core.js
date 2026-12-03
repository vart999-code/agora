// Only authored course text and static UI fragments go through this translator.
// Interpolated names, notes and journal records are deliberately left untouched.
export function createTranslator(dictionary={},language='ru'){
 const lookup=text=>{
  if(language!=='hy')return text;
  if(Object.hasOwn(dictionary,text))return dictionary[text];
  const key=text.trim();
  return key&&Object.hasOwn(dictionary,key)?text.replace(key,dictionary[key]):text;
 };
 const tr=value=>{
  const text=String(value);
  if(language!=='hy')return text;
  if(Object.hasOwn(dictionary,text))return dictionary[text];
  return text.split(/([<>"'\r\n])/).map(lookup).join('');
 };
 const html=(parts,...values)=>parts.reduce((out,part,i)=>out+tr(part)+(i<values.length?String(values[i]):''),'');
 const data=value=>typeof value==='string'?lookup(value):Array.isArray(value)?value.map(data):value&&typeof value==='object'?Object.fromEntries(Object.entries(value).map(([k,v])=>[k,data(v)])):value;
 return {tr,html,data};
}
export const LANGUAGE_KEY='agora-language';
export const DRAFT_KEY='agora-language-profile-draft';
export function readLanguage(storage){try{return storage?.getItem(LANGUAGE_KEY)==='hy'?'hy':'ru'}catch{return 'ru'}}
export function validDraft(value,hash){
 const d=value?.draft;
 return value?.hash===hash&&d?.version===1&&Array.isArray(d.learners)&&d.learners.length>=3&&d.learners.length<=12&&d.learners.every(p=>p&&/^(legacy-[0-2]|learner-[1-9][0-9]{0,5})$/.test(p.id)&&typeof p.name==='string'&&p.name.length<=24&&[8,11].includes(p.age)&&typeof p.archived==='boolean')&&new Set(d.learners.map(p=>p.id)).size===d.learners.length&&Number.isInteger(d.nextId)&&d.nextId>=4&&d.nextId<=1000000&&Array.isArray(value.selection)&&value.selection.length<=3&&value.selection.every(id=>d.learners.some(p=>p.id===id&&!p.archived));
}
