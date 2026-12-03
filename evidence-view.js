import {tr,html,locale,dateLocale,translateData,translationFailed,LANGUAGE_KEY,DRAFT_KEY,validDraft} from './i18n.js?v=brand10';
import {esc,icon} from './ui.js?v=brand10';

const questions={
 E01:tr('Как учить связному рассказу'),
 E02:tr('Диалог и объяснение своих мыслей'),
 E03:tr('Что известно о долгом результате'),
 E04:tr('Вопросы для запоминания'),
 E05:tr('Когда нужны подсказки'),
 E06:tr('Как повторять изученное'),
 E07:tr('Как дети помогают друг другу'),
 E08:tr('Волнение перед выступлением'),
 E09:tr('Нужна ли неречевая гимнастика'),
 E10:tr('Как беречь голос')
};
const names={H01:tr('Аристотель: мысль и слушатель'),H02:tr('Квинтилиан и традиция Цицерона'),M01:tr('TEDx: подготовка выступления'),M02:tr('Нэнси Дуарте: структура и история'),M03:tr('Стив Джобс: речь в Стэнфорде')};
const applications={
 H01:tr('Учитывать слушателя и объяснять свою мысль понятными доводами.'),
 H02:tr('Сначала выбрать содержание, затем расположить мысли и подготовить выступление. Здесь Квинтилиан также излагает позицию Цицерона.'),
 M01:tr('Выбрать одну главную идею, говорить понятно и репетировать.'),
 M02:tr('Связать структуру рассказа с тем, что важно слушателю.'),
 M03:tr('Разбирать конкретные детали и переходы между историями. Это образец взрослой речи, а не шаблон детской биографии.')
};
const plain=text=>locale==='hy'?String(text):String(text).replaceAll(tr('с опорами'),tr('с подсказками')).replaceAll(tr('с опорой'),tr('с подсказкой')).replaceAll(tr('опору'),tr('подсказку')).replaceAll(tr('опоры'),tr('подсказки')).replace(/опор(?=[\s.,;:]|$)/g,tr('подсказок'));

export function scienceScreen(evidence,methodSources=[]){return html`
<section class="foundation-hero" aria-labelledby="foundation-title">
 <span class="eyebrow">Основа программы</span>
 <h1 id="foundation-title">Искусство слова сквозь века</h1>
 <p class="foundation-lead">От Аристотеля, Цицерона и Квинтилиана до современной сцены — искусство речи соединяет мысль, порядок и внимание к слушателю.</p>
 <p>В AGORA мы используем отдельные идеи античной риторики, современные приёмы выступления и подходы, которые изучали исследователи. Превращаем их в посильные детские задания: выбрать главное, рассказать понятно, выслушать другого и попробовать ещё раз.</p>
</section>
<details class="source-library" id="research-sources">
 <summary class="btn source-library-button"><span>Исследования и Источники</span>${icon('chevron')}</summary>
 <div class="source-library-content">
  <p class="library-intro">Здесь собраны античные тексты, современные примеры и исследования. У каждого источника указано, что мы используем и какие есть ограничения.</p>
  <h2>Идеи ораторов и современные примеры</h2>
  <p>Это источники приёмов и образцы речи. Они помогают строить занятия, но сами по себе не доказывают их эффективность для детей.</p>
  <div class="method-source-list">${methodSources.map(s=>html`<details class="research-question method-source"><summary><span>${esc(names[s.id]||s.name)}</span><small>${esc(s.kind)}</small>${icon('chevron')}</summary><div class="research-answer"><h3>${esc(s.name)}</h3><p>${esc(applications[s.id]||s.sections)}</p><p class="small source-limit">${esc(s.id==='M03'?tr('Образец взрослой речи, а не исследование эффективности занятий. Детям не нужно копировать биографию или тяжёлые темы.'):s.limitation)}</p><a class="btn soft source-link" href="${esc(s.url)}" target="_blank" rel="noopener noreferrer">Открыть источник ${icon('book')}</a></div></details>`).join('')}</div>
  <h2>Что изучали исследователи</h2>
  <p>Выберите интересующий вопрос. Внутри — результаты, возраст участников, ограничения и применение в занятиях.</p>
  <p class="small muted">Оценки качества относятся к нашей учебной задаче; это качественный разбор, а не формальная шкала GRADE.</p>
  <div class="research-question-list">${evidence.map(e=>html`<details class="research-question"><summary><span>${esc(questions[e.id]||e.topic)}</span><small>${esc(e.authors)}${e.year?' · '+esc(e.year):''}</small>${icon('chevron')}</summary><div class="research-answer"><h3>${esc(e.title)}</h3><p class="small">${esc(e.type)}</p><p><strong>Кого изучали:</strong> ${esc(e.population)}</p><p><strong>Что обнаружили:</strong> ${esc(e.finding)}</p><p><strong>Насколько уверены в выводе:</strong> ${esc(plain(e.quality))}</p><p><strong>Что важно учитывать:</strong> ${esc(e.limits)}</p><p><strong>Как используем в занятиях:</strong> ${esc(plain(e.application))}</p><a class="btn soft source-link" href="${esc(e.url)}" target="_blank" rel="noopener noreferrer">Читать исследование ${icon('book')}</a></div></details>`).join('')}</div>
  <div class="library-more"><a class="btn soft" href="./research.html">Полный обзор исследований</a></div>
  <div class="agora-name"><h3>Почему AGORA?</h3><p>Агора — место собраний и городская площадь в Древней Греции. Для нашего приложения это образ встречи, где учатся говорить, слушать и обсуждать.</p><a class="btn soft source-link" href="https://www.fhw.gr/projects/bouleuterion/en/katopsis/athens_agora.html" target="_blank" rel="noopener noreferrer">Об истории агоры ${icon('book')}</a></div>
 </div>
</details>
<p class="foundation-evidence-note">Программа — авторская адаптация для детей 8–12 лет. Исследования изучают отдельные подходы; этот курс целиком не проходил испытаний.</p>
<section class="card foundation-in-practice">
 <h2>Большие идеи — понятные действия</h2>
 <div class="foundation-pillars">
  <div><h3>Мысль и слушатель</h3><p>Одна главная идея, понятная причина и пример из жизни.</p></div>
  <div><h3>Порядок и подача</h3><p>Связное начало, развитие мысли и ясное завершение.</p></div>
  <div><h3>Практика и поддержка</h3><p>Короткое выступление, один добрый совет и новая попытка.</p></div>
 </div>
 <p class="foundation-parent">Вы ведёте занятие шаг за шагом. Дети говорят, слушают и помогают друг другу; сравниваем попытки ребёнка с его собственными прежними выступлениями.</p>
</section>
<details class="foundation-care"><summary>Бережное проведение занятия</summary><p>Можно говорить сидя, пользоваться карточкой или рисунком, попросить паузу и отказаться от выступления. Один совет за попытку; лавры — за участие и помощь, а не за отсутствие волнения.</p><p>Не используйте камешки во рту, крик и задержки дыхания. Не оценивайте акцент, внешность и заикание. При боли, осиплости или сильном устойчивом страхе остановите задание и обсудите помощь со специалистом.</p></details>`}
