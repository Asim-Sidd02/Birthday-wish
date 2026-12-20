export function initializeBirthday() {

const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const rand=(a,b)=>a+Math.random()*(b-a);
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
const DPR=Math.min(window.devicePixelRatio||1,2);

/* =====================================================================
   SOUND ENGINE — every note is synthesised live with the Web Audio API
   (music box, electric piano, pads, bass, soft drums, reverb).
   Drop a file called music.mp3 next to this page and it is added as
   "Our song" and becomes the default track.
   ===================================================================== */
const SND=(()=>{
  let ctx=null,master,musicBus,sfxBus,verb,noise,vol=.75;
  const mtof=n=>440*Math.pow(2,(n-69)/12);
  function impulse(sec,decay){const r=ctx.sampleRate,len=r*sec|0,b=ctx.createBuffer(2,len,r);for(let c=0;c<2;c++){const d=b.getChannelData(c);for(let i=0;i<len;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/len,decay)}return b}
  function init(){
    if(ctx){if(ctx.state==='suspended')ctx.resume();return ctx}
    const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return null;
    ctx=new AC();
    const comp=ctx.createDynamicsCompressor();comp.threshold.value=-16;comp.knee.value=12;comp.ratio.value=3.5;comp.attack.value=.008;comp.release.value=.25;
    master=ctx.createGain();master.gain.value=.95;master.connect(comp);comp.connect(ctx.destination);
    verb=ctx.createConvolver();verb.buffer=impulse(3.2,2.6);const vg=ctx.createGain();vg.gain.value=.6;verb.connect(vg);vg.connect(master);
    musicBus=ctx.createGain();musicBus.gain.value=0;musicBus.connect(master);const ms=ctx.createGain();ms.gain.value=.3;musicBus.connect(ms);ms.connect(verb);
    sfxBus=ctx.createGain();sfxBus.gain.value=.65;sfxBus.connect(master);const ss=ctx.createGain();ss.gain.value=.22;sfxBus.connect(ss);ss.connect(verb);
    noise=ctx.createBuffer(1,ctx.sampleRate,ctx.sampleRate);const d=noise.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
    return ctx;
  }
  function o(type,f,t,end,dest){const x=ctx.createOscillator();x.type=type;x.frequency.setValueAtTime(f,t);x.connect(dest);x.start(t);x.stop(end);return x}
  function g(dest,v=0){const x=ctx.createGain();x.gain.value=v;x.connect(dest);return x}
  function nz(t,dur,dest,off){const s=ctx.createBufferSource();s.buffer=noise;s.connect(dest);s.start(t,off??Math.random()*.5,dur);return s}
  function filt(type,f,dest,q=.7){const x=ctx.createBiquadFilter();x.type=type;x.frequency.value=f;x.Q.value=q;x.connect(dest);return x}

  /* --- instruments --- */
  function bell(n,t,v=.2,dest=musicBus,len=1.8){const f=mtof(n);
    const a=g(dest);a.gain.setValueAtTime(0,t);a.gain.linearRampToValueAtTime(v,t+.004);a.gain.exponentialRampToValueAtTime(.0005,t+len);o('sine',f,t,t+len+.05,a);
    const b=g(dest);b.gain.setValueAtTime(0,t);b.gain.linearRampToValueAtTime(v*.28,t+.003);b.gain.exponentialRampToValueAtTime(.0004,t+len*.45);o('sine',f*3,t,t+len,b);
    const c=g(dest);c.gain.setValueAtTime(0,t);c.gain.linearRampToValueAtTime(v*.1,t+.002);c.gain.exponentialRampToValueAtTime(.0003,t+len*.2);o('sine',f*5.04,t,t+len*.3,c)}
  function ep(n,t,d,v=.1,dest=musicBus){const f=mtof(n),a=g(dest);
    a.gain.setValueAtTime(0,t);a.gain.linearRampToValueAtTime(v,t+.008);a.gain.setTargetAtTime(v*.35,t+.01,.5);a.gain.setTargetAtTime(0,t+d,.22);
    const car=o('sine',f,t,t+d+1.4,a);
    const mg=ctx.createGain();mg.gain.setValueAtTime(f*1.6,t);mg.gain.exponentialRampToValueAtTime(f*.08,t+.7);mg.connect(car.frequency);o('sine',f,t,t+d+1.4,mg);
    const h=g(a,.12);o('sine',f*2,t,t+d+1.4,h)}
  function chord(ns,t,d,v,strum=.018){ns.forEach((n,i)=>ep(n,t+i*strum,d,v))}
  function pad(ns,t,d,v=.02){const lp=filt('lowpass',1000,musicBus,.4),a=g(lp);
    a.gain.setValueAtTime(0,t);a.gain.linearRampToValueAtTime(v,t+.9);a.gain.setValueAtTime(v,t+d);a.gain.linearRampToValueAtTime(0,t+d+1.4);
    ns.forEach(n=>{[-7,7].forEach(c=>{const x=o('sawtooth',mtof(n),t,t+d+1.5,a);x.detune.value=c})})}
  function bass(n,t,d,v=.25){const lp=filt('lowpass',700,musicBus),a=g(lp);
    a.gain.setValueAtTime(0,t);a.gain.linearRampToValueAtTime(v,t+.012);a.gain.setTargetAtTime(v*.55,t+.02,.25);a.gain.setTargetAtTime(0,t+d,.08);
    o('sine',mtof(n),t,t+d+.6,a);const h=g(a,.25);o('triangle',mtof(n),t,t+d+.6,h)}
  function kick(t,v=.5){const a=g(musicBus);a.gain.setValueAtTime(v,t);a.gain.exponentialRampToValueAtTime(.001,t+.35);const x=o('sine',140,t,t+.4,a);x.frequency.exponentialRampToValueAtTime(42,t+.13)}
  function hat(t,v=.05){const hp=filt('highpass',7500,musicBus),a=g(hp);a.gain.setValueAtTime(v,t);a.gain.exponentialRampToValueAtTime(.001,t+.05);nz(t,.07,a)}
  function rim(t,v=.12){const bp=filt('bandpass',2200,musicBus,1.4),a=g(bp);a.gain.setValueAtTime(v,t);a.gain.exponentialRampToValueAtTime(.001,t+.11);nz(t,.13,a);
    const b=g(musicBus);b.gain.setValueAtTime(v*.5,t);b.gain.exponentialRampToValueAtTime(.001,t+.04);o('triangle',330,t,t+.05,b)}
  function crackle(t){const hp=filt('highpass',3000,musicBus),a=g(hp);a.gain.setValueAtTime(rand(.006,.02),t);a.gain.exponentialRampToValueAtTime(.0005,t+.01);nz(t,.012,a)}

  /* --- songs --- */
  const seeded=s=>{const x=Math.sin(s*12.9898)*43758.5453;return x-Math.floor(x)};
  // Happy Birthday (public-domain melody) as a 3/4 music-box waltz. Beat = 4 steps.
  const HB_MEL=[[0,67,.75],[.75,67,.25],[1,69,1],[2,67,1],[3,72,1],[4,71,2],[6,67,.75],[6.75,67,.25],[7,69,1],[8,67,1],[9,74,1],[10,72,2],[12,67,.75],[12.75,67,.25],[13,79,1],[14,76,1],[15,72,1],[16,71,1],[17,69,1],[18,77,.75],[18.75,77,.25],[19,76,1],[20,72,1],[21,74,1],[22,72,2]];
  const hbAt={};HB_MEL.forEach(([b,n,d])=>hbAt[Math.round(b*4)]=[n,d]);
  const CH={C:[36,[60,64,67]],G:[31,[59,62,67]],G7:[31,[59,62,65]],C7:[36,[58,64,67]],F:[29,[60,65,69]]};
  const HB_BARS=['C','G','G7','C','C7','F','C','C'];
  const tracks=[
    {name:'Happy Birthday',sub:'music box waltz',step:.1,len:96,play(s,t,loop){
      const m=hbAt[s];if(m){bell(m[0]+12,t,.22,musicBus,1.3+m[1]*.5);if(loop%2)bell(m[0]+24,t+.01,.05,musicBus,1)}
      if(s%4===0){const b=s/4,k=((b-1)%24+24)%24,bar=Math.floor(k/3),pos=k%3;let c=CH[HB_BARS[bar]];if(bar===6&&pos===2)c=CH.G7;
        if(pos===0){bass(c[0]+12,t,.9,.2);if(loop>0)pad(c[1],t,1.1,.014)}else chord(c[1],t,.25,.035,.008);
        if(loop%2&&pos===2)bell(c[1][(b*7)%3]+24,t+.2,.035,musicBus,.9)}}},
    {name:'Soft & Sweet',sub:'lo-fi love loop',step:60/76/4,len:64,play(s,t,loop){
      const P=[[41,[57,60,64,67]],[40,[55,59,62,64]],[38,[53,57,60,64]],[36,[52,55,59,62]]];
      const bar=s>>4,i=s&15,[b,ns]=P[bar];if(i%2)t+=.03;
      if(i===0){chord(ns,t,this.step*15,.075);bass(b,t,this.step*6,.3);pad(ns.map(n=>n+12),t,this.step*15,.012)}
      if(i===10)chord(ns.slice(1),t,this.step*4,.04,.012);
      if(i===8)bass(b,t,this.step*3,.22);if(i===14)bass(b+12,t,this.step*1.4,.14);
      const groove=loop>0||bar>0;
      if(groove){if(i===0||i===7||i===10)kick(t,i===0?.45:.3);if(i===4||i===12)rim(t,.1);if(i%2===0)hat(t,i%4?.025:.045)}
      if(loop>0&&i%2===0){const r=seeded((loop>>1)*977+s);if(r<.3){const pent=[72,74,76,79,81,84];bell(pent[Math.floor(seeded(r*99+s)*pent.length)],t,.07,musicBus,1.4)}}
      if(Math.random()<.2)crackle(t+Math.random()*this.step)}},
    {name:'Starlight',sub:'dreamy lullaby',step:.24,len:48,play(s,t,loop){
      const P=[[36,[60,64,67]],[33,[57,60,64]],[29,[57,60,65]],[31,[55,59,62]],[36,[60,64,67]],[33,[57,60,64]],[38,[57,62,65]],[31,[55,59,62]]];
      const bar=Math.floor(s/6),i=s%6,[b,ns]=P[bar],tones=[ns[0],ns[1],ns[2],ns[0]+12];
      bell(tones[[0,1,2,3,2,1][i]]+12,t,i===0?.13:.09,musicBus,1.6);
      if(i===0){pad(ns,t,this.step*6,.02);bass(b+12,t,this.step*5,.17);if(bar%2===0&&loop>0)bell(ns[2]+24,t+.02,.05,musicBus,2.6)}}}
  ];
  let cur=0,playing=false,stepN=0,nextT=0,timer=null,started=false,onUi=()=>{};
  function sched(){const tr=tracks[cur];while(nextT<ctx.currentTime+.2){tr.play(stepN%tr.len,nextT,Math.floor(stepN/tr.len));nextT+=tr.step;stepN++}}
  function halt(){playing=false;clearInterval(timer);timer=null;tracks.forEach(t=>t.file&&t.file.pause());if(ctx){musicBus.gain.cancelScheduledValues(ctx.currentTime);musicBus.gain.setTargetAtTime(0,ctx.currentTime,.06)}}
  function play(i){if(!init())return;started=true;if(i!=null&&i!==cur){halt();cur=i;stepN=0}if(playing)return;playing=true;const tr=tracks[cur];
    if(tr.file){tr.file.volume=vol;tr.file.play().catch(()=>{})}
    else{musicBus.gain.cancelScheduledValues(ctx.currentTime);musicBus.gain.setTargetAtTime(vol,ctx.currentTime,.05);nextT=ctx.currentTime+.08;sched();timer=setInterval(sched,40)}
    onUi()}
  function pause(){halt();onUi()}
  // Optional: the user's own song file.
  const own=new Audio();own.loop=true;own.preload='auto';let ownAdded=false;
  own.addEventListener('canplay',()=>{if(ownAdded)return;ownAdded=true;tracks.push({name:'Our song',sub:'just for you',file:own});if(!started)cur=tracks.length-1;onUi()});
  own.src='music.mp3';
  return{
    init,play,pause,
    toggle(){playing?pause():play()},
    next(){play((cur+1)%tracks.length)},
    isPlaying:()=>playing,track:()=>tracks[cur],
    setVol(v){vol=v;if(ctx&&playing&&!tracks[cur].file)musicBus.gain.setTargetAtTime(v,ctx.currentTime,.05);tracks.forEach(t=>t.file&&(t.file.volume=v))},
    onChange(f){onUi=f},
    ctx:()=>ctx,mtof,
    /* sound effects */
    note(n,v=.25){if(!init())return;bell(n,ctx.currentTime+.01,v,sfxBus,1.6)},
    chime(){if(!init())return;const t=ctx.currentTime;[84,88,91,96].forEach((n,i)=>bell(n,t+i*.07,.14,sfxBus,1.4))},
    pop(){if(!init())return;const t=ctx.currentTime,bp=filt('bandpass',1400,sfxBus,.8),a=g(bp);a.gain.setValueAtTime(.9,t);a.gain.exponentialRampToValueAtTime(.001,t+.09);nz(t,.1,a);
      const b=g(sfxBus);b.gain.setValueAtTime(.35,t);b.gain.exponentialRampToValueAtTime(.001,t+.09);const x=o('sine',520,t,t+.1,b);x.frequency.exponentialRampToValueAtTime(110,t+.08)},
    whoosh(){if(!init())return;const t=ctx.currentTime,bp=filt('bandpass',400,sfxBus,.9),a=g(bp);bp.frequency.exponentialRampToValueAtTime(1800,t+.4);a.gain.setValueAtTime(0,t);a.gain.linearRampToValueAtTime(.45,t+.08);a.gain.exponentialRampToValueAtTime(.001,t+.5);nz(t,.55,a)},
    low(){if(!init())return;const t=ctx.currentTime,a=g(sfxBus);a.gain.setValueAtTime(.25,t);a.gain.exponentialRampToValueAtTime(.001,t+.35);const x=o('triangle',240,t,t+.4,a);x.frequency.exponentialRampToValueAtTime(110,t+.3)},
    boom(){if(!init())return;const t=ctx.currentTime,lp=filt('lowpass',320,sfxBus),a=g(lp);a.gain.setValueAtTime(.9,t);a.gain.exponentialRampToValueAtTime(.001,t+1.3);nz(t,1.3,a);
      const b=g(sfxBus);b.gain.setValueAtTime(.5,t);b.gain.exponentialRampToValueAtTime(.001,t+.5);const x=o('sine',90,t,t+.5,b);x.frequency.exponentialRampToValueAtTime(30,t+.4);
      for(let i=0;i<9;i++){const tt=t+.25+Math.random()*.9,hp=filt('highpass',4000,sfxBus),c=g(hp);c.gain.setValueAtTime(.12,tt);c.gain.exponentialRampToValueAtTime(.001,tt+.03);nz(tt,.04,c)}},
    melody:HB_MEL.map(m=>m[1])
  };
})();

/* ---------- player UI ---------- */
const playBtn=$('#playBtn'),player=$('#player');
const ICON_PLAY='<svg viewBox="0 0 24 24"><path d="M7 4.5v15l12.5-7.5z"/></svg>',ICON_PAUSE='<svg viewBox="0 0 24 24"><path d="M6 4.5h4.2v15H6zM13.8 4.5H18v15h-4.2z"/></svg>';
function playerUi(){const on=SND.isPlaying(),tr=SND.track();playBtn.innerHTML=on?ICON_PAUSE:ICON_PLAY;playBtn.setAttribute('aria-label',on?'Pause music':'Play music');player.classList.toggle('playing',on);$('#pname').textContent=tr.name;$('#psub').textContent=tr.sub}
SND.onChange(playerUi);playerUi();
playBtn.onclick=()=>SND.toggle();$('#nextBtn').onclick=()=>{SND.next();toast('♫ Now playing: '+SND.track().name)};$('#pinfo').onclick=()=>{SND.next();toast('♫ Now playing: '+SND.track().name)};
$('#vol').oninput=e=>SND.setVol(+e.target.value);
const vid=$('#vid');let resumeAfterVideo=false;
vid.addEventListener('play',()=>{if(SND.isPlaying()){resumeAfterVideo=true;SND.pause()}});
['pause','ended'].forEach(ev=>vid.addEventListener(ev,()=>{if(resumeAfterVideo){resumeAfterVideo=false;SND.play()}}));

/* ---------- toast & emoji bursts ---------- */
let toastT;function toast(msg,ms=2600){const t=$('#toast');t.textContent=msg;t.classList.add('show');clearTimeout(toastT);toastT=setTimeout(()=>t.classList.remove('show'),ms)}
function burst(x,y,n=22,set=['✦','♡','✧','♥','✿']){for(let i=0;i<n;i++){const s=document.createElement('i');s.className='spark';s.textContent=set[Math.random()*set.length|0];s.style.left=x+'px';s.style.top=y+'px';s.style.color=['#c87579','#d7ae77','#713d47','#eaa6a0'][i%4];s.style.setProperty('--x',(Math.random()-.5)*300+'px');s.style.setProperty('--y',(-70-Math.random()*240)+'px');document.body.appendChild(s);setTimeout(()=>s.remove(),1500)}}
const center=el=>{const r=el.getBoundingClientRect();return[r.left+r.width/2,r.top+r.height/2]};

/* ---------- FX canvas: confetti, fireworks, cursor sparkle ---------- */
const fx=$('#fx'),fc=fx.getContext('2d');let parts=[],fxOn=false;
function sizeFx(){fx.width=innerWidth*DPR;fx.height=innerHeight*DPR}sizeFx();addEventListener('resize',sizeFx);
const PAL=['#c87579','#d7ae77','#713d47','#eaa6a0','#f3c6bd','#9cc79a','#8fb3c9','#b28bc0'];
function addParts(a){parts.push(...a);if(!fxOn){fxOn=true;requestAnimationFrame(fxTick)}}
function fxTick(){fc.setTransform(DPR,0,0,DPR,0,0);fc.clearRect(0,0,innerWidth,innerHeight);
  for(let i=parts.length-1;i>=0;i--){const p=parts[i];p.life--;p.vx*=p.drag;p.vy=p.vy*p.drag+p.g;p.x+=p.vx;p.y+=p.vy;p.rot+=p.vr;
    if(p.life<=0||p.y>innerHeight+50){parts.splice(i,1);continue}
    fc.globalAlpha=Math.min(1,p.life/p.fade);fc.fillStyle=p.c;
    if(p.k==='c'){fc.save();fc.translate(p.x,p.y);fc.rotate(p.rot);fc.scale(1,Math.cos(p.rot*1.7));fc.fillRect(-p.w/2,-p.h/2,p.w,p.h);fc.restore()}
    else{fc.beginPath();fc.arc(p.x,p.y,p.r,0,6.3);fc.fill()}}
  fc.globalAlpha=1;if(parts.length)requestAnimationFrame(fxTick);else{fxOn=false;fc.clearRect(0,0,innerWidth,innerHeight)}}
function confetti(x,y,n=90,spread=1){const a=[];for(let i=0;i<n;i++){const ang=rand(-Math.PI*.9,-Math.PI*.1),sp=rand(5,13)*spread;a.push({k:'c',x,y,vx:Math.cos(ang)*sp,vy:Math.sin(ang)*sp,g:.22,drag:.965,life:rand(110,170),fade:40,w:rand(6,10),h:rand(8,14),rot:rand(0,6),vr:rand(-.25,.25),c:PAL[i%PAL.length]})}addParts(a)}
function confettiRain(n=140){const a=[];for(let i=0;i<n;i++)a.push({k:'c',x:rand(0,innerWidth),y:rand(-200,-10),vx:rand(-1,1),vy:rand(1,4),g:.06,drag:.995,life:rand(220,320),fade:50,w:rand(6,10),h:rand(8,14),rot:rand(0,6),vr:rand(-.2,.2),c:PAL[i%PAL.length]});addParts(a)}
function firework(x,y){const hue=rand(0,360),a=[];for(let i=0;i<90;i++){const ang=Math.PI*2*i/90,sp=rand(2,6.5);a.push({k:'d',x,y,vx:Math.cos(ang)*sp,vy:Math.sin(ang)*sp,g:.06,drag:.965,life:rand(70,110),fade:45,r:rand(1.3,2.6),rot:0,vr:0,c:`hsl(${hue+rand(-25,25)},90%,${rand(60,75)}%)`})}addParts(a)}
if(!reduced&&matchMedia('(pointer:fine)').matches){let lastSp=0;addEventListener('pointermove',e=>{const n=performance.now();if(n-lastSp<35)return;lastSp=n;addParts([{k:'d',x:e.clientX,y:e.clientY,vx:rand(-.6,.6),vy:rand(-.2,.6),g:.03,drag:.98,life:rand(30,50),fade:30,r:rand(1,2.4),rot:0,vr:0,c:PAL[Math.random()*5|0]}])})}

/* ---------- drifting petals ---------- */
(function(){if(reduced)return;const c=$('#petals'),x=c.getContext('2d');let W,H;const P=[];
  function size(){W=innerWidth;H=innerHeight;c.width=W*DPR;c.height=H*DPR;x.setTransform(DPR,0,0,DPR,0,0)}size();addEventListener('resize',size);
  for(let i=0;i<16;i++)P.push({x:rand(0,innerWidth),y:rand(-innerHeight,innerHeight),s:rand(5,10),vy:rand(.25,.7),sw:rand(0,6),r:rand(0,6),vr:rand(-.02,.02),c:['#e9a5a5','#f3c6bd','#d7ae77','#eab3ae'][i%4]});
  (function tick(t){x.clearRect(0,0,W,H);for(const p of P){p.y+=p.vy;p.r+=p.vr;const px=p.x+Math.sin(t/1400+p.sw)*22;if(p.y>H+20){p.y=-20;p.x=rand(0,W)}
    x.save();x.translate(px,p.y);x.rotate(p.r);x.globalAlpha=.55;x.fillStyle=p.c;x.beginPath();x.ellipse(0,0,p.s,p.s*.6,0,0,6.3);x.fill();x.restore()}
    requestAnimationFrame(tick)})(0)})();

/* ---------- opening gate ---------- */
function openGate(withMusic){const gate=$('#gate');if(gate.classList.contains('open'))return;gate.classList.add('open');SND.init();
  setTimeout(()=>{SND.chime();confetti(innerWidth/2,innerHeight*.55,140,1.1)},350);
  if(withMusic)setTimeout(()=>SND.play(),900);
  setTimeout(()=>{document.body.classList.remove('locked');startTyper()},1100);
  setTimeout(()=>{gate.classList.add('gone');confettiRain(90)},2000)}
$('#gateBtn').onclick=()=>openGate(true);$('#gateQuiet').onclick=()=>openGate(false);

/* ---------- typewriter ---------- */
function startTyper(){const words=['my favorite person','the prettiest smile','my sunshine','the birthday girl','Soha ♡'];let w=0,i=0,del=false;const el=$('#typed');
  (function step(){const word=words[w];el.textContent=word.slice(0,i);if(!del&&i<word.length){i++;setTimeout(step,85)}else if(!del){del=true;setTimeout(step,1600)}else if(i>0){i--;setTimeout(step,40)}else{del=false;w=(w+1)%words.length;setTimeout(step,300)}})()}

/* ---------- hero: portrait + balloons ---------- */
const compliments=['Cutest person on the internet 🥹','That smile? Illegal.','10/10, would love again','Prettiest birthday girl ever','Okay stop being this adorable'];let ci=0;
$('#portrait').onclick=e=>{burst(e.clientX,e.clientY,16,['♥','♡','💗']);SND.note(84,.15);toast(compliments[ci++%compliments.length])};
const balloonBox=$('#balloons'),BCOL=['#e9a5a5','#d7ae77','#c87579','#b28bc0','#8fb3c9','#f3c6bd','#9cc79a'],BPOS=[[3,16],[9,58],[86,11],[91,46],[4,88],[86,90],[94,28]];let popped=0;
BPOS.forEach(([l,t],i)=>{const b=document.createElement('button');b.className='balloon';b.setAttribute('aria-label','Pop balloon');b.style.cssText=`left:${l}%;top:${t}%;--c:${BCOL[i]};--d:${rand(5,8).toFixed(1)}s;animation-delay:-${rand(0,5).toFixed(1)}s`;if(l>50)b.style.left=`calc(${l}% - 56px)`;
  b.onclick=e=>{SND.pop();b.classList.add('pop');burst(e.clientX,e.clientY,10,['✦','✧','•']);popped++;
    if(popped===BPOS.length){setTimeout(()=>{toast('You popped them all! 🎈 A kiss for every single one 😘',3200);confetti(innerWidth/2,innerHeight*.4,120);SND.chime()},200);popped=0;setTimeout(()=>$$('.balloon').forEach(x=>{x.classList.remove('pop')}),2500)}};
  balloonBox.appendChild(b)});
$('#popHint').onclick=()=>{$$('.balloon').forEach((b,i)=>setTimeout(()=>{b.animate([{transform:'scale(1)'},{transform:'scale(1.25)'},{transform:'scale(1)'}],{duration:350})},i*70));toast('Tap the balloons to pop them 🎈')};
$('#wishBtn').onclick=e=>{burst(e.clientX||innerWidth/2,e.clientY||innerHeight*.7,24);setTimeout(()=>$('#cake').scrollIntoView({behavior:'smooth'}),300)};

/* ---------- cake ---------- */
const candles=$$('.candle'),cakeMsg=$('#cakeMsg');const candleLines=['One wish down ✦','Two! You\'re good at this.','Three… keep going!','Four, almost there!'];
const lit=()=>candles.filter(c=>!c.classList.contains('out'));
function blow(c){if(c.classList.contains('out'))return;c.classList.add('out');SND.whoosh();const n=5-lit().length;
  if(n<5)cakeMsg.textContent=candleLines[n-1];
  else{cakeMsg.textContent='Happy birthday, my love! May every single wish come true 🎂';setTimeout(()=>{confetti(innerWidth*.3,innerHeight*.6,90);confetti(innerWidth*.7,innerHeight*.6,90);SND.chime();SND.play(0);toast('🎵 Happy birthday to youuu 🎵',3500)},350)}}
candles.forEach(c=>c.onclick=()=>blow(c));
$('#relight').onclick=()=>{candles.forEach((c,i)=>setTimeout(()=>{c.classList.remove('out');SND.note(72+i*2,.1)},i*120));cakeMsg.textContent='Fresh candles! Make another wish ✦'};
let listening=false;
$('#micBtn').onclick=async()=>{if(listening)return;if(!lit().length){toast('Relight the candles first ✦');return}
  try{const stream=await navigator.mediaDevices.getUserMedia({audio:true});const c=SND.init();const src=c.createMediaStreamSource(stream),an=c.createAnalyser();an.fftSize=1024;src.connect(an);const sink=c.createGain();sink.gain.value=0;an.connect(sink);sink.connect(c.destination);
    listening=true;$('#micBtn').textContent='🌬️ Listening… blow!';const data=new Uint8Array(an.fftSize);let hot=0,last=0;const t0=performance.now();
    (function check(now){an.getByteTimeDomainData(data);let sum=0;for(const v of data){const x=(v-128)/128;sum+=x*x}const rms=Math.sqrt(sum/data.length);
      if(rms>.11){hot++;if(hot>2&&now-last>200){const l=lit();if(l.length)blow(l[Math.random()*l.length|0]);last=now}}else hot=Math.max(0,hot-1);
      if(lit().length&&now-t0<20000)requestAnimationFrame(check);else{stream.getTracks().forEach(t=>t.stop());src.disconnect();listening=false;$('#micBtn').textContent='🎤 Blow with mic'}})(performance.now())}
  catch(e){toast('No mic? Just tap each flame instead ♡')}};

/* ---------- reasons deck ---------- */
const REASONS=['The way your whole face lights up when you laugh.','You make ordinary days feel like little adventures.','Your kindness, even when nobody is watching.','You remember the tiny things that matter.','You are my favorite notification.','Your hugs fix things words can\'t.','You\'re beautiful, and somehow even more on the inside.','You dream big and still keep your feet on the ground.','You make me want to be a better person.','Your jokes. Yes, even the terrible ones.','Being with you feels like home.','Simply because you\'re you, and there\'s only one of you.'];
const deck=$('#deck');let order=REASONS.map((_,i)=>i),seenR=new Set([0]),deckBusy=false;
const cards=REASONS.map((r,i)=>{const c=document.createElement('div');c.className='rcard';c.innerHTML=`<span class="num">#${i+1}</span><p>${r}</p><small>tap for the next one →</small>`;deck.appendChild(c);return c});
function layoutDeck(){order.forEach((idx,pos)=>{const c=cards[idx];c.style.zIndex=100-pos;c.style.opacity=pos<3?1:0;c.style.transform=pos<3?`translateY(${pos*12}px) scale(${1-pos*.05}) rotate(${pos?(pos%2?2.5:-2.5):0}deg)`:'translateY(30px) scale(.85)'});$('#deckCount').textContent=`Reason ${order[0]+1} of ${REASONS.length} · ${seenR.size} read`}
function nextReason(){if(deckBusy)return;deckBusy=true;const top=cards[order[0]];top.style.transform=`translate(${Math.random()<.5?'-':''}120%,-30px) rotate(${rand(-25,25)}deg)`;top.style.opacity=0;SND.note([72,74,76,79,81,84][order[0]%6],.12);
  setTimeout(()=>{order.push(order.shift());seenR.add(order[0]);layoutDeck();deckBusy=false;if(seenR.size===REASONS.length){seenR.add('done');toast('You read them all. Now you know (a little) why I love you ♡',3500);const[x,y]=center(deck);burst(x,y,30)}},380)}
deck.onclick=nextReason;deck.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();nextReason()}};layoutDeck();

