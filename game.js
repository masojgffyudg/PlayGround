(() => {
  const canvas = document.getElementById('arena');
  const ctx = canvas.getContext('2d');
  const $ = (id) => document.getElementById(id);
  const chars = [
    {name:'BLUE BLUR', world:'SPEED DIMENSION', role:'SONIC SPEEDSTER', color:'#208cff', accent:'#f6d84f', glow:'#27a5ff', kind:'hedgehog', power:'SUPER SONIC DASH'},
    {name:'SPONGE BRAWLER', world:'Bikini Bottom', role:'PINEAPPLE PUGILIST', color:'#ffe34e', accent:'#e77c33', glow:'#ffdc4a', kind:'sponge', power:'BUBBLE BARRAGE'},
    {name:'WEB WARRIOR', world:'New York City', role:'NEIGHBORHOOD HERO', color:'#e83b4f', accent:'#2873cf', glow:'#ff526d', kind:'web', power:'WEB-SLING STRIKE'},
    {name:'MARIO', world:'Mushroom Kingdom', role:'MUSHROOM CHAMP', color:'#ef3c3b', accent:'#3886e8', glow:'#ff5951', kind:'plumber', power:'FIRE FLOWER'},
    {name:'HUGGY', world:'Playtime Factory', role:'FACTORY NIGHTMARE', color:'#288ce5', accent:'#ffdc53', glow:'#46aaff', kind:'monster', power:'LONG-ARM LUNGE'},
    {name:'BUGS BUNNY', world:'Looney Dimension', role:'WASCALLY WARRIOR', color:'#a5a9b5', accent:'#e9e9ee', glow:'#c7ced9', kind:'bunny', power:'CARROT CANNON'},
    {name:'TRANSFORMER', world:'Cybertron', role:'AUTOBOT TITAN', color:'#db4647', accent:'#3579d1', glow:'#fa6a65', kind:'robot', power:'CYBER-SLAM'},
    {name:'TOON TROOPER', world:'GameToons', role:'ANIMATION ACE', color:'#9a63e6', accent:'#f5d854', glow:'#bd83ff', kind:'toon', power:'PIXEL POP'}
  ];
  let W=0,H=0,dpr=1,last=0,scene='menu',chosen=0,player=null,enemy=null,timeLeft=90,elapsed=0,shake=0,soundOn=true,audioCtx=null,keys={},touchKeys={},particles=[],toastTimer=0,roundTimer=0;
  const arena = {left:-5.2,right:5.2,front:-2.3,back:2.3};
  const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
  const lerp=(a,b,t)=>a+(b-a)*t;
  function resize(){dpr=Math.min(devicePixelRatio||1,2);W=innerWidth;H=innerHeight;canvas.width=Math.floor(W*dpr);canvas.height=Math.floor(H*dpr);canvas.style.width=W+'px';canvas.style.height=H+'px';ctx.setTransform(dpr,0,0,dpr,0,0)}
  addEventListener('resize',resize);resize();
  function sound(freq=180,duration=.08,type='sine',volume=.035){if(!soundOn)return;try{audioCtx ||= new (window.AudioContext||window.webkitAudioContext)();const osc=audioCtx.createOscillator(),gain=audioCtx.createGain();osc.type=type;osc.frequency.setValueAtTime(freq,audioCtx.currentTime);osc.frequency.exponentialRampToValueAtTime(Math.max(40,freq*.55),audioCtx.currentTime+duration);gain.gain.setValueAtTime(volume,audioCtx.currentTime);gain.gain.exponentialRampToValueAtTime(.001,audioCtx.currentTime+duration);osc.connect(gain);gain.connect(audioCtx.destination);osc.start();osc.stop(audioCtx.currentTime+duration)}catch(e){}}
  function project(x,z,y=0){const s=Math.min(W/15.5,H/8.2);return {x:W*.5+(x-z*.47)*s,y:H*.59+(x*.19+z*.37)*s-y*s}}
  function poly(points,fill,stroke=null,width=1){ctx.beginPath();points.forEach((p,i)=>i?ctx.lineTo(p[0],p[1]):ctx.moveTo(p[0],p[1]));ctx.closePath();ctx.fillStyle=fill;ctx.fill();if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=width;ctx.stroke()}}
  function rounded(x,y,w,h,r,fill,stroke=null,lw=1){ctx.beginPath();ctx.roundRect(x,y,w,h,r);ctx.fillStyle=fill;ctx.fill();if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=lw;ctx.stroke()}}
  function drawBackground(t){
    const sky=ctx.createLinearGradient(0,0,0,H);sky.addColorStop(0,'#11152f');sky.addColorStop(.5,'#272248');sky.addColorStop(1,'#11172d');ctx.fillStyle=sky;ctx.fillRect(0,0,W,H);
    // distant dimensional skyline
    for(let i=0;i<46;i++){const x=((i*173)%Math.ceil(W+120))-40, bh=70+((i*71)%150);ctx.fillStyle=i%3===0?'rgba(75,73,125,.26)':'rgba(39,48,90,.38)';ctx.fillRect(x,H*.42-bh,36+(i*29)%50,bh);for(let wy=H*.42-bh+13;wy<H*.42-8;wy+=17)if((i+Math.floor(wy))%3!==0){ctx.fillStyle=i%4===0?'rgba(255,218,101,.26)':'rgba(106,202,255,.2)';ctx.fillRect(x+8+((wy|0)%13),wy,3,5)}}
    // rift halo
    const cx=W*.5,cy=H*.35;ctx.save();ctx.translate(cx,cy);ctx.scale(1,.46);for(let i=0;i<5;i++){ctx.beginPath();ctx.arc(0,0,75+i*22+Math.sin(t*1.3+i)*4,0,Math.PI*2);ctx.strokeStyle=`rgba(${i%2?'91,139,255':'216,255,88'},${.12-i*.014})`;ctx.lineWidth=2;ctx.stroke()}ctx.restore();
    for(let i=0;i<75;i++){let x=(i*127.7)%W,y=(i*83.3)%Math.max(H*.65,1);ctx.fillStyle=`rgba(216,225,255,${.2+Math.sin(t*1.4+i)*.13})`;ctx.fillRect(x,y,1.5,1.5)}
    // arena platform in true isometric projection
    const a=project(-6.3,-3.15),b=project(6.3,-3.15),c=project(6.3,3.15),d=project(-6.3,3.15);
    poly([[a.x,a.y],[b.x,b.y],[c.x,c.y],[d.x,d.y]],'#292e4b','#73709a',2);
    poly([[d.x,d.y],[c.x,c.y],[c.x,c.y+20],[d.x,d.y+20]],'#171b31','#535878',1);
    poly([[b.x,b.y],[c.x,c.y],[c.x,c.y+20],[b.x,b.y+20]],'#20243b','#535878',1);
    // deck panels
    for(let x=-5.5;x<=5.5;x+=1.1){const p1=project(x,-2.7),p2=project(x,2.7);ctx.beginPath();ctx.moveTo(p1.x,p1.y);ctx.lineTo(p2.x,p2.y);ctx.strokeStyle='rgba(157,171,223,.12)';ctx.lineWidth=1;ctx.stroke()}
    for(let z=-2.5;z<=2.5;z+=.75){const p1=project(-6,z),p2=project(6,z);ctx.beginPath();ctx.moveTo(p1.x,p1.y);ctx.lineTo(p2.x,p2.y);ctx.strokeStyle='rgba(157,171,223,.08)';ctx.stroke()}
    // glowing perimeter rails
    ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.lineTo(c.x,c.y);ctx.lineTo(d.x,d.y);ctx.closePath();ctx.strokeStyle='rgba(216,255,88,.43)';ctx.lineWidth=2;ctx.shadowColor='#d8ff58';ctx.shadowBlur=14;ctx.stroke();ctx.shadowBlur=0;
    const center=project(0,0);ctx.beginPath();ctx.ellipse(center.x,center.y+5,Math.min(W*.18,215),Math.min(H*.07,65),0,0,Math.PI*2);ctx.strokeStyle='rgba(123,135,255,.27)';ctx.lineWidth=2;ctx.stroke();ctx.beginPath();ctx.ellipse(center.x,center.y+5,Math.min(W*.12,140),Math.min(H*.045,40),0,0,Math.PI*2);ctx.strokeStyle='rgba(255,77,146,.24)';ctx.stroke();
    // floating corner pylons
    for(const [x,z] of [[-5.3,-2.6],[5.3,-2.6],[-5.3,2.6],[5.3,2.6]]){const p=project(x,z);const h=45;poly([[p.x-9,p.y],[p.x,p.y-7],[p.x+9,p.y],[p.x+9,p.y+h],[p.x-9,p.y+h]],'#272a49','#62668e');ctx.fillStyle='#d8ff58';ctx.fillRect(p.x-2,p.y+6,4,20);ctx.globalAlpha=.35+Math.sin(t*4+x)*.1;ctx.fillRect(p.x-5,p.y+6,10,3);ctx.globalAlpha=1}
  }
  function drawShadow(x,z,scale,alpha=.28){const p=project(x,z);ctx.save();ctx.translate(p.x,p.y+2);ctx.scale(1,.28);ctx.beginPath();ctx.ellipse(0,0,scale*42,scale*15,0,0,Math.PI*2);ctx.fillStyle=`rgba(3,5,14,${alpha})`;ctx.fill();ctx.restore()}
  function makeFighter(index,x,team){return {index,meta:chars[index],x,z:team===1?.4:-.4,team,health:100,meter:36,face:team===1?1:-1,attack:0,attackKind:'punch',cooldown:0,stun:0,flash:0,anim:Math.random()*5,speed:team===1?3.5:2.6,ai:team!==1,step:0}}
  function drawCharacter(f,t){
    const p=project(f.x,f.z);const s=Math.min(W/1050,H/700);const scale=clamp(s,.68,1.18);const bob=Math.sin(t*8+f.anim)*2.5;const dir=f.face;const m=f.meta;
    drawShadow(f.x,f.z,scale,.33);
    ctx.save();ctx.translate(p.x,p.y+bob);ctx.scale(scale,scale);if(f.flash>0&&Math.floor(t*22)%2===0)ctx.globalAlpha=.55;
    // energy silhouette glow
    ctx.shadowColor=m.glow;ctx.shadowBlur=f.attackKind==='special'&&f.attack>0?24:5;
    const skin=m.color,accent=m.accent;
    // animated feet + legs
    const walk=Math.sin(t*12+f.anim)*(Math.abs(f.step)>.05?5:1.6);const legY=-14;
    rounded(-15+walk,legY,12,25,5,accent,'rgba(9,12,24,.55)',2);rounded(4-walk,legY,12,25,5,accent,'rgba(9,12,24,.55)',2);
    rounded(-20+walk,-1,20,9,4,m.kind==='sponge'?'#f7f3d9':'#19223c');rounded(2-walk,-1,21,9,4,m.kind==='sponge'?'#f7f3d9':'#19223c');
    // torso silhouette
    if(m.kind==='sponge')rounded(-25,-57,50,45,7,skin,'#b67a29',2);else rounded(-22,-59,44,48,14,skin,'rgba(10,14,33,.6)',2);
    // chest detail per character
    if(m.kind==='sponge'){rounded(-24,-22,48,11,2,'#fff4d7');rounded(-7,-22,14,11,1,'#d94c41');for(const [x,y] of [[-15,-48],[13,-34],[-9,-30],[20,-46]]){ctx.fillStyle='#bc8b2c';ctx.beginPath();ctx.arc(x,y,2,0,7);ctx.fill()}}
    if(m.kind==='web'){rounded(-21,-37,42,18,4,accent);for(let a=-1;a<=1;a++){ctx.beginPath();ctx.moveTo(a*9,-55);ctx.lineTo(a*9,-37);ctx.strokeStyle='rgba(255,255,255,.5)';ctx.lineWidth=1;ctx.stroke()}}
    if(m.kind==='plumber'){rounded(-21,-35,42,25,5,accent);ctx.fillStyle='#ffe25b';ctx.fillRect(-18,-35,36,5)}
    if(m.kind==='robot'){rounded(-19,-51,38,12,3,accent);rounded(-22,-31,44,18,4,'#323d59');ctx.fillStyle='#ffe55d';ctx.fillRect(-8,-28,16,5)}
    if(m.kind==='toon'){rounded(-19,-52,38,8,4,accent);ctx.fillStyle='#fff';ctx.fillRect(-8,-42,16,3)}
    if(m.kind==='monster'){ctx.fillStyle='#e6f4ff';for(let i=0;i<5;i++)poly([[ -15+i*6,-23],[-12+i*6,-16],[-9+i*6,-23]],'#eef9ff')}
    // arms, reaching out during attacks
    const active=f.attack>0;const reach=active?(f.attackKind==='special'?34:22):0;const armY=-42;
    rounded(dir>0?13:-27,armY+(active?-5:Math.sin(t*7+f.anim)*2),14+reach,12,6,skin,'rgba(10,14,33,.5)',2);
    rounded(dir>0?-27:-27,armY+4,14,12,6,skin,'rgba(10,14,33,.5)',2);
    // head and character-specific silhouette
    if(m.kind==='sponge')rounded(-25,-91,50,38,8,skin,'#d09a34',2);else if(m.kind==='monster'){rounded(-24,-92,48,38,18,skin,'#12569a',2);rounded(-18,-67,36,8,2,'#17192a');ctx.fillStyle='white';for(let i=0;i<5;i++)poly([[-15+i*7,-66],[-12+i*7,-58],[-9+i*7,-66]],'#fff')}else rounded(-23,-91,46,39,15,skin,'rgba(10,14,33,.65)',2);
    // ears, hair spikes, helmets
    if(m.kind==='hedgehog'){for(let i=0;i<5;i++)poly([[-13+i*7,-82],[-24+i*8,-105],[-2+i*7,-91]],skin,'#1256ae',1);rounded(-20,-103,40,9,5,'#fff');rounded(-13,-100,26,6,'#e23436')}
    if(m.kind==='bunny'){ctx.save();ctx.rotate(-.08);rounded(-18,-126,13,39,8,skin,'#717887',2);rounded(5,-130,13,43,8,skin,'#717887',2);rounded(-14,-122,5,29,3,'#ec91a9');rounded(9,-126,5,32,3,'#ec91a9');ctx.restore()}
    if(m.kind==='plumber'){rounded(-27,-99,54,13,6,accent,'#9b2829',2);rounded(-20,-108,40,15,7,'#e6383a');ctx.fillStyle='#fff';ctx.font='bold 10px sans-serif';ctx.textAlign='center';ctx.fillText('M',0,-98)}
    if(m.kind==='robot'){rounded(-28,-96,56,11,4,'#46516d','#171d34',2);rounded(-26,-107,52,29,7,skin,'#282e48',2);rounded(-17,-98,11,6,2,'#b8ffff');rounded(6,-98,11,6,2,'#b8ffff')}
    if(m.kind==='toon'){rounded(-23,-97,46,13,5,accent,'#7240ae',2);ctx.fillStyle='#7644c5';ctx.fillRect(-8,-110,16,10)}
    if(m.kind==='web'){ctx.fillStyle='#292438';ctx.beginPath();ctx.ellipse(0,-74,24,16,0,0,Math.PI*2);ctx.fill();ctx.fillStyle='#e8f4ff';ctx.beginPath();ctx.ellipse(-10,-75,7,4,-.2,0,Math.PI*2);ctx.ellipse(10,-75,7,4,.2,0,Math.PI*2);ctx.fill();ctx.strokeStyle='rgba(255,255,255,.45)';ctx.lineWidth=.8;ctx.beginPath();ctx.moveTo(0,-90);ctx.lineTo(0,-59);ctx.moveTo(-20,-81);ctx.lineTo(20,-68);ctx.moveTo(20,-81);ctx.lineTo(-20,-68);ctx.stroke()}
    // face details
    if(m.kind==='sponge'){ctx.fillStyle='#fff';ctx.beginPath();ctx.ellipse(-10,-76,7,10,0,0,Math.PI*2);ctx.ellipse(10,-76,7,10,0,0,Math.PI*2);ctx.fill();ctx.fillStyle='#171d38';ctx.beginPath();ctx.arc(-8,-75,3,0,7);ctx.arc(12,-75,3,0,7);ctx.fill();ctx.strokeStyle='#65402c';ctx.lineWidth=2;ctx.beginPath();ctx.arc(0,-66,8,.15,Math.PI-.15);ctx.stroke();rounded(-17,-65,8,5,2,'#ff9b9f');rounded(9,-65,8,5,2,'#ff9b9f')}
    else if(m.kind==='monster'){ctx.fillStyle='#f8fdff';ctx.beginPath();ctx.arc(-9,-81,5,0,7);ctx.arc(9,-81,5,0,7);ctx.fill();ctx.fillStyle='#161c32';ctx.beginPath();ctx.arc(-8,-81,2,0,7);ctx.arc(10,-81,2,0,7);ctx.fill()}
    else if(m.kind==='robot'){ctx.fillStyle='#ffdc59';ctx.fillRect(-13,-86,9,5);ctx.fillRect(5,-86,9,5)}
    else if(m.kind!=='web'&&m.kind!=='plumber'){ctx.fillStyle='white';ctx.beginPath();ctx.ellipse(-9,-77,6,8,0,0,Math.PI*2);ctx.ellipse(9,-77,6,8,0,0,Math.PI*2);ctx.fill();ctx.fillStyle='#15203c';ctx.beginPath();ctx.arc(-7,-76,2.3,0,7);ctx.arc(11,-76,2.3,0,7);ctx.fill();ctx.strokeStyle='rgba(20,25,47,.8)';ctx.lineWidth=2;ctx.beginPath();ctx.arc(1,-67,6,.1,Math.PI-.1);ctx.stroke()}
    // gloves and effect streak
    ctx.shadowBlur=0;ctx.fillStyle=accent;ctx.beginPath();ctx.arc(dir>0?30+reach:-30-reach,armY,8,0,Math.PI*2);ctx.fill();
    if(f.attack>0){ctx.globalAlpha=Math.min(1,f.attack*2);const fx=dir*43,fy=-48;ctx.beginPath();ctx.arc(fx,fy,27+(1-f.attack)*18,-.9,1.1);ctx.strokeStyle=f.attackKind==='special'?'#c9ffff':m.glow;ctx.lineWidth=f.attackKind==='special'?8:4;ctx.shadowColor=m.glow;ctx.shadowBlur=18;ctx.stroke();ctx.shadowBlur=0;ctx.globalAlpha=1}
    if(f.stun>0){ctx.fillStyle='#fff1a1';for(let i=0;i<3;i++){ctx.beginPath();ctx.arc(Math.cos(t*10+i*2)*22,-110+Math.sin(t*8+i)*5,3,0,7);ctx.fill()}}
    ctx.restore();
  }
  function burst(x,z,color,count=14){for(let i=0;i<count;i++){const a=Math.random()*Math.PI*2,v=.5+Math.random()*3;particles.push({x,z,dx:Math.cos(a)*v,dz:Math.sin(a)*v,life:.45+Math.random()*.5,color,size:2+Math.random()*4})}}
  function drawParticles(dt){for(const p of particles){p.x+=p.dx*dt;p.z+=p.dz*dt;p.life-=dt;const q=project(p.x,p.z);ctx.globalAlpha=clamp(p.life*1.7,0,1);ctx.fillStyle=p.color;ctx.beginPath();ctx.arc(q.x,q.y-15,Math.max(1,p.size*p.life),0,7);ctx.fill()}ctx.globalAlpha=1;particles=particles.filter(p=>p.life>0)}
  function setToast(text){const el=$('toast');el.textContent=text;el.classList.remove('hidden');el.style.animation='none';void el.offsetWidth;el.style.animation='';setTimeout(()=>el.classList.add('hidden'),850)}
  function strike(attacker,kind){if(!attacker||attacker.cooldown>0||attacker.stun>0||scene!=='fight')return;if(kind==='special'&&attacker.meter<30){setToast('NEED MORE RIFT ENERGY');sound(110,.08,'triangle');return}if(kind==='special')attacker.meter-=30;attacker.attack=kind==='special'?.48:.29;attacker.attackKind=kind;attacker.cooldown=kind==='special'?.95:kind==='kick'?.47:.34;sound(kind==='special'?390:kind==='kick'?240:190,.11,kind==='special'?'sawtooth':'triangle');
    const target=attacker===player?enemy:player;const reach=kind==='special'?2.4:kind==='kick'?1.5:1.25;const close=Math.abs(target.x-attacker.x)<reach&&Math.abs(target.z-attacker.z)<1.2;
    if(close){const damage=kind==='special'?23+Math.random()*5:kind==='kick'?11+Math.random()*4:7+Math.random()*3;target.health=Math.max(0,target.health-damage);target.stun=kind==='special'?.48:.22;target.x=clamp(target.x+attacker.face*(kind==='special'?1:.45),arena.left,arena.right);attacker.meter=clamp(attacker.meter+14,0,100);shake=kind==='special'?11:5;burst(target.x,target.z,kind==='special'?'#9cf8ff':attacker.meta.glow,kind==='special'?26:13);sound(kind==='special'?100:95,.14,'square',.045);if(kind==='special')setToast(attacker.meta.power);updateHud()}
  }
  function updateHud(){if(!player||!enemy)return;$('playerHealth').style.width=player.health+'%';$('enemyHealth').style.width=enemy.health+'%';$('playerMeter').style.width=player.meter+'%';$('enemyMeter').style.width=enemy.meter+'%';$('playerName').textContent=player.meta.name;$('enemyName').textContent=enemy.meta.name}
  function startMatch(){chosen=Number(document.querySelector('.fighter-card.selected')?.dataset.index??chosen);let rival=Math.floor(Math.random()*chars.length);if(rival===chosen)rival=(rival+1+Math.floor(Math.random()*7))%chars.length;player=makeFighter(chosen,-1,1);enemy=makeFighter(rival,1,2);timeLeft=90;elapsed=0;particles=[];scene='fight';$('menuScreen').classList.add('hidden');$('selectScreen').classList.add('hidden');$('result').classList.add('hidden');$('hud').classList.remove('hidden');$('mobileControls').classList.remove('hidden');$('controlsHint').classList.remove('hidden');updateHud();$('callout').classList.remove('hidden');setTimeout(()=>$('callout').classList.add('hidden'),1200);sound(440,.14,'triangle')}
  function endMatch(){scene='result';$('mobileControls').classList.add('hidden');$('controlsHint').classList.add('hidden');const won=player.health>enemy.health;$('resultTitle').textContent=won?'VICTORY':'DEFEAT';$('resultTitle').style.color=won?'var(--lime)':'var(--pink)';$('resultCopy').textContent=won?'The rift remembers your name.':'The rift calls for a rematch.';$('result').classList.remove('hidden');sound(won?520:130,.35,'sawtooth')}
  function move(f,dt,dx,dz){f.x=clamp(f.x+dx*f.speed*dt,arena.left,arena.right);f.z=clamp(f.z+dz*f.speed*dt,arena.front,arena.back);if(dx)f.face=dx>0?1:-1;f.step=Math.abs(dx)+Math.abs(dz)}
  function update(dt){elapsed+=dt;if(scene==='fight'){
      timeLeft-=dt;if(timeLeft<=0||player.health<=0||enemy.health<=0){timeLeft=Math.max(0,timeLeft);endMatch();return}
      [player,enemy].forEach(f=>{f.anim+=dt;if(f.attack>0)f.attack=Math.max(0,f.attack-dt*2.7);if(f.cooldown>0)f.cooldown-=dt;if(f.stun>0)f.stun-=dt;if(f.flash>0)f.flash-=dt;f.step*=.86});
      let dx=0,dz=0;if(keys.a||keys.arrowleft||touchKeys.a)dx--;if(keys.d||keys.arrowright||touchKeys.d)dx++;if(keys.w||keys.arrowup||touchKeys.w)dz--;if(keys.s||keys.arrowdown||touchKeys.s)dz++;
      if(player.stun<=0){const norm=Math.hypot(dx,dz)||1;move(player,dt,dx/norm,dz/norm)}
      const diff=player.x-enemy.x, lane=player.z-enemy.z;enemy.face=diff>0?1:-1;
      if(enemy.stun<=0){if(Math.abs(diff)>1.05)move(enemy,dt,Math.sign(diff)*.78,Math.abs(lane)>.7?Math.sign(lane)*.4:0);else if(Math.abs(lane)>.67)move(enemy,dt,0,Math.sign(lane)*.8);else if(enemy.cooldown<=0){if(Math.random()<dt*1.7)strike(enemy,Math.random()<.14&&enemy.meter>30?'special':Math.random()<.45?'kick':'punch');else if(Math.random()<dt*.55)move(enemy,dt,-Math.sign(diff)*.5,0)}}
      if(Math.abs(diff)<.62&&Math.abs(lane)<.45){player.x-=Math.sign(diff)*dt*.6;enemy.x+=Math.sign(diff)*dt*.6}
      if(keys.j||touchKeys.j){strike(player,'punch');keys.j=false;touchKeys.j=false}if(keys.k||touchKeys.k){strike(player,'kick');keys.k=false;touchKeys.k=false}if(keys.l||touchKeys.l){strike(player,'special');keys.l=false;touchKeys.l=false}
      $('timer').textContent=String(Math.ceil(timeLeft)).padStart(2,'0');
    }
    draw(dt);
  }
  function draw(dt){ctx.save();if(shake>0){ctx.translate((Math.random()-.5)*shake,(Math.random()-.5)*shake);shake=Math.max(0,shake-dt*34)}drawBackground(elapsed);if(player&&enemy&&(scene==='fight'||scene==='result')){const order=[player,enemy].sort((a,b)=>a.z-b.z);order.forEach(f=>drawCharacter(f,elapsed));drawParticles(dt)}ctx.restore()}
  const icons=['💨','🧽','🕸️','🍄','👾','🐰','🤖','🎮'];
  function buildRoster(){const root=$('roster');root.innerHTML='';chars.forEach((c,i)=>{const card=document.createElement('button');card.className='fighter-card'+(i===chosen?' selected':'');card.dataset.index=i;card.style.setProperty('--glow',c.glow);card.innerHTML=`<span class="card-number">0${i+1}</span><span class="card-name">${c.name}</span><span class="card-world">${c.world}</span><span class="card-flavor">${c.role}</span><span class="card-icon" style="font-size:44px;display:grid;place-items:center">${icons[i]}</span>`;card.addEventListener('click',()=>{document.querySelectorAll('.fighter-card').forEach(el=>el.classList.remove('selected'));card.classList.add('selected');chosen=i;$('selectedName').textContent=c.name;sound(300,.06,'sine')});root.append(card)});$('selectedName').textContent=chars[chosen].name}
  buildRoster();
  $('playButton').addEventListener('click',()=>{$('menuScreen').classList.add('hidden');$('selectScreen').classList.remove('hidden');scene='select';sound(330,.12,'triangle')});
  $('fightButton').addEventListener('click',startMatch);
  $('rematchButton').addEventListener('click',startMatch);
  $('rosterButton').addEventListener('click',()=>{$('result').classList.add('hidden');$('hud').classList.add('hidden');$('selectScreen').classList.remove('hidden');scene='select'});
  $('soundToggle').addEventListener('click',()=>{soundOn=!soundOn;$('soundToggle').innerHTML=`♫ <span>SOUND ${soundOn?'ON':'OFF'}</span>`;if(soundOn)sound(420,.08)});
  addEventListener('keydown',e=>{const k=e.key.toLowerCase();if(['arrowup','arrowdown','arrowleft','arrowright',' '].includes(k))e.preventDefault();keys[k]=true;if(k==='j'||k==='k'||k==='l')touchKeys[k]=true;if(k==='enter'&&scene==='menu')$('playButton').click();if(k==='enter'&&scene==='select')startMatch();if(k==='escape'&&scene==='fight')$('controlsHint').classList.toggle('hidden')});
  addEventListener('keyup',e=>{keys[e.key.toLowerCase()]=false});
  document.querySelectorAll('.dpad [data-key]').forEach(btn=>{const key=btn.dataset.key;btn.addEventListener('pointerdown',e=>{e.preventDefault();btn.setPointerCapture(e.pointerId);touchKeys[key]=true});['pointerup','pointercancel','lostpointercapture'].forEach(ev=>btn.addEventListener(ev,()=>touchKeys[key]=false))});
  document.querySelectorAll('.action[data-action]').forEach(btn=>btn.addEventListener('pointerdown',e=>{e.preventDefault();const a=btn.dataset.action;touchKeys[a]=true;setTimeout(()=>touchKeys[a]=false,100)}));
  let previous=performance.now();function loop(now){const dt=Math.min(.04,(now-previous)/1000);previous=now;update(dt);requestAnimationFrame(loop)}requestAnimationFrame(loop);
})();
