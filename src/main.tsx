import {useState,useEffect} from 'react'
import {createRoot} from 'react-dom/client'
import {app,useApp,day,dateBack} from './context'
import {dueCards,weakTopics} from './lib/study'
import {load,save} from './lib/storage'
import {Icon,DueRing,Sun} from './ui'
import {Subjects,Library} from './Library'
import {Study} from './Study'
import {Settings,defaults} from './Settings'
import type {Settings as Config,Data,Card} from './types'
import './style.css'
const base=import.meta.env.BASE_URL
const pages=['Home','Library','Study','Progress','Settings'] as const
type Page=typeof pages[number]
function stats(data:Data){
 const counts=new Map<string,number>()
 for(const a of data.attempts)counts.set(day(a.time),(counts.get(day(a.time))||0)+1)
 const reviews=(n:number)=>counts.get(dateBack(n).toDateString())||0
 let streak=0
 const offset=reviews(0)?0:1
 while(reviews(streak+offset))streak++
 return {streak,reviews,topics:weakTopics(data.cards,data.attempts)}
}
function Streak({days}:{days:number}){return <span className="streak"><svg width="21" height="24" viewBox="0 0 24 26"><path d="M11 2Q13 8 5 12C4 10 4 9 4 9Q-3 24 12 25Q28 23 18 7L17 12Q16 5 11 2" fill="#ff993e"/><path d="M12 13q-1 4-4 6-2 6 4 6 8-1 0-12" fill="#ffdf82"/></svg>{days}-day streak</span>}
function Home(){
 const {data,settings,start,library}=useApp(),{streak,reviews,topics}=stats(data)
 const count=dueCards(data.cards,Date.now()).length,hour=new Date().getHours(),weak=topics.filter(t=>t.score<4)
 return <><div className="row greeting"><div><h1>Good {hour<12?'morning':hour<18?'afternoon':'evening'} <Sun/></h1><p>{new Date().toLocaleDateString('en-US',{weekday:'long',month:'long',day:'numeric'})}</p></div><Streak days={streak}/></div>
 <div className="dashboard"><section className="hero"><div className="stack"><b className="eyebrow"><Icon name="Study"/>Today's review</b><h2>{count} {count===1?'card':'cards'} due</h2><p>{count?`Study up to ${Math.min(10,count)} in this session.`:data.cards.length?'You’re all caught up for now.':'Add notes to make your first cards.'}</p><button className="primary start" onClick={()=>data.cards.length?start():library('',!data.subjects.length)}>Start study <Icon name="arrow"/></button></div><img src={`${base}reader.svg`} alt=""/></section>
 <section className="goal"><h2><Icon name="goal" size={23}/>Daily goal</h2><DueRing count={reviews(0)} goal={settings.dailyGoal}/><small>{reviews(0)>=settings.dailyGoal?'Goal reached!':`${settings.dailyGoal-reviews(0)} more to reach your goal`}</small></section></div>
 <div className="dashboard bottom-panels"><section><div className="row"><h2><Icon name="folder" size={23}/>Your subjects</h2><button className="link" onClick={()=>library()}>Library <Icon name="arrow" size={16}/></button></div><Subjects/><button className="add" onClick={()=>library('',true)}><Icon name="plus"/>Add subject</button></section>
 <section><h2><Icon name="bolt" size={22}/>Weak topics</h2>{weak.length?<div className="actions">{weak.map(t=><span className="chip" key={t.topic}>{t.topic} · {+t.score.toFixed(1)}</span>)}</div>:<div className="empty"><svg width="54" height="49" viewBox="0 0 60 54" stroke="#393a2f" strokeWidth="2.3" strokeLinecap="round" fill="none"><path fill="#acd899" d="M30 31Q8 34 6 13q23-1 24 18Zm0-7Q31 3 54 4q-2 22-24 20Z"/><path d="M30 46Q25 24 44 13M16 21q12 5 13 16"/><path fill="#f4d5a6" d="M10 49q17-14 38 0Z"/><path d="M4 49h52"/></svg><p>{topics.length?'No weak topics right now.':'Review cards to see which topics need practice.'}</p></div>}</section></div></>
}
function Progress(){
 const {data}=useApp(),{reviews,topics,streak}=stats(data),week=[6,5,4,3,2,1,0],max=Math.max(1,...week.map(reviews))
 return <><div className="row"><h1>Progress</h1><Streak days={streak}/></div><div className="grid gap-5 md:grid-cols-2"><section><h2>Reviews · last 7 days</h2><div className="chart">{week.map(n=><div key={n}>{reviews(n)}<div style={{height:4+reviews(n)*108/max}}/><small>{dateBack(n).toLocaleDateString('en',{weekday:'short'})}</small></div>)}</div></section>
 <section><h2>Topic mastery</h2><p>{data.cards.length} total cards</p>{topics.map(t=><div key={t.topic}><div className="row">{t.topic}<b>{+t.score.toFixed(1)} / 5</b></div><div className="track"><div style={{width:`${20*t.score}%`,background:`var(--${t.score>=4?'ok':t.score>=2?'warn':'bad'})`}}/></div></div>)}</section></div>
 <section><h2>Recent attempts</h2>{!data.attempts.length&&<p>No reviews yet.</p>}{[...data.attempts].sort((a,b)=>b.time-a.time).slice(0,20).map(a=><details key={a.id}><summary>{data.cards.find(c=>c.id===a.cardId)?.front||'Card'} · {a.score}/5<small>{new Date(a.time).toLocaleString()}</small></summary><p>{a.answer||'No typed answer'}</p>{a.warning}</details>)}</section></>
}
function initial():Config{try{return {...defaults,...JSON.parse(localStorage.getItem('chalk.settings')||'{}')}}catch{return defaults}}
function App(){
 const [data,setData]=useState<Data>(),[settings,setSettings]=useState(initial),[page,show]=useState<Page>('Home'),[subject,select]=useState(''),[adding,add]=useState(false),[session,queue]=useState<Card[]>([]),[version,refresh]=useState(0),[error,fail]=useState('')
 useEffect(()=>{load().then(setData).catch(()=>fail('Could not open browser storage.'));const timer=setInterval(()=>refresh(n=>n+1),30000);return()=>clearInterval(timer)},[])
 if(!data)return <main>{error||'Opening Chalk…'}</main>
 function go(p:Page){show(p);window.scrollTo(0,0)}
 function library(id='',adding=false){select(id);add(adding);go('Library')}
 function start(id?:string){queue(dueCards(data!.cards,Date.now(),id).slice(0,10));go('Study')}
 async function update(rows:Partial<Data>,replace=false){await save(rows,replace);setData(await load())}
 function configure(s:Config){try{localStorage.setItem('chalk.settings',JSON.stringify(s));setSettings(s)}catch{fail('Could not save settings.')}}
 return <app.Provider value={{settings,data,library,start,update,configure,home:()=>go('Home')}}><header><div className="wrap"><button className="brand" onClick={()=>go('Home')}><img width="39" height="39" src={`${base}chalk.svg`} alt=""/>Chalk</button><nav>{pages.map(p=><button key={p} aria-current={page===p?'page':undefined} onClick={()=>p===page&&p!=='Library'?undefined:p==='Library'?library():p==='Study'?start():go(p)}><Icon name={p}/>{p}</button>)}</nav><small className="actions"><Icon name="lock" size={16}/>Stored locally</small></div></header>
 <main className="wrap stack">{error&&<p role="alert">{error}</p>}{page==='Home'?<Home/>:page==='Library'?<Library key={subject+adding} id={subject} adding={adding}/>:page==='Study'?<Study cards={session}/>:page==='Progress'?<Progress/>:<Settings/>}</main></app.Provider>
}
createRoot(document.getElementById('root')!).render(<App/>)
if(import.meta.env.PROD&&'serviceWorker' in navigator)navigator.serviceWorker.register(`${base}sw.js`,{scope:base}).catch(()=>{})
