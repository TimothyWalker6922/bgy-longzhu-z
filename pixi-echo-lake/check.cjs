const fs=require('fs'),assert=require('assert/strict')
const rules=fs.readFileSync('dist/rules.js','utf8')
const {makeState,plan,endMove,resolve,automatic,moves,aim}=new Function(rules+';return {makeState,plan,endMove,resolve,automatic,moves,aim}')()
function run(s,k,dt=100){
 const a=plan(s,k)
 assert(a,k)
 for(let t=0;t<=a.cfg.len;t+=dt){resolve(s,a,t);resolve(s,a,t)}
 endMove(s,a)
 const copy=structuredClone(s);endMove(s,a);assert.deepEqual(s,copy)
 return a
}
let n=0
for(let k of ['punch','shield','chase','kick','palm','ult'])for(let target=3;target<6;target++){
 let ref
 for(let dt of [4,16,33,240,480,5000]){
  let s=makeState();s.target=target
  run(s,k,dt);if(k==='kick')assert.equal(s.dealt,368)
  if(k==='palm')assert.equal(s.dealt,402)
  if(k==='chase')assert.equal(s.dealt,269)
  if(k==='ult')assert.equal(s.dealt,560+522+560)
  while(s.turn&&!s.outcome)run(s,automatic(s),dt)
  if(ref)assert.deepEqual(s,ref)
  if(k==='shield')assert(s.hp[0]>800)
  ref=s;n++
 }
}
for(let strategy of ['automatic','punch','shield']){
 let s=makeState()
 while(!s.outcome&&s.order<200)run(s,s.turn||strategy==='automatic'?automatic(s):strategy)
 console.log(strategy,s.outcome,s.round,s.hp,s.dealt)
 assert(s.outcome)
}
const e=makeState();e.qi=0;assert.equal(plan(e,'ult'),null)
console.log(n,'timeline variations passed')
