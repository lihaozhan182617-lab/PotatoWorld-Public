import {readFile,writeFile,copyFile} from 'node:fs/promises'
import {transformWithEsbuild} from 'vite'
import {REVISION} from 'three'
const pkg=JSON.parse(await readFile('package.json','utf8'))
if(pkg.dependencies.three!=='0.'+REVISION+'.0')throw Error('Three.js version mismatch')
const vendor='public/school/vendor/'
for(const name of ['three.core','three.module']){
 const path='node_modules/three/build/'+name+'.js'
 const source=(await readFile(path,'utf8')).replaceAll('./three.core.js','./three.core.min.js')
 const {code}=await transformWithEsbuild(source,path,{minify:true,target:'es2022',legalComments:'inline'})
 await writeFile(vendor+name+'.min.js',code)
}
await copyFile('node_modules/three/LICENSE',vendor+'LICENSE')
for(const ext of ['js','wasm']){
 const file='basis_transcoder.'+ext
 await copyFile('node_modules/three/examples/jsm/libs/basis/'+file,'public/basis/'+file)
}
console.log('School WebGL modules and Basis transcoder synced to r'+REVISION)
