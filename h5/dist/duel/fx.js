'use strict'
// Screen-space combat effects. Physics use seconds, artwork uses 1,000 units per viewport height.
function combatArt(canvas){
 const c=canvas.getContext('2d',{alpha:false})
 const src={},atlas={},T=Math.PI*2,rand=i=>{let a=Math.sin(i*231.45+21.56)*8442;return a-Math.floor(a)}
 const clip=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),lerp=(a,b,t)=>a+(b-a)*t
 const heroRects=[[13,0,360,399],[398,82,363,321],[763,90,491,226],[1,444,412,389],[418,444,445,346],[905,395,267,452],[0,852,351,402],[397,833,400,421],[828,849,426,342]]
 const crabRects=[[8,108,627,440],[595,35,651,458],[24,647,590,588],[617,672,621,509]]
 const cyan=['#19adff','#63fbff','#f0ffff'],flame=['#ff3214','#ff982b','#fffbab']
 let W=1000,H=1000,U=1000,Y=680,unit=1,dpr=1,box,now=0,ink=0,mild=false,ready=false,cap=2.25,slow=0
 const spritesReady=Promise.all(['heroAtlas','crabAtlas','battleBG','portrait2','shock'].map(k=>new Promise((resolve,reject)=>{
  const img=new Image();src[k]=img;img.onload=resolve;img.onerror=reject;img.src='./duel/'+k+'.webp'
 }))).then(()=>{
   for(const [k,rects] of [['heroAtlas',heroRects],['crabAtlas',crabRects]]){
    atlas[k]=rects.map(([x,y,w,h],n)=>{
     const pic=document.createElement('canvas');pic.width=w;pic.height=h
     const a=pic.getContext('2d')
     if(k==='crabAtlas'&&n<2){
      a.beginPath()
      if(n===0){a.moveTo(0,0);a.lineTo(564,0);a.lineTo(590,260);a.lineTo(w,321);a.lineTo(w,h);a.lineTo(0,h)}
      else {a.moveTo(0,0);a.lineTo(w,0);a.lineTo(w,h);a.lineTo(60,h);a.lineTo(5,360)}
      a.clip()
     }
     a.drawImage(src[k],x,y,w,h,0,0,w,h)
     return pic
    })
   }
   ready=true
 })
 function resize(){
  box=canvas.getBoundingClientRect()
  if(!box.width||!box.height)return
  dpr=Math.min(cap,window.devicePixelRatio||1,Math.sqrt(1650000/(box.width*box.height)))
  canvas.width=Math.round(box.width*dpr);canvas.height=Math.round(box.height*dpr)
  W=H*box.width/box.height;U=Math.min(W,1140);unit=U/1000
  Y=box.height<=505?685:box.height<690?652:682
  c.imageSmoothingEnabled=true;c.imageSmoothingQuality='medium'
 }
 // Reduce only internal resolution when frames run late. The HUD stays at native resolution.
 function budget(seconds){
  if(dpr<=1||seconds<.001||seconds>.4)return
  slow=seconds>.046?slow+1:Math.max(0,slow-2)
  if(slow>=10){cap=Math.max(1,dpr*.72);slow=0;resize()}
 }
 const size=()=>({W,H,Y,U})
 const rect=(x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(x,y,w,h)}
 const ring=(x,y,rx,ry,col,lw=3,ang=0)=>{
  if(rx<=0||ry<=0)return
  c.strokeStyle=col;c.lineWidth=lw;c.beginPath();c.ellipse(x,y,rx,ry,ang,0,T);c.stroke()
 }
 function poly(col,...p){
  c.fillStyle=col;c.beginPath();c.moveTo(p[0],p[1]);for(let i=2;i<p.length;i+=2)c.lineTo(p[i],p[i+1])
  c.closePath();c.fill()
 }
 function glow(x,y,r,col,opacity=1){
  if(r<=0)return
  let g=c.createRadialGradient(x,y,0,x,y,r)
  g.addColorStop(0,'#ffffff');g.addColorStop(.17,col+'e0');g.addColorStop(.54,col+'65');g.addColorStop(1,col+'00')
  c.save();c.globalAlpha*=opacity;c.globalCompositeOperation='lighter'
  rect(x-r,y-r,r*2,r*2,g);c.restore()
 }
 function ray(x,y,a,r,w,col,end=0){
  const p=Math.cos(a),q=Math.sin(a)
  poly(col,x+p*end-q*w,y+q*end+p*w,x+p*r,y+q*r,x+p*end+q*w,y+q*end-p*w)
 }
 function bolts(x,y,r,howMany,pal,seed,free=1){
  c.save()
  for(let n=0;n<howMany;n++){
   const a=(n/howMany+.1*rand(seed+n))*T
   c.save();c.translate(x,y);c.rotate(a)
   const path=new Path2D();path.moveTo(.14*r,0)
   for(let j=1;j<=7;j++)path.lineTo((j/7+rand(n*72+j+seed)*.16)*r,(rand(n*91-j+seed)-.5)*r*.37*free)
   c.lineWidth=unit*6;c.strokeStyle=pal[0]+'cc';c.stroke(path)
   c.lineWidth=unit*2.7;c.strokeStyle='#fff';c.stroke(path)
   c.restore()
  }
  c.restore()
 }
 function wind(x,y,intensity,up=false,shade='#d6ffff'){
  c.save();c.globalAlpha*=mild?intensity*.24:intensity
  let s=Math.floor(now*19)
  for(let i=0;i<62;i++){
   let a=i*57.5+s,side=rand(i+6)>.5?1:-1
   let start=rand(a)*1.4
   let w=(.8+rand(i)*4)*unit
   if(up){
    let xx=x+side*(.06+.5*rand(i+2))*W, yy=(1.25-start)*H
    poly(shade,xx,yy,xx+w,yy+H*.34,xx-w,yy+H*.38)
   }else{
    let yy=y+side*(.08+.43*rand(i+2))*H,xx=start*W
    poly(i%4?shade:'#071d47',xx,yy,xx-W*.26,yy+w,xx-W*.39,yy-w)
   }
  }
  c.restore()
 }
 function burstRays(x,y,level,pal=cyan){
  if(level<.01)return
  c.save();c.globalAlpha*=level*(mild?.22:1)
  const s=Math.floor(now*16)
  for(let i=0;i<83;i++){
   const a=i/83*T+.019*rand(i+s),rad=Math.min(W*.64/Math.max(.1,Math.abs(Math.cos(a))),H*.58/Math.max(.1,Math.abs(Math.sin(a))))
   const out=rad*1.4
   ray(x+out*Math.cos(a),y+out*Math.sin(a),a+Math.PI,out-rad*(.32+rand(i+s)*.54),unit*(4+rand(i)*20),i%3===0?'#071025':pal[i%3])
  }
  c.restore()
 }
 function background(air,dim,travel=0,zoom=1){
  const img=src.battleBG
  const bh=Math.max(1180,W*1.5)*zoom,bw=bh/1.5
  const by=lerp(Y-bh*.858,-bh*.036,air)
  const bx=lerp((W-bw)*.55,(W-bw)*.79,air)+travel*W*.05
  rect(-W,-H,3*W,H*3,'#102951')
  c.drawImage(img,bx,by,bw,bh)
  if(by+bh<H+20) c.drawImage(img,0,img.height-16,img.width,16,bx,by+bh-2,bw,H*1.4-by-bh)
  const g=c.createLinearGradient(0,H*.65,0,H*.83)
  g.addColorStop(0,'#08152e00');g.addColorStop(1,'#09182f')
  rect(-W,0,W*3,H*1.3,g)
  if(dim){c.save();c.globalAlpha=dim;rect(-W,-H,W*3,H*3,'#050e2e');c.restore()}
  if(air<.1){
   for(let i=0;i<28;i++){
    c.save();c.globalAlpha=.57-.16*Math.cos(i+now*2)
    let x=(rand(i*3)+now*.023*(1+i%3))%1*W,y=Y-(rand(i+712)*.35+.025*Math.sin(i+now))*H
    poly(i%3?'#ffec89':'#fafffd',x,y,x+unit*5,y-unit*3,x+unit*10,y-5*unit,x+unit*5,y+unit*2)
    c.restore()
   }
  }
 }
 function shadow(x,wide,air){
  if(air>.5)return
  c.save();c.translate(x,Y);c.scale(1,.124)
  const g=c.createRadialGradient(0,0,1,0,0,wide*.57)
  g.addColorStop(0,'#241433ab');g.addColorStop(.7,'#381c2f66');g.addColorStop(1,'#59253500')
  c.globalAlpha=1-2*air;rect(-wide,-wide,2*wide,2*wide,g);c.restore()
 }
 function aura(x,y,h,pal,scale,back){
  if(!scale)return
  c.save();c.translate(x,y);c.scale(h,h)
  let sw=Math.floor(now*17)
  if(back){
   glow(0,-.45,1.1,pal[0],.68*scale)
   c.globalAlpha*=Math.min(.92,scale*1.12)
   for(let j=0;j<2;j++){
    const d=1-j*.13
    c.beginPath();c.moveTo(-.15,.012)
    for(let i=0;i<=40;i++){
     const a=i/40*Math.PI
     const height=(1.1+scale*.22)*d,edge=rand(i*84+sw*2+j)
     const x=-Math.cos(a)*d*(.50+.22*edge)*Math.pow((1-Math.sin(a)*.71),.35)
     const y=-height*Math.sin(a)+.04
     c.lineTo(x,y)
     if(i%2===0)c.quadraticCurveTo(x*.91,y-.10*scale,x*(.85+.28*edge),y-(.09+.34*edge)*scale)
    }
    c.lineTo(.14,.05);c.closePath()
    const g=c.createLinearGradient(0,-1.53,0,.05)
    g.addColorStop(0,pal[0]+'20');g.addColorStop(.58,pal[j]+'ae');g.addColorStop(1,pal[2]+'25')
    c.fillStyle=g;c.fill();c.lineWidth=.007;c.strokeStyle=pal[1]+'ab';c.stroke()
    for(let side of [-1,1]){
     const x=side*d*(.40+rand(sw+j)*.11)
     c.beginPath();c.moveTo(side*.25,-.05);c.quadraticCurveTo(1.22*x,-.36,x,-.84-rand(sw)*.25)
     c.quadraticCurveTo(.98*x,-.41,side*.25,-.05)
     c.fillStyle=pal[2]+'ad';c.fill()
    }
   }
  }else{
   c.globalCompositeOperation='lighter'
   for(let j=0;j<26;j++){
    const t=(now*(.55+rand(j+2))+rand(j))%1
    const x=(rand(j+3)-.5)*1.35
    c.globalAlpha=scale*(1-t)
    poly(pal[1],x,-t*1.15,x+.014,-t*1.15-.02,x+.10*x,-t*1.25-.21*rand(j+5))
   }
   for(let j=0;j<3;j++){
    let t=(now*1.85+j/3)%1;c.globalAlpha=scale*(1-t)
    ring(0,.01-t*.1,.24+t*.73,.05+t*.08,pal[2],.013,-.06)
   }
  }
  c.restore()
 }
 function sprite(who,pose,x,y,height,angle=0,opacity=1,a=0,behind=0,dir=1){
  const player=who==='p'
  const pic=player?atlas.heroAtlas[pose]:atlas.crabAtlas[pose],w=height*pic.width/pic.height
  const pal=player?cyan:flame
  c.save();c.translate(x,y);c.scale(dir,1);c.globalAlpha=opacity
  if(behind){
   for(let j=4;j>0;j--){
    c.globalAlpha=opacity*(5-j)*.065;c.drawImage(pic,-w/2-behind*w*.19*j,-height,w,height)
   }
   c.globalAlpha=opacity
  }
  if(a)aura(0,0,height,pal,a,true)
  c.translate(0,-height*.5);c.rotate(angle)
  c.drawImage(pic,-w/2,-height*.5,w,height)
  c.restore()
  if(a)aura(x,y,height,pal,a,false)
 }
 function dust(x,y,rad,t,pal='#ffd797'){
  if(t<0||t>1)return
  c.save()
  for(let j=0;j<32;j++){
   let dir=j%2?-1:1,dx=dir*rad*t*(.3+rand(j)),dy=rad*(-t*rand(j+80)*.94+t*t*.6)
   c.globalAlpha=(1-t)*.88
   if(j%4===1){
    let r=(.04+rand(j)*.28*t)*rad
    c.fillStyle=pal;c.beginPath();c.arc(x+dx,y+dy*.3-r*.28,r,0,T);c.fill()
   }else{
    let w=rad*(.012+.041*rand(j+4)),xx=x+dx,yy=y+dy
    if(yy>y+8)continue
    poly(j%4?'#83453c':'#f7b165',xx,yy,xx+w,yy+w*.65,xx+w*.4,yy+1.4*w,xx-w,yy+w)
   }
  }
  c.restore()
 }
 function spark(x,y,r,t,pal=flame){
  if(t<0||t>1)return
  c.save()
  let k=clip(t*5),fall=1-t
  c.globalAlpha=fall
  for(let j=0;j<36;j++){
   const a=rand(j+45)*T,len=r*(.38+rand(j)*1.02)
   let d=1-Math.pow(fall,3)
   const u=x+Math.cos(a)*len*d,v=y+Math.sin(a)*len*d+t*t*.2*r
   ray(u,v,a+Math.PI,.3*len*fall,(.005+rand(j)*.018)*r,pal[1])
  }
  if(t<.4){
   c.save();c.globalAlpha=1-t*2.5
   for(let i=0;i<24;i++){
    const a=i/24*T,len=r*(.3+rand(486+i)*.83)*(.6+.4*k)
    ray(x,y,a,len,.079*r,pal[0]);ray(x,y,a,len*.78,.044*r,pal[2])
   }
   glow(x,y,r*.63,pal[0]);c.restore()
  }
  ring(x,y,r*(.15+k*.55+t*.4),r*(.09+k*.4+t*.38),pal[2],unit*(8*fall+.3),-.35)
  c.restore()
 }
 function orb(x,y,r,pal){
  glow(x,y,2.5*r,pal[0],.76)
  c.save();c.translate(x,y)
  const g=c.createRadialGradient(0,0,.01,0,0,r)
  g.addColorStop(0,'#fff');g.addColorStop(.61,pal[2]);g.addColorStop(.76,pal[1]);g.addColorStop(.95,pal[0]);g.addColorStop(1,'#fff')
  c.beginPath();c.arc(0,0,r,0,T);c.fillStyle=g;c.fill()
  for(let j=0;j<4;j++)ring(0,0,r*(1.12+j*.125),r*(.33+j*.09),pal[1],2.7*unit,j*2+now*(j%2?-3:4))
  c.restore()
 }
 function beam(x,y,x1,y1,r,pal){
  const len=Math.hypot(x1-x,y1-y),angle=Math.atan2(y1-y,x1-x)
  if(len<1||r<.5)return
  c.save();c.translate(x,y);c.rotate(angle)
  const g=c.createLinearGradient(0,-r*1.7,0,1.7*r)
  g.addColorStop(0,pal[0]+'00');g.addColorStop(.18,pal[0]+'ed');g.addColorStop(.23,pal[1]);g.addColorStop(.32,pal[2]);g.addColorStop(.45,'white');g.addColorStop(.55,'white');g.addColorStop(.68,pal[2]);g.addColorStop(.77,pal[1]);g.addColorStop(.82,pal[0]);g.addColorStop(1,pal[0]+'00')
  rect(0,-r*1.7,len,3.4*r,g)
  for(let j=0;j<10;j++){
   const t=(rand(j)+now*1.75)%1
   let yy=(j%2?-1:1)*r*(.63+.85*rand(j+4)),xx=t*len
   poly(j%3?'#ffffffcc':pal[1],xx,yy,xx*.2,yy*.8,xx*.95,yy-r*.12)
  }
  for(let j=0;j<4;j++){
   const t=(now*1.22+j*.25)%1
   c.globalAlpha=1-t*.7
   ring(t*len,0,r*.24,r*(1.28+t*.33),pal[2],unit*3)
  }
  c.globalAlpha=1;orb(0,0,r*1.15,pal);c.restore()
 }
 function clash(x,y,r,level,ang=0){
  const s=Math.floor(now*22)
  c.save();c.translate(x,y);c.rotate(ang)
  for(let j=0;j<32;j++){
   const a=rand(j+s)*T
   ray(0,0,a,r*(1+3.25*rand(j+149)),unit*(2+5*rand(j)),j%3===0?'white':j%2?cyan[1]:flame[1])
  }
  bolts(0,0,r*(2.95+level*.55),6,cyan,s)
  orb(0,0,r*(.97+.07*Math.sin(42*now)),cyan)
  glow(0,0,r*1.1,'#ffcc44')
  for(let i=0;i<3;i++){
   let t=(now*1.8+i/3)%1
   c.globalAlpha=1-t
   ring(0,0,r*(.65+t),r*(1+4*t),i%2?flame[2]:cyan[2],(1-t)*r*.1+.4,-.17)
  }
  c.restore()
 }
 function boom(t){
  // Cut across the lake. The camera settles while the shock fronts and debris travel independently.
  const speed=mild?.18:1,shock=1-(1-clip(t*2.4))**3
  const width=Math.max(W,H/1.5)*(1.015+speed*.18*(1-shock)),height=width*1.5
  const x=W*.5,y=H*(.36+.038*speed*(1-shock)),horizon=y+height*.354
  c.save()
  c.drawImage(src.shock,x-width*.5,y-height*.356,width,height)
  if(t<.48){
   const f=1-clip(t/.48)
   glow(x,y,.83*U,'#2adfff',.68*f)
   if(!mild&&t<.17){
    c.save();c.globalAlpha=.70*(1-t/.17);rect(-W,-H,W*3,H*3,'#edffff');c.restore()
   }
  }
  for(let i=0;i<6;i++){
   const life=clip((t-.045*i)*1.74),f=1-(1-life)**2
   if(f===0||f===1)continue
   c.save();c.globalAlpha=(1-life)*.94
   ring(x,y,f*U*1.64,f*U*(.22+i%3*.12),i%2?'#ffffff':'#87ffff',unit*10*(1-life)+.1,(i-2)*.21)
   c.restore()
  }
  if(t<.68){
   c.save();c.globalAlpha=(1-t/.68)*.86
   for(let j=0;j<23;j++){
    const a=T*j/23+rand(j)*.086
    ray(x,y,a,U*(.4+.44*rand(j+87))*shock,unit*12,j%2?'#d0ffff':'#ffffff',U*.16*shock)
   }
   c.restore()
  }
  // A second wave travels across the water. Droplets follow parabolas in front of the cliffs.
  for(let i=0;i<3;i++){
   const s=clip((t-.085*i)*1.38)
   if(!s||s>=1||horizon>H*1.15)continue
   c.save();c.globalAlpha=.84*(1-s)
   ring(x,horizon+H*.14*s,s*W*1.45,H*(.02+s*.18),'#faffff',unit*(7-4*s),-.022)
   c.restore()
  }
  for(let i=0;i<66;i++){
   const s=clip((t-rand(i)*.24)*1.42)
   if(!s||s>=1)continue
   let sign=i%2?1:-1,dx=sign*(.10+rand(i+76)*.45)
   let X=x+dx*(.63+s)*W,Y=Math.min(H*1.12,horizon+H*.175)+H*(.86*s*s-(.7+rand(i+2)*.55)*s)
   const k=unit*(2+rand(i+19)*7)
   c.save();c.globalAlpha=(1-s)*(mild?.28:.92)
   if(i%5===0){
    c.translate(X,Y);c.rotate(s*sign*7)
    poly('#170f2c',-k,-k,k,-k*.6,k*.5,k,-k*.7,k*.6)
    poly('#f59840',-k,-k,k,-k*.6,-k*.6,k*.34)
   }else{
    ray(X,Y,Math.atan2(1.72*s-(.7+rand(i+2)*.55),dx)+Math.PI,k*3,k*.45,'#efffff')
   }
   c.restore()
  }
  c.restore()
 }
 function title(text,x,y,size,color='#fff6cf',angle=-.09,alpha=1){
  c.save();c.globalAlpha*=alpha
  c.translate(x,y);c.rotate(angle);c.transform(1,0,-.15,1,0,0)
  c.font='1000 '+size+'px "Arial Black","PingFang SC","Noto Sans CJK SC",sans-serif'
  c.textAlign='center';c.textBaseline='middle';c.lineJoin='round'
  const width=W*.89
  c.lineWidth=size*.21;c.strokeStyle='#030d24';c.strokeText(text,0,3,width)
  c.lineWidth=size*.094;c.strokeStyle='#122246';c.strokeText(text,0,0,width)
  c.fillStyle=color;c.fillText(text,0,0,width);c.restore()
 }
 function portrait(t){
  const open=clip(t*5),k=1-(1-open)**3,mid=H*.465
  const band=Math.min(W*.275, H*.246)*k
  c.save();c.translate(0,mid)
  rect(0,-H,W,H*2,'#00122fc9')
  for(let j=0;j<2;j++){
   const pad=j?4*unit:11*unit
   poly(j?'#ffffff':'#26e9ff',0,-band+.054*W-pad,W,-band-.054*W-pad,W,band-.054*W+pad,0,band+.054*W+pad)
  }
  c.beginPath();c.moveTo(0,-band+.054*W);c.lineTo(W,-band-.054*W);c.lineTo(W,band-.054*W);c.lineTo(0,band+.054*W);c.closePath();c.clip()
  const w=W*(1.34+t*.14),h=w/2
  c.drawImage(src.portrait2,-w*(.11+.055*t)-(1-k)*W*.53,-h*.42,w,h)
  c.restore()
  bolts(W*.84,mid-.05*U,U*.27,4,cyan,ink)
  if(t>.1){
   let group=clip((t-.1)*5)
   let x=W*.53+W*.55*(1-group)**3
   title('星月破空炮',x,mid+band*.96,U*.123,'#75efff',-.115,group)
   title('星月破空炮',x-U*.008,mid+band*.96-U*.01,U*.123,'#fffdec',-.115,group)
  }
 }
 // The renderer has no authority over damage or combat timing.
 function frame(t,opts,reduced){
  if(!ready||!W)return
  mild=reduced;now=t;ink=Math.floor(20*now)
  c.setTransform(canvas.width/W,0,0,canvas.height/H,0,0)
  c.save()
  const z=1+(opts.zoom||0)*(mild?.36:1),amp=(opts.shake||0)*(mild?.09:1)*unit
  const cx=opts.cx??W*.5,cy=opts.cy??H*.5
  c.translate(cx+amp*(rand(ink*2)-.5)*2,cy+amp*(rand(ink*2+1)-.5)*1.6)
  c.scale(z,z);c.translate(-cx,-cy)
  background(opts.air||0,opts.dim||0,opts.pan||0,1.06)
  if(opts.wind) wind(W*.46,H*.5,opts.wind,opts.up)
  if(opts.rays)burstRays(cx,cy,opts.rays,opts.red?flame:cyan)
  opts.back?.()
  const p=opts.p,m=opts.m
  if(p&&p[2]>0)shadow(p[0],p[2]*.9,Math.max(opts.air||0,(Y-p[1])/270))
  if(m&&m[2]>0)shadow(m[0],m[2]*1.42,Math.max(opts.air||0,(Y-m[1])/270))
  const P=()=>p&&p[2]>0&&sprite('p',p[3],p[0],p[1],p[2],p[4],p[5],p[6],p[7],p[8])
  const M=()=>m&&m[2]>0&&sprite('m',m[3],m[0],m[1],m[2],m[4],m[5],m[6],m[7])
  if(opts.topMonster){P();M()}else{M();P()}
  opts.front?.()
  c.restore()
  opts.over?.()
 }
 return {spritesReady,resize,budget,size,frame,glow,wind,ring,bolts,burstRays,orb,beam,clash,boom,portrait,title,dust,spark,rect,poly,cyan,flame}
}

