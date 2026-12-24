// Node 24 / Windows. Independent local preview.
import {preview} from 'vite'
import {readFile,stat} from 'node:fs/promises'
import {spawn} from 'node:child_process'
const port=4208
const url='http://127.0.0.1:4208/'
const local=await readFile('dist/index.html','utf8')
const existing=await fetch(url,{redirect:'error',signal:AbortSignal.timeout(1800)}).catch(()=>null)
if(existing){
 const model=await fetch(url+'models/room33.bin',{method:'HEAD',redirect:'error'})
 if(!existing.ok||await existing.text()!==local||Number(model.headers.get('content-length'))!==(await stat('dist/models/room33.bin')).size){
   throw Error('4208 端口已被其他版本占用。请先关闭该预览服务，再重新启动。')
 }
}else{
 await preview({configFile:false,preview:{host:'127.0.0.1',port,strictPort:true,open:false}})
 console.log('预览期间请保留本窗口，按 Ctrl+C 停止。')
}
console.log(url)
if(!process.argv.includes('--no-open'))spawn('explorer.exe',[url],{windowsHide:true,stdio:'ignore'}).unref()
