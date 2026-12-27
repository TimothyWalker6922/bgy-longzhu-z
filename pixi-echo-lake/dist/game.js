'use strict'
const el=id=>document.getElementById(id),stage=el('stage'),topUI=el('top'),bottom=el('bottom'),pop=el('pop'),curtain=el('curtain'),card=el('card'),hits=el('hits'),field=new Field(),bus=new SoundBus()
let s=makeState(),a=null,clock=0,delay=0,stopped=false,auto=false,fx=true,speed=1,ready=false,previous=0,toast=0
function layout(){
 let w=innerWidth,h=innerHeight,rot=w<h
 let scale=Math.min((rot?h:w)/W,(rot?w:h)/H)
 stage.style.transform='rotate('+(rot?90:0)+'deg) scale('+scale+')'
}
layout();window.addEventListener('resize',layout)
document.addEventListener('pointerdown',()=>bus.unlock(),true)
const faces=[[618,103],[710,100],[791,100],[889,100],[968,100],[1049,100]].map(([x,y],i)=>{
 let v=document.createElement('div');v.className='face tile';v.style.backgroundPosition=(33-x)+'px '+(33-y)+'px';v.title=cast[i][0]
 el('row').append(v);return v
})
let targets=[3,4,5].map(i=>{
 const btn=document.createElement('button'),[name,,,x,y,h]=cast[i],w=i===3?483:303
 btn.className='target';btn.ariaLabel='锁定'+name
 Object.assign(btn.style,{left:(x-w/2)+'px',top:(y-h-18)+'px',width:w+'px',height:(h+55)+'px'})
 btn.onclick=()=>{if(a||s.turn||auto||stopped||!s.hp[i])return;s.target=i;bus.play('tap');update()}
 el('actorsUI').append(btn);return btn
})
let orbs=Array.from({length:5},()=>{let o=document.createElement('i');o.className='tile';el('orbs').append(o);return o})
function note(text){
 el('notice').textContent=text;el('notice').hidden=false
 clearTimeout(toast);toast=setTimeout(()=>el('notice').hidden=true,1750)
}
function update(){
 faces.forEach((f,i)=>{f.classList.toggle('active',s.turn===i);f.classList.toggle('dead',s.hp[i]===0)})
 targets.forEach((f,i)=>{f.hidden=Boolean(a||s.turn||!s.hp[i+3]||auto);f.setAttribute('aria-pressed',s.target===i+3)})
 el('hp').children[0].style.width=(100*s.hp[0]/960)+'%';el('hp').children[1].textContent=s.hp[0]+' / 960'
 orbs.forEach((o,i)=>o.classList.toggle('off',s.qi<=i))
 el('round').textContent='第 '+s.round+' 回合'
 el('speed').textContent=speed<1?speed+'×':'×'+speed
 el('speed').classList.toggle('slow',speed<1)
 el('mode').classList.toggle('on',auto);el('mode').textContent=auto?'全自动':'';el('mode').ariaLabel=auto?'全自动，切换半自动':'半自动，切换全自动'
 bottom.hidden=!!a||!!s.turn||auto||!!s.outcome
 if(bottom.hidden)pop.hidden=true
 for(let btn of document.querySelectorAll('[data-act]'))btn.classList.toggle('lock',(moves[btn.dataset.act]?.cost||0)>s.qi)
}
function presentation(){
 const act=a?.k,t=a?.t||0,k=!!moods[act],special=k&&t>=180&&t<a.cfg.len-280
 topUI.hidden=special&&act==='ult'
 el('mission').hidden=special
 let call=el('callout');if(call.className!==(act||''))call.className=act||''
 call.hidden=!a||topUI.hidden||k&&!special
 if(!call.hidden&&call.textContent!==a.cfg.label)call.textContent=a.cfg.label
 if(!a)return
 for(let h of a.hits){
  let age=t-h.at,span=k?750:430
  if(act==='ult'){age-=1100;span=570}
  if(act==='palm'&&h.i!==a.to)age-=410
  if(age<0||!h.done)continue
  if(age>=span){h.node?.remove();continue}
  if(!h.node){
   h.node=document.createElement('div');h.node.className='damage';h.node.textContent=(a.guard?'格挡 ':'')+'−'+h.amt
   h.node.style.color=h.i<3?a.guard?'#70e9ff':'#ff8258':'#ffd328'
   h.node.style.fontSize=(k&&h.i===a.to?100:a.guard?52:74)+'px'
   hits.append(h.node)
  }
  let x=cast[h.i][3],y=cast[h.i][4]-cast[h.i][5]*.78
  if(act==='kick'){x=1110;y=248}
  if(act==='palm'){x=h.i===a.to?1270:403+275*(h.i-3);y=h.i===a.to?286:673}
  if(act==='ult'){x=990+(h.i-3)*253;y=262+(h.i-3)*149}
  if(act==='chase'&&h.at>300){x+=82;y+=93}
  x=clip(x,175,1490);y=Math.max(264,y)
  let r=age/span,mag=fx?1+.36*(1-ramp(r,0,.23)):1
  h.node.style.cssText+=';left:'+x+'px;top:'+(y-78*out(r))+'px;opacity:'+clip((1-r)*4)+';transform:translate(-50%,-50%) rotate(-11deg) scale('+mag+')'
 }
}
function play(k){
 if(stopped||a||!ready||s.outcome)return
 if(k==='skill'){pop.hidden=!pop.hidden;bus.play('tap');return}
 if(moves[k].cost>s.qi){note('需要 '+moves[k].cost+' 格气，普攻或防御可回气');return}
 a=plan(s,k);if(!a)return
 el('notice').hidden=true;resolve(s,a,0);update();presentation()
}
function turnDone(){
 endMove(s,a);a=null
 delay=s.turn===0?480:138;hits.replaceChildren();update();presentation()
 if(s.outcome)result()
}
function tick(dt){
 if(stopped)return
 clock+=dt
 if(a){
  let next=Math.min(a.cfg.len,a.t+dt)
  for(let cue of a.cues)if(cue[0]>a.t&&cue[0]<=next)bus.play(cue[1])
  a.t=next
  resolve(s,a,next)
  if(next>=a.cfg.len)turnDone()
  else presentation()
 }else if(!s.outcome&&(s.turn||auto)){
  if((delay-=dt)<=0)play(automatic(s))
 }
}
let budget=0,frames=0
async function frame(now){
 const dt=previous?Math.min(now-previous,240):0;previous=now
 if(!stopped){
  if(field.mode==='WebGL'&&dt>0&&frames<19){
   budget+=dt;frames++
   if((frames===7&&budget>690)||(frames===18&&budget>870)){
    await field.init(true);previous=0
   }
  }
  tick(dt*speed)
  field.render(s,a,clock,fx)
 }
 requestAnimationFrame(frame)
}
function reset(){
 bus.stop();s=makeState();a=null;delay=0;auto=false;hits.replaceChildren();pop.hidden=curtain.hidden=el('notice').hidden=true;stopped=false;previous=0;update();presentation()
}
function btn(func,label,cls=''){return '<button class="btn '+cls+'" data-fn="'+func+'">'+label+'</button>'}
function pause(){
 if(!ready||s.outcome)return
 stopped=true;curtain.hidden=false;bus.stop()
 card.innerHTML='<h1>战斗暂停</h1><p>点选岩蟹锁定目标，出招后队友自动接战。<br>普攻、防御回 2 气，追击耗 1 气，必杀耗 4 气。</p>'+
 '<div class="controls"><label>速度</label>'+[.25,.5,1,2].map(v=>btn(v,v+'×',v===speed?'yes':'')).join('')+'</div>'+
 '<div class="controls">'+btn('fx','特效 '+(fx?'开':'关'),fx?'yes':'')+btn('sound','音效 '+(bus.enabled?'开':'关'),bus.enabled?'yes':'')+btn('screen',document.fullscreenElement?'退出全屏':'全屏')+'</div>'+
 '<p class="tip">关闭特效保留招式原画和伤害提示 · PixiJS '+PIXI.VERSION+' '+field.mode+'</p><div class="controls">'+btn('replay','重新挑战')+btn('continue','继续战斗','go')+'</div>'
}
function result(){
 stopped=true;curtain.hidden=false
 let win=s.outcome==='won'
 card.innerHTML='<h1>'+(win?'夺回胸牌！':'暂时撤退')+'</h1><p>'+(win?'小蓝鸟带回了阿健的胸牌。':'主角体力耗尽。试试防御，再用必杀反击。')+'</p><p>第 '+s.round+' 回合　总伤害 '+s.dealt+'　剩余体力 '+s.hp[0]+'</p>'+btn('replay','再战一场','go')
}
function resume(){curtain.hidden=true;stopped=false;previous=0;bus.unlock()}
card.addEventListener('click',async e=>{
 let k=e.target.closest('[data-fn]')?.dataset.fn;if(!k)return
 if(k==='continue')return resume()
 if(k==='replay')return reset()
 if(k==='fx')fx=!fx
 if(k==='sound'){bus.enabled=!bus.enabled;bus.unlock();bus.play('tap')}
 if(k==='screen')try{
  if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()
 }catch{card.querySelector('.tip').textContent='当前浏览器不支持全屏，请横屏体验';return}
 if(+k>0)speed=+k
 update();field.render(s,a,clock,fx);pause()
})
document.querySelectorAll('[data-act]').forEach(b=>b.onclick=()=>{if(!auto&&s.turn===0)play(b.dataset.act)})
pop.querySelector('.close').onclick=()=>pop.hidden=true
el('mode').onclick=()=>{auto=!auto;delay=auto?240:0;update();note(auto?'全自动 · 再点可接管':'半自动 · 轮到你时选择指令')}
el('speed').onclick=()=>{speed=speed===1?2:speed===2?.25:speed===.25?.5:1;update();note(speed+'× 播放速度')}
el('pause').onclick=pause
el('art').onclick=()=>{if(topUI.hidden&&ready)pause();else if(!pop.hidden)pop.hidden=true}
document.addEventListener('visibilitychange',()=>{if(document.hidden&&ready&&!s.outcome&&!stopped)pause()})
window.addEventListener('keydown',e=>{
 if(e.repeat||!ready)return
 if([' ','Escape','p'].includes(e.key)){
  e.preventDefault();if(!s.outcome)stopped?resume():pause()
 }else if(e.key==='r')reset()
 else if(!a&&!s.turn&&!auto&&!stopped&&'123456'.includes(e.key))play(['punch','shield','chase','kick','palm','ult'][+e.key-1])
})
;(async()=>{
 try{
  await Promise.all([field.init().catch(()=>field.init(true)),bus.prepare().catch(()=>{bus.enabled=false})])
  ready=true;reset();field.render(s,null,0,fx);el('loader').hidden=true
  requestAnimationFrame(frame)
 }catch(e){console.error(e);el('loading').innerText='加载未完成，点此重试';el('loading').onclick=()=>location.reload()}
})()
