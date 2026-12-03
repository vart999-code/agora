import {createTranslator,readLanguage,LANGUAGE_KEY,DRAFT_KEY,validDraft} from './i18n-core.js?v=brand10';
export {LANGUAGE_KEY,DRAFT_KEY,validDraft};
let requested='ru';
try{if(typeof window!=='undefined')requested=readLanguage(window.localStorage)}catch{}
export let locale=requested;
export let translationFailed=false;
let dictionary={};
if(locale==='hy'){
 try{const response=await fetch('./locales/hy.json?v=brand10');if(!response.ok)throw Error('translation');dictionary=await response.json()}
 catch{locale='ru';translationFailed=true}
}
const translator=createTranslator(dictionary,locale);
export const tr=translator.tr,html=translator.html,translateData=translator.data;
export const dateLocale=locale==='hy'?'hy-AM':'ru-RU';
if(typeof document!=='undefined'){
 document.documentElement.lang=locale;
 document.title=tr('AGORA — кабинет оратора');
 document.querySelectorAll('[data-i18n]').forEach(el=>{el.textContent=tr(el.textContent)});
 const description=document.querySelector('meta[name="description"]');if(description)description.content=tr(description.content);
}
