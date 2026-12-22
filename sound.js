// Every sound here is made in code with Web Audio. Nothing plays until the first tap, as browsers require.
// The music is an original loop, music.mp3: 72 seconds, with half a second of overlap on each end.
const sfx=(()=>{
  let ac=null, master, wet, noise, bed, bedTone, on=true, lastSwish=0, tune=null, tuneOn=true;
  const TUNE=.27, LOOP=72;
  try{tuneOn=localStorage.getItem('wish-burning-music')!=='off'}catch{}
  try{on=localStorage.getItem('wish-burning-sound')!=='off'}catch{}
  const R=(a,b)=>a+Math.random()*(b-a);
  const live=()=>ac&&on&&ac.state==='running';

  function boot(){
    if(ac){if(ac.state!=='running'&&!document.hidden)ac.resume().catch(()=>{});return}
    const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return;
    ac=new AC();const sr=ac.sampleRate;
    const comp=ac.createDynamicsCompressor();comp.threshold.value=-14;comp.ratio.value=5;comp.connect(ac.destination);
    master=ac.createGain();master.gain.value=on?1.15:0;master.connect(comp);
    // a stone-room echo for the magical sounds
    const ir=ac.createBuffer(2,sr*2.8,sr);
    for(let c=0;c<2;c++){const d=ir.getChannelData(c);let l=0;for(let i=0;i<d.length;i++){const k=1-i/d.length;l+=((Math.random()*2-1)-l)*(.25+.5*k);d[i]=l*k**2.6}}
    wet=ac.createConvolver();wet.buffer=ir;const wg=ac.createGain();wg.gain.value=.8;wet.connect(wg).connect(master);
    noise=ac.createBuffer(1,sr*3,sr);const n=noise.getChannelData(0);for(let i=0;i<n.length;i++)n[i]=Math.random()*2-1;
    // the fire: a soft rumble with random snaps and pops, looped without a seam
    const L=sr*11|0,F=sr>>1,raw=new Float32Array(L+F);let b=0;
    for(let i=0;i<raw.length;i++){b=(b+.02*(Math.random()*2-1))/1.02;raw[i]=b*1.1*(.8+.2*Math.sin(i/sr*2.1))}
    for(let k=0;k<130;k++){                                       // snaps
      const at=Math.random()*(L-4000)|0,len=sr*R(.002,.014)|0,g=.06+.55*Math.random()**4;let p=0;
      for(let i=0;i<len*5&&at+i<raw.length;i++){const w=Math.random()*2-1;raw[at+i]+=(w-p*.6)*g*Math.exp(-i/len);p=w}}
    for(let k=0;k<11;k++){                                        // deeper pops
      const at=Math.random()*(L-9000)|0,f=R(160,420),g=R(.12,.34);
      for(let i=0;i<sr*.07;i++)raw[at+i]+=Math.sin(i/sr*6.283*f*(1-i/sr*4))*g*Math.exp(-i/sr*60)}
    const fb=ac.createBuffer(1,L,sr),d=fb.getChannelData(0);
    for(let i=0;i<L;i++)d[i]=i<F?raw[i]*Math.sqrt(i/F)+raw[L+i]*Math.sqrt(1-i/F):raw[i];
    const src=ac.createBufferSource();src.buffer=fb;src.loop=true;
    bedTone=ac.createBiquadFilter();bedTone.type='lowpass';bedTone.frequency.value=7000;
    bed=ac.createGain();bed.gain.value=0;src.connect(bedTone).connect(bed).connect(master);src.start();
    ac.resume?.().catch(()=>{});
    tune=ac.createGain();tune.gain.value=0;tune.connect(master);
    fetch('music.mp3').then(x=>x.arrayBuffer()).then(b=>new Promise((ok,no)=>ac.decodeAudioData(b,ok,no))).then(buf=>{
      const m=ac.createBufferSource();m.buffer=buf;m.loop=true;m.loopStart=.25;m.loopEnd=.25+LOOP;m.connect(tune);m.start(0,.5);
      if(tuneOn)tune.gain.setTargetAtTime(TUNE,ac.currentTime,1.6);          // drifts in
    }).catch(()=>{});
  }
  function dip(to,secs){if(!tune||!tuneOn)return;const t=ac.currentTime;tune.gain.cancelScheduledValues(t);tune.gain.setTargetAtTime(TUNE*to,t,.25);tune.gain.setTargetAtTime(TUNE,t+secs,1.6)}

  function wire(node,{pan=0,pan2=pan,send=0},t,d){
    let o=node;if(ac.createStereoPanner){const p=ac.createStereoPanner();p.pan.setValueAtTime(pan,t);p.pan.linearRampToValueAtTime(pan2,t+d);o.connect(p);o=p}
    o.connect(master);if(send){const s=ac.createGain();s.gain.value=send;o.connect(s).connect(wet)}
  }
  function shape(g,t,a,d){const e=ac.createGain();e.gain.setValueAtTime(.0001,t);e.gain.linearRampToValueAtTime(g,t+a);e.gain.exponentialRampToValueAtTime(.0001,t+d);return e}
  function air(o){                                                // shaped noise: swishes, scratches, rustles
    const {t=0,d,f,f2=f,q=1,g,a=.01,type='bandpass'}=o,at=ac.currentTime+t,s=ac.createBufferSource(),b=ac.createBiquadFilter(),e=shape(g*2,at,a,d);
    s.buffer=noise;s.loop=true;b.type=type;b.Q.value=q;b.frequency.setValueAtTime(f,at);b.frequency.exponentialRampToValueAtTime(f2,at+d);
    s.connect(b).connect(e);wire(e,o,at,d);s.start(at,Math.random()*2);s.stop(at+d+.02);
  }
  function tone(o){                                               // bells, thumps, pads
    const {t=0,d,f,f2=f,g,a=.005,type='sine'}=o,at=ac.currentTime+t,s=ac.createOscillator(),e=shape(g,at,a,d);
    s.type=type;s.frequency.setValueAtTime(f,at);s.frequency.exponentialRampToValueAtTime(f2,at+d);s.connect(e);wire(e,o,at,d);s.start(at);s.stop(at+d+.02);
  }
  const bell=(f,t,g,d=1.8,pan=0)=>{tone({f,t,g,d,pan,send:.6});tone({f:f*2.76,t,g:g*.28,d:d*.45,pan,send:.5});tone({f:f*5.4,t,g:g*.1,d:d*.2,pan,send:.4})};
  const rustle=(d,g)=>{air({d,f:1600,f2:3200,q:.5,g:g*.5,a:d*.3});for(let t=0;t<d;t+=R(.02,.06))air({t,d:R(.015,.05),f:R(1800,5200),q:1.2,g:g*R(.3,1),a:.003,pan:R(-.3,.3)})};

  const S={
    drawer(open=true){air({d:.42,f:open?260:380,f2:open?420:240,q:1.1,g:.5,a:.08,pan:-.3});for(let i=0;i<5;i++)air({t:.03+i*.07,d:.04,f:R(500,900),q:3,g:.16,pan:-.3});tone({t:.4,f:120,f2:62,d:.14,g:.4,pan:-.3})},
    paper(){rustle(.55,.17)},
    flutter(){air({d:.8,f:500,f2:1500,q:.8,g:.14,a:.35,pan:-.4,pan2:.1})},
    scratch(){                                                    // nib on parchment, one stroke per letter
      const strokes=Math.random()<.4?2:1;let t=0;
      for(let i=0;i<strokes;i++){const d=R(.05,.11),up=Math.random()<.5;air({t,d,f:up?2600:4300,f2:up?4300:2500,q:1.3,g:R(.26,.42),a:d*.35,pan:.15});air({t,d,f:R(800,1200),q:1,g:.13,a:d*.35});t+=d*.8}
    },
    ink(){[1319,1568,1760,2093,2637].forEach((f,i)=>bell(f,i*.11,.035,1.1,R(-.4,.4)))},
    stamp(){tone({f:170,f2:48,d:.22,g:.8});air({d:.09,f:700,f2:300,q:.8,g:.45,a:.002})},
    throwIt(){air({d:.75,f:500,f2:1900,q:1.3,g:.28,a:.4,pan:.1,pan2:-.5})},
    splash(n=0){tone({f:300,f2:90,d:.2,g:.4,pan:-.35});air({d:.4,f:900,f2:2600,q:.7,g:.24,a:.01,pan:-.35});for(let i=0;i<5;i++)tone({t:.12+i*.085+R(0,.04),f:R(300,520),f2:R(700,1200),d:.09,g:.13,pan:-.35});bell([523,587,659,784,880,1047,1175,1319,1568,1760,2093,2349,2637][n%13],.18,.10,1.6,-.2)},
    ready(){[523,659,784,1047,1319,1568,2093].forEach((f,i)=>bell(f,i*.16,.09,2.4,i/6-.5))},
    bloop(){tone({f:240,f2:520,d:.13,g:.28,pan:-.35});tone({t:.1,f:330,f2:760,d:.1,g:.16,pan:-.35})},
    swish(speed=1){                                               // one folded wish sweeping past
      const now=performance.now();if(now-lastSwish<210)return;lastSwish=now;const k=Math.min(1,speed);
      air({d:.34+.24*(1-k),f:380+350*k,f2:1200+1300*k,q:1.1,g:.42+.28*k,a:.13+.08*(1-k),pan:.65,pan2:-.65,send:.12});
    },
    picked(){[784,1175,1568].forEach((f,i)=>bell(f,i*.09,.10,2,0))},
    burn(){                                                       // paper catching, then curling away
      air({d:.8,f:300,f2:1500,q:.6,g:.5,a:.14});tone({f:90,f2:50,d:.5,g:.35,a:.05});
      for(let i=0;i<46;i++)air({t:.1+1.8*Math.random()**.8,d:R(.008,.045),f:R(1500,6500),q:R(.8,3),g:R(.08,.42),a:.002,pan:R(-.25,.25)});
      air({t:.3,d:1.7,f:5200,f2:2600,q:.5,g:.07,a:.5});
    },
    inhale(){dip(.12,6.5);air({d:.95,f:260,f2:3200,q:1.4,g:.32,a:.85,send:.3});tone({f:110,f2:330,d:.95,g:.12,a:.85,send:.4});[1568,2093,2637].forEach(f=>tone({f,d:.95,g:.025,a:.9,send:.6}))},
    purple(){                                                     // the fire turns: a deep bloom, a choir-like chord, falling glass
      tone({f:87.3,f2:36,d:1.3,g:.85,a:.008});air({d:1.5,f:1800,f2:220,q:.5,g:.3,a:.02,send:.4});
      [174.6,220,261.6,329.6,493.9].forEach((f,i)=>{for(const c of[-4,4])tone({f:f*2**(c/1200),d:7.2,g:.055,a:1.1,type:i<2?'triangle':'sine',pan:c/9,send:.55})});
      const s=[880,1047,1319,1568,1760,1976,2637,3136];for(let i=0;i<24;i++)bell(s[Math.random()*8|0],.1+i*.19+R(0,.1),.055*(1-i/30),2.2,R(-.8,.8));
    },
    calm(){air({d:1.8,f:900,f2:260,q:.6,g:.12,a:.5})},
    mine(){[392,523,659,784,1047,1319].forEach((f,i)=>bell(f,i*.2,.10,3,i/5-.5));[196,261.6,329.6].forEach(f=>tone({f,d:4.5,g:.06,a:1,type:'triangle',send:.5}))},
  };
  const api={boot,get tuneOn(){return tuneOn},
    toggleTune(){tuneOn=!tuneOn;try{localStorage.setItem('wish-burning-music',tuneOn?'on':'off')}catch{}if(tune){const t=ac.currentTime;tune.gain.cancelScheduledValues(t);tune.gain.setTargetAtTime(tuneOn?TUNE:0,t,.3)}return tuneOn},
    get on(){return on},get context(){return ac},get master(){return master},
    fire(level,purple){if(!ac)return;const t=ac.currentTime;bed.gain.setTargetAtTime(Math.min(.95,.42*level),t,.12);bedTone.frequency.setTargetAtTime(7000-4200*purple,t,.3)},
    toggle(){on=!on;try{localStorage.setItem('wish-burning-sound',on?'on':'off')}catch{}boot();if(ac)master.gain.setTargetAtTime(on?1.15:0,ac.currentTime,.05);return on}};
  for(const k in S)api[k]=(...a)=>{if(live())try{S[k](...a)}catch{}};   // a sound must never stop the ritual
  for(const t of['pointerup','click','keydown'])addEventListener(t,boot,true);
  document.addEventListener('visibilitychange',()=>{if(ac)document.hidden?ac.suspend():ac.resume().catch(()=>{})});
  return api;
})();
