import { codeToKey, CELLS, start } from './board.mjs';
import { ROUTES,CITIES } from './routes.mjs';
import { btn,icon } from './icons.mjs';
import { VOICES,renderKey } from './key-voices.mjs';
import { EchoRound,ROUNDS,bestOnEachIsland } from './echo-round.mjs';

const q=id=>document.getElementById(id);
const board=()=>`
  <div class="echoOrigin">
    ${btn('echoBack','prev','返回','disc','返回 · Esc')}
    <b>回声试轴铺</b>
  </div>
  <div class="echoPicker">
    ${btn('echoPrev','prev','上种键音','disc','上种键音 · ←')}
    <div><strong id="echoCity"></strong><small id="echoNumber"></small></div>
    ${btn('echoNext','next','下种键音','disc','下种键音 · →')}
  </div>
  <div class="echoStatus">
    <span>${icon('trophy')}<b id="echoBest"></b></span>
    <div id="echoVolume"></div>
  </div>
  <section class="echoCabinet">
    <div class="echoRead">
      <div class="echoKey" id="echoKey">F</div>
      <div class="echoTrack">
        <div class="echoVoice"><b id="voiceLabel"></b><span id="voiceDescription"></span></div>
        <canvas id="echoTrace" width="540" height="72" aria-hidden="true"></canvas>
        <small class="echoInstruction">敲字母、数字或空格试音</small>
      </div>
    </div>
    <div class="echoSequence">
      <div class="echoHeader"><b id="echoCount"></b><span id="echoText" role="status"></span></div>
      <div id="echoCells"></div>
    </div>
    <div class="echoAction">
      ${btn('echoPin','check','设为常用','echoButton','用这个声音送信')}
      ${btn('echoFree','again','自由试音','echoButton','自由试音 · Esc')}
      ${btn('echoGo','play','跟着敲','primary','跟着敲 · Enter')}
    </div>
  </section>`;

