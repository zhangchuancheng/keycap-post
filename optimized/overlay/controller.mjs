import { ROUTES, CITIES } from './routes.mjs';
import { Signpost, markGuide, lightButton } from './signpost.mjs';
import { canFly, codeToKey } from './board.mjs';
import { Trip, recordTrip, restoreBook, save, loadBook, readMoves, tally, showEnding } from './trip.mjs';
import { World } from './world.mjs';
import { PaperScene } from './paper-scene.mjs';
import { AudioPost } from './sound.mjs';
import { Jam, jamGuide, radioLibrary } from './jam.mjs';
import { Finale } from './finale.mjs';
import { Workshop } from './workshop.mjs';
import { specialPause, specialResult } from './drawing.mjs';
import { noteTrial } from './scrapbook.mjs';
import { Boats } from './boats.mjs';
import { arcade } from './views.mjs';
import { LandingCursor, selectLanding } from './landing.mjs';
import { scenery } from './scenery.mjs';
import { visitCard, say, recordVisit, gatheringCard } from './visit.mjs';
import { groupPrint } from './group-card.mjs';
import { sixCaps, originalLine, previewLine, writingDesk, recipes, keyLine, lineError } from './greeting.mjs';
import { RESIDENTS } from './residents.mjs';
import { Darkroom } from './darkroom.mjs';
import { pan, lensScale } from './camera-book.mjs';
import { EchoDesk } from './echo.mjs';
import { validVoice } from './key-voices.mjs';
import { clamp } from './kit.mjs';
import { $, renderTitle, topbar, setupHud, updateHud, denied, keyTip, atlas, results, pauseView, settings, guideText, pill } from './views.mjs';
import { icon, btn } from './icons.mjs';

