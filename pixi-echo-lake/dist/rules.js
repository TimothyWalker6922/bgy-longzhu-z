const moves={
 punch:{label:'普通攻击',hit:315,len:740,cost:-2,damage:142,voice:'thud'},
 chase:{label:'追击',hit:300,len:1080,cost:1,damage:269,voice:'shell'},
 shield:{label:'全队防御',hit:260,len:680,cost:-2,damage:0,voice:'shield'},
 kick:{label:'旋风飞踢',hit:620,len:1710,cost:2,damage:368,voice:'kick'},
 palm:{label:'聚气掌',hit:790,len:1730,cost:1,damage:236,voice:'palm'},
 ult:{label:'星月破空炮',hit:1280,len:3120,cost:4,damage:560,voice:'blast'},
 jade:{label:'凌空踢',hit:295,len:675,damage:79,voice:'thud'},
 pan:{label:'铁锅突袭',hit:300,len:675,damage:85,voice:'pan'},
 claw:{label:'重螯',hit:355,len:790,damage:167,voice:'shell'},
 snap:{label:'钳击',hit:285,len:625,damage:99,voice:'thud'}
}
const cast=[
 ['校友',960,860,510,693,395,525,273],
 ['阿晴',690,653,234,502,282,263,210],
 ['大明',810,810,182,771,331,151,430],
 ['赤甲岩蟹',1650,1450,1139,540,315,1145,272],
 ['翻滚岩蟹',600,522,1514,448,159,1535,270],
 ['铁钳岩蟹',660,597,1417,664,180,1443,475]
]
function makeState(){return {hp:cast.map(c=>c[2]),qi:4,turn:0,target:3,round:3,guard:false,outcome:'',dealt:0,order:0}}
function aim(s,actor){
 if(actor<3)return s.hp[s.target]>0?s.target:[3,4,5].find(i=>s.hp[i]>0)
 let a=actor===3?0:(actor+s.round)%3
 return s.hp[a]>0?a:0
}
function plan(s,k){
 let who=s.turn,to=aim(s,who),cfg=moves[k],hits=[]
 if(!cfg||s.outcome||cfg.cost>s.qi||!s.hp[who])return null
 let guard=who>=3&&s.guard
 let add=(i,amt,at=cfg.hit)=>hits.push({i,amt:Math.round(amt*(guard?.2:1)),at})
 if(k==='chase'){add(to,105);add(to,164,546)}
 else if(k==='ult'||k==='palm'){
  for(let i=3;i<6;i++)if(s.hp[i]>0)add(i,k==='ult'||i===to?cfg.damage:83)
 }else if(k!=='shield')add(to,cfg.damage)
 const cues=[[cfg.hit,guard?'shield':cfg.voice]]
 if(k==='kick')cues.push([195,'dash'],[1070,'ground'])
 else if(k==='palm')cues.push([115,'charge'])
 else if(k==='ult')cues.push([30,'super'],[2170,'ground'])
 else if(k!=='shield')cues.push([cfg.hit-164,'swish'])
 if(k==='chase')cues.push([435,'swish'],[546,'kick'])
 return {k,who,to,cfg,guard,hits,cues,serial:s.order+1,paid:false,t:0}
}
function resolve(s,a,t){
 if(a.serial!==s.order+1)return
 if(!a.paid){a.paid=true;s.qi=Math.min(5,s.qi-(a.cfg.cost||0))}
 if(a.k==='shield'&&t>=a.cfg.hit)s.guard=true
 for(let h of a.hits)if(!h.done&&t>=h.at){
   h.done=true;if(h.i>=3)s.dealt+=Math.min(h.amt,s.hp[h.i])
   s.hp[h.i]=Math.max(0,s.hp[h.i]-h.amt)
 }
}
function endMove(s,a){
 if(a.serial!==s.order+1)return
 resolve(s,a,a.cfg.len);s.order++
 if(!s.hp[0])s.outcome='lost'
 else if(!s.hp.slice(3).some(Boolean))s.outcome='won'
 if(s.outcome)return
 if(!s.hp[s.target])s.target=aim(s,0)
 do{s.turn=(s.turn+1)%6}while(s.hp[s.turn]===0)
 if(!s.turn){s.round++;s.guard=false}
}
function automatic(s){
 if(s.turn)return ['','jade','pan','claw','snap','snap'][s.turn]
 return s.qi>=4?'ult':s.qi>=2?'kick':'punch'
}
