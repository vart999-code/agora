import {tr,html,locale,dateLocale,translateData,translationFailed,LANGUAGE_KEY,DRAFT_KEY,validDraft} from './i18n.js?v=brand10';
import {createState,validateImport,saveState,scoreQuiz,rolesFor} from './model.js?v=brand10';
import {createSession,createTeacher,STEP_MINUTES,completionIssues,chooseNextPractice,captureFirstAnswers} from './instructor-model.js?v=brand10';
import {PHASES,FACTS,ensureFlow,reported,currentLesson,reportIssues,recordObservation,saveReport} from './flow-model.js?v=brand10';
import {LEGACY_IDS,MAX_LEARNERS,ensureRoster,ensureParticipants,learnersFor,idsFor,slotsFor,hasWork,addLearner,applyParticipants,allAttempts,attemptsFor,completedFor,validateRoster} from './roster-model.js?v=brand10';
import {FIRST_PRACTICE_STEPS,firstPracticeStep,ensureFirstSpeech,firstSpeechReady,captureFirstSpeech} from './first-speech.js?v=brand10';
import {esc,icon,modules} from './ui.js?v=brand10';
import {scienceScreen} from './evidence-view.js?v=brand10';

let storage,state,recovery=false,storageOK=true;
try{storage=window.localStorage;const raw=storage.getItem('agora-v1');if(raw){try{state=JSON.parse(raw);validateImport(state);if(!state.roster&&!storage.getItem('agora-before-parent-v4'))storage.setItem('agora-before-parent-v4',raw)}catch{storage.setItem('agora-recovery',raw);recovery=true;state=createState()}}else state=createState()}catch{storage={getItem(){return null},setItem(){throw Error('Storage unavailable')}};state=state||createState();storageOK=false}
ensureRoster(state);
for(const s of [...Object.values(state.sessions),...state.history.map(h=>h.result)]){s.timer.running=false;s.timer.deadline=null}
let lessons=[],guides=[],evidence=[],methods=[],methodSources=[],screen='lesson',lessonId=state.currentLesson||1,reportView=null,expanded=1,profileDraft=null,profileSelection=[],profileError='';
const main=document.getElementById('app');
const button=(text,action,attrs='',kind='')=>`<button type="button" class="btn ${kind}" data-action="${action}" ${attrs}>${text}</button>`;
const l=()=>lessons[lessonId-1],g=()=>guides[lessonId-1];
function session(){
 if(reportView)return reportView;
 if(!state.sessions[lessonId]){const fresh=createSession();ensureParticipants(state,fresh);state.sessions[lessonId]=fresh}
 const s=state.sessions[lessonId];ensureParticipants(state,s,true);if(!s.teacher)s.teacher=createTeacher(s);ensureFlow(s);
 s.teacher.activePlayer=Math.min(s.teacher.activePlayer,idsFor(s).length-1);s.teacher.reflectionPlayer=Math.min(s.teacher.reflectionPlayer,idsFor(s).length-1);
 if(lessonId===1){if(s.flow.phase===3&&!reported(s)&&s.flow.firstChecklistVersion===undefined){s.flow.checklistStep=0;s.flow.firstChecklistVersion=1}ensureFirstSpeech(s);s.teacher.firstSpeechPlayer=Math.min(s.teacher.firstSpeechPlayer,idsFor(s).length-1);if(s.flow.phase===1)s.step=firstPracticeStep(s.step)}
 return s;
}
const pupils=()=>learnersFor(state,session());
const name=p=>esc(pupils()[p]?.name||tr('Взрослый'));
const locked=()=>!!reportView||reported(session());
const badge=(p)=>`<span class="avatar a${p%3}" aria-hidden="true">${esc(pupils()[p]?.name.slice(0,1)||tr('В'))}</span>`;
const countLabel=n=>n===1?tr('1 ребёнок'):n===2?tr('2 ребёнка'):tr('3 ребёнка');
const reportDate=s=>s.flow?.savedAt||s.completedAt||s.archivedAt;
function persist(){storageOK=saveState(storage,state);const box=document.getElementById('storage-alert');if(box)box.hidden=storageOK}
let toastTimer;
function toast(text){const box=document.getElementById('notice');box.textContent=text;box.classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>box.classList.remove('show'),5500)}
function heading(title,subtitle=''){return `<div class="pagehead"><div><h1>${esc(title)}</h1>${subtitle?`<p>${esc(subtitle)}</p>`:''}</div></div>`}
function chrome(content){
 const active=screen==='profile'?'':screen;
 return html`<div class="shell adult flow-shell parent-shell ${screen==='lesson'&&lessonId===1?'lesson-one':''} ${screen==='lesson'&&lessonId===1&&session().flow.phase===1&&session().step===2?'speech-focus':''} ${screen==='lesson'&&session().flow.phase===2?'quiz-focus':''}"><main class="main" id="main" tabindex="-1"><header class="topbar flow-top"><div class="header-row"><a href="#lesson/${state.currentLesson||lessonId}" class="flow-brand"><img class="agora-wordmark" src="./assets/agora-wordmark.svg?v=aligned8" alt="AGORA"><small>Ораторское искусство</small></a><div class="header-tools">${button(icon('team')+tr('<span>Ученики</span>'),'navigate',tr('data-screen="profile" aria-label="Ученики"'),'profile-access '+(screen==='profile'?'primary':''))}${button(tr('Основа программы'),'navigate','data-screen="science"','soft foundation-access')}</div><div class="language-switch" role="group" aria-label="${tr('Язык приложения')}"><button type="button" data-action="language" data-locale="ru" lang="ru" aria-pressed="${locale==='ru'}">RU</button><button type="button" data-action="language" data-locale="hy" lang="hy" aria-pressed="${locale==='hy'}">Հայերեն</button></div></div><img class="mobile-agora-art" src="./assets/agora-header-extended-v2.jpg" alt="" aria-hidden="true"></header><div id="storage-alert" class="storage-warning" role="alert" ${storageOK?'hidden':''}>Не удалось сохранить записи на этом устройстве. Скачайте журнал в «Результатах» перед закрытием.</div>${recovery?html`<div class="storage-warning" role="alert">Исходный журнал требует восстановления. ${button(tr('Скачать исходные записи'),'recovery')}</div>`:''}${content}<footer class="footnote">${icon('shield')} Прогресс хранится на этом устройстве. Резервная копия — в «Результатах».</footer></main>${screen==='lesson'?actionBar():''}<nav class="bottom-nav" aria-label="Основные разделы">${[['lesson',tr('Урок'),'book'],['path',tr('Наш путь'),'path'],['team',tr('Результаты'),'team']].map(([key,title,ic])=>`<button type="button" data-action="navigate" data-screen="${key}" class="${active===key?'active':''}" ${active===key?'aria-current="page"':''}>${icon(ic)}<span>${title}</span></button>`).join('')}</nav></div>`;
}
function phaseHeading(){
 const s=session(),f=s.flow,step=f.phase,max=reported(s)||reportView?4:Math.max(f.maxPhase||0,step),finished=[f.methodRead||s.done,s.done||slotsFor(s).every(i=>s.checkin[i]!==undefined&&s.solo[i])&&s.rounds.every(Boolean),slotsFor(s).every(i=>Object.keys(s.answers[i]).length===4),reported(s)];
 return html`${heading(l().title,html`Урок ${lessonId} из 48 · ${modules[l().module-1][0]}`)}<div class="lesson-context"><div><span class="eyebrow">Цель урока</span><p>${esc(l().goal)}</p></div><div class="today-pupils"><strong>${pupils().map(p=>esc(p.name)).join(', ')}</strong>${button(tr('Состав урока'),'navigate','data-screen="profile"','compact soft')}</div></div><nav class="parent-phases" aria-label="Порядок прохождения урока">${PHASES.map((title,i)=>html`<button type="button" data-action="phase" data-id="${i}" class="${i===step?'active':''} ${i<step&&finished[i]?'past':''}" ${i===step?'aria-current="step"':''} aria-label="Этап ${i+1}: ${title}" ${i>max||i===4&&!locked()?'disabled':''}><span>${i+1}</span><strong>${title}</strong>${i<step&&finished[i]?'<span class="phase-tick" aria-hidden="true">✓</span>':''}</button>`).join('')}</nav>`;
}
function currentTask(title,explanation,meta=''){
 return html`<section class="parent-cue" aria-label="Что делать сейчас"><div class="cue-mark" aria-hidden="true">${icon('book')}</div><div>${meta?`<span class="eyebrow">${esc(meta)}</span>`:''}<h2>${esc(title)}</h2><p>${esc(explanation)}</p></div></section>`;
}
function lessonScreen(){
 const s=session(),phase=s.flow.phase;
 return phaseHeading()+[methodStage,practiceStage,quizStage,checklistStage,reportStage][phase]();
}
function methodStage(){
 const m=methods[lessonId-1],guide=g(),s=session();
 return html`${currentTask(tr('Подготовьтесь к занятию'),html`Прочитайте три действия ниже. Когда будете готовы, нажмите «${hasWork(s)?tr('Продолжить занятие'):tr('Начать занятие')}» внизу экрана.`,tr('Этап 1 из 5 · до встречи с детьми'))}<section class="card method-overview"><div class="method-reason"><h3>Зачем этот урок</h3><p>${esc(m?.why||guide.beforeClass)}</p></div><h3>Ваши три действия</h3><ol class="instruction-list">${(m?.teacherInstructions||[guide.beforeClass,guide.demonstration,guide.feedback]).map(x=>`<li>${esc(x)}</li>`).join('')}</ol>${lessonId===48?tr('<div class="info warning"><strong>Первую речь выслушайте до примера.</strong><p>Сохраните наблюдения, затем обсудите улучшение.</p></div>'):''}</section><details class="card" open><summary>Что подготовить</summary>${guide.materials.map((x,i)=>`<label class="checkline"><input type="checkbox" data-action="prep" data-index="${i}" ${s.teacher.prep[i]?'checked':''} ${locked()?'disabled':''}><span>${esc(x)}</span></label>`).join('')}</details><details class="card"><summary>Как понять, что получается</summary><ul class="bullet-list">${l().rubric.map(x=>`<li>${esc(x)}</li>`).join('')}</ul><p>${lessonId===1?tr('Во время первой речи отметьте: сам, с подсказкой, пока нет или не наблюдал. Повторно оценивать эту речь в конце не нужно.'):tr('После урока отметьте: сам, с подсказкой, пока нет или не наблюдал.')}</p></details><details class="card"><summary>Если нужно упростить или усложнить</summary><h3>Больше помощи</h3><p>${esc(guide.scaffold)}</p><h3>Больше самостоятельности</h3><p>${esc(guide.extend)}</p><p>${esc(guide.pitfall)}</p></details><details class="card"><summary>Сценарий и тест целиком</summary>${guide.steps.map(st=>html`<h3>${esc(st.title)} · около ${st.minutes} мин</h3><p>${esc(st.action)}</p><blockquote>«${esc(st.say)}»</blockquote>`).join('')}<h3>Вопросы и ответы для ведущего</h3>${l().quiz.map((q,i)=>html`<p><strong>${i+1}. ${esc(q.question)}</strong><br>${q.options.map((x,j)=>`${[tr('А'),tr('Б'),tr('В')][j]}. ${esc(x)}`).join('<br>')}<br>Ответ: ${esc(q.options[q.correct])}. ${esc(q.explanation)}</p>`).join('')}${button(tr('Распечатать сценарий'),'print')}</details>`;
}
function practiceStage(){
 if(lessonId===1)return firstLessonPractice();
 const s=session(),st=Math.min(3,s.step),guide=g();
 const titles=[tr('Договоритесь о начале'),tr('Покажите один приём'),tr('Дайте слово каждому'),tr('Проведите три раунда')];
 return html`${currentTask(titles[st],guide.steps[st].action,html`Этап 2 из 5 · упражнение ${st+1} из 4 · около ${STEP_MINUTES[st]} мин`)}<section class="card practice-content"><div class="parent-say"><span class="eyebrow">Скажите детям</span><blockquote>«${esc(guide.steps[st].say)}»</blockquote></div>${[openingStage,exampleStage,soloStage,roundStage][st]()}</section>`;
}
function firstSpeechSummary(p){
 const r=session().teacher.firstSpeech?.[p];if(!r)return '';
 return `<div class="first-speech-record"><p class="saved-label">${r.performed?tr('Первая речь сохранена'):tr('Речь пропущена — оценок нет')}</p><ul class="observations-list">${l().rubric.map((text,i)=>`<li><span>${esc(text)}</span><strong>${r.rubrics[i]===undefined?tr('не наблюдал'):[tr('пока нет'),tr('с подсказкой'),tr('сам')][r.rubrics[i]]}</strong></li>`).join('')}</ul>${r.conditions?html`<p><strong>Помощь и условия:</strong> ${esc(r.conditions)}</p>`:''}<p class="small muted">${r.performed?tr('Эта запись относится к первой речи, до примера и тренировки.'):tr('Сохранён пропуск первой речи. Когда ребёнок будет готов, можно провести этот урок снова.')}</p></div>`;
}
function firstLessonPractice(){
 const s=session(),t=s.teacher,st=firstPracticeStep(s.step),block=FIRST_PRACTICE_STEPS.indexOf(st),guide=g().steps[block];
 const cue=currentTask(guide.title,guide.action,html`Этап 2 из 5 · часть ${block+1} из 3 · около ${guide.minutes} мин`);
 const say=html`<div class="parent-say"><span class="eyebrow">Скажите детям</span><blockquote>«${esc(guide.say)}»</blockquote></div>`;
 if(st===0)return cue+html`<section class="card practice-content">${say}${openingStage()}<div class="task-card"><h3>Дайте всем 2 минуты на подготовку</h3><p>${esc(l().soloTask)}</p><p>Можно написать несколько слов или сделать рисунок. Пока не показывайте свой пример и не исправляйте рассказ.</p></div></section>`;
 if(st===2){
  const p=t.firstSpeechPlayer,record=t.firstSpeech[p];
  return cue+html`<section class="card first-speech-card"><div class="learner-title">${badge(p)}<div><h2>${name(p)}</h2><p>Первая речь · ребёнок ${p+1} из ${pupils().length}</p></div></div>${record?firstSpeechSummary(p):html`<p>Звук и текст речи записывать не нужно — только ваши отметки ниже.</p>${rubric(p)}<details><summary>Как помогали ребёнку · необязательно</summary>${conditions(p)}</details>${button(tr('Ребёнок пока не готов говорить'),'skip-first-speech','','soft')}`}${record&&!locked()?html`<details><summary>Исправление вашей записи</summary><p>Используйте только если неверно отметили первую речь. Успехи после тренировки сюда не добавляйте.</p>${button(tr('Исправить запись первой речи'),'edit-first-speech','','soft')}</details>`:''}</section>`;
 }
 return cue+`${s.rounds.some(Boolean)?html`<details class="card"><summary>Вернуться к примеру</summary>${examples()}<p>${esc(g().demonstration)}</p></details>`:html`<section class="card first-example"><h3>Сначала покажите один пример</h3>${examples()}<p>${esc(g().demonstration)}</p></section>`}<section class="card practice-content">${say}${roundStage()}${!locked()?button(tr('Не успели практику · к тесту'),'skip-practice','','soft'):''}</section>`;
}
function advanceFirstSpeech(performed=true){
 const s=session(),t=s.teacher,p=t.firstSpeechPlayer;
 if(!t.firstSpeech[p])captureFirstSpeech(s,p,performed);
 if(p<pupils().length-1){t.firstSpeechPlayer++;persist();render(true)}else stepTo(3);
}
function openingStage(){
 const s=session();return html`<h3>Всем удобно начинать?</h3><p>Спросите каждого и отметьте ответ. За уверенность баллы не начисляются.</p>${pupils().map((p,i)=>`<div class="readiness-row"><div>${badge(i)}<strong>${name(i)}</strong></div><div class="rating">${[tr('Готов'),tr('Нужна помощь'),tr('Нужна пауза')].map((x,v)=>`<button type="button" data-action="ready" data-player="${i}" data-value="${v}" aria-pressed="${s.checkin[i]===v}" class="${s.checkin[i]===v?'active':''}" ${locked()?'disabled':''}>${x}</button>`).join('')}</div></div>`).join('')}${lessonId>1&&lessonId!==48?html`<div class="task-card"><h3>Коротко вспомните прошлый приём</h3><p>${esc(g().reviewQuestion)}</p></div>`:''}<p class="muted">Можно говорить сидя, пользоваться карточкой или попросить паузу.</p>`;
}
function examples(){return html`<div class="example"><div><small>До</small><p>${esc(l().example.before)}</p></div><div><small>После</small><p>${esc(l().example.after)}</p></div></div>`}
function exampleStage(){
 if([1,48].includes(lessonId))return html`<div class="info"><h3>Пока не показывайте готовый ответ</h3><p>Объясните порядок участия. Первую речь каждого выслушайте без исправлений. После записи пробы откроется пример для разбора.</p></div>`;
 return html`<h3>Объясните правило</h3><ol class="bullet-list">${l().theory.map(x=>`<li>${esc(x)}</li>`).join('')}</ol>${examples()}<div class="task-card"><h3>Спросите детей</h3><p>${esc(g().discussionQuestion)}</p></div>`;
}
function soloStage(){
 const s=session();return html`<div class="task-card"><h3>Задание</h3><p>${esc(l().soloTask)}</p></div>${pupils().map((p,i)=>html`<article class="learner-support"><div class="learner-title">${badge(i)}<h3>${name(i)}</h3></div><p>${esc(p.age===8?g().scaffold:g().extend)}</p><label class="checkline"><input type="checkbox" data-action="solo" data-player="${i}" ${s.solo[i]?'checked':''} ${locked()?'disabled':''}><span>Личную пробу выслушали</span></label>${[1,48].includes(lessonId)?html`<details><summary>Записать первую пробу · ${name(i)}</summary>${rubric(i)}${conditions(i)}</details>`:''}</article>`).join('')}${[1,48].includes(lessonId)&&slotsFor(s).every(i=>s.solo[i])?html`<details class="baseline-example"><summary>Теперь покажите пример и предложите повтор</summary><p>${esc(g().demonstration)}</p>${examples()}<p>Первую оценку сохраните. Повтор используйте для обучения.</p></details>`:''}<details><summary>Дополнительная задача · если осталось время</summary><p>${esc(l().challenge)}</p></details>`;
}
function roundStage(){
 const s=session(),t=s.teacher,r=t.activeRound,n=pupils().length,roleIds=rolesFor(lessonId,r);
 const task=l().teamIntro;
 const roleNames=[tr('Оратор'),tr('Слушатель'),tr('Помощник')];
 let roleCards,help='';
 if(n===1){
  const childRole=r;roleCards=html`<div class="role-card"><div>${badge(0)}<strong>${name(0)}</strong><small>${roleNames[childRole]}</small></div><div>${icon('team')}<strong>Вы, взрослый</strong><small>${r===0?tr('Слушатель и помощник'):tr('Оратор')}</small></div></div>`;
  help=[tr('Выслушайте речь ребёнка, перескажите главное и предложите один совет. Дайте повторить фрагмент.'),tr('Произнесите короткий пример сами. Ребёнок пересказывает главную мысль и задаёт один вопрос.'),tr('Произнесите короткий пример сами. Ребёнок называет удачное действие и предлагает один совет. Вместе попробуйте улучшить фрагмент.')][r];
 }else{
  roleCards=`<div class="role-card">${roleIds.map((p,i)=>`<div>${p<n?badge(p):icon('team')}<strong>${p<n?name(p):tr('Вы, взрослый')}</strong><small>${roleNames[i]} · ${i===0?tr('до 1 минуты'):tr('1 минута')}</small></div>`).join('')}</div>`;
  if(n===2)help=tr('Сегодня вы заменяете третьего участника. Следуйте своей роли на карточке: в одном из раундов вы тоже выступите.');
 }
 return html`<div class="task-card"><h3>Командное задание</h3><p>${esc(task)}</p></div><div class="rounds" aria-label="Раунды">${[0,1,2].map(i=>html`<button type="button" data-action="round" data-id="${i}" class="${r===i?'active':''}" aria-pressed="${r===i}">Раунд ${i+1}${s.rounds[i]?' ✓':''}</button>`).join('')}</div>${roleCards}${help?`<div class="parent-adaptation"><strong>${n===1?tr('Занимаетесь вдвоём с ребёнком'):tr('Группа из двух детей')}</strong><p>${esc(help)}</p></div>`:''}<ol class="instruction-list round-help"><li><strong>Оратор:</strong> говорит без перебивания.</li><li><strong>Слушатель:</strong> пересказывает главное и задаёт вопрос.</li><li><strong>Помощник:</strong> называет одну удачу и предлагает один совет. Оратор пробует фрагмент ещё раз.</li></ol><div class="parent-say"><span class="eyebrow">Формула доброго совета</span><blockquote>«Я понял… Мне помогло… Хочешь попробовать…?»</blockquote></div><p><strong>${s.rounds.filter(Boolean).length} из 3 раундов отмечено.</strong> Роли меняются после каждого раунда.</p>`;
}
function quizStage(){
 const s=session(),t=s.teacher,p=t.activePlayer,qi=t.activeQuestion,q=l().quiz[qi],a=s.answers[p],answered=a[qi]!==undefined,total=slotsFor(s).reduce((n,i)=>n+Object.keys(s.answers[i]).length,0),all=pupils().length*4;
 return html`<div class="quiz-directions"><strong>Этап 3 из 5 · тест</strong><p>Прочитайте вслух. Нажмите ответ ребёнка — затем появится объяснение.</p></div><section class="card parent-quiz"><div class="quiz-person"><div class="learner-title">${badge(p)}<div><h2>${name(p)}</h2><p>Ребёнок ${p+1} из ${pupils().length}</p></div></div><strong>Вопрос ${qi+1} из 4</strong></div><div class="quiz-progress" role="progressbar" aria-label="Ответы группы" aria-valuenow="${total}" aria-valuemin="0" aria-valuemax="${all}"><span style="width:${total/all*100}%"></span></div><p class="quiz-total">Всего записано ${total} из ${all} ответов</p><div class="question"><h3>${esc(q.question)}</h3>${q.options.map((x,v)=>`<button type="button" class="option ${answered&&a[qi]===v?(v===q.correct?'chosen':'wrong'):''}" data-action="answer" data-value="${v}" aria-pressed="${answered&&a[qi]===v}" ${answered||locked()?'disabled':''}><span class="option-mark">${[tr('А'),tr('Б'),tr('В')][v]}</span><span>${esc(x)}</span></button>`).join('')}${button(a[qi]===-1?tr('Записано: пока не ответил'):tr('Пока не ответил'),'answer',`data-value="-1" ${answered||locked()?'disabled':''}`,'soft no-answer')}</div>${answered?html`<div class="answer-feedback ${a[qi]===q.correct?'':'wrong'}" role="status"><strong>${a[qi]===q.correct?tr('Верно'):a[qi]===-1?tr('Разберём правило вместе'):tr('Нужен разбор правила')}</strong><p>Верный ответ: ${esc(q.options[q.correct])}</p><p>${esc(q.explanation)}</p></div>`:''}<details class="coach-tools"><summary>Для ведущего: подсказка и исправление записи</summary><p><strong>Верный ответ:</strong> ${esc(q.options[q.correct])}</p><p>${esc(q.explanation)}</p>${answered&&!locked()?button(tr('Исправить запись ответа'),'clear-answer','','soft'):''}${Object.keys(a).length===4&&!locked()?button(tr('Повторить вопросы для этого ребёнка'),'retry-quiz','','soft'):''}</details></section><details class="card"><summary>Ответы других детей и пропущенные вопросы</summary><div class="answer-index">${pupils().map((x,i)=>`<div><strong>${esc(x.name)}</strong><div class="actions">${l().quiz.map((q,j)=>button(`${j+1}${s.answers[i][j]!==undefined?' ✓':''}`,'quiz-jump',html`data-player="${i}" data-id="${j}" aria-label="${esc(x.name)}: вопрос ${j+1}"`,'compact soft')).join('')}</div></div>`).join('')}</div>${!locked()?button(tr('Закончить проверку позже, к чек-листу'),'skip-test','','soft'):''}<p class="muted">Пропуски сохраняются как пропуски. Первый полный прогон теста остаётся в истории ответа при повторе.</p></details>`;
}
const factText=()=>[FACTS[0],pupils().length===3?FACTS[1]:tr('Проведены три раунда с участием взрослого; каждый ребёнок побывал во всех трёх ролях'),html`Записаны четыре фактических ответа каждого участника`,FACTS[3],FACTS[4]];
function rubric(p){
 const s=session(),f=s.flow;return `<div class="rubric-set">${l().rubric.map((text,i)=>`<div class="rubric-row"><h3>${esc(text)}</h3><div class="rating observation-options" role="group" aria-label="${esc(text)} · ${name(p)}">${[[2,tr('Сам')],[1,tr('С подсказкой')],[0,tr('Пока нет')],[-1,tr('Не наблюдал')]].map(([v,label])=>{const active=v<0?f.notObserved[p][i]:s.rubrics[p][i]===v;return `<button type="button" data-action="observation" data-player="${p}" data-index="${i}" data-value="${v}" aria-pressed="${active}" class="${active?'active':''}" ${locked()?'disabled':''}>${label}</button>`}).join('')}</div></div>`).join('')}</div>`;
}
function conditions(p){return html`<label class="field-label">Как говорил ребёнок и чем вы помогали<textarea data-field="conditions" data-player="${p}" maxlength="300" rows="2" ${locked()?'disabled':''} placeholder="Например: сидя, 30 секунд, карточка с тремя словами">${esc(session().teacher.conditions[p])}</textarea></label>`}
function observationsReady(p){const s=session();return [0,1,2].every(i=>s.rubrics[p][i]!==undefined||s.flow.notObserved[p][i])}
function checklistStage(){
 const s=session(),f=s.flow,n=pupils().length,part=Math.min(f.checklistStep||0,n);
 if(lessonId===1?part===n:part===0)return `${currentTask(tr('Что успели сделать вместе?'),tr('Выберите «Сделано» или «Не успели» для каждого пункта. Частичное занятие тоже можно сохранить.'),tr('Этап 4 из 5 · общий итог'))}<section class="card parent-facts">${factText().map((text,i)=>`<div class="fact-row"><p>${esc(text)}</p><div class="actions" role="group" aria-label="${esc(text)}">${[true,false].map(v=>`<button type="button" class="btn ${f.facts[i]===v?'primary':'soft'}" data-action="fact" data-index="${i}" data-value="${v?1:0}" aria-pressed="${f.facts[i]===v}" ${locked()?'disabled':''}>${v?tr('Сделано'):tr('Не успели')}</button>`).join('')}</div></div>`).join('')}</section>`;
 const p=lessonId===1?part:part-1,first=lessonId===1&&s.teacher.firstSpeech?.[p];return html`${currentTask(html`Что получилось у ${pupils()[p].name}?`,first?(first.performed?tr('Первая речь уже сохранена. Назовите одну удачу, спросите, кому ребёнок хочет сказать спасибо, и отметьте итог ниже.'):tr('Сегодня первую речь пропустили. Поблагодарите ребёнка за участие и договоритесь, как попробовать в следующий раз.')):lessonId===1?tr('Отдельной записи первой речи пока нет. Если не помните её до тренировки, выберите «Не наблюдал». Уже сделанные отметки сохранены.'):tr('Отметьте три действия по речи ребёнка. Если не выслушали пробу, выберите «Не наблюдал».'),html`Этап 4 из 5 · личный итог ${p+1} из ${n}`)}<section class="card personal-observations"><div class="learner-title">${badge(p)}<h2>${name(p)}</h2></div>${s.teacher.assessmentSource==='legacy'?html`<div class="info warning"><p>Это прежние самооценки. Перед подтверждением сверьте их с реальной речью ребёнка.</p>${!locked()?button(tr('Проверено мной по речи'),'review-legacy','','soft'):''}</div>`:''}${first?firstSpeechSummary(p):rubric(p)}${[1,48].includes(lessonId)&&!first?conditions(p):''}<label class="checkline"><input type="checkbox" data-action="reflection" data-player="${p}" ${s.reflection[p]?'checked':''} ${locked()?'disabled':''}><span>${first&&!first.performed?tr('Обсудили, как попробовать в следующий раз'):tr('Одну удачу обсудили, за помощь поблагодарили')}</span></label><details><summary>Добавить заметку и следующую задачу</summary>${![1,48].includes(lessonId)?conditions(p):''}<label class="field-label">Одна удача или следующая задача<textarea data-field="next-note" data-player="${p}" rows="2" maxlength="300" ${locked()?'disabled':''}>${esc(s.notes[p])}</textarea></label><label class="field-label">Заметка о занятии<textarea data-field="lesson-note" rows="2" maxlength="600" ${locked()?'disabled':''}>${esc(s.teacher.lessonNote)}</textarea></label></details>${observationsReady(p)?html`<div class="info"><h3>Следующий шаг</h3><p>${esc(chooseNextPractice(l(),s,p).text)}</p></div>`:''}</section>`;
}
function reportStage(){
 const s=session(),saved=reported(s),isFull=s.done,speech=i=>lessonId===1&&s.teacher.firstSpeech?.[i]||{rubrics:s.rubrics[i],conditions:s.teacher.conditions[i]};
 return html`${currentTask(isFull?tr('Занятие проведено'):saved?tr('Частичное занятие сохранено'):tr('Записи прошлой попытки'),isFull?tr('Участие зафиксировано. Следующая учебная задача — у каждого своя.'):tr('Пропуски остаются видимыми. Дополните занятие или продолжите курс с посильной задачей.'),tr('Этап 5 из 5 · результаты'))}${reportView?tr('<div class="info"><p>Вы смотрите сохранённую попытку. К текущему уроку можно вернуться нижней кнопкой «Урок».</p></div>'):''}${!isFull?html`<details class="card"><summary>Что осталось для полного проведения</summary><ul class="bullet-list">${[...factText().filter((_,i)=>s.flow.facts[i]===false),...completionIssues(s)].map(x=>`<li>${esc(x)}</li>`).join('')||tr('<li>Нужно дополнить наблюдения.</li>')}</ul></details>`:''}<div class="parent-result-grid">${pupils().map((p,i)=>html`<article class="card result-child"><div class="learner-title">${badge(i)}<h2>${esc(p.name)}</h2></div><p><strong>Понимание правила: ${scoreQuiz(l(),s.answers[i])===null?tr('тест не завершён'):scoreQuiz(l(),s.answers[i])+tr(' из 4')}</strong></p>${s.teacher.firstAnswers[i]?html`<p class="small muted">Первый полный прогон: ${scoreQuiz(l(),s.teacher.firstAnswers[i])} из 4</p>`:''}${lessonId===1&&s.teacher.firstSpeech?.[i]?tr('<p class="small muted">Наблюдения по первой речи, до тренировки.</p>'):''}<ul class="observations-list">${l().rubric.map((text,j)=>`<li><span>${esc(text)}</span><strong>${speech(i).rubrics[j]===undefined?tr('не наблюдал'):[tr('пока нет'),tr('с подсказкой'),tr('сам')][speech(i).rubrics[j]]}</strong></li>`).join('')}</ul><div class="info"><h3>Дальше для ${esc(p.name)}</h3><p>${esc(s.notes[i]||chooseNextPractice(l(),s,i).text)}</p></div>${speech(i).conditions?html`<p class="small"><strong>Помощь и условия:</strong> ${esc(speech(i).conditions)}</p>`:''}<p class="small muted">${s.teacher.assessmentSource==='legacy'?tr('Прежняя самооценка, не новое наблюдение взрослого.'):tr('Наблюдения ведущего по речи.')}</p></article>`).join('')}</div>${s.teacher.lessonNote?html`<section class="card"><h3>Ваша заметка</h3><p>${esc(s.teacher.lessonNote)}</p></section>`:''}<details class="card"><summary>Новая тема для закрепления</summary><p>${esc(methods[lessonId-1]?.transferTask||g().transferPrompt)}</p></details><div class="actions report-secondary">${!reportView&&!s.done&&saved?button(tr('Дополнить этот урок'),'reopen','','soft'):''}${button(reportView?tr('К текущей попытке'):tr('Провести этот урок снова'),reportView?'resume':'repeat','','soft')}${button(tr('Все результаты'),'navigate','data-screen="team"','soft')}</div>`;
}
function actionBar(){
 const s=session(),f=s.flow,p=f.phase,t=s.teacher;let label='',disabled=false,action='advance',hint='';
 if(locked()&&p<4){label=tr('Открыть сохранённый результат');action='view-result'}
 else if(p===0){label=hasWork(s)?tr('Продолжить занятие'):tr('Начать занятие');hint=lessonId===1?tr('Далее: ')+(hasWork(s)?tr('продолжение практики'):tr('начало и подготовка')):hasWork(s)?html`Далее: упражнение ${Math.min(3,s.step)+1} из 4`:tr('Далее: открытие занятия')}
 else if(p===1&&lessonId===1&&s.step===2){const who=t.firstSpeechPlayer,record=t.firstSpeech[who];disabled=!record&&!firstSpeechReady(s,who);label=disabled?tr('Отметьте три действия'):who<pupils().length-1?tr('Сохранить · далее ')+pupils()[who+1].name:tr('Сохранить · к примеру и практике');hint=tr('Первая речь · ')+pupils()[who].name}
 else if(p===1&&lessonId===1&&s.step===0){disabled=slotsFor(s).some(i=>s.checkin[i]===undefined);label=disabled?tr('Отметьте готовность каждого'):tr('Подготовились · дать слово детям');hint=tr('Далее: первая речь каждого')}
 else if(p===1){label=s.step<3?tr('Следующее упражнение'):s.rounds[t.activeRound]?(s.rounds.every(Boolean)?tr('Перейти к тесту'):tr('К следующему раунду')):s.rounds.filter(Boolean).length===2?tr('Закончить раунд и к тесту'):tr('Раунд завершён, сменить роли');hint=s.step<3?html`Упражнение ${s.step+1} из 4`:html`Раунд ${t.activeRound+1} из 3`}
 else if(p===2){
  disabled=s.answers[t.activePlayer][t.activeQuestion]===undefined;
  label=disabled?tr('Выберите ответ ребёнка'):t.activeQuestion<3?tr('Следующий вопрос'):t.activePlayer<pupils().length-1?tr('Далее: ')+pupils()[t.activePlayer+1].name:tr('К чек-листу занятия');
  hint=html`${pupils()[t.activePlayer].name} · вопрос ${t.activeQuestion+1} из 4`;
 }else if(p===3){
  const part=f.checklistStep||0;
  if(lessonId===1){const n=pupils().length;if(part<n){disabled=!observationsReady(part);label=disabled?tr('Отметьте три наблюдения'):part<n-1?tr('Далее: ')+pupils()[part+1].name:tr('Далее: что успели вместе');hint=html`Личный итог ${part+1} из ${n}`}else{disabled=f.facts.some(x=>x===null);label=disabled?tr('Отметьте пять фактов'):tr('Сохранить итоги');hint=tr('Общий итог')}}
  else if(part===0){disabled=f.facts.some(x=>x===null);label=disabled?tr('Отметьте пять фактов'):tr('Далее: ')+pupils()[0].name;hint=tr('Общий итог')}
  else{disabled=!observationsReady(part-1);label=disabled?tr('Отметьте три наблюдения'):part<pupils().length?tr('Далее: ')+pupils()[part].name:tr('Сохранить итоги');hint=html`Личный итог ${part} из ${pupils().length}`}
 }else{label=lessonId<48?tr('Подготовить следующий урок'):tr('Открыть результаты курса');action=lessonId<48?'next-lesson':'all-results';hint=tr('Все записи сохранены')}
 return html`<div class="parent-actionbar" aria-label="Следующий шаг"><div class="parent-action-inner">${p<4&&!(p===0)?button(tr('Назад'),'back','','soft action-back'):''}<div class="action-hint">${esc(hint)}</div>${button(esc(label),action,disabled?'disabled':'','primary action-next')}</div></div>`;
}
function pathScreen(){
 const saved=new Set(allAttempts(state).filter(a=>reported(a.result)).map(a=>a.lessonId));
 return html`${heading(tr('Наш путь'),tr('Выберите текущий урок или посмотрите, что предстоит.'))}<section class="card resume-card"><div><span class="eyebrow">Продолжить</span><h2>Урок ${state.currentLesson||1} · ${esc(lessons[(state.currentLesson||1)-1].title)}</h2><p>${saved.size} из 48 уроков имеют сохранённые итоги.</p></div>${button(tr('Вернуться к уроку'),'resume','','primary')}</section><div class="modules">${modules.map((m,i)=>`<section class="module"><button type="button" class="module-summary" data-action="module" data-id="${i+1}" aria-expanded="${expanded===i+1}" aria-controls="module-${i+1}"><span class="module-symbol">${['I','II','III','IV','V','VI','VII','VIII'][i]}</span><span><span class="module-title">${esc(m[0])}</span><span class="module-description">${esc(m[1])}</span></span>${icon('chevron')}</button>${expanded===i+1?`<div class="lesson-list" id="module-${i+1}">${lessons.filter(x=>x.module===i+1).map(x=>{const a=allAttempts(state).find(a=>a.lessonId===x.id&&reported(a.result));return `<button type="button" class="lesson-tile ${a?'done':''}" data-action="open-lesson" data-id="${x.id}"><span class="idx">${String(x.id).padStart(2,'0')}</span><span><strong>${esc(x.title)}</strong><small>${x.id===(state.currentLesson||1)?tr('Текущий урок'):a?(a.result.done?tr('Проведён полностью'):tr('Сохранён частично')):tr('Предстоит')}</small></span></button>`}).join('')}</div>`:''}</section>`).join('')}</div>`;
}
function profileScreen(){
 if(!profileDraft){profileDraft=structuredClone(state.roster);profileSelection=[...(reported(state.sessions[lessonId])?state.roster.defaultIds:idsFor(session()))].filter(id=>profileDraft.learners.some(p=>p.id===id&&!p.archived));if(!profileSelection.length)profileSelection=[...state.roster.defaultIds];profileError=''}
 const saved=reported(state.sessions[lessonId]);
 return html`${heading(tr('Профиль группы'),tr('Имена детей, варианты заданий и участники урока.'))}<form id="group-profile"><section class="card profile-intro"><span class="eyebrow">Урок ${lessonId} · ${esc(l().title)}</span><h2>${saved?tr('Кто будет заниматься дальше?'):tr('Кто сегодня занимается?')}</h2><p>Выберите от одного до трёх детей. Эти имена будут видны в инструкциях и результатах.</p><p class="muted">${saved?tr('Сохранённый отчёт останется прежним. Выбор состава будет действовать для новых занятий.'):hasWork(state.sessions[lessonId])?tr('При смене состава текущие записи сохранятся отдельной попыткой. Ответы оставшихся участников перенесутся, командные раунды начнутся заново.'):tr('Если детей меньше трёх, приложение подскажет вам роль взрослого.')}</p><p id="profile-error" class="storage-warning" role="alert" ${profileError?'':'hidden'}>${esc(profileError)}</p></section><div class="roster-list">${profileDraft.learners.filter(p=>!p.archived).map(p=>html`<section class="card roster-row"><label class="participation-toggle"><input type="checkbox" data-profile-field="selected" data-learner="${p.id}" ${profileSelection.includes(p.id)?'checked':''}><span>${saved?tr('В следующих занятиях'):tr('Участвует в уроке')}</span></label><label class="field-label">Имя ребёнка<input data-profile-field="name" data-learner="${p.id}" value="${esc(p.name)}" maxlength="24" autocomplete="off" required></label><label class="field-label">Вариант заданий<select data-profile-field="age" data-learner="${p.id}"><option value="8" ${p.age===8?'selected':''}>С подсказками · 8–10 лет</option><option value="11" ${p.age===11?'selected':''}>Самостоятельнее · 11–12 лет</option></select></label>${button(tr('Убрать из группы'),'archive-learner',`data-learner="${p.id}"`,'soft archive-learner')}<p class="small muted">Прежние результаты останутся в журнале.</p></section>`).join('')}</div><div class="actions">${button(tr('Добавить ребёнка'),'add-learner','','soft')}<button class="btn primary" type="submit">Сохранить и к уроку</button></div><p class="small muted">В профиле до ${MAX_LEARNERS} учеников, одновременно в уроке — до трёх.</p>${profileDraft.learners.some(p=>p.archived)?html`<details class="card"><summary>Убраны из группы</summary>${profileDraft.learners.filter(p=>p.archived).map(p=>`<div class="archived-row"><strong>${esc(p.name)}</strong>${button(tr('Вернуть в группу'),'restore-learner',`data-learner="${p.id}"`,'compact soft')}</div>`).join('')}</details>`:''}<p class="muted">Имена и выбор участников сохраняются на этом устройстве.</p></form>`;
}
function teamScreen(){
 const rows=allAttempts(state),learners=state.roster.learners.filter(p=>!p.archived||attemptsFor(state,p.id).length);
 return html`${heading(tr('Результаты'),tr('Что уже получилось и какой следующий шаг выбрать.'))}<div class="sectionhead"><h2>Личный прогресс</h2>${button(tr('Профиль группы'),'navigate','data-screen="profile"','compact soft')}</div><div class="parent-result-grid">${learners.map(p=>{const history=attemptsFor(state,p.id),recent=history[0],slot=recent?idsFor(recent.result).indexOf(p.id):-1,completed=completedFor(state,p.id).size;return html`<article class="card"><h2>${esc(p.name)}</h2><p class="muted">${p.archived?tr('В архиве группы · '):''}${completed} из 48 уроков проведены полностью</p><div class="progressbar" role="progressbar" aria-label="Полностью проведённые уроки: ${esc(p.name)}" aria-valuenow="${completed}" aria-valuemin="0" aria-valuemax="48"><span style="width:${completed/48*100}%"></span></div>${recent?html`<div class="info"><h3>Последняя запись · урок ${recent.lessonId}</h3><p>Тест: ${scoreQuiz(lessons[recent.lessonId-1],recent.result.answers[slot])??tr('не завершён')}${scoreQuiz(lessons[recent.lessonId-1],recent.result.answers[slot])!==null?tr(' из 4'):''}</p><p>${esc(recent.result.notes[slot]||chooseNextPractice(lessons[recent.lessonId-1],recent.result,slot).text)}</p></div>${button(tr('Открыть запись'),'report',`data-id="${recent.lessonId}" data-record="${recent.key}"`,'compact soft')}`:tr('<p>Первые наблюдения появятся после занятия.</p>')}<details><summary>Моя первая и итоговая проба</summary>${[1,48].map(id=>{const a=history.filter(a=>a.lessonId===id&&reported(a.result)).sort((a,b)=>(reportDate(a.result)||'').localeCompare(reportDate(b.result)||''))[0];if(!a)return html`<p>Урок ${id}: нет сохранённой пробы.</p>`;const i=idsFor(a.result).indexOf(p.id),speech=id===1&&a.result.teacher?.firstSpeech?.[i]||{rubrics:a.result.rubrics[i],conditions:a.result.teacher?.conditions?.[i]};return html`<p><strong>Урок ${id}:</strong> ${lessons[id-1].rubric.map((r,j)=>`${esc(r)} — ${speech.rubrics[j]===undefined?tr('не наблюдал'):[tr('пока нет'),tr('с подсказкой'),tr('сам')][speech.rubrics[j]]}`).join('; ')}.</p>${speech.conditions?html`<p class="small">Помощь и условия: ${esc(speech.conditions)}</p>`:''}`}).join('')}<p class="small muted">Сравнивайте свои попытки при похожих условиях и объёме помощи.</p></details><p class="small muted">${completed*15} лавров за участие. Повтор урока не добавляет награду.</p></article>`}).join('')}</div><section class="card"><h2>Журнал занятий</h2><div class="journal-entries">${rows.slice(0,100).map(a=>`<article><div><strong>${a.lessonId}. ${esc(lessons[a.lessonId-1].title)}</strong><p>${learnersFor(state,a.result).map(p=>esc(p.name)).join(', ')} · ${a.result.done?tr('проведено полностью'):reported(a.result)?tr('частичный итог'):tr('незавершённая попытка')}</p><p class="small muted">${reportDate(a.result)?new Date(reportDate(a.result)).toLocaleDateString(dateLocale):''}${a.reason==='participants'?tr(' · состав группы изменён'):''}</p></div>${button(tr('Открыть'),'report',`data-id="${a.lessonId}" data-record="${a.key}"`,'compact')}</article>`).join('')||tr('<p>Пока нет сохранённых итогов. Начните со стартового урока.</p>')}</div></section><section class="card"><h2>Резервная копия</h2><p>Скачайте журнал для переноса или сохранности. Загрузка файла заменяет записи на этом устройстве после подтверждения.</p><div class="footer-tools">${button(tr('Скачать журнал'),'export')}<label class="btn">Загрузить журнал<input class="visually-hidden" type="file" id="import-file" accept="application/json,.json"></label>${storage.getItem('agora-before-parent-v4')?button(tr('Копия до обновления'),'migration-backup','','soft'):''}</div></section>`;
}
function sciencePage(){return scienceScreen(evidence,methodSources)}

