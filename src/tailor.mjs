import * as T from 'three';
import {TAU, HALF} from './kit.mjs';

export const MILK='#fffdf5', SNOW='#e3f3fa', BRIM='#14335d';
export const RED='#f32820', GOLD='#ffbc39', BLUE='#144aa0';
const tint=new T.Color();

// Connect elliptical rings. Centre shifts and sloping rings allow a tailored crown,
// a plump cheek and an asymmetric fold without several intersecting spheres.
export function roundedForm(profile,sides=32,shade=null) {
  const p=[],n=[],rgb=[];
  for(const [j,row] of profile.entries()){
    const [y,w,d=w,cz=0,cx=0,tilt=0]=row;
    for(let i=0;i<sides;i++){
      const a=TAU*i/sides,x=cx+w*Math.sin(a),z=cz+d*Math.cos(a),h=y+tilt*Math.cos(a);
      p.push(x,h,z);
      const c=shade?.(x,h,z,i,j);
      if(c)rgb.push(c.r,c.g,c.b);
      if(j){
        const q=(j-1)*sides+i,u=(j-1)*sides+(i+1)%sides;
        n.push(q,u,q+sides,u,u+sides,q+sides);
      }
    }
  }
  const geo=new T.BufferGeometry();
  geo.setIndex(n);geo.setAttribute('position',new T.Float32BufferAttribute(p,3));
  if(rgb.length)geo.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
  geo.computeVertexNormals();
  return geo;
}
export function use(b,g,c,x=0,y=0,z=0){
  b.geo(g,c,x,y,z);g.dispose();
}
export function cord(b,c,points,r=.0032,n=20,closed=false){
  const path=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)),closed);
  const g=new T.TubeGeometry(path,n,r,6,closed);
  use(b,g,c);
}
function ring(b,c,y,w,d,z,r,tilt=0){
  const points=[];
  for(let i=0;i<32;i++){
    const a=TAU*i/32;
    points.push([Math.sin(a)*w,y+tilt*Math.cos(a),Math.cos(a)*d+z]);
  }
  cord(b,c,points,r,48,true);
}
export function face(b){
  const profile=[];
  for(let j=0;j<=41;j++){
    const u=HALF*(2*j/41-1);
    const s=Math.sin(u),d=Math.cos(u)*(1-.113*s);
    profile.push([.046+.277*s,.347*d,.311*d,-.011*s]);
  }
  const peach=new T.Color('#ff9987'),milk=new T.Color(MILK),shade=new T.Color('#a9cbe3');
  use(b,roundedForm(profile,72,(x,y,z)=>{
    const blush=Math.exp(-(((Math.abs(x)-.221)/.064)**2+((y+.042)/.037)**2));
    const shadow=Math.max(0,Math.min(1,(-y-.032)*4.31));
    return tint.copy(milk).lerp(shade,shadow*.483).lerp(peach,z>.08?.942*blush:0);
  }),'#ffffff');
  // Warm cheek markings are slightly inset into the continuous coloured face.
  for(const side of [-1,1]){
    const cheek=b.at(side*.218,-.047,.237,0,side*.628,side*.071);
    cheek.ball('#fea18a',0,0,0,.041,.014,.007,0,0,0,20);
    for(let i=0;i<2;i++)cheek.ball('#ffe6cc',-.011+.018*i,.003,.009,.005,.004,.0027,0,0,.151,10);
  }
}
export function beak(studio,parent){
  const nose=studio.shape(parent,0,-.005,.286).coat('ceramic');
  use(nose,roundedForm([
    [-.032,.001,.002,.051],[-.029,.082,.066,.044,0,-.006],
    [-.024,.099,.079,.049,0,-.01],[-.017,.102,.083,.049,0,-.007],
    [-.008,.099,.079,.047,0,-.005],[.007,.086,.066,.044,0,-.003],
    [.023,.054,.047,.036],[.029,.023,.022,.033],[.03,.001,.001,.032],
  ],36,(x,y,z,i,j)=>tint.set(j<2?'#96420d':j<4?'#f49613':'#ffb016')),'#ffffff');
  nose.coat('light').ball('#ffda73',-.032,.013,.092,.017,.0031,.0078,-.426,-.231,.159,14);
  nose.seal();
  const lower=studio.shape(parent,0,-.031,.289).coat('ceramic');
  use(lower,roundedForm([
    [-.051,.001,.001,.038],[-.044,.047,.046,.038],
    [-.035,.069,.061,.043],[-.021,.084,.072,.044,0,-.006],
    [-.01,.089,.074,.044,0,-.009],[-.006,.084,.073,.044,0,-.011],
    [-.005,.018,.003,.046],
  ],32,(x,y,z,i,j)=>tint.set(j<5?'#f59515':'#903219')),'#ffffff');
  lower.ball('#8e310e',0,-.006,.048,.079,.01,.065,.089,0,0,24);
  return lower.seal();
}
export function eyes(studio,parent,side){
  const eye=studio.shape(parent,side*.143,.023,.2852).coat('lacquer');
  const g=eye.at(0,0,0,0,side*.402,-side*.074);
  g.ball('#19243b',0,.002,.002,.039,.061,.024,0,0,0,24);
  g.ball('#172439',.002,.002,.008,.033,.055,.024,0,0,0,22);
  g.ball('#3c5068',.002,-.032,.021,.026,.018,.01,0,0,0,18);
  g.ball('#0c1c32',0,.008,.022,.029,.041,.012,0,0,0,22);
  const glints=g.coat('light');
  glints.ball('#fffdf5',-.009,.027,.033,.0117,.0148,.0054,0,0,0,14);
  glints.ball('#e6f6ff',.014,-.021,.031,.0058,.0061,.0049,0,0,0,10);
  return eye.seal();
}
export function cap(studio,parent){
  const hat=studio.shape(parent,0,.225,-.009).coat('uniform');
  const profile=[
    [-.041,.001,.001,0,0,0],[-.04,.316,.302,-.002,0,.009],
    [-.034,.333,.321,-.002,0,.009],[.049,.333,.321,.003,0,.008],
    [.058,.344,.334,.004,0,.011],[.072,.37,.354,.009,0,.022],
    [.094,.387,.365,.012,0,.029],[.117,.382,.36,.013,0,.033],
    [.145,.347,.337,.013,0,.034],[.173,.263,.265,.012,0,.023],
    [.19,.129,.138,.011,0,.012],[.196,.01,.01,.01],[.196,.0001,.0001,.01],
  ];
  use(hat,roundedForm(profile,56,(x,y,z,i,j)=>{
    const thread=j<4?'#102951':j===4?'#123a74':j===5?'#184493':j<8?'#1957b7':'#246bd0';
    return tint.set(thread);
  }),'#ffffff');
  // Light piping on the outer edge and six stitched panels meet at the button.
  ring(hat,'#377fe4',.119,.381,.359,.013,.0041,.033);
  ring(hat,'#102345',-.034,.332,.321,-.003,.006,.009);
  ring(hat.coat('brass'),GOLD,.045,.334,.323,.004,.0051,.008);
  for(let j=0;j<6;j++){
    const a=TAU*(j+.5)/6;
    const points=profile.slice(7,-1).map(([y,w,d=w,z=0,x=0,q=0])=>
      [x+w*Math.sin(a),y+q*Math.cos(a)+.0007,z+d*Math.cos(a)]);
    cord(hat,'#164899',points,.0028,14);
  }
  hat.ball(BLUE,0,.196,.008,.037,.016,.036,0,0,0,18);

  // Curved peak. The front lip does not intersect the head surface.
  const peak=hat.coat('lacquer');
  const shape=[
    [-.082,.001,.001,.241],[-.079,.235,.15,.238],[-.071,.285,.186,.239],
    [-.061,.309,.197,.236],[-.056,.307,.195,.236],[-.047,.274,.17,.229],
    [-.028,.223,.118,.215],[-.021,.002,.001,.21],
  ];
  use(peak,roundedForm(shape,48),BRIM);
  ring(peak,'#2d548e',-.059,.309,.197,.236,.0038);
  const buttons=hat.coat('brass');
  const arc=[];
  for(let i=0;i<=26;i++) {
    const a=1.308*(i/13-1);
    arc.push([.336*Math.sin(a),-.009+.028*(i/13-1)**2,.33*Math.cos(a)+.004]);
  }
  cord(buttons,GOLD,arc,.0083,39);
  for(const side of [-1,1]) {
    buttons.ball(GOLD,side*.324,.016,.099,.025,.026,.024,0,0,0,14);
    for(let i=0;i<3;i++){
      const part=buttons.at(side*(.118-i*.005),.064-i*.026,.328,0,.313*side,side*.218);
      part.ball('#f7b531',0,0,0,.071-i*.012,.011,.011,0,0,0,16);
    }
  }
  const crest=buttons.at(0,.056,.355,-.044);
  crest.cyl('#783920',0,0,-.007,.079,.028,.078,32,HALF);
  crest.cyl('#ffb821',0,0,.009,.075,.019,.076,32,HALF);
  crest.ring('#ffe086',0,0,.021,.065,.005,0,0,0,32);
  crest.coat('ceramic').round(MILK,0,-.003,.028,.088,.057,.01,.157);
  for(const side of [-1,1])
    crest.rod('#9b521a',side*.04,.021,.035,0,-.01,.035,.0043);
  return hat.seal();
}

