import { legal, positions } from './board.mjs';
import { drawGlyph, keyStyle, baseY, keepsakeKey } from './keyboard.mjs';
import { clamp, smooth } from './kit.mjs';
import { landmark } from './ink-landmarks.mjs';
import { gold, white, night, navy, red } from './ink-art.mjs';

const glyphs=new Map();
function mark(pen,detail,deco,angle,x,y,s) {
  const name=detail+'_'+deco;
  if(!glyphs.has(name)){
    const tex=document.createElement('canvas');
    tex.width=tex.height=192;
    const c=tex.getContext('2d');
    drawGlyph(c,detail);
    c.globalCompositeOperation='source-in';
    c.fillStyle=deco;c.fillRect(0,0,192,192);
    glyphs.set(name,tex);
  }
  pen.push(x,y,s,angle);
  pen.c.drawImage(glyphs.get(name),-.5,-.5,1,1);pen.pop();
}
const css=c=>c?.isColor?'#'+c.getHexString():c;
export class PaperKeys {
  constructor(){
    this.caps={};
    this.all=positions.map(cell=>this.caps[cell.k]={...cell,rest:baseY(cell),y:baseY(cell),down:false,poke:0});
    this.light={
      waves:[],
      push:(x,z)=>{this.light.waves.push({x,z,age:0});if(this.light.waves.length>6)this.light.waves.shift();},
    };
  }
  setup(b,s,fly=false,hint=''){
    this.b=b;this.s=s;this.fly=fly;this.focus=hint;
    this.reach=new Set(this.editing?[]:legal(b,s,fly).map(m=>m.k));
    this.refresh();
  }
  refresh(){
    for(const it of this.all){
      it.style=keyStyle(this,it);
      it.style.cap=css(it.style.cap);
    }
  }
  hoverOn(k){if(this.hover!==k){this.hover=k;this.refresh();}}
  down(k){if(this.caps[k])this.caps[k].down=true;}
  up(k){if(this.caps[k])this.caps[k].down=false;}
  release(){for(const a of this.all)a.down=false;}
  punch(k,v=1){
    const a=this.caps[k];if(!a)return;
    a.poke=.103+.031*v;
    this.light.push(a.x,a.z);
  }
  update(t,dt,snap=false){
    for(const f of this.light.waves)f.age+=dt;
    this.light.waves=this.light.waves.filter(f=>f.age<.689);
    for(const a of this.all){
      a.poke=Math.max(0,a.poke-dt);
      const h=a.rest-a.sink-(a.poke||a.down?.154:0)+(a.style.picked?.053:0);
      a.y=snap?h:smooth(a.y,h,30,dt);
      a.py=a.z+(a.rest-a.y)*.57;
    }
  }
  draw(brush,t,simple=false){
    const {palette:p}=this;
    const a=brush;
    for(const item of this.all){
      const {k,x,py,style:q}=item;
      const {cap,type,here,current,token,near,wall,detail,deco,angle,picked,pointed}=q;
      const blocked=wall&&(!this.festive||this.home);
      const pressed=item.down||item.poke;
      a.push(x,py);
      a.box(0,.05,.958,.978,.125,night);
      a.box(0,pressed?.051:.039,.934,.933,.125,cap);
      a.box(0,.064,.926,.904,.142,'#14254459');
      a.box(0,-.046,.897,.824,.118,cap);
      if(!simple) {
        a.box(0,-.044,.869,.793,.117,null,'#ffffff76',.031);
        a.line('#ffffff5d',.026,-.312,-.396,.281,-.396);
        if(pressed||picked)a.box(0,-.041,.878,.803,.123,'#ffffff48',picked?'#087fbd':gold,.042);
        if(near&&!this.festive)a.box(0,-.041,.787,.717,.079,null,this.fly?'#75b32d':current?white:'#fc8b08',.034);
        if(pointed)a.box(0,-.047,.873,.831,.109,null,'#ee4226',.052+.017*Math.sin(6*t));
        if(!this.festive&&near&&!detail&&!token&&!current)a.oval(0,.218,.043,.04,'#d77a1e');
      }
      if(blocked) {
        const scale=this.editing?.526:.778;
        if(this.editing)a.label(k,-.239,.17,.246,p.dark);
        drawHouse(a,this.editing?.082:0,.211,scale,p,item.index);
      }else if(!simple){
        const letter=keepsakeKey(this.b,item);
        if(letter){
          if(letter.letter==='mail')a.envelope(0,-.045,.617,letter.color);
          else if(letter.letter==='spot')a.oval(0,-.046,.077,.077,letter.color);
          else if(letter.letter)a.label(letter.letter,0,-.042,.491,letter.color,'Post,Kuai,"Microsoft YaHei",sans-serif',/[A-Z0-9]/.test(letter.letter)?1000:400);
        }else if(this.festive){
          const cue=this.echo?.cue===k;
          a.label(k,0,-.053,cue?.551:.419,type);
          if(!cue&&(this.home||this.echo)&&(k==='F'||k==='J'))a.box(0,.225,.172,.039,.021,p.digit,p.dark,.009);
          if(cue)a.box(0,-.045,.786,.716,.082,null,white,.054);
          if(!this.home&&!this.echo&&this.selected?.[item.r]===k)a.box(0,-.03,.764,.726,.08,null,white,.056);
        }else if(here||current||token)a.label(k,-.17,.106,.368,type);
        else if(detail){
          a.label(k,-.118,.04,.357,type);
          mark(a,detail,deco,angle,.213,-.224,.301);
        }else a.label(k,0,-.06,.438,type);
        if(this.light.motion){
          for(const wave of this.light.waves){
            const f=clamp(1-Math.abs(Math.hypot(wave.x-item.x,wave.z-item.z)-wave.age*11)*1.52);
            if(f>.01){
              a.c.globalAlpha=.37*f*(1-wave.age*1.24);
              a.box(0,-.047,.828,.779,.104,null,white,.069);
              a.c.globalAlpha=1;
            }
          }
        }
      }
      a.pop();
    }
  }
}
function drawHouse(a,x,y,s,p,index) {
  if(p.i===3){
    a.push(x,y,s);a.box(0,-.216,.482,.497,.131,white,p.dark);
    a.oval(0,-.539,.493,.272,p.tree,p.dark);
    for(const n of [-1,0,1])a.oval(n*.25,-.627+.065*Math.abs(n),.072,.046,white);
    a.oval(0,-.227,.127,.153,gold,p.dark);
    a.pop();
  } else if(p.i===6) {
    a.push(x,y,s);a.box(0,-.274,.614,.664,.035,p.dark,navy);
    for(let n=0;n<3;n++)for(let j=0;j<2;j++)a.box(j*.259-.125,-.064-n*.198,.127,.078,.013,(n+j+index)%3?gold:p.rim);
    a.pop();
  }else if(index%3===0)a.pine(x,y,s,p,p.i===7);
  else if(index%3===1||p.i===1)a.cottage(x,y,s*.926,p);
  else{
    a.push(x,y,s);
    for(let j=0;j<2;j++){
      a.push(-.161+.285*j,-.03-.254*j,.9,j?-.131:.085);
      a.box(0,0,.531,.429,.044,j?gold:'#e28b38','#9e5630');
      a.box(0,0,.119,.425,0,white);a.box(0,0,.519,.059,0,white);a.pop();
    }
    a.pop();
  }
}
import { companion } from './ink-residents.mjs';