function download(data,filename) {
  const a=document.createElement('a');
  const url=URL.createObjectURL(data);
  a.download=filename;
  a.href=url;
  a.click();
  setTimeout(()=>URL.revokeObjectURL(url),30000);
}
export class Game {
  constructor() {
    this.book=loadBook(); this.o=this.book.options;
    this.storage=save(this.book);
    this.view=$('#view'); this.dialog=$('#float');
    this.cursor=new LandingCursor();
    this.marker=$('#airmail');this.guide=null;
    this.quiet=0;
    this.world=this.createWorld();
    this.audio=new AudioPost(this.o);
    this.panel='';this.origin='';this.queue=[];this.pointers=new Map();this.press=new Set();
    this.helpBack='';this.zoom=null;this.message='';this.atlasIndex=0;
    this.greeting=originalLine;
    this.home();
    this.bind();
    this.last=performance.now();this.nextFrame=0;
    if(!this.storage)this.toast('无法自动保存，请在设置里导出进度',5.4);
  }
  createWorld(){
    if(this.o.quality!=='paper'){
      try{
        const gl=this.view.getContext('webgl2',{alpha:false,antialias:true,powerPreference:'high-performance'});
        if(gl){
          this.graphicsUnavailable=false;
          return new World(this.view,this.o,gl);
        }
      } catch {
        // A canvas cannot be rebound to 2D after it obtained a WebGL context.
        this.newCanvas();
      }
      this.graphicsUnavailable=true;
    }
    return new PaperScene(this.view,this.o);
  }
  newCanvas(){
    const next=this.view.cloneNode(false);
    this.view.replaceWith(next);this.view=next;
  }
  changeRenderer(lost=false){
    const old=this.world;
    this.newCanvas();
    if(lost)this.graphicsUnavailable=true;
    const w=this.world=lost?new PaperScene(this.view,this.o):this.createWorld();
    this.bindCanvas();
    w.t=old.t;w.orbit=old.orbit;
    if(this.lab)this.lab.world=w;
    if(this.echo){
      this.echo.stage();
    }else if(this.jam){
      this.jam.world=w;this.jam.stage();
    }else if(this.desk){
      this.desk.scene=w.makeDesk(this.desk.i,this.desk.pose);
    }else if(this.boats){
      const boats=this.boats;
      boats.w=w;boats.release();
      w.setStage(old.b,old.s,'home');
      boats.scene=w.makeCoast(boats.course);
      boats.scene.choose(boats.log.ship);boats.scene.display(boats.run,boats.log,boats.record.bottle);
    }else{
      w.setStage(old.b,old.s,this.mode==='tour'?'home':old.mode);
      if(this.mode==='tour')w.mode='photo';
      w.flight=old.flight;w.sailing=old.sailing;w.menu=old.menu;
      w.visit=old.visit;
      if(this.trip?.fly||old.keys.focus)w.sync(w.s,this.trip?.fly,old.keys.focus);
    }
    this.lastSurface=null;
    old.dispose();
    if(!lost)old.renderer?.forceContextLoss();
    if(this.room)this.room.mount();
    w.update(0);
    if(lost&&!this.panel)this.toast('图形加速中断，已切换到插画模式',3.4);
  }
  persist() {
    const ok=save(this.book);
    if(!ok&&this.storage)this.toast('无法自动保存，请在设置里导出进度',5.4);
    this.storage=ok;
  }
  showBar(){
    $('#app').classList.toggle('still',this.o.reduced);
    $('.tools').innerHTML=topbar(this.photo?'photo':this.mode,this.o);
  }
  showScreen() {
    $('#hud').inert=false;
    $('#sailTools').hidden=this.mode!=='voyage';
    $('#jam').hidden=this.mode!=='jam';
    $('#echo').hidden=this.mode!=='echo';
    $('#desk').hidden=this.mode!=='desk';
    $('#visit').hidden=this.mode!=='visit';
    $('#workshop').hidden=this.mode!=='design';
    $('#boats').hidden=this.mode!=='sea';
    $('.tools').hidden=['voyage','jam','sea','desk','design','visit','echo'].includes(this.mode);
    $('#title').hidden=this.mode!=='home'||!!this.photo;
    $('#hud').hidden=this.mode!=='play'||!!this.photo||!!this.replaying;
    $('#photoTools').hidden=!this.photo&&!this.replaying;
    this.showBar();
  }
  releaseAll() {
    $('#keyTip').hidden=true;
    this.world.keys?.release();
    this.world.spaceDown=false;
    this.press.clear();
    this.pointers.clear();
    this.queue=[];
  }
  home() {
    if(this.room)this.leavePhoto(false);
    $('#visit').replaceChildren();
    this.hidePanel();this.clearToast();this.releaseAll();
    this.view.style.cursor='default';
    if(this.desk){this.desk.dispose();this.desk=null;}
    if(this.lab){this.lab.dispose();this.lab=null;}
    this.side=null;
    if(this.jam){this.jam.dispose();this.jam=null;}
    if(this.echo){this.echo.dispose();this.echo=null;}
    if(this.boats){this.boats.dispose();this.boats=null;}
    this.guide=null;this.marker.hidden=true;
    this.mode='home';this.photo=false;this.replaying=false;this.resultsDelay=0;
    this.trip=new Trip(ROUTES[this.o.scenery*3]);
    this.world.setStage(this.trip.b,this.trip.s,'home');
    this.audio.arrive(this.o.scenery);
    renderTitle(this.book);
    this.showScreen();
    this.world.update(0);
  }
  toggleLights() {
    if(this.mode!=='home'||this.panel||this.photo)return;
    const focused=document.activeElement?.dataset.action==='lanterns';
    this.o.lanterns=!this.o.lanterns;
    this.home();
    this.persist();
    if(focused)$('[data-action="lanterns"]').focus({preventScroll:true});
  }
  setScenery(index) {
    if(this.mode!=='home'||!Number.isInteger(index)||!CITIES[index])return;
    this.o.scenery=index;
    this.home();
    this.audio.cue('hint');
    this.persist();
    this.toast(CITIES[index].name+' · '+CITIES[index].ferry);
  }
  visit(i=this.o.scenery,line=0) {
    const changing=this.mode==='visit';
    if(!changing&&this.mode!=='home')return;
    this.hidePanel();this.clearToast();this.releaseAll();
    this.mode='visit';
    this.trip=new Trip(ROUTES[i*3]);
    this.world.setStage(this.trip.b,this.trip.s,'home');
    this.world.visit={i,enter:changing||this.o.reduced?1:0,pulse:1,line};
    this.audio.arrive(i);
    this.audio.greet(i,line);
    $('#visit').innerHTML=visitCard(i);
    this.showScreen();
    say(i,line);
    this.view.style.cursor='pointer';
    this.world.update(0);
  }
  gather(i=this.o.scenery){
    const w=this.world,v=w.visit;
    const origin=v?.group?v.origin:v?{i:v.i,line:v.line}:null;
    this.clearToast();this.releaseAll();
    this.mode='visit';
    this.trip=new Trip(ROUTES[i*3]);
    w.setStage({...this.trip.b,walls:'',greeting:sixCaps(this.greeting)},this.trip.s,'home');
    w.visit={i,enter:1,pulse:0,line:0,group:true,pose:v?.pose||0,origin};
    $('#visit').innerHTML=gatheringCard(i,this.book);
    this.showScreen();
    this.audio.arrive(i);
    this.audio.cue('open');
    this.view.style.cursor='pointer';
    w.update(0);
  }
  speak(action) {
    const v=this.world.visit;
    if(!v)return;
    if(action==='visitGroup'){
      if(!v.group)return this.gather(v.i);
      return v.origin?this.visit(v.origin.i,v.origin.line):this.home();
    }
    if(v.group){
      if(action==='visitPrev'||action==='visitNext')return this.gather((v.i+(action==='visitNext'?1:7))%8);
      v.pose=(v.pose+1)%3;
      this.audio.cue('hint');
      this.world.update(0);
      return;
    }
    if(action==='visitPrev')return this.visit((v.i+7)%8);
    if(action==='visitNext'||v.line===RESIDENTS[v.i].speech.length-1)return this.visit((v.i+1)%8);
    v.pulse=1;
    say(v.i,++v.line);
    this.audio.greet(v.i,v.line);
    if(v.line===RESIDENTS[v.i].speech.length-1){
      recordVisit(this.book,v.i);
      this.persist();
      if(v.i===7)for(const k of ['F','J'])this.world.keys.punch(k);
    }
  }
  startDesk() {
    this.hidePanel();this.clearToast();this.releaseAll();
    this.mode='desk';this.resultsDelay=0;this.photo=false;this.showScreen();
    this.desk=new Finale(this,download);
    if(this.o.reduced)this.desk.finish();
  }
  startEcho(){
    this.hidePanel();this.clearToast();this.releaseAll();
    this.mode='echo';this.showScreen();
    this.echo=new EchoDesk(this);
  }
  startJam() {
    this.hidePanel();this.clearToast();this.releaseAll();
    this.mode='jam';
    this.showScreen();
    this.jam=new Jam(this,download);
  }
  startSea(){
    this.hidePanel();this.clearToast();this.releaseAll();
    this.mode='sea';this.showScreen();
    this.boats=new Boats(this);
    this.view.style.cursor='grab';
  }
  go(id=0,resume=false,watch='',side=null) {
    if(this.room)this.leavePhoto(false);
    this.hidePanel();this.clearToast();this.releaseAll();
    this.guide=null;this.marker.hidden=true;
    this.mode='play';this.photo=false;this.resultsDelay=0;this.message='';
    this.replaying=watch?{path:readMoves(watch),index:0,delay:.59}:null;
    this.side=side;
    this.trip=side?new Trip(side.b,resume?side.record.position:''):
      new Trip(ROUTES[id],resume&&this.book.last===id?this.book.position:'');
    const {b,s}=this.trip;
    this.atlasIndex=b.c;
    this.world.setStage(b,s);
    if (this.audio.city!==b.c) this.audio.arrive(b.c);
    if(!watch) {
      if(side)noteTrial(side.record,this.trip);
      else {this.book.last=b.id; this.book.position=this.trip.path;}
      this.persist();
    }
    setupHud(this.trip,side);
    updateHud(this.trip);
    this.showScreen();
    if(this.replaying) {
      $('.tools').innerHTML='';
      $('#photoTools').innerHTML='<div class="photoControls"><span>投递回放&emsp;<b id="playIndex"></b></span>'+pill('closeReplay','cross','结束回放')+'</div>';
      $('#playIndex').textContent='0 / '+this.replaying.path.length;
    }
    this.audio.cue('start');
  }
  goNext() {
    if(this.side)return this.lab.returnFromTrip();
    const {b}=this.trip;
    if(showEnding(this.book,b))return this.startDesk();
    if (b.id===ROUTES.length-1) {
      this.atlasIndex=ROUTES.find(z=>!this.book.records[z.id])?.c??7;
      this.openPanel('atlas');
    } else if(b.i===2&&!this.o.reduced) this.voyage(b);
    else this.go(b.id+1);
  }
  voyage(b) {
    this.hidePanel();this.releaseAll();this.clearToast();
    this.mode=this.world.mode='voyage';
    this.world.sailing={fraction:0,x:0,z:0,next:b.id+1};
    this.showScreen();
    const a=CITIES[b.c], dest=CITIES[b.c+1];
    $('#sailTools').innerHTML=`
      <div class="journey"><div class="voyageNames"><b>${a.name}</b>${icon('glide')}<b>${dest.name}</b></div>
      <div class="shipLine"><div class="crossing"></div></div><span>${a.ferry}&emsp;正在摆渡</span></div>
      ${btn('skip','next','跳过','pill skip','跳过 · Enter')}`;
    this.audio.cue('fly');
  }
  toast(html,seconds=1.75) {
    if (this.panel) return;
    this.toastTime=seconds;
    const t=$('#toast');t.innerHTML=html;t.hidden=false;
  }
  clearToast() {this.toastTime=0;$('#toast').hidden=true;}
  refreshHud(){
    if(this.mode==='play'&&!this.replaying){
      updateHud(this.trip,this.message,this.world.keys.focus);
      lightButton($('.playTools .hint'),this.guide);
    }
  }
  prepareGuide(){
    const {trip,world,guide}=this,step=guide.step;
    if(!step){
      this.guide=null;
      this.marker.hidden=true;
      this.message='这里走不通了。退一步，再试试提示';
      world.sync(trip.s,trip.fly);
      return;
    }
    trip.fly=step.fly;
    world.sync(trip.s,step.fly,step.k);
    this.message=guide.prompt(trip);
  }
  askHint() {
    const {trip,world}=this;
    if(world.flight||trip.done)return;
    if(this.guide?.follow){
      this.guide.restore(trip);
      this.guide=null;
      this.marker.hidden=true;
      this.message='';
      world.sync(trip.s,trip.fly);
      this.audio.cue('close');
    }else{
      if(this.guide)this.guide.follow=true;
      else this.guide=new Signpost(trip);
      this.prepareGuide();
      this.audio.cue(this.guide?'hint':'low');
      if(this.guide?.follow)this.toast('跟着纸飞机走，再按一次停止引路',1.5);
    }
    this.refreshHud();
  }
  toggleGlide(){
    const trip=this.trip;
    if(!canFly(trip.b,trip.s)||trip.done)return;
    if(this.world.flight){
      if(this.queue.length<24)this.queue.push('glide');
      return;
    }
    this.guide=null;this.marker.hidden=true;
    trip.fly=!trip.fly;
    this.world.sync(trip.s,trip.fly);
    this.message='';
    this.refreshHud();
    this.audio.cue(trip.fly?'fly':'close');
  }
  spaceKey(){
    this.world.spaceDown=true;
    this.world.keys.light.push(-.51,2.51,1.66,2);
    if(this.jam)return this.jam.togglePlay();
    if(this.mode==='home'){this.go(this.book.last,true);return;}
    if(canFly(this.trip.b,this.trip.s))this.toggleGlide();
    else {
      this.world.cheer=1;this.audio.cue('hint');
    }
  }
  special(k) {
    if(this.mode==='done')return;
    if(this.jam){
      if(k==='radio')return this.act('sound');
      if(k==='space')return this.spaceKey();
      if(k==='stamp')return this.act('jl');
      return;
    }
    if(k==='radio'&&this.mode==='home')return this.startJam();
    if(k==='ferry'&&this.mode==='home')return this.startSea();
    if(k==='neighbor'&&this.mode==='home')return this.visit();
    if(k==='bird') {
      this.world.cheer=1;
      this.world.keys.punch('F');
      this.audio.cue('fly');
    }
    if(k==='space')this.spaceKey();
    if(k==='stamp'||k==='ferry')this.act('atlas');
    if(k==='radio')this.act('sound');
  }
  step(k,pressed=false) {
    if(this.panel||this.photo||this.replaying||this.mode==='done'||this.mode==='voyage') return;
    if(this.jam)return this.jam.strike(k,pressed);
    if (pressed) this.world.keys.down(k);
    this.world.keys.punch(k);
    this.audio.tap(k);
    if(this.mode==='home')return;
    if (this.world.flight) {
      if(this.queue.length<24) this.queue.push(k);
      return;
    }
    this.submit(k);
  }
  submit(k,fly=this.trip.fly) {
    $('#keyTip').hidden=true;
    const m=this.trip.try(k,fly);
    if(m.fail){
      this.queue=[];
      if(this.guide?.follow&&!this.world.keys.focus){
        this.prepareGuide();
        this.refreshHud();
      }
      this.toast(denied[m.fail]||'这个键暂时不能跳');
      this.audio.cue('low');
      return;
    }
    this.clearToast();
    this.message='';
    this.world.keys.focus='';this.marker.hidden=true;
    this.world.jump(m,()=>this.commit(m));
  }
  commit(m) {
    const trip=this.trip, old=trip.s;
    trip.accept(m);
    if(!trip.done&&this.guide?.follow){
      this.guide.advance(trip,m);
      if(!this.queue.length)this.prepareGuide();
      else this.world.sync(trip.s);
    }else{
      this.guide=null;
      this.world.sync(trip.s);
    }
    const {b,s}=trip;
    if(!this.replaying) {
      if(this.side)noteTrial(this.side.record,trip);
      else if (trip.done) recordTrip(this.book,trip);
      else {this.book.position=trip.path;this.book.last=b.id;}
      this.persist();
      this.refreshHud();
    }
    if (trip.done) {
      this.queue=[];
      $('#hud').inert=true;
      $('.tools').hidden=true;
      this.audio.cue('end');
      this.world.mode=this.mode='done';
      this.resultsDelay=this.o.reduced?.09:.72;
    } else {
      if(s.stamp&&!old.stamp){
        this.audio.cue('stamp');
        if(!this.replaying)this.toast(icon('ticket')+' 拿到邮票',1.15);
      } else if (s.next>old.next) this.audio.cue('post');
      else if(s.on!==old.on) this.audio.cue('switch');
      else this.audio.chime(m.k,undefined,.081,.375);
      while(this.queue[0]==='glide') {
        this.queue.shift();
        this.toggleGlide();
      }
      if(this.queue.length)this.submit(this.queue.shift());
    }
  }
  undo() {
    this.clearToast();this.releaseAll();
    const flight=this.world.flight;
    this.world.flight=null;
    if(!flight&&!this.trip.undo())return;
    this.trip.fly=false;
    this.message='';
    if(this.guide?.follow){
      this.guide.resume(this.trip);
      this.prepareGuide();
    }else{
      this.guide=null;this.marker.hidden=true;
      this.world.sync(this.trip.s);
    }
    if(this.side)noteTrial(this.side.record,this.trip);
    else this.book.position=this.trip.path;
    this.refreshHud();
    this.persist();this.audio.cue('undo');
  }
  present(html,focus='') {
    this.dialog.innerHTML=html;
    const article=this.dialog.querySelector('.panel');
    article.tabIndex=-1;
    this.dialog.scrollTop=0;
    if(!this.dialog.open)this.dialog.showModal();
    const selected=focus?this.dialog.querySelector('[data-action="'+focus+'"]'):null;
    (selected||article).focus({preventScroll:true});
    this.dialog.scrollTop=0;
  }
  openPanel(name,focus='') {
    if(!this.panel) this.origin=this.mode;
    if(name==='help')this.helpBack=this.panel;
    if(name==='settings'&&(!this.panel||this.panel==='pause'))this.settingsBack=this.panel;
    this.clearToast();this.releaseAll();
    this.panel=name;
    this.world.keys.hoverOn('');
    const {trip,book}=this;
    if(name==='greeting'){
      this.present(writingDesk());
      previewLine(this.greeting);
    }
    if(name==='lastLetter')this.present(this.desk.panel());
    if(name.startsWith('lab'))this.lab.panel(name,focus);
    if(name==='arcade')this.present(arcade(),focus);
    if(name==='scenery')this.present(scenery(this.o.scenery,this.world.flat,book),focus);
    if(name.startsWith('sea'))this.boats.panel(name,focus);
    if(name==='jamHelp')this.present(jamGuide());
    if(name==='library')this.present(radioLibrary(this.jam.song,this.book,this.jam.byRoute),focus);
    if(name==='atlas')this.present(atlas(book,this.atlasIndex),focus);
    if(name==='settings')this.present(settings(this.o,this.storage,this.graphicsUnavailable),focus);
    if(name==='pause')this.present(this.side?specialPause(trip,this.side):pauseView(trip),focus);
    if(name==='result')this.present(this.side?specialResult(trip,this.side):results(trip,book));
    if(name==='letter') {
      const record=book.records[this.letter];
      this.present(results(new Trip(ROUTES[this.letter],record.stamp||record.best),book,true));
    }
    if(name==='help')this.present(guideText(trip.b),focus);
    if(name==='import') this.present(`<article class="panel paper optionsPanel"><h2 id="titleBar">换一本航线册？</h2>
      <p>将用这份存档替换当前进度。导入的航线册已经完成 ${tally(this.incoming).routes} 条邮路。</p>
      <div class="actions">${pill('close','cross','取消')}${btn('applyBook','check','确认导入','primary')}</div></article>`);
    if(name==='importError') this.present(`<article class="panel paper optionsPanel"><h2 id="titleBar">文件无法读取</h2>
      <p>请选择从《键帽邮局》导出的完整 JSON 存档。当前进度已保留。</p>
      <div class="actions">${pill('close','prev','返回设置')}</div></article>`);
  }
  hidePanel() {
    if (this.dialog.open) this.dialog.close();
    this.dialog.replaceChildren();
    this.panel='';
    if (document.activeElement instanceof HTMLButtonElement) document.activeElement.blur();
  }
  back() {
    if(this.panel==='greeting')return this.hidePanel();
    if(this.echo)return this.echo.back();
    if(this.mode==='visit')return this.world.visit?.group?this.speak('visitGroup'):this.home();
    if(this.lab&&(this.panel.startsWith('lab')||this.panel==='result'||!this.panel&&this.mode==='design'))return this.lab.back();
    if(this.desk)return this.desk.back();
    if(this.boats)return this.boats.back();
    if (this.panel==='letter') return this.openPanel('atlas','letter-'+this.letter);
    if (this.panel==='result') return this.openPanel('atlas');
    if (this.panel==='help'&&this.helpBack) {
      const target=this.helpBack;
      this.helpBack='';return this.openPanel(target,'help');
    }
    if (this.panel==='settings'&&this.settingsBack) return this.openPanel(this.settingsBack,'settings');
    if(this.panel==='import'||this.panel==='importError')return this.openPanel('settings','import');
    if(this.panel) {
      if (this.mode==='done')return this.openPanel('result');
      this.hidePanel();return;
    }
    if (this.photo) return this.leavePhoto();
    if (this.replaying) return this.endReplay();
    if(this.jam)return this.home();
    if(this.mode==='play')this.openPanel('pause');
  }
  endReplay() {
    const id=this.trip.b.id;
    this.home();
    this.atlasIndex=ROUTES[id].c;
    this.letter=id;
    this.openPanel('letter');
  }
  stageScenery(i){
    this.trip=new Trip(ROUTES[i*3]);
    this.world.setStage(this.trip.b,this.trip.s,'home');
    this.world.mode='photo';
    this.world.menu=0;
    if(this.audio.city!==i)this.audio.arrive(i);
  }
  startPhoto(tour=false) {
    if(this.world.flight||!['home','play'].includes(this.mode)||this.replaying||this.photo)return;
    if(this.mode==='home') {
      this.hidePanel();this.mode='tour';
      this.stageScenery(this.o.scenery);
    }
    this.clearToast();this.releaseAll();
    this.photo=true;this.world.mode='photo';this.world.menu=0;
    this.world.keys.hoverOn('');
    this.showScreen();
    this.room=new Darkroom(this,download);
    if(tour&&this.mode==='tour')this.room.act('camTour');
  }
  leavePhoto(restore=true){
    this.photo=false;this.releaseAll();
    this.room?.dispose();this.room=null;
    if(restore&&this.mode==='tour')return this.home();
    this.world.mode=this.mode;
    this.showScreen();
  }
  snapshot() {
    if(this.room)return this.room.shoot();
    const w=this.world;
    if(w.visit?.group)return this.printFriends();
    if(this.boats)w.update(0);else w.draw();
    this.view.toBlob(data=>{
      if(data) {
        download(data,'键帽邮局-'+CITIES[this.boats?.log.c??this.trip.b.c].name+'-'+Date.now()+'.png');
        this.toast('照片已生成');
      } else this.toast('照片保存失败，请重试');
    },'image/png');
  }
  async printFriends(){
    const name=CITIES[this.world.city].name;
    try{
      const image=await groupPrint(this.world,this.book);
      download(image,'八岛合影-'+name+'-'+Date.now()+'.png');
      if(this.world.visit?.group)this.toast('合影已生成');
    }catch{
      this.toast('合影保存失败，请重试');
    }
  }
  setQuality(value) {
    this.o.quality=value;
    if((value==='paper')!==!!this.world.flat){
      this.changeRenderer();
      this.persist();
      if(this.panel==='settings')this.openPanel('settings');
      return;
    }
    if(this.world.flat){this.persist();return;}
    const w=this.world,flight=w.flight;
    w.renderer.shadowMap.enabled=value!=='low';
    w.resize();w.city=-1;
    w.setStage(this.trip.b,this.trip.s,this.mode);
    if(this.trip.fly||this.guide?.step)w.sync(this.trip.s,this.trip.fly,this.guide?.step?.k||'');
    w.flight=flight;
    w.update(0);this.persist();
  }
  act(action) {
    this.audio.unlock();
    const [op,arg]=action.split('-');
    if(op==='maker'||op==='daily'){
      this.lab=new Workshop(this,download);
      return op==='maker'?this.lab.draw():this.lab.calendar();
    }
    if(this.lab&&op.startsWith('lab'))return this.lab.action(op,arg);
    if(op==='desk')return this.startDesk();
    if(this.desk&&op.startsWith('desk'))return this.desk.action(op);
    if(op==='sea')return this.startSea();
    if(this.boats&&op.startsWith('sea'))return this.boats.action(op,arg);
    if(op==='arcade')return this.openPanel('arcade');
    if(op==='echo')return this.startEcho();
    if(this.echo&&op.startsWith('echo'))return this.echo.action(op);
    if(op==='lanterns')return this.toggleLights();
    if(op==='scenery'&&this.mode==='home')return this.openPanel('scenery');
    if(op==='visit')return this.visit();
    if(op==='inscribe'&&this.world.visit?.group)return this.openPanel('greeting');
    if(op==='recipe'&&this.panel==='greeting')return previewLine(recipes[Number(arg)]);
    if(op==='setLine'&&this.panel==='greeting'){
      const raw=$('#capWords').value;
      if(lineError(raw))return;
      this.greeting=keyLine(raw);
      this.hidePanel();
      const w=this.world;
      w.b.greeting=sixCaps(this.greeting);
      w.keys.refresh();w.update(0);
      this.audio.cue('post');
      return;
    }
    if(op.startsWith('visit')&&this.mode==='visit')return this.speak(op);
    if(op==='cover'&&this.mode==='home')return this.setScenery(Number(arg));
    if(op==='jam')return this.startJam();
    if(this.jam&&op.startsWith('j'))return this.jam.action(op,arg);
    if(op==='hop'&&!this.world.flight)return this.step(arg);
    if(op==='skip'&&this.world.sailing)return this.go(this.world.sailing.next);
    if(op==='start')return this.go(this.book.last,true);
    if(op==='home')return this.home();
    if(op==='restart')return this.side?this.go(0,false,'',this.side):this.go(this.panel==='letter'?this.letter:this.trip.b.id);
    if(op==='next')return this.goNext();
    if(op==='close')return this.back();
    if(op==='hint')return this.askHint();
    if(op==='undo')return this.undo();
    if(op==='glide')return this.toggleGlide();
    if(op==='photo')return this.startPhoto();
    if(op==='tour'&&this.mode==='home')return this.startPhoto(true);
    if(op==='snap')return this.snapshot();
    if(this.room&&(op.startsWith('cam')||op==='resetPhoto'))return this.room.act(op);
    if(op==='sound'||op==='toggle'){
      const key=op==='sound'?'sound':arg;
      this.o[key]=!this.o[key];
      this.audio.unlock();this.audio.apply();this.persist();
      this.showBar();
      if(this.jam){this.jam.label();this.jam.status();}
      if(this.echo)this.echo.soundIcon();
      if(this.boats)this.boats.refreshSound();
      if(this.desk)this.desk.render();
      if(this.panel==='settings')this.openPanel('settings',action);
      if (this.o.sound) this.audio.cue('open');
      return;
    }
    if(op==='export') return download(new Blob([JSON.stringify(this.book,null,2)],{type:'application/json'}),'键帽邮局-存档.json');
    if(op==='import')return $('#importFile').click();
    if(op==='applyBook') {
      this.book=this.incoming;this.incoming=null;
      this.o=this.book.options;
      this.world.options=this.audio.options=this.o;
      this.audio.apply();this.home();this.setQuality(this.o.quality);this.toast('已换上新航线册');
      return;
    }
    if(op==='replay') {
      const rec=this.book.records[this.letter];
      return this.go(this.letter,false,rec.stamp||rec.best);
    }
    if(op==='closeReplay')return this.endReplay();
    if(op==='route')return this.go(Number(arg),true);
    if(op==='city') {
      this.atlasIndex=Number(arg);this.audio.cue('hint');return this.openPanel('atlas',action);
    }
    if(op==='letter'){
      this.letter=Number(arg);this.audio.cue('open');return this.openPanel('letter');
    }
    if(op==='backAtlas')return this.openPanel('atlas','letter-'+this.letter);
    if(op==='atlas'&&this.side)return this.openPanel('pause');
    if(op==='atlas') this.atlasIndex=this.mode==='home'?ROUTES[this.book.last].c:this.trip.b.c;
    if(['atlas','pause','settings','help'].includes(op)) {
      this.audio.cue('open');this.openPanel(op);
    }
  }
  keydown(e) {
    const code=e.code;
    // Ignoring the event alone still activates a focused button through the
    // browser's native Enter action, even after a new set of keys appears.
    if(e.repeat&&(code==='Enter'||code==='NumpadEnter')&&e.target instanceof HTMLButtonElement)e.preventDefault();
    if (e.ctrlKey||e.metaKey||e.altKey||e.repeat) return;
    if(this.panel==='greeting'&&(e.isComposing||e.keyCode===229))return;
    if (this.mode==='voyage') {
      if(['Enter','NumpadEnter','Space','Escape'].includes(code)){
        e.preventDefault();this.act('skip');
      }
      return;
    }
    if (code==='Escape') {
      if(this.dialog.open)return;
      e.preventDefault();this.back();return;
    }
    const enter=code==='Enter'||code==='NumpadEnter';
    if (this.panel) {
      if(this.panel==='greeting'&&enter&&e.target.id==='capWords'){
        e.preventDefault();return this.act('setLine');
      }
      if(this.panel==='labWeek'){
        if(enter&&e.target.tagName==='ARTICLE'){e.preventDefault();return this.act('labBegin');}
        if(['ArrowLeft','ArrowRight'].includes(code)){
          e.preventDefault();return this.act('labDay-'+(this.lab.choice+(code==='ArrowLeft'?6:1))%7);
        }
      }
      if(enter&&this.panel==='seaResult'&&e.target.tagName==='ARTICLE') {
        e.preventDefault();return this.act('seaNext');
      }
      if (this.panel==='atlas'&&(code==='ArrowLeft'||code==='ArrowRight')) {
        e.preventDefault();this.act('city-'+((this.atlasIndex+(code==='ArrowLeft'?7:1))%8));
      }
      if (enter&&e.target.tagName==='ARTICLE'&&this.panel==='result') {
        e.preventDefault();this.act('next');
      }
      return;
    }
    if (this.replaying)return;
    if(this.mode==='play'&&!this.photo&&['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(code)){
      e.preventDefault();
      return selectLanding(this,code);
    }
    if((enter||code==='Space')&&e.target instanceof HTMLButtonElement){
      if(code!=='Space'||!e.target.classList.contains('touchKey')||!canFly(this.trip.b,this.trip.s))return;
    }
    this.audio.unlock();
    if(this.mode==='design')return this.lab.keydown(e);
    if(this.echo)return this.echo.keydown(e);
    if(this.mode==='visit'){
      if(this.world.visit?.group&&code==='KeyE'){e.preventDefault();return this.act('inscribe');}
      if(code==='KeyG'){e.preventDefault();return this.speak('visitGroup');}
      if(enter||code==='Space'){e.preventDefault();return this.speak();}
      if(code==='ArrowLeft'||code==='ArrowRight'){
        e.preventDefault();return this.speak(code==='ArrowLeft'?'visitPrev':'visitNext');
      }
      if(code==='KeyP'){e.preventDefault();return this.snapshot();}
      return;
    }
    if(this.desk)return this.desk.keydown(e);
    if(this.boats)return this.boats.keydown(e);
    if(this.jam&&this.jam.keydown(e))return;
    if(this.photo) {
      if(enter){e.preventDefault();this.snapshot();}
      else this.room.keydown(e);
      return;
    }
    if (this.mode==='done') {
      if(enter) {e.preventDefault();this.resultsDelay=0;this.openPanel('result');}
      return;
    }
    if(enter&&this.mode==='home'){e.preventDefault();this.act('start');return;}
    if(this.mode==='home'&&e.shiftKey&&code==='KeyL'){e.preventDefault();this.toggleLights();return;}
    if(this.mode==='home'&&e.shiftKey&&code==='KeyG'){e.preventDefault();this.gather();return;}
    if(this.mode==='home'&&(code==='Period'||code==='KeyM')){e.preventDefault();this.act(code==='Period'?'photo':'tour');return;}
    if(this.mode==='home'&&(code==='ArrowLeft'||code==='ArrowRight')){
      e.preventDefault();return this.setScenery((this.o.scenery+(code==='ArrowLeft'?7:1))%8);
    }
    const k=codeToKey(code);
    if(k){
      if(this.mode==='play'&&e.target instanceof HTMLButtonElement&&e.target.classList.contains('touchKey'))e.target.blur();
      e.preventDefault();this.press.add(code);this.step(k,true);return;
    }
    if(code==='Space'){
      e.preventDefault();this.spaceKey();return;
    }
    if(code==='Comma'&&!this.jam){e.preventDefault();this.act('atlas');return;}
    if(this.mode!=='play')return;
    const action={Backspace:'undo',Delete:'restart',Slash:'hint',Period:'photo'}[code];
    if(action){e.preventDefault();this.act(action);}
  }
  keyup(e) {
    if(this.echo)return this.echo.keyup(e.code);
    if(this.boats)return this.boats.keyup(e.code);
    if(e.code==='Space')this.world.spaceDown=false;
    if(!this.press.delete(e.code))return;
    const k=codeToKey(e.code);
    if(k){
      this.world.keys.up(k);
      if(!this.jam)this.audio.tap(k,true);
    }
  }
  hover(k,x,y) {
    if(this.mode==='home')this.world.watch?.(x,y);
    this.view.style.cursor=k?'pointer':'default';
    this.world.keys.hoverOn(k);
    const tip=$('#keyTip');
    const content=k.length===1&&!this.world.flight&&this.mode==='play'?keyTip(this.trip,k):'';
    tip.hidden=!content;
    if(!content)return;
    if(tip.textContent!==content)tip.textContent=content;
    const side=tip.offsetWidth*.5+8;
    tip.style.left=clamp(x,side,this.world.w-side)+'px';
    tip.style.top=Math.max(tip.offsetHeight+4,y-21)+'px';
  }
  bind() {
    // The game clock still runs while the drawing surface rests. Wake even on
    // a down/up pair that completes entirely between two animation frames.
    const wake=()=>{this.quiet=0;};
    for(const event of ['keydown','keyup','click','pointerdown','pointerup','pointercancel','resize','focus','blur','visibilitychange']){
      window.addEventListener(event,wake,{capture:true,passive:true});
    }
    const vessel=$('#boats');
    vessel.addEventListener('pointerdown',e=>{
      const trigger=e.target.closest('[data-action="seaBoost"]');
      if(!trigger||!this.boats)return;
      trigger.setPointerCapture(e.pointerId);
      this.boats.boost=true;
      vessel.classList.add('accelerating');
    });
    for(const name of ['pointerup','pointercancel','lostpointercapture']){
      vessel.addEventListener(name,e=>{
        if(this.boats&&e.target.closest('[data-action="seaBoost"]')){
          this.boats.boost=false;vessel.classList.remove('accelerating');
        }
      });
    }
    document.addEventListener('click',e=>{
      const button=e.target.closest('[data-action]');
      if(button&&!button.disabled) {
        if (e.detail)button.blur();
        this.act(button.dataset.action);
      }
    });
    this.dialog.addEventListener('cancel',e=>{e.preventDefault();this.back();});
    this.dialog.addEventListener('click',e=>{if(e.target===this.dialog&&this.panel!=='result')this.back();});
    this.dialog.addEventListener('input',e=>{
      if(e.target.id==='capWords')previewLine();
      if(e.target.id==='volume'){
        this.o.volume=+e.target.value*.01;this.audio.unlock();this.audio.apply();this.persist();
      }
    });
    this.dialog.addEventListener('change',e=>{
      if(e.target.id==='quality')this.setQuality(e.target.value);
      if(e.target.id==='keyVoice'&&validVoice(Number(e.target.value))){
        this.o.voice=Number(e.target.value);
        this.audio.unlock();this.persist();
        this.audio.tap('F');
        this.audio.tap('F',true,undefined,(this.audio.ctx?.currentTime??0)+.109);
      }
    });
    $('#importFile').addEventListener('change',async e=>{
      const file=e.target.files[0];
      if(!file)return;
      try {
        if(file.size>524288) throw Error('Oversize');
        this.incoming=restoreBook(JSON.parse(await file.text()),true);
        this.openPanel('import');
      } catch {this.openPanel('importError');}
      e.target.value='';
    });
    this.bindCanvas();
    window.addEventListener('keydown',e=>this.keydown(e));
    window.addEventListener('keyup',e=>this.keyup(e));
    window.addEventListener('resize',()=>{this.world.resize();this.world.update(0);this.room?.edges();});
    window.addEventListener('blur',()=>{
      this.releaseAll();
      this.echo?.release();
      if(this.jam)this.jam.stop();
      if(this.boats?.run&&!this.boats.run.done&&!this.panel)this.boats.open('seaPause');
      this.audio.suppressed=true;this.audio.apply();
    });
    window.addEventListener('focus',()=>{
      this.audio.suppressed=false;this.audio.apply();
    });
    document.addEventListener('visibilitychange',()=>{
      if (document.hidden) this.releaseAll();
      this.last=performance.now();this.nextFrame=0;
    });
  }
  bindCanvas(){
    this.view.addEventListener('webglcontextlost',e=>{
      if(this.view!==e.target||this.world.flat)return;
      e.preventDefault();
      this.changeRenderer(true);
    });
    this.view.addEventListener('pointerdown',e=>{
      if (this.panel||this.replaying||this.mode==='voyage') return;
      if (e.button!==0&&!this.photo) return;
      if(this.mode==='visit')return this.speak();
      if (document.activeElement instanceof HTMLButtonElement)document.activeElement.blur();
      this.audio.unlock();
      if(this.mode==='design'){
        const k=this.world.pick(e.clientX,e.clientY);
        if(k==='space')this.lab.action('labFly');
        else this.lab.stroke(k);
        return;
      }
      if(this.boats){
        this.view.setPointerCapture(e.pointerId);this.boats.down(e);return;
      }
      if(this.desk){
        this.view.setPointerCapture(e.pointerId);this.desk.down(e);return;
      }
      const k=this.photo?'':this.world.pick(e.clientX,e.clientY);
      this.view.setPointerCapture(e.pointerId);
      this.pointers.set(e.pointerId,{x:e.clientX,y:e.clientY,k,pan:e.button!==0,travel:0});
      if(this.echo)return this.echo.strike(k);
      if (k.length===1)this.step(k,true);
      else if(k)this.special(k);
      else if(!this.photo&&!this.jam&&['home','play'].includes(this.mode)){
        if(this.world.feed?.(e.clientX,e.clientY,()=>{
          this.audio.cue('bite');this.world.cheer=.671;
        }))this.audio.cue('plop');
      }
    });
    this.view.addEventListener('pointermove',e=>{
      if(this.panel||this.replaying||this.mode==='voyage'||this.mode==='visit')return;
      if(this.desk)return this.desk.move(e);
      if(this.boats)return this.boats.move(e);
      const o=this.pointers.get(e.pointerId);
      if(this.echo&&o){
        if(this.echo.round.mode!=='free')return;
        const k=this.world.pick(e.clientX,e.clientY);
        if(o.k!==k){this.echo.lift(o.k);this.echo.strike(k);o.k=k;}
        return;
      }
      if(this.jam&&o) {
        const key=this.world.pick(e.clientX,e.clientY);
        if(o.k!==key) {
          if(o.k.length===1)this.world.keys.up(o.k);
          if(key.length===1)this.jam.strike(key);
          o.k=key;
        }
        return;
      }
      if(this.photo&&o) {
        const camera=this.world.orbit;
        const dx=e.clientX-o.x,dy=e.clientY-o.y;
        o.travel+=Math.hypot(dx,dy);
        const other=this.pointers.size>1?[...this.pointers.values()].find(p=>p!==o):null;
        if(other) {
          o.travel=other.travel=99;
          const dist=Math.max(10,Math.hypot(other.x-o.x,other.y-o.y));
          const next=Math.max(10,Math.hypot(other.x-e.clientX,other.y-e.clientY));
          camera.zoom=lensScale(camera,camera.zoom*next/dist);
        }
        if(o.travel>3)this.room.moved();
        if(o.pan||other) {
          const factor=other?.5:1;
          pan(camera,dx*factor,dy*factor,this.world.w,this.world.h);
        } else {
          camera.yaw-=dx*.007;
          camera.pitch=clamp(camera.pitch+dy*.006,.094,1.53);
        }
        o.x=e.clientX;o.y=e.clientY;
        return;
      }
      if (e.pointerType!=='mouse'||this.photo)return;
      const k=this.world.pick(e.clientX,e.clientY);
      if(this.mode==='design')this.lab.hint(k);
      this.hover(k,e.clientX,e.clientY);
    });
    for(const name of ['pointerup','pointercancel','lostpointercapture']) this.view.addEventListener(name,e=>{
      if(this.desk)return this.desk.up(e);
      if(this.boats)return this.boats.up(e);
      const o=this.pointers.get(e.pointerId);
      if(!o)return;
      this.pointers.delete(e.pointerId);
      if(this.echo)return this.echo.lift(o.k);
      if(this.room&&!o.pan&&o.travel<4&&e.type==='pointerup')this.room.tap(e.clientX,e.clientY);
      if(o.k==='space')this.world.spaceDown=false;
      if(o.k.length===1){this.world.keys.up(o.k);if(!this.jam)this.audio.tap(o.k,true);}
    });
    this.view.addEventListener('pointerleave',()=>{
      if(this.mode==='visit')return;
      if(this.mode==='design')this.lab.hint('');
      if(!this.boats&&!this.desk)this.hover('');
    });
    this.view.addEventListener('wheel',e=>{
      if(this.desk)return this.desk.zoom(e);
      if(!this.photo)return;
      e.preventDefault();
      const o=this.world.orbit;
      o.zoom=lensScale(o,o.zoom*Math.exp(-e.deltaY*.0015));
      this.room.moved();
    },{passive:false});
    this.view.addEventListener('contextmenu',e=>{if(this.photo)e.preventDefault();});
  }
  canRest(dt) {
    // Reduced motion fixes world time, but key springs, delivery callbacks,
    // the camera, effects and the on-screen marker must still finish.
    const w=this.world,keys=w.keys;
    if(!this.o.reduced||this.photo||this.replaying||this.mode!=='play'&&this.mode!=='home'||
      w.flight||w.sailing||w.land||w.cheer||this.press.size||this.pointers.size||this.queue.length||
      w.fx?.items?.length||w.items?.length||keys.light.waves?.length){
      this.quiet=0;
      return false;
    }
    if(w!==this.lastSurface||w.s!==this.lastPosition||keys.hover!==this.lastHover||
       keys.focus!==this.lastTarget||keys.fly!==this.lastFly||this.mode!==this.lastMode) {
      this.quiet=0;
      this.lastSurface=w;this.lastPosition=w.s;this.lastHover=keys.hover;
      this.lastTarget=keys.focus;this.lastFly=keys.fly;this.lastMode=this.mode;
    }
    if(this.quiet>=.612)return true;
    this.quiet+=dt;
    return false;
  }
  tick(now) {
    if(now+.42<this.nextFrame)return;
    const active=this.world.flight||this.photo||this.world.sailing||this.press.size||this.pointers.size||this.boats?.sailing;
    const rate=this.panel?30:this.o.quality==='low'?30:this.o.quality==='high'&&active?120:60;
    const interval=1000/rate;
    this.nextFrame=this.nextFrame>now-interval?this.nextFrame+interval:now+interval;
    const dt=clamp((now-this.last)*.001,0,.088);
    this.last=now;
    this.audio.tick();
    if(this.panel||document.hidden)return;
    if(this.jam)this.jam.tick(dt);
    if(this.echo)this.echo.tick(dt);
    if(this.room?.tour)this.room.tour.tick(dt);
    if(this.boats)this.boats.tick(dt);
    if(this.desk)this.desk.tick(dt);
    if(this.world.sailing) {
      const v=this.world.sailing;
      v.fraction+=dt/4.05;
      if(v.fraction>=1)return this.go(v.next);
      $('.crossing').style.transform='scaleX('+v.fraction+')';
    }
    if(this.toastTime>0&&(this.toastTime-=dt)<=0)this.clearToast();
    if(this.resultsDelay>0&&(this.resultsDelay-=dt)<=0) {
      if(this.replaying) this.endReplay();
      else this.openPanel('result');
      return;
    }
    if(this.replaying&&!this.world.flight&&!this.trip.done){
      const r=this.replaying;
      if ((r.delay-=dt)<0) {
        const step=r.path[r.index++];
        $('#playIndex').textContent=r.index+' / '+r.path.length;
        this.world.keys.punch(step.k);
        this.audio.tap(step.k);
        this.submit(step.k,step.fly);
        r.delay=.24;
      }
    }
    if(this.canRest(dt))return;
    this.world.queueLength=this.queue.length;
    this.world.update(dt);
    if(this.guide||!this.marker.hidden)markGuide(this.guide,this);
    if(this.mode==='play'||this.cursor.target)this.cursor.update(this);
  }
}