export function bag(body){
  const b=body.coat('leather');
  const path=[[-.262,.104,.157],[-.204,.062,.261],[-.136,.031,.302],[-.061,.001,.32],[.041,-.026,.315],[.108,-.043,.303],[.212,-.057,.26]];
  cord(b,'#713118',path,.0267,28);
  cord(b,'#a95320',path.map(([x,y,z])=>[x,y+.003,z+.008]),.0211,27);
  b.coat('brass').ball(GOLD,-.118,.023,.341,.013);
  const bag=b.at(.215,-.083,.239,0,.592,-.031);
  bag.round('#57271b',0,.012,0,.235,.193,.098,.232,0,0,0,3);
  bag.round('#ad4b11',0,.014,.018,.224,.187,.092,.177,0,0,0,3);
  bag.round('#cf6613',0,.021,.033,.204,.136,.083,.157);
  bag.round('#ea8f25',0,.062,.062,.247,.105,.059,.199,0,0,0,3);
  bag.round('#c85e1e',0,.017,.065,.218,.044,.051,.18);
  bag.round('#723219',0,.009,.09,.05,.106,.018,.21);
  for(const side of [-1,1]) {
    const seam=bag.at(side*.038,.029,.093);
    for(let j=0;j<4;j++)seam.box('#ffca6e',side*j*.019,0,0,.011,.005,.004);
    bag.coat('brass').ring(GOLD,side*.119,.055,0,.021,.005,0,HALF,0,14);
  }
  bag.coat('brass').round(GOLD,0,-.005,.107,.057,.047,.016,.136);
  bag.round('#843c19',0,-.005,.117,.025,.019,.009,.067);
  bag.box('#ffe79a',0,.001,.121,.016,.028,.004);
  const paper=bag.at(-.018,.123,-.012,-.16,.066,.153);
  paper.round(MILK,0,0,0,.18,.071,.009,.084);
  for(let i=0;i<7;i++)paper.box(i%2?'#2a73a6':'#e84831',-.072+i*.024,.027,.006,.016,.009,.004);
}

