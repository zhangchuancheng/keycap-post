import { COURSES, Crossing, SEA_RADIUS, angle, bearing, dist, logbook, markResult, timeText } from './navigation.mjs';
import { ROUTES } from './routes.mjs';
import { start } from './board.mjs';
import { clamp, TAU } from './kit.mjs';
import { Coast } from './coast.mjs';
import { Surf } from './surf.mjs';
import { wharf, raceView, captainBook, seaAtlas, bottled, seaPause, finishView } from './wharf.mjs';
import { $, number } from './views.mjs';
import { icon, btn } from './icons.mjs';

const motion=['KeyW','KeyS','KeyA','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'];
const arrowColors=['#73fada','#ffda56'];
function dot(g,x,z,r,c) {
  g.beginPath();g.arc(x,z,r,0,TAU);g.fillStyle=c;g.fill();
}
function radar(canvas,r,found) {
  const g=canvas.getContext('2d');
  const c=r.c,scale=canvas.width/(2*SEA_RADIUS+3);
  g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,canvas.width,canvas.height);
  g.setTransform(scale,0,0,scale,canvas.width*.5,canvas.height*.5);
  g.lineCap='round';g.lineJoin='round';
  dot(g,0,0,SEA_RADIUS+.8,'#102d4bdc');
  g.lineWidth=.476;g.strokeStyle='#85dce4';g.stroke();
  g.beginPath();g.roundRect(-6.83,-3.44,13.66,6.88,.76);g.fillStyle='#537f8c';g.fill();
  g.lineWidth=.28;g.strokeStyle='#99cacc';g.stroke();
  for(let j=0;j<3;j++)for(let i=0;i<7;i++)g.fillRect(-5.3+1.61*i,-2.45+j*1.695,1.26,1.23);
  for(const rock of c.rocks)dot(g,rock.x,rock.z,rock.r,'#80b5a094');
  if(!r.free&&!r.done){
    g.strokeStyle='#a9e9fc93';g.lineWidth=.526;g.setLineDash([.97,1.276]);
    g.beginPath();g.moveTo(r.x,r.z);
    for(let i=r.index;i<c.points.length;i++)g.lineTo(c.points[i].x,c.points[i].z);
    g.stroke();g.setLineDash([]);
    for(const [i,p] of c.points.entries())dot(g,p.x,p.z,i===r.index?1.677:.8,i===r.index?'#ffda56':i<r.index?'#345a6c':'#efffff');
  }
  if(!found){
    const p=c.bottle;
    dot(g,p.x,p.z,1.461,arrowColors[0]);dot(g,p.x,p.z,.739,'#174f5a');
  }
  g.save();
  g.translate(r.x,r.z);g.rotate(r.h);
  g.beginPath();g.moveTo(0,-3.19);g.lineTo(1.99,1.93);g.lineTo(0,1.19);g.lineTo(-1.99,1.93);g.closePath();
  g.fillStyle='#ff644a';g.fill();g.lineWidth=.476;g.strokeStyle='#ffffff';g.stroke();
  g.restore();
  g.fillStyle='#dbf5f7';g.font='900 3.26px Post';g.textAlign='center';g.fillText('N',0,-21.22);
}

