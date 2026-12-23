import { TAU, HALF, blend } from './kit.mjs';

const cream='#fff4d7', red='#ef4333', navy='#243d62', honey='#ffc346', steel='#344968';

export function windowPane(b,p,x,y,z,w,h,lit=false) {
  b.box(p.dark,x,y,z,w+.032,h+.032,.031);
  b.glow(lit||p.night?'#ffdd81':'#82d6e1',x,y,z+.016,w,h,.012);
  b.box(p.face,x,y,z+.027,.016,h,.018);
  b.box(p.face,x,y-h*.53,z+.025,w+.07,.028,.049);
}
export function envelope(b,x,y,z,s,c=cream,ink=red) {
  const g=b.at(x,y,z,0,0,0,s);
  g.round(c,0,0,0,1,.68,.072,.085);
  g.rod(ink,-.435,.255,.045,0,-.096,.046,.044,8);
  g.rod(ink,.435,.255,.045,0,-.096,.046,.044,8);
}
export function clockFace(b,x,y,z,s,c=navy,angle=0) {
  const g=b.at(x,y,z,0,0,0,s);
  g.cyl(c,0,0,0,1,.23,1,24,HALF);
  g.cyl(cream,0,0,.135,.87,.052,.87,24,HALF);
  for (let j=0;j<12;j++) {
    const a=j*TAU/12;
    g.box(c,.71*Math.sin(a),.71*Math.cos(a),.17,.065,.126,.07,0,0,-a);
  }
  g.rod(c,0,0,.201,.55*Math.cos(angle),.55*Math.sin(angle),.201,.056,8);
  g.rod(c,0,0,.22,.37*Math.sin(angle-.3),-.38*Math.cos(angle-.3),.22,.081,8);
  g.cyl(red,0,0,.267,.107,.052,.107,10,HALF);
}
export function orchard(b,p,x,y,z,s=1,style='crown') {
  const g=b.at(x,y,z,0,0,0,s);
  g.cyl('#7f4e36',0,.222,0,.059,.451,.042,8);
  const cold=p.i===7;
  if (style==='pine'||cold) {
    for (let i=0;i<3;i++) {
      const r=.329-i*.061, h=.39+i*.2;
      g.cyl(i===0?p.tree:p.leaf,0,h,0,r,.42-i*.018,.015,8);
      if (cold) g.cyl('#f3fbff',0,h+.049,0,r*.89,.387-i*.018,.017,8);
    }
  } else if (style==='palm') {
    for (let j=0;j<6;j++) {
      const c=g.at(0,.58,0,0,j*TAU/6,0);
      c.ball(j%2===0?p.tree:p.leaf,.197,0,0,.251,.046,.102,0,0,-.13);
      c.ball(j%2===0?p.tree:p.leaf,.378,-.086,0,.131,.031,.069,0,0,-.77);
    }
    g.ball('#905229',.011,.482,.031,.085);
  } else {
    g.ball(p.tree,0,.462,0,.281,.235,.26,0,0,0,9);
    g.ball(p.leaf,.074,.6,-.044,.262,.262,.25,0,0,0,10);
    g.ball(p.leaf,-.167,.544,.06,.17,.17,.179,0,0,0,9);
    g.ball(blend(p.leaf,'#fff5ae',.28),.164,.55,.132,.151,.164,.153,0,0,0,9);
    if (p.i===1) {
      for(let j=0;j<5;j++) g.ball(cream,.036+.173*Math.cos(j*TAU/5),.63+.1*Math.sin(j*TAU/5),.17,.033);
    }
  }
}
export function hedge(b,p,x,y,z,s=1) {
  const g=b.at(x,y,z,0,0,0,s);
  g.ball(p.tree,.06,.09,0,.158,.146,.162,0,0,0,9);
  g.ball(p.leaf,-.12,.099,.026,.128,.129,.126,0,0,0,9);
  g.ball(p.leaf,.186,.069,.057,.092,.093,.085,0,0,0,9);
  g.ball('#ffda56',-.136,.207,.089,.032);
  g.ball('#fff7d7',.122,.21,.041,.034);
}
export function cabin(b,p,x,y,z,s=1,spin=0,variation=0) {
  const home=b.at(x,y,z,0,spin,0,s);
  const roof=[p.roof,p.dark,p.accent,p.tree][variation%4];
  const wall=[p.face,'#ffd68b','#ffe6d4',p.rim][variation%4];
  home.round(wall,0,.224,0,.58,.448,.512,.06);
  home.box(p.dark,0,.033,.002,.6,.066,.529);
  home.cyl(wall,0,.455,0,.385,.25,.04,4,0,Math.PI/4);
  for(const side of [-1,1]) home.box(roof,side*.163,.535,0,.406,.067,.605,0,0,-.576*side);
  home.box(roof,0,.653,0,.075,.058,.625);
  home.box(p.dark,.163,.616,-.109,.082,.242,.104);
  home.box(p.face,.163,.722,-.109,.099,.047,.117);
  home.box(p.dark,-.107,.151,.26,.15,.296,.035);
  home.box(roof,-.107,.152,.28,.105,.26,.017);
  windowPane(home,p,.112,.231,.26,.146,.139,variation===1);
  home.box(p.dark,.29,.207,.014,.02,.166,.164);
  home.glow(p.night?honey:'#77bad1',.304,.207,.014,.012,.131,.128);
  if(p.i===7) for(const side of [-1,1]) home.box('#ffffff',side*.153,.572,.011,.367,.048,.607,0,0,-.576*side);
}
export function parcel(b,x,y,z,s,spin=0,wrap='#efaa5c') {
  const g=b.at(x,y,z,0,spin,0,s);
  g.round(wrap,0,.4,0,1,.8,.79,.078);
  g.box('#fff5c9',0,.401,0,.16,.815,.81);
  g.box('#fff5c9',0,.4,0,1.021,.127,.81);
  g.box('#e84827',.239,.61,.4,.213,.134,.022);
}
export function lamp(b,p,x,y,z,s=1) {
  const g=b.at(x,y,z,0,0,0,s);
  g.cyl(p.dark,0,.056,0,.097,.112,.082,10);
  g.cyl(p.dark,0,.366,0,.043,.569,.029,10);
  g.cyl(p.dark,0,.645,0,.067,.044,.117,10);
  g.cyl('#ffed9c',0,.743,0,.098,.17,.128,8,0,0,0,'light');
  g.cyl(p.dark,0,.876,0,.17,.11,.038,8);
  g.ball(p.gold,0,.942,0,.039);
}
export function banner(b,x,y,z,s=1,c=red,angle=0) {
  const g=b.at(x,y,z,0,angle,0,s);
  g.cyl(steel,0,.576,0,.023,1.15,.021,9);
  g.ball(honey,0,1.16,0,.042);
  g.box(c,.199, .939,.012,.379,.291,.036,0,-.057,-.044);
  g.box(c,.54,.924,.011,.308,.275,.027,0,.079,.063);
  envelope(g,.298,.922,.044,.221,cream,c);
}
export function lighthouse(b,p,x,y,z,s=1) {
  const g=b.at(x,y,z,0,.3,0,s);
  const stripe=p.i===0?red:p.roof;
  g.cyl(p.dark,0,.085,0,.57,.17,.552,24);
  g.cyl(p.face,0,.202,0,.475,.16,.439,24);
  for (let i=0;i<5;i++) g.cyl(i%2?stripe:cream,0,.406+i*.286,0,.438-.031*i,.287,.407-.031*i,28);
  g.cyl(p.dark,0,1.715,0,.421,.116,.43,24);
  g.cyl(cream,0,1.79,0,.418,.057,.413,24);
  g.cyl(steel,0,1.86,0,.278,.124,.253,20);
  g.cyl('#ffe191',0,2.095,0,.245,.365,.248,20,0,0,0,'light');
  g.cyl('#c93421',0,2.31,0,.327,.078,.315,24);
  g.cyl(stripe,0,2.46,0,.313,.254,.044,24);
  g.cyl(steel,0,2.654,0,.026,.22,.019,9);
  g.ball(honey,0,2.773,0,.052);
  g.ring(steel,0,1.987,0,.39,.016,HALF);
  for(let i=0;i<10;i++){
    const a=i*TAU/10;
    g.cyl(steel,.39*Math.sin(a),1.9,.39*Math.cos(a),.012,.187,.012,6);
    if (i%2===0) g.cyl(steel,.245*Math.cos(a),2.09,.245*Math.sin(a),.019,.399,.019,6);
  }
  for(let i=0;i<3;i++) {
    const pane=g.at(0,.386+i*.56,0,0,i*.51-.45,0);
    pane.round(p.dark,0,0,.431-i*.062,.112,.194,.051,.24);
    pane.glow('#ffdb83',0,0,.462-i*.062,.058,.127,.018);
  }
  g.round(p.dark,.119,.211,.448,.16,.247,.085,.11);
  hedge(g,p,.322,.171,.281,.84);
}
export function sortingOffice(b,p,x,y,z,s=1,spin=-.2) {
  const g=b.at(x,y,z,0,spin,0,s);
  g.round(p.dark,0,.055,0,1.57,.11,1.034,.15);
  g.round(p.face,0,.421,0,1.425,.661,.94,.061);
  g.box(p.roof,0,.16,.01,1.44,.11,.962);
  g.cyl(p.face,0,.754,0,.804,.4,.087,4,0,Math.PI/4);
  for(const side of [-1,1]) {
    g.round(p.roof,0,.877,side*.266,1.57,.114,.673,.07,-side*-.522,0,0);
    g.box(p.roof,0,.733,side*.535,1.58,.103,.092);
    for (let i=0;i<13;i++) {
      g.cyl(blend(p.roof,'#ffd1a5',.19),-.719+i*.12,.937,side*.265,.023,.62,.022,7,HALF+side*.522);
    }
    windowPane(g,p,side*.452,.417,.471,.275,.23,true);
    g.box(p.dark,side*.704,.463,.045,.052,.281,.331);
    g.glow('#ffd88a',side*.735,.463,.045,.018,.217,.259);
  }
  g.round(p.roof,0,1.048,0,1.621,.099,.106,.24);
  g.round(p.dark,.476,1.078,-.154,.133,.32,.132,.08);
  g.box(p.face,.476,1.241,-.154,.172,.058,.172);
  g.round(p.dark,0,.36,.481,.32,.508,.088,.045);
  g.box(p.accent,0,.342,.528,.248,.45,.038);
  g.glow('#ffde7a',0,.445,.55,.178,.164,.019);
  g.ball(honey,.072,.303,.565,.023);
  g.box(p.face,0,.101,.59,.497,.089,.204);
  g.box(p.dark,0,.053,.683,.642,.058,.186);
  for (let i=0;i<11;i++) {
    const c=i%2?cream:p.roof;
    g.box(c,(i-5)*.124,.641,.589,.124,.053,.256,.18);
    g.round(c,(i-5)*.124,.588,.714,.123,.099,.036,.24);
  }
  g.cyl(p.dark,0,1.027,.536,.276,.092,.276,24,HALF);
  g.cyl(p.accent,0,1.027,.599,.235,.054,.235,24,HALF);
  envelope(g,0,1.025,.627,.297,cream,p.roof);
  banner(g,-.613,.882,-.238,.74,p.accent,-.38);
  parcel(g,-.593,.124,.618,.244,.05);
  parcel(g,-.363,.129,.643,.181,-.21,'#ed8353');
}

export function tinyBlock(b,p,k,salt=0) {
  const index=k.charCodeAt(0)+salt*7, feature=index%6;
  b.round(p.leaf,0,.018,0,.677,.042,.66,.24);
  if(feature===0||feature===4) {
    cabin(b,p,-.054,.034,-.055,.82,(index%3-1)*.26,index);
    hedge(b,p,.162,.034,.225,.65);
  } else if(feature===1){
    orchard(b,p,.016,.03,-.071,.72,p.i===0?'palm':'crown');
    hedge(b,p,-.191,.033,.165,.64);
  } else if(feature===2) {
    orchard(b,p,-.148,.027,.043,.72,'pine');
    orchard(b,p,.126,.025,-.086,.576,'pine');
    hedge(b,p,.178,.033,.156,.58);
  } else if (feature===3) {
    parcel(b,-.099,.038,.1,.317,.16);
    parcel(b,.162,.04,-.131,.229,-.09,'#ffd871');
    lamp(b,p,-.168,.035,-.187,.65);
  } else {
    hedge(b,p,-.056,.034,-.103,.853);
    hedge(b,p,.098,.034,.142,.702);
    banner(b,-.192,.036,.047,.496,p.accent);
  }
}
