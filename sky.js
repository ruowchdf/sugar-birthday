(function(){
"use strict";
const reduce=matchMedia("(prefers-reduced-motion: reduce)").matches;
const limited=(navigator.hardwareConcurrency&&navigator.hardwareConcurrency<=4)||(navigator.deviceMemory&&navigator.deviceMemory<=4);
const root=document.documentElement;
let simple=reduce||limited||root.classList.contains("webview-lite")||root.classList.contains("low-power");
const canvas=document.getElementById("sky");
function getContext(node){try{return node&&node.getContext("2d",{alpha:true})}catch(_){return null}}
const ctx=getContext(canvas);
let w=0,h=0,dpr=1,stars=[],dust=[],giftBursts=[],last=0,raf=0,visibility=true,lastPointer=0;
function resize(){
 if(simple||!canvas||!ctx)return;
 try{
 dpr=Math.min(devicePixelRatio||1,limited?1:1.5);w=innerWidth;h=innerHeight;
 canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);
 canvas.style.width=w+"px";canvas.style.height=h+"px";
 ctx.setTransform(dpr,0,0,dpr,0,0);
 stars=Array.from({length:w<520?58:142},()=>({
  x:Math.random()*w,y:Math.random()*h,z:Math.random(),r:.3+Math.random()*1.35,
  v:.035+Math.random()*.14,p:Math.random()*6.28,amber:Math.random()<.12
 }));
 if(reduce) draw(0);
 else if(!raf&&visibility) raf=requestAnimationFrame(draw);
 }catch(_){simple=true;root.classList.add("canvas-fallback");canvas.style.display="none"}
}
function draw(now){
 raf=0;if(simple||!ctx||(!visibility&&!reduce))return;
 try{
 if(!reduce&&now-last<35){raf=requestAnimationFrame(draw);return}last=now;
 ctx.clearRect(0,0,w,h);
 for(const s of stars){
  s.y-=s.v*(.62+s.z*1.7);if(s.y<-3){s.y=h+3;s.x=Math.random()*w}
  const parallaxX=(Number(document.body.dataset.px)||0)*s.z*.011;
  const parallaxY=(Number(document.body.dataset.py)||0)*s.z*.011;
  const a=.2+.68*(Math.sin(now/1250+s.p)*.5+.5);
  ctx.globalAlpha=a;ctx.fillStyle=s.amber?"#ffe5b2":"#eee8ff";
  const x=s.x+Math.sin(now/2100+s.p)*2+parallaxX,y=s.y+parallaxY;
  if(s.z>.79){ctx.shadowColor=s.amber?"#ffe1a4":"#b7d8ff";ctx.shadowBlur=5+s.z*5}
  ctx.beginPath();ctx.arc(x,y,s.r*(.62+s.z*.58),0,6.283);ctx.fill();ctx.shadowBlur=0;
 }
 const dt=now-lastPointer;
 dust=dust.filter(p=>now-p.born<p.life);
 for(const p of dust){
  const age=now-p.born,t=age/p.life,x=p.x+p.dx*t,y=p.y+p.dy*t+Math.sin(t*Math.PI)*p.lift;
  ctx.globalAlpha=(1-t)*p.alpha;ctx.strokeStyle=p.color;ctx.fillStyle=p.color;
  ctx.lineWidth=p.width;ctx.beginPath();ctx.moveTo(x-p.dx*.16,y-p.dy*.16);ctx.quadraticCurveTo(x-p.dx*.06,y-p.dy*.06,x,y);ctx.stroke();
  ctx.beginPath();ctx.arc(x,y,p.radius*(1-t*.72),0,6.283);ctx.fill();
 }
  giftBursts=giftBursts.filter(b=>now-b.born<b.life);
  for(const b of giftBursts){
   const age=now-b.born,ringT=Math.min(1,age/660),ringAlpha=(1-ringT)*.68;
   if(ringAlpha>.01){ctx.globalAlpha=ringAlpha;ctx.strokeStyle=b.color;ctx.lineWidth=1.3;ctx.shadowColor=b.color;ctx.shadowBlur=13;ctx.beginPath();ctx.arc(b.x,b.y,7+ringT*Math.min(w,h)*.18,0,6.283);ctx.stroke();ctx.shadowBlur=0}
   for(const p of b.sparks){
    const pt=Math.min(1,age/p.life),sec=age/1000;
    if(pt>=1)continue;
    const x=b.x+p.vx*sec,y=b.y+p.vy*sec+38*sec*sec;
    const back=Math.max(0,sec-.055),prevX=b.x+p.vx*back,prevY=b.y+p.vy*back+38*back*back;
    ctx.globalAlpha=(1-pt)*p.alpha;ctx.strokeStyle=p.color;ctx.fillStyle=p.color;ctx.lineWidth=p.width;
    ctx.shadowColor=p.color;ctx.shadowBlur=5;ctx.beginPath();ctx.moveTo(prevX,prevY);ctx.lineTo(x,y);ctx.stroke();
    ctx.beginPath();ctx.arc(x,y,p.size*(1-pt*.58),0,6.283);ctx.fill();ctx.shadowBlur=0;
   }
  }
 ctx.globalAlpha=1;
 if(!reduce)raf=requestAnimationFrame(draw);
 }catch(_){switchToStatic()}
}
addEventListener("resize",resize,{passive:true});
document.addEventListener("visibilitychange",()=>{visibility=!document.hidden;if(!visibility){cancelAnimationFrame(raf);raf=0}else if(!simple&&!reduce&&!raf)raf=requestAnimationFrame(draw)});
function followPointer(event){
 if(simple)return;
 if(!event.isPrimary&&event.pointerType!=="touch")return;
 const nx=(event.clientX/w-.5)*2,ny=(event.clientY/h-.5)*2;
 document.body.dataset.px=nx.toFixed(2);document.body.dataset.py=ny.toFixed(2);
 document.body.style.setProperty("--cursor-x",event.clientX+"px");
 document.body.style.setProperty("--cursor-y",event.clientY+"px");
 if(reduce||event.pointerType==="mouse"&&event.buttons===0&&limited)return;
 const now=performance.now();if(now-lastPointer<20)return;
 const dx=event.clientX-(followPointer.x??event.clientX),dy=event.clientY-(followPointer.y??event.clientY);
 followPointer.x=event.clientX;followPointer.y=event.clientY;lastPointer=now;
 const distance=Math.hypot(dx,dy),amount=Math.min(limited?2:4,Math.max(1,Math.ceil(distance/25)));
 for(let i=0;i<amount&&dust.length<(limited?28:72);i++)dust.push({
  x:event.clientX-dx*Math.random(),y:event.clientY-dy*Math.random(),
  dx:-dx*(.13+Math.random()*.18)+(Math.random()-.5)*17,
  dy:-dy*(.13+Math.random()*.18)+(Math.random()-.5)*17,
  lift:8+Math.random()*22,born:now,life:520+Math.random()*480,alpha:.25+Math.random()*.55,
  radius:.7+Math.random()*1.8,width:.65+Math.random()*.9,color:Math.random()<.55?"#ffe6b4":"#c9c6ff"
 });
}
addEventListener("pointermove",followPointer,{passive:true});
addEventListener("pointerdown",followPointer,{passive:true});
function giftBurst(x,y){
 if(simple)return;
 const palette=["#ffe8b8","#fff3d3","#d9d0ff","#f2b9d4","#bde9e0"];
 const count=limited?24:44;
 const burst={x,y,born:performance.now(),life:980,color:"#ffe3ad",sparks:[]};
 for(let i=0;i<count;i++){
  const angle=Math.PI*2*(i+Math.random()*.48)/count;
  const speed=(limited?62:88)+Math.random()*(limited?105:155);
  burst.sparks.push({vx:Math.cos(angle)*speed,vy:Math.sin(angle)*speed,
   life:540+Math.random()*420,alpha:.48+Math.random()*.48,size:.8+Math.random()*1.9,
   width:.55+Math.random()*.9,color:palette[i%palette.length]});
 }
 giftBursts.push(burst);
 if(!raf&&visibility)raf=requestAnimationFrame(draw);
}
const party=document.getElementById("party");
for(let i=0;!simple&&i<9;i++){
 const b=document.createElement("i");b.className="balloon "+(["rose","gold","lilac","mint"][i%4]);
 b.style.setProperty("--x",(6+Math.random()*88)+"%");
 b.style.setProperty("--delay",(-Math.random()*18)+"s");
 b.style.setProperty("--dur",(14+Math.random()*12)+"s");
 b.style.setProperty("--tilt",(Math.random()*18-9)+"deg");
 party.appendChild(b);
}
const cc=document.getElementById("celebration"),fx=getContext(cc);
const colors=["#ffe4aa","#ffd1e6","#c7b8ff","#a8ecdf","#ffffff"];
let rockets=[],particles=[],fxRAF=0,fxStopAt=0,nextLaunch=0;
let assemblyRAF=0,lastDust=0,lastDustX=0,lastDustY=0;
let assemblyTimers=[];
function switchToStatic(){
 simple=true;
 root.classList.add("canvas-fallback");
 if(raf)cancelAnimationFrame(raf);
 if(fxRAF)cancelAnimationFrame(fxRAF);
 if(assemblyRAF)cancelAnimationFrame(assemblyRAF);
 raf=fxRAF=assemblyRAF=0;
 rockets=[];particles=[];dust=[];giftBursts=[];
 if(canvas)canvas.style.display="none";
 if(cc)cc.style.display="none";
 try{if(ctx)ctx.clearRect(0,0,w,h)}catch(_){}
 try{if(fx)fx.clearRect(0,0,w,h)}catch(_){}
 clearAssemblyTimers();
}
function resizeFx(){if(simple||!cc||!fx)return;try{cc.width=Math.ceil(innerWidth*dpr);cc.height=Math.ceil(innerHeight*dpr);cc.style.width=innerWidth+"px";cc.style.height=innerHeight+"px";fx.setTransform(dpr,0,0,dpr,0,0)}catch(_){switchToStatic()}}
addEventListener("resize",resizeFx,{passive:true});
resize();resizeFx();
function clearFireworks(){
 if(fxRAF)cancelAnimationFrame(fxRAF);
 if(assemblyRAF)cancelAnimationFrame(assemblyRAF);
 fxRAF=0;fxStopAt=0;
 assemblyRAF=0;
 rockets=[];particles=[];
 if(fx)try{fx.clearRect(0,0,w,h)}catch(_){root.classList.add("canvas-fallback");simple=true}
}
window.birthdayFireworks=function(){
 if(simple||!fx)return;
 clearFireworks();
 nextLaunch=performance.now();
 fxStopAt=nextLaunch+9000;
 if(!document.hidden)fxRAF=requestAnimationFrame(drawFx);
};
function burst(r){
 const speed=Math.min(w*.33,165);
 const count=limited?30:46;
 for(let i=0;i<count;i++){
  const a=(i+Math.random())*Math.PI*2/count,s=speed*(.35+Math.random()*.65);
  particles.push({x:r.x,y:r.end,vx:Math.cos(a)*s,vy:Math.sin(a)*s,
   born:r.start+r.flight,life:1000+Math.random()*580,c:r.c});
 }
}
function drawFx(now){
 fxRAF=0;if(simple||!fx)return;
 try{
 if(now>=fxStopAt){clearFireworks();return}
 fx.clearRect(0,0,w,h);
 // Leave the last flight and its sparks enough time to fade out.
 if(now>=nextLaunch&&now<fxStopAt-2500){
  rockets.push({start:now,flight:620+Math.random()*280,x:.14+Math.random()*.72,
   end:.15+Math.random()*.34,c:colors[Math.floor(Math.random()*colors.length)]});
  nextLaunch=now+(limited?650:430)+Math.random()*(limited?420:350);
 }
 // Time-based ascent reaches its target on tall screens and low frame rates.
 rockets=rockets.filter(r=>{
  const t=(now-r.start)/r.flight;
  if(t>=1){burst(r);return false}
  const y=r.end*h+(h+8-r.end*h)*(1-t)*(1-.66*t);
  fx.globalAlpha=.88;fx.fillStyle=r.c;
  fx.beginPath();fx.arc(r.x*w,y,2,0,6.283);fx.fill();
  return true;
 });
 particles=particles.filter(p=>{
  const age=now-p.born;
  if(age>=p.life)return false;
  const t=age/1000,distance=1-Math.exp(-t*1.6);
  fx.globalAlpha=1-age/p.life;fx.fillStyle=p.c;
  fx.beginPath();fx.arc(p.x*w+p.vx*distance,p.y*h+p.vy*distance+44*t*t,1.45,0,6.283);fx.fill();
  return true;
 });
 fx.globalAlpha=1;
 fxRAF=requestAnimationFrame(drawFx);
 }catch(_){switchToStatic()}
}
const confettiColors=["#f5d79d","#f3b8cb","#c7b7f1","#a7e3d5","#fff3e7"];
function confetti(){
 if(simple)return;
 for(let i=0;i<(limited?34:64);i++){
  const c=document.createElement("i");c.className="confetti";
  c.style.setProperty("--x",(4+Math.random()*92)+"%");
  c.style.setProperty("--rot",(Math.random()*780-390)+"deg");
  c.style.setProperty("--fall",(2.9+Math.random()*2.1)+"s");
  c.style.setProperty("--delay",(Math.random()*.82)+"s");
  c.style.setProperty("--confetti",confettiColors[i%confettiColors.length]);
  party.append(c);setTimeout(()=>c.remove(),5600);
 }
}
function paintSparkle(x,y,r,alpha,color){
 fx.save();fx.globalAlpha=alpha;fx.strokeStyle=color;fx.fillStyle=color;fx.lineWidth=1.2;fx.shadowColor=color;fx.shadowBlur=15;
 fx.beginPath();fx.moveTo(x-r*1.45,y);fx.lineTo(x+r*1.45,y);fx.moveTo(x,y-r*1.65);fx.lineTo(x,y+r*1.65);fx.stroke();
 fx.beginPath();fx.arc(x,y,r*.48,0,Math.PI*2);fx.fill();fx.restore();
}
function clearAssemblyTimers(){assemblyTimers.forEach(clearTimeout);assemblyTimers=[]}
function setStaticNineteen(label){
 if(!label)return;
 const text=label.querySelector("span");
 label.classList.remove("constellation-complete","constellation-number");
 if(reduce){if(text)text.textContent="砂糖，生日快乐";label.classList.add("constellation-complete");return}
 if(text)text.textContent="19 / 19";
 assemblyTimers.push(setTimeout(()=>{if(text)text.textContent="19";label.classList.add("constellation-number")},480));
 assemblyTimers.push(setTimeout(()=>{if(text)text.textContent="砂糖，生日快乐";label.classList.remove("constellation-number");label.classList.add("constellation-complete")},1080));
}
function formNineteen(){
 clearAssemblyTimers();
 const celebrationLabel=document.querySelector("#wishMoment .script");
 if(simple||!fx){setStaticNineteen(celebrationLabel);return}
 if(assemblyRAF)cancelAnimationFrame(assemblyRAF);
 clearFireworks();
 if(celebrationLabel){celebrationLabel.classList.remove("constellation-complete","constellation-number");const text=celebrationLabel.querySelector("span");if(text)text.textContent="19 / 19"}
  const layout=[[.26,.12],[.31,.04],[.31,.22],[.31,.40],[.31,.58],[.31,.76],[.16,.76],
   [.65,.19],[.70,.07],[.82,.04],[.92,.13],[.95,.27],[.90,.38],[.80,.43],[.68,.40],[.59,.30],[.60,.18],[.84,.54],[.80,.80]];
  const glyphWidth=Math.min(w*.4,250),glyphHeight=Math.min(h*.09,68),glyphTop=h*.10;
 const palette=["#ffe4aa","#ffd1e6","#c7b8ff","#a8ecdf","#ffffff"];
  const points=layout.map(([gx,gy],i)=>{
  const angle=Math.PI*2*i/layout.length-Math.PI/2;
  const radius=Math.max(w*.58,h*.33);
   return{x:w*.5+Math.cos(angle)*radius,y:h*.5+Math.sin(angle)*radius,
    tx:w*.5+(gx-.5)*glyphWidth,ty:glyphTop+gy*glyphHeight,
   delay:i*(limited?13:19),color:palette[i%palette.length],size:2.4+Math.random()*1.3};
 });
  const strokePaths=[[0,1,2,3,4,5,6],[7,8,9,10,11,12,13,14,15,16,7],[13,17,18]];
  const start=performance.now(),travel=limited?1150:1420,hold=580,fade=760;
  const revealAt=start+(points.length-1)*(limited?13:19)+travel+hold+fade;
 function frame(now){
  try{
  assemblyRAF=0;fx.clearRect(0,0,innerWidth,innerHeight);
   let running=false;const current=[];
  for(const p of points){
   const elapsed=now-start-p.delay;
   if(elapsed<0){running=true;paintSparkle(p.x,p.y,p.size,.24,p.color);continue}
   const t=Math.min(1,elapsed/travel),ease=1-Math.pow(1-t,3);
   const x=p.x+(p.tx-p.x)*ease,y=p.y+(p.ty-p.y)*ease;
   const fadeAt=travel+hold,alpha=elapsed>fadeAt?1-Math.min(1,(elapsed-fadeAt)/fade):1;
    current.push({x,y,t,alpha});
   if(alpha>.01)paintSparkle(x,y,p.size,alpha,p.color);
   if(elapsed<travel+hold+fade)running=true;
  }
   if(current.length===points.length&&Math.min(...current.map(p=>p.t))>.82){
    const lineAlpha=Math.min(...current.map(p=>p.alpha));
    fx.save();fx.globalAlpha=.44*lineAlpha;fx.strokeStyle="#ffe9ba";fx.lineWidth=1.15;fx.lineCap="round";fx.lineJoin="round";fx.shadowColor="#ffe0a4";fx.shadowBlur=7;
    for(const path of strokePaths){fx.beginPath();path.forEach((id,i)=>{const p=current[id];if(i===0)fx.moveTo(p.x,p.y);else fx.lineTo(p.x,p.y)});fx.stroke()}
    fx.restore();
   }
   if(now>=revealAt){
    const since=now-revealAt;
    if(since<34&&celebrationLabel){const text=celebrationLabel.querySelector("span");if(text)text.textContent="19";celebrationLabel.classList.add("constellation-number")}
    if(since>650&&celebrationLabel&&!celebrationLabel.classList.contains("constellation-complete")){const text=celebrationLabel.querySelector("span");if(text)text.textContent="砂糖，生日快乐";celebrationLabel.classList.remove("constellation-number");celebrationLabel.classList.add("constellation-complete")}
    running=since<850;
   }
   if(running)assemblyRAF=requestAnimationFrame(frame);
   else fx.clearRect(0,0,innerWidth,innerHeight);
  }catch(_){switchToStatic();setStaticNineteen(celebrationLabel)}
 }
 assemblyRAF=requestAnimationFrame(frame);
}
function ripple(x,y){
 if(simple)return;
 const ring=document.createElement("i");
 ring.className="touch-ripple";
 ring.setAttribute("aria-hidden","true");
 ring.style.left=x+"px";
 ring.style.top=y+"px";
 document.body.append(ring);
 ring.addEventListener("animationend",()=>ring.remove(),{once:true});
 setTimeout(()=>ring.remove(),1200);
}
window.effects={
 confetti,
 giftBurst,
 ripple,
 formNineteen,
 fireworks:window.birthdayFireworks,
 clear:function(){
  clearFireworks();
  clearAssemblyTimers();
  giftBursts=[];
  party.querySelectorAll(".confetti").forEach(x=>x.remove());
 }
};
document.addEventListener("visibilitychange",()=>{
 if(!fxStopAt)return;
 if(document.hidden){
  if(fxRAF)cancelAnimationFrame(fxRAF);
  fxRAF=0;
 }else if(performance.now()>=fxStopAt)clearFireworks();
 else if(!fxRAF)fxRAF=requestAnimationFrame(drawFx);
});
if(!ctx||!fx){simple=true;root.classList.add("canvas-fallback")}
if(simple){if(canvas)canvas.style.display="none";if(cc)cc.style.display="none"}
})();
