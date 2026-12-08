const {spawn,spawnSync}=require('node:child_process');
const fs=require('node:fs');
const path=require('node:path');
const root=path.resolve(__dirname,'..');
const dirs=['backend/scan-history-service','backend/link-check-service','backend/analysis-service','backend/ai-agent-service','gateway','frontend'];
const npm=process.platform==='win32'?'npm.cmd':'npm';
if(process.argv[2]==='install'){
 for(const dir of dirs){
  const cwd=path.join(root,dir);
  const envFile=path.join(cwd,'.env');const exampleFile=path.join(cwd,'.env.example');if(fs.existsSync(exampleFile)&&(!fs.existsSync(envFile)||fs.statSync(envFile).size===0))fs.copyFileSync(exampleFile,envFile);
  const r=spawnSync(npm,['install','--no-audit','--no-fund'],{cwd,stdio:'inherit'});if(r.status!==0)process.exit(r.status||1);
 }
}else if(process.argv[2]==='start'){
 const children=[];let stopping=false;
 function stop(code){if(stopping)return;stopping=true;for(const c of children)c.kill('SIGTERM');process.exitCode=code;}
 for(const dir of dirs){const cwd=path.join(root,dir);const args=dir==='frontend'?['node_modules/vite/bin/vite.js','--host','127.0.0.1','--strictPort']:['server.js'];const c=spawn(process.execPath,args,{cwd,stdio:'inherit'});children.push(c);c.on('error',()=>stop(1));c.on('exit',code=>{if(!stopping)stop(code||1);});}
 process.on('SIGINT',()=>stop(0));process.on('SIGTERM',()=>stop(0));
}else process.exitCode=1;
