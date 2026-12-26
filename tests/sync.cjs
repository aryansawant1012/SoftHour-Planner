// Run with node tests/sync.cjs. No external services or credentials required.
const fs=require('node:fs'), vm=require('node:vm'), assert=require('node:assert/strict')
const html=fs.readFileSync('index.html','utf8').replaceAll('\r','')
const source=html.split('<script>')[1].split('</script>')[0].replace('\nconnectAuth()','\n// started by the harness')
let cloud=null,down=false
const session={user:{id:'fixture'}}
function query(data){
 let match=true
 return {select(){return this},eq(k,v){if(k==='revision'&&cloud?.revision!==v)match=false;return this},
 maybeSingle(){
  if(down)throw Error('offline')
  if(!match)return {data:null}
  if(data)cloud=structuredClone(data)
  return {data:structuredClone(cloud)}
 },single(){return this.maybeSingle()}}
}
async function device(storage={},signed=true,widget=false){
 const elements={},events={},timers=new Map()
 let changed,trigger,focused=false,num=0
 const api={
  auth:{resetPasswordForEmail:async(email,opts)=>{storage.redirect=opts.redirectTo;return {error:null}},signInWithOtp:async()=>({error:{status:429,code:'over_email_send_rate_limit'}}),signInWithPassword:async({password})=>password==='test-fixture-only'?{data:{session}}:{error:Error('invalid')},getSession:async()=>({data:{session:signed?session:null}}),onAuthStateChange(fn){changed=fn}},
  from(){return {select:()=>query(),insert:row=>query({...row,revision:1}),update:row=>query(row)}},
  channel:()=>({on(k,f,fn){trigger=fn;return this},subscribe(){}})
 }
 const el=id=>elements[id]??={style:{},classList:{add(){},remove(){},contains(){return false}}}
 const context=vm.createContext({
  document:{getElementById:el,querySelectorAll:()=>[],querySelector:()=>focused?{}:null,addEventListener:(k,f)=>events[k]=f},
  window:{supabase:{createClient:()=>api},addEventListener:(k,f)=>events[k]=f},
  location:{search:widget?'?widget=1':'',origin:"https://example.invalid"},navigator:{onLine:!down},localStorage:storage,sessionStorage:{getItem(k){return this[k]},setItem(k,v){this[k]=v},removeItem(k){delete this[k]}},structuredClone,crypto:require('node:crypto').webcrypto,
  setTimeout(fn){timers.set(++num,fn);return num},clearTimeout:id=>timers.delete(id),setInterval(){},clearInterval(){}
 })
 const run=text=>vm.runInContext(text,context)
 const drain=async()=>{const batch=[...timers.values()];timers.clear();for(let f of batch)await f();await new Promise(r=>setImmediate(r))}
 run(source)
 if(widget)run('document.documentElement={classList:{add(){},toggle(){}},dataset:{}}');await run('connectAuth()')
 return {run,drain,events,focus(v){focused=v},login:()=>changed('SIGNED_IN',session),live:()=>trigger()}
}
;(async()=>{
 const rec={}
 const setup=await device(rec,false)
 setup.run("$('loginEmail').focus=()=>{};$('createPassword').onclick();$('loginEmail').value='example@example.invalid'")
 await setup.run("$('signForm').onsubmit({preventDefault(){}})")
 assert.equal(rec.redirect,'https://example.invalid/?set-password=1')
 assert.match(setup.run("$('gateMsg').textContent"),/password setup link/)
 console.log('PASS: password setup link request')
 assert.equal(setup.run("$('remember').checked"),true)
 setup.run("setLoginPreference(false);loginStore.setItem('testOnly','temporary')")
 assert.equal(rec.testOnly,undefined)
 assert.equal(setup.run("loginStore.getItem('testOnly')"),'temporary')
 assert.equal((await device(rec,false)).run("$('remember').checked"),false)
 console.log('PASS: temporary login stays in session storage')
 assert.match(setup.run('widgetStatusMessage({profile:owner,current:false,fetched:Date.now(),day:today()})'),/Waiting for iOS/)
 assert.match(setup.run('widgetStatusMessage({profile:owner,current:true,fetched:Date.now(),day:today()})'),/Latest save served/)
 const cache={}
 const limited=await device(cache,false)
 limited.run("$('usePassword').onclick();$('loginEmail').value='test@example.invalid'")
 await limited.run("$('signForm').onsubmit({preventDefault(){}})")
 assert.match(limited.run("$('gateMsg').textContent"),/No email was sent/)
 assert.equal(limited.run("$('loginSubmit').disabled"),true)
 const reloaded=await device(cache,false)
 reloaded.run("$('usePassword').onclick()")
 assert.equal(reloaded.run("$('loginSubmit').disabled"),true)
 reloaded.run("$('usePassword').onclick()")
 assert.equal(reloaded.run("$('loginSubmit').disabled"),false)
 const byPassword=await device({},false)
 byPassword.run("$('loginEmail').value='test@example.invalid';$('loginPassword').value='bad'")
 await byPassword.run("$('signForm').onsubmit({preventDefault(){}})")
 assert.equal(byPassword.run('loaded'),false)
 byPassword.run("$('loginPassword').value='test-fixture-only'")
 await byPassword.run("$('signForm').onsubmit({preventDefault(){}})")
 assert.equal(byPassword.run('loaded'),true)
 assert.equal(byPassword.run("$('loginPassword').value"),'')
 const first=await device({},false)
 assert.equal(first.run("watchReading(new Date(2026,1,1,0,5,9),false).time"),'12:05:09 AM')
 assert.equal(first.run("watchReading(new Date(2026,1,1,12),false).time"),'12:00:00 PM')
 assert.equal(first.run("watchReading(new Date(2026,1,1,21,30),true).time"),'21:30:00')
 assert.equal(first.run("watchReading(new Date(2026,1,1,21,30),true).Hour"),285)
 assert.equal(first.run('loaded'),false)
 first.login();await first.drain()
 assert.equal(first.run('loaded'),true,'original tab should open after sign-in in another tab')
 const storage={removeItem(k){delete this[k]}}
 let second=await device(storage)
 first.run("d.note='alpha';save()");await first.drain()
 second.focus(true);await second.live()
 assert.notEqual(second.run('d.note'),'alpha')
 second.focus(false);second.events.focusout();await second.drain()
 assert.equal(second.run('d.note'),'alpha','focus release refreshes a deferred update')
 first.run("d.note='beta';save()");second.run("d.energy=23;save()")
 await first.drain();await second.drain();await first.live()
 assert.equal(first.run('d.energy'),23);assert.equal(second.run('d.note'),'beta')
 down=true;second.run("d.note='offline';save()");await second.drain()
 assert.equal(second.run('dirty'),true)
 const cold=await device(storage)
 assert.equal(cold.run('loaded'),true)
 assert.equal(cold.run('d.note'),'offline')
 console.log('PASS: reopen offline with pending edits')
 down=false;second=await device(storage);await second.drain();await first.live()
 assert.equal(first.run('d.note'),'offline','pending edit survives client restart')
 first.run("d.note='one';save()");second.run("d.note='two';save()")
 await first.drain();await second.drain()
 assert.equal(cloud.content.profiles.length,2)
 assert.deepEqual(cloud.content.profiles.map(p=>Object.values(p.data.days)[0].note).sort(),['one','two'])
 first.run("setCounter(0);db.focusTimer.start-=3100;toggleFocus()")
 assert.equal(first.run("db.focusTimer.start"),null)
 await first.drain();await second.live()
 assert.ok(second.run('counterAt(db.focusTimer).elapsed')>=3000)
 second.run("toggleFocus();db.focusTimer.start-=2100;logFocus()")
 await second.drain();await first.live()
 assert.ok(first.run('focusSeconds(d)')>=5)
 first.run("$('minutes').value=1;setCounter(1);db.focusTimer.start-=65000")
 assert.equal(first.run("counterAt(db.focusTimer).complete"),true)
 assert.equal(first.run("counterAt(db.focusTimer).display"),0)
 first.run("logFocus();logFocus()")
 assert.equal(first.run("Object.keys(d.focusSessions).length"),2)
 await first.drain()
 console.log("PASS: shared stopwatch, pause, resume, countdown limit and saved history")
 first.run("$('views').showModal=()=>{};$('views').close=()=>{};chooseView()")
 assert.match(first.run("$('views').innerHTML"),/Alpine lake/)
 for(const name of ['lake','garden','reef']){
  first.run("changeView('"+name+"');progressPanel()")
  assert.equal(first.run("sceneName()"),name)
  const markup=first.run("$('app').innerHTML")
  for(const part of ({garden:['aerostat','pollen','stalk','wing'],lake:['curtain','glint','lily','boat'],reef:['medusa','colony','air']})[name])assert.ok(markup.includes(part),part)
  assert.ok(!markup.includes('NaN'))
  assert.ok(first.run("habitArt(sceneName(),1,1)!==habitArt(sceneName(),1,0)"))
  assert.match(first.run("$('views').innerHTML"),/Daily experience/)
  assert.ok(first.run("$('app').innerHTML.includes('class=tumbler')"))
  await first.drain()
  const fresh=await device()
  assert.equal(fresh.run("sceneName()"),name)
 }
 assert.ok(first.run("$('app').innerHTML.includes('class=medusa')"))
 console.log('PASS: scene picker, progress, glass and synced scenery')
 const mini=await device({},true,true)
 mini.run("render()")
 assert.match(mini.run("$('app').innerHTML"),/priorities/)
 mini.run("d.tasks=[['Test priority',false]];d.events=[['23:59','Last event']];render()")
 assert.match(mini.run("$('nextEvent').textContent"),/Last event/)
 const action=mini.run("$('app').innerHTML").split('class=miniTask')[1].split('onclick="')[1].split('"')[0]
 mini.run(action)
 assert.equal(mini.run("d.tasks[0][1]"),true)
 assert.equal(mini.run("$('app').innerHTML").includes('aria-pressed="true"'),true)
 mini.run('toggleWatch()')
 assert.match(mini.run("$('watchTime').textContent"),/^[0-9]{2}:[0-9]{2}$/)
 mini.run('toggleWatch()')
 assert.match(mini.run("$('watchTime').textContent"),/ (AM|PM)$/)
 mini.run("addWater(0)")
 await mini.drain()
 assert.ok(mini.run('d.v[0]')>=1)
 const reopened=await device({},true,true)
 assert.equal(reopened.run('d.tasks[0][1]'),true)
 assert.equal(reopened.run('d.v[0]'),mini.run('d.v[0]'))
 console.log('PASS: widget clock, event, priority and water across simulated restart')
 const legacy=await device({gardenData:JSON.stringify({name:'Legacy',h:[{n:'Read',g:1,u:'',c:0}],days:{'2025-01-01':{note:'kept'}},books:[]})})
 await legacy.drain()
 assert.equal(cloud.content.profiles.length,3)
 assert.equal(cloud.content.profiles[2].data.days['2025-01-01'].note,'kept')
 console.log('PASS: auth event, automatic save, live refresh, deferred edit, merge, retry, conflict copy and migration')
})().catch(error=>{console.error(error);process.exitCode=1})

