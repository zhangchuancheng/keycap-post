import { group, HALF, TAU, gradientDisc, blend, clamp } from './kit.mjs';
import { RESIDENTS, PERCH } from './residents.mjs';
import { stock } from './surfaces.mjs';

const milk='#fff9e7',pink='#ff9b86',ebony='#172338',gold='#ffc540';

function ears(head,r) {
  const {kind,fur,ink}=r;
  for(const s of [-1,1]){
    if(kind==='penguin')continue;
    const cup=head.at(s*.172,.158,-.029,0,.276*s,-s*.29);
    if(kind==='bunny'){
      cup.ball(fur,0,.121,0,.083,.244,.072,-s*.15,0,-s*.11,18);
      cup.ball('#ffaeaa',0,.143,.03,.049,.187,.048,-s*.15,0,-s*.11,16);
    }else if(kind==='fox'||kind==='raccoon'||kind==='cat'){
      const l=kind==='fox'?.243:.184;
      cup.cyl(kind==='raccoon'?ink:fur,0,l*.441,0,.13,l,.026,12);
      cup.ball(kind==='raccoon'?ink:fur,0,.931*l,0,.031,.038,.031,0,0,0,11);
      cup.ball(kind==='raccoon'?fur:'#fc917d',0,.376*l,.062,.076,.096,.038,-.431,0,0,12);
      if(kind==='fox')cup.cyl(ink,0,l*.797,0,.073,.096,.026,12);
    }else{
      const long=kind==='squirrel',color=kind==='panda'?ink:fur;
      cup.ball(color,0,.035,0,.108,long?.153:.109,.067,0,0,0,16);
      if(kind!=='panda')cup.ball(blend(ink,pink,.59),0,.049,.044,.073,long?.079:.061,.032,0,0,0,14);
    }
  }
}

function muzzle(g,r) {
  const {kind,fur,ink}=r;
  g.ball(fur,0,.01,0,.314,.263,.254,0,0,0,24);
  if(kind==='cat')for(let j=-1;j<=1;j++){
    g.ball(ink,j*.078,.192-Math.abs(j)*.012,.174,.02,j?.054:.078,.017,-.76,0,-.132*j,15);
  }
  const dark=kind==='panda'||kind==='raccoon';
  if(kind==='penguin')g.ball(milk,0,-.102,.123,.236,.139,.127,0,0,0,17);
  if(kind==='raccoon')g.ball(ink,0,.007,.217,.165,.036,.042,0,0,0,16);
  if(kind==='cat'||kind==='fox')g.ball(milk,0,-.038,.226,.052,.131,.036,-.3,0,0,16);
  if(kind==='squirrel')g.ball('#ffe7ae',0,.101,.167,.038,.146,.079,-.48,0,0,17);
  for(const s of [-1,1]) {
    const a=g.at(.138*s,.006,.222,0,.443*s,0);
    if(dark)a.ball(ink,0,0,-.014,.081,.106,.037,0,0,s*.49,17);
    if(kind==='penguin')a.ball(milk,s*-.033,-.009,-.037,.12,.157,.072,0,0,.28*s,16);
    if(kind==='fox'||kind==='squirrel'||kind==='cat')g.ball(milk,.124*s,-.111,.132,.17,.087,.123,0,.29*s,.288*s,19);
    if(kind==='cat') {
      for(const j of [-1,1]){
        a.rod(ink,s*.096,-.059+j*.018,-.019,s*.172,-.045+j*.038,-.078,.009);
      }
    }
    a.ball(kind==='bear'?'#ff9b71':pink,.048*s,-.074,dark?.005:-.012,.041,.018,.018,.18,0,0,12);
  }
  if(kind==='penguin'){
    g.ball(gold,0,-.053,.268,.063,.029,.054,0,0,0,17);
    g.ball('#ff9737',0,-.081,.263,.046,.02,.036,0,0,0,14);
  } else {
    for(const s of [-1,1]){
      g.ball(milk,.038*s,-.078,.233,.075,.059,.04,0,0,0,17);
      g.rod(ink,0,-.073,.274,s*.018,-.091,.277,.005);
      g.rod(ink,.018*s,-.091,.277,s*.036,-.092,.275,.005);
      g.rod(ink,.036*s,-.092,.275,s*.048,-.078,.273,.005);
    }
    g.ball(kind==='bunny'?'#db6e79':ebony,0,-.05,.272,.034,.022,.021,0,0,0,14);
    if(kind==='squirrel')g.round(milk,0,-.133,.237,.049,.064,.039,.122);
  }
}

