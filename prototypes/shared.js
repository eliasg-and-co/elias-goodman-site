// Shared by the three directions: one audio engine, the live feeds, and the rooms.
const $=q=>document.querySelector(q), calm=matchMedia('(prefers-reduced-motion:reduce)');
const compact=()=>innerWidth<=760, clamp=(x,a,b)=>Math.max(a,Math.min(b,x)), css=n=>getComputedStyle(document.documentElement).getPropertyValue(n).trim();

/* ── live feeds. A failed feed keeps its last true value and says when it was read. ── */
const RUN={miles:6.74,text:'last run, Aug 31: 6.74 miles at 7:57 a mile'};   // typed in, not live, so it carries its date
const live={ temp:null, wind:null, delays:null, games:null, run:{text:RUN.text,value:RUN.miles,at:0} };
const NAMES={temp:'temperature',wind:'wind',delays:'subway',games:'games'};
try{ const s=JSON.parse(localStorage.getItem('proto-live')||'{}'); for(const k in NAMES) if(s[k]) live[k]={...s[k],stale:true}; }catch(e){}
const clock=t=>new Date(t).toLocaleString('en-US',{month:'short',day:'numeric',hour:'numeric',minute:'2-digit',timeZone:'America/New_York'});
const lineFor=k=>!live[k]?NAMES[k]+': no reading yet':live[k].text+(live[k].stale?' (last read '+clock(live[k].at)+')':'');
const getJSON=async u=>{const r=await fetch(u);if(!r.ok)throw Error(r.status);return r.json();};
async function readWeather(){
  const c=(await getJSON('https://api.open-meteo.com/v1/forecast?latitude=40.7128&longitude=-74.0060&current=temperature_2m,wind_speed_10m,wind_direction_10m&temperature_unit=fahrenheit&wind_speed_unit=mph')).current;
  const dir=['north','northeast','east','southeast','south','southwest','west','northwest'][Math.round(c.wind_direction_10m/45)%8], t=Math.round(c.temperature_2m), w=Math.round(c.wind_speed_10m);
  return {temp:{value:t,text:t+'°F'},wind:{value:w,text:'wind '+w+' mph from the '+dir}};
}
async function readDelays(){
  const now=Date.now()/1000, routes=new Set();
  for(const {alert:a} of (await getJSON('https://api-endpoint.mta.info/Dataservice/mtagtfsfeeds/camsys%2Fsubway-alerts.json')).entity||[]){
    if(!a||(a['transit_realtime.mercury_alert']||{}).alert_type!=='Delays') continue;
    const p=a.active_period||[]; if(p.length&&!p.some(p=>(p.start==null||now>=p.start)&&(p.end==null||now<p.end))) continue;
    for(const i of a.informed_entity||[]) if(i.route_id) routes.add(i.route_id);
  }
  const l=[...routes].sort();
  return {delays:{value:l.length,text:l.length?'delays on the '+(l.length>1?l.slice(0,-1).join(', ')+' and ':'')+l[l.length-1]:'no subway delays'}};
}
async function readGames(){
  const day=new Date().toLocaleDateString('en-CA',{timeZone:'America/New_York'}).replace(/-/g,'');
  const L=[['basketball/nba',['NY','BKN']],['hockey/nhl',['NYR','NYI']],['football/nfl',['NYG','NYJ']],['baseball/mlb',['NYM','NYY']],['basketball/wnba',['NY']],['soccer/usa.1',['NYC','RBNY']],['soccer/usa.nwsl',['GFC']]];
  const got=await Promise.allSettled(L.map(([p])=>getJSON('https://site.api.espn.com/apis/site/v2/sports/'+p+'/scoreboard?dates='+day)));
  const games=got.flatMap((r,i)=>r.status!=='fulfilled'?[]:(r.value.events||[]).map(ev=>{
    const c=ev.competitions[0], s=h=>{const t=c.competitors.find(x=>x.homeAway===h);return{a:t.team.abbreviation,n:t.team.shortDisplayName,s:+t.score||0};};
    return {state:c.status.type.state,detail:(c.status.type.shortDetail||'').toLowerCase(),when:new Date(ev.date),h:s('home'),w:s('away'),mine:L[i][1]};
  }).filter(g=>g.mine.includes(g.h.a)||g.mine.includes(g.w.a)));
  if(!games.length&&got.some(r=>r.status!=='fulfilled')) throw Error('games');   // can't claim "none" with a league missing
  const rank={in:0,pre:1,post:2}; games.sort((a,b)=>rank[a.state]-rank[b.state]||a.when-b.when);
  const say=g=>g.state==='pre'?g.w.n+' at '+g.h.n+', '+g.when.toLocaleTimeString('en-US',{hour:'numeric',minute:'2-digit',timeZone:'America/New_York'}).replace(' ','').toLowerCase():g.w.n+' '+g.w.s+'–'+g.h.s+' '+g.h.n+', '+g.detail;
  return {games:{value:games.length?games[0].state:'none',text:games.length?games.slice(0,2).map(say).join('; '):'no New York games today'}};
}
function refresh(){
  if(document.hidden) return;
  for(const [job,keys] of [[readWeather,['temp','wind']],[readDelays,['delays']],[readGames,['games']]])
    job().then(o=>{for(const k in o) live[k]={...o[k],at:Date.now()};},()=>{for(const k of keys) if(live[k]) live[k].stale=true;}).then(()=>{
      const {run,...keep}=live; try{localStorage.setItem('proto-live',JSON.stringify(keep));}catch(e){}
      E.tune(); dispatchEvent(new Event('live'));
    });
}

