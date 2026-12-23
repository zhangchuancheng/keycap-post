import { HALF, slab, blend } from './kit.mjs';
import { stock } from './surfaces.mjs';

const shapes=[
  {round:.684, edge:.076, trim:'ceramic', body:'lacquer', count:16},
  {round:.763, edge:.089, trim:'brass', body:'ceramic', count:14},
  {round:.262, edge:.047, trim:'metal', body:'lacquer', count:26},
  {round:.396, edge:.053, trim:'ceramic', body:'metal', count:96},
  {round:.51,  edge:.068, trim:'brass', body:'lacquer', count:66},
  {round:.247, edge:.051, trim:'metal', body:'metal', count:47},
  {round:.449, edge:.062, trim:'metal', body:'metal', count:34},
  {round:.333, edge:.086, trim:'metal', body:'metal', count:19},
];

// Each record describes a machined opening. The visible diffuser and the
// instanced LED directly behind it must use the same pose, even on the sides.
export function lightRail(p) {
  const m=shapes[p.i],bars=[];
  const clearW=p.width-m.round*2-.37;
  const add=(x,z,y,w,h,yaw=0,tilt=0)=>bars.push({x,z,y,w,h,yaw,tilt});
  const n=m.count;
  const pitch=clearW/n;
  for(let j=0;j<n;j++) {
    const x=(j-(n-1)*.5)*pitch,z=p.depth*.5+.023;
    switch(p.i) {
      case 0: add(x,z,.416,pitch*.573,.064);break;
      case 1: add(x,z,.417,pitch*.48,.067);break;
      case 2: add(x,z,.409,pitch*.703,.055,0,x<0?-.202:.202);break;
      case 3: add(x,z,.421,pitch*1.001,.092);break;
      case 4: add(x,z,.419,pitch*.984,.059);break;
      case 5: add(x,z,.418,.079,.032+.111*(.5+.5*Math.cos(j*.541)*Math.cos(j*1.387)));break;
      case 6: add(x,z,.419,pitch*.709,j%4===0?.048:.089);break;
      case 7: add(x,z,.425,j%3===0?.327:.171,.049);break;
    }
  }
  const sides=[8,8,12,36,28,17,11,12][p.i];
  const step=(p.depth-2*m.round-.254)/sides;
  for(const side of [-1,1])for(let j=0;j<sides;j++){
    const flat=p.i===3||p.i===4;
    const width=flat?step*.998:step*(p.i===5?.219:.593);
    const h=p.i===5?.097+.028*Math.sin(j):flat?.081:.063;
    add(side*(p.width*.5+.022),(j-(sides-1)*.5)*step,.418,width,h,side*HALF,p.i===2?-.172:0);
  }
  return bars;
}

