'use strict';
const $=id=>document.getElementById(id), data=window.FF_DATA, roster=data.fighters;
const W=1280,H=720,GROUND=630,clamp=(n,min,max)=>Math.max(min,Math.min(max,n)),rand=(a,b)=>a+Math.random()*(b-a);
let names={};try{names=JSON.parse(localStorage.getItem('ff-names-v1')||'{}')||{}}catch(e){}
const displayName=f=>names[f.id]?.trim()||f.name||f.alias;
const atlas={},attackAtlas={},kickAtlas={},img=(src)=>{const i=new Image();i.src=src;return i};
for(let n=1;n<=Math.max(...roster.map(f=>f.sprite[0]));n++){atlas[n]=img('assets/pose-0'+n+'.webp');if(Object.keys(data.attackSprites).length)attackAtlas[n]=img('assets/attack-0'+n+'.webp');if(Object.keys(data.kickSprites||{}).length)kickAtlas[n]=img('assets/kick-0'+n+'.webp')}
const stage=img('assets/arena.webp');const matheusVictory=img('assets/matheus-vitoria.webp');const guardian=img('assets/setsuo.webp');const hair=data.hair?img('assets/claudio-power.webp'):null;
const imageReady=x=>x&&x.complete&&x.naturalWidth>0;
const spriteOf=(f,attacking=false,transformed=false,kicking=false)=>{
 if(transformed&&f.id===1&&imageReady(hair))return{img:hair,x:0,y:0,w:hair.naturalWidth,h:hair.naturalHeight};
 let k=kicking&&data.kickSprites?.[f.id],a=k||(attacking&&data.attackSprites[f.id]),s=a||f.sprite,i=a?(k?kickAtlas[s[0]]:attackAtlas[s[0]]):atlas[s[0]];
 if(!imageReady(i)&&a){s=f.sprite;i=atlas[s[0]]}
 return{img:i,x:s[1],y:s[2],w:s[3],h:s[4]};
};
function fitSprite(ctx,s,x,y,w,h,flip=false,anchor='bottom'){
 if(!imageReady(s.img))return;
 const scale=Math.min(w/s.w,h/s.h),dw=s.w*scale,dh=s.h*scale;
 ctx.save();ctx.translate(x+w/2,y+(anchor==='bottom'?h-dh/2:h/2));if(flip)ctx.scale(-1,1);
 ctx.drawImage(s.img,s.x,s.y,s.w,s.h,-dw/2,-dh/2,dw,dh);ctx.restore();
}
function portrait(c,f,full=false,flip=false){
 const ctx=c.getContext('2d');ctx.clearRect(0,0,c.width,c.height);const s=spriteOf(f);
 if(!imageReady(s.img))return;
 if(full){fitSprite(ctx,s,0,0,c.width,c.height,flip);return;}
 // Portrait from original atlas, use upper body while retaining real face.
 const cropH=Math.min(s.h,Math.round(s.h*.56)), scale=Math.max(c.width/s.w,c.height/cropH);
 const dw=s.w*scale,dh=cropH*scale;
 ctx.drawImage(s.img,s.x,s.y,s.w,cropH,(c.width-dw)/2,0,dw,dh);
}
let selected=[0,1],pick=0,mode='solo',scheme='simple',playing=false,sound=true;
const keys=new Set(),pressed=new Set(); let audioCtx=null,music=null,musicTheme=null,sceneSpeech=null;
function soundReady(){if(!sound)return;try{audioCtx=audioCtx||new (window.AudioContext||window.webkitAudioContext)();if(audioCtx.state==='suspended')audioCtx.resume().catch(()=>{});}catch(e){}}
function sfx(kind){
 if(!sound||!audioCtx)return;
 try{const t=audioCtx.currentTime;let o=audioCtx.createOscillator(),g=audioCtx.createGain(),f=audioCtx.createBiquadFilter();const presets={hit:[100,47,.12,'triangle'],kick:[78,30,.18,'sawtooth'],block:[260,85,.08,'triangle'],jump:[210,480,.12,'sine'],power:[210,680,.35,'triangle'],ready:[440,100,.18,'square'],win:[440,780,.32,'sine'],heal:[500,900,.45,'sine'],select:[420,250,.08,'sine']};const p=presets[kind]||presets.hit;
 o.type=p[3];o.frequency.setValueAtTime(p[0],t);o.frequency.exponentialRampToValueAtTime(p[1],t+p[2]);g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.065,t+.012);g.gain.exponentialRampToValueAtTime(.0001,t+p[2]);f.type='lowpass';f.frequency.value=1700;o.connect(f).connect(g).connect(audioCtx.destination);o.start(t);o.stop(t+p[2]+.02);
 }catch(e){}
}
const GAME_MUSIC={
 rock:{src:'assets/music-rock.mp3',loop:true,volume:.34},
 batchan:{src:'assets/music-batchan.mp3',loop:false,volume:.39}
};
function musicForState(){
 if(!playing||!state||state.phase==='finished')return null;
 if(state.phase==='result'&&state.drama){
  const b=state.drama.batchan;
  return b&&state.drama.t>=b.start?'batchan':null;
 }
 if(state.phase==='intro'&&state.players.some(p=>p.data.id===12))return 'batchan';
 return 'rock';
}
// Reuse one media element so a player's initial click unlocks the soundtrack on mobile.
function playMusic(restart=false){
 if(!sound||paused)return;
 const theme=musicForState();if(!theme){stopMusic();return;}
 const track=GAME_MUSIC[theme];
 try{
  if(!music){music=new Audio();music.preload='auto';}
  if(musicTheme!==theme){
   music.pause();music.src=track.src;musicTheme=theme;restart=true;
  }
  if(restart)music.currentTime=0;
  music.loop=track.loop;music.volume=track.volume;
  music.play().catch(()=>{});
 }catch(e){}
}
function stopMusic(){if(music)music.pause()}
function stopSceneSpeech(){if(sceneSpeech){try{window.speechSynthesis?.cancel()}catch(e){}sceneSpeech=null;}}
function shoutMom(){
 if(!sound)return;
 // Use the device's generic Brazilian Portuguese speech voice, not an imitation of Ryan.
 try{const synth=window.speechSynthesis,Speech=window.SpeechSynthesisUtterance;if(!synth||!Speech)return;
  const line=new Speech('Mamãe!');line.lang='pt-BR';line.pitch=1.45;line.rate=1.14;line.volume=1;
  const voices=synth.getVoices();const pt=voices.find(v=>v.lang.toLowerCase()==='pt-br'&&v.localService)||voices.find(v=>v.lang.toLowerCase()==='pt-br');if(pt)line.voice=pt;
  sceneSpeech=line;line.onend=line.onerror=()=>{if(sceneSpeech===line)sceneSpeech=null;};synth.speak(line);
 }catch(e){}
}
function setSound(){sound=!sound;$('soundToggle').innerHTML=sound?'♪ <span>Som</span>':'× <span>Mudo</span>';$('soundToggle').setAttribute('aria-label',sound?'Desativar som':'Ativar som');if(sound){soundReady();if(playing&&!paused)playMusic()}else{stopMusic();stopSceneSpeech()}}
$('soundToggle').onclick=setSound;
function buildRoster(){
 const grid=$('roster');grid.replaceChildren();
 roster.forEach((f,i)=>{const b=document.createElement('button');b.className='fighter-card';b.type='button';b.dataset.fighter=i;b.setAttribute('aria-label',f.id+' - '+displayName(f));b.title=f.desc+' — '+f.power;
 const cv=document.createElement('canvas');cv.width=140;cv.height=180;portrait(cv,f);b.append(cv);
 const idx=document.createElement('span');idx.className='index';idx.textContent=String(f.id).padStart(2,'0');b.append(idx);
 const title=document.createElement('span');title.className='fighter-name';title.textContent=displayName(f);b.append(title);
 b.onclick=()=>{soundReady();sfx('select');selected[pick]=i;if(selected[0]===selected[1])selected[1-pick]=(i+1)%roster.length;pick=1-pick;updateSelection();};grid.append(b);
 });updateSelection();
}
function updateSelection(){
 Array.from($('roster').children).forEach((b,i)=>{b.classList.toggle('selected1',selected[0]===i);b.classList.toggle('selected2',selected[1]===i);b.querySelector('.tag')?.remove();if(selected.includes(i)){const s=document.createElement('span');s.className='tag';s.textContent=selected[0]===i?'P1':mode==='solo'?'CPU':'P2';b.append(s)}});
 $('selectHint').textContent=pick===0?'Selecione o jogador 1':mode==='solo'?'Selecione o adversário':'Selecione o jogador 2';$('switchPick').textContent=pick===0?'Escolher adversário ↔':'Escolher jogador 1 ↔';
 for(let i=0;i<2;i++){const f=roster[selected[i]],n=i+1;portrait($('hero'+n),f,true,n===2);$('number'+n).textContent=String(f.id).padStart(2,'0');$('name'+n).textContent=displayName(f);$('class'+n).textContent=f.alias;$('power'+n).textContent=f.power;
 const s=$('stats'+n);s.replaceChildren();[['Força',f.force],['Velocidade',f.speed],['Defesa',f.guard]].forEach(([label,value])=>{const d=document.createElement('div');d.className='stat';d.innerHTML='<span>'+label+'</span><div class="stat-bar"><b style="width:'+value+'%"></b></div>';s.append(d)});
 }
}
$('switchPick').onclick=()=>{pick=1-pick;updateSelection()};function setMode(m){mode=m;$('soloMode').classList.toggle('active',mode==='solo');$('duoMode').classList.toggle('active',mode==='duo');$('opponentLabel').textContent=mode==='solo'?'COMPUTADOR':'JOGADOR 2';$('difficultyBox').style.visibility=mode==='solo'?'visible':'hidden';updateSelection()}
$('soloMode').onclick=()=>setMode('solo');$('duoMode').onclick=()=>setMode('duo');
function openNames(){
 const d=$('nameFields');d.replaceChildren();roster.forEach(f=>{const row=document.createElement('div');row.className='name-row';const c=document.createElement('canvas');c.width=88;c.height=110;portrait(c,f);const label=document.createElement('label');label.textContent=f.id+' • '+f.desc;const input=document.createElement('input');input.maxLength=40;input.placeholder=f.alias;input.value=names[f.id]??f.name;input.dataset.nameId=f.id;label.append(input);row.append(c,label);d.append(row)});
 $('namesDialog').showModal();
}
function collectNames(){let n={};document.querySelectorAll('[data-name-id]').forEach(x=>{n[x.dataset.nameId]=x.value.trim()});return n;}
$('editBtn').onclick=openNames;$('closeNames').onclick=()=>$('namesDialog').close();
$('saveNames').onclick=()=>{names=collectNames();try{localStorage.setItem('ff-names-v1',JSON.stringify(names))}catch(e){}$('namesDialog').close();buildRoster()};
$('exportNames').onclick=()=>{const a=document.createElement('a'),n=collectNames();a.href=URL.createObjectURL(new Blob([JSON.stringify(n,null,2)],{type:'application/json'}));a.download='family-fighters-nomes.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),500)};
$('helpBtn').onclick=()=>{if(playing&&!paused&&state.phase!=='finished')pauseGame();$('helpDialog').showModal()};$('closeHelp').onclick=$('helpOk').onclick=()=>$('helpDialog').close();
for(const i of Object.values(atlas))i.addEventListener('load',buildRoster);buildRoster();

const canvas=$('gameCanvas'),ctx=canvas.getContext('2d');let state=null,paused=false,previous=0,raf=0;
const bind1={left:'a',right:'d',jump:'w',block:'s',punch:'j',kick:'k',special:'l',guardian:'i',attack:' '},bind2={left:'arrowleft',right:'arrowright',jump:'arrowup',block:'arrowdown',punch:'b',kick:'n',special:'m',guardian:'h',attack:'enter'};
const gameKeys=new Set([...Object.values(bind1),...Object.values(bind2),'escape',' ']);function down(k){if(!keys.has(k))pressed.add(k);keys.add(k)}function up(k){keys.delete(k)}
addEventListener('keydown',ev=>{if(!playing||ev.target?.matches?.('input,select,textarea'))return;let k=ev.key.toLowerCase();if(gameKeys.has(k))ev.preventDefault();if(k==='escape'&&!ev.repeat){if(state.phase!=='finished')pauseGame();return}if(gameKeys.has(k))down(k)});
addEventListener('keyup',ev=>up(ev.key.toLowerCase()));addEventListener('blur',()=>{keys.clear();pressed.clear();document.querySelectorAll('.held').forEach(b=>b.classList.remove('held'));if(playing&&!paused&&state?.phase==='fight')pauseGame()});
document.querySelectorAll('[data-key]').forEach(b=>{const k=b.dataset.key;const release=e=>{up(k);b.classList.remove('held')};b.addEventListener('pointerdown',e=>{e.preventDefault();soundReady();b.setPointerCapture(e.pointerId);down(k);b.classList.add('held')});for(const event of ['pointerup','pointercancel','lostpointercapture'])b.addEventListener(event,release)});
function fighter(index,x,face,team){return{data:roster[index],x,y:0,vy:0,face,team,hp:100,shownHP:100,energy:scheme==='simple'&&(team===0||mode==='duo')?65:25,shield:0,transformed:0,freeze:0,stun:0,flash:0,attack:null,block:false,move:0,guardianUsed:false,guardianFx:0,dogFx:0,autoAttack:0,autoSpecial:0,nextKick:true,cpuWait:0,cpuBlock:0,cpuMove:0,combo:0,comboTimer:0}};
function startRound(round,wins){
 stopSceneSpeech();
 state={round,wins,phase:'intro',intro:2.35,time:60,phaseTimer:0,players:[fighter(selected[0],390,1,0),fighter(selected[1],890,-1,1)],particles:[],projectiles:[],ripples:[],texts:[],shake:0,flash:0,elapsed:0,stage:$('arenaSelect').value,lastWinner:-1,drama:null};
 $('roundText').textContent='ROUND '+state.round; $('pauseOverlay').classList.remove('matheus-win');paused=false;$('pauseOverlay').hidden=true;$('pauseBtn').textContent='Ⅱ Pausar';keys.clear();pressed.clear();updateSimpleStatus();sfx('ready');
 if(playing)playMusic(round===1||musicForState()==='batchan');
}
function startMatch(){scheme=$('controlMode').value==='classic'?'classic':'simple';soundReady();$('selection').hidden=true;$('battle').hidden=false;document.body.classList.add('in-battle');$('classicControls').hidden=scheme==='simple';$('p2Touch').hidden=mode==='solo'||scheme==='simple';$('simpleControls').hidden=scheme!=='simple';$('simpleP2').hidden=mode==='solo';document.body.classList.toggle('simple-battle',scheme==='simple');document.body.classList.toggle('duo-battle',mode==='duo');$('simpleName1').textContent='P1 · '+displayName(roster[selected[0]]);$('simpleName2').textContent='P2 · '+displayName(roster[selected[1]]);playing=true;startRound(1,[0,0]);previous=0;canvas.focus({preventScroll:true});if(!raf)raf=requestAnimationFrame(loop)}
function backToSelect(){stopSceneSpeech();$('pauseOverlay').classList.remove('matheus-win');playing=false;paused=false;stopMusic();keys.clear();pressed.clear();$('battle').hidden=true;$('selection').hidden=false;document.body.classList.remove('in-battle');document.body.classList.remove('simple-battle');document.body.classList.remove('duo-battle');$('pauseOverlay').hidden=true;updateSelection()}
function pauseGame(){if(!playing||state.phase==='finished')return;paused=!paused;$('pauseOverlay').hidden=!paused;$('pauseBtn').textContent=paused?'▶ Voltar':'Ⅱ Pausar';if(paused){keys.clear();pressed.clear();stopMusic();stopSceneSpeech();$('overlayTitle').textContent='Pausa';$('overlayMessage').textContent='A luta está pausada.';$('resumeBtn').hidden=false;$('resumeBtn').textContent='Continuar'}else{playMusic();previous=0;canvas.focus({preventScroll:true})}}
$('startBtn').onclick=startMatch;$('backBtn').onclick=$('chooseBtn').onclick=backToSelect;$('pauseBtn').onclick=pauseGame;$('resumeBtn').onclick=()=>{if(paused)pauseGame()};$('rematchBtn').onclick=()=>{startRound(1,[0,0]);canvas.focus({preventScroll:true})};
function getInput(map){return{move:(keys.has(map.right)?1:0)-(keys.has(map.left)?1:0),jump:pressed.has(map.jump),block:keys.has(map.block),punch:pressed.has(map.punch)||keys.has(map.punch),kick:pressed.has(map.kick)||keys.has(map.kick),special:pressed.has(map.special),guardian:pressed.has(map.guardian)}}
function easySolo(){return scheme==='simple'&&mode==='solo'&&$('difficulty').value==='easy'}
function simpleInput(map,p,q,dt){
 const manual=getInput(map),out={move:manual.move,jump:manual.jump,block:manual.block,punch:false,kick:false,special:false,guardian:manual.guardian};
 const wants=pressed.has(map.attack)||pressed.has(map.punch)||pressed.has(map.kick);
 const held=keys.has(map.attack)||keys.has(map.punch)||keys.has(map.kick);
 if(wants||held)p.autoAttack=2.8;else p.autoAttack=Math.max(0,p.autoAttack-dt);
 if(manual.special&&p.energy>=65)p.autoSpecial=2.8;else p.autoSpecial=Math.max(0,p.autoSpecial-dt);
 if(out.block){p.autoAttack=0;p.autoSpecial=0;return out}
 if(p.attack||p.stun||p.freeze)return out;
 const distance=Math.abs(q.x-p.x),direction=Math.sign(q.x-p.x);
 if(p.autoSpecial>0&&p.energy>=65){
  if((p.data.kind==='dash'||p.data.kind==='burst')&&distance>165)out.move=direction;
  else{out.special=true;p.autoSpecial=0;}
  return out;
 }
 if(p.autoAttack>0){
  const kick=keys.has(map.kick)||(!keys.has(map.punch)&&p.nextKick);
  if(distance>(kick?145:116)||Math.abs(q.y-p.y)>145)out.move=direction;
  else {out.kick=kick;out.punch=!kick;p.nextKick=!kick;p.autoAttack=0;out.move=0;}
 }
 return out;
}
function playerInput(map,p,q,dt){return scheme==='simple'?simpleInput(map,p,q,dt):getInput(map)}
function updateSimpleStatus(){
 if(scheme!=='simple'||!state)return;
 for(let i=0;i<2;i++){
  const f=state.players[i],n=i+1,ready=f.energy>=65;
  $('powerLabel'+n).textContent=(i?'M':'L')+' · '+(ready?'Pronto!':Math.floor(f.energy/65*100)+'%');
  $('powerButton'+n).classList.toggle('ready',ready);
  $('guardianLabel'+n).textContent=(i?'H':'I')+' · '+(f.guardianUsed?'Usado':'Surpresa');
  $('guardianButton'+n).classList.toggle('used',f.guardianUsed);
 }
}
function cpuInput(p,q,dt){
 const difficulty=$('difficulty').value,d=Math.abs(q.x-p.x),approach=Math.sign(q.x-p.x);const out={move:0,jump:false,block:false,punch:false,kick:false,special:false,guardian:false};
 p.cpuWait-=dt;p.cpuBlock=Math.max(0,p.cpuBlock-dt);
 if(easySolo()){
  if(p.cpuWait>0){out.move=d>220?approach*.55:0;return out}
  p.cpuWait=rand(.95,1.7);
  if(d>170){out.move=approach*.55;return out}
  if(Math.random()<.54){out.punch=Math.random()<.8;out.kick=!out.punch}
  return out;
 }
 if(p.cpuBlock>0){out.block=true;return out}
 // The surprise is activated only by a human player.
 if(p.cpuWait>0){out.move=d>170?approach:0;return out;}
 const skill=difficulty==='hard'?1:difficulty==='easy'?.36:.68;p.cpuWait=rand(.2,.75)*(1.2-skill*.55);
 if(p.energy>=65&&Math.random()<skill*.58)out.special=true;
 if(q.attack&&d<210&&Math.random()<skill*.68){p.cpuBlock=rand(.25,.55);out.block=true}
 else if(d>160){out.move=approach;out.jump=Math.random()<skill*.17&&d>220}
 else{out.punch=Math.random()<.55;out.kick=!out.punch}
 return out;
}
const attackSpecs={punch:{wind:.095,active:.12,recover:.26,range:135,damage:8,knock:40},kick:{wind:.17,active:.13,recover:.39,range:177,damage:13,knock:75},dash:{wind:.10,active:.27,recover:.32,range:190,damage:27,knock:135},burst:{wind:.20,active:.30,recover:.43,range:255,damage:23,knock:120}};
function addText(text,x,y,color='#fff',size=26){state.texts.push({text,x,y,color,size,t:1.0,max:1})}
function emit(x,y,color,num=15,force=240){for(let i=0;i<num;i++){let a=rand(0,Math.PI*2),v=rand(force*.18,force);state.particles.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v-30,t:rand(.22,.6),max:.6,color,size:rand(2,6)})}}
function ring(x,y,color,r=140){state.ripples.push({x,y,color,t:.55,max:.55,r});}
function startAttack(p,type){if(p.attack||p.stun>0||p.freeze>0)return;let a=attackSpecs[type];p.attack={...a,type,t:0,hit:false,total:a.wind+a.active+a.recover};p.block=false;sfx(type==='kick'?'kick':'jump')}
function hit(p,q,damage,knock,color,type){
 if(q.hp<=0)return;const blocked=q.block&&q.y<25;const protectedHit=q.shield>0;
 let dmg=damage*(.78+p.data.force/260)*(p.transformed>0?1.50:1);
 if(easySolo())dmg*=p.team===0?1.45:.45;
 if(blocked)dmg*=clamp(.52-q.data.guard*.004,.12,.36);
 if(protectedHit)dmg*=.28;
 q.hp=clamp(q.hp-dmg,0,100);q.x=clamp(q.x+p.face*knock*(blocked||protectedHit?.4:1),85,W-85);
 q.flash=.16;q.stun=blocked||protectedHit?.075:easySolo()&&q.team===0?.09:.24;q.attack=blocked?q.attack:null;
 p.energy=clamp(p.energy+(blocked?6:scheme==='simple'&&(!p.team||mode==='duo')?22:13),0,100);q.energy=clamp(q.energy+9,0,100);
 if(!blocked&&!protectedHit){p.combo=p.comboTimer>0?p.combo+1:1;p.comboTimer=1.55;if(p.combo>1)addText(p.combo+' GOLPES!',p.x,GROUND-405,p.data.color,23)}
 emit(q.x-p.face*40,GROUND-q.y-240,protectedHit?'#ffe6ae':blocked?'#a6ddff':color,blocked?10:24,280);
 ring(q.x-p.face*35,GROUND-q.y-240,color,blocked?55:100);state.shake=blocked?4:10;sfx(blocked||protectedHit?'block':type==='kick'?'kick':'hit');
 addText(protectedHit?'PROTEGIDO':blocked?'DEFENDEU!':'−'+Math.ceil(dmg),q.x,GROUND-q.y-340,protectedHit?'#ffe493':blocked?'#9ce8ff':'#ffe5a2',24);
}
function special(p,q){
 if(p.energy<65||p.attack||p.stun||p.freeze)return;
 p.energy-=65;let d=p.data;addText(d.power.toUpperCase(),p.team?W*.72:W*.28,170,d.color,24);sfx('power');state.flash=.18;ring(p.x,GROUND-p.y-165,d.color,205);emit(p.x,GROUND-p.y-180,d.color,28,310);
 if(d.kind==='transform'){p.transformed=8;p.shield=Math.max(p.shield,1.2);return}
 if(d.kind==='shield'){p.shield=7;p.hp=clamp(p.hp+8,0,100);return}
 if(d.kind==='dash'){startAttack(p,'dash');return}
 if(d.kind==='burst'){startAttack(p,'burst');return}
 if(d.kind==='dog')p.dogFx=1.6;
 const speed=d.projectileSpeed||(d.kind==='freeze'?560:d.kind==='dog'?690:630);
 state.projectiles.push({x:p.x+p.face*85,y:GROUND-p.y-210,vx:p.face*speed,t:1.6,owner:p.team,color:d.color,icon:d.icon,kind:d.kind,damage:d.kind==='freeze'?15:22,effectLabel:d.effectLabel});
 p.attack={type:'cast',t:0,total:.43,wind:.07,active:.2,recover:.16,hit:true};
}
function callGuardian(p){if(p.guardianUsed||p.hp<=0)return;p.guardianUsed=true;p.guardianFx=4.0;p.hp=clamp(p.hp+(scheme==='simple'?25:18),0,100);p.shield=scheme==='simple'?7:6;addText('FORÇA DA FAMÍLIA',p.team?W*.73:W*.27,211,'#ffe2a0',24);ring(p.x,GROUND-170,'#ffe6a1',230);emit(p.x,GROUND-180,'#ffe4aa',36,210);sfx('heal')}
function updateFighter(p,q,input,dt){
 p.shield=Math.max(0,p.shield-dt);p.transformed=Math.max(0,p.transformed-dt);p.freeze=Math.max(0,p.freeze-dt);p.stun=Math.max(0,p.stun-dt);p.flash=Math.max(0,p.flash-dt);p.comboTimer=Math.max(0,p.comboTimer-dt);p.guardianFx=Math.max(0,p.guardianFx-dt);
 p.face=q.x>=p.x?1:-1;p.energy=clamp(p.energy+dt*(scheme==='simple'&&(!p.team||mode==='duo')?6:2.5),0,100);p.shownHP+=(p.hp-p.shownHP)*Math.min(1,dt*8);
 if(p.y>0||p.vy>0){p.y+=p.vy*dt;p.vy-=1570*dt;if(p.y<=0){p.y=0;p.vy=0}}
 if(input.guardian)callGuardian(p);
 p.block=input.block&&!p.attack&&!p.freeze&&!p.stun&&p.y===0;
 p.move=0;
 if(p.freeze||p.stun)return;
 if(input.special)special(p,q);
 if(p.attack){const a=p.attack;a.t+=dt;
 if(a.type==='dash'&&a.t>a.wind&&a.t<a.wind+a.active)p.x+=p.face*(p.data.id===8?660:570)*dt;
 if(!a.hit&&a.t>=a.wind&&a.t<=a.wind+a.active&&Math.abs(q.x-p.x)<=a.range&&Math.abs(q.y-p.y)<150){a.hit=true;hit(p,q,a.damage,a.knock,p.data.color,a.type);}
 if(a.t>=a.total)p.attack=null;
 }else{
  if(input.jump&&p.y===0&&!p.block){p.vy=665;p.y=1;sfx('jump')}
  if(input.punch&&!p.block)startAttack(p,'punch');else if(input.kick&&!p.block)startAttack(p,'kick');
  if(!p.attack&&!p.block){p.move=input.move;p.x+=input.move*(200+p.data.speed*1.1+(scheme==='simple'&&p.autoAttack>0?105:0))*(p.transformed>0?1.32:1)*dt;}
 }
 p.x=clamp(p.x,72,W-72);
}
function finishRound(){
 if(state.phase!=='fight')return;
 let a=state.players[0].hp,b=state.players[1].hp,win=a===b?-1:a>b?0:1;
 state.phase='result';state.phaseTimer=2.7;state.lastWinner=win;if(win>=0)state.wins[win]++;state.players.forEach(p=>{p.attack=null;p.move=0;p.block=false});sfx('win');
 const matchOver=state.wins.some(x=>x>=2)||state.round>=5;
 const champion=state.wins[0]===state.wins[1]?-1:state.wins[0]>state.wins[1]?0:1;
 if(matchOver&&champion>=0){
  state.drama={winner:champion,loser:1-champion,t:0,hit:false,phrase:['NÃO ACREDITO!','FOI O CONTROLE!','PEÇO REVANCHE!','QUE DRAMA!','NA PRÓXIMA EU GANHO!'][state.players[1-champion].data.id%5]};
  const championId=state.players[champion].data.id,loserId=state.players[1-champion].data.id;
  if(championId===12){
   // Only playable family fighters, never the special guardian or the winner/defeated player.
   const participants=roster.filter(f=>f.id!==championId&&f.id!==loserId);
   state.drama.batchan={ids:participants.map(f=>f.id),start:2.2,entry:.75,step:.82,cycles:5,lastKick:-1,musicStarted:false};
   const b=state.drama.batchan;state.phaseTimer=b.start+b.entry+b.step*b.cycles+1.8;
  }else if(championId===1&&loserId===8){
   state.drama.mom={called:false,punch:false,done:false};state.drama.phrase='MAMÃE!';state.phaseTimer=7.3;
  }else state.phaseTimer=championId===20?8.7:5.5;state.projectiles=[];state.particles=[];state.texts=[];state.ripples=[];
  stopMusic();sfx('power');$('roundText').textContent='FINAL DRAMÁTICO';
 }
}
function finishMatch(winner){state.phase='finished';paused=true;stopMusic();$('pauseOverlay').classList.toggle('matheus-win',winner>=0&&state.players[winner].data.id===20);$('pauseOverlay').hidden=false;$('overlayTitle').textContent=winner<0?'Empate!':displayName(state.players[winner].data)+' venceu!';$('overlayMessage').textContent='Resultado: '+state.wins[0]+' × '+state.wins[1]+' · Revanche em família?';$('resumeBtn').hidden=true;$('pauseBtn').textContent='Fim da luta'}
function update(dt){
 state.elapsed+=dt;state.shake=Math.max(0,state.shake-dt*40);state.flash=Math.max(0,state.flash-dt);
 if(state.phase==='intro'){state.intro-=dt;if(state.intro<=0){state.phase='fight';playMusic();}return}
 if(state.phase==='fight'){
 state.time=Math.max(0,state.time-dt);const p=state.players[0],q=state.players[1];const a=playerInput(bind1,p,q,dt),b=mode==='solo'?cpuInput(q,p,dt):playerInput(bind2,q,p,dt);if(mode==='duo'&&Math.floor(state.elapsed*60)%2===1){updateFighter(q,p,b,dt);updateFighter(p,q,a,dt)}else{updateFighter(p,q,a,dt);updateFighter(q,p,b,dt)}updateSimpleStatus();
 const distance=q.x-p.x;if(Math.abs(distance)<112&&Math.abs(q.y-p.y)<100){const mid=(p.x+q.x)/2,sign=distance>=0?1:-1;p.x=clamp(mid-sign*56,72,W-72);q.x=clamp(mid+sign*56,72,W-72);}
 for(const ball of state.projectiles){ball.x+=ball.vx*dt;ball.t-=dt;const target=state.players[1-ball.owner],source=state.players[ball.owner];if(ball.t>0&&Math.abs(target.x-ball.x)<80&&Math.abs(GROUND-target.y-210-ball.y)<160){hit(source,target,ball.damage,85,ball.color,'power');if(ball.kind==='freeze'&&!target.block&&target.shield<=0){target.freeze=1.2;addText(ball.effectLabel||'CONGELOU!',target.x,GROUND-target.y-373,ball.color,21)}if(ball.kind==='hook'&&!target.block&&target.shield<=0){target.x=clamp(target.x+Math.sign(source.x-target.x)*150,85,W-85);addText('FISGOU!',target.x,GROUND-target.y-373,ball.color,21)}ball.t=0;}}
 state.projectiles=state.projectiles.filter(x=>x.t>0&&x.x>-80&&x.x<W+80);
 if(p.hp<=0||q.hp<=0||state.time<=0)finishRound();
 }else if(state.phase==='result'){state.phaseTimer-=dt;if(state.drama){const d=state.drama;d.t+=dt;if(d.mom){
  if(d.t>=.85&&!d.mom.called){d.mom.called=true;shoutMom();}
  if(d.t>=3.15&&!d.mom.punch){d.mom.punch=true;sfx('hit');}
  if(d.t>=5.35&&!d.mom.done){d.mom.done=true;sfx('win');}
 }else{if(d.t>=1.15&&!d.hit){d.hit=true;sfx('kick');}if(d.t>=3.6&&d.hit===true){d.hit='done';if(!d.batchan)sfx('win');}}
 if(d.batchan){const b=d.batchan;if(d.t>=b.start&&!b.musicStarted){b.musicStarted=true;playMusic(true);}const n=Math.floor((d.t-b.start-b.entry-.22)/b.step);if(n>=0&&n<b.cycles&&n!==b.lastKick){b.lastKick=n;sfx('kick');}if(d.t>=b.start+b.entry+b.cycles*b.step&&!b.done){b.done=true;sfx('win');}}}for(const p of state.players){p.shownHP+=(p.hp-p.shownHP)*Math.min(1,dt*8);p.guardianFx=Math.max(0,p.guardianFx-dt)}if(state.phaseTimer<=0){if(state.wins.some(x=>x>=2)||state.round>=5){finishMatch(state.wins[0]===state.wins[1]?-1:state.wins[0]>state.wins[1]?0:1)}else startRound(state.round+1,state.wins)}}
 for(const p of state.particles){p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=330*dt;p.t-=dt}state.particles=state.particles.filter(p=>p.t>0);
 for(const r of state.ripples)r.t-=dt;state.ripples=state.ripples.filter(r=>r.t>0);
 for(const t of state.texts){t.y-=dt*36;t.t-=dt}state.texts=state.texts.filter(x=>x.t>0);pressed.clear();
}
function roundRect(ctx,x,y,w,h,r){ctx.beginPath();ctx.roundRect(x,y,w,h,r);}
function fillText(txt,x,y,size,color='#fff',align='center',weight=900){ctx.save();ctx.font=weight+' '+size+'px Arial, sans-serif';ctx.textAlign=align;ctx.textBaseline='middle';ctx.fillStyle=color;ctx.shadowColor='#000b';ctx.shadowBlur=9;ctx.fillText(txt,x,y);ctx.restore()}
function drawArena(){
 if(imageReady(stage)){const scale=Math.max(W/stage.naturalWidth,H/stage.naturalHeight),dw=stage.naturalWidth*scale,dh=stage.naturalHeight*scale;ctx.drawImage(stage,(W-dw)/2,(H-dh)/2,dw,dh)}
 else{const g=ctx.createLinearGradient(0,0,0,H);g.addColorStop(0,'#3f7585');g.addColorStop(.62,'#8b8c61');g.addColorStop(.63,'#b18b68');g.addColorStop(1,'#534936');ctx.fillStyle=g;ctx.fillRect(0,0,W,H);ctx.fillStyle='#252d2a';ctx.fillRect(0,305,W,138);for(let i=0;i<7;i++){ctx.fillStyle='#587257';ctx.beginPath();ctx.arc(i*220,320,83,0,Math.PI*2);ctx.fill();}ctx.strokeStyle='#493f3466';ctx.lineWidth=3;for(let x=-400;x<1800;x+=160){ctx.beginPath();ctx.moveTo(640+(x-640)*.45,430);ctx.lineTo(x,720);ctx.stroke()}for(let y=465;y<720;y+=63){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(W,y);ctx.stroke()}}
 if(state.stage==='night'){ctx.fillStyle='#151b5177';ctx.fillRect(0,0,W,H)}
 const vignette=ctx.createLinearGradient(0,0,0,H);vignette.addColorStop(0,'#080d17d1');vignette.addColorStop(.33,'#10172400');vignette.addColorStop(.82,'#0000');vignette.addColorStop(1,'#07091075');ctx.fillStyle=vignette;ctx.fillRect(0,0,W,H);
}
function drawAura(p){
 if(p.shield<=0&&p.transformed<=0&&p.freeze<=0)return;const color=p.freeze>0?'#82d8ff':p.shield>0?'#ffe4a9':p.data.color,x=p.x,y=GROUND-p.y-200;
 ctx.save();ctx.globalAlpha=.6+Math.sin(state.elapsed*8)*.13;ctx.strokeStyle=color;ctx.lineWidth=p.shield>0?4:7;ctx.shadowColor=color;ctx.shadowBlur=25;ctx.beginPath();ctx.ellipse(x,y,111,197,0,0,Math.PI*2);ctx.stroke();ctx.globalAlpha=.1;ctx.fillStyle=color;ctx.fill();ctx.restore();
}
function drawGuardian(p){
 if(p.guardianFx<=0||!imageReady(guardian))return;
 ctx.save();ctx.globalAlpha=Math.min(1,p.guardianFx/.7,(4.05-p.guardianFx)/.25);const h=358,w=h*guardian.naturalWidth/guardian.naturalHeight;const x=clamp(p.x-p.face*145,115,W-115);const g=ctx.createRadialGradient(x,GROUND-150,20,x,GROUND-150,210);g.addColorStop(0,'#ffe6a970');g.addColorStop(1,'#ffe6a900');ctx.fillStyle=g;ctx.fillRect(x-210,GROUND-400,420,420);ctx.drawImage(guardian,x-w/2,GROUND-h-12,w,h);fillText('SETSUO',x,GROUND-h-27,21,'#fff0b8');ctx.restore();
}
function drawFighter(p,q){
 const a=p.attack,active=a&&a.t>=a.wind&&a.t<a.wind+a.active,attackPose=!!a&&(active||a.type==='cast'||a.t>a.wind*.6),s=spriteOf(p.data,attackPose,p.transformed>0,attackPose&&a?.type==='kick');
 const baseHeight=p.data.id===12?328:p.data.id===7?347:397;
 const bob=p.y===0?Math.sin(state.elapsed*(p.move?13:4)+p.team)* (p.move?6:2):0;
 let lean=a?(a.type==='kick'?-.15:a.type==='dash'?.16:.06)*Math.sin(clamp(a.t/a.total,0,1)*Math.PI):p.move*.026;
 let lung=a&&active?(a.type==='kick'?28:16)*p.face:0,scaleY=p.block?.89:1,scaleX=p.block?1.035:1;
 if(p.stun>0)lean-=p.face*.12;if(p.hp<=0){lean=-p.face*1.08;scaleY=.66;scaleX=.87;}
 if(p.freeze>0)lean=0;
 ctx.save();ctx.globalAlpha=.35;ctx.fillStyle='#10111a';ctx.beginPath();ctx.ellipse(p.x,GROUND+4,100*(1-p.y/800),22*(1-p.y/1000),0,0,Math.PI*2);ctx.fill();ctx.restore();
 drawAura(p);
 if(imageReady(s.img)){
 const ht=baseHeight*scaleY,wt=ht*s.w/s.h*scaleX;ctx.save();ctx.translate(p.x+lung,GROUND-p.y+bob);ctx.scale(p.face,1);ctx.rotate(lean);if(p.flash>0&&Math.floor(p.flash*43)%2===0)ctx.filter='brightness(1.7) saturate(.6)';if(p.freeze>0)ctx.filter='hue-rotate(25deg) brightness(1.2)';ctx.drawImage(s.img,s.x,s.y,s.w,s.h,-wt*(attackPose?.40:.5),-ht,wt,ht);ctx.restore();
 if(active&&a.type==='kick'){ctx.save();ctx.strokeStyle=p.data.color;ctx.shadowColor=p.data.color;ctx.shadowBlur=17;ctx.lineWidth=5;ctx.globalAlpha=.65;ctx.beginPath();ctx.ellipse(p.x+p.face*90,GROUND-p.y-105,90,46,0,-1.5,1.0);ctx.stroke();ctx.restore();}
 if(active&&a.type==='burst'){ctx.save();ctx.strokeStyle=p.data.color;ctx.globalAlpha=.8;ctx.lineWidth=5;ctx.beginPath();ctx.arc(p.x,GROUND-p.y-180,120+80*(a.t-a.wind)/a.active,0,Math.PI*2);ctx.stroke();ctx.restore();}
 }else{ctx.fillStyle=p.data.color;ctx.fillRect(p.x-30,GROUND-p.y-270,60,270)}
 if(p.data.id===1&&p.transformed>0&&!imageReady(hair)){fillText('⚡',p.x,GROUND-p.y-baseHeight-50,36,'#ffca69')}
}
function drawProjectile(p){ctx.save();let dir=Math.sign(p.vx);ctx.globalAlpha=.75;const g=ctx.createLinearGradient(p.x-dir*130,p.y,p.x,p.y);g.addColorStop(0,p.color+'00');g.addColorStop(1,p.color);ctx.fillStyle=g;ctx.beginPath();ctx.ellipse(p.x-dir*45,p.y,90,25,0,0,Math.PI*2);ctx.fill();ctx.shadowColor=p.color;ctx.shadowBlur=32;ctx.fillStyle=p.color;ctx.beginPath();ctx.arc(p.x,p.y,30,0,Math.PI*2);ctx.fill();ctx.shadowBlur=0;ctx.globalAlpha=1;
 fillText(p.icon,p.x,p.y,36,'#fff');ctx.restore()}