function faceWear(g,r) {
  const {kind,trim}=r;
  if(kind==='bear') {
    for(let j=0;j<14;j++){
      const a=HALF*2*j/14,u=HALF*2*(j+1)/14;
      g.rod(ebony,.347*Math.cos(a),.027+.318*Math.sin(a),-.013,.347*Math.cos(u),.027+.318*Math.sin(u),-.013,.032);
    }
    for(const s of [-1,1]){
      g.cyl(ebony,.318*s,.014,0,.138,.091,.138,24,0,0,HALF);
      g.cyl(trim,.362*s,.014,0,.12,.061,.12,24,0,0,HALF);
      g.coat('brass').cyl(gold,.397*s,.014,0,.087,.013,.087,20,0,0,HALF);
      g.cyl(ebony,.405*s,.014,0,.061,.013,.061,20,0,0,HALF);
    }
  }else if(kind==='raccoon'||kind==='bunny'){
    const cap=g.at(0,.228,.007,-.084,0,kind==='raccoon'?-.114:.155);
    cap.cyl(trim,0,.026,0,.219,.109,.26,28);
    cap.ball(trim,0,.083,0,.264,.04,.266,0,0,0,20);
    cap.cyl(ebony,0,.012,0,.227,.043,.239,28);
    cap.ball(ebony,0,-.004,.156,.217,.019,.159,.127,0,0,21);
    cap.coat('brass').cyl(gold,0,.038,.243,.052,.033,.052,20,HALF);
    cap.box(milk,0,.042,.262,.058,.026,.004);
  }else if(kind==='penguin'){
    const cap=g.at(0,.191,0,.082,0,-.129).coat('uniform');
    cap.ball(trim,0,.036,0,.269,.136,.215,0,0,0,23);
    cap.ball(milk,0,.184,0,.059,.057,.062,0,0,0,16);
    cap.ring('#ff9b37',0,.011,0,.224,.046,HALF,0,0,30);
    cap.box(milk,0,.004,.264,.076,.044,.016);
  }else if(kind==='cat'){
    const cap=g.at(-.051,.241,0,-.189,0,.112);
    for(let i=-1;i<=1;i++)cap.ball(milk,i*.092,.064,0,.091,.081,.107,0,0,0,17);
    cap.cyl('#fff6d9',0,.021,0,.157,.104,.164,20);
    cap.cyl('#f5dfbb',0,-.018,0,.16,.018,.163,20);
  }else if(kind==='fox'){
    const star=g.at(.168,.166,.164,0,0,-.722);
    for(let i=0;i<5;i++){
      const a=TAU*i/5;
      star.cyl('#ffd356',Math.sin(a)*.045,Math.cos(a)*.045,0,.031,.062,.006,6,0,0,-a);
    }
    star.ball('#fff48c',0,0,0,.044);
  }
}

function keepsake(studio,parent,r) {
  const prop=studio.shape(parent,-.077,.221,.226);
  const {kind}=r;
  if(kind==='panda'){
    prop.cyl('#1d948b',0,.045,0,.069,.107,.102,22);
    prop.ring('#f9cf77',0,.102,0,.101,.011,HALF);
    prop.cyl('#985526',0,.103,0,.092,.004,.092,22);
    prop.ring('#43ae97',-.107,.058,0,.037,.014);
    prop.ball(milk,0,.055,.09,.032,.026,.01,0,0,0,12);
  } else if(kind==='cat'){
    const bread=prop.at(0,.042,0,.036,.23,-.407);
    bread.ball('#f39624',0,0,0,.214,.076,.075,0,0,0,23);
    for(let i=-1;i<=1;i++)bread.ball('#ffdc88',i*.081,.046,.041,.018,.038,.034,-.634,0,.339,12);
  }else if(kind==='squirrel'){
    prop.cyl('#ffbc46',-.074,.086,.034,.022,.402,.023,9,0,0,.284);
    prop.cyl('#fee5af',-.139,.311,.034,.024,.054,.002,8,0,0,.284);
    prop.ball(ebony,-.148,.338,.034,.006);
    prop.cyl('#f25847',-.012,-.126,.034,.025,.045,.025,10,0,0,.284);
  }else if(kind==='fox') {
    prop.cyl('#5e3d74',-.01,.012,.022,.092,.037,.088,14);
    prop.coat('light').ball('#fffa81',-.01,.106,.022,.077,.082,.075,0,0,0,16);
    prop.cyl('#edb23a',-.01,.188,.022,.093,.06,.031,14);
    prop.ring('#70448b',-.01,.214,.017,.037,.009);
  }else if(kind==='raccoon'){
    prop.cyl('#ec555c',-.071,.075,.029,.017,.237,.017,10,0,0,.314);
    prop.cyl('#faf5d9',-.106,.193,.034,.081,.032,.081,20,HALF);
    prop.cyl('#ea493c',-.106,.193,.056,.063,.02,.063,20,HALF);
  }else if(kind==='bear'){
    for(const s of [-1,1]) {
      prop.rod('#ffb26c',.077+s*.163,-.041,.062,.077-s*.13,.219,.07,.013);
      prop.ball('#fcd090',.077-s*.13,.219,.07,.023);
    }
    prop.cyl('#c63f3b',.076,-.088,.05,.159,.131,.159,22);
    prop.cyl(milk,.076,-.017,.05,.166,.025,.166,22);
    prop.ring(gold,.076,-.141,.05,.157,.013,HALF);
  } else {
    const chart=prop.at(.028,.033,0,-.385,.24,-.246);
    chart.round(kind==='penguin'?'#355b90':'#ffcf78',0,0,0,.281,.18,.024,.121);
    if(kind==='penguin'){
      for(let i=-2;i<=2;i++)chart.coat('light').ball(i%2===0?milk:gold,.053*i,.042*Math.sin(i*1.49),.016,.011);
    }else {
      chart.box('#e66465',.082,0,.014,.022,.179,.009);
      chart.box('#786454',-.028,.026,.016,.139,.017,.009);
      chart.box('#786454',-.058,-.012,.016,.076,.014,.009);
    }
  }
  const hand=prop.coat('down');
  const paw=kind==='panda'?r.ink:r.fur;
  hand.ball(paw,-.108,-.007,-.044,.061,.061,.087,-.107,.324,0,14);
  hand.ball(paw,-.091,-.018,.013,.043,.047,.052,.071,.378,0,14);
  if(kind==='bear')hand.ball(paw,.244,-.008,.015,.068,.059,.079,0,-.106,0,14);
  return prop.seal();
}

