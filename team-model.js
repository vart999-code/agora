export const TEAM_KEY='agora-team-v1';
export const COURSE_VERSION='team-9-13-v1';
export const MAX_ATTEMPTS=200;
const object=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
const integer=(x,a,b)=>Number.isInteger(x)&&x>=a&&x<=b;
const date=x=>typeof x==='string'&&x.length<=32&&Number.isFinite(Date.parse(x));
const assert=(ok,code)=>{if(!ok)throw Error(code)};
export function newSession(){return {phase:0,turns:[false,false,false],note:'',nextStep:'',status:'draft',savedAt:null}}
export function newJournal(){return {kind:'agora-team-journal',version:1,courseVersion:COURSE_VERSION,currentLesson:1,sessions:{},history:[]}}
export function validateSession(s){
 assert(object(s)&&integer(s.phase,0,2),'session');
 assert(Array.isArray(s.turns)&&s.turns.length===3&&s.turns.every(x=>typeof x==='boolean'),'turns');
 assert(typeof s.note==='string'&&s.note.length<=600&&typeof s.nextStep==='string'&&s.nextStep.length<=300,'notes');
 assert(['draft','paused','done'].includes(s.status),'status');
 assert(s.savedAt===null||date(s.savedAt),'date');
 assert(s.status==='draft'||date(s.savedAt),'saved');
 assert(s.status!=='done'||s.turns.every(Boolean),'incomplete');
 return true;
}
export function validateJournal(s){
 assert(object(s)&&s.kind==='agora-team-journal'&&s.version===1&&s.courseVersion===COURSE_VERSION,'version');
 assert(integer(s.currentLesson,1,48)&&object(s.sessions)&&Object.keys(s.sessions).length<=48,'lessons');
 for(const [key,value]of Object.entries(s.sessions)){assert(/^[1-9][0-9]?$/.test(key)&&integer(Number(key),1,48),'lesson');validateSession(value)}
 assert(Array.isArray(s.history)&&s.history.length<=MAX_ATTEMPTS,'history');
 for(const a of s.history){assert(object(a)&&integer(a.lessonId,1,48)&&date(a.archivedAt),'history');validateSession(a.session)}
 return true;
}
export function sessionFor(journal,id){assert(integer(id,1,48),'lesson');return journal.sessions[id]??(journal.sessions[id]=newSession())}
export function completedIds(journal){
 const ids=new Set(Object.entries(journal.sessions).filter(([,s])=>s.status==='done').map(([id])=>Number(id)));
 for(const a of journal.history)if(a.session.status==='done')ids.add(a.lessonId);
 return ids;
}
export function firstPending(journal){const done=completedIds(journal);for(let id=1;id<=48;id++)if(!done.has(id))return id;return 48}
export function resumeLessonId(journal){return journal.sessions[journal.currentLesson]?.status==='done'?firstPending(journal):journal.currentLesson}
export function hasWork(s){return !!s&&(s.phase!==0||s.turns.some(Boolean)||!!s.note||!!s.nextStep||s.status!=='draft')}
export function saveLesson(journal,id,status,now=new Date().toISOString()){
 assert(['done','paused'].includes(status)&&date(now),'status');
 const s=sessionFor(journal,id);assert(status!=='done'||s.turns.every(Boolean),'incomplete');
 s.status=status;s.savedAt=now;s.phase=2;return s;
}
export function repeatLesson(journal,id,now=new Date().toISOString()){
 assert(integer(id,1,48)&&date(now),'lesson');const old=journal.sessions[id];
 if(hasWork(old)){assert(journal.history.length<MAX_ATTEMPTS,'history-full');journal.history.push({lessonId:id,archivedAt:now,session:structuredClone(old)})}
 journal.sessions[id]=newSession();journal.currentLesson=id;return journal.sessions[id];
}
export function journalRows(journal){
 return [...Object.entries(journal.sessions).filter(([,s])=>s.savedAt).map(([id,session])=>({lessonId:Number(id),session})),...journal.history.map(a=>({lessonId:a.lessonId,session:a.session,archivedAt:a.archivedAt}))].sort((a,b)=>(b.session.savedAt||b.archivedAt).localeCompare(a.session.savedAt||a.archivedAt));
}
export function writeJournal(storage,journal){try{storage.setItem(TEAM_KEY,JSON.stringify(journal));return true}catch{return false}}
