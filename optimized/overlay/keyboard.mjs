import * as T from 'three';
import { KeyLights } from './lights.mjs';
import { HUES } from './music.mjs';
import { stock } from './surfaces.mjs';
import { KEYS, positions, legal, obstacle, direction } from './board.mjs';
import { color, blend, canvasMap, group, TAU, keyGeometry, clamp } from './kit.mjs';

const symbols = [...KEYS, 'rim','spot','pick','glass','wind','gate','power','bolt','A1','A2','B1','B2','tide','sunken','tick','mail','hint','hover'];
const order = new Map(symbols.map((s,i)=>[s,i]));
const grid = 8;
const D = 192;
const lettering=Array.from({length:6},(_,i)=>'print'+i);
lettering.forEach((k,i)=>order.set(k,symbols.length+i));

export function keepsakeKey(b,item){
  if(!b.greeting)return null;
  const {k,r,i}=item;
  if(r===3&&i>0){
    const letter=b.greeting[i-1];
    return {letter,glyph:lettering[i-1],color:letter==='mail'?'#dd3d29':'#153b5b'};
  }
  return '4567RTYUDFGHJ'.includes(k)?{letter:''}:null;
}
export const baseY = pos => 1.27-pos.r*.089;

export function drawGlyph(ctx,key) {
  ctx.strokeStyle='#fff';ctx.fillStyle='#fff';
  ctx.lineCap='round';ctx.lineJoin='round';ctx.lineWidth=6;
  const stroke = p=>ctx.stroke(new Path2D(p));
  const fill = p=>ctx.fill(new Path2D(p));
  const dot = (x,y,r)=>{ctx.beginPath();ctx.arc(x,y,r,0,TAU);ctx.fill();};
  const ring = (x,y,r)=>{ctx.beginPath();ctx.arc(x,y,r,0,TAU);ctx.stroke();};
  const square = (l=8,w=176,r=18)=>{ctx.beginPath();ctx.roundRect(l,l,w,w,r);ctx.stroke();};
  if (key.length===1) {
    ctx.font='1000 140px Post, "Arial Black", sans-serif';
    ctx.textAlign='center';ctx.textBaseline='alphabetic';
    const m=ctx.measureText(key);
    ctx.fillText(key,96,96+(m.actualBoundingBoxAscent-m.actualBoundingBoxDescent)*.5);
    return;
  }
  switch(key) {
    case 'rim': ctx.lineWidth=5;square();break;
    case 'spot':dot(96,96,29);break;
    case 'pick':ctx.lineWidth=11;square(8,176,24);break;
    case 'glass':
      ctx.lineWidth=10;stroke('M25 10 L69 62 L35 90 L82 124 L58 181 M35 90 L8 96 M69 62 L119 40 L115 10 M82 124 L149 141 L157 180 M149 141 L183 123');
      break;
    case 'wind':
      fill('M14 82 H95 L70 52 L94 28 L163 96 L94 164 L70 140 L95 110 H14 Z');break;
    case 'gate':
      ctx.lineWidth=16;stroke('M55 87 V63 A41 41 0 0 1 137 63 V87');
      ctx.beginPath();ctx.roundRect(27,77,138,93,16);ctx.fill();
      ctx.globalCompositeOperation='destination-out';dot(96,115,15);ctx.fillRect(88,115,16,28);break;
    case 'power':
      ctx.lineWidth=20;stroke('M63 42 A63 63 0 1 0 129 42 M96 20 V80');break;
    case 'bolt':fill('M103 3 L30 112 H84 L71 189 L162 77 H110 L132 3Z');break;
    case 'A1':case 'A2':case 'B1':case 'B2':
      ctx.lineWidth=13;
      ring(96,96,74);
      if(key[0]==='A') ring(96,96,41);
      else stroke('M96 46 L146 96 L96 146 L46 96Z');
      dot(96,96,10);break;
    case 'tide': case 'sunken': {
      ctx.lineWidth=16;
      const f=key==='tide';
      for (const y of [67,122]) stroke('M37 '+(y+(f?21:-21))+' L96 '+(y+(f?-20:20))+' L155 '+(y+(f?21:-21)));
      break;
    }
    case 'tick':ctx.lineWidth=24;stroke('M27 95 L80 144 L166 48');break;
    case 'mail':
      ctx.lineWidth=12;
      ctx.beginPath();ctx.roundRect(18,42,156,108,14);ctx.stroke();stroke('M29 54 L96 104 L163 54');break;
    case 'hint':ctx.lineWidth=14;square(10,172,30);break;
    case 'hover':ctx.lineWidth=9;stroke('M9 43 V24 Q9 9 24 9 H43 M149 9 H168 Q183 9 183 24 V43 M183 149 V168 Q183 183 168 183 H149 M43 183 H24 Q9 183 9 168 V149');break;
  }
}

