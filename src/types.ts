export interface Subject {id:string; name:string; color:string}
export interface Chunk {id:string; sourceId:string; text:string}
export interface Source {id:string; subjectId:string; title:string; createdAt:number; chunks:Chunk[]}
export interface Card {id:string; subjectId:string; front:string; back:string; topic:string; chunkId:string; ease:number; intervalDays:number; dueAt:number; lapses:number; reviews:number}
export interface Grade {score:number; right:string[]; missing:string[]; modelAnswer:string; easier:string}
export interface Attempt {id:string; cardId:string; answer:string; score:number; time:number; grade?:Grade; warning?:string}
export interface Settings {provider:'Ollama'|'LM Studio'|'OpenAI'|'BYOK'; baseUrl:string; model:string; apiKey:string; dailyGoal:number}
export interface Data {subjects:Subject[]; sources:Source[]; cards:Card[]; attempts:Attempt[]}