/* ---------- gifts ---------- */
const openedGifts=new Set();
$$('.gift').forEach((gft,i)=>gft.onclick=()=>{gft.classList.add('shake');SND.note(67+i*4,.12);
  setTimeout(()=>{gft.classList.remove('shake');$$('.gift').forEach(x=>x.classList.remove('opened'));gft.classList.add('opened');$('#giftMessage').textContent=gft.dataset.gift;SND.chime();const[x,y]=center(gft);confetti(x,y,60,.8);openedGifts.add(i);
    if(openedGifts.size===3&&!openedGifts.has('all')){openedGifts.add('all');setTimeout(()=>toast('All three unwrapped! The real gift is you though 🎁'),900)}},480)});

/* ---------- letter ---------- */
const envelope=$('#envelope'),tapNote=$('#tapNote');
function toggleLetter(){const open=envelope.classList.toggle('open');tapNote.textContent=open?'A little reminder: you are so loved ♡':'Tap the envelope to open your letter';if(open){SND.whoosh();const[x,y]=center(envelope);burst(x,y,14)}}
envelope.onclick=toggleLetter;envelope.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();toggleLetter()}};

/* ---------- scratch card ---------- */
(function(){const cv=$('#scratchCanvas'),box=$('#scratch'),x=cv.getContext('2d');let down=false,last=null,done=false,moves=0;
  function paint(){const w=box.clientWidth,h=box.clientHeight;cv.width=w*DPR;cv.height=h*DPR;x.setTransform(DPR,0,0,DPR,0,0);x.globalCompositeOperation='source-over';
    const gr=x.createLinearGradient(0,0,w,h);gr.addColorStop(0,'#e7c48f');gr.addColorStop(.45,'#f6e2b8');gr.addColorStop(.55,'#d7ae77');gr.addColorStop(1,'#c89a5f');x.fillStyle=gr;x.fillRect(0,0,w,h);
    for(let i=0;i<70;i++){x.fillStyle=`rgba(255,255,255,${rand(.15,.5)})`;x.beginPath();x.arc(rand(0,w),rand(0,h),rand(.6,1.8),0,6.3);x.fill()}
    x.fillStyle='#7a5530';x.textAlign='center';x.font='italic 600 24px "Playfair Display",serif';x.fillText('Scratch me ✦',w/2,h/2-4);x.font='600 11px "DM Sans",sans-serif';x.fillText('A SECRET IS HIDING HERE',w/2,h/2+22);x.globalCompositeOperation='destination-out'}
  paint();document.fonts&&document.fonts.ready.then(()=>{if(!done&&!moves)paint()});
  const pt=e=>{const r=cv.getBoundingClientRect();return[e.clientX-r.left,e.clientY-r.top]};
  function scratch(p){x.lineWidth=40;x.lineCap='round';x.beginPath();x.moveTo(...(last||p));x.lineTo(...p);x.stroke();last=p;if(++moves%12===0)check()}
  function check(){const d=x.getImageData(0,0,cv.width,cv.height).data;let clear=0,tot=0;for(let i=3;i<d.length;i+=64){tot++;if(d[i]===0)clear++}
    if(clear/tot>.5&&!done){done=true;cv.classList.add('done');SND.chime();const[cx,cy]=center(box);confetti(cx,cy,110);toast('Coupon unlocked! Redeem anytime 💌')}}
  cv.addEventListener('pointerdown',e=>{down=true;last=null;cv.setPointerCapture(e.pointerId);scratch(pt(e))});
  cv.addEventListener('pointermove',e=>{if(down)scratch(pt(e))});
  ['pointerup','pointercancel'].forEach(ev=>cv.addEventListener(ev,()=>{down=false;last=null}))})();

