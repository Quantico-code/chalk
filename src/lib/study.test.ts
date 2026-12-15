import {describe,it,expect,vi,afterEach} from 'vitest'
import {chunkText,retrieve,schedule,dueCards,weakTopics} from './study'
import {makeCards,gradeAnswer} from './ai'
import type {Card,Settings} from '../types'
const card:Card={id:'1',subjectId:'s',chunkId:'a',front:'Capital of France?',back:'Paris',topic:'France',ease:2.5,dueAt:0,intervalDays:0,lapses:0,reviews:0}
const chunks=['Paris is in France.','Rome is in Italy.'].map((text,i)=>({text,id:String(i),sourceId:String(i)}))
describe('notes',()=>{
 it('cleans short text and ignores empty text',()=>{expect(chunkText('  Hi.\n Yes. ')).toEqual(['Hi. Yes.']);expect(chunkText(' ')).toEqual([])})
 it('bounds long chunks and overlaps',()=>{const parts=chunkText('a'.repeat(3000));expect(parts.every(c=>c.length&&c.length<=920)).toBe(true);expect(parts[1].length).toBe(920)})
 it('keeps sentences intact',()=>{const lines=Array.from({length:200},(_,i)=>`Sentence ${i} is here.`),parts=chunkText(lines.join(' '));expect(lines.every(l=>parts.some(c=>c.includes(l)))).toBe(true);expect(parts.every(c=>c.startsWith('Sentence')&&c.endsWith('.'))).toBe(true)})
 it('ranks unique words first',()=>expect(retrieve(chunks,'IN, rome!')[0]).toBe(chunks[1]))
})
describe('reviews',()=>{
 it('uses one, six, then scaled intervals',()=>{
  const first=schedule(card,5,10),second=schedule(first,4,20),third=schedule(second,3,30)
  expect(first).toMatchObject({intervalDays:1,reviews:1,dueAt:86400010,ease:2.6});expect(second.intervalDays).toBe(6);expect(third.intervalDays).toBe(16);expect(card.reviews).toBe(0)
 })
 it('resets failures and limits ease',()=>expect(schedule({...card,intervalDays:10,ease:1.4},1,0)).toMatchObject({intervalDays:1,lapses:1,ease:1.3}))
 it('orders due cards and excludes later ones',()=>expect(dueCards([card,{...card,ease:2,id:'2'},schedule(card,1,0)],0).map(c=>c.id)).toEqual(['2','1']))
 it('uses latest marks, weakest first',()=>{const attempts=[5,1,3].map((score,time)=>({id:String(time),score,time,answer:'',cardId:time===2?'1':'2'}));expect(weakTopics([card,{...card,id:'2',topic:'Italy'}],attempts).map(t=>t.score)).toEqual([1,3])})
})
const settings:Settings={provider:'Ollama',baseUrl:'http://localhost:11434/v1',apiKey:'',model:'example',dailyGoal:20}
afterEach(()=>{vi.unstubAllGlobals()})
function replies(...values:unknown[]){vi.stubGlobal('fetch',vi.fn(async()=>Response.json({choices:[{message:{content:JSON.stringify(values.shift())}}]})))}
it('retries and drops unknown chunk IDs',async()=>{
 replies({cards:[]},{cards:[card,{...card,chunkId:'0'}]});const made=await makeCards(settings,{id:'s',name:'World',color:'blue'},chunks,2);expect(made.map(c=>c.chunkId)).toEqual(['0'])
})
it('retains missing points and explanation and handles invalid grades',async()=>{
 const grade={score:0,right:[],missing:['Paris'],modelAnswer:'Paris.',easier:'Think of France. Look north. Find Paris.'}
 replies(grade,{...grade,score:5,missing:[]},null)
 expect(await gradeAnswer(settings,card,'Rome')).toEqual(grade);expect((await gradeAnswer(settings,card,'Paris')).score).toBe(5);expect((await gradeAnswer(settings,card,'')).missing).toContain('I could not mark that.')
})
