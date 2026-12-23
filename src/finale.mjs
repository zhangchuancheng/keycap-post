import { btn, icon } from './icons.mjs';
import { $, pill } from './views.mjs';
import { CITIES } from './routes.mjs';
import { codeToKey } from './board.mjs';
import { tally } from './trip.mjs';
import { DeskScene, deskPose, slideDesk } from './desk.mjs';
import { clamp } from './kit.mjs';
import { postage } from './stamps.mjs';




export async function artwork(i) {
  const art=postage(i,true).replace('<svg ','<svg xmlns="http://www.w3.org/2000/svg" width="360" height="288" ');
  const img=new Image();
  img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(art);
  await img.decode();
  return img;
}
function edge(c,w,h) {
  c.fillStyle='#fff9e8';
  c.fillRect(0,0,w,h);
  c.lineWidth=13;
  c.setLineDash([39,41]);
  c.strokeStyle='#e2573e';c.strokeRect(14,14,w-28,h-28);
  c.lineDashOffset=40;c.strokeStyle='#297da2';c.strokeRect(14,14,w-28,h-28);
  c.setLineDash([]);c.lineDashOffset=0;
}
function stamp(c,img,x,y,angle){
  c.save();c.translate(x,y);c.rotate(angle);
  c.fillStyle='#fffdf2';
  c.shadowColor='#153a593d';c.shadowOffsetY=6;c.shadowBlur=10;
  c.fillRect(-111,-90,222,180);
  c.shadowColor='transparent';
  c.strokeStyle='#fffdf2';
  c.lineWidth=9;c.setLineDash([9,6]);c.strokeRect(-111,-90,222,180);
  c.drawImage(img,-103,-82,206,164);
  c.restore();
}
export async function printCard(scene,book,city) {
  const canvas=document.createElement('canvas');
  const w=canvas.width=2048,h=canvas.height=1456;
  const c=canvas.getContext('2d');
  edge(c,w,h);
  scene.capture(c,64,64,1920,968);
  const images=await Promise.all(CITIES.map((_,i)=>artwork(i)));
  const a=tally(book);
  c.fillStyle='#183b57';
  c.font='65px Kuai, sans-serif';
  c.fillText('键盘上的小世界',62,1131);
  c.font='1000 28px Post, sans-serif';c.fillStyle='#da4835';
  c.fillText('K E Y C A P     P O S T',546,1128);
  c.font='800 31px Post, "Microsoft YaHei", sans-serif';c.fillStyle='#234c67';
  c.textAlign='right';
  c.fillText(CITIES[city].name+'  /  走过 '+a.routes+' 条邮路    ·    送出 '+a.letters+' 封信    ·    邮票 '+a.stamps+'    ·    奖杯 '+a.medals,w-64,1127);
  c.strokeStyle='#c1d6cf';c.lineWidth=4;c.beginPath();c.moveTo(64,1175);c.lineTo(w-64,1175);c.stroke();
  images.forEach((img,i)=>stamp(c,img,184+240*i,1294,[-.055,.034,-.026,.051,-.025,.009,-.047,.043][i]));
  return new Promise((resolve,reject)=>canvas.toBlob(b=>b?resolve(b):reject(Error('PNG export failed')),'image/png'));
}
function letter(book) {
  const stats=tally(book);
  return `<article class="panel paper lastNote">
    ${btn('close','cross','收好回信','disc close')}
    <h2 id="titleBar">给键盘前的你</h2>
    <p>那天你按了一下 F，我家的灯就亮了。</p>
    <p>起初我以为是地震，抱着邮包跑到门口，才看见你在等我出发。</p>
    <p>我们一共送了 ${stats.letters} 封信。这一封我想亲手放在你桌上。哪天你又想来玩，就敲两下。我还住在 F 和 G 之间。</p>
    <div class="signature">${icon('wings')}小邮差</div>
    <div class="actions">${btn('close','check','收好回信','primary')}</div>
  </article>`;
}