/* ── the engine: five stems in step at 140 bpm. Each one listens to one live source. ── */
const BAR=240/140, LOOP=8*BAR, PAD=.25;
const VOICES={ violin:{level:.55,src:'wind'}, keys:{level:.4,src:'delays'}, pad:{level:1,src:'temp'}, synths:{level:.24,src:'games'}, lead:{level:.25,src:'run'} };
const SAY={   // what the reading is doing to the sound, in plain words
  violin:()=>!live.wind?'The violin is waiting for a wind reading.':`${live.wind.value} mph of wind ${live.wind.value<6?'barely sways':live.wind.value<15?'sways':'throws'} the violin from side to side.`,
  keys:()=>!live.delays?'The keys are waiting for the subway feed.':live.delays.value?`${live.delays.value} delayed ${live.delays.value>1?'lines make':'line makes'} the keys echo.`:'No delays, so the keys play clean.',
  pad:()=>!live.temp?'The pad is waiting for a temperature.':`${live.temp.value}°F keeps the pad ${live.temp.value<45?'dark':live.temp.value<70?'mellow':'bright'}.`,
  synths:()=>!live.games?'The synths are waiting for the scores.':{in:'A New York game is on, so the synths are wide open.',pre:'The game hasn’t started, so the synths are held back.',post:'The game is over, so the synths are muffled.',none:'No game today, so the synths are muffled.'}[live.games.value],
  lead:()=>`My last run was ${RUN.miles} miles, so the lead plays ${RUN.miles} of every 8 bars.`
};
const E={ ctx:null, playing:false, v:{}, t0:0, loading:null,
  load(){ return this.loading??=(async()=>{
    const A=this.ctx=new(window.AudioContext||webkitAudioContext)(); A.resume();
    const bus=A.createDynamicsCompressor(); bus.threshold.value=-14; bus.ratio.value=3; bus.connect(A.destination);
    const bufs=await Promise.all(Object.keys(VOICES).map(k=>A.decodeAudioData(Uint8Array.from(atob(STEMS[k]),c=>c.charCodeAt(0)).buffer)));
    this.t0=A.currentTime+.05;
    Object.keys(VOICES).forEach((k,i)=>{
      const s=A.createBufferSource(), f=A.createBiquadFilter(), gate=A.createGain(), pan=A.createStereoPanner(), out=A.createGain(), an=A.createAnalyser();
      s.buffer=bufs[i]; s.loop=true; s.loopStart=PAD; s.loopEnd=PAD+LOOP; f.type='lowpass'; f.frequency.value=16000; out.gain.value=0; an.fftSize=512;
      s.connect(f).connect(gate).connect(pan).connect(out).connect(an); out.connect(bus); s.start(this.t0,PAD);
      const v=this.v[k]={f,gate,pan,out,an,data:new Float32Array(512),mix:v0[k].mix,held:v0[k].held,swell:0};
      if(k==='violin'){ v.lfo=A.createOscillator(); v.depth=A.createGain(); v.depth.gain.value=0; v.lfo.connect(v.depth).connect(pan.pan); v.lfo.start(); }
      if(k==='keys'){ const d=A.createDelay(2), fb=A.createGain(); v.send=A.createGain(); v.send.gain.value=0; d.delayTime.value=60/140*.75; fb.gain.value=.55; pan.disconnect(); pan.connect(out); pan.connect(v.send); v.send.connect(d); d.connect(fb).connect(d); d.connect(out); }
    });
    this.tune(); setInterval(()=>this.gateLead(),60);
  })(); },
  set(p,val,t=.12){ p.setTargetAtTime(val,this.ctx.currentTime,t); },
  tune(){ if(!this.v.pad) return;      // readings -> sound. swell is the moment a source is in the foreground
    const g=(x)=>live[x]?live[x].value:null, V=this.v, up=k=>V[k].swell;
    const w=g('wind')??0, n=g('delays')??0, t=g('temp'), st=g('games');
    this.set(V.violin.lfo.frequency,.06+w*.02); this.set(V.violin.depth.gain,clamp(w/18,0,1)*(.45+.55*up('violin')));
    this.set(V.keys.send.gain,clamp(n*.13,0,.8)*(.4+.6*up('keys')));
    this.set(V.pad.f.frequency,(t==null?3000:900*Math.pow(2,clamp((t-10)/85,0,1)*3.5))*(1+1.2*up('pad')));
    this.set(V.synths.f.frequency,({in:12000,pre:1300,post:700,none:700}[st]??3000)*(1+1.2*up('synths')));
    for(const k in V) this.apply(k);
  },
  apply(k,t=.12){ const v=this.v[k]; if(!v||!v.out) return; this.set(v.out.gain,VOICES[k].level*Math.max(v.held?1:0,this.playing?v.mix:0)*(1+.4*v.swell),t); },
  gateLead(){ const bar=this.bars()%8; this.set(this.v.lead.gate.gain,bar<RUN.miles?1:0,.05); },
  mix(k,x,t=.25){ const v=this.v[k]||v0[k]; if(Math.abs(v.mix-x)<.005) return; v.mix=v0[k].mix=x; if(this.v[k]) this.apply(k,t); },
  async hold(k,on){ v0[k].held=on; if(on) await this.load(); const v=this.v[k]; if(v){ v.held=v0[k].held; this.apply(k,v.held?.06:.5); } },
  swell(k,x){ const v=this.v[k]; if(!v||v.swell===x) return; v.swell=x; this.tune(); },
  async toggle(){ await this.load(); await this.ctx.resume(); this.playing=!this.playing; for(const k in this.v) this.apply(k); return this.playing; },
  bars(){ return this.ctx?Math.max(0,this.ctx.currentTime-this.t0)/BAR:0; },
  level(k){ const v=this.v[k]; if(!v) return 0; v.an.getFloatTimeDomainData(v.data); let s=0; for(const x of v.data) s+=x*x; return Math.sqrt(s/v.data.length); }
};
const v0=Object.fromEntries(Object.keys(VOICES).map(k=>[k,{mix:0,held:false}]));   // settings made before the audio exists
const sounding=k=>v0[k].held||(E.playing&&v0[k].mix>.05);

