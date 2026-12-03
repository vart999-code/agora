import {tr,html,locale,dateLocale,translateData,translationFailed,LANGUAGE_KEY,DRAFT_KEY,validDraft} from './i18n.js?v=brand10';
import {slotsFor} from './roster-model.js?v=brand10';
import {validateFirstSpeech} from './first-speech.js?v=brand10';
export const STEP_MINUTES=[2,5,5,9,6,3];
export function createTeacher(existing=null){
 const hasRatings=existing?.rubrics?.some(r=>Object.keys(r).length>0);
 return {version:2,prep:[false,false,false],activeRound:0,activePlayer:0,activeQuestion:0,reflectionPlayer:0,lessonNote:'',conditions:['','',''],assessmentSource:hasRatings?'legacy':'adult',firstAnswers:[0,1,2].map(i=>existing&&Object.keys(existing.answers[i]).length===4?{...existing.answers[i]}:null)};
}
export function createSession(){return {step:0,checkin:{},solo:[false,false,false],rounds:[false,false,false],answers:[{},{},{}],rubrics:[{},{},{}],notes:['','',''],reflection:[false,false,false],timer:{step:0,remaining:120,running:false,deadline:null},done:false,teacher:createTeacher()}}
export function completionIssues(s){const ps=slotsFor(s),issues=[];if(ps.some(p=>s.checkin[p]===undefined))issues.push(tr('Отметьте готовность каждого ребёнка.'));if(!ps.every(p=>s.solo[p]))issues.push(tr('Зафиксируйте личную пробу каждого.'));if(!s.rounds.every(Boolean))issues.push(tr('Проведите три командных раунда.'));if(!ps.every(p=>Object.keys(s.answers[p]).length===4))issues.push(tr('Запишите четыре ответа каждого ребёнка.'));if(!ps.every(p=>Object.keys(s.rubrics[p]).length===3))issues.push(tr('Заполните три наблюдения для каждого.'));if(!ps.every(p=>s.reflection[p]))issues.push(tr('Подведите личный итог с каждым ребёнком.'));return issues}
export function chooseNextPractice(lesson,session,player){
 const r=session.rubrics[player],a=session.answers[player];
 if(Object.keys(r).length<3)return {type:'observe',text:tr('Сначала выслушайте речь и отметьте три наблюдаемых действия.')};
 const zero=lesson.rubric.findIndex((_,i)=>r[i]===0);
 if(zero>=0)return {type:'support',text:html`Повторите короткий фрагмент с подсказкой: «${lesson.rubric[zero]}». Не добавляйте сразу другие задачи.`};
 const error=lesson.quiz.findIndex((q,i)=>a[i]!==undefined&&a[i]!==q.correct);
 if(error>=0)return {type:'review',text:html`Вернитесь к правилу из вопроса ${error+1}: ${lesson.quiz[error].explanation} Затем задайте похожий вопрос на новой теме.`};
 if(Object.keys(a).length<lesson.quiz.length)return {type:'quiz_pending',text:tr('Знание правила пока проверено не полностью. На следующей встрече задайте оставшиеся вопросы.')};
 const supported=lesson.rubric.findIndex((_,i)=>r[i]===1);
 if(supported>=0)return {type:'fade',text:html`Уменьшите одну подсказку и повторите: «${lesson.rubric[supported]}».`};
 return {type:'transfer',text:html`Предложите новую тему с тем же приёмом. Вариант: ${lesson.challenge}`};
}
export function captureFirstAnswers(s,player){if(Object.keys(s.answers[player]).length===4&&!s.teacher.firstAnswers[player])s.teacher.firstAnswers[player]={...s.answers[player]}}
export function validateTeacher(t){
 const obj=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
 const int=(v,n)=>Number.isInteger(v)&&v>=0&&v<=n;
 const triple=(a,fn)=>Array.isArray(a)&&a.length===3&&a.every(fn);
 const map=a=>obj(a)&&Object.keys(a).length===4&&Object.entries(a).every(([k,v])=>/^[0-3]$/.test(k)&&Number.isInteger(v)&&v>=-1&&v<=2);
 if(!obj(t)||t.version!==2||!triple(t.prep,x=>typeof x==='boolean')||!int(t.activeRound,2)||!int(t.activePlayer,2)||!int(t.activeQuestion,3)||!int(t.reflectionPlayer,2)||typeof t.lessonNote!=='string'||t.lessonNote.length>600||!triple(t.conditions,x=>typeof x==='string'&&x.length<=300)||!['adult','legacy'].includes(t.assessmentSource)||!triple(t.firstAnswers,a=>a===null||map(a)))throw Error(tr('Некорректные записи ведущего'));
 validateFirstSpeech(t);return true;
}