/* ---------- polaroids + lightbox ---------- */
const photos=$$('.polaroid').map(p=>({src:p.querySelector('img').src,alt:p.querySelector('img').alt,cap:p.querySelector('span').textContent}));
const lb=$('#lightbox'),lbImg=lb.querySelector('img'),lbCap=lb.querySelector('figcaption');let lbI=0;
function showPhoto(i){lbI=(i+photos.length)%photos.length;const p=photos[lbI];lbImg.src=p.src;lbImg.alt=p.alt;lbCap.textContent=p.cap}
function openLb(i){showPhoto(i);lb.classList.add('show');SND.note(79,.1)}function closeLb(){lb.classList.remove('show')}
$$('.polaroid').forEach(p=>{p.onclick=()=>openLb(+p.dataset.i);
  p.addEventListener('pointermove',e=>{if(e.pointerType!=='mouse')return;const r=p.getBoundingClientRect(),dx=(e.clientX-r.left)/r.width-.5,dy=(e.clientY-r.top)/r.height-.5;p.style.setProperty('--rx',(-dy*14)+'deg');p.style.setProperty('--ry',(dx*14)+'deg');p.style.setProperty('--r','0deg')});
  p.addEventListener('pointerleave',()=>{p.style.removeProperty('--rx');p.style.removeProperty('--ry');p.style.removeProperty('--r')})});
