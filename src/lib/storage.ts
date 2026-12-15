import type {Data} from '../types'
type Store=keyof Data
export const stores:Store[]=['subjects','sources','cards','attempts']
const database=new Promise<IDBDatabase>((resolve,reject)=>{
 const open=indexedDB.open('chalk',1)
 open.onupgradeneeded=()=>stores.forEach(k=>open.result.createObjectStore(k,{keyPath:'id'}))
 open.onsuccess=()=>resolve(open.result);open.onerror=()=>reject(open.error)
})
export async function getAll<T>(store:Store):Promise<T[]>{
 const db=await database
 return new Promise((resolve,reject)=>{const r=db.transaction(store).objectStore(store).getAll();r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error)})
}
async function write(fn:(tx:IDBTransaction)=>void){
 const db=await database
 return new Promise<void>((resolve,reject)=>{
  const tx=db.transaction(stores,'readwrite');tx.oncomplete=()=>resolve();tx.onabort=()=>reject(tx.error);try{fn(tx)}catch(e){tx.abort();reject(e)}
 })
}
export function put<T>(store:Store,value:T){return write(tx=>tx.objectStore(store).put(value))}
function remove(store:Store,id:string){return write(tx=>tx.objectStore(store).delete(id))}
export {remove as delete}
export function save(data:Partial<Data>,replace=false){return write(tx=>{
 for(const k of stores){const store=tx.objectStore(k);if(replace)store.clear();data[k]?.forEach(row=>store.put(row))}
})}
export async function load():Promise<Data>{return Object.fromEntries(await Promise.all(stores.map(async k=>[k,await getAll(k)]))) as Data}
export function readBackup(text:string):Data{
 const d=JSON.parse(text)
 const strings=(v:any,keys:string)=>keys.split(' ').every(k=>typeof v?.[k]==='string')
 if(!stores.every(k=>Array.isArray(d?.[k])&&d[k].every((v:any)=>strings(v,'id')&&v.id)&&new Set(d[k].map((v:any)=>v.id)).size===d[k].length)
 ||!d.subjects.every((s:any)=>strings(s,'name color'))
 ||!d.sources.every((s:any)=>strings(s,'subjectId title')&&Number.isFinite(s.createdAt)&&Array.isArray(s.chunks)&&s.chunks.every((c:any)=>strings(c,'id text sourceId')))
 ||!d.cards.every((c:any)=>strings(c,'subjectId topic front back chunkId')&&['ease','intervalDays','dueAt','lapses','reviews'].every(k=>Number.isFinite(c[k])))
 ||!d.attempts.every((a:any)=>strings(a,'cardId answer')&&Number.isFinite(a.time)&&Number.isFinite(a.score)&&(!a.warning||typeof a.warning==='string')))throw Error('Invalid Chalk file.')
 return d
}