class Legends {
  constructor(studio,root) {
    const common=studio.shared||studio;
    const atlas=common.legendAtlas??=canvasMap(common,D*grid,D*grid, ctx=>{
      symbols.forEach((k,i)=>{
        ctx.save();
        ctx.translate((i%grid)*D,Math.floor(i/grid)*D);
        drawGlyph(ctx,k);
        ctx.restore();
      });
    });
    const capacity=36*6;
    this.atlas=atlas;
    this.g=studio.own(new T.BufferGeometry());
    this.pos=new T.BufferAttribute(new Float32Array(capacity*12),3).setUsage(T.DynamicDrawUsage);
    this.uv=new T.BufferAttribute(new Float32Array(capacity*8),2).setUsage(T.DynamicDrawUsage);
    this.tint=new T.BufferAttribute(new Float32Array(capacity*12),3).setUsage(T.DynamicDrawUsage);
    const idx=[];
    for(let i=0;i<capacity;i++) {const j=i*4;idx.push(j,j+1,j+2,j,j+2,j+3);}
    this.g.setIndex(idx);
    this.g.setAttribute('position',this.pos);this.g.setAttribute('uv',this.uv);this.g.setAttribute('color',this.tint);
    this.mat=studio.own(new T.MeshBasicMaterial({map:atlas,vertexColors:true,transparent:true,depthWrite:false,
      polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-1}));
    this.mesh=new T.Mesh(this.g,this.mat);
    this.mesh.frustumCulled=false;
    this.mesh.renderOrder=2;
    root.add(this.mesh);
    this.plates=[];
  }
  clear() { this.plates.length=0; }
  print(cells) {
    if(!cells||this.lastLine===cells)return;
    const ctx=this.atlas.image.getContext('2d');
    for(const [j,k]of cells.entries()){
      const index=symbols.length+j;
      ctx.save();
      ctx.translate(index%grid*D,Math.floor(index/grid)*D);
      ctx.clearRect(0,0,D,D);
      if(k==='mail'||k==='spot')drawGlyph(ctx,k);
      else if(k!==' '){
        ctx.fillStyle='#ffffff';
        ctx.font=/[A-Z0-9]/.test(k)?'1000 140px Post,sans-serif':'144px Kuai,"Microsoft YaHei",sans-serif';
        ctx.textAlign='center';ctx.textBaseline='alphabetic';
        const m=ctx.measureText(k);
        ctx.fillText(k,96,96+(m.actualBoundingBoxAscent-m.actualBoundingBoxDescent)*.5,172);
      }
      ctx.restore();
    }
    this.atlas.needsUpdate=true;
    this.lastLine=cells;
  }
  make(keycap, symbol, tint, width=.6, ox=0, oz=0, a=0) {
    const i=order.get(symbol),u=(i%grid)/grid,v=1-Math.floor(i/grid)/grid;
    const base=this.plates.length*4;
    this.plates.push(keycap);
    const c=color(tint),cos=Math.cos(a),sin=Math.sin(a);
    for (let j=0;j<4;j++) {
      const left=j<2, top=j===0||j===3;
      const x=width*(left?-.5:.5), z=width*(top?-.5:.5);
      this.pos.setXYZ(base+j,keycap.x+ox+cos*x-sin*z,keycap.y+.005,keycap.z+oz+sin*x+cos*z);
      this.uv.setXY(base+j,u+(left?.005:.995)/grid,v-(top?.005:.995)/grid);
      this.tint.setXYZ(base+j,c.r,c.g,c.b);
    }
  }
  commit() {
    this.g.setDrawRange(0,this.plates.length*6);
    this.pos.needsUpdate=this.uv.needsUpdate=this.tint.needsUpdate=true;
  }
  animate() {
    for (let i=0;i<this.plates.length;i++) {
      const y=this.plates[i].y+.005;
      for(let j=0;j<4;j++) this.pos.setY(i*4+j,y);
    }
    this.pos.needsUpdate=true;
  }
}

