import {useEffect,useState} from 'react'
import {useApp,uid} from './context'
import type {Attempt,Card} from './types'
import {gradeAnswer} from './lib/ai'
import {schedule} from './lib/study'
const ratings=[['Again',1],['Hard',3],['Good',4],['Easy',5]] as const
function AnswerBox({mark,answer,type,busy}:{mark:()=>void;answer:string;type:(s:string)=>void;busy:boolean}){
 return <><textarea rows={5} aria-label="Your answer" autoFocus placeholder="Type your answer…" disabled={busy} value={answer} onChange={e=>type(e.target.value)} onKeyDown={e=>{if(e.ctrlKey&&e.key==='Enter'){e.preventDefault();mark()}}}/><div className="actions"><button className="primary" disabled={busy} onClick={mark}>{busy?'Marking…':'Mark'}</button><small>Ctrl + Enter</small></div></>
}
export function Study({cards}:{cards:Card[]}){
 const {data,update,settings,home,library}=useApp()
 const [index,next]=useState(0),[flash,toggle]=useState(false),[flipped,flip]=useState(false),[answer,type]=useState(''),[attempt,result]=useState<Attempt>(),[busy,wait]=useState(false),[error,fail]=useState(''),[simple,explain]=useState(false)
 const card=cards[index],ready=flash?flipped:!!attempt,grade=attempt?.grade
 const source=card&&data.sources.find(s=>s.chunks.some(c=>c.id===card.chunkId)),chunk=source?.chunks.find(c=>c.id===card.chunkId)
 function advance(){next(index+1);type('');flip(false);result(undefined);explain(false);fail('')}
 async function mark(){
  if(busy)return
  wait(true);fail('')
  const a:Attempt={id:uid(),cardId:card.id,answer,time:Date.now(),score:0}
  try{
   await update({attempts:[a]})
   let marked:Attempt
   try{const grade=await gradeAnswer(settings,card,answer,chunk);marked={...a,grade,score:grade.score}}
   catch(e){marked={...a,warning:`${(e as Error).message} Answer saved with score 0.`}}
   result(marked);await update({attempts:[marked]})
  }catch{fail('Could not save the mark in this browser.')}finally{wait(false)}
 }
 async function rate(score:number){
  if(busy||!ready)return
  wait(true)
  const now=Date.now(),a=attempt??{id:uid(),cardId:card.id,answer:'',time:now,score}
  try{await update({cards:[schedule(card,score,now)],attempts:[a]});advance()}catch{fail('Could not save the review.')}finally{wait(false)}
 }
 useEffect(()=>{
  function key(e:KeyboardEvent){
   if(!card||busy||e.repeat||e.ctrlKey||e.altKey||e.metaKey||e.target instanceof HTMLTextAreaElement)return
   if(flash&&e.code==='Space'){e.preventDefault();flip(!flipped)}
   if(ready&&/^[1-4]$/.test(e.key))rate(ratings[Number(e.key)-1][1])
  }
  window.addEventListener('keydown',key);return()=>window.removeEventListener('keydown',key)
 })
 if(!card)return <section className="center"><h1>{cards.length?'Session complete':data.cards.length?'All caught up!':'Ready to study?'}</h1><p>{cards.length?'You reached the end of this session.':data.cards.length?'No cards are due right now.':'Add a subject and notes in your library to make your first cards.'}</p><button className="primary" onClick={()=>cards.length?home():library()}>{cards.length?'Back home':'Open library'}</button></section>
 return <div className="session stack"><div className="row"><b>{index+1} of {cards.length}</b><label className="actions"><input type="checkbox" disabled={busy||!!attempt} checked={flash} onChange={()=>{toggle(!flash);flip(false)}}/>Flashcard mode</label></div><progress max={cards.length} value={index+1}/>
 <section><small>{card.topic}</small><h2>{card.front}</h2>
 {flash?<button onClick={()=>flip(!flipped)}>{flipped?'Hide answer':'Flip card'} · Space</button>:!attempt?<AnswerBox mark={mark} busy={busy} answer={answer} type={type}/>:<><p>Your answer: {answer||'Blank'}</p>{attempt.warning&&<p role="alert">{attempt.warning}</p>}<div className="actions"><b>{attempt.score} / 5</b>{[1,2,3,4,5].map(i=><i key={i} className={'dot '+(i<=attempt.score?'filled':'')}/>)}</div>
 {grade&&<>{(['right','missing'] as const).map(k=><div key={k}><b>{k==='right'?'What you got right':'What you missed'}</b><ul>{grade[k].map((v,i)=><li key={i}>{v}</li>)}</ul>{!grade[k].length&&' —'}</div>)}</>}</>}
 {ready&&<><article><b>Model answer</b><p>{grade?.modelAnswer||card.back}</p></article>{grade?.easier&&<><button onClick={()=>explain(!simple)}>Explain simpler</button>{simple&&<p>{grade.easier}</p>}</>}<b>Self-check</b><div className="grid grid-cols-2 sm:grid-cols-4 gap-2">{ratings.map(([label,score],i)=><button disabled={busy} key={score} onClick={()=>rate(score)}><small>{i+1}</small>{label}</button>)}</div></>}
 {error&&<p role="alert">{error}</p>}{chunk&&<details><summary>Show in notes</summary><b>{source?.title}</b><p>{chunk.text}</p></details>}<button className="link" disabled={busy} onClick={advance}>Skip</button></section></div>
}
