const W=1672,H=941,pi=Math.PI,TAU=pi*2
const clip=(x,l=0,h=1)=>Math.min(h,Math.max(l,x)),ramp=(x,l,h)=>clip((x-l)/(h-l)),mix=(a,b,t)=>a+(b-a)*t,out=t=>1-(1-t)**3,sm=t=>t*t*(3-2*t),rnd=n=>Math.abs(Math.sin(n*12.9898+2.87)*43758.54)%1
const team='team',act='actors',ex='extras',rush='rush',KF='kickframes'
const moods={kick:0x37ecff,palm:0xff9830,ult:0x1ecaff}
class Field{
 async init(reduced=false){
  const last=this.p;const p=this.p=new PIXI.Application()
  const test=document.createElement('canvas')
  const gl=test.getContext('webgl2',{failIfMajorPerformanceCaveat:true})
  const dbg=gl?.getExtension('WEBGL_debug_renderer_info')
  const soft=reduced||!gl||!!(dbg&&/swiftshader|llvmpipe|software/i.test(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL)))
  gl?.getExtension('WEBGL_lose_context')?.loseContext()
  const backend=soft?'canvas':'webgl'
  await p.init({width:W,height:H,resolution:soft?.86:1,autoStart:false,background:0x1481cd,preference:backend,antialias:false,powerPreference:'high-performance'})
  this.mode=soft?'Canvas':'WebGL'
  