const scratch = new T.Matrix4(), ink='#193457', paper='#fffaf0';
const disabledText='#c8dfef';
const litKey='#ed3826';
export function keyStyle(bed,item) {
  const {b,s,palette:p}=bed,{k}=item;
  const blocked=obstacle(b,s,k), here=s.at===k, current=b.mail[s.next]===k;
  const order=b.mail.indexOf(k), later=order>s.next, done=order>=0&&order<s.next;
  const token=b.stamp===k&&!s.stamp, near=bed.reach.has(k), wall=blocked==='wall';
  const picked=bed.hover===k, pointed=bed.focus===k;
  let cap=item.r===0?p.digit:p.keys;
  let type=p.type||ink, detail='', deco=p.type||ink, angle=0;
  item.sink=0;
  if (wall) {
    cap=p.garden;
  } else if (blocked==='broken') {
    cap=p.socket; type=disabledText; item.sink=.34;
    detail='glass';
  } else if (blocked==='gate') {
    cap=p.inactive; type=paper; item.sink=.195;
    detail='gate'; deco='#ffd674';
  } else if (blocked==='tide') {
    cap=p.inactive; type=paper; item.sink=.20; detail='sunken';deco='#abcddb';
  } else if (here) {
    cap='#218fc1';type=paper;
  } else if (current) {
    cap='#f3402a';type=paper;
  } else if (token) {
    cap='#ffba32';type='#5c3519';
  } else if (later) {
    cap='#f8927f';type='#651a27';detail='mail';
  } else if (done) {
    cap='#77d6b6';type='#184c48';detail='tick';
  } else if (b.frag[k]) {
    cap='#91dbee';type='#1c3a66';detail='glass';deco='#ffffff';
  } else if (b.button.includes(k)) {
    cap=s.on?'#c6ef61':'#e99dff';type='#39255e';detail='power';deco=type;
  } else if (b.gate.includes(k)) {
    cap='#a4eea0';type='#17423b';detail='bolt';deco=type;
  } else if (b.high.includes(k)||b.low.includes(k)) {
    cap='#73eddb';type='#19364e';detail='tide';
  } else if (b.wind[k]) {
    cap='#77e3d6';type='#143756';detail='wind';
    angle=direction(k,b.wind[k]);
  } else if (b.exit[k]) {
    const idx=b.portals.indexOf(k);
    cap=idx<2?'#7755db':'#007caf';type=deco=paper;detail=['A1','A2','B1','B2'][idx];
  } else if (near) {
    cap=bed.fly?'#cff7a3':'#fff2a9';type=ink;
  }
  if (bed.festive) {
    cap=bed.home?(wall?p.garden:item.r===0?p.digit:p.keys):blend(HUES[item.r],'#fff6df',.151+.09*(item.i%5));
    type=bed.home?(p.type||ink):'#162f4d';
    detail='';item.sink=0;
  }
  if(bed.echo){
    const free=bed.echo.round.mode==='free';
    cap=bed.echo.cue===k?litKey:item.r===0?p.digit:free&&'FJ'.includes(k)?p.rim:p.keys;
    type=bed.echo.cue===k?paper:(p.type||ink);
  }
  if(b.greeting&&item.r===3&&item.i>0)cap='#fff2cf';
  return {cap,type,detail,deco,angle,near,wall,here,current,token,pointed,picked};
}