function waveform(canvas,city,space=false) {
  const c=canvas.getContext('2d'),w=canvas.width,h=canvas.height;
  c.clearRect(0,0,w,h);
  const main=renderKey(city,false,space),back=renderKey(city,true,space);
  for(let j=0;j<72;j++){
    const down=j<40;
    const src=down?main:back;
    const start=Math.floor(src.length*(down?j/40:(j-40)/32)*.532);
    const end=Math.min(src.length,start+124);
    let m=0;
    for(let i=start;i<end;i++)m=Math.max(m,Math.abs(src[i]));
    const amp=Math.max(4,Math.pow(m*1.84,.482)*(h-8));
    c.beginPath();c.roundRect(j*w/72,(h-amp)*.5,4.277,amp,2);
    c.fillStyle=down?'#ffdb6d':'#72eddb';c.fill();
  }
}
const stageNames={show:'看亮键',input:'轮到你了',pass:'下一轮',miss:'慢放重听',win:'再玩一次',free:'跟着敲'};
export class EchoDesk {
  constructor(game){
    this.g=game;
    this.round=new EchoRound();
    this.view=q('echo');
    this.best=game.book.extras.echo??=bestOnEachIsland();
    this.view.innerHTML=board();
    this.held=new Map();
    this.voiceTimer=0;
    this.cue='';
    game.audio.paused=true;game.audio.apply();
    this.stage(game.o.scenery);
  }
  stage(city=this.city){
    this.city=city;
    const g=this.g,w=g.world,b=ROUTES[3*city];
    this.release();
    g.releaseAll();
    w.setStage(b,start(b),'jam');
    w.keys.echo=this;
    w.keys.refresh();w.keys.update(w.t,0,true);
    g.audio.arrive(city);
    this.drawWave(false);
    this.paint();
    w.update(0);
  }
  drawWave(space){
    this.space=space;
    waveform(q('echoTrace'),this.city,space);
  }
  soundIcon(){
    const sound=this.g.o.sound;
    q('echoVolume').innerHTML=btn('sound',sound?'sound':'quiet',sound?'静音':'打开声音');
  }
  paint(){
    const {city,round:r}=this,p=VOICES[city],busy=r.mode!=='free';
    this.view.classList.toggle('matching',busy);
    this.g.world.keys.refresh();
    this.view.dataset.phase=r.mode;
    q('echoCity').textContent=CITIES[city].name;
    q('echoNumber').textContent=busy?p.name+' · 记忆接力':'键音 0'+(city+1)+' / 08';
    q('voiceLabel').textContent=p.name;
    q('voiceDescription').textContent=p.hint;
    q('echoBest').textContent=this.best[city]+' / '+ROUNDS;
    this.soundIcon();
    const pin=this.view.querySelector('[data-action="echoPin"]');
    const on=this.g.o.voice===city;
    pin.setAttribute('aria-pressed',String(on));
    pin.querySelector('span').textContent=on?'已设常用':'设为常用';
    pin.title=on?'取消常用，恢复随岛切换':'用这个声音送信';
    this.view.querySelectorAll('.echoPicker button').forEach(el=>{el.hidden=busy;});
    this.updateRound();
  }
  updateRound(){
    const r=this.round;
    this.view.dataset.phase=r.mode;
    const button=this.view.querySelector('[data-action="echoGo"]');
    button.disabled=r.mode==='show';
    const caption=r.mode==='input'?'慢放重听':stageNames[r.mode];
    button.querySelector('span').textContent=caption;
    button.title=caption+' · Enter';
    if(r.mode==='free'){
      this.badge('F');
      return;
    }
    q('echoCount').textContent='第 '+r.round+' / '+ROUNDS+' 轮';
    const word={
      show:r.lamp?'记住亮起的顺序 · '+r.lamp:'记住亮起的顺序',
      input:'轮到你了，按原顺序敲',
      pass:'全对，再加一个键',
      miss:'第 '+(r.correct+1)+' 下是 '+r.target[r.correct],
      win:'十个全对，收到你的回声了',
    }[r.mode];
    q('echoText').textContent=word;
    q('echoCells').innerHTML=[...r.target].map((k,j)=>{
      const lit=r.mode==='show'&&r.lamp&&r.index-1===j;
      const hit=j<r.correct,wrong=r.mode==='miss'&&j===r.correct;
      const reveal=lit||hit||r.mode==='miss';
      const cls=lit?'cue':hit?'hit':wrong?'wrong':'';
      return '<b class="'+cls+'">'+(reveal?k:'·')+'</b>';
    }).join('');
  }
  badge(k){
    const key=q('echoKey');
    key.textContent=k==='space'?'␣':k;
    if(this.space!==(k==='space'))this.drawWave(k==='space');
    key.classList.toggle('long',k==='space');
  }
  mark(k){
    this.cue=k;
    this.g.world.keys.refresh();
  }
  voice(k,up=false){
    const g=this.g;
    g.audio.tap(k,up,this.city);
    if(!up&&this.round.mode!=='free')g.audio.chime(k,undefined,.117,.492);
  }
  strike(k,pressed=true){
    const g=this.g,w=g.world,keys=w.keys,r=this.round;
    if(!['input','free'].includes(r.mode)||k!=='space'&&!CELLS[k])return;
    if(k==='space'&&r.mode!=='free')return;
    this.voice(k);
    if(pressed)this.held.set(k,1+(this.held.get(k)||0));
    if(k==='space'){
      w.spaceDown=true;keys.light.push(-.51,2.51,1.66,2);
    }else{
      keys.punch(k,1.15);
      if(pressed)keys.down(k);
      this.mark(k);
    }
    w.rhythm=1;
    this.voiceTimer=.158;
    if(r.mode==='free'){
      this.badge(k);
      q('echoKey').classList.add('pressed');
      return;
    }
    if(!r.press(k))return;
    if(r.mode==='pass'||r.mode==='win'){
      this.best[this.city]=Math.max(this.best[this.city],r.score);
      g.persist();
      q('echoBest').textContent=this.best[this.city]+' / '+ROUNDS;
      g.audio.cue(r.mode==='win'?'end':'stamp');
      w.cheer=1;
    }else if(r.mode==='miss')g.audio.cue('low');
    this.updateRound();
  }
  lift(k){
    const count=this.held.get(k);
    if(!count)return;
    if(count>1){this.held.set(k,count-1);return;}
    this.held.delete(k);
    if(k==='space')this.g.world.spaceDown=false;
    else this.g.world.keys.up(k);
    this.voice(k,true);
  }
  release(){
    this.held.clear();this.voiceTimer=0;
    const w=this.g.world;
    w.spaceDown=false;w.keys?.release();
    this.cue='';
    if(w.keys?.echo)w.keys.refresh();
    if(q('echoKey'))q('echoKey').classList.remove('pressed');
  }
  tick(dt){
    if(this.voiceTimer>0&&(this.voiceTimer-=dt)<=0) {
      this.mark('');
      q('echoKey').classList.remove('pressed');
    }
    if(this.g.audio.suppressed)return;
    const event=this.round.tick(dt);
    if(!event)return;
    const k=event.k||'',w=this.g.world;
    if(k){
      this.voice(k);w.keys.punch(k,1.58);
      w.rhythm=1;
    }else if(this.cue)this.voice(this.cue,true);
    this.mark(k);
    this.updateRound();
  }
  play(){
    if(this.round.mode==='show')return;
    this.release();this.round.next();this.paint();
  }
  pin(){
    const g=this.g;
    g.o.voice=g.o.voice===this.city?-1:this.city;
    g.persist();this.paint();
    g.toast(g.o.voice<0?'送信时，键音随岛屿切换':'送信时使用「'+VOICES[this.city].name+'」');
  }
  back(){
    if(this.round.mode==='free')return this.g.home();
    this.release();this.round.reset();this.paint();
  }
  action(op){
    if(op==='echoBack'||op==='echoFree')return this.back();
    if(op==='echoPin')return this.pin();
    if(op==='echoGo')return this.play();
    if(this.round.mode==='free'&&['echoPrev','echoNext'].includes(op)){
      this.stage((this.city+(op==='echoPrev'?7:1))%8);
      this.strike('F',false);
      this.g.audio.tap('F',true,this.city,(this.g.audio.ctx?.currentTime??0)+.101);
    }
  }
  keydown(e){
    const k=codeToKey(e.code);
    if(k||e.code==='Space'){
      e.preventDefault();
      return this.strike(k||'space');
    }
    const op={Enter:'echoGo',NumpadEnter:'echoGo',ArrowLeft:'echoPrev',ArrowRight:'echoNext',Backspace:'echoFree'}[e.code];
    if(op){e.preventDefault();this.action(op);}
  }
  keyup(code){
    this.lift(code==='Space'?'space':codeToKey(code));
  }
  dispose(){
    this.release();this.g.world.keys.echo=null;
    this.g.audio.paused=false;this.g.audio.apply();
    this.view.removeAttribute('data-phase');
    this.view.classList.remove('matching');
    this.view.replaceChildren();
  }
}
