import {NodeIO} from '@gltf-transform/core'
import {EXTTextureWebP,KHRMeshQuantization,EXTMeshoptCompression} from '@gltf-transform/extensions'
import {cloneDocument,simplifyPrimitive,prune,reorder} from '@gltf-transform/functions'
import {MeshoptEncoder, MeshoptDecoder, MeshoptSimplifier} from 'meshoptimizer'
import sharp from 'sharp'
import {gzipSync} from 'node:zlib'
import fs from 'node:fs'
await Promise.all([MeshoptEncoder.ready,MeshoptDecoder.ready,MeshoptSimplifier.ready])
const io=new NodeIO().registerExtensions([EXTTextureWebP,KHRMeshQuantization,EXTMeshoptCompression]).registerDependencies({'meshopt.decoder':MeshoptDecoder,'meshopt.encoder':MeshoptEncoder})
const v2='./optimized/'
fs.mkdirSync(v2+'models',{recursive:true})
const doc=await io.read('./sources/models/room33.glb')
const root=doc.getRoot()
for(const node of root.listNodes()){
 const name=node.getName(),m=node.getMesh()
 if(!m)continue
 if(['卡皮巴拉','武士兔'].includes(name)){node.setMesh(null);continue}
 const heavy=/HeadphoneMount|薄荷黄格.*棉被|丝瓜络.*浮丝/.test(name)
 const staticItem=/青铜|学校|百洁布|岩桌|岩台|草甸|草坪|垃圾桶|人形装甲|格斯小猫|纸盒|丝瓜络|Headphones|小鬼|空心风铃|白鞋|钥匙挂架/.test(name)
 if(!heavy&&!staticItem)continue
 let before=0,after=0
 for(const p of m.listPrimitives()){
  if(!p.getIndices())continue
  const n=p.getIndices().getCount()
  before+=n
  if(n>2500)simplifyPrimitive(p,{simplifier:{simplify:(idx,pos,stride,count,error)=>MeshoptSimplifier.simplify(idx,pos,stride,count,error,["Permissive"])},ratio:heavy?.17:.49,error:/HeadphoneMount/.test(name)?.006:heavy?.002:.002})
  after+=p.getIndices().getCount()
 }
 console.log(name,before/3,after/3)
}
await doc.transform(prune({keepLeaves:true,keepAttributes:true,keepExtras:true}),reorder({encoder:MeshoptEncoder,target:'size',cleanup:false}),prune({keepLeaves:true,keepAttributes:true,keepExtras:true}))
for(const a of root.listAccessors()){
 const arr=a.getArray()
 if(!(arr instanceof Float32Array))continue
 const precision=a.getType()==='VEC2'?8192:16384
 for(let j=0;j<arr.length;j++)arr[j]=Math.round(arr[j]*precision)/precision
}
doc.createExtension(EXTTextureWebP).setRequired(true)
for(const tex of root.listTextures()){
 const img=tex.getImage()
 if(!img)continue
 const m=await sharp(img).metadata()
 if(Math.max(m.width,m.height)<128)continue
 const limit=/书|脊|封|镜|墙|海报|画/.test(tex.getName())?1536:1024
 const data=sharp(img).resize(limit,limit,{fit:'inside',withoutEnlargement:true})
 const out=await data.webp({quality:83,alphaQuality:95}).toBuffer()
 if(out.length<img.length)tex.setImage(out).setMimeType('image/webp')
}

doc.createExtension(KHRMeshQuantization).setRequired(true)
for(const mesh of root.listMeshes())for(const p of mesh.listPrimitives()){
 const a=p.getAttribute('NORMAL')
 if(a?.getArray() instanceof Float32Array)a.setArray(Int8Array.from(a.getArray(),x=>Math.round(Math.max(-1,Math.min(1,x))*127))).setNormalized(true)
}
const decor=cloneDocument(doc)
const extra=/^(HeadphoneMount|人形装甲|学校|岩台花草|草甸|丝瓜络.*浮丝|收藏.*小草坪|格斯小猫|拳雕|青铜|铜手|空心风铃|收藏.*白鞋|03 揉皱纸|地板缝|墙根|床尾.*草穗|床侧.*草穗|纸盒.*音箱|百洁布.*芝花)/
for(const item of [doc,decor]){
 const scene=item.getRoot().listScenes()[0]
 for(const node of scene.listChildren()){
   if(extra.test(node.getName())===(item===doc))node.dispose()
 }
 await item.transform(prune({keepLeaves:true,keepAttributes:true,keepExtras:true}))
 item.createExtension(EXTMeshoptCompression).setRequired(true)
 const path=v2+'models/'+(item===doc?'room33':'decor')+'.glb'
 await io.write(path,item)
 const check=(await io.read(path)).getRoot()
 console.log(fs.statSync(path).size,check.listNodes().length,check.listMeshes().reduce((sum,m)=>sum+m.listPrimitives().reduce((s,p)=>s+p.getIndices().getCount()/3,0),0))
}

for(const name of ['room33','decor','potato','dragon']){
 const file=(['room33','decor'].includes(name)?v2:'./sources/')+'models/'+name+'.glb'
 const data=gzipSync(fs.readFileSync(file),{level:9})
 console.log(name,data.length)
 fs.writeFileSync('../public/models/'+name+'.bin',data)
}

