import type {Card,Attempt,Chunk} from '../types'

export function chunkText(text:string,size=800,overlap=120):string[]{
 if(!Number.isInteger(size)||size<1||overlap<0)throw Error('Invalid chunk size or overlap.')
 const sentences=text.trim().replace(/\s+/g,' ').split(/(?<=[.!?]) /)
 const result:string[]=[]
 let body='',prefix=''
 function flush(split=false){
  if(!body)return
  const chunk=prefix+body
  result.push(chunk)
  // Only split the overlap mid-sentence when continuing an oversized sentence.
  prefix=''
  if(split&&overlap)prefix=chunk.slice(-overlap)
  else if(overlap){
   for(const sentence of chunk.split(/(?<=[.!?]) /).reverse()){
    if(sentence.length+prefix.length+1>overlap)break
    prefix=sentence+' '+prefix
   }
  }
  body=''
 }
 for(let sentence of sentences){
  if(body && body.length+sentence.length+1>size)flush()
  while(sentence.length>size){body=sentence.slice(0,size);sentence=sentence.slice(size);flush(true)}
  body+=(body?' ':'')+sentence
 }
 flush();return result
}
const words=(s:string)=>s.toLowerCase().match(/\p{L}+/gu)??[] as string[]
export function retrieve(chunks:Chunk[],query:string,k=5,titles:Map<string,string>|Record<string,string>={}):Chunk[]{
 const docs=chunks.map(chunk=>({chunk,tokens:words(chunk.text),title:words((titles instanceof Map?titles.get(chunk.sourceId):titles[chunk.sourceId])||''),score:0}))
 for(const term of new Set(words(query))){
  const matches=docs.filter(d=>d.tokens.includes(term)).length
  const idf=Math.log(1+docs.length/Math.max(1,matches))
  for(const d of docs)d.score+=(d.tokens.filter(t=>t===term).length+(d.title.includes(term)?.5:0))*idf
 }
 return docs.filter(d=>d.score>0).sort((a,b)=>b.score-a.score).slice(0,k).map(d=>d.chunk)
}
export function schedule(card:Card,score:number,now:number):Card{
 const days=card.intervalDays, miss=5-score
 const intervalDays=score<3||!days?1:days===1?6:Math.round(days*card.ease)
 return {...card,intervalDays,ease:Math.max(1.3,card.ease+.1-miss*(.08+miss*.02)),dueAt:now+intervalDays*86400000,lapses:card.lapses+Number(score<3),reviews:card.reviews+1}
}
export function dueCards(cards:Card[],now:number,subjectId?:string){return cards.filter(c=>c.dueAt<=now&&(!subjectId||c.subjectId===subjectId)).sort((a,b)=>a.ease-b.ease||a.dueAt-b.dueAt)}
export function weakTopics(cards:Card[],attempts:Attempt[],subjectId?:string){
 const latest=new Map<string,Attempt>(),topics=new Map<string,number[]>()
 for(const a of attempts)if((latest.get(a.cardId)?.time??-1)<=a.time)latest.set(a.cardId,a)
 for(const c of cards){const a=latest.get(c.id);if(a&&(!subjectId||subjectId===c.subjectId))topics.set(c.topic,[...topics.get(c.topic)??[],a.score])}
 return Array.from(topics,([topic,s])=>({topic,count:s.length,score:s.reduce((a,b)=>a+b,0)/s.length})).sort((a,b)=>a.score-b.score)
}
