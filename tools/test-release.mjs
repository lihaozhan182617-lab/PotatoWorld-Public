import {preview} from 'vite'
import {spawn} from 'node:child_process'
import {mkdirSync} from 'node:fs'
mkdirSync('qa',{recursive:true})
const tests=process.argv.slice(2)
const prefix=tests[0]==='--pages' ? '/PotatoWorld-Public' : ''
if(prefix)tests.shift()
const server=await preview({configFile:false,base:prefix+'/',appType:'mpa',preview:{host:'127.0.0.1',port:Number(process.env.TEST_PORT||4221),strictPort:true}})
try{
 for(const name of tests){
   if(!/^[a-z0-9-]+$/.test(name))throw Error('Unknown test')
   console.log('RUN',name)
   const job=spawn(process.execPath,['tools/'+name+'.cjs',String(server.httpServer.address().port)+prefix],{stdio:'inherit'})
   const code=await new Promise(done=>job.once('exit',done))
   console.log('RESULT',name,code)
   if(code!==0)process.exitCode=1
 }
}finally{await server.close()}

