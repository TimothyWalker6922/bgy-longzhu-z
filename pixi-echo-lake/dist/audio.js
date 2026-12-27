class SoundBus {
  constructor(){this.ac=null;this.buf={};this.nodes=[];this.enabled=true}
  async prepare(){
    if(!window.AudioContext)return;
    const a=this.ac=new AudioContext({latencyHint:'interactive'});
    this.main=a.createGain();this.main.gain.value=.8;let limit=a.createDynamicsCompressor();limit.threshold.value=-12;limit.ratio.value=5
    this.main.connect(limit);limit.connect(a.destination)
    await Promise.all(['impact','swish','guard','blast'].map(async k=>{
      const raw=await (await fetch(k+'.wav')).arrayBuffer();this.buf[k]=await a.decodeAudioData(raw)
    }))
  }
  unlock(){if(this.ac&&this.enabled&&this.ac.state!=='running') this.ac.resume().catch(()=>{})}
  stop(){for(const [n] of this.nodes)try{n.stop()}catch{} this.nodes=[]}
  add(k,pitch=1,volume=1,wait=0,dur=.18,end=50){
    const a=this.ac;if(!a||!this.enabled||a.state!=='running')return
    let t=a.currentTime+wait,g=a.createGain(),n;
    if(typeof k==='number'){
      n=a.createOscillator();n.type='sine';n.frequency.setValueAtTime(k,t);n.frequency.exponentialRampToValueAtTime(end,t+dur)
      g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(volume,t+Math.min(.025,dur*.25));g.gain.exponentialRampToValueAtTime(.0001,t+dur)
    }else{
      if(!this.buf[k])return;n=a.createBufferSource();n.buffer=this.buf[k];n.playbackRate.value=pitch;g.gain.value=volume
    }
    n.connect(g);g.connect(this.main);if(typeof k==='number'){n.start(t);n.stop(t+dur)}else n.start(t,k==='swish'?.206:k==='blast'?.043:0);
    this.nodes=this.nodes.filter(([,expiry])=>expiry>a.currentTime);this.nodes.push([n,t+2.9])
  }
  play(cue){
    const s=(...args)=>this.add(...args);
    if(cue==='swish')s('swish',1.28,1.05)
    if(cue==='dash'){s('swish',.75,1);s('swish',1.15,.65,.09)}
    if(cue==='tap')s(670,1,.17,0,.095,1180)
    if(cue==='shield'){s('guard',1.04,.82);s(255,1,.44,0,.35,65)}
    if(cue==='thud'){s('impact',1.18,.95);s(180,1,.32,0,.14)}
    if(cue==='shell'){s('impact',.95,1);s('guard',1.71,.23,.018)}
    if(cue==='pan'){s('guard',.85,.96);s('impact',1,1)}
    if(cue==='kick'){s('impact',.77,1.26);s('guard',1.3,.26,.025);s(173,1,.74,0,.45,36);s('impact',1.38,.42,.09)}
    if(cue==='charge'){s(120,1,.42,0,.85,940);s('swish',.56,1);s(340,1,.25,.06,.6,1450)}
    if(cue==='super'){s(86,1,.54,0,1.22,810);s('swish',.45,1.2);for(let i=0;i<4;i++)s(320+i*170,1,.17,.15*i,.3,1430+i*115)}
    if(cue==='blast'){s('impact',.72,1);s('blast',1,1.24);s(225,1,.76,0,.74,35)}
    if(cue==='palm'){s('blast',1.78,.96);s('impact',.82,1);s(360,1,.45,0,.3,62)}
    if(cue==='ground'){s('impact',.64,.69);s(130,1,.45,0,.5,39)}
  }
}