export class Resident {
  constructor(studio,parent,i){
    stock(studio,'down','uniform','brass','lacquer');
    const r=this.person=RESIDENTS[i],{fur,ink,trim,kind}=r;
    const {x,y,z,size}=PERCH;
    const root=this.root=group(parent,x,y,z);
    root.rotation.y=.395;
    root.scale.setScalar(size);
    const base=studio.shape(root).coat('down');
    base.ball(fur,0,.226,0,.204,.211,.164,0,0,0,18);
    base.ball(milk,0,.207,.061,.172,.165,.122,0,0,0,16);
    for(const s of [-1,1]){
      base.ball(kind==='penguin'?gold:kind==='panda'?ink:fur,.114*s,.054,.067,.085,.052,.114,0,.184*s,0,15);
    }
    base.coat('uniform').ring(trim,0,.352,0,.17,.043,HALF);
    base.coat('brass').ball(gold,0,.322,.169,.032);
    this.body=base.seal();
    const tail=studio.shape(root,.171,.143,-.101).coat('down');
    if(kind==='fox'||kind==='squirrel'){
      tail.ball(fur,.084,.121,-.074,.131,.244,.131,.24,-.031,-.271,17);
      tail.ball(kind==='fox'?milk:ink,.12,.264,-.046,.116,.135,.107,.314,0,0,15);
      if(kind==='squirrel')tail.ball(fur,.049,.282,-.11,.131,.176,.144,.218,0,.437,16);
    }else if(kind==='raccoon'||kind==='cat'){
      for(let j=0;j<7;j++)tail.ball(Math.floor(j/2)%2?ink:fur,.03+.098*Math.sin(.37*j),j*.041,-.088,.053,.056,.061,0,0,0,10);
    }else tail.ball(milk,0,.034,-.027,.078,.073,.073,0,0,0,14);
    this.tail=tail.seal();
    this.head=group(root,0,.569,.0);
    const h=studio.shape(this.head).coat('down');
    ears(h,r);muzzle(h,r);faceWear(h,r);h.seal();
    this.eyes=[-1,1].map(s=>{
      const a=studio.shape(this.head,.126*s,.014,.254).coat('lacquer');
      a.ball(ebony,0,0,-.009,.028,.041,.032,0,0,0,14);
      a.coat('light').ball('#ffffff',-.006,.014,.021,.009);
      return a.seal();
    });
    this.arms=[-1,1].map(s=>{
      const a=studio.shape(root,.149*s,.291,.062).coat('down');
      a.ball(kind==='panda'?ink:fur,.019*s,-.066,.067,.061,.13,.061,-.683,0,-s*.069,15);
      return a.seal();
    });
    this.prop=keepsake(studio,root,r);
    this.shade=gradientDisc(studio,root,ebony,.37);
    this.shade.position.y=.004;this.shade.scale.set(.751,.641,1);
  }
  tick(t,visit,still){
    const phase=visit&&!still?visit.pulse:0;
    this.root.rotation.y=.395-.158*(visit?.enter||0);
    const nod=Math.sin(t*2.65),beat=this.person.kind==='bear'?Math.sin(t*8)*.017:0;
    this.head.rotation.set(-.162+.046*nod-.154*phase,-.106+.183*Math.sin(1.39*t),.074*Math.sin(2.1*t)+phase*.136);
    this.head.position.y=.565+.009*nod+beat+.021*phase*Math.sin(17*t);
    this.tail.rotation.z=-.47+.24*Math.cos(t*2.031);
    this.arms[1].rotation.z=.214+.086*nod+phase*(1.566+.49*Math.sin(14*t));
    this.arms[0].rotation.z=-.106;
    this.arms[0].rotation.x=-.136+.052*nod+beat;
    this.prop.rotation.z=.05*Math.sin(2.461*t)-phase*.136;
    this.prop.position.y=.216+.01*nod+beat+.029*phase;
    const blink=still?1:clamp((Math.abs((t+.573)%3.617-.112)-.025)/.068,.07,1);
    for(const eye of this.eyes)eye.scale.y=blink;
  }
}
