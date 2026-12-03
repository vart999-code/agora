import {tr,html,locale,dateLocale,translateData,translationFailed,LANGUAGE_KEY,DRAFT_KEY,validDraft} from './i18n.js?v=brand10';
// First-lesson observations are saved before the example and remain distinct
// from later practice. Optional fields keep pre-existing journals compatible.
export const FIRST_PRACTICE_STEPS=[0,2,3];
export function firstPracticeStep(step){return step===1?0:Math.min(3,step)}
export function ensureFirstSpeech(s){
 if(!s.teacher.firstSpeech)s.teacher.firstSpeech=[null,null,null];
 if(s.teacher.firstSpeechPlayer===undefined)s.teacher.firstSpeechPlayer=0;
 return s.teacher.firstSpeech;
}
export function firstSpeechReady(s,p){return [0,1,2].every(i=>s.rubrics[p][i]!==undefined||s.flow?.notObserved[p][i])}
export function captureFirstSpeech(s,p,performed=true,now=new Date().toISOString()){
 const records=ensureFirstSpeech(s);
 if(records[p])return false;
 if(performed&&!firstSpeechReady(s,p))throw Error(tr('Отметьте три действия или выберите «Не наблюдал».'));
 if(!performed){s.rubrics[p]={};s.flow.notObserved[p]=[true,true,true]}
 s.solo[p]=performed;
 records[p]={performed,rubrics:{...s.rubrics[p]},notObserved:[...s.flow.notObserved[p]],conditions:s.teacher.conditions[p],recordedAt:now};
 return true;
}
export function validateFirstSpeech(t){
 if(t.firstSpeechPlayer!==undefined&&(!Number.isInteger(t.firstSpeechPlayer)||t.firstSpeechPlayer<0||t.firstSpeechPlayer>2))throw Error(tr('Некорректный порядок первой речи'));
 if(t.firstSpeech===undefined)return;
 const object=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
 if(!Array.isArray(t.firstSpeech)||t.firstSpeech.length!==3)throw Error(tr('Некорректная запись первой речи'));
 for(const r of t.firstSpeech){
  if(r===null)continue;
  if(!object(r)||typeof r.performed!=='boolean'||!object(r.rubrics)||!Array.isArray(r.notObserved)||r.notObserved.length!==3||!r.notObserved.every(x=>typeof x==='boolean')||typeof r.conditions!=='string'||r.conditions.length>300||typeof r.recordedAt!=='string'||r.recordedAt.length>32||Number.isNaN(Date.parse(r.recordedAt)))throw Error(tr('Некорректная запись первой речи'));
  if(!Object.entries(r.rubrics).every(([k,v])=>/^[0-2]$/.test(k)&&Number.isInteger(v)&&v>=0&&v<=2)||![0,1,2].every(i=>(r.rubrics[i]!==undefined)!==r.notObserved[i])||!r.performed&&Object.keys(r.rubrics).length)throw Error(tr('Противоречивые наблюдения первой речи'));
 }
}