/* ── the copy ── */
const li=(t,d,x='')=>`<li><b>${t}</b><span>${d}</span>${x}</li>`;
const GAIT='Give it a run, ride or walk and get a track back. Your route plays the drums, your pace sets the tempo, and your fastest mile is the drop.';
const clip=f=>`<video src="../previews/${f}.mp4" muted loop playsinline controls preload="metadata"></video>`;
const ROOMS={
  writing:{voice:'violin',html:`<ul>${li('<a href="https://substack.com/home/post/p-213617458" target="_blank">Sonifying Soccer</a>','2026')}${li('<a href="https://eegee.substack.com/p/songs-are-a-prison" target="_blank">Songs Are a Prison</a>','2026')}${li('<a href="https://eegee.substack.com/p/02-what-the-blizzard-composed" target="_blank">What the Blizzard Composed</a>','2026')}${li('<a href="https://eegee.substack.com/p/post-experiment-01-say-when-for-ai" target="_blank">Say When for AI in Music</a>','2025')}</ul>`},
  doux:{voice:'keys',html:'<p>A song that real life is still playing. The parts are finished. The weather, the trains or the match decide how you hear them, so it won’t sound the same tomorrow.</p><p><a href="https://doux.studio" target="_blank">Hear it at doux.studio</a></p>'},
  eegee:{voice:'pad',html:'<p>Garage, house and jungle, made in Brooklyn. The songs doux plays start here.</p><p><a href="https://soundcloud.com/eliasgoodman" target="_blank">Listen on SoundCloud</a></p>'},
  built:{voice:'synths',html:`<ul>${li('gait',GAIT+' <a href="https://doux.studio/gait" target="_blank">doux.studio/gait</a>',clip('gait'))}${li('doux Live','Play an Ableton session with any stream of data. A Max for Live device.')}${li('sports','Hear a match as it was played: the Knicks, the World Cup, the US Open.')}${li('music from movement','Send your own training into your Ableton session. In progress.')}</ul>`},
  contact:{voice:'lead',html:'<p>Have a story worth turning into sound, or a product that’s hard to explain? Write to me.</p><p><a href="mailto:esg444@gmail.com">esg444@gmail.com</a></p><p class="why">The working form moves in here. It’s left out of this prototype.</p>'},
  gait:{voice:'lead',html:`<p>${GAIT}</p><p><a href="https://doux.studio/gait" target="_blank">Hear your run</a></p>${clip('gait')}`},
  sports:{voice:'synths',html:`<p>Hear a match as it was played: the Knicks, the World Cup, the US Open.</p>${clip('world-cup')}`}
};