export class Boats {
  constructor(game) {
    this.game=game;this.w=game.world;this.audio=game.audio;
    this.log=game.book.extras.sea??=logbook();
    this.container=$('#boats');
    this.held=new Set();
    this.surf=new Surf(this.audio);
    this.dock();
  }
  get course(){return COURSES[this.log.c];}
  get record(){return this.log.courses[this.log.c];}
  get sailing(){return !!this.run;}
  release() {
    this.held.clear();this.drag=null;this.boost=false;
    this.surf.hush();
    if($('#seaStick'))$('#seaStick').hidden=true;
    this.container.classList.remove('accelerating');
  }
  save(){this.game.persist();}
  dock(c=this.log.c) {
    this.game.hidePanel();this.game.clearToast();this.release();
    this.surf.dispose();
    this.run=null;this.finishDelay=0;this.log.c=c;
    if(!this.scene||this.scene.c.id!==c){
      this.w.coast=null;
      const b=ROUTES[c*3];
      this.w.setStage(b,start(b),'home');
      this.scene=this.w.makeCoast?.(this.course)||new Coast(this.w,this.course);
      this.audio.arrive(c);
    }
    this.scene.choose(this.log.ship);
    this.scene.display(null,this.log);
    this.container.className='layer inPort';
    this.container.innerHTML=wharf(this.log,this.game.o);
    this.w.update(0);this.save();
  }
  start(free=false) {
    this.game.hidePanel();this.game.clearToast();this.release();
    this.run=new Crossing(this.course,free);
    this.run.stowed=this.record.bottle;
    this.scene.display(this.run,this.log,this.record.bottle);
    this.started=false;this.finishDelay=0;this.mapTime=0;
    this.container.className='layer atSea';
    this.container.innerHTML=raceView(this.run,this.log,this.game.o);
    this.paintRun(0);this.w.update(0);
    this.audio.cue('start');
  }
  dispose() {
    this.release();
    this.surf.dispose();
    this.w.coast=null;
    this.w.city=-1;
    this.container.replaceChildren();
    this.container.className='layer';
  }
  refreshSound(){
    const o=this.game.o;
    $('.seaMute').innerHTML=btn('sound',o.sound?'sound':'quiet',o.sound?'静音':'打开声音');
  }
  panel(name,focus) {
    if(name==='seaHelp')return this.game.present(captainBook());
    if(name==='seaList')return this.game.present(seaAtlas(this.log),focus);
    if(name==='seaRead')return this.game.present(bottled(COURSES[this.reading]));
    if(name==='seaPause')return this.game.present(seaPause(this.run));
    if(name==='seaResult')return this.game.present(finishView(this.run,this.record,this.improved));
  }
  open(name,focus) {
    this.release();
    this.game.openPanel(name,focus);
  }
  back() {
    const {panel}=this.game;
    if(panel==='seaRead') {
      if(!this.run)return this.open('seaList','seaRead-'+this.reading);
      if(this.run.done)return this.open('seaResult');
    }
    if(panel==='seaResult')return this.dock();
    if(panel==='seaHelp'&&this.run)return this.open('seaPause');
    if(panel){this.game.hidePanel();return;}
    if(this.run&&!this.run.done)return this.open('seaPause');
    if(!this.run)this.game.home();
  }
  action(op,arg) {
    const n=Number(arg);
    const r=this.run;
    if(op==='seaPause'&&r&&!r.done)return this.open('seaPause');
    if(op==='seaHelp'||op==='seaList')return this.open(op);
    if(op==='seaRead'){
      this.reading=n;return this.open('seaRead');
    }
    if(op==='seaDock')return this.dock();
    if(op==='seaVisit')return this.dock(n);
    if(op==='seaRace'||op==='seaFree')return this.start(op==='seaFree');
    if(op==='seaRestart')return this.start(r.free);
    if(op==='seaNext')return this.dock((this.log.c+1)%8);
    if(op==='seaCity')return this.dock((this.log.c+n)%8);
    if(op==='seaShip'){
      this.log.ship=n;this.scene.choose(n);
      this.container.innerHTML=wharf(this.log,this.game.o);
      this.audio.cue('switch');this.save();return;
    }
    if(op==='seaGhost') {
      this.log.ghost=!this.log.ghost;
      this.save();this.open('seaList','seaGhost');return;
    }
    if(op==='seaCam'){
      this.log.view=1-this.log.view;this.save();
      this.game.toast(this.log.view?'俯瞰视角':'跟随视角',.9);
      return;
    }
    if(op==='seaSnap'&&r)this.game.snapshot();
  }
  keydown(e) {
    const code=e.code;
    if(!this.run){
      if(code==='Enter'||code==='NumpadEnter')this.start();
      else if(code==='ArrowLeft')this.action('seaCity',7);
      else if(code==='ArrowRight')this.action('seaCity',1);
      else if(code==='Slash')this.open('seaHelp');
      else if(/^Digit[1-8]$/.test(code))this.action('seaShip',Number(code.at(-1))-1);
      else return;
      e.preventDefault();return;
    }
    if(this.run.done)return;
    if(motion.includes(code)||code==='Space'){
      this.held.add(code);
      if(code==='Space')this.container.classList.add('accelerating');
    }else if(code==='KeyC')this.action('seaCam');
    else if(code==='KeyP')this.action('seaSnap');
    else if(code==='Slash')this.open('seaHelp');
    else if(code==='Delete')this.start(this.run.free);
    else return;
    e.preventDefault();
  }
  keyup(code){
    this.held.delete(code);
    if(code==='Space')this.container.classList.remove('accelerating');
  }
  down(e){
    if(this.drag||e.button!==0)return;
    this.drag={id:e.pointerId,x:e.clientX,y:e.clientY,turn:0,throttle:1};
    if(!this.run)return;
    const stick=$('#seaStick');stick.hidden=false;
    stick.style.left=e.clientX+'px';stick.style.top=e.clientY+'px';
    stick.firstElementChild.style.transform='translate(0,0)';
  }
  move(e){
    const d=this.drag;
    if(!d||e.pointerId!==d.id)return;
    const dx=e.clientX-d.x,dy=e.clientY-d.y;
    if(!this.run){
      this.scene.yawOffset+=dx*.011;
      d.x=e.clientX;return;
    }
    const span=Math.min(116,.192*this.w.w);
    d.turn=Math.abs(dx)<6?0:clamp(dx/span,-1,1);
    d.throttle=dy>36?clamp(1-(dy-36)/39,-1,1):1;
    $('#seaStick i').style.transform='translate('+d.turn*32+'px,'+clamp(dy*.39,-22,22)+'px)';
  }
  up(e) {
    if(this.drag?.id!==e.pointerId)return;
    this.drag=null;if(this.run)$('#seaStick').hidden=true;
  }
  control() {
    const d=this.drag,h=this.held;
    const left=h.has('KeyA')||h.has('ArrowLeft'),right=h.has('KeyD')||h.has('ArrowRight');
    const gas=h.has('KeyW')||h.has('ArrowUp'),brake=h.has('KeyS')||h.has('ArrowDown');
    const turn=left||right?+right-left:d?.turn||0;
    const boost=h.has('Space')||this.boost;
    const throttle=gas||brake?+gas-brake:(d?.throttle??(boost?1:0));
    return {turn,throttle,boost};
  }
  event(id) {
    const r=this.run;
    this.scene.celebrate(id);
    if(id==='bottle') {
      this.record.bottle=true;
      this.scene.found=true;
      this.audio.cue('stamp');this.save();
      if(r.free){
        this.reading=this.log.c;this.open('seaRead');
      }else this.game.toast(icon('bottle')+' 找到瓶中信，靠岸后可以打开',2.36);
    }else if(id==='bump') {
      this.audio.cue('low');
      if(r.bumps===1)this.game.toast('按 S 或向下拖动可以倒船');
    }else if(id==='mail') {
      this.audio.cue('post');
      const cell=this.w.keys.caps['QWERTYUIOPASDFGH'[r.index%16]];
      this.w.keys.punch(cell.k);
    }else if(id==='finish'){
      this.improved=markResult(this.log,r);
      this.save();this.release();
      this.finishDelay=this.game.o.reduced?.12:1.24;
      this.audio.cue('end');
    }
  }
  paintRun(dt) {
    const r=this.run;
    if(!r)return;
    if(r.free){
      $('#foundText').textContent=this.record.bottle?'瓶中信已收好':'寻找漂流瓶';
    }else{
      $('#collected').textContent=number(r.index)+' / '+number(r.c.points.length);
      $('#clock').textContent=timeText(r.time);
    }
    $('#velocity').textContent=(r.speed*1.944).toFixed(1);
    $('.fuel i').style.transform='scaleX('+r.charge+')';
    const goal=r.free?(this.record.bottle?null:r.c.bottle):r.done?null:r.goal;
    const pointer=$('#guideArrow');
    pointer.hidden=!goal;
    if(goal){
      const diff=angle(bearing(r,goal)-this.scene.yaw);
      const side=Math.sign(Math.sin(diff));
      pointer.style.setProperty('--guide',arrowColors[r.free?0:1]);
      const target=this.scene.screen(goal,2.865);
      const visible=target.visible&&target.x>42&&target.x<this.w.w-42&&target.y>0&&target.y<this.w.h*.84;
      const up=target.visible&&Math.abs(diff)<.38;
      const minY=this.w.aspect<.956?132:Math.max(51,this.w.h*.117);
      pointer.style.left=(visible?target.x:up?this.w.w*.5:side>0?this.w.w-52:52)+'px';
      pointer.style.top=(visible?Math.max(minY,target.y):up?minY+10:this.w.h*.439)+'px';
      pointer.classList.toggle('direct',visible);
      pointer.querySelector('i').style.transform='rotate('+(visible?Math.PI:diff)+'rad)';
      pointer.querySelector('b').textContent=Math.ceil(dist(r,goal))+' m';
    }
    this.mapTime-=dt;
    if(this.mapTime<=0) {
      radar($('#radar'),r,this.record.bottle);
      this.mapTime=1/30;
    }
  }
  tick(dt) {
    const r=this.run;
    if(!r)return;
    if(this.finishDelay>0&&(this.finishDelay-=dt)<=0) {
      this.open('seaResult');return;
    }
    const control=this.control();
    if(!this.started&&(control.throttle||control.turn)){
      this.started=true;$('.sailPrompt').hidden=true;
    }
    if(this.started&&!r.done){
      r.update(dt,control);
      this.surf.update(r);
      while(r.events.length)this.event(r.events.shift());
    }
    this.paintRun(dt);
  }
}
