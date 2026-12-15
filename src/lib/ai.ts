import type {Settings,Card,Chunk,Subject,Grade} from '../types'
type Message={role:'system'|'user'|'assistant';content:string}
async function request(s:Settings,body?:Record<string,unknown>,json=false):Promise<any>{
 const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),60000)
 let response:Response
 try{
  response=await fetch(s.baseUrl.trim().replace(/\/+$/,'')+(body?'/chat/completions':'/models'),{method:body?'POST':'GET',headers:{'Content-Type':'application/json',...(s.apiKey?{Authorization:`Bearer ${s.apiKey}`}:{})},body:body?JSON.stringify(json?{...body,response_format:{type:'json_object'}}:body):undefined,signal:controller.signal,redirect:'error'})
  if(response.ok)return await response.json()
 }catch{throw Error(controller.signal.aborted?'The AI took more than 60 seconds.':'Cannot reach the AI or read its reply.')}
 finally{clearTimeout(timer)}
 if(json&&[400,415,422,500,501].includes(response.status))return request(s,body)
 throw Error(`The AI server returned error ${response.status}.`)
}
export async function listModels(settings:Settings):Promise<string[]>{
 const {data}=await request(settings)??{}
 if(!Array.isArray(data))throw Error('The server did not return a model list.')
 return data.map(m=>m?.id).filter(id=>typeof id==='string')
}
export async function testConnection(s:Settings){try{const models=await listModels(s);return {ok:true,message:`Connected to ${models.length} models.`}}catch(e){return {ok:false,message:(e as Error).message}}}
export async function chat(s:Settings,messages:Message[],opts?:{json?:boolean}):Promise<string>{
 if(!s.model.trim())throw Error('Select a model in Settings first.')
 const text=(await request(s,{model:s.model,messages},opts?.json))?.choices?.[0]?.message?.content
 if(typeof text!=='string')throw Error('The model sent an empty reply.')
 return text
}
function parse(text:string){try{return JSON.parse(text.trim().replace(/^```(?:json)?\s*|```$/gi,''))}catch{return null}}
type Draft=Pick<Card,'front'|'back'|'topic'|'chunkId'>
export async function makeCards(settings:Settings,_subject:Subject,chunks:Chunk[],count:number):Promise<Draft[]>{
 const system='You are a patient teacher. Write flashcards from the notes. Each card tests one fact or idea. Questions must be clear and answerable from the notes alone. Answers are short, two sentences at most, in simple English. Reply only as JSON: {cards: [{front, back, topic, chunkId}]}.'
 const target=Math.min(count,3*chunks.length)
 const content=`Write ${target} cards, at most 3 per chunk.\n`+chunks.map(c=>`[${c.id}] ${c.text}`).join('\n')
 for(let i=0;i<2;i++){
  const data=parse(await chat(settings,[{role:'system',content:system},{role:'user',content}],{json:true}))
  const cards:Draft[]=[]
  for(const c of Array.isArray(data?.cards)?data.cards:[]){
   if(!['front','back','topic','chunkId'].every(k=>typeof c?.[k]==='string'&&c[k].trim()))continue
   const chunkId=c.chunkId.trim()
   if(chunks.some(x=>x.id===chunkId)&&cards.filter(x=>x.chunkId===chunkId).length<3)cards.push({front:c.front.trim(),back:c.back.trim(),topic:c.topic.trim(),chunkId})
  }
  if(cards.length&&cards.length>=target/2)return cards.slice(0,target)
 }
 throw Error('The AI returned too few valid cards.')
}
export async function gradeAnswer(s:Settings,card:Card,answer:string,sourceChunk?:Chunk):Promise<Grade>{
 const system="You are a fair teacher marking a student's answer. Compare it with the model answer and the notes. Be kind but exact. Reply only as JSON: {score, right, missing, modelAnswer, easier}. score is 0 to 5: 5 = complete and correct, 3 to 4 = main idea with a gap, 1 to 2 = partial, 0 = wrong or blank. right and missing are short lists of phrases. modelAnswer is the ideal answer in simple English, two sentences. easier explains the same idea for a 12-year-old in three sentences."
 const g=parse(await chat(s,[{role:'system',content:system},{role:'user',content:JSON.stringify({question:card.front,modelAnswer:card.back,note:sourceChunk?.text,answer})}],{json:true}))
 if(!Number.isInteger(g?.score)||g.score<0||g.score>5||![g.right,g.missing].every(l=>Array.isArray(l)&&l.every(v=>typeof v==='string'))||typeof g.modelAnswer!=='string'||typeof g.easier!=='string')return {score:0,right:[],missing:['I could not mark that.'],modelAnswer:card.back,easier:''}
 return {score:g.score,right:g.right,missing:g.missing,modelAnswer:g.modelAnswer,easier:g.easier}
}