// Short synthesized transients: no music, samples, requests or timers.
function impactBus(){
 let ac,master,noise,enabled=true
 function unlock(){
  if(!enabled)return
  try{
   if(!ac){
    let C=window.AudioContext||window.webkitAudioContext;if(!C)return
    ac=new C();master=ac.createGain();master.gain.value=.42
    let limiter=ac.createDynamicsCompressor();limiter.threshold.value=-16;limiter.ratio.value=8
    master.connect(limiter);limiter.connect(ac.destination)
    noise=ac.createBuffer(1,ac.sampleRate*2,ac.sampleRate)
    let arr=noise.getChannelData(0);for(let i=0;i<arr.length;i++)arr[i]=Math.random()*2-1
   }
   if(ac.state==='suspended')ac.resume().catch(()=>{})
  }catch(e){ac=null}
 }
 function layer(wave,freq,end,len,level,off=0,rise=.004){
  const t=ac.currentTime+off,v=ac.createGain()
  let a,f
  if(wave==='noise'){
   a=ac.createBufferSource();a.buffer=noise;a.loop=true
   const b=ac.createBiquadFilter();b.type='lowpass';b.Q.value=1.4
   f=b.frequency;a.connect(b);b.connect(v)
  }else{a=ac.createOscillator();a.type=wave;f=a.frequency;a.connect(v)}
  f.setValueAtTime(freq,t);f.exponentialRampToValueAtTime(end,t+len)
  v.gain.setValueAtTime(.0001,t);v.gain.linearRampToValueAtTime(level,t+rise)
  v.gain.exponentialRampToValueAtTime(.0001,t+len)
  v.connect(master);a.start(t);a.stop(t+len+.015)
 }
 function fire(name,quietMotion=false){
  if(!enabled||!ac)return
  if(name==='dash'){layer('noise',380,7100,.35,.54,0,.095);layer('triangle',470,60,.22,.15,.025)}
  if(name==='impact'||name==='crack'||name==='ko'){
   let big=name!=='impact'
   layer('noise',10800,1500,.107,.68)
   layer('sine',big?180:240,big?30:43,big?.62:.35,1)
   layer('triangle',510,41,.17,.64,.015)
   layer('noise',big?2100:980,165,big?.82:.36,.92,.043)
   if(big)layer('noise',6200,440,.32,.26,.132)
   if(name==='ko'){layer('noise',3800,130,1.92,1.1,.15,.18);layer('sine',108,27,1.5,.86,.20)}
   if(big&&!quietMotion&&navigator.vibrate&&!matchMedia('(prefers-reduced-motion: reduce)').matches)navigator.vibrate(36)
  }
  if(name==='charge'){
   layer('noise',350,6900,1.25,.26,0,.54)
   layer('triangle',94,690,1.13,.185,0,.70);layer('sine',44,118,1.04,.53,0,.63)
  }
  if(name==='guard'){
   layer('triangle',1350,290,.46,.28);layer('noise',8600,560,.34,.40)
   layer('sine',260,50,.45,.65)
  }
  if(name==='clash'){
   layer('noise',1600,400,1.2,.35,0,.22);layer('triangle',91,71,.77,.20,0,.13)
  }
  if(name==='cannon'){
   layer('noise',8500,300,1.32,1,0,.083);layer('sawtooth',480,40,.81,.16)
   layer('sine',190,40,.9,.67)
  }
 }
 function set(e){enabled=e;if(master)master.gain.setTargetAtTime(e?.42:.0001,ac.currentTime,.02);if(e)unlock()}
 function pause(v){if(!ac)return;if(v){ac.suspend().catch(()=>{})}else if(enabled)unlock()}
 return {fire,unlock,set,pause,get enabled(){return enabled}}
}