export class Finale {
  constructor(game,download) {
    this.g=game;this.download=download;this.root=$('#desk');
    this.pose=deskPose(game.o.reduced);
    this.started=false;this.drag=null;this.note=0;
    this.set(0);
    if(!game.o.reduced){
      this.root.innerHTML='<div class="bars"></div><div class="deskCaption" aria-live="polite"></div>'+btn('deskSkip','next','跳过','pill skip','跳过 · Enter');
      this.label='';
    }
  }
  set(i) {
    if(this.scene)this.scene.dispose();
    this.i=(8+i)%8;
    const g=this.g;
    this.scene=g.world.makeDesk?.(this.i,this.pose)||new DeskScene(g.world,this.i,this.pose);
    g.audio.arrive(this.i);
    if(this.started)this.render();
  }
  finish(){
    if(this.started)return;
    this.pose.time=5.42;
    this.started=true;
    this.render();
    const g=this.g;
    g.world.update(0);
    g.audio.cue('end');
    if(!g.book.ending)this.read();
  }
  read(){
    this.g.book.ending=true;this.g.persist();this.g.openPanel('lastLetter');
  }
  panel(){return letter(this.g.book);}
  render(){
    const c=CITIES[this.i],o=this.g.o;
    this.root.innerHTML=`<div class="deskTop">
      ${btn('home','home','回到首页','disc')}
      <div class="deskSwitch">${btn('deskPrev','prev','上一座岛','disc')}
        <span>${c.name}</span>${btn('deskNext','next','下一座岛','disc')}</div>
      ${btn('sound',o.sound?'sound':'quiet',o.sound?'静音':'打开声音','disc')}
      </div>
      <div class="deskBottom">
        <small>拖动转动视角 · 滚轮缩放 · 按键演奏</small>
        <div>${pill('deskRead','mail','桌边来信')}${btn('deskReset','again','复位视角','disc')}${btn('deskPrint','photo','存明信片','primary')}</div>
      </div>`;
    this.g.view.style.cursor='grab';
  }
  tick(dt){
    if(this.started)return;
    const p=this.pose;
    p.time+=dt;
    if(p.time>=5.42)return this.finish();
    const label=p.time<.48?'':p.time<2.66?'最后一封信，送到哪里呢？':p.time<5.25?'门牌号是 F，收信人是你。':'';
    if(this.label!==label){this.label=label;$('.deskCaption').textContent=label;}
    if(this.note<4&&p.time>1.16+this.note*.813){
      const k='PLAY'[this.note++];
      this.g.world.keys.punch(k);this.g.audio.chime(k,undefined,.142,1.51);
    }
  }
  async print(){
    if(this.printing)return;
    this.printing=true;
    const city=this.i;
    try {
      const blob=await printCard(this.scene,this.g.book,city);
      this.download(blob,'键帽邮局-桌边纪念-'+CITIES[city].name+'.png');
      if(this.g.desk===this)this.g.toast('明信片已生成');
    } catch {if(this.g.desk===this)this.g.toast('没能保存明信片，请再试一次');}
    finally {this.printing=false;}
  }
  action(op){
    if(op==='deskSkip')return this.finish();
    if(op==='deskRead')return this.read();
    if(op==='deskPrev'||op==='deskNext'){
      this.set(this.i+(op==='deskNext'?1:-1));this.g.audio.cue('hint');
    }
    if(op==='deskReset')Object.assign(this.pose,deskPose(true));
    if(op==='deskPrint')return this.print();
  }
  back(){
    if(this.g.panel)return this.g.hidePanel();
    if(!this.started)return this.finish();
    this.g.home();
  }
  keydown(e){
    const action={ArrowLeft:'deskPrev',ArrowRight:'deskNext',Space:'deskRead',Enter:'deskPrint',NumpadEnter:'deskPrint',Backspace:'deskReset'}[e.code];
    if(action){
      e.preventDefault();return this.action(this.started?action:'deskSkip');
    }
    const k=codeToKey(e.code);
    if(k&&this.started) {
      e.preventDefault();this.g.press.add(e.code);
      this.play(k);
    }
  }
  play(k){
    const g=this.g;
    g.world.keys.down(k);g.world.keys.punch(k);g.audio.chime(k);
    if(k==='F'||k==='G')g.world.cheer=1;
  }
  down(e){
    if(!this.started)return;
    this.drag={x:e.clientX,y:e.clientY,dx:0,id:e.pointerId};
    this.g.view.style.cursor='grabbing';
  }
  move(e){
    const d=this.drag;
    if(d?.id!==e.pointerId)return;
    const dx=e.clientX-d.x,dy=e.clientY-d.y;
    d.dx+=Math.hypot(dx,dy);
    slideDesk(this.pose,dx,dy);
    d.x=e.clientX;d.y=e.clientY;
  }
  up(e){
    const d=this.drag;
    if(d?.id!==e.pointerId)return;
    this.g.view.style.cursor='grab';this.drag=null;
    if(d.dx<6&&e.type==='pointerup'){
      const k=this.g.world.pick(e.clientX,e.clientY);
      if(k.length===1){this.play(k);this.g.world.keys.up(k);}
      else this.g.world.cheer=1;
    }
  }
  zoom(e){
    e.preventDefault();
    if(this.started)this.pose.zoom=clamp(this.pose.zoom*Math.exp(-e.deltaY*.0015),.888,3.11);
  }
  dispose(){
    this.scene.dispose();this.root.replaceChildren();
  }
}
