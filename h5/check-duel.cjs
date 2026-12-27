const vm=require('node:vm'),fs=require('node:fs'),assert=require('node:assert/strict')
const path='dist/duel/',noop=()=>{},sty={setProperty:noop},classes={toggle:noop,add:noop,remove:noop}
const els=new Map()
let frame,t=0,box
let frames=0,depth=0
const ctx=new Proxy({save(){depth++},restore(){assert(depth-->0)},createRadialGradient:()=>({addColorStop:noop}),createLinearGradient:()=>({addColorStop:noop})},{get(o,k){if(k in o)return o[k];return o[k]=(...args)=>{if(args.some(n=>typeof n==='number'&&!isFinite(n)))throw Error(k+' '+args.join());}}})
class Node{
 constructor(){this.children=[];this.style=sty;this.classList=classes;this.open=false}
 set id(n){els.set(n,this)}
 getBoundingClientRect(){return box}
 getContext(){return ctx}
 querySelectorAll(){return []}
 querySelector(){return new Node()}
 appendChild(n){this.children.push(n)}
 addEventListener(){}
 replaceChildren(){this.children=[]}
 setAttribute(){}
}
function get(id){if(!els.has(id))els.set(id,new Node());return els.get(id)}
const world={el:get,window:{addEventListener:noop},navigator:{},document:{getElementById:get,createElement:()=>new Node(),body:new Node(),addEventListener:noop},book:new Node(),matchMedia:()=>({matches:false}),Path2D:class{moveTo(){}lineTo(){}},Image:class{set src(url){this.onload()}width=1024;height=1536},icon:()=>'',openBook:noop,clock:()=>'',record:noop,hud:noop,mode:'ready',zones:{lake:{name:'a'},ridge:{name:'b'}},requestAnimationFrame:f=>{frame=f;return 1},cancelAnimationFrame:noop}
vm.createContext(world)
vm.runInContext(fs.readFileSync(path+'fx.js','utf8')+ '\n'+fs.readFileSync(path+'battle.js','utf8').replace('return {get active()', 'return {inspect:()=>({phase,age,energy,paused}),get active()')+'\nthis.game=Duel;function encounter(){Duel.open()}',world)
const game=world.game,state=game.inspect,menu=get('fight-buttons'),act=(n)=>{assert(menu.children[n],state().phase+' missing btn '+n);menu.children[n].onclick({detail:1})}
const step=(fps=30)=>{frame(t+=1000/fps);frames++;assert.equal(depth,0)}
const until=(s,fps)=>{for(let n=0;state().phase!==s;n++){assert(n<2000,JSON.stringify(state())+' '+s);step(fps)}step(fps)}
async function go(long,scout,path,width,height,fps,method){
 box={width,height}
 let S=world.S={zone:scout?'ridge':'lake',t:523,guard:scout?0:5,scout:scout?6:0,hp:30,p:long?12:8,q:3,long,e:long?38:26,max:long?38:26,atk:long?7:4,heavy:long?18:13}
 world.beforeFight=JSON.stringify(S)
 game.open()
 await new Promise(setImmediate)
 assert.equal(state().phase,'ready');step();act(0);until('jab',fps)
 if(path==='queue')act(0)
 get('break').onclick()
 let v=state().age;step();step();assert.equal(state().age,v);get('keep').onclick()
 if(path!=='queue'){
  until('warn',fps)
  assert.equal(S.e,S.max-S.p-(scout?6:0));act(path==='direct'?1:0)
  if(path!=='direct'){until('counter',fps);act(path==='free'?1:0)}
 }
 if(path!=='free'){
  until('clash',fps)
  if(method==='hold')get('press').onpointerdown({preventDefault:noop})
  else if(method==='tap')for(let j=0;j<10;j++){get('press').onpointerdown({preventDefault:noop});get('press').onpointerup();step(fps)}
  else act(1)
  until('cut',fps);assert.equal(state().energy,1)
 }
 until('won',fps)
 assert.equal(S.p,long?13:9);assert.equal(S.e,0);assert.equal(S.q,path==='free'?2:path==='guard'?0:1)
 const expected=30-Math.max(0,S.atk+(!scout&&['queue','direct'].includes(path)?S.heavy:0)-(scout?0:5))
 assert.equal(S.hp,expected)
 act(0);await new Promise(setImmediate);assert.equal(world.S.e,S.max);assert.equal(world.S.q,3);assert.equal(state().phase,'ready');game.close()
}
;(async()=>{let n=0;for(let long of [true,false])for(let scout of [true,false])for(let p of ['free','guard','direct','queue']){await go(long,scout,p,...[[390,844,60,'hold'],[320,568,24,'tap'],[1440,900,30,'auto'],[844,390,10,'hold']][n++%4]);}await go(false,false,'guard',390,844,60,'auto');await go(true,true,'guard',320,568,24,'hold');await go(false,true,'guard',360,740,30,'tap');console.log('PASS 19 scenarios,',frames,'simulated frames. HP/Qi, pause, replay and phase progression ok.')})().catch(e=>{console.log(state());console.error(e);process.exitCode=1})
