import {tr,html,locale,dateLocale,translateData,translationFailed,LANGUAGE_KEY,DRAFT_KEY,validDraft} from './i18n.js?v=brand10';
// Stable learner identities; the three storage slots belong to a lesson attempt.
export const LEGACY_IDS=['legacy-0','legacy-1','legacy-2'];
export const MAX_LEARNERS=12;
export const idsFor=s=>s?.participants?.ids||LEGACY_IDS;
export const slotsFor=s=>idsFor(s).map((_,i)=>i);
export const hasWork=s=>!!s&&(Object.keys(s.checkin||{}).length>0||s.solo.some(Boolean)||s.rounds.some(Boolean)||s.answers.some(a=>Object.keys(a).length)||s.rubrics.some(a=>Object.keys(a).length)||s.reflection.some(Boolean)||s.notes.some(Boolean)||s.teacher?.conditions?.some(Boolean)||s.teacher?.lessonNote||s.teacher?.firstSpeech?.some(Boolean));
export function ensureRoster(state){
 if(!state.roster)state.roster={version:1,nextId:4,learners:state.players.map((p,i)=>({id:LEGACY_IDS[i],name:p.name,age:p.age,archived:false})),defaultIds:[...LEGACY_IDS]};
 for(const s of [...Object.values(state.sessions),...state.history.map(h=>h.result)])ensureParticipants(state,s,true);
 return state.roster;
}
export function ensureParticipants(state,s,legacy=false){
 if(!s.participants){const ids=legacy?[...LEGACY_IDS]:[...state.roster.defaultIds];s.participants={version:1,ids,snapshot:ids.map(id=>{const p=state.roster.learners.find(p=>p.id===id);return {id,name:p.name,age:p.age}})}}
 return s.participants;
}
export function learnersFor(state,s){
 return idsFor(s).map((id,i)=>{
  const snap=s.participants?.snapshot?.[i];
  if((s.done||s.flow?.savedAt||s.archivedAt)&&snap)return snap;
  return state.roster?.learners.find(p=>p.id===id)||snap||{...state.players[i],id};
 });
}
export function addLearner(roster){
 if(roster.learners.length>=MAX_LEARNERS)throw Error(tr('В профиле можно хранить до 12 учеников, включая архив.'));
 let id;do{id='learner-'+roster.nextId++}while(roster.learners.some(p=>p.id===id));
 let n=roster.learners.length+1,name=tr('Ученик ')+n;while(roster.learners.some(p=>p.name.toLocaleLowerCase()===name.toLocaleLowerCase()))name=tr('Ученик ')+(++n);
 const p={id,name,age:8,archived:false};roster.learners.push(p);return p;
}
export function applyParticipants(state,lessonId,ids,createSession,now=new Date().toISOString()){
 const roster=ensureRoster(state);
 if(!Array.isArray(ids)||ids.length<1||ids.length>3||new Set(ids).size!==ids.length||ids.some(id=>!roster.learners.some(p=>p.id===id&&!p.archived)))throw Error(tr('Выберите от одного до трёх учеников.'));
 const old=state.sessions[lessonId];
 if(old?.done||old?.flow?.savedAt)return {changed:false,reported:true};
 if(old&&JSON.stringify(idsFor(old))===JSON.stringify(ids)){
  old.participants.snapshot=ids.map(id=>{const p=roster.learners.find(p=>p.id===id);return {id,name:p.name,age:p.age}});return {changed:false};
 }
 if(old&&hasWork(old)&&state.history.length>=200)throw Error(tr('История заполнена. Сначала скачайте журнал.'));
 if(old&&hasWork(old)){const archived=structuredClone(old);archived.archivedAt=now;state.history.push({lessonId:Number(lessonId),reason:'participants',result:archived})}
 const fresh=createSession();fresh.participants={version:1,ids:[...ids],snapshot:ids.map(id=>{const p=roster.learners.find(p=>p.id===id);return {id,name:p.name,age:p.age}})};
 if(old){
  fresh.teacher.prep=[...(old.teacher?.prep||[false,false,false])];fresh.teacher.lessonNote=old.teacher?.lessonNote||'';
  fresh.teacher.assessmentSource=old.teacher?.assessmentSource||(old.rubrics.some(r=>Object.keys(r).length)?'legacy':'adult');
  if(old.teacher?.firstSpeech){fresh.teacher.firstSpeech=[null,null,null];fresh.teacher.firstSpeechPlayer=0}
  fresh.flow={version:3,phase:0,methodRead:false,maxPhase:0,checklistStep:0,facts:[null,null,null,null,null],notObserved:[[false,false,false],[false,false,false],[false,false,false]],savedAt:null};
  for(let i=0;i<ids.length;i++){
   const from=idsFor(old).indexOf(ids[i]);if(from<0)continue;
   for(const field of ['answers','rubrics'])fresh[field][i]=structuredClone(old[field][from]);
   for(const field of ['solo','notes','reflection'])fresh[field][i]=old[field][from];
   if(old.checkin[from]!==undefined)fresh.checkin[i]=old.checkin[from];
   fresh.teacher.conditions[i]=old.teacher?.conditions?.[from]||'';
   if(old.teacher?.firstSpeech)fresh.teacher.firstSpeech[i]=structuredClone(old.teacher.firstSpeech[from]);
   fresh.teacher.firstAnswers[i]=structuredClone(old.teacher?.firstAnswers?.[from]||(Object.keys(old.answers[from]).length===4?old.answers[from]:null));
   fresh.flow.notObserved[i]=[...(old.flow?.notObserved?.[from]||[false,false,false])];
  }
 }
 state.sessions[lessonId]=fresh;return {changed:true,archived:!!old&&!!hasWork(old)};
}
export function allAttempts(state){
 const rows=[...Object.entries(state.sessions).filter(([,s])=>s.done||s.flow?.savedAt).map(([id,result])=>({lessonId:Number(id),result,key:'s'+id})),...state.history.map((h,i)=>({...h,key:'h'+i}))];
 return rows.sort((a,b)=>(b.result.archivedAt||b.result.flow?.savedAt||b.result.completedAt||'').localeCompare(a.result.archivedAt||a.result.flow?.savedAt||a.result.completedAt||''));
}
export function attemptsFor(state,id){return allAttempts(state).filter(a=>idsFor(a.result).includes(id))}
export function completedFor(state,id){const set=new Set();for(const a of allAttempts(state)){const slot=idsFor(a.result).indexOf(id);if(a.result.done&&slot>=0&&a.result.reflection[slot])set.add(a.lessonId)}return set}
export function validateRoster(r){
 const validId=id=>typeof id==='string'&&/^(legacy-[0-2]|learner-[1-9][0-9]{0,5})$/.test(id);
 if(!r||r.version!==1||!Number.isInteger(r.nextId)||r.nextId<4||r.nextId>1000000||!Array.isArray(r.learners)||r.learners.length<3||r.learners.length>MAX_LEARNERS)throw Error(tr('Некорректный профиль группы'));
 if(!r.learners.every(p=>p&&validId(p.id)&&typeof p.name==='string'&&p.name.trim().length>0&&p.name.length<=24&&[8,11].includes(p.age)&&typeof p.archived==='boolean'))throw Error(tr('Проверьте имена и варианты заданий.'));
 const ids=new Set(r.learners.map(p=>p.id)),names=new Set(r.learners.map(p=>p.name.trim().toLocaleLowerCase()));
 if(ids.size!==r.learners.length||names.size!==r.learners.length||LEGACY_IDS.some(id=>!ids.has(id)))throw Error(tr('Имена и идентификаторы учеников должны отличаться.'));
 if(!Array.isArray(r.defaultIds)||r.defaultIds.length<1||r.defaultIds.length>3||new Set(r.defaultIds).size!==r.defaultIds.length||r.defaultIds.some(id=>!r.learners.some(p=>p.id===id&&!p.archived)))throw Error(tr('Выберите от одного до трёх учеников.'));
 return true;
}
export function validateParticipants(p,knownIds){
 if(!p||p.version!==1||!Array.isArray(p.ids)||p.ids.length<1||p.ids.length>3||new Set(p.ids).size!==p.ids.length||!Array.isArray(p.snapshot)||p.snapshot.length!==p.ids.length)throw Error(tr('Некорректный состав урока'));
 if(!p.snapshot.every((x,i)=>x&&x.id===p.ids[i]&&knownIds.has(x.id)&&typeof x.name==='string'&&x.name.trim().length&&x.name.length<=24&&[8,11].includes(x.age)))throw Error(tr('Некорректные данные участников урока'));
 return true;
}