function render(focus=false){
 const y=window.scrollY,details=focus?[]:[...document.querySelectorAll('main details')].map((e,i)=>e.open?i:-1).filter(i=>i>=0),active=document.activeElement?.dataset?{...document.activeElement.dataset}:null;
 main.innerHTML=chrome(({lesson:lessonScreen,path:pathScreen,team:teamScreen,profile:profileScreen,science:sciencePage}[screen]||lessonScreen)());
 if(focus){document.getElementById('main').focus({preventScroll:true});window.scrollTo({top:0,behavior:'instant'})}
 else{const ds=[...document.querySelectorAll('main details')];details.forEach(i=>{if(ds[i])ds[i].open=true});window.scrollTo({top:y,behavior:'instant'});if(active?.action){const keys=['action','player','index','value','learner'];const selector=keys.filter(k=>active[k]!==undefined&&/^[a-zA-Z0-9_-]+$/.test(active[k])).map(k=>`[data-${k}="${active[k]}"]`).join('');document.querySelector(selector)?.focus({preventScroll:true})}}
}
function go(route,id=state.currentLesson||lessonId){
 reportView=null;profileDraft=null;profileError='';
 if(['home','prepare','complete'].includes(route))route='lesson';
 if(route==='lesson'){lessonId=Math.min(48,Math.max(1,Number(id)||1));state.currentLesson=lessonId;session()}
 if(route==='profile')lessonId=state.currentLesson||lessonId;screen=route;history.replaceState(null,'','#'+(route==='lesson'?`lesson/${lessonId}`:route));persist();render(true);
}
function setPhase(n){
 const s=session(),f=s.flow,max=locked()?4:Math.max(f.maxPhase||0,f.phase);
 if(n>max||n<0||n>4||n===4&&!locked())return;
 f.phase=n;if(n===1&&s.step>3)s.step=3;if(n===2)s.step=4;if(n===3)s.step=5;persist();render(true);
}
function stepTo(n){const s=session(),f=s.flow;s.step=n;f.phase=n<4?1:n===4?2:3;f.maxPhase=Math.max(f.maxPhase||0,f.phase);if(n===5)f.checklistStep=0;persist();render(true)}
function advance(){
 const s=session(),f=s.flow,t=s.teacher;
 if(locked()){f.phase=4;render(true);return}
 if(f.phase===0){f.methodRead=true;stepTo(Math.min(3,s.step));return}
 if(f.phase===1){if(lessonId===1&&s.step===0){if(slotsFor(s).some(i=>s.checkin[i]===undefined))return;return stepTo(2)}if(lessonId===1&&s.step===2)return advanceFirstSpeech();if(s.step<3)return stepTo(s.step+1);if(!s.rounds[t.activeRound])s.rounds[t.activeRound]=true;if(s.rounds.every(Boolean))return stepTo(4);t.activeRound=s.rounds.findIndex(x=>!x);persist();render(true);return}
 if(f.phase===2){if(s.answers[t.activePlayer][t.activeQuestion]===undefined)return;captureFirstAnswers(s,t.activePlayer);if(t.activeQuestion<3)t.activeQuestion++;else if(t.activePlayer<pupils().length-1){t.activePlayer++;t.activeQuestion=0}else return stepTo(5);persist();render(true);return}
 if(f.phase===3){const part=f.checklistStep||0;if(lessonId===1){if(part<pupils().length){if(!observationsReady(part))return;f.checklistStep++}else return finish();persist();render(true);return}if(part===0){if(f.facts.some(x=>x===null))return;f.checklistStep=1}else{if(!observationsReady(part-1))return;if(part<pupils().length)f.checklistStep++;else return finish()}persist();render(true)}
}
function back(){const s=session(),f=s.flow,t=s.teacher;if(f.phase===1){if(lessonId===1&&s.step===2){if(t.firstSpeechPlayer>0){t.firstSpeechPlayer--;persist();return render(true)}return stepTo(0)}if(s.step>0)return stepTo(s.step-1);f.phase=0}else if(f.phase===2){if(t.activeQuestion>0)t.activeQuestion--;else if(t.activePlayer>0){t.activePlayer--;t.activeQuestion=3}else{f.phase=1;s.step=3}}else if(f.phase===3){if((f.checklistStep||0)>0)f.checklistStep--;else{f.phase=2;s.step=4}}persist();render(true)}
function finish(){const s=session(),issues=reportIssues(s);if(issues.length)return toast(issues[0]);slotsFor(s).forEach(p=>captureFirstAnswers(s,p));saveReport(s);persist();render(true)}
function openReport(id,key){
 const a=allAttempts(state).find(a=>a.lessonId===Number(id)&&a.key===key)||allAttempts(state).find(a=>a.lessonId===Number(id));
 if(!a)return toast(tr('Запись не найдена.'));
 lessonId=Number(id);screen='lesson';reportView=structuredClone(a.result);if(!reportView.teacher)reportView.teacher=createTeacher(reportView);ensureFlow(reportView);reportView.flow.phase=4;profileDraft=null;history.replaceState(null,'',`#report/${lessonId}/${a.key}`);render(true);
}
function repeat(){
 if(reportView){reportView=null;return go('lesson',state.currentLesson||lessonId)}
 const s=session();if(!reported(s))return setPhase(0);
 if(state.history.length>=200)return toast(tr('История заполнена. Скачайте журнал.'));
 state.history.push({lessonId,reason:'repeat',result:structuredClone(s)});const fresh=createSession();ensureParticipants(state,fresh);state.sessions[lessonId]=fresh;persist();render(true);
}
function download(value,filename){const blob=new Blob([value],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=filename;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)}
function readRoute(){
 const [route,id,key]=location.hash.slice(1).split('/');reportView=null;profileDraft=null;
 if(['report','complete'].includes(route)&&Number(id)>=1&&Number(id)<=48){openReport(Number(id),key);return}
 if(['lesson','prepare'].includes(route)&&Number(id)>=1&&Number(id)<=48){lessonId=Number(id);state.currentLesson=lessonId;screen='lesson';session()}
 else if(['path','team','science','profile'].includes(route)){screen=route;lessonId=state.currentLesson||currentLesson(state);session()}
 else{lessonId=currentLesson(state);state.currentLesson=lessonId;screen='lesson';session()}
}


