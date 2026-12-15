import {useState} from 'react'
import {useApp,uid} from './context'
import {Icon,Modal} from './ui'
import {chunkText,retrieve,dueCards} from './lib/study'
import {makeCards} from './lib/ai'
import type {Card,Source} from './types'
const colors=['#dee6ff','#d4efdf','#ffe2c6','#eddffd','#ffe0df','#fff1b8']
export function Subjects(){
 const {data,library}=useApp()
 return <div className="grid gap-3 sm:grid-cols-2">{data.subjects.map(s=><button className="subject" key={s.id} onClick={()=>library(s.id)} style={{background:s.color}}><Icon name="folder"/><span>{s.name}<small>{data.cards.filter(c=>c.subjectId===s.id).length} cards</small></span><Icon name="arrow"/></button>)}</div>
}
export function Library({id,adding}:{id:string;adding:boolean}){
 const {data,settings,update,library,start}=useApp(),subject=data.subjects.find(s=>s.id===id)
 const [modal,set]=useState(adding?'subject':''),[color,choose]=useState(colors[0]),[query,search]=useState(''),[source,pick]=useState<Source>(),[busy,wait]=useState(''),[error,fail]=useState(''),[notice,notify]=useState('')
 const sources=data.sources.filter(s=>s.subjectId===id).sort((a,b)=>b.createdAt-a.createdAt),cards=data.cards.filter(c=>c.subjectId===id)
 const hits=retrieve(sources.flatMap(s=>s.chunks),query,5,new Map(sources.map(s=>[s.id,s.title])))
 function open(name:string){set(name);fail('');notify('')}
 const close=()=>{if(!busy)open('')}
 async function run(label:string,fn:()=>Promise<void>){wait(label);fail('');notify('');try{await fn();set('')}catch(e){fail((e as Error).message)}finally{wait('')}}
 function newCard():Card{return {subjectId:id,id:uid(),front:'',back:'',topic:'',chunkId:'',dueAt:Date.now(),reviews:0,lapses:0,ease:2.5,intervalDays:0}}
 async function add(title:string,text:string){
  const sourceId=uid(),chunks=chunkText(text).map(text=>({text,sourceId,id:uid()}))
  if(!chunks.length)throw Error('No text found. Use a file with selectable text.')
  await update({sources:[{id:sourceId,subjectId:id,title,createdAt:Date.now(),chunks}]})
 }
 function upload(file:File){run('Reading file…',async()=>{
  if(!/\.(txt|md|pdf)$/i.test(file.name))throw Error('Choose a TXT, MD or PDF file.')
  const text=/\.pdf$/i.test(file.name)?await (await import('./lib/pdf')).pdfText(file):await file.text()
  await add(file.name,text)
 })}
 function generate(n:number){run('Making cards…',async()=>{
  const all=source!.chunks,len=Math.min(n,all.length)
  const batch=Array.from({length:len},(_,i)=>all[Math.floor(i*all.length/len)])
  const drafts=await makeCards(settings,subject!,batch,n)
  await update({cards:drafts.map(c=>({...newCard(),...c}))});notify(`Added ${drafts.length} cards.`)
 })}
 const status=<>{busy&&<div role="status">{busy}<progress/></div>}{error&&<p role="alert">{error}</p>}</>
 return <>
 {subject&&<button className="link" onClick={()=>library()}>← Library</button>}
 <div className="row"><h1>{subject?.name||'Library'}</h1>{subject?<button className="primary" onClick={()=>start(id)}>Start study · {dueCards(cards,Date.now()).length}</button>:<button className="primary" onClick={()=>open('subject')}><Icon name="plus"/>Add subject</button>}</div>
 {!modal&&status}{notice&&<p role="status">{notice}</p>}
 {!subject?<>{!data.subjects.length&&<p>Add a subject to organize your notes and flashcards.</p>}<Subjects/></>:<>
 <section><div className="row"><h2>Sources</h2><div className="actions"><button onClick={()=>open('text')}>Add text</button><label className="button">Upload file<input className="sr-only" type="file" accept=".txt,.md,.pdf" disabled={!!busy} onChange={e=>{const f=e.target.files?.[0];if(f)upload(f);e.target.value=''}}/></label></div></div>
 {sources.length===0?<p>Paste notes or upload a TXT, MD or PDF file.</p>:<input placeholder="Search notes" aria-label="Search notes" value={query} onChange={e=>search(e.target.value)}/>}
 {query&&(!hits.length?<p>No matches.</p>:hits.map(c=><article key={c.id}><b>{sources.find(s=>s.id===c.sourceId)?.title}</b><p>{c.text}</p></article>))}
 {sources.map(s=><article className="row" key={s.id}><details className="flex-1"><summary>{s.title}<small>{s.chunks.length} chunks · {new Date(s.createdAt).toLocaleDateString()}</small></summary>{s.chunks.map(c=><p key={c.id}>{c.text}</p>)}</details><div className="actions"><button onClick={()=>{pick(s);open('generate')}}>Make cards</button><button className="link danger" onClick={()=>{if(confirm('Delete this source? Cards will stay without their source notes.'))run('Deleting…',()=>update({...data,sources:data.sources.filter(x=>x.id!==s.id)},true))}}>Delete</button></div></article>)}
 </section>
 <section><div className="row"><h2>Cards · {cards.length}</h2><button onClick={()=>open('note')}>Add a note</button></div>{cards.map(c=><details key={c.id}><summary>{c.front}</summary><p>{c.back}</p><small>{c.topic} · Due {new Date(c.dueAt).toLocaleDateString()}</small></details>)}</section></>}
 {modal&&<Modal close={close} title={({subject:'Add subject',text:'Add text',note:'Add a note',generate:'Make cards'} as Record<string,string>)[modal]}>
 {modal==='generate'?<><p>How many cards? Each chunk can give up to 3 cards ({source!.chunks.length*3} maximum).</p><div className="actions">{[5,10,20].map(n=><button disabled={!!busy} key={n} onClick={()=>generate(n)}>{n}</button>)}</div></>:<form onSubmit={e=>{
  e.preventDefault();const values=new FormData(e.currentTarget),get=(k:string)=>String(values.get(k)||'').trim()
  run('Saving…',async()=>{
   if([...values.values()].some(v=>!String(v).trim()))throw Error('Fill in each field.')
   if(modal==='subject'){const id=uid();await update({subjects:[{id,name:get('name'),color}]});library(id)}
   else if(modal==='text')await add(get('title'),get('text'))
   else await update({cards:[{...newCard(),front:get('front'),back:get('back'),topic:get('topic')}]})
  })
 }}>
 {modal==='subject'?<><label>Subject name<input name="name" required autoFocus placeholder="e.g. Biology"/></label><div className="actions">{colors.map((c,i)=><button aria-label={`Color ${i+1}`} aria-pressed={c===color} className="swatch" type="button" key={c} style={{background:c}} onClick={()=>choose(c)}/>)}</div></>:modal==='text'?<><label>Title<input name="title" autoFocus required/></label><label>Notes<textarea name="text" rows={7} required/></label></>:<><label>Question<input name="front" autoFocus required/></label><label>Answer<textarea name="back" required/></label><label>Topic<input name="topic" defaultValue={subject?.name} required/></label></>}
 <button disabled={!!busy} className="primary">{modal==='subject'?'Create subject':'Save'}</button></form>}{status}</Modal>}
 </>
}
