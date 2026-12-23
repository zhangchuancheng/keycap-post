import { clamp } from './kit.mjs';
import { night, white, gold } from './ink-art.mjs';
import { RESIDENTS } from './residents.mjs';

export const PAPER_PERCH={x:-5.392,z:2.719};
export function companion(a,w,seat=PAPER_PERCH) {
  const {kind,fur,ink,trim}=RESIDENTS[w.city];
  const t=w.t, nod=Math.sin(2.65*t),beat=kind==='bear'?Math.sin(t*8)*.013:0;
  const dark=kind==='raccoon'||kind==='panda',height=kind==='bunny'?.231:.098;
  const hands=kind==='panda'?ink:fur;
  const wave=(w.visit&&!w.options.reduced?w.visit.pulse:0)*(1.07+.29*Math.sin(t*16));
  a.push(seat.x,seat.z,.942);
  a.oval(.016,.03,.36,.058,'#1f395455');
  a.oval(.223,-.21,.109,.187,kind==='fox'?white:fur,night,.018,.338);
  a.oval(0,-.229,.217,.219,fur,night,.019);
  a.oval(0,-.201,.157,.181,white);
  for(const s of [-1,1]){
    a.oval(.105*s,-.023,.085,.049,kind==='penguin'?gold:hands,night,.016);
    a.push(s*.17,-.306,1,s===1?-wave:.38);
    a.oval(0,.082,.064,.117,hands,night,.016);
    a.pop();
  }
  a.box(0,-.344,.417,.108,.052,trim,night,.016);
  a.push(0,-.567+nod*.007+beat,1,.047*Math.sin(2.1*t)+wave*.048+(seat.lean||0));
  if(kind!=='penguin')for(const s of [-1,1]) {
    a.push(s*.191,-.172,1,s*.22);
    if(['cat','fox','raccoon'].includes(kind)){
      a.poly(kind==='raccoon'?ink:fur,night,.021,-.121,.077,.031,-.202,.116,.094);
      a.poly('#fead9c',null,0,-.078,.054,.03,-.133,.081,.047);
    }else{
      a.oval(0,-.062,.101,height,kind==='panda'?ink:fur,night,.019);
      if(kind!=='panda')a.oval(0,-.076,.059,height*.686,'#ffae97');
    }
    a.pop();
  }
  a.oval(0,.002,.319,.266,fur,night,.019);
  if(kind==='cat'||kind==='squirrel')for(let j=-1;j<=1;j++)a.oval(j*.073,-.19,.018,.044,ink,null,0,-.2*j);
  if(kind==='cat'){
    a.box(-.015,-.231,.328,.11,.043,white,night,.014);
    for(let j=-1;j<=1;j++)a.oval(-.016+j*.09,-.296,.083,.061,white);
  }else if(kind==='bear'){
    a.path('M-.324 .026 C-.392 -.473 .393 -.473 .324 .026',null,night,.043);
    for(const s of [-1,1]){
      a.box(s*.315,0,.108,.231,.046,trim,night,.019);
      a.box(s*.319,0,.046,.156,.018,gold);
    }
  }else if(kind==='raccoon'||kind==='bunny'||kind==='penguin'){
    a.oval(0,-.24,.252,.087,trim,night,.019);
    if(kind==='penguin')a.oval(.036,-.336,.057,.062,white,night,.012);
    a.box(0,-.194,.493,.061,.026,kind==='penguin'?gold:night);
    a.box(0,-.242,.094,.051,.014,gold,white,.01);
  }else if(kind==='fox')a.poly(gold,null,0,.178,-.24,.2,-.176,.271,-.163,.195,-.142,.169,-.074,.152,-.138,.083,-.157,.151,-.177);
  if(kind==='raccoon')a.box(0,.023,.344,.047,.012,ink);
  for(const s of [-1,1]){
    if(dark)a.oval(s*.126,.025,.083,.111,ink,null,0,-s*.408);
    if(kind==='penguin')a.oval(s*.096,.036,.128,.16,white);
    if(kind==='cat'||kind==='fox')a.oval(s*.124,.139,.162,.08,white,null,0,-s*.267);
    const blink=w.options.reduced||seat.open?1:clamp((Math.abs((t+.57)%3.617-.1)-.025)/.07,.06,1);
    a.oval(s*.124,.008,.033,.048*blink,'#161f37');
    if(blink>.652)a.oval(s*.124-.009,-.009,.009,.012,white);
    a.oval(s*.207,.081,.039,.019,'#ff988a');
  }
  a.oval(0,.095,.119,.069,white);
  if(kind==='penguin')a.oval(0,.072,.067,.027,gold,night,.011);
  else{
    a.oval(0,.053,.034,.021,kind==='bunny'?trim:night);
    a.path('M-.054 .093 Q-.025 .124 0 .074 Q.024 .123 .054 .093',null,night,.012);
  }
  a.pop();
  a.push(-.036,-.174,1,.173+.065*nod);
  if(kind==='cat'){
    a.oval(0,0,.211,.068,'#ef9837',night,.014);
    for(let j=-1;j<=1;j++)a.oval(j*.08,-.017,.016,.034,'#ffe19b',null,0,-.426);
  }else if(kind==='bunny'||kind==='penguin'){
    a.box(0,0,.29,.168,.019,kind==='bunny'?'#ffd375':'#25527a',night,.015);
    if(kind==='bunny'){a.line(trim,.029,.077,-.071,.077,.071);a.line(ink,.017,-.119,-.027,.035,-.027);}
    else for(let i=-2;i<=2;i++)a.oval(.053*i,.04*Math.sin(i*1.49),.011,.011,i%2?gold:white);
  }else if(kind==='squirrel'){
    a.line(gold,.042,-.051,-.204,-.114,.112);
    a.line(white,.023,-.044,-.228,-.051,-.204);
  }else if(kind==='fox'){
    a.box(0,0,.133,.179,.046,'#fff688',ink,.019);
    a.box(0,-.09,.184,.052,.016,gold,night,.012);
  }else if(kind==='raccoon'){
    a.line('#e5433a',.032,-.063,-.169,-.063,.071);
    a.oval(-.063,-.15,.072,.072,'#ec4242',white,.019);
  }else if(kind==='bear'){
    a.box(0,.042,.316,.126,.025,trim,night,.016);
    a.oval(0,-.024,.156,.043,white,night,.014);
    for(const s of [-1,1])a.line('#bf692c',.026,s*.134,-.139,-s*.09,-.011);
  }else{
    a.oval(-.106,-.023,.043,.044,null,trim,.018);
    a.box(0,0,.213,.124,.054,trim,night,.014);
    a.oval(0,-.049,.1,.033,'#955031',white,.014);
  }
  a.pop();a.pop();
}
