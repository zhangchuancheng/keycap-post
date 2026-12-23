import { btn,icon } from './icons.mjs';
import { CITIES } from './routes.mjs';
import { artwork } from './finale.mjs';
import { angles,frames,poses,stocks,glass,viewOf,localDay,clearFocus } from './camera-book.mjs';
import { border,printExposure } from './postcard.mjs';
import { Tour } from './tour.mjs';

const byId=id=>document.getElementById(id);
const chip=(act,shape,hint,key)=>`<button class="adjust" data-action="${act}" title="${hint} · ${key}">${icon(shape)}<span></span></button>`;
const options={camPose:['pose',poses],camGlass:['glass',glass],camStock:['stock',stocks],camFrame:['frame',frames]};
const names={camPose:'动作',camGlass:'景深',camStock:'色调',camFrame:'相框'};
const hotkeys={ArrowLeft:'camPrev',ArrowRight:'camNext',KeyP:'camPose',KeyD:'camGlass',KeyF:'camStock',KeyB:'camFrame',KeyH:'camHide',Space:'camHold',KeyR:'resetPhoto'};

function sceneryControls() {
  return `<canvas class="dissolve" hidden aria-hidden="true"></canvas>
    <div class="islandSwitch">
      ${btn('camWest','prev','上一座岛','disc','上一座岛 · ↑')}
      <button data-action="camEast" class="isleName" title="下一座岛 · ↓"></button>
      ${btn('camEast','next','下一座岛','disc','下一座岛 · ↓')}
      ${btn('camTour','play','自动漫游','startTour','自动漫游 · M')}
    </div>
    <div class="onlyTour tourPlace"><b></b><span></span></div>
    <div class="onlyTour tourNotice">点画面停在这一刻 · Esc 返回</div>`;
}
function controls(depth,filter,free) {
  return `${free?sceneryControls():''}<canvas id="photoEdge" aria-hidden="true"></canvas>
    <div class="angleSwitch">
      ${btn('camPrev','prev','上个机位','disc','上个机位 · ←')}
      <button data-action="camNext" id="cameraName" title="下个机位 · →">全岛</button>
      ${btn('camNext','next','下个机位','disc','下个机位 · →')}
    </div>
    <div class="shutterTop">
      ${btn('camHide','screen','收起界面','disc','收起界面 · H，点画面恢复')}
      ${btn('camHold','pause','定格','disc','定格 · 空格')}
    </div>
    <span id="focusReticle" hidden aria-hidden="true"></span>
    <div class="cameraTray">
      <span class="darkroomTip"></span>
      <div class="adjustments">
        ${chip('camPose','wings','动作','P')}
        ${depth?chip('camGlass','aperture','景深','D'):''}
        ${filter?chip('camStock','droplet','色调','F'):''}
        ${chip('camFrame','stamp','相框','B')}
        <button class="adjust" data-action="resetPhoto" title="复位 · R">${icon('again')}<span>复位</span></button>
      </div>
      ${btn('snap','photo','保存照片','primary','保存照片 · Enter')}
    </div>`;
}
export class Darkroom {
  constructor(game,download){
    this.g=game;
    this.download=download;
    this.el=byId('photoTools');
    this.state={frame:0,stock:0,glass:0,pose:0,index:0,hold:false,city:game.world.city,date:localDay(),free:game.mode==='tour'};
    this.stampFor(this.state.city);
    this.mount();
    this.choose(0);
  }
  stampFor(city){
    this.stamp=null;
    this.imageReady=artwork(city).then(img=>{
      if(this.state.city!==city)return null;
      this.stamp=img;
      if(this.g.room===this)this.edges();
      return img;
    }).catch(()=>null);
  }
  switchCity(delta,render=true){
    if(!this.state.free)return;
    const i=(this.state.city+CITIES.length+delta)%CITIES.length;
    this.state.city=i;
    this.g.stageScenery(i);
    this.stampFor(i);
    this.edges();
    if(render)this.choose(this.state.index);
  }
  mount(){
    const w=this.g.world;
    if(this.tour)this.finishTour();
    const first=!w.photoFx;
    w.photoFx=this.state;
    if(first&&!this.manual)w.orbit=viewOf(this.state.index,w);
    this.depth=!!w.lens?.enabled;
    this.filter='filter' in document.createElement('canvas').getContext('2d');
    this.el.classList.add('darkroom');
    this.el.innerHTML=controls(this.depth,this.filter,this.state.free);
    this.edge=byId('photoEdge');
    this.hidden=false;
    this.toggle(false);
    this.paint();this.edges();
  }
  choose(n){
    const i=(n+angles.length)%angles.length;
    this.state.index=i;
    this.g.world.orbit=viewOf(i,this.g.world);
    byId('focusReticle').hidden=true;
    this.manual=false;
    this.paint();
    this.g.world.update(0);
  }
  reset(){
    Object.assign(this.state,{pose:0,stock:0,glass:0,hold:false,frame:0});
    this.choose(0);
    this.edges();
  }
  edges(){
    if(this.g.room&&this.g.room!==this)return;
    const el=this.edge,state=this.state,w=this.g.world;
    this.el.dataset.frame=String(state.frame);
    el.hidden=!state.frame;
    if(!state.frame)return;
    el.width=w.canvas.width;el.height=w.canvas.height;
    border(el,state,this.stamp);
  }
  toggle(value){
    this.hidden=value;
    this.el.classList.toggle('cleanPhoto',value);
    document.querySelector('.tools').hidden=value;
    this.g.view.style.cursor=value?'none':'grab';
  }
  paint(){
    const state=this.state;
    const control=action=>this.el.querySelector('[data-action="'+action+'"]');
    for(const [action,[prop,values]]of Object.entries(options)){
      const b=control(action);
      if(!b)continue;
      const v=values[state[prop]],label=Array.isArray(v)?v[0]:v;
      b.querySelector('span').textContent=label;
      b.setAttribute('aria-label',names[action]+' · '+label);
      b.setAttribute('aria-pressed',String(state[prop]!==0));
    }
    const hold=control('camHold');
    hold.innerHTML=icon(state.hold?'play':'pause');
    hold.title=(state.hold?'继续':'定格')+' · 空格';
    hold.setAttribute('aria-label',state.hold?'继续':'定格');
    hold.setAttribute('aria-pressed',String(state.hold));
    byId('cameraName').textContent=this.manual?'自由机位':angles[state.index];
    if(state.free){
      const city=CITIES[state.city];
      this.el.querySelector('.isleName').textContent=city.name;
      this.el.querySelector('.tourPlace b').textContent=city.name;
      this.el.querySelector('.tourPlace span').textContent='0'+(state.city+1)+'  /  '+city.english.toUpperCase();
    }
    this.g.view.style.filter=stocks[state.stock][1];
    this.el.querySelector('.darkroomTip').textContent='拖动旋转 · 滚轮缩放 · 右键平移'+(this.depth?' · 点按对焦':'');
  }
  moved(){
    if(this.tour)this.finishTour();
    if(!this.manual){this.manual=true;byId('cameraName').textContent='自由机位';}
    byId('focusReticle').hidden=true;
  }
  tap(x,y){
    if(this.tour)return this.finishTour();
    if(this.hidden){this.toggle(false);return;}
    if(!this.depth||!this.g.world.focusAt(x,y))return;
    const ring=byId('focusReticle');
    ring.style.left=x+'px';ring.style.top=y+'px';ring.hidden=false;
    clearTimeout(this.timeout);
    this.timeout=setTimeout(()=>{ring.hidden=true;},740);
    if(this.state.glass===2)this.state.glass=0;
    this.paint();
  }
  finishTour(){
    this.tour?.end();
    this.tour=null;
  }
  act(action){
    if(action==='camTour'&&this.state.free){
      if(this.tour)this.finishTour();
      else this.tour=new Tour(this);
      return;
    }
    if(action==='camWest'||action==='camEast')return this.switchCity(action==='camWest'?-1:1);
    if(action==='camPrev'||action==='camNext')return this.choose(this.state.index+(action==='camPrev'?-1:1));
    if(action==='camHide')return this.toggle(!this.hidden);
    if(action==='resetPhoto')return this.reset();
    if(action==='camHold')this.state.hold=!this.state.hold;
    if(action==='camGlass'&&!this.depth||action==='camStock'&&!this.filter)return;
    if(options[action]){
      const [name,values]=options[action];
      this.state[name]=(this.state[name]+1)%values.length;
      if(action==='camGlass')clearFocus(this.g.world.orbit);
      if(action==='camFrame')this.edges();
      if(action==='camPose'&&this.state.index!==1&&(!this.manual||[2,3,4].includes(this.state.index)))this.choose(1);
    }
    this.paint();
  }
  keydown(e){
    const code=e.code;
    if(this.tour) {
      e.preventDefault();
      if(['ArrowLeft','ArrowUp','ArrowRight','ArrowDown'].includes(code))return this.tour.go(0,['ArrowLeft','ArrowUp'].includes(code)?-1:1);
      this.finishTour();
      if(['KeyM','Space','KeyH'].includes(code))return;
    }
    if(this.state.free&&['KeyM','ArrowUp','ArrowDown'].includes(code)) {
      e.preventDefault();
      return this.act(code==='KeyM'?'camTour':code==='ArrowUp'?'camWest':'camEast');
    }
    const action=hotkeys[code];
    if(action){e.preventDefault();this.act(action);}
    if(/^Digit[1-6]$/.test(code)){e.preventDefault();this.choose(Number(code.slice(-1))-1);}
  }
  async shoot(){
    if(this.busy)return;
    this.busy=true;
    const save=this.el.querySelector('[data-action="snap"]');
    save.disabled=true;
    try {
      const state={...this.state};
      if(state.frame===1&&!this.stamp&&!await this.imageReady)throw Error('The stamp could not be drawn');
      if(this.g.room!==this)return;
      const file=await printExposure(this.g.world,state,this.stamp);
      this.download(file,'键帽邮局-'+CITIES[state.city].name+'-'+frames[state.frame]+'-'+Date.now()+'.png');
      if(this.g.room===this)this.g.toast('照片已生成');
    }catch(error){
      console.error('Photo export',error);
      if(this.g.room===this)this.g.toast('照片保存失败，请重试');
    }finally{
      this.busy=false;save.disabled=false;
    }
  }
  dispose(){
    clearTimeout(this.timeout);
    if(this.tour)this.finishTour();
    this.g.world.photoFx=null;
    this.g.view.style.filter='';
    this.g.view.style.cursor='default';
    this.el.classList.remove('darkroom','cleanPhoto','touring');
    delete this.el.dataset.frame;
    this.el.replaceChildren();
  }
}