function changeLanguage(next){
 if(!['ru','hy'].includes(next)||next===locale)return;
 persist();if(!storageOK){toast(tr('Не удалось сохранить записи на этом устройстве. Скачайте журнал в «Результатах» перед закрытием.'));return}
 try{
  if(profileDraft)window.sessionStorage.setItem(DRAFT_KEY,JSON.stringify({hash:location.hash,draft:profileDraft,selection:profileSelection}));
  else window.sessionStorage.removeItem(DRAFT_KEY);
  storage.setItem(LANGUAGE_KEY,next);
  location.reload();
 }catch{toast(tr('Не удалось сохранить записи на этом устройстве. Скачайте журнал в «Результатах» перед закрытием.'))}
}
function restoreLanguageDraft(){
 try{const raw=window.sessionStorage.getItem(DRAFT_KEY);window.sessionStorage.removeItem(DRAFT_KEY);if(!raw||screen!=='profile')return;const pending=JSON.parse(raw);if(validDraft(pending,location.hash)){profileDraft=pending.draft;profileSelection=pending.selection}}catch{}
}

main.addEventListener('click',event=>{
 const el=event.target.closest('[data-action]');if(!el||el.disabled)return;
 const action=el.dataset.action,p=Number(el.dataset.player),i=Number(el.dataset.index),v=Number(el.dataset.value),id=Number(el.dataset.id);
 const s=()=>session();
 switch(action){
  case 'language':changeLanguage(el.dataset.locale);break;
  case 'advance':advance();break;
  case 'back':back();break;
  case 'navigate':go(el.dataset.screen);break;
  case 'resume':go('lesson',state.currentLesson||lessonId);break;
  case 'open-lesson':go('lesson',id);break;
  case 'module':expanded=expanded===id?0:id;render();break;
  case 'phase':setPhase(id);break;
  case 'prep':if(!locked()){s().teacher.prep[i]=el.checked;persist()}break;
  case 'ready':if(!locked()){s().checkin[p]=v;persist();render()}break;
  case 'solo':if(!locked()){s().solo[p]=el.checked;persist();render()}break;
  case 'round':s().teacher.activeRound=id;persist();render();break;
  case 'answer':if(!locked()){const t=s().teacher;if(s().answers[t.activePlayer][t.activeQuestion]===undefined){s().answers[t.activePlayer][t.activeQuestion]=v;captureFirstAnswers(s(),t.activePlayer);persist();render();document.querySelector('.action-next')?.focus({preventScroll:true})}}break;
  case 'clear-answer':if(!locked()){delete s().answers[s().teacher.activePlayer][s().teacher.activeQuestion];persist();render()}break;
  case 'retry-quiz':if(!locked()){const p=s().teacher.activePlayer;captureFirstAnswers(s(),p);s().answers[p]={};s().teacher.activeQuestion=0;persist();render(true)}break;
  case 'quiz-jump':s().teacher.activePlayer=p;s().teacher.activeQuestion=id;persist();render(true);break;
  case 'skip-test':if(!locked())stepTo(5);break;
  case 'fact':if(!locked()){s().flow.facts[i]=!!v;persist();render()}break;
  case 'observation':if(!locked()){recordObservation(s(),p,i,v);persist();render()}break;
  case 'reflection':if(!locked()){s().reflection[p]=el.checked;persist()}break;
  case 'skip-practice':if(!locked()&&lessonId===1)stepTo(4);break;
  case 'skip-first-speech':if(!locked())advanceFirstSpeech(false);break;
  case 'edit-first-speech':if(!locked()){const p=s().teacher.firstSpeechPlayer;s().teacher.firstSpeech[p]=null;persist();render()}break;
  case 'review-legacy':if(!locked()){s().teacher.assessmentSource='adult';persist();render()}break;
  case 'add-learner':try{const p=addLearner(profileDraft);render();document.querySelector(`[data-profile-field="name"][data-learner="${p.id}"]`)?.focus()}catch(e){toast(e.message)}break;
  case 'archive-learner':{const p=profileDraft.learners.find(p=>p.id===el.dataset.learner);p.archived=true;profileSelection=profileSelection.filter(id=>id!==p.id);render();break}
  case 'restore-learner':{profileDraft.learners.find(p=>p.id===el.dataset.learner).archived=false;render();break}
  case 'report':openReport(id,el.dataset.record);break;
  case 'repeat':repeat();break;
  case 'reopen':{if(reportView)break;if(state.history.length>=200)return toast(tr('История заполнена. Скачайте журнал.'));state.history.push({lessonId,reason:'edit',result:structuredClone(s())});s().done=false;s().flow.savedAt=null;s().flow.phase=3;s().flow.checklistStep=0;persist();render(true);break}
  case 'next-lesson':go('lesson',Math.min(48,lessonId+1));break;
  case 'all-results':go('team');break;
  case 'view-result':s().flow.phase=4;persist();render(true);break;
  case 'print':window.print();break;
  case 'export':download(JSON.stringify(state,null,2),'agora-family-journal-'+new Date().toISOString().slice(0,10)+'.json');break;
  case 'recovery':download(storage.getItem('agora-recovery')||'','agora-recovery.json');break;
  case 'migration-backup':download(storage.getItem('agora-before-parent-v4')||'','agora-before-parent-v4.json');break;
 }
});
main.addEventListener('input',event=>{
 const el=event.target,p=Number(el.dataset.player),field=el.dataset.field;
 if(el.dataset.profileField){const who=profileDraft?.learners.find(p=>p.id===el.dataset.learner);if(!who)return;if(el.dataset.profileField==='name')who.name=el.value;else if(el.dataset.profileField==='age')who.age=Number(el.value);return}
 if(locked())return;
 if(field==='conditions')session().teacher.conditions[p]=el.value;else if(field==='next-note')session().notes[p]=el.value;else if(field==='lesson-note')session().teacher.lessonNote=el.value;else return;persist();
});
main.addEventListener('change',async event=>{
 const el=event.target;
 if(el.dataset.profileField==='age'){profileDraft.learners.find(p=>p.id===el.dataset.learner).age=Number(el.value);return}
 if(el.dataset.profileField==='selected'){if(el.checked){if(profileSelection.length>=3){el.checked=false;return toast(tr('В одном уроке до трёх учеников. Снимите отметку с другого участника.'))}profileSelection.push(el.dataset.learner)}else profileSelection=profileSelection.filter(id=>id!==el.dataset.learner);return}
 if(el.id!=='import-file')return;
 const file=el.files[0];if(!file)return;
 try{if(file.size>2*1024*1024)throw Error(tr('Допустим файл до 2 МБ.'));const candidate=JSON.parse(await file.text());validateImport(candidate);if(!confirm(tr('Заменить журнал файлом? Перед заменой можно отменить и скачать текущие записи.')))return;storage.setItem('agora-before-import',JSON.stringify(state));state=candidate;ensureRoster(state);for(const s of [...Object.values(state.sessions),...state.history.map(h=>h.result)]){s.timer.running=false;s.timer.deadline=null}lessonId=currentLesson(state);state.currentLesson=lessonId;go('lesson',lessonId);toast(tr('Журнал загружен. Участники и прежние результаты сохранены.'))}catch(e){toast(tr('Не удалось загрузить: ')+e.message)}
});
main.addEventListener('submit',event=>{
 if(event.target.id!=='group-profile')return;event.preventDefault();
 try{
  for(const p of profileDraft.learners)p.name=p.name.trim();profileDraft.defaultIds=[...profileSelection];validateRoster(profileDraft);
  const candidate=structuredClone(state);candidate.roster=structuredClone(profileDraft);
  candidate.players=candidate.players.map((p,i)=>({...p,name:candidate.roster.learners.find(x=>x.id===LEGACY_IDS[i]).name,age:candidate.roster.learners.find(x=>x.id===LEGACY_IDS[i]).age}));
  const changed=applyParticipants(candidate,lessonId,profileSelection,createSession);validateImport(candidate);state=candidate;go('lesson',lessonId);toast(changed.reported?tr('Профиль сохранён для новых занятий. Готовый отчёт сохранён без изменений.'):changed.changed?(changed.archived?tr('Состав обновлён. Прежняя попытка сохранена в журнале.'):tr('Состав урока обновлён.')):tr('Профиль сохранён.'));
 }catch(e){profileError=e.message;const box=document.getElementById('profile-error');box.hidden=false;box.textContent=e.message;box.scrollIntoView({block:'center',behavior:'smooth'})}
});
window.addEventListener('hashchange',()=>{if(!lessons.length)return;readRoute();persist();render(true)});
try{
 const paths=['./data/curriculum.json','./data/facilitator.json','./data/evidence.json','./data/lesson-methods.json'];
 const [ls,gs,es,ms]=await Promise.all(paths.map(async path=>{const r=await fetch(path,{cache:'no-store'});if(!r.ok)throw Error(tr('Не удалось загрузить материалы урока'));return r.json()}));
 lessons=translateData(ls.map(lesson=>({...lesson,teamIntro:lesson.teamTask.split('Три раунда по 3 минуты:')[0]})));guides=translateData(gs.guides);evidence=translateData(es.sources);methods=translateData(ms.lessons);methodSources=translateData(ms.sources);if(lessons.length!==48||guides.length!==48)throw Error(tr('Неполный набор уроков'));
 readRoute();restoreLanguageDraft();persist();render();if(translationFailed)toast('Не удалось загрузить армянский перевод. Открыта русская версия.');
}catch(e){main.innerHTML=html`<main class="loading"><h1>Не удалось открыть кабинет</h1><p>${esc(e.message)}. Проверьте подключение и обновите страницу.</p><button class="btn primary" onclick="location.reload()">Повторить загрузку</button><p>Прежний журнал остаётся на устройстве.</p></main>`}