/* ── page furniture ── */
document.body.insertAdjacentHTML('afterbegin',`<header><div class="mark">Elias Goodman</div><button class="theme" type="button"></button></header>
<main class="hero"><h1>I make music out of things that really happened</h1><p>A blizzard. A World Cup match. Your run this morning. I write the sounds and the rules, and the real thing plays them.</p></main>
<section class="room" aria-live="off"><div class="room-in"></div></section>
<div class="foot"><button class="listen" type="button" aria-pressed="false">listen</button><div><a class="run" href="https://doux.studio/gait" target="_blank">Hear your run</a><span class="now"></span></div></div><div class="sr" id="readout"></div>`);
const setTheme=t=>{document.documentElement.dataset.theme=t;$('.theme').textContent=t==='dark'?'light':'dark';$('.theme').setAttribute('aria-label','switch to '+$('.theme').textContent+' mode');};
setTheme(new URLSearchParams(location.search).get('theme')||'light');
$('.theme').onclick=()=>setTheme(document.documentElement.dataset.theme==='dark'?'light':'dark');
$('.listen').onclick=async e=>{const b=e.currentTarget;b.disabled=true;b.textContent='loading';try{await E.toggle();}catch(x){console.error(x);}b.disabled=false;b.textContent=E.playing?'pause':'listen';b.setAttribute('aria-pressed',E.playing);b.focus({preventScroll:true});};
addEventListener('live',()=>{$('#readout').textContent='Right now in Brooklyn: '+['temp','wind','delays','games','run'].map(lineFor).join('; ');});
let spot=null;                    // the voice in the foreground right now
function setSpot(k){ if(k===spot) return; if(spot) E.swell(spot,0); spot=k; if(k) E.swell(k,1); $('.now').textContent=k?SAY[k]():''; }

const Room={ id:null, from:null, onChange(){},
  open(id,from){ if(!ROOMS[id]) return; this.id=id; this.from=from||this.from; const r=ROOMS[id];
    $('.room-in').innerHTML=`<h2 tabindex="-1">${id}</h2>${r.html}${r.voice?`<p class="why">${SAY[r.voice]()}</p>`:''}<div class="acts">${r.voice&&this.canMix?'<button type="button" data-mix></button>':''}<button type="button" data-close>close</button></div>`;
    document.body.classList.add('open'); $('.room').scrollTop=0; history.replaceState(null,'','#'+id); this.onChange(id); this.label();
    $('.room h2').focus({preventScroll:true}); },
  close(){ if(!this.id) return; this.id=null; document.querySelectorAll('.room video').forEach(v=>v.pause()); document.body.classList.remove('open'); history.replaceState(null,'',location.pathname+location.search); this.onChange(null); this.from&&this.from.focus({preventScroll:true}); this.from=null; },
  canMix:true, label(){ const b=$('[data-mix]'); if(b) b.textContent=(On.has(ROOMS[this.id].voice)?'take out the ':'put back the ')+ROOMS[this.id].voice; }
};
const On=new Set();               // voices that have been brought in and stay in
const setOn=(k,on)=>{ on?On.add(k):On.delete(k); if(Room.id) Room.label(); };
$('.room').addEventListener('click',e=>{ if(e.target.closest('[data-close]')) Room.close(); if(e.target.closest('[data-mix]')){const k=ROOMS[Room.id].voice; setOn(k,!On.has(k));} });
addEventListener('keydown',e=>{ if(e.key==='Escape') Room.close(); });

