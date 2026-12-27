'use strict'
const $=id=>document.getElementById(id)
const scene=$('scene'),stage=$('stage'),fx=$('effects'),actions=$('actions'),book=$('book')
const zones={lake:{name:'回声湖',time:15,obj:'蓝螺壳',img:'shell',benefit:'首战多一层护甲，可抵消 5 点伤害。'},ridge:{name:'风蚀岭',time:30,obj:'旧望远镜',img:'scope',benefit:'看清岩蟹的软肋，第一拳额外造成 6 点伤害。'}}
const steps=['探索','感气','修炼','初战']
let S,mode,job,motion,beforeFight,beep=false,audio,toastId,breath=0,hear=0,last=0,lastCue=-1
$('face').innerHTML=sprite('hero')
for(let k of ['journal','close','sun']) $(k).innerHTML=icon(k)
$('sound').innerHTML=icon('mute')
function tone(hz=510,len=.09,type='sine',to=hz/1.25){
 if(!beep||!window.AudioContext)return
 try{
   if(!audio)audio=new AudioContext()
   if(audio.state==='suspended')audio.resume()
   let a=audio.createOscillator(),v=audio.createGain(),t=audio.currentTime
   a.type=type;a.frequency.value=hz;a.frequency.exponentialRampToValueAtTime(to,t+len)
   v.gain.setValueAtTime(.055,t);v.gain.exponentialRampToValueAtTime(.0001,t+len)
   a.connect(v).connect(audio.destination);a.start(t);a.stop(t+len)
 }catch(e){}
}
$('sound').onclick=()=>{
 beep=!beep;Duel.audioChoice(beep)
 $('sound').innerHTML=icon(beep?'sound':'mute')
 $('sound').title=beep?'关闭音效':'开启音效'
 $('sound').setAttribute('aria-label',$('sound').title)
 tone();toast(beep?'音效已开启':'已静音')
}
function clock(n=S.t){return String(Math.floor(n/60)).padStart(2,'0')+':'+String(n%60).padStart(2,'0')}
function record(desc){S.logs.push([clock(),desc]);hud()}
function hud(){
 $('time').textContent=clock()
 $('power').textContent=S.p
 $('hp').textContent=S.hp+' / 30'
 $('hbar').style.width=(S.hp/30*100)+'%'
 $('qbar').innerHTML=[1,2,3,4].map(n=>'<i class="'+(S.q>=n?'full':'')+'"></i>').join('')
 $('qtxt').textContent=S.awake?S.q+' / 4':'未觉醒'
 if($('ehp')){
  $('ehp').textContent=S.e+' / '+S.max
  $('ebar').style.width=100*S.e/S.max+'%'
 }
}
function toast(txt,ms=2100){
 clearTimeout(toastId);$('toast').textContent=txt;$('toast').classList.toggle('on',!!txt)
 if(txt)toastId=setTimeout(()=>{$('toast').classList.remove('on')},ms)
}
function reset(){
 Duel.close()
 job=motion=beforeFight=null
 S={t:480,p:5,q:0,hp:30,awake:false,logs:[],x:48,y:79,found:false,guard:0,scout:0}
 record('星月山，校庆合照。快门一响，你掉在陌生的残骸旁。战斗力 5。')
 map()
}
function change(next){
 mode=next;job=motion=null;toast('');stage.innerHTML='';fx.innerHTML=''
 scene.dataset.map=mode==='map'?'1':'0'
 scene.classList.toggle('ridge',!!S.zone&&S.zone==='ridge')
 scene.classList.toggle('focus',mode==='sense'||mode==='breath')
 $('place').innerHTML=icon('marker')+'拿美星 · '+(mode==='map'?'南部群岛':zones[S.zone].name)
 stage.style.cursor=mode==='walk'?'crosshair':'default'
 hud()
}
function later(seconds,fn){job={seconds,fn}}
function panel(n,title,desc,note,buttons){
 $('steps').innerHTML=steps.map((label,i)=>'<span class="'+(i<n?'done':i===n?'current':'')+'">'+(i<n?'✓ ':'')+label+'</span>').join('')
 $('narrative').innerHTML='<h1>'+title+'</h1><p>'+desc+'</p>'+(note?'<div class="note">'+icon('radar')+'<span>'+note+'</span></div>':'')
 actions.classList.toggle('end',n===4)
 actions.replaceChildren()
 buttons.forEach(([label,detail,ic,fn,style],i)=>{
  let b=document.createElement('button')
  b.className=style==='plain'?'plain':'item '+(style||(i===0?'main':''))+(detail?'':' center')
  b.innerHTML=style==='plain'?label:'<b>'+(ic?icon(ic):'')+label+'</b>'+(detail?'<small>'+(/分钟/.test(detail)?icon('clock'):'')+detail+'</small>':'')
  b.disabled=!fn
  b.onclick=()=>{tone(540,.065);fn?.()}
  actions.appendChild(b)
 })
}
function tag(id,content,css,x,y,cls='div'){
 let d=document.createElement(cls)
 d.id=id;d.className=css;d.style.left=x+'%';d.style.top=y+'%';d.innerHTML=content;stage.appendChild(d);return d
}
function actor(k,x,y,style='',name=''){
 return tag(k,(name?'<div class="name">'+name+'</div>':'')+'<div class="body">'+sprite(k)+'</div>','mob '+style,x,y)
}
function decor(css,html){let d=document.createElement('div');d.className=css;d.innerHTML=html;stage.appendChild(d);return d}
function map(){
 change('map')
 let quick=tag('quick',icon('bolt')+'直达首战','',0,0,'button');quick.onclick=battleSample
 for(let [x,y] of [[7,25],[52,13],[37,8],[79,90],[13,88],[91,69],[70,16],[30,92],[57,39]]){
   let d=tag('','','wake',x,y);d.style.animationDelay=-x/21+'s'
 }
 actor('hero',44,76,'small')
 decor('mapname','坠落点');decor('compass','N')
 for(let [z,x,y] of [['lake',23,39],['ridge',78,31]]){
  let d=tag('pin-'+z,'<b>'+icon(z)+zones[z].name+'</b><i></i>','path',x,y,'button')
  d.onclick=()=>{tone();go(z)}
 }
 panel(0,'我跌咗去边度？','上一秒还在星月山天文台拍合照。现在，身边只剩一截冒烟的机翼。<strong>同学们呢？</strong>','湖边像是有人在喊，岭上有座旧天线。',[
  ['去回声湖','步行 15 分钟','lake',()=>go('lake')],
  ['上风蚀岭','步行 30 分钟','ridge',()=>go('ridge')]
 ])
}
function go(z){
 if(mode!=='map')return
 mode='travel'
 stage.querySelectorAll('button').forEach(el=>el.disabled=true)
 actions.querySelectorAll('button').forEach(el=>el.disabled=true)
 let el=$('hero');el.classList.add('walk')
 let coords=z==='lake'?[[44,76],[45,66],[33,58],[29,50],[23,45]]:[[44,76],[45,66],[58,53],[76,46],[80,33]]
 el.animate?.(coords.map(([x,y])=>({left:x+'%',top:y+'%'})),{duration:1050,easing:'linear',fill:'forwards'})
 later(1.08,()=>{
  S.zone=z;S.t+=zones[z].time;S.x=20;S.y=83
  record('步行 '+zones[z].time+' 分钟，抵达'+zones[z].name+'。')
  walk()
 })
}
function walk(){
 change('walk')
 actor('hero',S.x,S.y)
 let z=zones[S.zone]
 if(!S.found)tag('extra','<span>'+z.obj+'</span>'+sprite(z.img),'pick',46,69,'button').onclick=()=>move(46,68,loot)
 tag('pass','<span>校庆胸牌</span>'+sprite('badge'),'pick',79,86,'button').onclick=()=>move(79,85,badge)
 panel(0,S.found?'捡到了'+z.obj:'草丛里有条红挂绳',S.found?z.benefit+' 红挂绳还在草丛里。':(S.zone==='lake'?'瀑布的回声像极了人声。':'天线早断了，底下有件旧器材。')+'草丛边露出一张熟悉的<strong>校庆胸牌</strong>。','点草地自由走动，点物件可走过去查看。',[
   ['捡起胸牌','用时 2 分钟','sight',()=>move(79,85,badge)],
   ...(S.found?[]:[['查看'+z.obj,'用时 3 分钟','radar',()=>move(46,68,loot)]])
 ])
}
function loot(){
 if(S.found)return
 S.found=true;S.t+=3;S.guard=S.zone==='lake'?5:0;S.scout=S.zone==='ridge'?6:0
 let z=zones[S.zone]
 record('取走'+z.obj+'。'+z.benefit);walk();tone(340,.21,'sine',930)
}
function badge(){
 S.t+=2;record('胸牌背面写着阿健的花名。星月山上，他就站在你身后。')
 change('badge')
 actor('hero',60,81)
 decor('bubble','「阿健？喂！听唔听到啊？」')
 panel(1,'这张胸牌是阿健的','你喊到喉咙发干。风停下来，除了自己的心跳，竟然还有一阵<strong>很轻的搏动</strong>。','试着闭上眼，分清两道心跳。',[
  ['闭眼感应','','radar',sense]
 ])
}
function move(x,y,cb){
 if(mode!=='walk')return
 const dx=x-S.x,dy=y-S.y
 let e=$('hero')
 e.firstElementChild.style.scale=dx<0?'-1 1':'1 1'
 e.classList.add('walk')
 $('walkring')?.remove()
 tag('walkring','','walkring',x,y)
 motion={x,y,dx,dy,duration:Math.max(.15,Math.hypot(dx,dy)/68),t:0,cb}
}
stage.onclick=e=>{
 if(mode!=='walk'||e.target.closest('button'))return
 const r=stage.getBoundingClientRect(),x=100*(e.clientX-r.left)/r.width,y=100*(e.clientY-r.top)/r.height
 if(y<53){toast('点下方草地移动，或直接点物件。');return}
 move(Math.max(9,Math.min(91,x)),Math.max(62,Math.min(y,93)))
}
function sense(){
 change('sense');actor('hero',50,89)
 decor('prompt','哪一处像心跳一样连响两下？')
 const pick=S.zone==='lake'?2:0
 const hints=['水声渐远，只剩均匀的回响。','树叶沙沙响，跟着风在动。','远处的水声，一阵接着一阵。']
 hear=0;tone(110,.2,'sine',42)
 for(let [i,x,y]of[[0,19,62],[1,50,49],[2,81,62]]){
  let d=tag('pulse'+i,'<span>'+(pick===i?'咚咚…':i===1?'沙……':'哗……')+'</span>','sonar'+(pick===i?' live':''),x,y,'button')
  d.onclick=()=>{if(pick===i){senseOK()}else{tone(150);d.style.opacity='.42';toast(hints[i]);}}
 }
 panel(1,'风声、水声，还有……','你屏住呼吸。黑暗里浮起三圈波纹，只有一处<strong>连跳两下，停一停，又跳两下。</strong>','点那圈波纹，试着找出它的位置。',[
  ['再听一次','','sound',()=>{sense();tone(128,.23)}]
 ])
}
function senseOK(){
 S.awake=true;S.t+=3;S.q=1;record('第一次感到气。循着心跳，在草里找到一只蓝绒鸟。气 +1。')
 change('learned');tone(300,.44,'sine',1160)
 actor('hero',42,83,'aura')
 actor('bird',64,81,'','蓝绒鸟').style.width='10%'
 decor('bubble','「原来……呢种就系气？」')
 panel(2,'掌心有点热','草里钻出一只蓝绒鸟。闭着眼，你也能感觉到它往哪跳。你试着把自己的气引到掌心。','09:00 岩蟹开始觅食，吃饱后会更难对付。',[
  ['练习运气','20 分钟 · 战力 8','bolt',()=>training(20)],
  ['静坐修炼','60 分钟 · 战力 12','clock',()=>training(60)]
 ])
}
function training(minutes){
 change('breath');S.minutes=minutes;breath=0;lastCue=-1
 actor('hero',50,84,'aura')
 decor('', '<div id="meter"><div class="statname"><b id="pace">吸气</b><span>青色区域收气</span></div><div id="bar"><div id="zone"></div><div id="needle"></div></div></div>')
 panel(2,'让气停在掌心','跟着光标呼吸。进入<strong>青色区域</strong>时点「收气」，将多留住 1 格气。错过可再等一轮。','游戏内修炼 '+minutes+' 分钟，现实中只需一次呼吸。',[
  ['收气','','bolt',()=>finishTraining(true)],
  ['自动跟练','稳定获得 2 格气','radar',()=>finishTraining(false)]
 ])
}
function rhythm(t){return 1-Math.abs((t%4.4)/2.2-1)}
function finishTraining(byHand){
 if(mode!=='breath')return
 let score=byHand&&rhythm(breath)>=.515&&rhythm(breath)<=.865
 S.t+=S.minutes;S.long=S.t>=540;S.q+=score?3:2;S.p=S.minutes===20?8:12;S.e=S.max=S.long?38:26;S.atk=S.long?7:4;S.heavy=S.long?18:13
 S.round=0;S.hit=0;S.turn='me';S.spotted=false
 S.focusText=score?'精准收气，气 +3':(byHand?'气息有些散，气 +2':'自动跟练，气 +2')
 if(S.long)S.logs.push(['09:00','日头升高，赤甲岩蟹出巢觅食。'])
 record('修炼 '+S.minutes+' 分钟，战斗力 5 → '+S.p+'。'+S.focusText+'。')
 beforeFight=JSON.stringify(S);encounter();tone(235,.4,'triangle',890)
}
function encounter(){
 change('ready')
 Duel.open()
}
function battleSample(){
 S.zone='lake'; S.found=true; S.guard=5; S.p=8; S.t=523; S.e=S.max=26; S.atk=4; S.heavy=13
 S.awake=true; S.q=3; S.long=false; S.focusText='运气入门'
 S.logs.push(['08:15','首战快进 · 抵达回声湖。'],['08:18','捡到蓝螺壳，能挡住 5 点伤害。'],['08:23','感应到蓝绒鸟的气。'])
 record('修炼 20 分钟，战斗力 5 → 8。')
 beforeFight=JSON.stringify(S)
 encounter()
}
function finish(ending){
 Duel.close()
 change('end')
 let won=ending==='win',retreat=ending==='leave'
 let title=won?'第一战，赢了！':retreat?'带着蓝绒鸟脱险':'被击倒了'
 if(won){S.p+=1;S.t+=1;record('赤甲岩蟹逃回水里。首次实战，战斗力 +1。')}
 else if(retreat){S.t+=5;record('抱起小鸟隐入乱石，避开岩蟹。')}
 else record('岩蟹把你掀翻在地，失去了意识。')
 actor('hero',43,80,won?'aura':'')
 if(won||retreat)actor('bird',61,79,'').style.width='10%'
 if(won){tone(430,.38,'triangle',980);decor('bubble','「阿健……系咪你啊？」')}
 else if(retreat)decor('bubble','「好彩，大家都冇事。」')
 else decor('bubble','「只手……举唔起……」')
 panel(4,title,won||retreat?'胸牌背面有一行小字，<strong>「走散咗，就去最高嗰度等。」</strong>你抬头一看，北面的山顶也有一道气。':'视野渐渐变暗。你记起那两下搏动，是重击前的预兆。','序章结束 · 战斗力 5 → '+S.p+' · 体力 '+S.hp+'/30 · 用时 '+(S.t-480)+' 分钟',[
  ['查看本次手记','','journal',openBook],
  ['重试首战','保留修炼结果','replay',()=>{S=JSON.parse(beforeFight);encounter()}],
  ['从坠落点重新开始','','',reset,'plain']
 ])
}
function openBook(){
 $('pages').replaceChildren()
 for(const [stamp,text]of S.logs){
  let entry=document.createElement('div')
  entry.className='entry'
  entry.innerHTML='<time>'+stamp+'</time><span>'+text+'</span>'
  $('pages').append(entry)
 }
 $('resume').textContent=mode==='end'?'返回结局':'继续冒险'
 $('restart').textContent='重玩序章'
 book.showModal()
 $('pages').scrollTop=$('pages').scrollHeight
}
$('journal').onclick=openBook
$('resume').onclick=$('close').onclick=()=>book.close()
$('restart').onclick=()=>{
 if($('restart').textContent==='确认重玩'){book.close();reset()}
 else $('restart').textContent='确认重玩'
}
document.addEventListener('visibilitychange',()=>last=0)
function tick(now){
 let dt=last?Math.min(mode==='breath'?.25:1.1,(now-last)/1000):0;last=now
 if(!book.open&&!document.hidden&&!Duel.active){
  if(job){
   job.seconds-=dt
   if(job.seconds<=0){let f=job.fn;job=null;f()}
  }
  if(motion){
    let a=motion
    a.t+=dt;let s=Math.min(1,a.t/a.duration)
    S.x=a.x-a.dx*(1-s);S.y=a.y-a.dy*(1-s)
    $('hero').style.left=S.x+'%';$('hero').style.top=S.y+'%'
    if(s>=1){motion=null;$('hero').classList.remove('walk');$('walkring')?.remove();a.cb?.()}
  }
  if(mode==='sense'){
    const previous=hear;hear=(hear+dt)%2
    if((previous<.32&&hear>=.32)||hear<previous)tone(105,.21,'sine',45)
  }
  if(mode==='breath'){
   breath+=dt;let f=rhythm(breath)
   $('needle').style.left=(f*100)+'%'
   let i=f>.515&&f<.865?1:0
   if(i!==lastCue){lastCue=i;if(i)tone(425,.12,'sine',660)}
   let cue=i?'现在收气！':(breath%4.4)<2.2?'吸气':'呼气'
   if($('pace').textContent!==cue)$('pace').textContent=cue
  }
 }
 requestAnimationFrame(tick)
}
reset()
if(location.hash==='#battle'||new URLSearchParams(location.search).has('battle'))battleSample()
requestAnimationFrame(tick)