lb.querySelector('.lb-close').onclick=closeLb;lb.querySelector('.lb-prev').onclick=()=>showPhoto(lbI-1);lb.querySelector('.lb-next').onclick=()=>showPhoto(lbI+1);
lb.addEventListener('click',e=>{if(e.target===lb)closeLb()});
let sx=null;lb.addEventListener('touchstart',e=>sx=e.touches[0].clientX,{passive:true});lb.addEventListener('touchend',e=>{if(sx==null)return;const dx=e.changedTouches[0].clientX-sx;if(Math.abs(dx)>50)showPhoto(lbI+(dx<0?1:-1));sx=null});
document.addEventListener('keydown',e=>{if(!lb.classList.contains('show'))return;if(e.key==='Escape')closeLb();if(e.key==='ArrowRight')showPhoto(lbI+1);if(e.key==='ArrowLeft')showPhoto(lbI-1)});

/* ---------- catch-the-hearts game ---------- */
(function(){const cv=$('#gameCanvas'),x=cv.getContext('2d'),over=$('#gameOver');let W=0,H=0,items=[],floats=[],bx=0,score=0,left=30,run=false,lastT=0,acc=0,shake=0;
  const EMO='"Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif';const TYPES={heart:['💖',1],star:['🌟',5],cloud:['🌧️',-3]};
  function size(){const r=cv.getBoundingClientRect();W=r.width;H=r.height;cv.width=W*DPR;cv.height=H*DPR;x.setTransform(DPR,0,0,DPR,0,0);if(!bx)bx=W/2;draw()}
  addEventListener('resize',size);
  const best=()=>+localStorage.getItem('sohaBest')||0;const showBest=()=>{$('#gBest').textContent=best()?`Best score: ${best()} ♡`:''};showBest();
  function draw(){x.clearRect(0,0,W,H);x.save();if(shake>0)x.translate(rand(-4,4),rand(-4,4));x.textAlign='center';x.textBaseline='middle';
    for(const it of items){x.font=`${it.s}px ${EMO}`;x.fillText(TYPES[it.t][0],it.x+Math.sin(it.y/40+it.w)*8,it.y)}
    x.font=`54px ${EMO}`;x.fillText('🧺',bx,H-42);
    for(const f of floats){x.globalAlpha=Math.max(0,f.l/40);x.fillStyle=f.c;x.font='700 18px "DM Sans",sans-serif';x.fillText(f.txt,f.x,f.y)}x.globalAlpha=1;x.restore()}
  function loop(now){if(!run)return;const dt=Math.min(.05,(now-lastT)/1000);lastT=now;left-=dt;acc+=dt;shake=Math.max(0,shake-dt);
    const rate=Math.max(.22,.55-(30-left)*.011);if(acc>rate){acc=0;const r=Math.random();items.push({t:r<.1?'star':r<.26?'cloud':'heart',x:rand(24,W-24),y:-30,vy:rand(120,200)+(30-left)*5,s:rand(28,36),w:rand(0,6)})}
    for(let i=items.length-1;i>=0;i--){const it=items[i];it.y+=it.vy*dt;
      if(it.y>H-78&&it.y<H-30&&Math.abs(it.x-bx)<46){const v=TYPES[it.t][1];score=Math.max(0,score+v);floats.push({x:it.x,y:H-90,l:40,txt:(v>0?'+':'')+v,c:v>0?'#c87579':'#5b6b8c'});
        if(it.t==='heart')SND.note(72+(score%12),.1);else if(it.t==='star')SND.chime();else{SND.low();shake=.25}items.splice(i,1);continue}
      if(it.y>H+40)items.splice(i,1)}
    for(let i=floats.length-1;i>=0;i--){floats[i].y-=1;if(--floats[i].l<=0)floats.splice(i,1)}
    $('#gScore').textContent='♡ '+score;$('#gTime').textContent=Math.ceil(Math.max(0,left))+'s';draw();
    if(left<=0)end();else requestAnimationFrame(loop)}
  function start(){size();items=[];floats=[];score=0;left=30;acc=0;run=true;over.classList.add('hidden');lastT=performance.now();SND.note(79,.15);requestAnimationFrame(loop)}
  function end(){run=false;items=[];draw();const b=best();if(score>b)localStorage.setItem('sohaBest',score);
    $('#gTitle').textContent=score>=40?'You caught ALL my love 💘':score>=20?`${score} pieces of my heart!`:`${score} hearts caught`;
    $('#gText').textContent=score>=40?'Not surprising. It was always yours anyway.':score>=20?'So good! But there\'s plenty more where that came from.':'Cute! But my love falls faster than that. Try again ♡';
    $('#gStart').textContent='Play again ✦';showBest();over.classList.remove('hidden');const[cx,cy]=center(cv);confetti(cx,cy,score>=20?120:50);SND.chime()}
  const move=e=>{const r=cv.getBoundingClientRect();bx=Math.max(28,Math.min(W-28,e.clientX-r.left));if(!run)draw()};
  cv.addEventListener('pointermove',move);cv.addEventListener('pointerdown',move);
  addEventListener('keydown',e=>{if(!run)return;if(e.key==='ArrowLeft'){bx=Math.max(28,bx-30);e.preventDefault()}if(e.key==='ArrowRight'){bx=Math.min(W-28,bx+30);e.preventDefault()}});
  $('#gStart').onclick=start;size()})();

