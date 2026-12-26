const vm=require('node:vm'),fs=require('node:fs'),assert=require('node:assert/strict')
;(async()=>{
 const lines=[],stacks=[]
 class Widget{
 addStack(){const box=new Widget();stacks.push(box);return box} centerAlignContent(){} setPadding(...args){this.insets=args} addSpacer(){} addText(t){lines.push(t);return {}}
 }
 let phase=0
 const env={
  FileManager:{local:()=>({documentsDirectory(){return ''},joinPath(){return ''},fileExists(){return false}})},
  Rect:class{},Point:class{},Size:class{},Path:class{move(){} addLine(){} closeSubpath(){}},
  DrawContext:class{setFillColor(){} fillRect(){} fillEllipse(){} addPath(){} fillPath(){} getImage(){return true}},
  config:{runsInWidget:true,widgetFamily:'medium'},Keychain:{contains:()=>true,get:()=>'fixture'},
  ListWidget:Widget,LinearGradient:class{},Color:class{static white(){}},Font:{systemFont(){},boldSystemFont(){}},
  Script:{name(){return "SoftHour"},setWidget(w){assert.ok(w.backgroundImage);assert.ok(w.refreshAfterDate>Date.now())},complete(){}},
  Request:class{async loadJSON(){return {tasks:[['Read',false]],events:[['23:59','Plan']],water:[4,8],done:3,total:7,theme:phase}}}
 }
 for(phase=0;phase<6;phase++)await vm.runInNewContext('(async()=>{'+fs.readFileSync('SoftHour.js','utf8')+'})()',env)
 assert.ok(lines.includes('○  Read')&&lines.some(x=>x.includes('4/8')))
 assert.ok(lines.includes('↻ Refresh')&&lines.some(x=>x.includes('Updated ')))
 const live='https://softhour-planner-beryl.vercel.app/?widget=1'
 assert.ok(stacks.some(box=>box.url===live&&box.insets.join(',')==='12,20,12,20'))
 env.config.widgetFamily='small'
 env.Script.setWidget=w=>assert.equal(w.url,live)
 await vm.runInNewContext('(async()=>{'+fs.readFileSync('SoftHour.js','utf8')+'})()',env)
 assert.ok(stacks.some(box=>box.url===live&&box.insets.join(',')==='12,13,12,13'))
 const hooks={},cache=new Map()
 const context={self:{addEventListener:(k,f)=>hooks[k]=f,skipWaiting(){}},location:{origin:'https://fixture.test'},URL,Request:class{constructor(url){this.url=url}},
 caches:{open:async()=>({addAll:rs=>rs.forEach(r=>cache.set(r.url,r.url)),match:k=>cache.get(k)})},fetch:async()=>{throw Error('offline')}}
 vm.runInNewContext(fs.readFileSync('sw.js','utf8'),context)
 let pending
 hooks.install({waitUntil:p=>pending=p});await pending
 function request(url,method='GET'){let v;hooks.fetch({request:{url,method},respondWith:p=>v=p});return v}
 assert.equal(await request('https://fixture.test/?widget=1'),'/')
 assert.equal(await request('https://fixture.test/supabase.js'),'/supabase.js')
 assert.equal(request('https://example.test/'),undefined)
 assert.equal(request('https://fixture.test/','POST'),undefined)
 console.log('PASS: Scriptable mock, offline shell and network exclusions')
})().catch(e=>{console.error(e);process.exitCode=1})
