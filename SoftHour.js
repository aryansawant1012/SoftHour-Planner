// SoftHour for Scriptable. Run once in the app to pair.
async function main(){
const key='SoftHour.widget.v1',home='https://softhour-planner-beryl.vercel.app/'
const fm=FileManager.local(),path=fm.joinPath(fm.documentsDirectory(),'SoftHourWallpaper.jpg')
let wall=null
if(!config.runsInWidget){
 if(Keychain.contains(key)){
 const menu=new Alert()
 menu.title='SoftHour'
 menu.message='For a glass effect, choose a screenshot cropped to the widget’s position on your wallpaper.'
 for(const label of ['Refresh preview','Choose wallpaper crop','Remove wallpaper','Replace key'])menu.addAction(label)
 menu.addCancelAction('Cancel')
 const choice=await menu.presentSheet()
 if(choice<0)return
 if(choice===1){
 const photo=await Photos.fromLibrary()
 const thumb=new DrawContext()
 thumb.size=new Size(680,320);thumb.respectScreenScale=false
 thumb.drawImageInRect(photo,new Rect(0,0,680,320))
 fm.writeImage(path,thumb.getImage())
 }
 if(choice===2&&fm.fileExists(path))fm.remove(path)
 if(choice===3)await pair()
 }else await pair()
}
try{if(fm.fileExists(path))wall=fm.readImage(path)}catch{}
async function pair(){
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
 r.headers={'Cache-Control':'no-cache, no-store','Pragma':'no-cache','Content-Type':'application/json',apikey:'sb_publishable_aGSkYunhU2dewXntCrJlOw_0iQgFb5j'}
 r.body=JSON.stringify({link:Keychain.get(key),local_day:day})
 r.timeoutInterval=12
 const result=await r.loadJSON()
 if(result&&Array.isArray(result.tasks))data=result
 else warning='Reconnect in Scriptable'
 }catch(e){warning='Unable to refresh · Tap to open'}
}
const w=new ListWidget()
w.url=home
w.setPadding(7,10,7,10)
const phase=data&&data.theme>=0&&data.theme<=5?Number(data.theme):[0,5,8,12,17,20].filter(h=>hour>=h).length-1
const small=config.widgetFamily==='small'
w.backgroundImage=landscape(phase,small,hour*60+now.getMinutes(),wall)
function line(box,str,size,bold=false){
 const t=box.addText(str)
 t.font=bold?Font.boldSystemFont(size):Font.systemFont(size)
 t.textColor=Color.white()
 t.shadowColor=new Color('000000',.6)
 t.shadowRadius=2
 t.lineLimit=1
 t.minimumScaleFactor=.76
}
const header=w.addStack()
header.centerAlignContent()
if(!small)line(header,['Good evening','Good morning','Good morning','Good afternoon','Good evening','Good evening'][phase],11,true)
header.addSpacer()
const refresh=header.addStack()
if(small)header.addSpacer()
const stamp=pad(hour)+':'+pad(now.getMinutes())
const interactive=parseInt(Device.systemVersion(),10)>=17
if(interactive&&typeof refresh.addRefreshButton==='function'){
 refresh.cornerRadius=22
 refresh.backgroundColor=new Color('241D36',.78)
 refresh.setPadding(5,small?5:12,5,small?5:12)
 refresh.addRefreshButton('↻ Refresh')
}else if(interactive&&typeof w.addRefreshButton==='function'){
 w.addRefreshButton('↻ Refresh')
}else{
 line(refresh,interactive?'Update Scriptable':'Requires iOS 17',11,true)
}
w.addSpacer(3)
if(data){
 line(w,data.done+' of '+data.total+' in bloom',small?16:20,true)
 const water=data.water?'Water  ·  '+data.water.join('/'):''
 if(!small||water)line(w,small?water:[water,'Updated '+stamp].filter(Boolean).join('     •     '),12,true)
 w.addSpacer()
 const tasks=data.tasks.filter(t=>!t[1])
 const event=data.events.filter(t=>t[0]>=pad(hour)+':'+pad(now.getMinutes())).sort()[0]
 if(!tasks.length)line(w,small&&event?event.join('   '):data.tasks.length?'Priorities complete':'No priorities yet',13,true)
 for(const t of tasks.slice(0,small||event?1:2))line(w,'○  '+t[0],13,true)
 if(event&&!small)line(w,event.join('   '),12)
 else if(!small&&tasks.length<2)line(w,'No more events today',11)
}else {w.addSpacer();line(w,warning,13,true)}
w.refreshAfterDate=new Date(Date.now()+(data?5:2)*60000)
Script.setWidget(w)
if(!config.runsInWidget)await w.presentMedium()
}
// Render a new landscape at each iOS refresh.
function landscape(phase,small,minute,wall){
 const c=new DrawContext(),W=small?320:680,H=320
 c.size=new Size(W,H)
 c.opaque=true
 c.respectScreenScale=false
 const palette=[
 ['10162e','405483','172944','0c1628'],
 ['645685','efad90','594c67','35364f'],
 ['559ecd','ffe7ad','518975','235248'],
 ['449dce','bcf0ef','408570','214f47'],
 ['443b66','ff906a','456e5b','223b37'],
 ['172344','7e78aa','303757','141b33']
 ][phase]
 const [top,edge,hill,base]=palette
 function color(hex,a=1){c.setFillColor(new Color(hex,a))}
 function rect(x,y,w,h){c.fillRect(new Rect(x,y,w,h))}
 function oval(x,y,rx,ry){c.fillEllipse(new Rect(x-rx,y-ry,rx*2,ry*2))}
 function triangle(x,y,r,h){const p=new Path();p.move(new Point(x,y));p.addLine(new Point(x+r,y+h));p.addLine(new Point(x-r,y+h));p.closeSubpath();c.addPath(p);c.fillPath()}
 function mix(a,b,t){return [0,2,4].map(i=>Math.round(parseInt(a.slice(i,i+2),16)*(1-t)+parseInt(b.slice(i,i+2),16)*t).toString(16).padStart(2,'0')).join('')}
 color(base);rect(0,0,W,H)
 if(wall)c.drawImageInRect(wall,new Rect(0,0,W,H))
 for(let y=0;y<205;y+=3){color(mix(top,edge,Math.min(1,y/166)),wall ? .82 : 1);rect(0,y,W,3)}
 const night=phase===0||phase===5,light=night?'f4f1ff':'fff1b1'
 if(night)for(let i=1;i<=36;i++){color(light,.3+(i%5)/8);oval((i*113)%W,(i*61)%128,1.6,1.6)}
 const sx=W*.79,sy=night?91:111+10*Math.cos(minute*.015)
 for(let r=60;r>21;r-=5){color(light,.06);oval(sx,sy,r,r)}
 color(light);oval(sx,sy,21,21)
 if(night){color(mix(top,edge,sy/166));oval(sx+8,sy-5,18,18)}
 for(let i=0;i<4;i++){
 const x=(i*187+minute*1.4)%(W+160)-80,y=47+i%3*32
 color('ffffff',.12);oval(x,y,53,6);oval(x+5,y-6,22,10)
 }
 if(!small&&!night){
 const x=W*.58+35*Math.sin(minute/50),y=74+8*Math.cos(minute/20)
 color('fa9673');oval(x,y,13,15);triangle(x,y+21,10,-13)
 color('ffe4b1');oval(x,y,5,15);color('543653');rect(x-4,y+22,8,6)
 }
 color(hill);oval(W*.22,178,W*.55,32);oval(W*.86,184,W*.44,30)
 color(base);oval(W*.8,196,W*.76,22);rect(0,193,W,12)
 for(let i=0;i<10;i++){
 const x=W-5-i*26,y=179-(i*13)%26
 color(base);rect(x-2,y,4,39);triangle(x,y-26,14,36);triangle(x,y-14,18,36)
 }
 for(let i=0;i<5;i++){
 const x=14+i*28,y=181-(i%2)*11
 color('57926a');rect(x-1,y,3,26)
 color(['fda39b','b2a8fa','f0be72'][i%3])
 for(let j=0;j<5;j++)oval(x+6*Math.cos(j*1.257),y+6*Math.sin(j*1.257),4,4)
 color('ffda81');oval(x,y,3,3)
 }

 color('101329',.33);rect(0,0,W,205)
 color('161422',.8);rect(0,205,W,115)
 return c.getImage()
}
await main()
Script.complete()