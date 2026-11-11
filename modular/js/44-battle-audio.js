/* Original Web Audio sound design. Event-local noise never touches game RNG.
 * A bounded source budget, spatial mix and compressor keep a battle intelligible. */
(function(host,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else host.VFBattleAudio=api;})(typeof globalThis==='object'?globalThis:this,function(){
 'use strict';
 const MAX_SOURCES=24;
 const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
 function family(kind='') {
  if(/rail|gauss|driver/i.test(kind))return 'rail';
  if(/rocket|torpedo|missile|pod/i.test(kind))return 'rocket';
  if(/lens|disc|converg|bio|plasma|spore|corros|requiem/i.test(kind))return 'alien';
  if(/beam|laser|lance|cutter|shear|canticle|judgement|corona|pulse/i.test(kind))return 'beam';
  return 'ballistic';
 }
 function create(context,options={}) {
  let disposed=false,sequence=0,active=0,peak=0,events=0,dropped=0,opened=true,recorder=null;
  const sources=new Set(),last=new Map(),bus=context.createGain(),compressor=context.createDynamicsCompressor(),master=context.createGain();
  bus.gain.value=1;master.gain.value=.72;
  compressor.threshold.value=-23;compressor.knee.value=18;compressor.ratio.value=4.5;compressor.attack.value=.006;compressor.release.value=.18;
  bus.connect(compressor);compressor.connect(master);master.connect(context.destination);
  const buffer=context.createBuffer(1,Math.ceil(context.sampleRate*2),context.sampleRate),data=buffer.getChannelData(0);
  let seed=71321;
  for(let i=0;i<data.length;i++){seed=(Math.imul(seed,1664525)+1013904223)>>>0;data[i]=seed/2147483648-1;}
  function count(source,nodes,end) {
   sources.add(source);active++;peak=Math.max(peak,active);
   source.onended=()=>{if(!sources.delete(source))return;active--;for(const node of nodes)try{node.disconnect();}catch{};end?.();};
  }
  function play(type,size=20,pan=0) {
   if(disposed||!opened||!Number.isFinite(size+pan))return false;
   const now=context.currentTime,interval={ballistic:.05,rail:.12,rocket:.14,alien:.11,beam:.12,armor:.08,shield:.10,penetration:.10,structure:.10,explosion:.15}[type]||.08;
   const required=type==='explosion'?4:3;
   if(now-(last.get(type)??-Infinity)<interval||active+required>MAX_SOURCES){dropped++;return false;}
   last.set(type,now);events++;sequence++;
   const output=context.createGain(),panner=context.createStereoPanner?.();
   output.gain.value=clamp(.55+Math.sqrt(Math.max(0,size))*.08,.55,1.5);
   if(panner){panner.pan.value=clamp(pan,-1,1);output.connect(panner);panner.connect(bus);}else output.connect(bus);
   let pending=0;
   const finish=()=>{if(--pending===0){output.disconnect();panner?.disconnect();}};
   function tone(start,end,duration,level,wave='sine',delay=0) {
    const source=context.createOscillator(),env=context.createGain(),at=now+delay;
    source.type=wave;source.frequency.setValueAtTime(start,at);source.frequency.exponentialRampToValueAtTime(Math.max(18,end),at+duration);
    env.gain.setValueAtTime(.00001,at);env.gain.linearRampToValueAtTime(level,at+.004);env.gain.exponentialRampToValueAtTime(.00001,at+duration);
    source.connect(env);env.connect(output);pending++;count(source,[source,env],finish);source.start(at);source.stop(at+duration+.01);
   }
   function hiss(duration,level,cutoff,q=.6,filterType='lowpass',delay=0) {
    const source=context.createBufferSource(),filter=context.createBiquadFilter(),env=context.createGain(),at=now+delay;
    source.buffer=buffer;filter.type=filterType;filter.frequency.setValueAtTime(cutoff,at);filter.frequency.exponentialRampToValueAtTime(Math.max(70,cutoff*.23),at+duration);filter.Q.value=q;
    env.gain.setValueAtTime(.00001,at);env.gain.linearRampToValueAtTime(level,at+.002);env.gain.exponentialRampToValueAtTime(.00001,at+duration);
    source.connect(filter);filter.connect(env);env.connect(output);pending++;count(source,[source,filter,env],finish);source.start(at,(sequence%11)*.061,duration);source.stop(at+duration+.01);
   }
   if(type==='rail') {
    tone(110,24,.65,.17,'sine');hiss(.12,.14,4800,.8,'bandpass');tone(1300,180,.10,.035,'triangle',.008);
   } else if(type==='rocket') {
    hiss(.72,.16,1200,.6);tone(75,29,.6,.12);hiss(.15,.05,3500,.8,'highpass');
   } else if(type==='alien') {
    tone(280,690,.28,.06,'sine');tone(395,120,.36,.045,'triangle');hiss(.24,.035,2600,5,'bandpass');
   } else if(type==='beam') {
    tone(180,62,.52,.07,'triangle');tone(910,220,.34,.043,'sine');hiss(.3,.03,1750,7,'bandpass');
   } else if(type==='shield') {
    tone(760,240,.24,.045,'sine');hiss(.12,.028,2400,4,'bandpass');tone(1190,590,.16,.018,'sine');
   } else if(type==='penetration') {
    hiss(.10,.10,5400,1.2,'bandpass');tone(230,38,.30,.07,'triangle');hiss(.24,.035,1100,.6);
   } else if(type==='structure') {
    hiss(.17,.08,1700,.8);tone(105,37,.27,.055,'triangle');tone(320,89,.10,.02);
   } else if(type==='armor') {
    hiss(.2,.13,2400,.9);tone(165,46,.25,.065,'triangle');tone(420,110,.12,.025,'sine');
   } else if(type==='explosion') {
    tone(78,22,1.6,.20);hiss(1.7,.23,1450,.5);hiss(.22,.12,6500,.8,'bandpass');tone(43,20,1.9,.10,'sine',.035);
   } else {
    const heavy=size>=20;
    hiss(heavy?.22:.07,heavy?.14:.055,heavy?2400:4200,.7,'lowpass');
    tone(heavy?105:190,heavy?29:80,heavy?.40:.12,heavy?.14:.035,'sine');
    tone(heavy?670:1200,heavy?140:320,.07,.018,'triangle');
   }
   return true;
  }
  if(options.ambient!==false){
   const source=context.createBufferSource(),filter=context.createBiquadFilter(),gain=context.createGain();source.buffer=buffer;source.loop=true;filter.type='lowpass';filter.frequency.value=180;gain.gain.value=.012;source.connect(filter);filter.connect(gain);gain.connect(bus);count(source,[source,filter,gain]);source.start();
   const oscillator=context.createOscillator(),low=context.createGain();oscillator.type='sine';oscillator.frequency.value=37;low.gain.value=.009;oscillator.connect(low);low.connect(bus);count(oscillator,[oscillator,low]);oscillator.start();
  }
  return {
   fire(kind,size,pan){return play(family(kind),size,pan);},
   hit(size,pan,contact=null){return play(contact|| (size>=30?'explosion':'armor'),size,pan);},
   gate(value){value=!!value;if(disposed||value===opened)return;opened=value;bus.gain.cancelScheduledValues(context.currentTime);bus.gain.setTargetAtTime(value?1:0,context.currentTime,.025);},
   volume(value){master.gain.setTargetAtTime(clamp(Number(value)||0,0,1),context.currentTime,.025);},
   capture(){if(!recorder&&context.createMediaStreamDestination){recorder=context.createMediaStreamDestination();master.connect(recorder);}return recorder?.stream||null;},
   status(){return{active,peak,events,dropped,limit:MAX_SOURCES,opened,disposed};},
   dispose(){if(disposed)return;disposed=true;for(const source of sources)try{source.stop();}catch{};for(const track of recorder?.stream.getTracks()||[])track.stop();bus.disconnect();compressor.disconnect();master.disconnect();}
  };
 }
 return {create,family,MAX_SOURCES};
});
