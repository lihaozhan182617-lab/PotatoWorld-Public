// Windows, Node 24, Chrome. Run from site root. Optional path to a previous build.
import {preview} from 'vite';
import {chromium} from 'playwright-core';
import {execFileSync} from 'node:child_process';
const server=await preview({configFile:false,build:{outDir:process.argv[2]||'dist'},preview:{host:'127.0.0.1',port:4225,strictPort:true}});
let browser;
try{
 browser=await chromium.launch({channel:'chrome',args:['--enable-gpu','--no-proxy-server']});
 const cdp=await browser.newBrowserCDPSession();
 const p=await browser.newPage({viewport:{width:1440,height:900}});
 const sample=async label=>{
   const processes=await cdp.send('SystemInfo.getProcessInfo');
   const gpu=processes.processInfo.find(o=>o.type==='GPU');
   if(!gpu||!Number.isInteger(gpu.id))throw Error('No GPU PID');
   const code="Get-CimInstance Win32_PerfFormattedData_GPUPerformanceCounters_GPUProcessMemory -Filter \"Name LIKE 'pid_"+gpu.id+"[_]%'\" | Select-Object Name,DedicatedUsage,SharedUsage | ConvertTo-Json -Compress";
   console.log(label,gpu.id,execFileSync('powershell.exe',['-NoProfile','-NonInteractive','-Command',code],{windowsHide:true,encoding:'utf8'}).trim());
 };
 await p.waitForTimeout(1400);
 await sample('blank');
 await p.goto('http://127.0.0.1:4225/room.html?qa');
 await p.waitForFunction(()=>window.bookQA?.renderer.domElement.dataset.decor==='ready');
 await p.waitForTimeout(1900);
 console.log(await p.evaluate(()=>{
   const {renderer:r}=bookQA,gl=r.getContext(),debug=gl.getExtension('WEBGL_debug_renderer_info');
   return {renderer:debug&&gl.getParameter(debug.UNMASKED_RENDERER_WEBGL),calls:r.info.render.calls,triangles:r.info.render.triangles,quality:document.querySelector('#quality option')?.textContent};
 }));
 await sample('room');
 await p.click('#menuKey');await p.click('[data-view=mirror]');await p.waitForTimeout(2300);
 await sample('mirror');
}finally{await browser?.close();await server.close()}

