import { TAU } from './kit.mjs';
import { gold, white, night, navy, red } from './ink-art.mjs';

function lantern(a,x,z,p,t){
  a.push(x,z,1,.117*Math.sin(t*2+x));
  a.line(p.dark,.042,0,0,0,.622);
  a.oval(0,.302,.145,.211,'#ec5738',p.dark,.025);
  a.oval(-.017,.302,.078,.191,'#ff9941');
  for(const side of [-1,1])a.box(0,.302+side*.192,.15,.041,.016,gold,p.dark,.016);
  a.line(gold,.034,0,.51,0,.683);
  a.pop();
}

function harbour(a,p,t){
  a.push(-5.071,-2.16,.981);
  a.oval(0,0,.779,.156,'#1234564d');
  a.box(0,-.034,1.054,.141,.038,p.face,p.dark);
  for(let i=0;i<3;i++){
    a.push(0,-.185-i*.467,1-i*.118);
    a.box(0,-.162,.813,.516,.012,p.face,p.dark,.04);
    for(const x of [-.283,0,.283])a.box(x,-.18,.089,.259,.022,x?red:p.dark);
    a.box(0,-.417,.988,.077,.006,gold,p.dark,.029);
    a.path('M-.768-.521Q-.451-.444 0-.844Q.451-.444 .768-.521Q.59-.381 .408-.381H-.408Q-.59-.381-.768-.521',p.roof,p.dark,.038);
    a.path('M-.737-.51Q0-.387 .739-.51',null,gold,.033);
    a.pop();
  }
  a.line(p.dark,.052,0,-1.739,0,-2.044);
  a.oval(0,-2.039,.068,.068,gold,p.dark,.028);
  a.pop();
  a.line(p.dark,.066,-3.699,-2.165,-3.699,-3.27,-3.166,-3.27);
  lantern(a,-3.283,-3.24,p,t);
}

function glowwood(a,p,t){
  for(let i=0;i<2;i++){
    a.push(i?-4.137:-5.468,-2.131,i?.758:1.16);
    a.oval(0,0,.584,.135,'#11193775');
    a.box(0,-.435,.789,1.051,.283,white,p.dark,.04);
    a.box(.185,-.501,.271,.969,.13,'#adb5ea');
    a.path('M-.221 .034V-.231A.221 .215 0 0 1 .221-.231V.034Z',p.dark);
    a.oval(0,-.635,.154,.154,gold,p.dark,.037);
    a.line(p.dark,.032,-.135,-.623,.135,-.623);
    a.line(p.dark,.032,0,-.747,0,-.51);
    a.oval(-.04,-1.047,.642,.185,'#e8dac9',p.dark,.034);
    a.path('M-.728-1.15C-.66-1.783-.22-1.93-.02-1.93C.402-1.93 .743-1.637 .743-1.123Q.731-.871 0-.907Q-.725-.882-.728-1.15Z',i?'#da63a8':p.leaf,p.dark,.038);
    for(const [x,y,r]of [[-.502,-1.259,.112],[-.284,-1.631,.126],[.054,-1.372,.152],[.35,-1.691,.103],[.516,-1.235,.103]])a.oval(x,y,r,r*.714,white);
    a.pop();
  }
  a.path('M-5.326-3.026Q-4.432-2.312-3.181-3.066',null,p.dark,.03);
  for(let i=0;i<8;i++){
    const x=-5.31+i*.3,z=-3.037+.347*Math.sin(i*.44),r=.062+.021*Math.cos(i+t*2.13);
    a.oval(x,z,r*2,r*2,'#fef87859');a.oval(x,z,r,r,white,gold,.015);
  }
}