export function island(a,w,simple=false){
  const p=w.palette,t=w.t,k=w.keys;
  const width=p.width,d=p.depth;
  a.box(0,.268,width+.29,d+.409,.73,'#17344e54');
  a.box(0,.173,width,d,.567,p.dark);
  a.box(0,.075,width,d,.542,p.shell,p.dark,.061);
  a.box(0,-.024,width-.098,d-.087,.541,p.rim);
  a.box(0,-.074,width-.276,d-.359,.453,p.socket);
  for(let j=0;j<20;j++)a.box((j-9.5)*.581,d*.5+.041,.457,.081,.04,[(p.i%2?gold:p.reef),p.rim,p.accent][(Math.floor(t*3.3)+j)%3]);
  a.box(0,-2.467,width-.589,1.018,.283,p.leaf);
  if(p.i!==1&&p.i!==6)for(let j=p.i>=3?2:1;j<11;j++){
    const x=-4.5+j*.9;
    if([0,4,5,9].includes(j))a.pine(x,-2.18,j%2?.714:1.084,p,p.i===7);
    else if(j===2||j===7||p.i===3)drawHouse(a,x,-2.151,.914,p,2);
    else a.cottage(x,-2.135,j%2?.956:.832,p,j===6);
  }
  landmark(a,p,t);
  function cap(x,y,w,color){
    a.box(x,y+.047,w,.937,.123,navy);
    a.box(x,y+.034,w-.024,.898,.125,color);
    a.box(x,y+.03,w-.022,.909,.127,'#1426564f');
    a.box(x,y-.041,w-.066,.814,.106,color);
  }
  for(const [x,z,width,col] of [[-5.71,-1.5,.959,p.accent],[-5.149,-.5,1.599,p.rim],[-5.243,.5,1.436,p.digit],[-5.03,1.5,1.958,p.rim],
    [5.47,-1.5,1.408,p.garden],[5.685,-.5,.815,p.garden],[5.367,.5,1.665,p.accent],[4.57,1.5,3.073,p.rim],
    [-5.44,2.5,1.428,p.digit],[-4.078,2.5,1.216,p.garden],[3.032,2.5,1.203,p.rim],[4.376,2.5,1.398,p.garden],[5.662,2.5,1.051,p.rim]])
    cap(x,z,width,col);
  a.envelope(-5.701,-1.557,.864,red);
  a.envelope(5.632,-.571,.785,night);
  a.box(5.491,-1.732,1.378,1.231,.191,p.dark);
  a.box(5.492,-1.721,1.252,1.091,.111,'#284054',p.rim,.047);
  a.oval(5.461,-1.817,.363,.363,gold);
  a.box(5.481,-1.626,1.115,.673,.129,p.dark);
  a.label('FM  08',5.477,-1.534,.274,white);
  a.cottage(4.836,2.038,1.319,p,true);
  a.envelope(-5.01,1.46,.749,p.dark);
  if(simple)drawHouse(a,-5.36,2.71,.867,p,2);
  else if(!w.visit?.group)companion(a,w);
  drawHouse(a,3.022,2.689,.784,p,2);
  a.pine(5.617,2.78,.987,p,p.i===7);
  a.pine(-4.138,2.766,.944,p,p.i===7);
  a.label('⇥',-5.42,-.545,.581,p.dark);a.label('⇧',-5.163,.451,.604,p.dark);
  a.label('↵',5.421,.415,.608,white);
  cap(-.516,2.5+(w.spaceDown?.096:0),5.772,p.accent);
  a.label('K E Y C A P   P O S T',-.516,w.spaceDown?2.552:2.457,.247,white);
  for(const s of [-1,1])for(let j=0;j<3;j++)a.box(-.526+s*2.16,2.34+j*.122,.512-j*.092,.044,.017,white);
  k.draw(a,t,simple);
}