export function scarf(b){
  const fabric=b.coat('uniform').at(0,.116,.006,.024,-.1,-.079);
  const rings=[
    [-.084,.087,.072],[-.082,.26,.27],[-.061,.322,.304,.019,0,-.009],
    [-.038,.343,.326,.019,0,-.012],[-.023,.347,.33,.019,0,-.011],
    [-.012,.344,.327,.019,0,-.01],[.006,.351,.332,.014,0,-.004],
    [.043,.34,.318,.011,0,.005],[.077,.312,.301,.008],[.106,.269,.259,.006],[.124,.064,.08],
  ];
  use(fabric,roundedForm(rings,42,(x,y,z,i,j)=>tint.set(j<4?'#d82918':j===5?'#c82714':RED)),'#ffffff');
  ring(fabric,'#ff5132',-.038,.343,.327,.019,.004,-.012);
  fabric.ball('#cd2316',-.22,.007,.26,.103,.089,.08,0,0,.081,18);
  fabric.ball(RED,-.212,.016,.269,.082,.081,.077,0,0,.17,20);
  const patch=fabric.at(-.216,.021,.343,.04,-.24,-.086);
  patch.round('#ffac42',0,0,0,.054,.061,.014,.074);
  patch.box('#f9e4a1',0,.001,.009,.046,.023,.009);
}

export function flipper(studio,parent,side){
  const w=studio.shape(parent,side*.259,.082,-.019).coat('down');
  const profile=[
    [-.249,.003,.008,-.069],[-.237,.033,.063,-.062],[-.22,.055,.102,-.055],
    [-.191,.08,.127,-.048],[-.14,.098,.147,-.026],[-.079,.105,.149,-.009],
    [-.009,.092,.119,.004],[.044,.054,.077,.001],[.067,.002,.002],
  ];
  use(w,roundedForm(profile,28,(x,y,z,i,j)=>tint.set(j<3?'#beddee':j<6?SNOW:MILK)),'#ffffff');
  for(let i=0;i<3;i++){
    const length=.072+.022*i;
    w.ball(i===2?'#e2f0f4':'#c3deea',side*.039,-.183-.006*i,.047-i*.076,.041,length,.053,.173,0,side*.078,16);
  }
  return w.seal();
}
export function foot(studio,parent,side) {
  const leg=studio.shape(parent,side*.115,.113,.032).coat('ceramic');
  leg.cyl('#fd891b',0,-.039,0,.029,.106,.028,13);
  leg.ball('#e6821a',0,-.087,.059,.079,.031,.104,.074,0,0,18);
  leg.ball('#ffb21f',0,-.073,.068,.079,.043,.097,.13,0,0,18);
  for(let i=-1;i<=1;i++)leg.ball('#ffa31b',i*.041,-.083,.133-Math.abs(i)*.012,.037,.029,.053,.153,0,0,13);
  return leg.seal();
}