/* ---------- wish lanterns ---------- */
(function(){const st=$('#stars');for(let i=0;i<70;i++){const s=document.createElement('i');s.className='star';const z=rand(1,2.6);s.style.cssText=`left:${rand(0,100)}%;top:${rand(0,100)}%;width:${z}px;height:${z}px;--t:${rand(2,5).toFixed(1)}s;animation-delay:-${rand(0,5).toFixed(1)}s`;st.appendChild(s)}
  const sky=$('#sky'),input=$('#wishInput');let count=0;
  const PRESET={'More joy':'More joy, every single day','Little adventures':'Little adventures together','Big dreams':'Every big dream coming true','Cozy days':'Slow mornings & cozy days','Us, always':'Us, always ♡'};
  function release(text){const l=document.createElement('div');l.className='lantern';l.style.left=rand(8,82)+'%';l.style.setProperty('--dx',rand(-80,80)+'px');l.style.setProperty('--dur',rand(10,14)+'s');
    l.innerHTML='<div class="body"></div><div class="lw"></div>';l.querySelector('.lw').textContent=text;sky.appendChild(l);setTimeout(()=>l.remove(),15000);
    count++;$('#skyCount').textContent=`${count} wish${count>1?'es':''} in the sky`;SND.note([76,79,83,84,88][count%5],.14);
    if(count===5)setTimeout(()=>toast('Five wishes up there. The stars are taking notes ✨'),1200)}
  $('#wishForm').onsubmit=e=>{e.preventDefault();const v=input.value.trim();if(!v){input.focus();toast('Write a little wish first ✍️');return}release(v);input.value=''};
  $$('.chip').forEach(c=>c.onclick=()=>release(PRESET[c.textContent]||c.textContent));
  setTimeout(()=>release('Happy birthday, Soha'),400)})();

