const vm=require('node:vm'),fs=require('node:fs'),assert=require('node:assert/strict')
;(async()=>{
 const lines=[],stacks=[],buttons=[]
 class Widget{
 addRefreshButton(title){buttons.push({title,box:this})} addStack(){const box=new Widget();stacks.push(box);return box} centerAlignContent(){} setPadding(...args){this.insets=args} addSpacer(){} addText(t){lines.push(t);return {}}
 }
 let phase=0,scene="reef",pens=[]
 const env={Device:{systemVersion:()=>"17.0"},
  FileManager:{local:()=>({documentsDirectory(){return ''},joinPath(){return ''},fileExists(){return false}})},
  Rect:class{},Point:class{},Size:class{},Path:class{move(){} addLine(){} closeSubpath(){}},
  DrawContext:class{setFillColor(){} fillRect(){} fillEllipse(){} addPath(){} fillPath(){} getImage(){return true}},
  config:{runsInWidget:true,widgetFamily:'medium'},Keychain:{contains:()=>true,get:()=>'fixture'},
  ListWidget:Widget,LinearGradient:class{},Color:class{constructor(h){pens.push(h)} static white(){}},Font:{systemFont(){},boldSystemFont(){}},
  Script:{name(){return "SoftHour"},setWidget(w){assert.ok(w.backgroundImage);assert.ok(w.refreshAfterDate>Date.now())},complete(){}},
  Request:class{async loadJSON(){return {tasks:[['Read',false]],events:[['23:59','Plan']],water:[4,8],done:3,total:7,scenery:scene,theme:phase}}}
 }
 for(phase=0;phase<6;phase++)await vm.runInNewContext('(async()=>{'+fs.readFileSync('SoftHour.js','utf8')+'})()',env)
 assert.ok(lines.includes('○  Read')&&lines.some(x=>x.includes('4/8')))
 assert.ok(lines.some(x=>x.includes('Updated ')))
 assert.equal(buttons.length,6)
 const render=()=>vm.runInNewContext('(async()=>{'+fs.readFileSync('SoftHour.js','utf8')+'})()',env)
 for(const family of ['small','medium']){
  env.config.widgetFamily=family
  for(scene of ['garden','reef','lake']){
   for(phase=0;phase<6;phase++){
    pens=[]
    await render()
    assert.ok(pens.includes({garden:'ed8cb7',reef:'aeaffc',lake:'ffad8a'}[scene]),family+' '+scene+' '+phase)
   }
  }
 }
 console.log('PASS: 36 combinations of synced scenery, size and time of day')
 env.config.widgetFamily='small'
 env.Request=class{async loadJSON(){return {tasks:[],events:[],water:[5,8],done:3,total:7,theme:0}}}
 await render()
 assert.ok(lines.some(x=>x.includes('5/8')))
 assert.equal(buttons.length,43)
 assert.ok(buttons.every(b=>b.title==='↻ Refresh'&&!b.box.url))
 delete Widget.prototype.addRefreshButton
 await render()
 assert.ok(lines.includes('Update Scriptable'))
 env.Device.systemVersion=()=>'16.5'
 await render()
 assert.ok(lines.includes('Requires iOS 17'))
 console.log('PASS: in-place refresh registration, changed water data and unsupported versions')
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