function drawHud(){
 const [p,q]=state.players;const left=55,right=W-55,bar=440,y=39;
 for(const [x,f,flip] of [[left,p,false],[right-bar,q,true]]){
 const color=flip?'#ff747c':'#7eecff';const gradient=ctx.createLinearGradient(x,0,x+bar,0);gradient.addColorStop(0,flip?'#ffa15f':'#48d197');gradient.addColorStop(1,flip?'#ff626d':'#e6ff79');
 ctx.fillStyle='#09101cdd';roundRect(ctx,x-4,y-4,bar+8,40,7);ctx.fill();ctx.fillStyle='#343242';roundRect(ctx,x,y,bar,32,5);ctx.fill();const bw=clamp(f.shownHP/100,0,1)*bar;ctx.fillStyle='#d28a3a';ctx.fillRect(flip?x+bar-bw:x,y,bw,32);const hp=f.hp/100*bar;ctx.fillStyle=gradient;ctx.fillRect(flip?x+bar-hp:x,y+1,hp,29);ctx.fillStyle='#ffffff20';ctx.fillRect(flip?x+bar-hp:x,y+2,hp,8);
 fillText(displayName(f.data),flip?x+bar:x,y+49,25,'#fff',flip?'right':'left');fillText(flip?(mode==='solo'?'CPU':'P2'):'P1',flip?x:x+bar,y+49,18,color,flip?'left':'right');
 const eW=bar*.72;ctx.fillStyle='#10131fdd';roundRect(ctx,flip?x+bar-eW:x,y+69,eW,13,4);ctx.fill();let e=eW*f.energy/100;ctx.fillStyle=f.energy>=65?'#ffd062':'#76bbff';ctx.fillRect(flip?x+bar-e:x,y+70,e,11);
 fillText(f.energy>=65?'ESPECIAL PRONTO':'PODER',flip?x+bar:x,y+96,13,f.energy>=65?'#ffd062':'#c8d8e9',flip?'right':'left');
 fillText(f.guardianUsed?'AJUDA • USADA':'AJUDA • DISPONÍVEL',flip?x+bar:x,y+117,12,f.guardianUsed?'#a5a6ac':'#ffe0a2',flip?'right':'left');
 for(let i=0;i<2;i++){ctx.fillStyle=state.wins[f.team]>i?'#ffc04e':'#6b6f7d';ctx.beginPath();ctx.arc(flip?x-17-i*20:x+bar+17+i*20,y+18,7,0,Math.PI*2);ctx.fill();}
 }
 fillText(Math.ceil(state.time).toString().padStart(2,'0'),W/2,57,63,'#fff');fillText('ROUND '+state.round,W/2,108,17,'#ffc052');
}
function drawMatheusVictory(t){
 ctx.save();ctx.clearRect(0,0,W,H);
 const bg=ctx.createRadialGradient(W/2,H*.43,80,W/2,H*.43,720);bg.addColorStop(0,'#283b42');bg.addColorStop(.55,'#10242d');bg.addColorStop(1,'#080b16');ctx.fillStyle=bg;ctx.fillRect(0,0,W,H);
 // A close-up of the actual user-supplied photograph, not a generated replacement.
 const fade=clamp(t*4,0,1),zoom=1+.025*Math.min(t,3.5);
 ctx.save();ctx.globalAlpha=fade;ctx.translate(W/2,H*.47);ctx.scale(zoom,zoom);
 const ph=630,pw=480;
 ctx.shadowColor='#000e';ctx.shadowBlur=32;ctx.fillStyle='#14202b';roundRect(ctx,-pw/2-5,-ph/2-5,pw+10,ph+10,19);ctx.fill();ctx.shadowBlur=0;
 ctx.save();roundRect(ctx,-pw/2,-ph/2,pw,ph,14);ctx.clip();
 if(imageReady(matheusVictory)){
  const sw=matheusVictory.naturalWidth,sh=Math.min(matheusVictory.naturalHeight,sw*ph/pw);
  ctx.drawImage(matheusVictory,0,0,sw,sh,-pw/2,-ph/2,pw,ph);
 }else{const s=spriteOf(roster.find(f=>f.id===20));if(imageReady(s.img))ctx.drawImage(s.img,s.x,s.y,s.w,s.h,-pw/2,-ph/2,pw,ph)}
 const shade=ctx.createLinearGradient(0,100,0,ph/2);shade.addColorStop(0,'#0000');shade.addColorStop(1,'#061019cc');ctx.fillStyle=shade;ctx.fillRect(-pw/2,100,pw,ph/2);ctx.restore();
 ctx.strokeStyle='#b1e8da';ctx.lineWidth=3;roundRect(ctx,-pw/2,-ph/2,pw,ph,14);ctx.stroke();ctx.restore();
 // Huge text in the foreground: just the word, without flames.
 const pop=1+.10*Math.sin(Math.min(t,.5)*Math.PI*2);
 ctx.save();ctx.translate(W/2,548);ctx.scale(pop,pop);
 ctx.font='900 154px Arial, sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';
 ctx.lineJoin='round';ctx.shadowColor='#000d';ctx.shadowBlur=15;ctx.lineWidth=14;ctx.strokeStyle='#071219';ctx.strokeText('CHAMA!',0,0,1050);
 ctx.shadowBlur=0;ctx.fillStyle='#ffffff';ctx.fillText('CHAMA!',0,0,1050);ctx.restore();
 fillText('MATHEUS VENCEU!',W/2,675,28,'#9ee6d6');
 ctx.restore();
}
// All 19 participants share the same entry and kick animation timing.
function batchanCrowdFrame(b,t){
 const time=t-b.entry,final=time>=b.step*b.cycles,cycle=Math.max(0,Math.floor(time/b.step)),u=time<0||final?0:time/b.step-cycle;
 const active=time>=0&&!final&&u>=.20&&u<.77,impact=active?Math.max(0,1-Math.abs(u-.38)*4.6):0;
 const entry=clamp(t/b.entry,0,1),slide=(1-entry)**2;
 const rows=[
  {xs:[190,340,490,640,790,940,1090],y:385,h:174},
  {xs:[170,325,480,800,955,1110],y:511,h:194},
  {xs:[180,325,470,810,955,1100],y:641,h:214}
 ];
 let k=0;
 const actors=rows.flatMap((row,r)=>row.xs.map((x,i)=>{
  const id=b.ids[k++],face=x<W/2?1:x>W/2?-1:1;
  const push=active?Math.sin(clamp((u-.20)/.57,0,1)*Math.PI)*39:0;
  return {id,x:x+face*(push-slide*(150+r*100)),y:row.y+slide*(50-r*24)-Math.abs(Math.sin(u*Math.PI))*7,h:row.h,face,kick:active,row:r};
 }).filter(p=>p.id!==undefined));
 return {actors,final,cycle,u,active,impact};
}
function drawBatchanVictory(d,t){
 const b=d.batchan,loser=state.players[d.loser],winner=state.players[d.winner],frame=batchanCrowdFrame(b,t);
 const {actors,final,cycle,u,active,impact}=frame;
 ctx.save();ctx.clearRect(0,0,W,H);drawArena();ctx.fillStyle='#0b102490';ctx.fillRect(0,0,W,H);
 const spot=ctx.createRadialGradient(W/2,415,50,W/2,415,610);spot.addColorStop(0,'#ffe29640');spot.addColorStop(1,'#ffe29600');ctx.fillStyle=spot;ctx.fillRect(0,84,W,636);
 const actor=(f,x,y,h,face,kick=false,rotation=0,alpha=1)=>{
  if(!f)return;const a=spriteOf(f,kick,false,kick);if(!imageReady(a.img))return;
  const w=h*a.w/a.h;ctx.save();ctx.globalAlpha=alpha;ctx.translate(x,y-h/2);ctx.rotate(rotation);ctx.scale(face,1);ctx.shadowColor='#050611c9';ctx.shadowBlur=10;
  ctx.drawImage(a.img,a.x,a.y,a.w,a.h,-w/2,-h/2,w,h);ctx.restore();
 };
 // Winner stands behind the entire crowd; no guardian appears in this scene.
 actor(winner.data,W/2,258,162,1,false,0,1);
 fillText(displayName(winner.data),W/2,93,23,'#ffe8a7');
 const crowd=actors.map(p=>({...p,f:roster.find(f=>f.id===p.id)}));
 const paint=p=>actor(p.f,p.x,p.y,p.h,p.face,p.kick,p.kick?-p.face*.055:0);
 crowd.filter(p=>p.row<2).forEach(paint);
 // The defeated fighter stays visible in the middle, with exaggerated comic wobble.
 actor(loser.data,W/2+impact*Math.sin(t*44)*12,650,254,1,false,1.48+.10*Math.sin(t*15)*impact);
 crowd.filter(p=>p.row===2).forEach(paint);
 if(impact>0){
  ctx.save();ctx.globalAlpha=impact;ctx.strokeStyle='#ffe28b';ctx.shadowColor='#ffbb50';ctx.shadowBlur=18;ctx.lineWidth=7;
  for(let j=0;j<2;j++){ctx.beginPath();ctx.ellipse(W/2,535,56+100*(1-impact)+j*40,28+54*(1-impact)+j*15,0,0,Math.PI*2);ctx.stroke()}
  for(let i=0;i<12;i++){const a=i*Math.PI/6;fillText('★',W/2+Math.cos(a)*(82+86*(1-impact)),535+Math.sin(a)*(46+24*(1-impact)),24,'#ffe9a8');}
  ctx.restore();
 }
 if(!final){
  const phrases=['TODO MUNDO?!','AI, CHEGA!','EU ME RENDO!','PEÇO REVANCHE!','CALMA, FAMÍLIA!'];
  ctx.save();ctx.fillStyle='#fff1d4';roundRect(ctx,W/2-145,397,290,48,14);ctx.fill();ctx.beginPath();ctx.moveTo(W/2-12,445);ctx.lineTo(W/2+8,464);ctx.lineTo(W/2+26,445);ctx.fill();ctx.fillStyle='#402834';ctx.font='900 21px Arial';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(phrases[cycle%phrases.length],W/2,421);ctx.restore();
 }else{
  ctx.fillStyle='#09101dd9';roundRect(ctx,W/2-270,380,540,110,18);ctx.fill();
  fillText('BATCHAN VENCEU!',W/2,414,44,'#fff2bd');fillText('Toda a família entrou na brincadeira!',W/2,460,23,'#f4dfac');
  for(let i=0;i<36;i++){let x=(i*91+Math.sin(i*4)*31)%W,y=(t*93+i*37)%H;ctx.save();ctx.translate(x,y);ctx.rotate(i+t*2);ctx.fillStyle=['#ffca60','#ef99de','#e9f9ff'][i%3];ctx.fillRect(-3,-7,6,14);ctx.restore()}
 }
 ctx.fillStyle='#090b17';ctx.fillRect(0,0,W,75);ctx.fillRect(0,H-45,W,45);
 fillText('MUTIRÃO DA BATCHAN',W/2,39,45,'#ffdd87');
 fillText(final?'FINALIZADO!':('CHUTES EM FAMÍLIA  •  '+b.ids.length+' LUTADORES JUNTOS'),W/2,H-22,19,'#ffe9b7');
 ctx.restore();
}
// Exclusive encounter: Claudio's victory is interrupted by Lucila coming to Ryan's rescue.
function momSceneFrame(t){
 const ease=x=>{x=clamp(x,0,1);return x*x*(3-2*x)};
 const fall=ease((t-.25)/.9),arrival=ease((t-1.65)/1.17),punch=t>=2.91&&t<3.51;
 const lunge=Math.sin(Math.PI*clamp((t-2.83)/.78,0,1)),fly=ease((t-3.15)/.84);
 const impact=clamp(1-Math.abs(t-3.15)*4.7,0,1),final=t>=5.35;
 return {fall,arrival,punch,lunge,fly,impact,final,lucilaVisible:t>=1.65,calling:t>=.6&&t<2.44};
}
function drawMomVictory(d,t){
 const claudio=state.players[d.winner].data,ryan=state.players[d.loser].data,lucila=roster.find(f=>f.id===10),f=momSceneFrame(t);
 ctx.save();ctx.clearRect(0,0,W,H);drawArena();ctx.fillStyle='#080a1c90';ctx.fillRect(0,0,W,H);
 const light=ctx.createRadialGradient(650,380,50,650,380,590);light.addColorStop(0,'#ffdfab40');light.addColorStop(1,'#ffdfab00');ctx.fillStyle=light;ctx.fillRect(0,85,W,635);
 const actor=(data,x,y,h,face,attack=false,rotation=0)=>{
  const a=spriteOf(data,attack,false,false);if(!imageReady(a.img))return;const w=h*a.w/a.h;
  ctx.save();ctx.translate(x,y);ctx.rotate(rotation);ctx.scale(face,1);ctx.shadowColor='#000c';ctx.shadowBlur=18;
  ctx.drawImage(a.img,a.x,a.y,a.w,a.h,-w/2,-h/2,w,h);ctx.restore();
 };
 const cx=345-f.fly*140,cy=415+f.fly*111;
 const rx=930+34*f.fall,ry=425+122*f.fall;
 actor(claudio,cx,cy,395,1,false,-f.fly*1.42);
 actor(ryan,rx,ry,372,-1,false,1.30*f.fall);
 const mx=1370-(1370-595)*f.arrival-100*f.lunge;
 if(f.lucilaVisible)actor(lucila,mx,422,402,-1,f.punch,-.10*f.lunge);
 // Names/lines are outside the faces and work even on muted devices.
 if(f.calling){
  ctx.save();ctx.fillStyle='#fff1d4';roundRect(ctx,740,180,390,103,22);ctx.fill();ctx.beginPath();ctx.moveTo(950,282);ctx.lineTo(982,322);ctx.lineTo(1013,282);ctx.fill();
  ctx.fillStyle='#402834';ctx.font='900 56px Arial';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText('MAMÃE!',935,232);ctx.restore();
 }else if(t>=1.65&&t<2.91){
  fillText('LUCILA ENTROU NA ARENA!',W/2,160,36,'#fff0bc');
 }
 if(f.impact>0){
  const x=421,y=344;ctx.save();ctx.globalAlpha=f.impact;ctx.strokeStyle='#ffd36b';ctx.lineWidth=8;ctx.shadowColor='#ffb058';ctx.shadowBlur=19;
  for(let i=0;i<12;i++){const a=i*Math.PI/6;ctx.beginPath();ctx.moveTo(x+Math.cos(a)*35,y+Math.sin(a)*35);ctx.lineTo(x+Math.cos(a)*(90+90*(1-f.impact)),y+Math.sin(a)*(90+90*(1-f.impact)));ctx.stroke()}
  ctx.beginPath();ctx.arc(x,y,42+91*(1-f.impact),0,Math.PI*2);ctx.stroke();ctx.restore();
  fillText('POW!',452,160,77,'#ffcf6b');
 }
 if(t>=3.3&&t<5.35){
  for(let i=0;i<5;i++){const a=t*4+i*Math.PI*2/5;fillText('★',cx+Math.cos(a)*74,cy-90+Math.sin(a)*28,25,'#ffe273')}
  ctx.fillStyle='#fff1d4';roundRect(ctx,445,144,305,65,16);ctx.fill();fillText('COM O MEU FILHO, NÃO!',597,176,23,'#442b36');
 }
 if(f.final){
  ctx.fillStyle='#0b1021d9';roundRect(ctx,325,102,630,126,20);ctx.fill();
  fillText('MAMÃE RESOLVEU!',W/2,143,47,'#fff0b7');fillText('Claudio venceu a luta. Lucila venceu a discussão!',W/2,198,24,'#ffe2a8');
  for(let i=0;i<32;i++){const x=(i*101+Math.sin(i*4)*21)%W,y=((t-5.35)*122+i*32)%H;ctx.save();ctx.translate(x,y);ctx.rotate(i+t);ctx.fillStyle=['#ffca60','#ef99de','#e9f9ff'][i%3];ctx.fillRect(-3,-6,6,12);ctx.restore();}
 }
 ctx.fillStyle='#090b17';ctx.fillRect(0,0,W,79);ctx.fillRect(0,H-49,W,49);
 fillText('FINAL DE NOVELA',W/2,40,47,'#ffdd87');
 fillText(f.final?'CLAUDIO VENCEU • A REVANCHE FICA PARA DEPOIS':t<1.65?'RYAN PEDIU SOCORRO!':'A DEFESA DA MAMÃE',W/2,H-24,21,'#ffe6af');ctx.restore();
}
function drawDrama(){
 const d=state.drama,t=d.t,w=state.players[d.winner],l=state.players[d.loser],dir=d.winner===0?1:-1;
 if(d.mom){drawMomVictory(d,t);return}
 if(d.batchan&&t>=d.batchan.start){drawBatchanVictory(d,t-d.batchan.start);return}
 if(w.data.id===20&&t>=5.1){drawMatheusVictory(t-5.1);return}
 const wx=dir===1?390:890,lx=dir===1?850:430,action=clamp((t-.55)/.6,0,1),ret=clamp((t-1.4)/.55,0,1),lunge=125*(action-ret);
 const fall=clamp((t-1.18)/1.35,0,1),ease=fall*fall*(3-2*fall),impact=clamp(1-Math.abs(t-1.15)*3,0,1);
 ctx.save();ctx.clearRect(0,0,W,H);drawArena();ctx.fillStyle='rgba(9,8,21,.77)';ctx.fillRect(0,0,W,H);
 for(const [x,col] of [[wx,w.data.color],[lx,'#98b5e0']]){
  const g=ctx.createRadialGradient(x,440,40,x,440,360);g.addColorStop(0,col+'4d');g.addColorStop(1,col+'00');ctx.fillStyle=g;ctx.fillRect(x-360,80,720,640);
 }
 // Cinematic stage: the final move is a playful, non-damaging victory flourish.
 const drawSceneFighter=(f,x,face,attack,rotation,centerY,opacity=1)=>{
  const spr=spriteOf(f.data,attack,f.transformed>0,false);if(!imageReady(spr.img))return;
  const h=f.data.id===12?340:408,ww=h*spr.w/spr.h;ctx.save();ctx.globalAlpha=opacity;ctx.translate(x,centerY);ctx.rotate(rotation);ctx.scale(face,1);
  ctx.shadowColor='#000c';ctx.shadowBlur=22;ctx.drawImage(spr.img,spr.x,spr.y,spr.w,spr.h,-ww/2,-h/2,ww,h);ctx.restore();
 };
 const winnerY=414-Math.sin(Math.PI*action)*12;
 drawSceneFighter(w,wx+dir*lunge,dir,t>.66&&t<1.64,0,winnerY);
 drawSceneFighter(l,lx+dir*ease*44,-dir,false,dir*ease*1.42,414+ease*140);
 if(impact>0){
  ctx.save();ctx.globalAlpha=impact*.9;ctx.strokeStyle=w.data.color;ctx.shadowColor=w.data.color;ctx.shadowBlur=25;ctx.lineWidth=12;
  for(let i=0;i<12;i++){const a=i*Math.PI/6;ctx.beginPath();ctx.moveTo(lx+Math.cos(a)*45,400+Math.sin(a)*45);ctx.lineTo(lx+Math.cos(a)*(75+120*(1-impact)),400+Math.sin(a)*(75+120*(1-impact)));ctx.stroke();}
  ctx.beginPath();ctx.arc(lx,400,65+150*(1-impact),0,Math.PI*2);ctx.stroke();ctx.restore();
 }
 if(t>1.5&&t<4){
  ctx.save();ctx.globalAlpha=Math.min(1,(t-1.5)*4,(4-t)*4);
  const bx=clamp(lx,250,W-250);ctx.fillStyle='#f9f0d9';roundRect(ctx,bx-205,195,410,71,18);ctx.fill();
  ctx.fillStyle='#f9f0d9';ctx.beginPath();ctx.moveTo(bx-25,264);ctx.lineTo(bx+12,286);ctx.lineTo(bx+28,264);ctx.fill();
  ctx.shadowColor='transparent';ctx.fillStyle='#352b36';ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='900 26px Arial';ctx.fillText(d.phrase,bx,231);ctx.restore();
 }
 if(t>2&&t<4.3){
  ctx.save();ctx.translate(lx+dir*60,530);for(let i=0;i<5;i++){const a=t*4+i*Math.PI*2/5;fillText('★',Math.cos(a)*75,Math.sin(a)*28,24,'#ffe273');}ctx.restore();
 }
 if(t>3.3){
  ctx.save();ctx.globalAlpha=clamp((t-3.3)*2,0,1);for(let i=0;i<48;i++){let x=(i*83+Math.sin(i*4)*27)%W,y=((t-3.3)*130+i*39)%660;ctx.save();ctx.translate(x,y);ctx.rotate(i+t*3);ctx.fillStyle=[w.data.color,'#ffcd5d','#f3f0ff','#ef79ca'][i%4];ctx.fillRect(-4,-8,8,16);ctx.restore();}
  fillText(displayName(w.data)+' VENCEU!',W/2,628,47,'#fff3bd');ctx.restore();
 }else{
  fillText(t<1.2?'PREPARE-SE...':'GOLPE FINAL!',W/2,625,43,'#ffd270');
 }
 ctx.fillStyle='#070812';ctx.fillRect(0,0,W,92);ctx.fillRect(0,H-50,W,50);
 fillText('FINAL DE NOVELA',W/2,46,48,'#ffdc89');fillText(w.data.power.toUpperCase(),W/2,H-25,18,'#dccce0');
 ctx.restore();
}
function draw(){
 if(!state)return;if(state.drama&&(state.phase==='result'||state.phase==='finished')){drawDrama();return}ctx.save();ctx.clearRect(0,0,W,H);drawArena();
 if(state.shake>0)ctx.translate(rand(-state.shake,state.shake),rand(-state.shake/2,state.shake/2));
 for(const p of state.players)drawGuardian(p);
 for(const p of state.players){if(p.dogFx>0){const d=data.dog.sprite;const s={img:atlas[d[0]],x:d[1],y:d[2],w:d[3],h:d[4]};ctx.save();ctx.globalAlpha=clamp(p.dogFx*2,0,1);fitSprite(ctx,s,clamp(p.x-p.face*163,10,W-100),GROUND-137,75,137,p.face<0);ctx.restore();}drawFighter(p,state.players[1-p.team]);}
 for(const p of state.projectiles)drawProjectile(p);
 for(const r of state.ripples){const prog=1-r.t/r.max;ctx.save();ctx.globalAlpha=(1-prog)*.8;ctx.strokeStyle=r.color;ctx.shadowColor=r.color;ctx.shadowBlur=12;ctx.lineWidth=4;ctx.beginPath();ctx.arc(r.x,r.y,Math.max(1,r.r*prog),0,Math.PI*2);ctx.stroke();ctx.restore()}
 for(const p of state.particles){ctx.save();ctx.globalAlpha=clamp(p.t/p.max,0,1);ctx.fillStyle=p.color;ctx.fillRect(p.x,p.y,p.size,p.size);ctx.restore()}
 for(const t of state.texts){ctx.save();ctx.globalAlpha=Math.min(1,t.t*3);fillText(t.text,clamp(t.x,190,W-190),t.y,t.size,t.color);ctx.restore()}
 ctx.restore();drawHud();
 if(state.flash>0){ctx.fillStyle='rgba(255,230,176,'+(state.flash*.45)+')';ctx.fillRect(0,0,W,H)}
 if(state.phase==='intro'){fillText(state.intro>1.1?'ROUND '+state.round:'LUTEM!',W/2,H*.46,78,'#ffc052');fillText(state.intro>1.1?displayName(state.players[0].data)+'  ×  '+displayName(state.players[1].data):scheme==='simple'?'TOQUE EM ATACAR':'',W/2,H*.58,27,'#fff')}
 if(state.phase==='result'){fillText(state.lastWinner<0?'EMPATE!':'ROUND VENCIDO!',W/2,H*.43,69,'#ffd270');if(state.lastWinner>=0)fillText(displayName(state.players[state.lastWinner].data),W/2,H*.55,38,'#fff')}
}
function loop(t){if(!playing){raf=0;return}const dt=previous?clamp((t-previous)/1000,0,.045):0;previous=t;if(!paused)update(dt);draw();raf=requestAnimationFrame(loop)}
window.FF_TEST={getState:()=>state,getNames:()=>names,setSelected:(a,b)=>{selected=[a,b];updateSelection()},startMatch,backToSelect};
