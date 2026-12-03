import {tr,html,locale,dateLocale,translateData,translationFailed,LANGUAGE_KEY,DRAFT_KEY,validDraft} from './i18n.js?v=brand10';
import {slotsFor} from './roster-model.js?v=brand10';
// V3 adds an adult workflow without changing the original quiz or rubric values.
import {completionIssues} from './instructor-model.js?v=brand10';
export const PHASES=[tr('Методика'),tr('Занятие'),tr('Тест'),tr('Чек-лист'),tr('Результаты')];
export const FACTS=[tr('Каждый ребёнок получил личную речевую пробу'),tr('Проведены три раунда, каждый побывал во всех ролях'),tr('Записаны фактические ответы всех троих на четыре вопроса'),tr('Каждый получил один конкретный совет и возможность повторить фрагмент'),tr('С каждым обсуждены личный итог и помощь товарища')];
export function ensureFlow(s){
 if(!s.flow)s.flow={version:3,phase:s.done?4:0,methodRead:false,facts:FACTS.map(()=>s.done?true:null),notObserved:[0,1,2].map(()=>[false,false,false]),savedAt:s.done?s.completedAt:null};
 if(s.flow.maxPhase===undefined)s.flow.maxPhase=s.flow.phase;
 if(s.flow.checklistStep===undefined)s.flow.checklistStep=s.flow.phase===3?1:0;
 return s.flow;
}
export function reported(s){return !!(s?.done||s?.flow?.savedAt)}
export function currentLesson(state){if(Number.isInteger(state.currentLesson)&&state.currentLesson>=1&&state.currentLesson<=48)return state.currentLesson;for(let i=1;i<=48;i++)if(!reported(state.sessions[i])&&!state.history.some(h=>h.lessonId===i&&reported(h.result)))return i;return 48}
export function reportIssues(s){const f=ensureFlow(s),issues=[];if(f.facts.some(x=>x===null))issues.push(tr('Отметьте каждый факт: «Сделано» или «Не успели».'));if(slotsFor(s).some(p=>[0,1,2].some(i=>s.rubrics[p][i]===undefined&&!f.notObserved[p][i])))issues.push(tr('Для каждого действия выберите наблюдение или «Не наблюдал».'));return issues}
export function recordObservation(s,p,i,value){const f=ensureFlow(s);if(value===-1){delete s.rubrics[p][i];f.notObserved[p][i]=true}else{s.rubrics[p][i]=value;f.notObserved[p][i]=false}}
export function saveReport(s,now=new Date().toISOString()){
 const issues=reportIssues(s);if(issues.length)return issues;
 const f=ensureFlow(s);s.done=f.facts.every(x=>x===true)&&completionIssues(s).length===0;
 f.savedAt=now;f.phase=4;f.maxPhase=4;if(s.done)s.completedAt=now;return [];
}
export function validateFlow(f,s){
 const triple=(a,fn)=>Array.isArray(a)&&a.length===3&&a.every(fn),date=x=>typeof x==='string'&&x.length<=32&&!Number.isNaN(Date.parse(x));
 if(!f||f.version!==3||!Number.isInteger(f.phase)||f.phase<0||f.phase>4||typeof f.methodRead!=='boolean'||!Array.isArray(f.facts)||f.facts.length!==5||!f.facts.every(x=>x===null||typeof x==='boolean')||!triple(f.notObserved,a=>triple(a,x=>typeof x==='boolean'))||!(f.savedAt===null||date(f.savedAt)))throw Error(tr('Некорректный маршрут урока'));
 if(f.maxPhase!==undefined&&(!Number.isInteger(f.maxPhase)||f.maxPhase<0||f.maxPhase>4))throw Error(tr('Некорректный доступный этап'));
 if(f.firstChecklistVersion!==undefined&&f.firstChecklistVersion!==1)throw Error(tr('Некорректный порядок итогов'));
 if(f.checklistStep!==undefined&&(!Number.isInteger(f.checklistStep)||f.checklistStep<0||f.checklistStep>(s?slotsFor(s).length:3)))throw Error(tr('Некорректный шаг итогов'));
 if(s&&s.rubrics.some((r,p)=>[0,1,2].some(i=>r[i]!==undefined&&f.notObserved[p][i])))throw Error(tr('Наблюдение не может одновременно отсутствовать и иметь оценку'));
 if(f.savedAt&&(f.facts.some(x=>x===null)||s&&slotsFor(s).some(p=>[0,1,2].some(i=>s.rubrics[p][i]===undefined&&!f.notObserved[p][i]))))throw Error(tr('Незаполненный отчёт'));
 if(f.phase===4&&!f.savedAt)throw Error(tr('Нет сохранённого отчёта'));
 if(s?.done&&f.facts.some(x=>x!==true))throw Error(tr('Полное занятие содержит пропущенные факты'));
 return true;
}