// Drag as a bonus: a press that never travels stays an ordinary click, so mouse, tap and keyboard all share onclick.
function draggable(el,{start,move,end,click}){
  let p=null, moved=false;
  el.addEventListener('pointerdown',e=>{ if(e.button) return; p={x:e.clientX,y:e.clientY}; moved=false; el.setPointerCapture(e.pointerId); });
  el.addEventListener('pointermove',e=>{ if(!p) return; if(!moved&&Math.hypot(e.clientX-p.x,e.clientY-p.y)>6){ moved=true; start&&start(e); } if(moved) move(e,e.clientX-p.x,e.clientY-p.y); });
  const up=e=>{ if(!p) return; p=null; if(moved) end(e); };
  el.addEventListener('pointerup',up); el.addEventListener('pointercancel',up);
  el.addEventListener('click',e=>{ if(moved){ moved=false; return; } click(e); });
}
function fit(cv){ const d=devicePixelRatio||1; cv.width=innerWidth*d; cv.height=innerHeight*d; cv.style.width=innerWidth+'px'; cv.style.height=innerHeight+'px'; const c=cv.getContext('2d'); c.setTransform(d,0,0,d,0,0); return c; }

// The travelling ticker (dial and table). The foreground source lights up in its voice's color.
function Ticker(){
  document.body.insertAdjacentHTML('beforeend','<svg id="ticker" aria-hidden="true"><path id="tp" fill="none"/><text dy=".35em"><textPath href="#tp"></textPath></text></svg>');
  const path=$('#tp'), tx=$('#ticker textPath'), order=[['pad','temp'],['violin','wind'],['keys','delays'],['synths','games'],['lead','run']]; let lap=1,len=0,off=0,last=0;
  const layout=()=>{ const i=compact()?12:18,r=compact()?20:30,x=innerWidth-i,y=innerHeight-i, one=`H${x-r}A${r},${r} 0 0 1 ${x},${i+r}V${y-r}A${r},${r} 0 0 1 ${x-r},${y}H${i+r}A${r},${r} 0 0 1 ${i},${y-r}V${i+r}A${r},${r} 0 0 1 ${i+r},${i}`;
    path.setAttribute('d',`M${i+r},${i}${one}${one}`); lap=path.getTotalLength()/2; };
  const render=()=>{ tx.innerHTML='<tspan>right now in Brooklyn: </tspan>'+order.map(([v,s])=>`<tspan data-v="${v}">${lineFor(s)}</tspan>`).join('<tspan>; </tspan>'); len=tx.parentNode.getComputedTextLength(); };
  layout(); render(); addEventListener('resize',layout); addEventListener('live',render); document.fonts.ready.then(render);
  return now=>{ const dt=Math.min(.1,(now-last)/1000); last=now; if(!calm.matches) off=(off+34*dt)%lap; else off=len;
    tx.setAttribute('startOffset',((off-len)%lap+lap)%lap);
    tx.querySelectorAll('[data-v]').forEach(t=>{t.style.fill=t.dataset.v===spot&&sounding(spot)?css('--'+spot):'';}); };
}
// The headline breaks up a little with the loudest voice. Kuronuri has no weights to move, but it has resolutions.
let hr=0; function headline(){ const l=calm.matches?0:Math.max(...Object.keys(VOICES).map(k=>E.level(k))); hr+=(l-hr)*(l>hr?.3:.06); const r=hr>.13?50:hr>.08?35:hr>.035?20:10, h=$('h1'); if(h.dataset.res!=r) h.dataset.res=r; }
// Whoever is in takes turns in the foreground, two bars each.
function takeTurns(ks){ setSpot(E.playing&&ks.length?ks[Math.floor(E.bars()/2)%ks.length]:null); }
addEventListener('load',()=>{ refresh(); setInterval(refresh,60000); document.addEventListener('visibilitychange',refresh); const h=location.hash.slice(1); if(h) document.fonts.ready.then(()=>window.openItem&&openItem(h)); });
