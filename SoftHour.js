// SoftHour for Scriptable. Run once in the app to pair.
async function main(){
const key='SoftHour.widget.v1',home='https://softhour-planner-beryl.vercel.app/'
if(!config.runsInWidget){
 const a=new Alert()
 a.title='Connect SoftHour'
 a.message='Paste the private widget key from Profiles → Widgets. Leave blank to keep your current key.'
 a.addSecureTextField('Widget key')
 a.addAction('Continue')
 a.addCancelAction('Cancel')
 if(await a.presentAlert()<0)return
 const value=a.textFieldValue(0).trim()
 if(value)Keychain.set(key,value)
}
const now=new Date(),hour=now.getHours(),pad=x=>String(x).padStart(2,'0')
const day=[now.getFullYear(),pad(now.getMonth()+1),pad(now.getDate())].join('-')
let data=null,warning='Run SoftHour in Scriptable to pair'
if(Keychain.contains(key)){
 try{
 const r=new Request('https://jriumqjgamhlbxlorzdb.supabase.co/rest/v1/rpc/widget_today')
 r.method='POST'
 r.headers={'Content-Type':'application/json',apikey:'sb_publishable_aGSkYunhU2dewXntCrJlOw_0iQgFb5j'}
 r.body=JSON.stringify({link:Keychain.get(key),local_day:day})
 r.timeoutInterval=10
 const result=await r.loadJSON()
 if(result&&Array.isArray(result.tasks))data=result
 else warning='Reconnect in Scriptable'
 }catch(e){warning='Unable to refresh · Tap to open'}
}
const w=new ListWidget()
w.url=home
w.setPadding(13,15,13,15)
const phase=data&&data.theme>=0?data.theme:[0,5,8,12,17,20].filter(h=>hour>=h).length-1
const g=new LinearGradient()
g.colors=[['10172e','283759'],['55457d','a65960'],['185983','367976'],['176990','24567b'],['483966','a34731'],['121c39','494879']][phase].map(c=>new Color(c))
g.locations=[0,1]
w.backgroundGradient=g
const small=config.widgetFamily==='small'
function line(str,size,bold=false){
 const t=w.addText(str)
 t.font=bold?Font.boldSystemFont(size):Font.systemFont(size)
 t.textColor=Color.white()
 t.lineLimit=1
 t.minimumScaleFactor=0.8
}
line(['☾','◒','☀','☀','◓','☾'][phase]+'  SOFTHOUR  ↻ '+pad(hour)+':'+pad(now.getMinutes()),11,true)
w.addSpacer()
if(data){
 line(data.done+' / '+data.total+' habits'+(!small&&data.water?'     •     Water '+data.water.join('/') :''),17,true)
 w.addSpacer(6)
 const tasks=data.tasks.filter(t=>!t[1])
 if(!tasks.length)line(data.tasks.length?'Priorities complete':'No priorities yet',13)
 for(const t of tasks.slice(0,small?1:3))line('○  '+t[0],13)
 const event=data.events.filter(t=>t[0]>=pad(hour)+':'+pad(now.getMinutes())).sort()[0]
 if(event){w.addSpacer(4);line(event.join('   '),12,true)}
}else line(warning,13)
w.addSpacer()
w.refreshAfterDate=new Date(Date.now()+15*60000)
Script.setWidget(w)
if(!config.runsInWidget)await w.presentMedium()
}
await main()
Script.complete()