  if(last){last.destroy(true,{children:true});document.querySelector('#art').replaceChildren(p.canvas)}else document.querySelector('#art').appendChild(p.canvas)
  this.camera=new PIXI.Container();p.stage.addChild(this.camera)
  this.sky=new PIXI.Sprite();this.ground=new PIXI.Graphics();this.layer=new PIXI.Container();this.ink=new PIXI.Graphics();this.camera.addChild(this.sky,this.ground,this.layer,this.ink)
  this.tex={};this.pool=[]
  await Promise.all(['plate','lake','kick','palm','ultimate','focus','beam',...Object.keys(atlas)].map(async name=>{
   let src=await PIXI.Assets.load(name+'.webp')
   this.tex[name]=atlas[name]?atlas[name].map(r=>new PIXI.Texture({source:src.source,frame:new PIXI.Rectangle(...r)})):src
   if(!soft)p.renderer.texture?.initSource?.(src.source)
  }))
 }
 back(k,zoom=1,anchorX=836,anchorY=470){
  let s=this.sky;s.texture=this.tex[k];s.width=W*zoom;s.height=H*zoom;s.x=anchorX*(1-zoom);s.y=anchorY*(1-zoom)
 }
 sprite(name,i,x,y,height,alpha=1,rot=0,ax=.5,ay=1){
  let s=this.pool[this.used++]
  if(!s){s=new PIXI.Sprite();this.pool.push(s);this.layer.addChild(s)}
  s.visible=true;s.texture=this.tex[name][i];s.anchor.set(ax,ay);s.position.set(x,y)
  s.scale.set(height/s.texture.height);s.alpha=clip(alpha);s.rotation=rot;s.tint=0xffffff
  return s
 }
 shadow(x,y,w,opacity=.42){
  this.ground.ellipse(x,y,w,Math.max(8,w*.18)).fill({color:0x133162,alpha:opacity})
 }
 glint(x,y,h,g=this.ground,c=0xffffff){
  if(h<1)return
  g.poly([x-h,y,x-h*.14,y-h*.12,x,y-h*1.48,x+h*.14,y-h*.12,x+h,y,x+h*.14,y+h*.12,x,y+h*1.48,x-h*.14,y+h*.12]).fill(c)
 }
 water(time){
  for(let i=0;i<18;i++){
   let x=620+rnd(i)*620,y=224+rnd(i+19)*104
   this.glint(x,y,Math.max(0,Math.sin(time*.003+i*2)**8*10))
  }
  for(let i=0;i<26;i++){
   let x=440+rnd(i)*123,y=(time*.28+rnd(i)*143)%140
   this.ground.moveTo(x,134+y).lineTo(x-1,144+y).stroke({color:0xffffff,width:3,alpha:.32})
  }
  for(let i=0;i<16;i++){let f=(time*.001+rnd(i))%1;this.ground.circle(440+155*rnd(i+5),277-f*38,2+f*4).fill({color:0xffffff,alpha:1-f})}
 }
 ring(x,y,rx,ry,color,width=5,alpha=1,dashed=false,g=this.ground){
  if(rx<1||ry<1||alpha<=0||width<.1)return
  if(!dashed)g.ellipse(x,y,rx,ry)
  else for(let i=0;i<24;i++){
   let a=i*TAU/24
   g.moveTo(x+rx*Math.cos(a),y+ry*Math.sin(a)).lineTo(x+rx*Math.cos(a+.168),y+ry*Math.sin(a+.168))
  }
  g.stroke({width,color,alpha})
 }
 streaks(x,y,t,c=0xffffff,k=1){
  if(!this.fx)return
  let g=this.ink
  for(let i=0;i<68;i++){
   let a=rnd(i)*TAU,cs=Math.cos(a),sn=Math.sin(a),r=420+((rnd(i+17)*800+t*1.25)%800)
   let l=130+500*rnd(i+45),w=rnd(i+8)*8+1
   g.poly([x+cs*r,y+sn*r*.77,x+cs*(r+l)-sn*w,y+sn*(r+l)*.77+cs*w,x+cs*(r+l),y+sn*(r+l)*.77]).fill({color:c,alpha:(.18+.67*rnd(i+10))*k})
  }
 }
 pop(x,y,t,power=1,c=0xffb220){
  if(t<0||t>540||!this.fx)return
  let g=this.ink,f=t/540,r=power*(1+out(f)*165)
  if(t<150){
   for(let j=0;j<3;j++){
    let pts=[]
    for(let i=0;i<34;i++){let a=i*pi/17,v=(i%2===0?.32:.8+rnd(i)*.54)*(1-t/156)*power*(152-j*38);pts.push(x+v*Math.cos(a),y+v*Math.sin(a))}
    g.poly(pts).fill([0x541624,c,0xffffff][j])
   }
  }
  this.ring(x,y,r*1.4,r*1.22,c,13*(1-f),.75*(1-f),false,g)
  this.ring(x,y,r*1.32,r*1.16,0xffffff,7*(1-f),1-f,false,g)
  for(let i=0;i<25;i++){
   let a=TAU*rnd(i),cs=Math.cos(a),sn=Math.sin(a),l=r*(.85+1.2*rnd(i+16)),xx=x+cs*l,yy=y+sn*l+f*f*145,dx=cs*power*(70-58*f),dy=sn*power*(70-58*f)
   g.poly([xx+dx,yy+dy,xx+sn*6,yy-cs*6,xx-dx*.4,yy-dy*.4,xx-sn*6,yy+cs*6]).fill({color:i%3?0xffffcf:c,alpha:1-f})
  }
 }
 dust(x,y,t,size=1){
  if(t<0||t>520||!this.fx)return
  let f=t/520,g=this.ink
  for(let i=0;i<13;i++){
   let dx=(i%2?1:-1)*(.45+rnd(i))*out(f)*176*size,dy=-(80+rnd(i+45)*130)*4*f*(1-f)*size
   let u=x+dx,v=y+dy,w=3+rnd(i+2)*14
   if(i%3===0)g.poly([u-w,v,u+w*.3,v-w,u+w,v+w*.4,u-w*.45,v+w]).fill({color:0x9a5427,alpha:1-f}).stroke({color:0x321910,width:2,alpha:1-f})
   else g.ellipse(u,v*.32+y*.68,(16+w)*size,(14+w)*size).fill({color:0xffebbf,alpha:.78*(1-f)}).stroke({color:0xac642c,width:3,alpha:1-f})
  }
 }
 energy(x,y,r,t,c){
  let g=this.ink
  if(r<1||!this.fx)return
  if(this.fx){
   for(let j=0;j<6;j++)g.circle(x,y,r*(2.3-j*.22)).fill({color:c,alpha:.07+j*.022})
   for(let i=0;i<10;i++){
    let a=i*2.4+t*.007,l=r*(1.1+rnd(i)*1.4),b=a+1.2
    g.moveTo(x+l*Math.cos(a),y+l*Math.sin(a)).quadraticCurveTo(x+l*.86*Math.cos(b),y+l*.86*Math.sin(b),x+r*.85*Math.cos(b+.45),y+r*.85*Math.sin(b+.45)).stroke({width:4+i%5,color:i%2?0xffffff:c,alpha:.93})
   }
   this.glint(x,y,r*1.91,g)
  }
  g.circle(x,y,r).fill(c).circle(x,y,r*.84).fill(0xfffff7)
 }
 bar(i,x,y,s){
  let g=this.ink,w=i===3?130:i===0?111:102,p=s.hp[i]/cast[i][1],col=i<3?0x97ec10:0xff3c19
  g.roundRect(x-w/2-3,y-12,w+6,24,10).fill(0xfff9eb).roundRect(x-w/2,y-9,w,18,8).fill(0x261516)
  if(p>0)g.roundRect(x-w/2+4,y-5,Math.max(3,(w-8)*p),10,4).fill(col)
 }
 ward(x,y,t){
  let g=this.ink,r=72+4*Math.sin(t/90)
  if(this.fx)for(let i=0;i<3;i++)g.ellipse(x,y,r*1.7+i*6,r*2.15+i*6).fill({color:0x1dabff,alpha:.08}).stroke({color:i===0?0xffffff:0x52f7ff,width:6-i,alpha:.95-i*.22})
  let a=x+75,b=y+44;g.poly([a,b-45,a+41,b-31,a+36,b+11,a,b+46,a-36,b+11,a-41,b-31]).fill(0x138ce0).stroke({color:0xffffff,width:6})
  g.moveTo(a,b-27).lineTo(a,b+23).stroke({color:0xabf6ff,width:8})
 }
 base(s,a,time){
  this.back('plate');this.water(time)
  const g=this.ground,f=this.ink,bob=Math.sin(time/250)
  const z=cast.map((ar,i)=>({x:ar[3],y:ar[4],h:ar[5],file:team,id:i,rot:0,alpha:1,air:0,base:ar[4]}))
  if(!a&&!s.outcome){
   let m=z[s.turn],e=z[s.target];
   if(m&&s.hp[s.turn]){this.ring(m.x,m.y-20,178,46,0xffeb07,18,.89);this.ring(m.x,m.y-20,179,47,0xffffee,5)}
   if(e)this.ring(e.x,e.y-17,e.h*.66,22+e.h*.08,0xee421d,11,.97,true)
  }
  let t=a?.t||0,src=a&&z[a.who],d=a&&z[a.to],k=a?.k,hit=a?.cfg.hit
  if(a&&k==='shield'){
   Object.assign(src,{file:ex,id:2,h:316})
   this.dust(src.x,src.y,t-80)
   if(this.fx)this.ring(src.x,src.y-70,360*out(t/680),170*out(t/680),0x85ffff,11,1-t/680,false,f)
  }else if(a&&moods[k]){
   const prep=t<180,back=ramp(t,a.cfg.len-250,a.cfg.len)
   if(prep){Object.assign(src,{file:act,id:1,h:333});this.dust(src.x,src.y,t)}
   else {this.dust(src.x,src.y,t-a.cfg.len+265);if(back<.52)Object.assign(src,{file:act,id:1,h:335})}
  }else if(a){
   let cross=k==='chase',hr=cross?546:hit,dt=t-hit
   let sign=a.who<3?1:-1
   let fwd=out(ramp(t,92,hit)),ret=sm(ramp(t,hr+86,a.cfg.len-32)),f1=fwd*(1-ret)
   let front=[161,130,151,171,98,93][a.to],cx=d.x-sign*front,cy=d.y-d.h*.52
   let h1=[330,293,298,245,169,185][a.who],len=[.62,.5,.67,.85,.86,.86][a.who]
   let close=hr+105,wind=t<106||t>close+115,attack=t>=hit-49&&t<=close,from=cast[a.who]
   let pose
   if(k==='punch'||cross){
    pose=wind?[act,1]:attack?(cross&&t>390&&t<510?[ex,1]:[act,2]):(t<hit-95?[ex,0]:[ex,1])
   }else if(k==='jade')pose=attack?[team,8]:[ex,9]
   else if(k==='pan')pose=attack?[team,7]:[team,2]
   else pose=attack?[ex,5]:wind?[ex,7]:[act,6]
   let h=h1*(k==='jade'&&attack?1.09:1)
   Object.assign(src,{file:pose[0],id:pose[1],h})
   if(t>a.cfg.len-46)Object.assign(src,{file:team,id:a.who,h:from[5]})
   let extra=(cross&&t>389&&t<546)?Math.sin((t-389)/157*pi)*95:0
   src.x=mix(from[3],cx-sign*(h*len+extra),f1)-sign*28*Math.sin(ramp(t,0,125)*pi)
   src.base=mix(from[4],d.y+18,f1)
   src.y=mix(from[4],cy+h*([.56,.76,.68,.56,.56,.56][a.who]),f1)-Math.sin(fwd*pi)*78-Math.sin(ret*pi)*35
   if(this.fx&&f1>0&&f1<.98){
    this.dust(from[3],from[4],t-83,.84)
    for(let j=0;j<5;j++){let x=src.x-sign*(90+j*19),y=src.y-(.2+.16*j)*h
     g.poly([x,y,x-sign*(130+100*rnd(j)),y+sign*34,x,y+7]).fill({color:0xfffbd0,alpha:.78})}
   }
   for(let h of a.hits)if(t>=h.at)this.pop(cx,cy,t-h.at,k==='claw'?1.1:.85,a.guard?0x52eaff:0xffb81a)
  }
  for(let i=0;i<6;i++){
   let u=z[i],h=a?.hits.findLast(v=>v.i===i&&v.done)
   if(!s.hp[i]&&!h)continue
   if(h){
    let age=t-h.at,p=clip(age/410),away=i>=3?1:-1
    if(age<300||!s.hp[i]){
     if(i===0)Object.assign(u,{file:act,id:3,h:351})
     if(i===1)Object.assign(u,{file:ex,id:8})
     if(i===2)u.rot=-.18
     if(i>=3)Object.assign(u,{file:act,id:7,h:u.h*.83})
    }
    let flight=clip((age-48)/338);u.x+=away*Math.sin(flight*pi)*(a.guard?16:67)
    u.air=Math.sin(pi*flight)*(a.guard?7:83);u.y-=u.air;u.rot+=away*.24*Math.sin(p*pi)
    if(!s.hp[i]){u.alpha=1-ramp(age,125,340);u.y-=105*p;u.rot+=away*p*.8}
    if(moods[k]&&t>a.cfg.len-300&&s.hp[i]){this.dust(u.x,u.y,t-a.cfg.len+300,.84)}
   }
   this.shadow(u.x-14,u.base-13,Math.min(u.h*.55,161),u.alpha*.52)
  }
  for(let i of [1,4,3,5,2,0].filter(i=>i!==a?.who).concat(a?[a.who]:[])){
   let u=z[i];if(!s.hp[i]&&!a?.hits.some(h=>h.i===i))continue
   if(!u.alpha)continue
   let breath=Math.sin(time*.005+i*2),hero=i===0
   if(a&&i===a.who&&t>130&&t<hit-36&&k!=='shield'&&!moods[k]&&this.fx){
    for(let j=3;j>0;j--)this.sprite(u.file,u.id,u.x+(i>=3?1:-1)*j*40,u.y,u.h,.28-j*.06)
   }
   this.sprite(u.file,u.id,u.x,u.y,u.h+breath*3,u.alpha,u.rot+(!a||i!==a.who?breath*.008:0))
   if(s.guard&&i<3)this.ward(u.x,u.y-u.h*.45,time)
   if(!a||a.who!==i)this.bar(i,cast[i][6],cast[i][7],s)
  }
  this.shadow(761,687,77,.48)
  this.sprite(team,6,757,693-Math.max(0,Math.sin(time*.006))*20,150,1,bob*.039)
  if(!a&&!s.outcome&&s.turn===0){
   let y=239+6*bob
   f.poly([506,y,550,y,528,y+30]).fill(0xffd300).stroke({color:0x2a1608,width:4,join:'round'})
   f.poly([579,285,596,277,606,315,596,317]).fill(0xffde03).stroke({width:4,color:0x21120b})
   f.poly([613,320,637,291,649,307,622,328]).fill(0xffde03).stroke({width:4,color:0x21120b})
   if(s.target===3){
    let pts=[];for(let i=0;i<14;i++){let u=TAU*i/14,rr=i%2?28:40;pts.push(1038+rr*Math.cos(u),290+rr*Math.sin(u))}
    f.poly(pts).fill(0xf13519).stroke({width:5,color:0xffffff})
    f.moveTo(1033,271).lineTo(1040,295).stroke({width:9,color:0xffffff}).circle(1043,305,5).fill(0xffffff)
   }
  }
 }
 skill(a,s){
  const {t,k,cfg,to}=a,dt=t-cfg.hit,g=this.ink,F=this.fx,c=moods[k],v=ramp(t,180,cfg.hit)
  let zoom=.034*Math.sin(v*pi),fade=ramp(t,cfg.len-385,cfg.len-280)
  this.back('lake',1.15+zoom)
  let j=to===3?1:.82
  if(k==='kick'){
   if(dt<0){
    let seq=[[180,0,331,807,440],[255,0,336,789,447],[306,1,402,706,468],[398,1,524,635,492],[468,2,596,630,516],[552,3,702,635,518],[620,3,785,668,525]]
    let i=seq.findIndex(p=>p[0]>t);if(i<1)i=1
    let b=seq[i-1],e=seq[i],m=sm(ramp(t,b[0],e[0]))
    let x=mix(b[2],e[2],m),y=mix(b[3],e[3],m),h=mix(b[4],e[4],m)
    this.shadow(406,810,190,.42)
    this.sprite(rush,6,1390,666,353*j)
    if(F){
     this.streaks(1110,360,t,0xffffff,.77)
     this.dust(333,797,t-240,1.8)
     if(t>306){
      for(let q=3;q>0;q--)this.sprite(KF,b[1],x-51*q,y+17*q,h,.32-.07*q)
      for(let q=0;q<3;q++)g.moveTo(72,784-q*9).quadraticCurveTo(677,605-q*23,x+h*.43,y-h*.61).stroke({color:[0x00aefe,0x96ffff,0xffffff][q],width:46-q*14,alpha:.87})
     }
    }
    this.sprite(KF,b[1],x,y,h)
   }else if(dt<515){
    let p=clip((dt-69)/446)
    this.back('kick',1.015+.055*out(p),1120,372)
    this.pop(1162,355,dt,1.83)
    this.streaks(1162,355,t,0xffffff,.55)
    if(F)this.glint(1168,362,60+27*Math.sin(dt*.03),g)
   }else{
    let p=ramp(dt,515,810)
    this.shadow(441,817,184,.52)
    this.sprite(KF,p<.33?4:5,660-260*out(p),573+235*out(p),436)
    this.sprite(rush,p<.6?7:8,1260+180*out(p),389+325*p*p,307*j,(s.hp[to]?1:1-p),p*.44)
    this.dust(1432,686,dt-687,1.3);this.dust(372,798,dt-610,1.38)
   }
  }
  if(k==='palm'){
   if(dt<0){
    this.shadow(438,835,270)
    this.sprite(rush,6,1362,718,360*j)
    let f=t<310?0:t<683?4:5
    this.sprite(rush,f,f===5?568:476,833,579)
    this.energy(f===5?990:299,f===5?423:522,18+v*138,t,c)
    this.streaks(420,533,-t,c,.66)
    this.dust(223,803,t-207)
   }else if(dt<550){
    this.back('palm',1.02+.065*out(clip(dt/550)),1140,465)
    this.pop(1230,371,dt,1.7,c);this.streaks(990,420,t,0xffea7b,.68)
    if(F)for(let q=0;q<4;q++){
     let l=(t*.0028+q*.25)%1
     this.ring(1015,446,70+l*415,70+l*415,q%2?c:0xfffac7,14*(1-l),1-l,false,g)
    }
   }else{
    let p=ramp(dt,550,696)
    this.sprite(rush,5,564,839,519)
    this.sprite(rush,7,1292+p*172,574,325,1-p*.65,p*.5)
    this.energy(938,462,140*(1-p),t,c)
   }
  }
  if(k==='ult'){
   if(t<598){
    this.sprite(rush,4,526,842,594);this.sprite(rush,6,1382,689,372)
    this.energy(339,536,ramp(t,175,600)*148,t,c);this.streaks(382,470,-t,0xe5ffff)
    this.dust(188,820,t-231,1.3)
   }else if(dt<0){
    let p=ramp(t,598,1240);this.back('focus',1.025+.1*sm(p),1280,561)
    this.energy(1330,485,28+130*p*p,t,c)
    if(F){
     this.glint(916-81*p,304,79*clip(Math.sin(p*pi)),g)
     this.streaks(1320,492,-t,0xc7ffff)
     for(let n=0;n<6;n++){
      let ang=n+Math.sin(t*.01),l=395
      g.moveTo(1330,485)
      for(let i=1;i<8;i++){
       let r=l*i/7,off=ang+rnd(i+n*2+(t/65|0))*.46
       g.lineTo(1330+r*Math.cos(off),485+r*Math.sin(off))
      }
      g.stroke({width:3,color:0xf3ffff,alpha:.84})
     }
    }
   }else if(dt<788){
    this.back('ultimate',1.0+.04*(1-out(ramp(dt,0,675))),1184,524)
    if(F){
     this.streaks(1184,524,t,0xdcffff,.56)
     this.glint(1184,526,92+38*Math.sin(t*.04),g)
     this.glint(742,334,32+23*Math.sin(t*.05),g)
     for(let q=0;q<4;q++){
      let l=(t*.002+q*.25)%1
      this.ring(1185+l*592,515-144*l,34+l*125,41+l*263,q%2?c:0xffffff,13*(1-l),1-l,false,g)
     }
    }
   }else if(dt<1120){
    this.back('beam',1.07-.07*ramp(dt,788,1116))
    this.streaks(1465,180,t,0xf2ffff)
    this.pop(1455,196,dt-852,1.32,c)
   }else{
    let v=dt-1120,p=ramp(v,0,449)
    this.back('lake',1+.04*p)
    this.sprite(rush,5,301,774,311)
    for(let i=0;i<3;i++)if(a.hits.some(h=>h.i===i+3)){
     this.sprite(rush,8,1009+i*199+100*p,532+i*86-179*out(p),176,1-.86*p,-p*.65)
    }
    this.pop(1180,507,v,2.76,c);this.dust(1217,661,v,2.8)
    if(F)for(let q=0;q<4;q++){
     let l=out(ramp(v,q*45,600))
     this.ring(1147,517,l*1145,l*333,q%2?0x42eaff:0xffffff,51*(1-l),1-l,false,g)
    }
   }
  }
  if(F&&fade>0)g.rect(0,0,W,H).fill({color:0xfffced,alpha:fade*.94})
 }
 render(s,a,time,fx){
  this.used=0;this.fx=fx;this.ground.clear();this.ink.clear()
  const t=a?.t||0,k=a?.k,dt=t-(a?.cfg.hit||0)
  let special=moods[k]&&t>=180&&t<a.cfg.len-280
  if(special)this.skill(a,s);else this.base(s,a,time)
  let amp=0,flash=0
  if(a&&fx){
   let since=k==='chase'&&t>=546?t-546:dt
   if(k==='ult'&&dt>=1120)since=dt-1120
   if(since>=0){
    amp=(special?21:7)*(1-ramp(since,0,190))
    flash=(special?.77:.19)*(1-ramp(since,0,93))
   }
   if(moods[k]){
    if(t<240)flash=Math.max(flash,.68*(1-clip(Math.abs(t-180)/60)))
    if(t>=a.cfg.len-280)flash=.89*(1-ramp(t,a.cfg.len-280,a.cfg.len-105))
   }
  }
  if(flash>0)this.ink.rect(0,0,W,H).fill({color:0xffffee,alpha:flash})
  let z=1+amp/435
  this.camera.pivot.set(836,470);this.camera.position.set(836+amp*Math.sin(t*.201),470+amp*.69*Math.cos(t*.164));this.camera.scale.set(z)
  for(let j=this.used;j<this.pool.length;j++)this.pool[j].visible=false
  this.p.render()
 }
}