export class Keybed {
  constructor(studio, root, palette) {
    this.root=group(root);
    this.palette=palette;
    this.caps={};
    const common=studio.shared||studio;
    const geo=common.keyCaps??=common.own(keyGeometry());
    stock(studio,'ceramic');
    this.mesh=studio.own(new T.InstancedMesh(geo,studio.ceramic,positions.length));
    this.mesh.castShadow=this.mesh.receiveShadow=true;
    this.mesh.frustumCulled=false;
    this.mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
    this.root.add(this.mesh);
    this.labels=new Legends(studio,this.root);
    this.light=new KeyLights(studio,this.root,palette,positions.length);
    this.mixTint=new T.Color();
    this.all=positions.map((cell,index)=>{
      const item = { ...cell,index,rest:baseY(cell),y:baseY(cell), velocity:0,down:false,poke:0,
        top:group(this.root,cell.x,baseY(cell),cell.z), sink:0, target:color(palette.keys), tint:color(palette.keys) };
      this.caps[cell.k]=item;
      if(cell.k==='F'||cell.k==='J'){
        const bar=studio.shape(item.top).coat('ceramic');
        bar.round(palette.digit,0,.011,.264,.185,.026,.043,.343);
        item.homeBar=bar.seal();
      }
      return item;
    });
    this.hover=''; this.focus=''; this.festive=false;
  }
  setup(b,s,fly=false,hint='') {
    this.b=b;this.s=s;this.fly=fly;this.focus=hint;
    this.reach=new Set(this.editing?[]:legal(b,s,fly).map(m=>m.k));
    this.refresh();
  }
  hoverOn(k) {
    if (this.hover===k) return;
    this.hover=k;
    this.refresh();
  }
  refresh() {
    const {b,labels:L}=this;
    if (!b) return;
    L.clear();
    L.print(b.greeting);
    this.all.forEach(item=>{
      const {k}=item;
      const {cap:face,type,detail,deco,angle,near,wall,here,current,token,pointed,picked}=keyStyle(this,item);
      let cap=face;
      if (picked) cap=blend(cap,'#ffffff',.23);
      item.target.set(cap);
      const mark=keepsakeKey(b,item);
      if(mark){
        if(mark.letter)L.make(item,mark.glyph,mark.color,mark.letter==='mail'?.604:.699);
        return;
      }
      if(wall&&this.editing){
        L.make(item,k,ink,.432,-.232,.202);
        if(picked)L.make(item,'hover',paper,.845);
        return;
      }
      if (wall&&(!this.festive||this.home)) return;
      if (!this.festive) {
        if (near) {
          L.make(item,'rim',this.fly?'#84bd35':current?'#ffffff':'#ff9e19',.806);
          if (!current&&!token&&!detail) L.make(item,'spot','#ed840e',.19,0,.281);
        } else if (here) L.make(item,'rim','#91e6ff',.802);
        if (here||current||token) {
          L.make(item,k,type,.51,-.144,.147);
        } else if (detail) {
          L.make(item,k,type,.52,-.108,.082);
          L.make(item,detail,deco,detail==='wind'?.342:.297,.198,-.190,angle);
        } else L.make(item,k,type,.623,0,near?-.034:0);
        if (pointed) L.make(item,'hint','#f05b0c',.843);
      } else {
        const cue=this.echo?.cue===k;
        L.make(item,k,type,cue?.712:this.home?.62:.566,0,this.home||cue?0:-.038);
        if(this.echo) {
          if(cue)L.make(item,'hint','#fffced',.804);
          else if('FJ'.includes(k))L.make(item,'spot',type,.154,0,.26);
        } else if(!this.home) {
          if(this.selected?.[item.r]===k)L.make(item,'pick','#fffced',.834);
          if(item.i===0||item.i===5)L.make(item,'spot',type,.155,0,.257);
        }
      }
      if (picked) L.make(item,'hover',near?'#e45f1b':'#49c5da',.846);
    });
    L.commit();
  }
  down(k) { if(this.caps[k]) this.caps[k].down=true; }
  up(k) { if(this.caps[k]) this.caps[k].down=false; }
  release() { this.all.forEach(i=>i.down=false); }
  punch(k, strength=1) {
    const item=this.caps[k];
    if (item) {
      this.light.push(item.x,item.z,strength,item.i+item.r);
      item.poke=Math.max(.048*strength,item.poke);
      item.velocity=Math.min(item.velocity,-2.8*strength);
    }
  }
  update(t,dt,snap=false) {
    const n=Math.max(1,Math.ceil(dt*150)), h=dt/n;
    this.light.begin(t,dt);
    for (const item of this.all) {
      const pressed=item.down||item.poke>0;
      item.poke=Math.max(0,item.poke-dt);
      const hover=item.k===this.hover, hint=item.k===this.focus;
      const goal=item.rest-item.sink-(pressed?.166:0)+(hover?.044:0)+(hint?.045+.024*Math.sin(6*t):0);
      if (snap) {
        item.y=goal;item.velocity=0;
        item.tint.copy(item.target);
      } else {
        // A damped spring with a hard stop. Small substeps keep fast key rolls stable at low frame rates.
        for(let i=0;i<n;i++){
          const force=1850*(goal-item.y)-52*item.velocity;
          item.velocity+=force*h;
          item.y=clamp(item.y+item.velocity*h,item.rest-.48,item.rest+.148);
        }
        item.tint.lerp(item.target,1-Math.exp(-dt*19));
      }
      item.top.position.y=item.y;
      if(item.homeBar)item.homeBar.visible=this.home;
      const v=this.light.at(item,t,this.festive);
      const glow=(pressed?.298:0)+v*(this.festive?.39:.127);
      if(this.echo?.cue===item.k)this.mixTint.set(litKey);
      else this.mixTint.copy(item.tint).lerp(this.light.flash,clamp(glow*(this.echo?.56:1)));
      this.mesh.setColorAt(item.index,this.mixTint);
      this.mesh.setMatrixAt(item.index,scratch.makeTranslation(item.x,item.y,item.z));
    }
    this.mesh.instanceMatrix.needsUpdate=true;
    this.mesh.instanceColor.needsUpdate=true;
    this.labels.animate();this.light.finish();
  }
  hit(raycaster) {
    const hit=raycaster.intersectObject(this.mesh,false)[0];
    return hit ? this.all[hit.instanceId].k : '';
  }
}
