(() => {
  'use strict';
  const $ = id=>document.getElementById(id);
  const foam = $('foam'), pen = foam.getContext('2d'), ambience = $('ambience');
  let motion=true, sound=true, started=false, audio, ratio=1,w,h;
  const water = $('fish');
  const shoal = [
    // espèce, position, déplacement, largeur, durée, orientation initiale
    ['clown',8,51,13,-7,8.7,25,1], ['clown',4,61,11,-6,5.4,21,1],
    ['ange',94,48,-14,7,8.4,24,1],['bleu',91,65,-10,6,7.95,21,-1],
    ['bleu',28,18,43,-4,4.65,50,1],['ange',72,12,-48,10,3.4,52,1],
    ['clown',81,87,13,-8,6.7,24,1],['bleu',18,79,-13,-4,6.9,28,-1]
  ];
  for(const [i,[name,x,y,dx,dy,width,duration,dir]] of shoal.entries()){
    const box=document.createElement('div'), image=new Image();
    image.alt='';image.dataset.fish=name;box.className='fish';
    box.style.cssText='--x:'+x+'%;--y:'+y+'%;--dx:'+dx+'vw;--dy:'+dy+'dvh;--t:'+duration+'s;--dir:'+dir+';--fishW:min('+width+'vw,'+width*1.68+'dvh);animation-delay:-'+(i*3.7%duration)+'s';
    image.style.animationDelay=-i*1.41+'s';
    if(i===4||i===5) box.style.opacity='.5';
    box.append(image);water.append(box);
  }
  function music(){
    if(sound && started && !document.hidden){
      ambience.volume=.42;
      if(ambience.paused) ambience.play().catch(()=>{});
    }else ambience.pause();
  }
  function unlock(){
    if (!sound) return;
    try{
      if(!audio) audio=new (window.AudioContext||window.webkitAudioContext)();
      if(audio.state==='suspended') audio.resume().catch(()=>{});
    }catch{}
    if(!started||ambience.paused){started=true;music();}
  }
  // Short pressure pops, pitched by the bubble size.
  function pop(start,end,len,volume,delay=0){
    if(!sound||!audio||document.hidden)return;
    const time=audio.currentTime+delay,osc=audio.createOscillator(),amp=audio.createGain();
    osc.type='sine';osc.frequency.setValueAtTime(start,time);
    osc.frequency.exponentialRampToValueAtTime(end,time+len*.82);
    amp.gain.setValueAtTime(.0001,time);amp.gain.exponentialRampToValueAtTime(volume,time+.012);
    amp.gain.exponentialRampToValueAtTime(.0001,time+len);
    osc.connect(amp).connect(audio.destination);osc.start(time);osc.stop(time+len+.02);
  }
  function fx(type){
    if(!sound)return;
    if(type==='miss'||type==='lose'){
      pop(254,70,.48,.2);pop(174,56,.42,.14,.08);
      if(type==='lose') {
        for(let i=0;i<9;i++)pop(175+Math.random()*100,480+Math.random()*500,.24,.07,.28+i*.054);
        pop(149,40,.4,.2,.93);
      }
    }else if(type==='win'){
      for(let i=0;i<13;i++)pop(300+Math.random()*470,775+i*80,.25,.063,i*i*.0047);
    }else if(type==='hit'){pop(460,1080,.21,.115);pop(680,1330,.17,.08,.077)}
    else if(type==='short'||type==='repeat'){pop(190,135,.23,.1)}
    else pop(300+Math.random()*80,700,.126,.08);
  }
  document.addEventListener('visibilitychange',music);
  document.addEventListener('pointerdown',unlock,{passive:true});
  document.addEventListener('keydown',unlock);
  const random=(a,b)=>a+Math.random()*(b-a);
  const bubbles=[], dust=Array.from({length:83},()=>({x:Math.random(),y:Math.random(),r:random(.38,1.8),s:random(.4,1.5)}));
  function resize(){
    ratio=Math.min(1.6,window.devicePixelRatio||1);w=foam.clientWidth;h=foam.clientHeight;
    foam.width=Math.ceil(w*ratio);foam.height=Math.ceil(h*ratio);
    pen.setTransform(ratio,0,0,ratio,0,0);
    bubbles.length=0;
    for(let i=0;i<28;i++)bubble((i%2===0?random(.02,.24):random(.76,.98))*w,random(0,h),false);
  }
  function bubble(x,y,fast=false){
    const r=random(2.1,Math.min(w/84+2,11));
    bubbles.push({x,y,r,seed:random(0,6.283),v:random(.028,.082)*h*(fast?2.8:1),vx:fast?random(-78,78):random(-4,4),fast,age:0});
  }
  const bubbleArt = document.createElement('canvas');bubbleArt.width=bubbleArt.height=64;
  const brush=bubbleArt.getContext('2d'), glass=brush.createRadialGradient(31,33,1,32,32,30);
  for(const [x,c] of [[0,'#009aff04'],[.57,'#1ee2ff16'],[.82,'#91ffff55'],[.92,'#b2ffffb9'],[1,'#faffff25']])glass.addColorStop(x,c);
  brush.fillStyle=glass;brush.beginPath();brush.arc(32,32,30,0,Math.PI*2);brush.fill();
  brush.lineCap='round';brush.strokeStyle='white';brush.lineWidth=5;brush.beginPath();brush.arc(34,34,24,3.74,4.56);brush.stroke();
  brush.strokeStyle='#c6ffffb8';brush.lineWidth=3;brush.beginPath();brush.arc(30,30,25,.47,1.08);brush.stroke();
  function burst(el,count=9){
    if(!motion)return;
    const r=el.getBoundingClientRect();
    for(let i=0;i<count;i++)bubble(r.left+r.width*random(.24,.88),r.top+r.height*random(.32,.68),true);
  }
  function treasure(){
    if(!motion)return;
    const spray=$('splash');
    for(let i=0;i<24;i++){
      const dot=document.createElement('i');
      const side=i%2?-1:1;
      dot.style.setProperty('--x',side*random(10,36)+'vw');
      dot.style.setProperty('--y',random(-16,12)+'dvh');
      dot.style.setProperty('--size',random(.6,1.6)+'em');
      dot.style.animationDelay=random(0,.43)+'s';
      dot.addEventListener('animationend',()=>dot.remove(),{once:true});
      spray.append(dot);
    }
  }
  let prev=0,emit=0,streams=0,clock=0,frameId;
  function paint(t){
    if(!motion)return;
    frameId=requestAnimationFrame(paint);
    if(t-prev<32)return;
    const dt=Math.min(.07,(t-prev)*.001);prev=t;clock+=dt;
    pen.clearRect(0,0,w,h);
    pen.fillStyle='#daffff';
    for(const p of dust){
      pen.globalAlpha=.23+.21*Math.sin(p.x*43+clock*p.s);
      const x=p.x*w+11*Math.sin(clock*.44+p.y*20),y=h-((p.y*h+clock*p.s*5)%h);
      pen.beginPath();pen.arc(x,y,p.r,0,Math.PI*2);pen.fill();
    }
    if(clock>emit){
      const pos=$('diver').getBoundingClientRect(); emit=clock+random(1.35,2.8);
      if(pos.bottom>0&&!$('game').classList.contains('ended'))for(let i=0;i<4;i++)bubble(pos.left+pos.width*.91+random(0,13),pos.top+pos.height*.62-i*7);
    }
    if(clock>streams){streams=clock+.49;bubble((Math.random()<.5?random(.01,.23):random(.77,.99))*w,h+5);}
    for(let i=bubbles.length-1;i>=0;i--){
      const p=bubbles[i];p.age+=dt;p.y-=dt*p.v;p.x+=dt*p.vx;p.vx*=Math.pow(.45,dt);
      if(p.y<-18||(p.fast&&p.age>1.47)){bubbles.splice(i,1);continue;}
      const x=p.x+Math.sin(p.seed+clock*1.85)*6;const r=p.r*(1+.04*Math.sin(p.age*4));
      pen.globalAlpha=p.fast?Math.max(0,1-p.age/1.5):.63;
      pen.drawImage(bubbleArt,x-r,p.y-r,2*r,2*r);
    }
    pen.globalAlpha=1;
  }
  function options(data){
    if(motion!==data.motion||!frameId){
      motion=data.motion;document.documentElement.classList.toggle('calm',!motion);
      water.querySelectorAll('img').forEach(el=>el.src='assets/'+el.dataset.fish+(motion?'.gif':'.webp'));
      document.querySelectorAll('.shark img').forEach((el,i)=>{
        el.src='assets/'+(motion?'chasse-':'requin-')+(i+1)+(motion?'.gif':'.webp');
      });
      cancelAnimationFrame(frameId);
      if(motion)frameId=requestAnimationFrame(paint);
      else{pen.clearRect(0,0,w,h);$('guest').replaceChildren();}
    }
    sound=data.sound;music();
  }
  function visitor(name){
    const holder=$('guest'),img=new Image();
    img.alt='';img.src='assets/'+name+(motion?'.gif':'.webp');
    if(!motion)img.style.transform='translate(calc(50vw - 50%),-50%)';
    holder.replaceChildren(img);
    setTimeout(()=>img.remove(),motion?8100:3100);
  }
  window.addEventListener('resize',resize);resize();
  window.Sea={options,fx,burst,visitor,unlock,treasure};
})();
