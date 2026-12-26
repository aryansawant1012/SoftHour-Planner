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
const scene=data&&['reef','garden','lake'].includes(data.scenery)?data.scenery:'reef'
w.backgroundImage=landscape(phase,small,hour*60+now.getMinutes(),wall,scene,data?data.done:0)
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
 line(w,small?data.done+' / '+data.total+' habits':data.done+' of '+data.total+(scene==='garden'?' in bloom':' complete'),small?15:20,true)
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
function landscape(phase,small,minute,wall,scene,done){
 const c=new DrawContext(),W=small?320:680,H=320
 c.size=new Size(W,H)
 c.opaque=true
 c.respectScreenScale=false
 function color(hex,a=1){c.setFillColor(new Color(hex,a))}
 function rect(x,y,w,h){c.fillRect(new Rect(x,y,w,h))}
 function oval(x,y,rx,ry=rx){c.fillEllipse(new Rect(x-rx,y-ry,rx*2,ry*2))}
 function poly(...pts){
  const p=new Path()
  p.move(new Point(pts[0],pts[1]))
  for(let i=2;i<pts.length;i+=2)p.addLine(new Point(pts[i],pts[i+1]))
  p.closeSubpath();c.addPath(p);c.fillPath()
 }
 function bar(x,y,u,v,width){
  const a=Math.atan2(v-y,u-x),dx=Math.sin(a)*width/2,dy=-Math.cos(a)*width/2
  poly(x+dx,y+dy,u+dx,v+dy,u-dx,v-dy,x-dx,y-dy)
 }
 function mix(a,b,t){return [0,2,4].map(i=>Math.round(parseInt(a.slice(i,i+2),16)*(1-t)+parseInt(b.slice(i,i+2),16)*t).toString(16).padStart(2,'0')).join('')}
 const dark=phase===0||phase>=4,night=phase===0||phase===5
 const t=minute/29,offset=Math.sin(t)
 const tones=['081330','895ea0','459ac7','239fc8','533568','192856']
 const horizon=['304774','ffc0a4','ffedbe','a0eee9','ff9977','6166aa']
 const deep=scene==='reef'?'061934':scene==='garden'?'191936':'0a2441'
 const top=tones[phase],edge=scene==='reef'?['123964','99659a','278d9f','18b5bc','774c85','1f4176'][phase]:horizon[phase]
 color(deep);rect(0,0,W,H)
 if(wall)c.drawImageInRect(wall,new Rect(0,0,W,H))
 function gradient(y,end,a,b,opacity){
  for(let i=y;i<end;i+=3){color(mix(a,b,(i-y)/(end-y)),opacity);rect(0,i,W,3)}
 }
 gradient(0,216,top,edge,wall? .82:1)
 function glow(x,y,r,hue,power=1){
  for(let i=12;i>0;i--){color(hue,(dark? .062:.043)*power);oval(x,y,r*i/12)}
 }
 const x0=small?W*.72:W*.74
 if(night)for(let i=1;i<38;i++){
  color('fffaff',.3+(i%6)*.11);oval(i*137%W,i*37%130,1+i%3*.45)
 }
 if(scene!=='reef'){
  const x=x0-(small?10:29),y=[64,115,81,55,127,85][phase]
  glow(x,y,64,'ffe4b3');color(night?'f4f8ff':'fff3b5');oval(x,y,18)
  if(night){color(mix(top,edge,y/216));oval(x+7,y-4,15)}
 }
 if(scene==='reef'){
  for(let i=0;i<7;i++){
   const x=i*117+offset*14; color('adffff',.07);poly(x,0,x+41,0,x-38,180,x-130,174)
  }
  color('0b3060',.65);oval(.75*W,214,W*.48,74)
  color('0c2746');oval(.08*W,211,W*.66,60)
  function coral(x,y,h,hue){
   glow(x,y-h*.7,h*.55,hue,.55);color(hue)
   for(let j=-3;j<=3;j++){
    const u=x+j*h*.14,v=y-h+Math.abs(j)*h*.12
    bar(x,y,u,v,3);bar(u,v,u+(j%2?6:-6),v-9,2)
   }
  }
  coral(W-29,188,53,'ff8798');coral(x0-80,196,42,'b98bff');coral(24,191,30,'ffabb5')
  for(let i=0;i<22;i++){
   const x=(i*137+minute)%W,y=35+(i*31+minute)%139,r=1.5+i%4
   color('cbffff',.58);oval(x,y,r);color('254072',.66);oval(x+.3,y+.5,r*.73)
  }
  for(let i=0;i<3;i++){
   const x=x0-44+i*20+offset*11,y=108+i%2*9
   color('ffcb85');oval(x,y,8,3.6);poly(x-6,y,x-13,y-5,x-13,y+5)
  }
  function jelly(x,y,k){
   glow(x,y,53*k,'75faff',1.35)
   for(let j=-2;j<=2;j++)for(let a=0;a<8;a++){
    const u=b=>x+(j*6+Math.sin(j+t+b*.8)*3)*k
    color('b0faff',.78);bar(u(a),y+a*4*k,u(a+1),y+(a+1)*4*k,1.6*k)
   }
   color('aeaffc');oval(x,y,20*k,6*k)
   for(let a=0;a<16;a++){const r=20*k*Math.sqrt(1-a*a/256);color(mix('75d5ff','e0ffff',a/16));rect(x-r,y-a*k,2*r,k+1)}
   color('ffffff',.92);oval(x-7*k,y-10*k,4*k,2*k)
  }
  jelly(x0+36+offset*12,116+7*Math.sin(t),small? .76:1.1)
  if(!small)jelly(352,67-offset*8,.64)
 }else if(scene==='garden'){
  color(dark?'334062':'448d81');oval(W*.74,213,W*.8,78)
  color(dark?'20344c':'286555');oval(0,209,W*.72,60)
  for(let i=0;i<9;i++){const x=W-i*45; color('13474b');oval(x,149+i%3*7,16,30-i%4*3)}
  const x=x0+33+offset*14,y=104+9*Math.sin(t*.8)
  glow(x,y,47,'ffbf77');color('ff839c');oval(x,y,23,26)
  color('ffc677');oval(x,y,15,26);color('ed8cb7');oval(x,y,7,26)
  color('fff3c4');bar(x-8,y+22,x-4,y+35,1.6);bar(x+8,y+22,x+4,y+35,1.6)
  color('844667');rect(x-6,y+32,12,8)
  if(!small){
   const u=W-57;glow(u,157,51,'ffcd79');color('884777');rect(u-28,142,56,37)
   color('fc9f8f');poly(u-37,146,u,116,u+37,146);color('fff7ab')
   for(let i=-1;i<=1;i++)rect(u+i*16-4,150,9,22)
  }
  for(let j=0;j<3;j++){
   const u=x0-j*67-32,v=118+Math.sin(t+j*7)*18
   glow(u,v,14,'ffd1fe');color(j%2?'72ffe3':'ffbcfc');oval(u-4,v,4,6);oval(u+4,v,4,6)
  }
 }else{
  for(let x=0;x<W;x+=4){
   const y=69+29*Math.sin(x/74+t*.3)+8*Math.cos(x/18)
   const hue=mix('b58aff','51ffda',.5+.5*Math.sin(x/105))
   for(let i=0;i<7;i++){color(hue,(dark? .55:.26)*(7-i)/7);rect(x,y-i*9,4,10)}
  }
  for(let i=0;i<5;i++){
   const x=i*W/4,y=[110,87,76,122,81][i]
   color(dark?'333d68':'386288');poly(x-124,165,x,y,x+105,165)
   color('172d53',.62);poly(x-42,165,x,y,x+105,165)
   color('d4edff',.85);poly(x-36,y+23,x,y,x+30,y+24,x+4,y+15,x-4,y+24,x-14,y+16)
  }
  gradient(156,220,dark?'3f6497':'5ac3cd',deep,1)
  for(let i=0;i<26;i++){color('a8ffff',.5);rect((i*79+minute)%W,159+i*7%38,9+i%6*4,1.5)}
  for(let i=0;i<10;i++){
   const x=i%2?W-i*8:i*11,y=172-i%4*6
   color('082638');poly(x-14,y,x,y-48,x+14,y)
  }
  const x=x0+(small?22:0)+14*offset,y=171
  glow(x,y-22,49,'79fff2');color('fffbdb')
  poly(x-4,y-56,x-4,y-5,x-40,y-5);poly(x,y-43,x,y-5,x+27,y-5)
  color('ffad8a');poly(x-44,y,x+34,y,x+24,y+9,x-32,y+9)
 }
 for(let i=0;i<18;i++){
  const x=(i*91+minute*.4)%W,y=114+i*47%83
  const hue=scene==='garden'?'fff093':'92fffe'
  glow(x,y,10,hue);color(hue);oval(x,y,1.8)
 }
 color(deep,wall? .72:.93);rect(0,208,W,112)
 // The row lights up as habits are completed.
 const count=small?5:10
 for(let i=0;i<count;i++){
  const x=(i+.5)*W/count,y=199+Math.sin(i*13+t)*4
  const hue=['ff97c6','7cfff1','c392ff','ffd69b'][i%4]
  if(i<done)glow(x,y,23,hue,1.45)
  if(scene==='reef'){
   color(i<done?'fab2c8':'807eac');oval(x,y+2,16,8)
   color(i<done?'943d72':'b7b6ea');oval(x,y,16,3)
   if(i<done){color('fff6d9');oval(x,y-6,8)}
  }else if(scene==='lake'){
   color('369eab');oval(x,y+5,20,3)
   color(i<done?hue:'8484bc')
   for(let j=-1;j<=1;j++)oval(x+7*j,y-4,5,i<done?11-4*Math.abs(j):4)
   if(i<done){color('fff5b0');oval(x,y,4)}
  }else{
   color('64bda1');rect(x-1,y,2,14);oval(x-5,y+7,6,3)
   color(i<done?hue:'86adbc')
   if(i<done){for(let j=0;j<6;j++)oval(x+9*Math.cos(j*1.047),y+9*Math.sin(j*1.047),5);color('fff7ab')}
   oval(x,y,5)
  }
 }
 color('091326',.16);rect(0,0,W,180)
 const shade=Math.floor(W*.68/6)
 for(let i=0;i<shade;i++){color('07122b',.5*(1-i/shade));rect(i*6,0,6,174)}
 return c.getImage()
}
await main()
Script.complete()