function frame(b,p) {
  const {width:w,depth:d}=p,m=shapes[p.i];
  const rim=b.coat(m.trim),body=b.coat(m.body);
  const r=m.round,e=m.edge;
  const lower=p.i===7?p.socket:p.i===2?p.roof:blend(p.shell,p.dark,.317);
  b.geo(slab(w-.54,d-.49,.297,Math.max(.15,r-.083),.079),p.dark,0,-.02,0);
  body.geo(slab(w-.18,d-.18,.26,r,.083),lower,0,.132,0);
  rim.geo(slab(w-.107,d-.095,.072,r-.047,.021),p.rim,0,.246,0);
  body.geo(slab(w,d,.288,r,e),p.shell,0,.421,0);
  rim.geo(slab(w-.066,d-.074,.101,r-.041,.036),p.rim,0,.554,0);
  b.geo(slab(w-.33,d-.323,.106,Math.max(.126,r-.133),.042),p.socket,0,.572,0);
  b.geo(slab(w-.561,d-.533,.102,Math.max(.112,r-.212),.043),p.dark,0,.599,0);
  if(p.i===1||p.i===4) {
    b.coat('brass').geo(slab(w-.025,d-.021,.019,r,.006),'#ffce75',0,.325,0);
  }
  if(p.i===5||p.i===7) {
    for(let j=0;j<3;j++)rim.geo(slab(w-.146,d-.14,.021,r-.035,.006),j===1?p.shell:p.socket,0,.108+j*.038,0);
  }
  for(const s of [-1,1])for(const f of [-1,1]){
    const x=s*(w*.5-.293),z=f*(d*.5-.35);
    const screw=b.at(x,.609,z,0,(s===f?.332:-.17));
    screw.cyl(p.dark,0,-.003,0,.079,.026,.078,18);
    screw.coat(p.i===7?'metal':'brass').cyl(p.i===7?'#d5f6ff':'#f8c46d',0,.014,0,.059,.02,.057,14);
    screw.cyl(p.socket,0,.025,0,.03,.009,.03,6);
    if(p.i!==7)screw.box(p.socket,0,.026,0,.082,.009,.018);
  }
}
function inlays(b,p) {
  const m=shapes[p.i],w=p.width,d=p.depth;
  const gold=b.coat('brass'),metal=b.coat('metal');
  if([3,4,5,6].includes(p.i)) {
    b.round(p.socket,0,.421,d*.5+.005,w-2*m.round-.282,p.i===4?.126:.18,.024,.083);
    for(const side of [-1,1])b.box(p.socket,side*(w*.5+.004),.42,0,.021,.152,d-2*m.round-.214);
  } else {
    for(const v of lightRail(p)){
      const t=b.at(v.x,.001+v.y,v.z,0,v.yaw,v.tilt);
      t.round(p.socket,0,0,-.016,v.w+.079,v.h+.061,.022,.219);
      if(p.i===1&&v.yaw===0){
        for(const k of [-1,1])t.coat('brass').ball('#ffdd90',k*(v.w*.5+.073),0,-.017,.031,.031,.031,0,0,0,8);
      }
    }
  }
  const cap=w*.5-m.round;
  if(p.i===0) {
    for(const side of [-1,1]){
      for(let j=0;j<9;j++){
        const x=side*j*(cap-.188)/8;
        if(!j&&side===-1)continue;
        const rim=gold.at(x,.418,d*.5+.012);
        rim.cyl('#f6c070',0,0,0,.065,.026,.068,12,HALF);
        rim.cyl(p.socket,0,0,.016,.045,.014,.044,10,HALF);
        rim.cyl('#85e7fe',0,0,.024,.031,.008,.031,10,HALF,0,0,'light');
      }
    }
  }else if(p.i===1){
    for(let j=-6;j<=6;j++) {
      const q=b.at(j*(w-2*m.round-.37)/14,.413,d*.5+.007);
      for(let k=0;k<5;k++){
        const a=k*2*Math.PI/5;
        q.ball('#ffe4dc',Math.cos(a)*.051,Math.sin(a)*.051,0,.045,.026,.019,0,0,a,8);
      }
      q.coat('brass').ball('#ffbd60',0,0,.015,.024,.024,.019,0,0,0,8);
    }
  }else if(p.i===3||p.i===4){
    for(const side of [-1,1]){
      const t=b.at(side*(w*.5+.01),.419,0,0,side*HALF);
      for(let j=-5;j<=5;j++){
        const a=t.at(.414*j,0,.017);
        if(p.i===3){
          a.box(p.dark,0,0,0,.054,.174,.025,0,0,-.427);
          a.box(p.leaf,.062,0,.013,.032,.174,.013,0,0,-.427);
        }else{
          a.coat('brass').box(p.rim,0,0,0,.112,.112,.031,0,0,.7854);
          a.box(p.shell,0,0,.026,.07,.07,.021,0,0,.7854);
        }
      }
    }
  }else if(p.i===6){
    for(let j=-4;j<=4;j++) {
      const x=j*(w-2*m.round-.37)/8.5;
      metal.box(p.dark,x,.425,d*.5+.041,.034,.218,.036);
      b.glow('#9bd6ff',x,.461,d*.5+.064,.014,.051,.016);
    }
  }
  // Machined rear panel. Visible when a player turns a postcard around.
  const back=b.at(0,.416,-d*.5,0,Math.PI);
  back.round(p.dark,0,0,.009,2.739,.213,.058,.157);
  back.round(p.shell,-.81,0,.044,.495,.133,.036,.232);
  back.round('#172233',-.81,0,.071,.425,.091,.031,.274);
  back.round(p.rim,-.821,0,.091,.243,.033,.019,.243);
  back.box(p.rim,.865,0,.043,.33,.068,.016);
  back.box(p.accent,.929,0,.075,.11,.12,.073);
  for(let j=-3;j<=3;j++)back.box(p.rim,.069+j*.096,0,.047,.045,.079,.017,0,0,.2);
  for(const side of [-1,1]) {
    const joint=back.at(3.91*side,0,0);
    for(let j=0;j<8;j++)joint.box(p.socket,(j-3.5)*.219,0,.011,.087,.136,.037,0,0,.193*side);
  }
}

export function caseMould(b,p){
  stock(b.studio,'ceramic','brass','metal','lacquer');
  frame(b,p);
  inlays(b,p);
  b.geo(slab(p.width-.65,.904,.251,.233,.065),p.shell,0,.769,-2.512);
  b.geo(slab(6.02,1.027,.084,.174,.028),p.socket,-.512,.635,2.501);
  b.geo(slab(5.8,.9,.049,.14,.018),p.accent,-.512,.689,2.501);
}