function observatory(a,p,t){
  a.push(-5.017,-2.22,.934);
  a.oval(0,.011,.948,.139,'#23547652');
  a.box(0,-.378,1.4,.811,.071,p.roof,p.dark,.039);
  for(const j of [-1,0,1])a.box(j*.404,-.391,.219,.381,.047,'#ffd289',p.dark,.03);
  a.path('M-.736-.805A.736 .759 0 0 1 .736-.805Z',white,p.dark,.033);
  a.path('M-.122-1.558Q.255-1.383 .276-.801',null,p.dark,.065);
  a.box(0,-.78,1.61,.133,.038,p.dark);
  a.push(.207,-1.124,1,-.808+.042*Math.sin(t*.37));
  a.box(.495,0,1.118,.314,.133,p.digit,p.dark,.037);
  a.box(.79,0,.103,.386,.033,p.accent,p.dark,.023);
  a.box(1.026,0,.314,.397,.042,p.dark);
  a.oval(1.163,0,.076,.181,p.shell,p.dark,.038);
  a.oval(1.171,-.051,.038,.073,white);a.pop();
  a.push(-.66,.019,.635);
  a.oval(0,-.31,.35,.348,white,p.dark);
  a.oval(0,-.778,.258,.258,white,p.dark);
  a.box(0,-.545,.543,.122,.067,p.accent,p.dark);
  for(const i of [-1,1])a.oval(i*.097,-.812,.034,.034,p.dark);
  a.poly('#f3701e',p.dark,.021,-.033,-.773,.296,-.742,-.033,-.694);
  a.box(0,-.991,.67,.117,.031,navy);
  a.box(0,-1.134,.4,.292,.061,navy);
  a.pop();a.pop();
}

function records(a,p,t) {
  a.push(-5.034,-2.341,.975);
  a.box(.657,-.49,1.874,1.164,.107,p.dark,night,.041);
  for(let i=0;i<6;i++){
    const peak=2+Math.floor(3*(.5+.5*Math.sin(t*3.68+i*.931)));
    for(let j=0;j<peak;j++)a.box(.518+i*.177,-.206-j*.196,.15,.129,.018,j===3?red:j===2?'#ff8c53':gold);
  }
  a.push(-.201,-.766,.874,t*1.813);
  a.oval(0,0,1,1,p.dark,night,.031);
  for(let i=0;i<5;i++)a.oval(0,0,.453+i*.117,.453+i*.117,null,i===3?'#878aa4':'#474759',.031);
  a.oval(0,0,.364,.364,p.accent);a.oval(0,0,.079,.079,gold);
  a.envelope(0,-.213,.291,p.roof);
  a.pop();
  a.line(p.dark,.136,.743,-1.59,.54,-.74,.124,-.452);
  a.line(white,.068,.743,-1.59,.54,-.74,.124,-.452);
  a.oval(.743,-1.59,.145,.145,p.roof,p.dark);
  a.oval(.124,-.452,.097,.072,gold,p.dark);
  a.pop();
}

