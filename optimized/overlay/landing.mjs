import { CELLS, ROWS } from './board.mjs';

// Horizontal cycling follows the order seen on the keyboard. Vertical jumps
// stay close to the selected column, skipping rows with no legal destination.
export function chooseLanding(origin,keys,current,code){
  if(!keys.length)return '';
  const index=keys.indexOf(current);
  const step=code==='ArrowLeft'||code==='ArrowUp'?-1:1;
  const horizontal=code==='ArrowLeft'||code==='ArrowRight';
  const at=CELLS[index===-1?origin:current];
  if(horizontal&&index!==-1)return keys[(index+step+keys.length)%keys.length];
  let best,score=Infinity;
  for(const k of keys){
    const other=CELLS[k],dx=other.x-at.x,dz=other.r-at.r;
    if(index===-1){
      const along=(horizontal?dx:dz)*step;
      const cross=horizontal?dz:dx;
      const d=(along<=0?19:0)+Math.abs(cross)*3+Math.abs(along);
      if(d<score){score=d;best=k;}
    }else{
      const d=((dz*step+4)%4||4)*10+Math.abs(dx);
      if(d<score){score=d;best=k;}
    }
  }
  if(index!==-1&&best===current)return keys[(index+step+keys.length)%keys.length];
  return best;
}

const keyOf=b=>b?.dataset.action?.slice(4);
export function selectLanding(game,code){
  if(game.world.flight||game.trip.done)return;
  const list=[...document.querySelectorAll('#choices button')];
  const at=list.includes(document.activeElement)?keyOf(document.activeElement):'';
  const k=chooseLanding(game.trip.s.at,list.map(keyOf),at,code);
  if(k)list.find(b=>keyOf(b)===k).focus({preventScroll:true});
  else game.toast(game.trip.fly?'按空格收起滑翔，再选落点':'按退格键退一步');
}

export class LandingCursor {
  constructor(){
    this.pad=document.querySelector('#choices');
    this.ring=document.querySelector('#landing');
    this.status=document.querySelector('#pickStatus');
    this.pad.addEventListener('focusout',()=>this.clear());
  }
  clear(){
    this.target=null;
    this.status.hidden=this.ring.hidden=true;
  }
  update(g){
    const b=document.activeElement;
    if(g.mode!=='play'||g.world.flight||g.photo||g.panel||g.replaying||!b.classList.contains('touchKey')){
      if(this.target)this.clear();
      return;
    }
    const k=keyOf(b),pos=CELLS[k],row=ROWS[pos.r];
    if(this.target!==b){
      this.target=b;
      this.ring.hidden=this.status.hidden=false;
      const detail=b.querySelector('small')?.textContent;
      this.status.innerHTML='<span class="moveHelp">方向键选位</span><kbd>'+k+'</kbd>'+
        (detail?'<strong>'+detail+'</strong>':'')+'<span class="returnKey">回车'+(g.trip.fly?'滑翔':'起跳')+'</span>';
    }
    const p=g.world.atScreen(k),near=g.world.atScreen(row[pos.i===0?1:pos.i-1]);
    const pitch=Math.max(17,Math.min(194,Math.hypot(p.x-near.x,p.y-near.y)));
    const left=Math.round(p.x),top=Math.round(p.y-(g.world.flat?.057:0)*pitch);
    const size=Math.round(pitch*.934),h=Math.round(pitch*(g.world.flat?.901:.811));
    const css='translate3d('+left+'px,'+top+'px,0)';
    if(this.ring.style.transform!==css)this.ring.style.transform=css;
    if(this.size!==size||this.h!==h){
      this.ring.style.width=size+'px';this.ring.style.height=h+'px';
      this.size=size;this.h=h;
    }
  }
}
