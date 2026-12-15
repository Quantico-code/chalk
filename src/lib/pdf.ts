import {getDocument,GlobalWorkerOptions} from 'pdfjs-dist'
import worker from 'pdfjs-dist/build/pdf.worker.min.mjs?url'
GlobalWorkerOptions.workerSrc=worker
export async function pdfText(file:File){
 const pdf=await getDocument({data:await file.arrayBuffer(),isEvalSupported:false}).promise
 try{
  const pages:string[]=[]
  for(let i=1;i<=pdf.numPages;i++){
   const page=await pdf.getPage(i),text=await page.getTextContent()
   pages.push(text.items.map(t=>'str' in t?t.str:'').join(' '));page.cleanup()
  }
  return pages.join('\n')
 }finally{await pdf.destroy()}
}
