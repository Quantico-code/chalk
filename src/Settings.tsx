import {useState} from 'react'
import {useApp} from './context'
import type {Settings as Config} from './types'
import {listModels,testConnection} from './lib/ai'
import {readBackup} from './lib/storage'
const providers:{id:Config['provider'];label:string;hint?:string;url:string;model?:string}[]=[
 {id:'Ollama',label:'Ollama',hint:'local',url:'http://localhost:11434/v1'},
 {id:'LM Studio',label:'LM Studio',hint:'local',url:'http://localhost:1234/v1'},
 {id:'OpenAI',label:'OpenAI GPT-6.3 Astra',url:'https://api.openai.com/v1',model:'gpt-6.3-astra'},
 {id:'BYOK',label:'BYOK',hint:'cloud',url:'https://openrouter.ai/api/v1'},
]
export const defaults:Config={provider:'Ollama',baseUrl:providers[0].url,model:'',apiKey:'',dailyGoal:20}
export function Settings(){
 const {data,settings:s,configure,update}=useApp()
 const [visible,show]=useState(false),[models,list]=useState<string[]>([]),[message,tell]=useState(''),[busy,wait]=useState(false),[backup,report]=useState('')
 function edit(p:Partial<Config>){tell('');configure({...s,...p})}
 async function check(load:boolean){
  wait(true);tell('Connecting…')
  try{if(load){const m=await listModels(s);list(m);if(m.length&&!m.includes(s.model))edit({model:m[0]});tell(`${m.length} models found.`)}else tell((await testConnection(s)).message)}catch(e){tell((e as Error).message)}finally{wait(false)}
 }
 function download(){
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(data)],{type:'application/json'}));a.download='chalk.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)
 }
 async function restore(file:File){
  try{const d=readBackup(await file.text());if(confirm('Replace all study data with this backup?')){await update(d,true);report('Data imported.')}}catch{report('Could not import this file. Choose a valid Chalk backup.')}
 }
 return <><h1>Settings</h1><section><h2>AI provider</h2><fieldset disabled={busy} className="stack"><div className="grid gap-3 sm:grid-cols-2">{(providers).map(p=><button aria-pressed={s.provider===p.id} key={p.id} onClick={()=>{if(p.id!==s.provider){list([]);show(false);edit({provider:p.id,baseUrl:p.url,model:p.model??'',apiKey:''})}}}>{p.label}{p.hint?` · ${p.hint}`:''}</button>)}</div>
 <label>Base URL<input type="url" value={s.baseUrl} onChange={e=>{list([]);edit({baseUrl:e.target.value})}}/></label>
 <label>API key<div className="actions"><input className="flex-1" type={visible?'text':'password'} value={s.apiKey} autoComplete="off" onChange={e=>edit({apiKey:e.target.value})}/><button onClick={()=>show(!visible)}>{visible?'Hide':'Show'}</button></div></label>
 <label>Model<div className="actions"><input className="flex-1" list="models" placeholder="Enter model ID" value={s.model} onChange={e=>edit({model:e.target.value})}/><datalist id="models">{models.map(m=><option key={m}>{m}</option>)}</datalist><button onClick={()=>check(true)}>Load models</button></div></label>
 <small>Your key stays in this browser and goes only to the endpoint above.{s.provider==='OpenAI'&&<> The OpenAI preset uses the <b>gpt-6.3-astra</b> model. Paste your OpenAI API key above.</>} Making cards sends note chunks. Marking sends the card, its note and your answer.</small><div className="actions"><button className="primary" onClick={()=>check(false)}>Test connection</button><span role="status">{message}</span></div></fieldset></section>
 <section><h2>Daily goal</h2><label>Cards per day<input type="number" min="1" key={s.dailyGoal===0?'empty':'goal'} defaultValue={s.dailyGoal} onChange={e=>{if(e.target.validity.valid&&e.target.value)edit({dailyGoal:e.target.valueAsNumber})}} onBlur={e=>e.target.value=String(s.dailyGoal)}/></label></section>
 <section><h2>Study data</h2><p>Back up your subjects, sources, cards and attempts. Settings and keys are not included.</p><div className="actions"><button onClick={download}>Export all data</button><label className="button">Import<input className="sr-only" type="file" accept=".json" onChange={e=>{const f=e.target.files?.[0];if(f)restore(f);e.target.value=''}}/></label></div>{backup}</section></>
}