function mill(a,p,t){
  a.push(-5.078,-2.095,.909);
  a.oval(0,0,.626,.139,'#78382b54');
  a.poly(p.face,p.dark,.03,-.548,0,-.35,-1.573,.35,-1.573,.548,0);
  a.box(0,-.177,.28,.385,.069,p.dark);
  a.poly(p.roof,p.dark,.041,-.568,-1.475,0,-1.917,.531,-1.475);
  a.push(0,-1.182,1,t*.575);
  for(let i=0;i<4;i++){
    a.push(0,0,1,i*TAU*.25);
    a.box(.544,0,1.132,.067,.034,p.dark);
    a.box(.717,-.14,.821,.286,.017,white,p.dark,.039);
    for(let k=0;k<3;k++)a.line(p.dark,.028,.511+.205*k,-.261,.511+.205*k,-.007);
    a.box(1.035,-.14,.132,.227,.017,p.roof);
    a.pop();
  }
  a.oval(0,0,.146,.146,gold,p.dark,.06);
  a.pop();
  for(let i=0;i<3;i++){
    a.push(.343+i*.321,-.04,1,.125*Math.sin(t+i));
    a.line(p.tree,.058,0,0,0,-.247);
    a.oval(0,-.264,.14,.14,'#ffb335',p.dark);
    a.oval(0,-.264,.062,.062,'#923b1b');
    a.pop();
  }
  a.pop();
}
function lighthouse(a,p,t){
  a.push(-5.495,-2.195,.816);
  a.oval(0,0,.642,.183,'#23334949');
  a.poly(white,night,.032,-.422,0,-.243,-1.32,.243,-1.32,.422,0);
  for(let i=0;i<2;i++)a.box(0,-.261-i*.521,.739-i*.124,.224,.021,p.roof);
  a.box(.045,-.484,.109,.196,.049,night);
  a.box(0,-1.237,.824,.162,.03,p.dark);
  a.oval(0,-1.566,.493+.053*Math.sin(t*2),.431,'#ffffbe47');
  a.box(0,-1.588,.611,.537,.106,gold,night,.047);
  a.box(0,-1.59,.531,.401,.081,'#ffefb4');
  for(let i=-1;i<=1;i++)a.box(i*.226,-1.59,.046,.532,.008,p.dark);
  a.poly(p.roof,night,.04,-.447,-1.805,0,-2.11,.447,-1.805);
  a.line(navy,.048,0,-2.084,0,-2.294);a.oval(0,-2.338,.073,.073,gold);
  a.pop();
}
function station(a,p,t) {
  a.push(-.69,-2.582,1);
  a.box(0,-.411,3.834,.943,.056,p.face,p.dark,.036);
  for(const j of [-3,-2,-1,0,1,2,3])a.box(.539*j,-.44,.291,.539,.032,j?'#9ad7e6':p.dark,p.dark,.022);
  a.box(0,-.869,4.008,.207,.061,p.roof,p.dark,.037);
  a.oval(0,-.933,.338,.338,white,p.dark,.062);
  for(let i=0;i<12;i++)a.oval(.262*Math.sin(i*TAU/12),-.933+.262*Math.cos(i*TAU/12),.019,.019,p.dark);
  a.line(p.dark,.04,-.104,-1.022,0,-.933,.077,-1.142);
  a.line(red,.012,0,-.933,.213*Math.sin(t*.3),-.933-.213*Math.cos(t*.3));
  a.oval(0,-.933,.039,.039,red);a.pop();
  for(let j=0;j<5;j++){
    const x=[-5.169,-3.727,2.146,3.572,4.683][j];
    a.push(x,-2.48,.861+.163*Math.sin(j*3.915));
    a.box(0,-.521,.156,.979,.054,'#824234');
    for(let i=0;i<7;i++){
      const u=i*2.43;
      a.oval(Math.sin(u)*.374,-.911+Math.cos(u)*.381,.413,.353,i%3?p.leaf:p.tree);
    }
    for(let i=0;i<13;i++){
      const u=i*2.22;
      a.oval(Math.sin(u)*.47,-.918+Math.cos(u)*.45,.068,.053,i%3?white:gold);
    }
    a.pop();
  }
}
function nightLine(a,p,t) {
  for(let j=0;j<13;j++){
    const x=-5.409+j*.901,n=3+Math.floor(4.88*(.5+.5*Math.cos(j*4.311)));
    const base=-2.486;
    a.box(x,base-n*.122,.855,n*.249,.045,j%3?p.dark:'#1b406a',night,.026);
    a.box(x,base-n*.244,.579,.239,.032,night);
    if(n>4){
      a.box(x+.113,base-n*.244-.161,.035,.398,.017,night);
      a.oval(x+.113,base-n*.244-.36,.056,.056,Math.sin(t*2+j)>-.27?p.accent:'#9e5544');
    }
    for(let i=0;i<3;i++)for(let k=0;k<n-1;k++){
      const lit=(k*17+i*7+j*24)%16;
      const color=lit<6?'#284067':lit<9?'#ffd68d':lit<11?'#ff94ae':'#9ceaff';
      a.box(x-.229+.23*i,base-.178-k*.243,.142,.132,.021,color);
    }
  }
}
function express(a,p,t) {
  const dusk=p.i===6;
  const x=Math.sin(t*.467+.334)*(dusk?4.167:3.513);
  const line=dusk?'#4dbdeb':p.roof;
  a.box(0,-2.199,11.956,.171,.069,p.dark);
  for(let j=0;j<40;j++)a.box(-5.812+j*.298,-2.186,.069,.141,.01,'#dfc6a0');
  a.line(white,.031,-5.916,-2.194,5.916,-2.194);
  a.box(x,-2.416,2.62,.143,.02,night);
  for(let i=-1;i<=1;i++) {
    a.push(x+i*1.133,-2.302,1);
    for(const dir of [-1,1]){
      a.oval(dir*.317,.054,.092,.092,night);
      a.oval(dir*.317,.054,.046,.046,p.shell);
    }
    a.box(0,-.216,1.087,.507,.112,dusk?p.shell:p.face,p.dark,.037);
    a.box(0,-.435,1.061,.119,.054,line,p.dark,.026);
    a.box(0,-.071,1.052,.095,.027,line);
    for(let j=-1;j<=1;j++)a.box(j*.307,-.241,.257,.203,.036,dusk?'#a2f3ff':'#59aecb',p.dark,.021);
    if(i)a.oval(i*.422,-.074,.069,.062,gold,white,.014);
    a.pop();
  }
}

const views=[lighthouse,station,mill,glowwood,harbour,records,nightLine,observatory];
export function landmark(a,p,t) {
  views[p.i](a,p,t);
  if(p.i===1||p.i===6)express(a,p,t);
}
