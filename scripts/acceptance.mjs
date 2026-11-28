import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createInterface } from 'node:readline';

const backend=fileURLToPath(new URL('../backend/',import.meta.url));
const tmp=await mkdtemp(join(tmpdir(),'gathersignal-qa-'));
const child=spawn(process.execPath,['dist/main.js'],{cwd:backend,env:{...process.env,PORT:'0',GS_DB_PATH:join(tmp,'qa.sqlite'),NODE_ENV:'test', GS_DEMO_LOGIN:'on'},stdio:['ignore','pipe','inherit']});
const exit=once(child,'exit');
const output=createInterface({input:child.stdout});
async function startup() {
  for await(const line of output){
    const match=line.match(/GatherSignal API on (http:\/\/127\.0\.0\.1:\d+\/api)/);
    if(match)return match[1];
  }
  throw Error('API exited before startup');
}
try {
  const watchdog=setTimeout(()=>child.kill(),20000);
  let url;
  try {url=await startup()} finally {clearTimeout(watchdog)}
  let cookie='';
  async function call(path,body,status=200){
    const res=await fetch(url+path,{method:body===undefined?'GET':'POST',headers:{'Content-Type':'application/json',Cookie:cookie},body:JSON.stringify(body)});
    if(res.headers.has('set-cookie'))cookie=res.headers.get('set-cookie').split(';')[0];
    assert.equal(res.status,status,path);
    return res.json();
  }
  const login=persona=>call('/auth/demo',{persona});
  const heat=(s,id)=>s.events.find(e=>e.id===id).heat;
  await call('/admin/grant',{personId:'builder'},401);
  await login('admin');
  await call('/admin/grant',{personId:'builder'});
  await login('host');
  const csv=await call('/events/a/samples');
  for(const [phase,expected] of [['initial',2],['builder',57],['checkin',57],['checkin',57]]){
    const preview=await call('/events/a/preview',{csv:csv[phase]});
    assert.equal(preview.projectedHeat,expected);
    const result=await call('/events/a/import',{csv:csv[phase]});
    assert.equal(heat(result.state,'a'),expected);
    console.log('PASS A '+phase+' heat '+expected);
  }
  const builder=await login('builder');
  assert.equal(builder.currentUser.score,55.1);
  assert.equal(heat(await call('/events/b/register',{}),'b'),55.1);
  assert.equal(heat(await call('/events/b/register',{}),'b'),55.1);
  assert.equal(heat(await call('/events/b/cancel',{}),'b'),0);
  assert.equal(heat(await call('/state'),'a'),57);
  assert.equal((await call('/state')).currentUser.score,55.1);
  console.log('PASS B joins with frozen 55.1, duplicate stays 55.1, cancel returns heat to 0 while A stays 57.');
} finally {
  output.close(); child.kill(); await exit;
  await rm(tmp,{recursive:true,force:true});
}
