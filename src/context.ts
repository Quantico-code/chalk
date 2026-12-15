import {createContext,useContext} from 'react'
import type {Data,Settings} from './types'
export const app=createContext<{
 data:Data;settings:Settings;configure:(s:Settings)=>void;update:(data:Partial<Data>,replace?:boolean)=>Promise<void>;library:(id?:string,add?:boolean)=>void;start:(id?:string)=>void;home:()=>void
}>(null!)
export const useApp=()=>useContext(app)
export const uid=()=>crypto.randomUUID()
export const day=(time:number)=>new Date(time).toDateString()
export const dateBack=(n:number)=>{const d=new Date();d.setDate(d.getDate()-n);return d}
