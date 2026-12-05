import {z} from 'zod';
import {LESSONS,TAGS} from './academy';
import {validDate} from '../cosmic-core/time';
const date=z.string().refine(validDate);
const tag=z.enum(TAGS);
const unique=<T>(a:T[])=>Array.from(new Set(a));
const lessonId=z.string().refine(x=>LESSONS.some(l=>l.id===x));
const entry=z.object({id:z.string().uuid(),date,kind:z.enum(['observation','reflection','dream','idea']),text:z.string().trim().min(1).max(1200),tags:z.array(tag).max(3).refine(x=>unique(x).length===x.length)}).strict();
const completion=z.object({lessonId,date,correct:z.literal(true)}).strict();
const daily=z.object({date,lessonId,action:z.string().trim().max(240),applied:z.boolean(),reflectionId:z.string().uuid().nullable()}).strict();
export const LivingStateSchema=z.object({version:z.literal(1),birthDate:date.nullable(),interests:z.array(tag).max(5).refine(x=>unique(x).length===x.length),entries:z.array(entry).max(200),completed:z.array(completion).max(LESSONS.length),days:z.array(daily).max(730)}).strict().superRefine((s,c)=>{
 const fail=(message:string)=>c.addIssue({code:'custom',message});
 if(unique(s.entries.map(e=>e.id)).length!==s.entries.length||unique(s.completed.map(e=>e.lessonId)).length!==s.completed.length||unique(s.days.map(e=>e.date)).length!==s.days.length)fail('Duplicate record');
 for(const d of s.days){if(d.applied&&!d.action)fail('Action text required');if(d.reflectionId&&!s.entries.some(e=>e.id===d.reflectionId&&e.date===d.date))fail('Missing daily reflection');}
});
export type LivingState=z.infer<typeof LivingStateSchema>;
export type Entry=z.infer<typeof entry>;
export type Tag=z.infer<typeof tag>;
export const emptyState=():LivingState=>({version:1,birthDate:null,interests:[],entries:[],completed:[],days:[]});
export function localDate(d:Date){return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');}
const sumDigits=(s:string)=>Array.from(s.replace(/[^0-9]/g,'')).reduce((a,b)=>a+Number(b),0);
const digitalRoot=(n:number)=>n===0?0:1+(n-1)%9;
export function personalDay(birthDate:string,today:string){if(!validDate(birthDate)||!validDate(today))throw Error('Invalid calendar date');const [,m,d]=birthDate.split('-'),[y,tm,td]=today.split('-');const raw=sumDigits(m+d+y+tm+td);return {raw,value:digitalRoot(raw),method:'Birth month/day + current year/month/day; digit sum to 1–9'};}
export function nextLesson(s:LivingState,today:string){
 if(!validDate(today))throw Error('Invalid session date');
 const pinned=s.days.find(d=>d.date===today);if(pinned)return LESSONS.find(l=>l.id===pinned.lessonId)!;
 const completed=new Set(s.completed.map(c=>c.lessonId));
 const pending=LESSONS.filter(l=>!completed.has(l.id));
 const pool=pending.length?pending:[...LESSONS];
 // Personalize once at session start, then pin; tie-break by curriculum order.
 const score=(l:typeof LESSONS[number])=>l.tags.filter(t=>s.interests.includes(t as Tag)).length;
 const chosen=[...pool].sort((a,b)=>score(b)-score(a));
 return pending.length?chosen[0]:chosen[Math.floor(Date.parse(today+'T00:00:00Z')/86400000)%chosen.length<0?0:Math.floor(Date.parse(today+'T00:00:00Z')/86400000)%chosen.length];
}
export function startDay(s:LivingState,today:string):LivingState{
 if(s.days.some(d=>d.date===today))return s;
 return LivingStateSchema.parse({...s,days:[...s.days,{date:today,lessonId:nextLesson(s,today).id,action:'',applied:false,reflectionId:null}]});
}
export function answerLesson(s:LivingState,id:string,choice:number,today:string):LivingState{
 const lesson=LESSONS.find(l=>l.id===id);if(!lesson||choice!==lesson.answer||s.completed.some(c=>c.lessonId===id))return s;
 return LivingStateSchema.parse({...s,completed:[...s.completed,{lessonId:id,date:today,correct:true}]});
}
export function saveAction(s:LivingState,today:string,action:string,applied:boolean):LivingState{
 const current=startDay(s,today);
 return LivingStateSchema.parse({...current,days:current.days.map(d=>d.date===today?{...d,action:action.trim(),applied}:d)});
}
export function addEntry(s:LivingState,e:Entry,linkToday:boolean):LivingState{
 const current=linkToday?startDay(s,e.date):s;
 return LivingStateSchema.parse({...current,entries:[...current.entries,e],days:current.days.map(d=>linkToday&&d.date===e.date?{...d,reflectionId:e.id}:d)});
}
export function deleteEntry(s:LivingState,id:string):LivingState{return LivingStateSchema.parse({...s,entries:s.entries.filter(e=>e.id!==id),days:s.days.map(d=>d.reflectionId===id?{...d,reflectionId:null}:d)});}
export function discoveries(s:LivingState){
 return TAGS.map(tag=>({tag,entries:s.entries.filter(e=>e.tags.includes(tag))})).map(x=>({...x,dates:unique(x.entries.map(e=>e.date))})).filter(x=>x.dates.length>=2).sort((a,b)=>b.dates.length-a.dates.length||a.tag.localeCompare(b.tag));
}
export function weekly(s:LivingState,today:string){
 const from=new Date(Date.parse(today+'T00:00:00Z')-6*86400000).toISOString().slice(0,10);
 const inRange=(d:string)=>d>=from&&d<=today;
 return {from,to:today,lessons:s.completed.filter(c=>inRange(c.date)).length,entries:s.entries.filter(e=>inRange(e.date)).length,actions:s.days.filter(d=>inRange(d.date)&&d.applied).length,activeDays:unique([...s.completed.map(c=>c.date),...s.entries.map(e=>e.date),...s.days.filter(d=>d.applied).map(d=>d.date)].filter(inRange)).length};
}
export function livingGraph(s:LivingState){
 const nodes:{id:string;label:string;kind:'self'|'lesson'|'entry'|'tag';date?:string;detail:string}[]=[{id:'self',label:'Living Self',kind:'self',detail:'Your learning and self-reported observations'}];
 const edges:{from:string;to:string;kind:'completed'|'recorded'|'tagged'}[]=[];
 const ensureTag=(t:string)=>{const id='tag:'+t;if(!nodes.some(n=>n.id===id)){nodes.push({id,label:t,kind:'tag',detail:'User-selected or curriculum topic'});}return id;};
 for(const c of s.completed){const l=LESSONS.find(l=>l.id===c.lessonId)!;const id='lesson:'+l.id;nodes.push({id,label:l.title,kind:'lesson',date:c.date,detail:l.explanation});edges.push({from:'self',to:id,kind:'completed'});for(const t of l.tags)edges.push({from:id,to:ensureTag(t),kind:'tagged'});}
 for(const e of s.entries){const id='entry:'+e.id;nodes.push({id,label:e.kind,kind:'entry',date:e.date,detail:e.text});edges.push({from:'self',to:id,kind:'recorded'});for(const t of e.tags)edges.push({from:id,to:ensureTag(t),kind:'tagged'});}
 return {nodes,edges};
}
