'use strict'
const Duel=(()=>{
 const el=id=>document.getElementById(id)
 const root=el('arena'),menu=el('fight-buttons'),caption=el('duel-caption'),pauseBox=el('curtain')
 const bus=impactBus()
 let F,active=false,phase='',age=0,time=0,paused=false,raf=0,started=0,lastFrame=0,serial=0,queued=false,free=false,held=false,assist=false,energy=0,match=0
 let mild=matchMedia('(prefers-reduced-motion: reduce)').matches
 let impacts=[],combo=0,freeze=0,nextHit=0
 const clamp=x=>Math.max(0,Math.min(1,x)),mix=(a,b,x)=>a+(b-a)*x,ease=x=>1-(1-clamp(x))**3,smooth=x=>clamp(x)**2*(3-2*clamp(x))
 const durations={intro:1.38,jab:1.15,swipe:1.21,kick:1.34,brace:1.02,trade:1.06,launch:1.76,flurry:2.05,prepare:1.35,cut:1.36,cannon:1.04,blast:2.02,landing:1.15}
 const cues={
  intro:[[.05,'charge'],[.46,'crack']],
  jab:[[.14,'dash'],[.42,'impact',1]],swipe:[[.13,'dash'],[.45,'crack',2]],kick:[[.16,'dash'],[.5,'crack',3]],
  brace:[[.07,'dash'],[.32,'guard',4]],trade:[[.07,'dash'],[.45,'crack',10]],launch:[[.05,'dash'],[.38,'crack',5],[.85,'dash']],
  flurry:[[.04,'dash'],[.34,'impact',6],[.73,'dash'],[.91,'impact',7],[1.25,'dash'],[1.5,'crack',8]],
  prepare:[[.03,'charge'],[.77,'cannon']],cut:[[.02,'charge']],cannon:[[.04,'cannon'],[.53,'crack',9]],blast:[[.01,'ko']],landing:[[.66,'crack']]
 }
 function sync(){
  hud()
  el('roundClock').textContent=zones[S.zone].name+'  /  '+clock()
  el('myBP').textContent='战力 '+S.p;el('foeBP').textContent='战力 '+(S.long?15:9)
  el('myLife').textContent=S.hp+' / 30';el('foeLife').textContent=S.e+' / '+S.max
  el('charges').innerHTML=[0,1,2,3].map(i=>'<i class="'+(i<S.q?'on':'')+'"></i>').join('')
  el('charges').setAttribute('aria-label','气 '+S.q+' / 4')
  for(let [who,f] of [['player',S.hp/30],['monster',S.e/S.max]]){
   root.querySelectorAll('.'+who+' .life>*').forEach(v=>v.style.transform='scaleX('+f+')')
  }
 }
 function button(name,fn,sub='',style='',ic=''){
  const btn=document.createElement('button')
  btn.className='duel-action '+style
  btn.innerHTML='<b>'+(ic?icon(ic):'')+name+'</b>'+(sub?'<small>'+sub+'</small>':'')
  btn.onclick=()=>{if(!active||paused)return;bus.unlock();fn(btn)}
  menu.appendChild(btn)
  return btn
 }
 function show(title,description='',actions=[]){
  root.classList.toggle('noAct',!title&&!description&&!actions.length)
  caption.innerHTML=(title?'<h1>'+title+'</h1>':'')+description
  menu.replaceChildren()
  menu.classList.toggle('three',actions.length===3)
  actions.forEach(args=>button(...args))
 }
 const retreat=['带小鸟撤离',()=>finish('leave'),'','quiet']
 function again(){if(beforeFight){S=JSON.parse(beforeFight);encounter()}}
 function resetMap(){
  if(location.hash==='#battle'||new URLSearchParams(location.search).has('battle')){
   try{history.replaceState(null,'',location.pathname)}catch(e){}
  }
  reset()
 }
 function pause(v){
  if(!active)return
  paused=v;held=false;pauseBox.hidden=!v;started=0;menu.inert=v;el('break').inert=v
  bus.pause(v);el('press')?.classList.remove('holding')
  el('motion-toggle').textContent='减弱震动与闪光 · '+(mild?'开':'关')
 }
 function close(){
  active=false;serial++;cancelAnimationFrame(raf);raf=0;phase='';paused=held=false;root.hidden=true
  document.body.classList.remove('duel');pauseBox.hidden=true;menu.inert=false;el('break').inert=false;bus.pause(true)
 }
 function audioChoice(v){
  bus.set(v);el('mix').innerHTML=icon(v?'sound':'mute')
  el('mix').setAttribute('aria-label',v?'关闭战斗音效':'开启战斗音效')
 }
 el('mix').innerHTML=icon('sound');el('mix').setAttribute('aria-label','关闭战斗音效')
 el('mix').onclick=()=>{audioChoice(!bus.enabled);if(bus.enabled)bus.fire('guard')}
 el('break').innerHTML='<svg width="18" height="18" viewBox="0 0 18 18" fill="currentColor"><path d="M3 2h4v14H3zm8 0h4v14h-4z"/></svg>'
 el('break').onclick=()=>pause(true);el('keep').onclick=()=>pause(false)
 el('again').onclick=again;el('return-map').onclick=resetMap
 el('motion-toggle').onclick=()=>{mild=!mild;pause(true)}
 window.addEventListener('resize',()=>{if(active)F?.resize()})
 document.addEventListener('visibilitychange',()=>{started=0;held=false;if(active&&document.hidden&&!['ready','won','loading'].includes(phase))pause(true)})
 document.addEventListener('keydown',e=>{if(active&&e.key==='Escape'&&!book.open)pause(!paused)})
 function open(){
  close();active=true;const id=++serial
  document.body.classList.add('duel');root.hidden=false;root.className=''
  phase='loading';age=time=energy=combo=freeze=0;queued=held=assist=free=false;impacts=[];started=lastFrame=0
  sync();show('准备迎战','载入战斗场景…')
  F=F||combatArt(el('film'));F.resize()
  F.spritesReady.then(()=>{
   if(!active||id!==serial)return
   enter('ready');raf=requestAnimationFrame(loop)
  }).catch(()=>{if(active&&id===serial){F=null;show('战斗场景未载入','请检查网络后重试。',[['重新载入',again],['回到地图',resetMap,'','alt']])}})
 }
 function event(text,min=1){S.t+=min;record(text);sync()}
 function queue(btn){
  queued=!queued
  btn.classList.toggle('finisher',queued)
  btn.querySelector('b').textContent=queued?'已预备 · 取消':'预备聚气掌'
  btn.setAttribute('aria-pressed',String(queued))
 }
 function start(){
  event('你挡在蓝绒鸟前面。'+(S.guard?'蓝螺壳提供 5 点护甲。':S.scout?'看清软肋，第一拳额外造成 6 点伤害。':''),0)
  enter('intro')
 }
 function usePower(){
  S.usedPalm=phase!=='counter';free=false;S.q-=2;sync()
  enter(!S.usedPalm?'flurry':(S.e>2*S.p?'trade':'launch'))
 }
 function guard(){
  S.q--;sync();enter('brace')
 }
 function feed(){
  const b=button('按住爆气',()=>{},'也可连续点击','', 'bolt')
  b.id='press';b.setAttribute('aria-label','按住爆气，或连续点击')
  const press=()=>{
   if(phase!=='clash'||held||paused)return
   bus.unlock();held=true;energy=clamp(energy+.115);b.classList.add('holding');bus.fire('charge')
  }
  const release=()=>{held=false;b.classList.remove('holding')}
  b.onpointerdown=e=>{e.preventDefault();b.setPointerCapture?.(e.pointerId);press()}
  b.onpointerup=b.onpointercancel=b.onlostpointercapture=release
  b.onkeydown=e=>{if([' ','Enter'].includes(e.key)){e.preventDefault();press()}}
  b.onkeyup=release
  b.onclick=e=>{if(!paused&&!e.detail&&!held&&phase==='clash')energy=clamp(energy+.13)}
  b.oncontextmenu=e=>e.preventDefault()
  button('自动蓄力',btn=>{assist=true;btn.textContent='蓄力中';btn.disabled=true;bus.fire('charge')},'','quiet')
 }
 function enter(name){
  phase=name;age=0;nextHit=0
  root.classList.toggle('cinema',['intro','launch','flurry','prepare','cut','cannon','blast','landing'].includes(name))
  if(name==='ready'){
   show('护住蓝绒鸟', (S.long?'饱食的岩蟹冲出巢穴。':'赤甲岩蟹正逼近蓝绒鸟。')+(S.guard?'蓝螺壳可挡 <strong>5 点伤害</strong>。':S.scout?'你已看出它的软肋，首击 <strong>+6</strong>。':'你听到了熟悉的心跳。'),[
    ['挡在小鸟前面',start,'','', 'shield'],['绕路撤离',()=>finish('leave'),'','alt']])
  }else if(name==='jab'){
   show('高速交锋','普攻自动出招。可以预备聚气掌，或等重击前再选。',[['预备聚气掌',queue,'消耗 2 格气','','bolt'],retreat])
  }else if(name==='swipe'||name==='kick'){
   caption.querySelector('h1').textContent=name==='swipe'?'岩蟹反扑':'回旋飞踢'
  }else if(name==='warn'){
   if(queued){usePower();return}
   event('又是那两下心跳。气正在向巨螯汇聚。',0)
   show('又是那两下心跳！','重击伤害 <strong>'+S.heavy+'</strong>。'+(S.e>2*S.p?'护身能格挡反击，直接出掌会挨一击。':'护身能格挡反击，聚气掌能抢先破招。'),[
    ['运气护身',guard,'消耗 1 格气','','shield'],['聚气掌',usePower,'消耗 2 格气','alt','bolt'],retreat])
  }else if(name==='counter'){
   show('追上去！','趁它还没翻身，<strong>聚气追击</strong>，逼它在空中对波。',[
    ['聚气追击',usePower,'消耗 2 格气','finisher','bolt'],['继续普攻',()=>{free=true;enter('flurry')},'不耗气','alt']])
  }else if(name==='clash'){
   energy=0;held=assist=false;match=0
   show('空中对波','按住爆气推回去，蓄满发射<strong>星月破空炮</strong>！')
   feed()
  }else if(name==='won'){
   S.p++;mode='end'
   event('赤甲岩蟹逃回水里。首次实战，战斗力 +1。')
   show('第一战，赢了！','战斗力 <strong>5 → '+S.p+'</strong>　体力 '+S.hp+'/30　'+(free?'空中连击':'星月破空炮')+'<small>阿健的胸牌上写着「走散咗，就去最高嗰度等。」</small>',[
    ['再战一次',again,'','','replay'],['冒险手记',openBook,'','alt','journal'],['重玩序章',resetMap,'','quiet']])
  }else show('')
  if(name==='jab'||name==='swipe'||name==='kick'||name==='brace')mode='battle'
 }
 function hit(index){
  let v=0,enemy=true,txt=''
  if(index===1){v=S.p/2+S.scout;txt=S.scout?'瞄准软肋，突进直拳':'突进直拳';S.scout=0}
  if(index===2||index===10){
   enemy=false;const dmg=index===10?S.heavy:S.atk;let block=Math.min(S.guard,dmg);v=dmg-block;S.guard-=block;S.hp=Math.max(0,S.hp-v)
   txt=(index===10?'硬接重螯。':'岩蟹横扫。')+(block?'蓝螺壳吸收 '+block+' 点伤害。':'')+(v?'体力 −'+v+'。':'毫发无伤。')
  }
  if(index===3){v=S.p/2;txt='回旋飞踢'}
  if(index===4){enemy=false;txt='气盾挡住重螯！'}
  if(index===5){
   v=S.p
   if(S.usedPalm)v=Math.max(0,S.e-2*S.p)
   txt=v?'升龙反击':'震飞岩蟹，跃入高空。'
  }
  if(index===6||index===7||index===8){
   let n=index-5
   v=free?Math.min(S.e-(3-n),S.p/2):1
   if(free&&index===8)v=S.e
   txt=['空中突袭','凌空侧踢','追身重拳'][n-1]
  }
  if(index===9){v=S.e;txt='星月破空炮贯穿对方气浪'}
  if(enemy){v=Math.max(0,Math.min(S.e,v));S.e-=v;combo++;if(v)txt+='，岩蟹体力 −'+v+'。'}
  event(txt,[4,6,7,8].includes(index)&&!free?0:1)
  freeze=mild?.027:([3,5,8,9,10].includes(index)?.104:.06)
  impacts.push({time,v,enemy,combo,idx:index})
 }
 function advance(){
  switch(phase){
   case 'intro':enter('jab');break
   case 'jab':enter('swipe');break
   case 'swipe':enter('kick');break
   case 'kick':enter('warn');break
   case 'trade':case 'brace':enter('launch');break
   case 'launch':enter(S.usedPalm?'flurry':'counter');break
   case 'flurry':enter(free?'landing':'prepare');break
   case 'prepare':enter('clash');break
   case 'cut':enter('cannon');break
   case 'cannon':enter('blast');break
   case 'blast':enter('landing');break
   case 'landing':enter('won');break
  }
 }
 function loop(now){
  if(!active)return
  raf=requestAnimationFrame(loop)
  if(paused||book.open||document.hidden){started=0;return}
  if(['ready','won','warn','counter'].includes(phase)&&now-lastFrame<33)return
  if(started)F.budget((now-started)/1000)
  let dt=started?Math.min((now-started)/1000,.14):0
  started=lastFrame=now
  const lock=Math.min(dt,freeze);freeze-=lock;dt-=lock
  age+=dt;time+=dt
  const timeline=cues[phase]||[]
  while(nextHit<timeline.length&&age>=timeline[nextHit][0]){
    const [at,sound,i]=timeline[nextHit++]
    bus.fire(sound,mild)
    if(i){age=at;hit(i);break}
  }
  if(phase==='clash'){
   energy=clamp(energy+dt*(held?.65:assist?.44:0))
   const btn=el('press');btn.style.setProperty('--charge',energy*100+'%')
   const hint=btn.querySelector('small')
   const label=energy>0?'气势 '+Math.round(energy*100)+'%':'也可连续点击'
   if(hint.textContent!==label)hint.textContent=label
   if(age>=match){bus.fire('clash');match+=.55}
   if(energy>=1){held=false;enter('cut')}
  }
  if(age>=(durations[phase]||Infinity))advance()
  render()
 }
 function render(){
  const {W:w,H:h,Y:y,U:u}=F.size()
  const {cyan:blue,flame:red}=F
  const t=age,b=time,pi=Math.PI
  const at=(start,len)=>clamp((t-start)/len),move=(a,l)=>smooth(at(a,l)),arc=(a,l)=>Math.sin(at(a,l)*pi)
  const ph=Math.min(.46*u,408),mh=Math.min(.314*u,328)
  const px=.25*w,mx=.735*w,ty=y-mh*.63
  const drift=Math.sin(b*2.45)
  let p=[px,y,ph,0,drift*.009],m=[mx,y,mh,0,Math.cos(b*2)*.012]
  const A={p,m,air:0,zoom:.015,pan:0,cx:w*.5,cy:y-ph*.51}
  const front=[],back=[],over=[]
  let ring=(x,y,r,pal,sw=ink)=>{F.orb(x,y,r,pal);F.bolts(x,y,r*2.45,4,pal,sw)}
  const ink=Math.floor(b*21)
  const point=(x,Y,s,size=1,pal=red,delay=.12)=>{
   let d=t-s
   if(d<0||d>.68)return
   const fade=(1-clamp(d/.48))**2
   A.cx=x;A.cy=Y;A.shake=18*fade*size;A.zoom+=.135*fade*size
   A.rays=Math.max(A.rays||0,.85*fade)
   if(d<delay&&!mild)back.push(()=>{F.rect(-w,-h,3*w,3*h,d<.048?'#090f27ba':'#ffdea535')})
   front.push(()=>F.spark(x,Y,u*.28*size,d/.62,pal))
  }
  const sand=(x,start,scale=1)=>{if(t>start&&t<start+.74)back.push(()=>F.dust(x,y,u*.26*scale,(t-start)/.74))}
  const rush=(speed=1)=>{A.wind=.67*speed;A.rays=.48*speed;A.pan=.5*speed}
  const flight=(strength=1)=>{
   A.air=1;A.dim=.16*strength;A.wind=.42*strength
   p=[.235*w,535+12*drift,ph*.73,3,-.19]
   m=[.76*w,470+19*Math.sin(b*3),mh*.88,2,.19+drift*.055]
  }
  const firing=()=>{
   // Portrait: use the diagonal so the advancing wavefront has room to travel.
   const tilt=clamp((1.3-w/h)*1.4),ang=-.065-.58*tilt,a=Math.min(ph*.67,w*.269),d=Math.min(mh*.92,w*.29)
   const X=w*.181,X2=w*.815,Y=489+108*tilt,Y2=432-121*tilt
   p=[X,Y+a*.5,a,8,ang];m=[X2,Y2+d*.5,d,3,ang*.85]
   A.air=1;A.dim=.53;A.cx=.5*w;A.cy=468;A.zoom=.018
   return [X+a*(.57*Math.cos(ang)+.218*Math.sin(ang)),Y+a*(.57*Math.sin(ang)-.218*Math.cos(ang)),X2-d*.299*Math.cos(ang*.85),Y2-d*.299*Math.sin(ang*.85)]
  }
  const converge=(f,origin,dest,col)=>{
   if(f<=0)return
   const [x,yy]=origin,[X,Y]=dest
   F.beam(x,yy,mix(x,X,f),mix(yy,Y,f),u*.043,col)
  }
  if(phase==='ready'){
   p[6]=.20
   front.push(()=>{
    let x=mx-mh*.16,Y=y-mh*.677
    F.glow(x,Y,mh*.16,'#ff4516',.7+drift*.25)
    F.ring(x,Y,mh*.065,mh*.065,'#ffda564d',1)
   })
   if(t<.64){A.zoom=.066*(1-at(0,.64))+.015;A.pan=1-at(0,.64)}
  }
  if(phase==='intro'){
   const power=move(.31,.16)*(1-move(1.04,.34))
   const rise=move(.12,.38),cut=move(.98,.4)
   A.dim=power*.55;A.zoom=.02+.75*rise*(1-cut);A.cx=px;A.cy=y-ph*.41
   A.rays=power*.88;A.shake=8*power
   p=t<.41?[px,y,ph*.76,1]:[px,y,ph,t<1.23?7:0,0,1,power]
   if(t>.4){
    sand(px,.41,1.6)
    front.push(()=>{
     F.glow(px,y-ph*.21,u*.33,'#83fbff',.35*power)
     F.bolts(px,y-ph*.42,ph*.64,5,blue,ink)
     for(let j=0;j<3;j++){
      const q=(t-.4-j*.09)*1.75
      if(q>0&&q<1)F.ring(px,y-ph*.1*q,u*q*.64,u*q*.125,'#ddffff',u*.011*(1-q))
     }
    })
   }
  }
  if(phase==='jab'||phase==='kick'){
   const kick=phase==='kick',start=kick?.5:.42,air=kick?1:0,lev=kick?.28:.15
   let q=at(start-.26,.26),backstep=move(start+.27,kick?.59:.44),knock=ease((t-start-.11)/.23)*(1-move(start+.35,.37))
   let strikeX=mx-mh*.505
   const end=kick?strikeX-ph*.40:strikeX-ph*.46
   let x=mix(px-.027*u,end,q*q)*(1-backstep)+px*backstep
   let destY=ty+ph*lev
   if(q===0)p=[px,y,ph*.77,1]
   else if(q<.89)p=[x,mix(y-ph*.08,ty+ph*.21,q),ph*.46,2,-.10-air*.14,1,0,1]
   else if(t<start+.34)p=[x,destY+(kick?.30:.52)*ph,ph*(kick?.72:.884),kick?4:3,kick?.08:.02]
   else if(backstep<1)p=[x,mix(destY+.31*ph,y,backstep)-arc(start+.27,.44)*.08*u,ph*.82,0,-.14+backstep*.15]
   else p=[px,y,ph,0]
   if(t>=start&&t<start+.68)m=[mx+knock*.103*u,y-knock*(kick?.18:.08)*u,mh*(kick?1.08:1),kick?2:0,knock*(kick?.55:.17)]
   A.zoom=.026+.11*arc(.04,.85)
   if(q>0&&t<start+.12)rush()
   sand(px,start-.27);sand(mx,start+.42,.77)
   point(strikeX,ty,start,kick?1.13:1)
  }
  if(phase==='swipe'||phase==='trade'||phase==='brace'){
   const block=phase==='brace',start=block?.32:.45
   let q=move(start-.27,.27),rebound=move(start+.21,.45)
   const target=px+.26*ph
   m=[mix(mx,target+.59*mh,q*(1-rebound)),y-.06*u*arc(start-.23,.48),mh,t<start+.5?1:0,.04*q,1,block?.36:0,q>0&&q<1?-1:0]
   A.topMonster=true
   let damage=ease((t-start-.09)/.27)*(1-move(start+.40,.32))
   if(block){
    p=[px-.023*u*damage,y,ph*.97,0,-.04,1,.8]
    const f=arc(.025,.83)
    front.push(()=>{
     F.glow(target,ty,.19*u,'#17ffff',.65)
     for(let j=0;j<3;j++)F.ring(target-j*unit(9),ty,.091*u*f,.245*u*f,blue[j],unit(5),-.12)
    })
   }else if(damage>0){
    p=[px-.095*u*damage,y-.079*u*damage,ph*.9,6,-.27*damage]
   }
   if(q>0&&t<start+.115)rush(.72)
   point(target,ty,start,phase==='trade'?1.33:1,block?blue:red)
   sand(px,start+.26);sand(mx,start-.24)
  }
  if(phase==='warn'){
   const r=mh*(.103+.022*Math.sin(b*6)),X=mx-mh*.486,Y=y-mh*.44
   A.dim=.4;A.zoom=.028;A.cx=w*.5;A.rays=.17;A.red=true
   m=[mx,y,mh,1,-.145+.012*drift,1,.28]
   front.push(()=>{ring(X,Y,r,red);F.glow(X,Y,r*2,'#ff1e06',.47)})
   over.push(()=>{
    const cy=clamp((t+.08)/.35)
    F.title('右螯蓄力！',w*.50,308-22*cy,u*.080,'#ffeb87',-.055,cy)
   })
  }
  if(phase==='launch'){
   let q=move(.10,.28),rise=ease((t-.49)/.89),cam=move(.56,.76),follow=move(.92,.61),kick=arc(.93,.69)
   let ex=mx-.17*u*q,px1=mix(px,mx-.28*u,q)
   A.air=cam;A.dim=cam*.18;A.up=true;A.wind=arc(.34,1.38)*.95
   A.zoom=.15*arc(0,.94);A.rays=kick*.50
   if(t<.14)p=[px,y,.74*ph,1]
   else if(t<.325)p=[px1,y-.08*ph,.46*ph,2,-.19,1,.12,1]
   else if(t<.93)p=[px1,y+cam*.37*h-.12*ph*q,ph,5,-.14,1,.58]
   else if(t<1.42)p=[mix(px1,.235*w,follow),mix(h*1.02,535,follow),ph*.5,2,-1.27,1,.48,1]
   else p=[mix(px1,.235*w,follow),mix(570,535+12*drift,follow),ph*.73,3,-.19,1,.6*(1-follow)]
   if(t<.38)m=[ex,y,mh,0]
   else m=[mix(ex,.76*w,rise),mix(y,470+19*Math.sin(b*3),rise)-arc(.48,.84)*.23*h,mh*(1-.12*rise),2,.19+pi*2*rise]
   point(px1+.12*ph,y-.83*ph,.38,1.23,blue)
   sand(px,.09);sand(px1,.34,1.6)
   if(cam>0&&cam<1)back.push(()=>F.ring(ex,y-.75*h*cam,cam*u*.65,cam*u*.12,'#ffffffdd',unit(4)))
  }
  if(phase==='counter'){
   flight(.32)
   p[6]=.31
   over.push(()=>F.title('击飞',w*.66,273+drift*5,u*.087,'#ffe88a',-.14))
  }
  if(phase==='flurry'){
   flight(.68)
   const i=t<.64?0:t<1.23?1:2
   const hit=[.34,.91,1.5][i],q=at(hit-.23,.23),bounce=ease((t-hit-.10)/.21),off=move(hit+.14,.19)
   let Y=[430,530,408][i],X=[.60,.39,.613][i]*w,side=i===1?-1:1
   const ar=t-hit
   const h0=ph*.63*(i===1?1:1.04)
   let startX=i===1?1.18*w:-.12*w
   if(i===0)startX=.21*w
   const xx=mix(startX,X-side*h0*.445,q*q)+off*side*.08*u
   const yy=mix(Y+side*.167*u,Y,q)
   m=[X+side*(.088+.06*bounce)*u,Y+mh*.37-bounce*.133*u,mh*.91,2,bounce*.5*side+.24]
   if(q<.83)p=[xx,yy+.128*u,h0*.55,2,side*(-.36),1,0,1,side]
   else p=[xx,yy+h0*(i===1?.29:.75)-.18*u*off,h0,i===1?4:3,side*(-.1-.25*off),1,.17,0,side]
   if(i===2&&t>1.69){
    const f=move(1.69,.36)
    p[0]=mix(p[0],w*.175,f);p[1]=mix(p[1],615,f);p[3]=0
    m[0]=mix(m[0],free?w*1.19:.846*w,f);m[1]=mix(m[1],free?1050:584,f);m[4]=f*4
   }
   A.rays=.71;A.zoom=.12+.06*arc(hit-.22,.51);A.cx=X;A.cy=Y
   rush(q>.85?.45:1)
   point(X,Y,hit,i===2?1.4:.97,i===1?blue:red)
  }
  if(phase==='prepare'||phase==='clash'||phase==='cannon'){
   let [x1,y1,x2,y2]=firing()
   const prep=phase==='prepare',launch=phase==='cannon'
   const push=launch?1:prep?0:energy
   const force=launch?move(.08,.68):0
   const center=launch?mix(.622*w,w*1.35,force):w*(.415+push*.21+.023*Math.sin(b*11)+.01*Math.cos(b*22))
   const slope=(y2-y1)/(x2-x1),mid=y1+(center-x1)*slope-Math.sin(b*7)*4
   const charge=prep?move(0,.76):1
   const aim=prep?move(.75,.35):1
   A.cx=w*.5;A.cy=mid;A.dim=.43+.3*charge;A.shake=charge*(3+4*push+9*force)
   A.wind=.22*charge+.3*force;A.rays=aim*(.26+push*.45)
   if(prep&&t<.54)p=[w*.194,p[1],ph*.62,7,0,1,1]
   if(launch){const knock=ease((t-.51)/.4)*.53*w;m[0]+=knock;m[1]+=slope*knock;m[4]+=knock/w*4}
   front.push(()=>{
    if(prep){
     ring(x1,y1,(.011+charge*.045)*u,blue);ring(x2,y2,(.018+charge*.029)*u,red,ink+4)
     converge(aim,[x1,y1],[center,mid],blue);converge(aim,[x2,y2],[center,mid],red)
    }else{
     if(center<x2)F.beam(x2,y2,center,mid,u*.052,red)
     F.beam(x1,y1,center,mid,u*(.038+.034*push+.084*force),blue)
    }
    if(aim>.76)F.clash(center,mid,u*(.056+.021*push+.096*force),push,Math.atan(slope))
    if(push>.1){
     F.bolts(x1,y1,u*(.12+push*.09),5,blue,ink)
     F.glow(x1,y1,u*.3,'#26aaff',.4*push)
    }
   })
   if(launch)point(x2,y2,.53,1.24,blue)
  }
  if(phase==='cut'){
   A.air=1;A.dim=.7;p=m=null
   over.push(()=>F.portrait(t/1.36))
  }
  if(phase==='blast'){
   const prog=at(0,2.02)
   A.air=1;A.dim=.46;A.shake=16*(1-prog)**2;A.zoom=.07*(1-prog)
   p=m=null
   front.push(()=>F.boom(prog))
   over.push(()=>{
    let alpha=move(.32,.18)*(1-move(1.66,.3))
    F.title('击  破',w*.5,665-.06*u*prog,u*(.144+.06*(1-ease((t-.32)/.25))),'#fff6bf',-.13,alpha)
   })
  }
  if(phase==='landing'||phase==='won'){
   m=null
   const f=phase==='won'?1:move(0,.64)
   A.air=1-f;A.wind=phase==='won'?0:.61*arc(0,.6);A.up=true
   A.zoom=.03
   if(f<1)p=[mix(.25*w,.46*w,f),mix(176,y,f),ph*.76,0,.22*(1-f)]
   else if(t<.86&&phase==='landing')p=[.46*w,y,ph*.81,1]
   else p=[.46*w,y,ph,0,drift*.01,1,.30]
   if(phase==='landing'){
    sand(.46*w,.63,1.35);point(.46*w,y,.64,.68,blue)
   }else{
    over.push(()=>F.title('胜 利',w*.51,clamp(.3)*h,.124*u,'#ffdc59',-.105,at(0,.35)))
   }
  }
  function unit(v){return v*u/1000}
  impacts=impacts.filter(v=>b-v.time<.88)
  over.push(()=>{
   for(const v of impacts){
    if(v.idx===8&&!free)continue
    const life=(b-v.time)/.88,alpha=1-clamp((life-.49)/.51)
    const val=v.v?'−'+v.v:(v.idx===5?'击飞':'格挡')
    const where=v.enemy?(v.idx===7?.28:.72):.24
    F.title(val,w*where,(v.enemy?360:400)-ease(life)*u*.095,unit((v.v?86:71)*(1+.48*(1-ease(life*5)))),v.enemy?'#ffe685':'#98fff5',-.1,alpha)
   }
   if(combo>1&&['launch','flurry','prepare','clash','cannon'].includes(phase))
    F.title(combo+' 连击',w*.168,233,unit(56),'#fcf2cb',-.11)
  })
  A.p=p;A.m=m
  A.back=()=>back.forEach(fn=>fn());A.front=()=>front.forEach(fn=>fn());A.over=()=>over.forEach(fn=>fn())
  F.frame(b,A,mild)
 }
 return {get active(){return active},open,close,audioChoice}
})()