/* ---------- musical title letters ---------- */
(function(){const h=$('#songTitle'),words=[['Happy',''],['Birthday,',''],['Soha','accent']];let k=0;
  words.forEach(([w,cls],wi)=>{const span=document.createElement('span');span.style.whiteSpace='nowrap';if(cls)span.className=cls;
    [...w].forEach(ch=>{const s=document.createElement('span');s.className='tl';s.textContent=ch;s.setAttribute('aria-hidden','true');
      s.onclick=()=>{const n=SND.melody[k%SND.melody.length];k++;SND.note(n+12,.25);s.classList.remove('jump');void s.offsetWidth;s.classList.add('jump');const[x,y]=center(s);burst(x,y,5,['♪','♫','♡']);
        if(k%SND.melody.length===0){toast('You played the whole song! 🎶',3000);confetti(innerWidth/2,innerHeight*.5,120)}};span.appendChild(s)});
    h.appendChild(span);if(wi===1)h.appendChild(document.createElement('br'));else if(wi===0)h.appendChild(document.createTextNode(' '))})})();

/* ---------- fireworks finale ---------- */
let firing=false;$('#fireBtn').onclick=()=>{if(firing)return;firing=true;for(let i=0;i<9;i++)setTimeout(()=>{firework(rand(.15,.85)*innerWidth,rand(.12,.45)*innerHeight);SND.boom()},i*380+rand(0,150));
  setTimeout(()=>{confettiRain(160);toast('Happy birthday, my love. Here\'s to your best year yet 🥂',4000);firing=false},3800)};

/* ---------- secret heart ---------- */
let heartTaps=0;$('#secretHeart').onclick=e=>{heartTaps++;SND.note(84+heartTaps*2,.12);burst(e.clientX,e.clientY,heartTaps===5?40:8,['♥','♡','💗']);
  if(heartTaps===5){$('#secretHeart').textContent='♥';toast('You found the secret: I love you bigger than all these little hearts.',4000);confettiRain(100);heartTaps=0}};

/* ---------- scroll reveal + progress ---------- */
const obs=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add('seen');obs.unobserve(e.target)}}),{threshold:.12});$$('.reveal').forEach(el=>obs.observe(el));
addEventListener('scroll',()=>{const h=document.documentElement;$('#progress').style.width=(h.scrollTop/(h.scrollHeight-h.clientHeight)*100)+'%'},{passive:true});

}
