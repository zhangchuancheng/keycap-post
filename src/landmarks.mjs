import * as T from 'three';
import { group, TAU, HALF, seeded, slab, gradientDisc, canvasMap, plaque } from './kit.mjs';
import { cabin, orchard, hedge, lighthouse, clockFace, banner, windowPane, parcel, lamp, envelope } from './architecture.mjs';

const milk='#fff8e6',yellow='#ffcb44',copper='#ca552b',red='#e83d30';

function fence(g,p,x1,x2,z,y=.9) {
  for(let i=0;i<=Math.ceil((x2-x1)/.417);i++){
    const x=Math.min(x2,x1+.417*i);
    g.cyl(p.dark,x,y+.128,z,.024,.256,.024,10);
    g.cyl(p.rim,x,y+.258,z,.03,.028,.03,10);
  }
  for(const h of [.088,.203])g.rod(p.rim,x1,y+h,z,x2,y+h,z,.015,7);
}

function stationTerminal(g,p,x,y,z,s) {
  const b=g.at(x,y,z,0,-.173,0,s);
  b.round(p.rim,0,.463,0,1.006,.928,.645,.165);
  b.round(p.dark,0,.511,.233,.911,.77,.278,.16);
  clockFace(b,0,.52,.388,.317,p.shell,.891);
  b.round(p.accent,0,.991,0,.751,.187,.399,.122);
  b.cyl(p.dark,.276,1.312,0,.027,.601,.021,8);
  b.ball(p.gold,.276,1.622,0,.077);
  b.glow('#7fe7d2',-.351,.107,.34,.158,.04,.015);
  b.glow('#fa9f56',-.119,.107,.34,.158,.04,.015);
}
function warehouse(b,p,x,y,z,s,angle,tone) {
  const g=b.at(x,y,z,0,angle,0,s);
  g.round(tone,0,.353,0,.654,.704,.615,.116);
  g.box(p.dark,0,.055,0,.675,.066,.637);
  g.round(p.rim,0,.754,0,.702,.16,.68,.129);
  g.round(p.shell,0,.83,0,.621,.044,.586,.15);
  for (const side of [-1,1]) {
    windowPane(g,p,side*.136,.531,.318,.138,.176,true);
    g.box(p.dark,side*.332,.421,.023,.022,.199,.16);
  }
  g.round(p.dark,0,.177,.315,.313,.283,.054,.08);
  for(let j=-2;j<3;j++) {
    const tile=j%2===0?p.roof:milk;
    g.box(tile,j*.117,.354,.392,.119,.05,.212,.211);
    g.round(tile,j*.117,.291,.488,.116,.085,.04,.23);
  }
  g.cyl(p.dark,.161,.981,-.07,.091,.26,.091,14);
  g.cyl(tone,.161,1.123,-.07,.116,.044,.116,14);
}
function maritime(d,g){
  const p=d.p;
  lighthouse(g,p,-5.46,.906,-2.38,.96);
  banner(g,-4.72,.881,-2.438,.85,p.accent,.18);
  cabin(g,p,-4.053,.893,-2.577,1.034,.069,1);
  orchard(g,p,-3.367,.893,-2.6,1.012,'palm');
  warehouse(g,p,-2.624,.893,-2.604,.86,.077,p.face);
  cabin(g,p,-1.955,.893,-2.591,1.054,-.042,0);
  hedge(g,p,-3.104,.893,-2.275,.866);
  // The post office's playful wall of little signal pennants.
  for(const side of [-1,1]) {
    g.cyl(p.dark,side*1.383,1.405,-2.455,.026,1.076,.026,9);
    g.ball(p.gold,side*1.383,1.972,-2.455,.044);
  }
  for(let j=0;j<12;j++){
    const x=-1.38+2.76*j/12, end=x+2.76/12;
    const h=1.71+x*x*.113,u=1.71+end*end*.113;
    g.rod(p.dark,x,h,-2.455,end,u,-2.455,.012,6);
    g.cyl([milk,p.accent,p.shell,yellow][j%4],x+.121,(h+u)*.5-.11,-2.454,.018,.209,.111,4,0,Math.PI/4);
  }
  for(let j=-2;j<=2;j++) parcel(g,j*.423,.912,-2.552,.321+.073*(j%2),j*.16,j%2===0?'#fac66b':'#f79347');
  parcel(g,-.054,1.154,-2.559,.321,-.09);
  lamp(g,p,1.131,.901,-2.47,.737);
  hedge(g,p,-1.162,.891,-2.552,.825);
  warehouse(g,p,1.991,.89,-2.613,.931,-.105,'#ffe6b8');
  cabin(g,p,2.78,.893,-2.588,1.21,-.152,0);
  cabin(g,p,3.623,.893,-2.58,1.052,-.067,3);
  orchard(g,p,4.36,.895,-2.57,1.26,'pine');
  hedge(g,p,4.118,.889,-2.326,.96);
  stationTerminal(g,p,5.373,.89,-2.38,1);
  const lampGlow=d.halo(-5.46,2.932,-2.38,.817,'#ffdf65',.58);
  d.each(t=>{lampGlow.material.opacity=.45+.41*Math.pow(.5+.5*Math.sin(t*1.16),6);});
}

function cherry(g,p,x,y,z,s=1) {
  const b=g.at(x,y,z,0,s*7,0,s);
  b.cyl('#673449',0,.375,0,.108,.751,.07,8);
  for (const side of [-1,1]) b.rod('#673449',0,.37,0,side*.249,.768,.046,.051);
  const tones=['#d95b86','#f889af','#ffb6c9','#ffc6d2','#ff9cba'];
  b.ball(tones[0],0,.796,.008,.475,.31,.39);
  for(let j=0;j<7;j++) {
    const a=j*TAU/7;
    const x=.307*Math.sin(a),z=.268*Math.cos(a),y=.901+.111*Math.sin(a*3);
    b.ball(tones[1+j%3],x,y,z,.284,.293,.28,0,0,0,10);
    b.ball(milk,x+.063,y+.201,z+.139,.051);
  }
  b.ball(tones[3],-.057,1.251,.044,.367,.27,.273);
  b.ball(tones[2],.131,1.16,-.226,.311,.296,.31);
}

function track(b,p,y,z) {
  b.round(p.dark,0,y,z,11.41,.083,.598,.039);
  for (let j=0;j<45;j++) b.box('#96706a',-5.576+j*.251,y+.058,z,.106,.059,.517);
  for (let sign of [-1,1]) b.box('#ecdabd',0,y+.096,z+sign*.151,11.29,.046,.043);
}
function railway(d,g,metro=false) {
  const p=d.p, y=metro?1.388:.991, z=metro?-2.179:-2.297;
  if (metro) for(let j=-5;j<6;j++) {
    g.box(p.dark,j,y-.257,z,.139,.517,.44);
    g.glow('#ffbb83',j,y-.195,z+.223,.084,.026,.021);
  }
  track(g,p,y,z);
  const base=d.studio.shape(d.root,0,y+.133,z);
  for (let j=-1;j<=1;j++) {
    const car=base.at(j*(metro?1.294:1.123),0,0);
    const w=metro?1.235:1.065;
    const c=metro?'#a1d6ee':'#ffefe2', stripe=metro?'#1a639a':p.accent;
    car.round(c,0,.328,0,w,.444,.475,.172);
    car.round(stripe,0,.16,0,w+.015,.167,.487,.167);
    car.round(metro?p.dark:p.roof,0,.567,0,w-.03,.11,.494,.258);
    car.box(p.dark,0,.074,0,w+.106,.058,.3);
    for(let i=-1;i<=1;i++) {
      car.round(p.dark,i*.326,.382,.237,.257,.178,.041,.126);
      car.glow(metro?'#9af6ff':i===-1?'#ffb864':'#73b7d6',i*.326,.382,.261,.201,.13,.018);
      if(i===0)car.box(p.dark,0,.374,.276,.017,.153,.015);
    }
    for(const side of [-1,1]){
      car.cyl(p.dark,side*.338,.079,0,.087,.408,.089,12,HALF);
      car.cyl(p.rim,side*.338,.079,.207,.044,.018,.045,10,HALF);
      car.box(p.dark,side*w*.488,.349,0,.037,.192,.316);
      car.glow('#fff7ae',side*w*.509,.217,.111,.025,.061,.065);
      car.glow('#fff7ae',side*w*.509,.217,-.111,.025,.061,.065);
    }
    if(!metro&&j===0) {
      car.cyl(p.dark,0,.668,0,.063,.128,.081,12);
      car.round(yellow,0,.74,0,.32,.048,.26,.15);
    }
  }
  const train=base.seal();
  d.each(t=>{
    train.position.x=(metro?3.593:3.939)*Math.sin(t*(metro?.487:.368)+.43);
    train.position.y=y+.134+.009*Math.sin(t*14);
  });
}
function blossom(d,g) {
  const p=d.p;
  for (const [x,s] of [[-5.233,1.416],[-4.28,.796],[2.92,.88],[5.048,1.37]])cherry(g,p,x,.904,-2.828,s);
  for(const x of [-3.461,-1.05,1.088,3.644]) lamp(g,p,x,.901,-2.83,1.157);
  const b=g.at(-.743,.89,-2.907,0,0,0,1);
  b.round(p.face,0,.671,0,3.867,1.343,.413,.076);
  for(let i=-3;i<=3;i++)windowPane(b,p,i*.509,.683,.2,.306,.454,i%3===0);
  b.round(p.roof,0,1.325,.002,4.19,.213,.731,.115);
  b.box(milk,0,1.226,.38,4.037,.074,.051);
  clockFace(b,0,1.147,.438,.369,p.dark,1.227);
  for (const sign of [-1,1]) {
    b.box(p.dark,sign*1.83,1.518,.011,.17,.293,.171);
    b.box(p.accent,sign*1.83,1.681,.011,.2,.045,.204);
  }
  railway(d,g);
}
function windmill(d,g,x,z,s,lean) {
  const p=d.p,b=g.at(x,.892,z,0,lean,0,s);
  b.cyl(p.face,0,.733,0,.465,1.46,.282,16);
  b.cyl(p.roof,0,.118,0,.478,.221,.46,16);
  b.cyl(p.dark,0,1.401,0,.416,.055,.412,16);
  b.cyl(p.roof,0,1.62,0,.417,.417,.027,16);
  b.cyl(p.dark,0,1.32,.338,.096,.349,.096,12,HALF);
  b.round(p.dark,0,.242,.427,.139,.286,.051,.184);
  windowPane(b,p,.134,.633,.363,.124,.172,true);
  const frame=group(d.root,x,.892,z);frame.rotation.y=lean;frame.scale.setScalar(s);
  const wheel=d.studio.shape(frame,0,1.32,.519);
  for(let j=0;j<4;j++) {
    const k=wheel.at(0,0,0,0,0,j*HALF);
    k.box('#773222',0,.51,0,.054,1.02,.056);
    k.box('#ffedb9',.137,.661,0,.231,.71,.042);
    k.box('#ee5431',.137,.95,.002,.242,.143,.047);
    k.box(copper,.255,.65,.003,.027,.732,.054);
    for(let v=0;v<4;v++) k.box(copper,.141,.316+v*.142,.025,.236,.019,.016);
  }
  wheel.cyl(p.dark,0,0,.026,.128,.128,.128,18,HALF);
  wheel.cyl(p.gold,0,0,.092,.083,.07,.061,14,HALF);
  const spinner=wheel.seal();
  d.each(t=>{spinner.rotation.z=lean*32-.37-t*(.63+Math.abs(lean));});
  hedge(b,p,-.37,.015,.24,.89);
}
function dahlias(b,p,x,z,s=1) {
  const g=b.at(x,.886,z,0,0,0,s);
  g.round('#6e9d54',0,.034,0,.75,.095,.549,.287);
  for(let i=-1;i<=1;i++){
    const k=g.at(i*.216,.024,i===0?-.085:.087);
    k.cyl('#435f35',0,.158,0,.021,.311,.018,6);
    k.ball('#78aa3d',.046,.146,0,.139,.048,.052,0,0,.51,9);
    k.cyl('#ffb208',0,.343,0,.132,.056,.132,14,HALF-.258);
    k.cyl('#8e4026',0,.366,.039,.061,.037,.061,12,HALF-.258);
  }
}
function sunset(d,g) {
  const p=d.p;
  windmill(d,g,-4.994,-2.559,1.13,.15);
  windmill(d,g,2.604,-2.612,.816,-.214);
  windmill(d,g,4.746,-2.552,.974,-.156);
  for(const [x,f] of [[-3.82,1],[-2.194,1],[-1.281,0],[-.07,1],[.655,1],[1.352,0],[3.638,1]]) {
    if(f)dahlias(g,p,x,-2.515,.864+.186*Math.cos(x*4));else orchard(g,p,x,.9,-2.66,.966);
  }
  cabin(g,p,-2.991,.891,-2.579,1.002,-.085,0);
  fence(g,p,-3.789,1.388,-2.182);
}
function mushroom(g,p,x,y,z,s,cap) {
  const b=g.at(x,y,z,0,.11,0,s);
  b.cyl('#e4d5fa',0,.45,0,.291,.905,.199,14);
  b.ball('#fed59b',0,.85,0,.533,.134,.536);
  b.ball(cap,0,1.017,0,.557,.322,.559,0,0,0,18);
  for(let i=0;i<8;i++) {
    const a=i*TAU/8;
    b.ball('#ffefbf',.418*Math.cos(a),1.212,.42*Math.sin(a),.077,.066,.079,0,0,0,9,'light');
  }
  b.ball('#fff0bd',-.07,1.314,0,.132,.052,.132,0,0,0,12,'light');
  b.round(p.dark,0,.187,.268,.218,.402,.082,.37);
  b.round('#ffed9b',0,.168,.283,.148,.302,.091,.31);
  b.cyl(p.dark,.019,.584,.241,.112,.076,.112,12,HALF);
  b.cyl('#ffd873',.019,.584,.288,.081,.046,.081,12,HALF,0,0,'light');
  b.box(p.dark,.019,.584,.326,.021,.197,.028);
  hedge(b,p,.235,.022,.159,.584);
}
function glowwood(d,g) {
  const p=d.p;
  const tones=['#8753ec','#a2e559','#f77cb2','#18c3b5'];
  for (const [x,v,s] of [[-5.076,1,1.725],[-4.141,2,.67],[-2.28,0,.991],[-1.381,3,.748],[.423,1,1.117],
    [2.117,2,1.432],[4.826,0,1.582],[5.666,3,.64]]) {
    mushroom(g,p,x,.9,-2.618,s,tones[v]);
    d.halo(x,.92+.575*s,-2.587+.323*s,.445*s,'#ffe875',.57);
  }
  for(const x of [-3.346,-.562,1.227,3.283,3.913]) {
    orchard(g,p,x,.89,-2.514,1.312+.218*Math.sin(x*46),'pine');
    hedge(g,p,x-.236,.909,-2.374,.93);
  }
  for(let j=0;j<3;j++) {
    const a=g.at(-5.294+j*3.53,.937,-2.085);
    a.cyl(p.dark,0,.533,0,.024,1.066,.023,7);
    if(j===2) a.cyl(p.dark,3.53,.533,0,.024,1.066,.023,7);
    for(let i=0;i<10;i++) {
      const x=i*.353;
      const h=v=>.495+.162*(v-1.739)**2;
      a.rod(p.dark,x,h(x),0,x+.353,h(x+.353),0,.011,6);
      a.ball(i%2?'#8fffe4':'#ffeca0',x,h(x)-.049,0,.043,.063,.044,0,0,0,8,'light');
    }
  }
}

function lantern(b,x,y,z,s=.1) {
  const g=b.at(x,y,z,0,0,0,s);
  g.cyl('#7d2926',0,1.774,0,.079,.93,.079,7);
  g.ball('#f3421e',0,0,0,1,1.31,1,0,0,0,12);
  for(const sign of [-1,1]) {
    g.cyl('#f6a728',0,sign*1.176,0,.57,.264,.57,10);
    g.ring('#ff7730',0,sign*.537,0,.934,.049,HALF);
  }
  g.cyl('#ffb342',0,-1.655,0,.116,.943,.272,7);
}
function pagoda(g,p,x,y,z,s,levels=3) {
  const b=g.at(x,y,z,0,-.087,0,s);
  b.cyl('#f1d3a0',0,.108,0,.641,.214,.519,8);
  for(let j=0;j<levels;j++) {
    const c=b.at(0,.22+j*.529,0,0,0,0,1-j*.066);
    c.box('#ffefc4',0,.242,0,.634,.474,.575);
    c.box('#b3361f',0,.11,0,.66,.065,.591);
    for(const side of [-1,1]) {
      c.box('#8a251b',side*.275,.219,.302,.058,.451,.066);
      c.box('#8a251b',side*.275,.219,-.301,.058,.451,.066);
      windowPane(c,p,side*.112,.227,.301,.127,.209,true);
    }
    c.cyl(p.roof,0,.544,0,.758,.281,.369,4,0,Math.PI/4);
    c.box('#e1ab5d',0,.422,0,1.073,.043,1.069);
    c.box(p.dark,0,.469,0,1.01,.051,1.012);
    for(const u of [-1,1]) for(const v of [-1,1]){
      c.rod(p.roof,u*.396,.459,v*.396,u*.596,.59,v*.597,.049);
      c.ball(p.gold,u*.591,.603,v*.589,.049);
    }
  }
  const yy=.22+(levels-1)*.529;
  b.cyl(p.roof,0,yy+.714,0,.359,.441,.037,4,0,Math.PI/4);
  b.cyl(p.dark,0,yy+1,0,.026,.343,.026,8);
  b.ball(p.gold,0,yy+1.171,0,.067);
}
function moonBridge(g,p,x,y,z,s=1) {
  const b=g.at(x,y,z,0,0,0,s);
  const r=1.204,n=22;
  for (let i=0;i<n;i++) {
    const angle=(i+.5)/n*Math.PI;
    const step=b.at(r*Math.cos(angle),r*.679*Math.sin(angle),0,0,0,Math.atan2(.679*Math.cos(angle),-Math.sin(angle)));
    step.box('#eed4a9',0,0,0,.196,.183,.516);
  }
  for(const side of [-1,1]){
    for(let i=0;i<16;i++) {
      const x=(i/16-.5)*2.873, xx=x+.18;
      const top=v=>1.17-.36*v*v;
      b.rod('#d64527',x,top(x),side*.25,xx,top(xx),side*.25,.041,9);
      if (i%2===0) b.box('#d64527',x,top(x)-.134,side*.25,.052,.461,.053);
    }
  }
}
function jade(d,g) {
  const p=d.p;
  pagoda(g,p,-5.106,.88,-2.635,.94,3);
  pagoda(g,p,4.919,.89,-2.565,.876,2);
  moonBridge(g,p,.041,.907,-2.524,1.03);
  for (let j=0;j<4;j++) {
    const x=-3.911+Math.floor(j/2)*6.939+(j%2)*.83;
    orchard(g,p,x,.9,-2.575,1.218+(j%2)*.228,'crown');
    hedge(g,p,x+.318,.9,-2.428,.881);
  }
  for(const side of [-1,1]) {
    const sign=g.at(side*2.135,.896,-2.543);
    sign.cyl(p.dark,0,.836,0,.038,1.67,.044,9);
    sign.box('#86341f',0,1.538,0,.898,.072,.068);
    sign.ball(yellow,0,1.689,0,.064);
    for(const shift of [-1,1]) lantern(sign,shift*.344,1.269,0,.127);
    sign.box('#b3522f',0,.2,0,.139,.433,.149);
    hedge(sign,p,.221,.017,.025,.74);
  }
}
function gear(d,x,y,z,size,rate,c) {
  const b=d.studio.shape(d.root,x,y,z);
  b.ring(c,0,0,0,size*.808,size*.121,0,0,0,26);
  for (let j=0;j<16;j++) {
    const a=j*TAU/16;
    b.box(c,size*.933*Math.cos(a),size*.933*Math.sin(a),0,size*.236,size*.179,size*.197,0,0,a);
    if ((j%4)===0) b.box(c,size*.388*Math.cos(a),size*.388*Math.sin(a),0,size*.731,size*.14,size*.142,0,0,a);
  }
  b.cyl('#253246',0,0,0,size*.294,size*.326,size*.286,16,HALF);
  b.cyl('#c96b36',0,0,size*.221,size*.124,size*.156,size*.126,10,HALF);
  const rotor=b.seal();
  d.each(t=>rotor.rotation.z=t*rate);
}
function vinyl(d,g,p,x,y,z,scale,tilt=-.27) {
  const parent=group(d.root,x,y,z);parent.rotation.set(tilt,.142,.054);parent.scale.setScalar(scale);
  const b=d.studio.shape(parent);
  b.cyl('#14192b',0,0,0,.96,.086,.96,44,HALF);
  for (let i=0;i<5;i++) b.ring('#36465f',0,0,.056,.453+.092*i,.019,0,0,0,40);
  b.cyl('#e8382a',0,0,.068,.34,.056,.34,24,HALF);
  b.cyl('#ffeb9b',0,0,.109,.119,.036,.118,16,HALF);
  envelope(b,0,.221,.101,.165);
  const disc=b.seal();
  d.each(t=>disc.rotation.z=-t*1.75);
  const arm=d.studio.shape(parent);
  arm.rod('#f8dab1',.98,.641,.207,.842,-.117,.202,.051);
  arm.rod('#f8dab1',.842,-.117,.202,.496,-.339,.181,.053);
  arm.round(red,.502,-.342,.188,.168,.093,.155,.111,0,0,.35);
  arm.cyl('#48556c',.98,.656,.18,.173,.312,.173,16,HALF);
  arm.seal();
  g.round(p.dark,x,y-.649*scale,z-.156,.992*scale,.712*scale,.43,.157);
}
function beats(d,g) {
  const p=d.p;
  vinyl(d,g,p,-4.838,1.913,-2.64,.953,-.277);
  gear(d,4.741,1.765,-2.62,.825,.566,'#eca965');
  gear(d,3.583,1.467,-2.424,.491,-.929,p.roof);
  gear(d,5.68,1.29,-2.444,.292,-1.469,'#f9694a');
  for(const x of [3.592,4.749,5.683]) g.cyl(p.dark,x,1.169,-2.708,.098,.92,.097,10);
  const b=g.at(-.152,.926,-2.638);
  b.round('#252a37',0,.589,0,5.474,1.114,.56,.099);
  b.round('#151b2e',0,.589,.285,5.268,.925,.089,.114);
  for(let j=0;j<20;j++) {
    const key=d.studio.shape(d.root,-2.605+.258*j,1.12,-2.287);
    for(let q=0;q<7;q++) key.glow(q>4?'#fa6645':q>2?'#ffb557':'#ffe39e',0,.056+.105*q,0,.169,.069,.039);
    const rod=key.seal(false);
    d.each(t=>{
      const f=d.spectrum?d.spectrum[j]:Math.abs(Math.sin(t*3.07+j*.417)*Math.cos(j*1.95+t*2.07));
      rod.scale.y=.15+.93*f;
    });
  }
  for(const x of [-3.371,2.95]){
    g.round(p.dark,x,1.432,-2.634,.712,1.058,.618,.084);
    for(const i of [0,1]) {
      const y=1.18+i*.483;
      g.cyl(p.roof,x,y,-2.288,.235,.128,.235,24,HALF);
      g.cyl('#272538',x,y,-2.218,.199,.07,.168,24,HALF);
      g.cyl(milk,x,y,-2.182,.083,.067,.087,14,HALF);
    }
  }
}
function tower(b,p,x,y,z,h,w,variant) {
  const g=b.at(x,y,z),tone=['#254c79','#2b3053','#355574','#19405e'][variant%4];
  g.round(tone,0,h*.5,0,w,h,.49,.053);
  g.round('#192939',0,h+.021,0,w*1.02,.108,.507,.083);
  g.box(p.dark,-.01,h+.113,.01,w*.615,.166,.306);
  const floors=Math.floor(h/.187);
  const r=seeded(variant*237+89);
  for(let i=0;i<floors;i++) for(let j=-1;j<=1;j++){
    const c=r()<.42?'#172c4e':variant%3==0?'#ffbc67':variant%3==1?'#80ecff':'#ffc6c3';
    g.glow(c,w*j*.27,.132+i*.184,.259,w*.171,.082,.012);
    if(j===0)g.glow(c,w*.5,.132+i*.184,0,.021,.083,.228);
  }
  if(variant%3===0){
    g.cyl(p.rim,.058,h+.296,0,.021,.36,.021,7);
    g.ball('#ff5c42',.058,h+.509,0,.054,.052,.052,0,0,0,8,'light');
  }
}
function metro(d,g) {
  const p=d.p;
  const heights=[1.08,1.68,2.43,1.54,1.108,1.608,.997,.777,1.25,.911,1.33,1.893,1.119,2.331,1.718,1.287,1.663];
  for(let j=0;j<heights.length;j++) tower(g,p,-5.692+j*.711,.895,-2.795,heights[j],.653,j);
  railway(d,g,true);
  // Narrow number-pad district, integral with the wider case.
  for (let j=0;j<5;j++) {
    const z=-1.63+j*.857;
    for (const side of [-1,1]) {
      const x=side*6.543;
      g.geo(slab(.418,.749,.314,.077,.035),j===4?p.shell:'#26355b',x,.82,z);
      g.glow(j%2?'#ff7154':'#54dafa',x,.982,z,.13,.028,.373);
    }
  }
}
function observatory(d,g,x,y,z,s=1){
  const p=d.p;
  const b=g.at(x,y,z,0,0,0,s);
  b.cyl('#4976aa',0,.468,0,.624,.942,.524,24);
  b.cyl('#f2f6fa',0,.84,0,.674,.21,.657,24);
  b.cyl('#233c67',0,.938,0,.665,.096,.657,24);
  for(let i=0;i<10;i++) {
    const wall=b.at(0,0,0,0,i*TAU/10);
    wall.round(p.dark,0,.439,.576,.137,.354,.053,.125);
    wall.glow('#ffcc66',0,.44,.61,.104,.283,.017);
  }
  const parent=group(d.root,x,y,z);parent.scale.setScalar(s);
  const motion=d.studio.shape(parent);
  motion.ball(milk,0,.99,0,.641,.607,.641,0,0,0,26);
  motion.ball('#243d64',0,.998,0,.176,.633,.654,0,0,0,24);
  const tube=motion.at(0,1.338,.286,-.674);
  tube.cyl('#282e4e',0,0,.467,.191,1.163,.191,20,HALF);
  tube.cyl('#9db3d5',0,0,.337,.226,.62,.218,20,HALF);
  tube.cyl(p.accent,0,0,.717,.213,.068,.214,20,HALF);
  tube.cyl('#243960',0,0,1.029,.238,.159,.239,20,HALF);
  tube.cyl('#3481bb',0,0,1.121,.165,.036,.169,20,HALF);
  tube.ball('#bbf5ff',.072,.061,1.151,.054,.054,.026);
  const deck=motion.seal();
  d.each(t=>{deck.rotation.y=.881+.478*Math.sin(.521*t);});
}
function snow(d,g) {
  const p=d.p,r=seeded(569);
  observatory(d,g,-4.999,.896,-2.487,1.065);
  observatory(d,g,4.714,.893,-2.565,.836);
  for(let j=0;j<10;j++){
    const x=-3.844+j*.781;
    if(j===2||j===6||j===7)cabin(g,p,x,.895,-2.538,.984+r()*.39,.17-r()*.329,j);
    else orchard(g,p,x,.896,-2.571,.966+.677*r(),'pine');
    g.ball('#f0fbff',x,.901,-2.472,.499,.136,.377);
  }
  for(const x of [-1.647,2.03]) lamp(g,p,x,.902,-2.227,1.111);
}

function sideControls(d,g) {
  const p=d.p;
  const x=5.482,y=1.276,z=-1.506;
  if ([0,1].includes(p.i)) {
    const b=g.at(x,y,z);
    b.round(p.dark,0,.054,0,1.193,.13,.67,.179);
    const oled=canvasMap(d.studio,512,256,ctx=>{
      ctx.fillStyle='#122d50';ctx.fillRect(0,0,512,256);
      ctx.textAlign='center';
      ctx.fillStyle='#92e1da';ctx.font='1000 39px Post,sans-serif';
      ctx.fillText(p.i?'Express':'Ferry',256,61);
      ctx.fillStyle='#fff4c8';ctx.font='1000 114px Post,sans-serif';
      ctx.fillText(p.i?'03:28':'02:17',256,177);
      ctx.fillStyle='#f2764d';ctx.fillRect(40,208,432,12);
      ctx.fillStyle='#fff9df';ctx.fillRect(42,208,123,12);
    });
    plaque(d.studio,d.root,oled,x,y+.123,z,1.072,.527,-HALF);
  } else {
    const k=d.studio.shape(d.root,x,y,z);
    k.cyl(p.dark,0,.024,0,.341,.053,.346,32);
    k.cyl(p.accent,0,.079,0,.334,.071,.335,32);
    k.cyl(p.shell,0,.199,0,.302,.208,.286,32);
    for(let j=0;j<24;j++) {
      const a=j*TAU/24;
      k.cyl(p.dark,.295*Math.sin(a),.207,.295*Math.cos(a),.016,.17,.015,7);
    }
    k.cyl(p.dark,0,.311,0,.305,.061,.296,32);
    k.cyl(p.rim,0,.352,0,.267,.028,.267,32);
    k.box(p.dark,0,.378,-.174,.033,.027,.132);
    k.cyl(p.accent,0,.382,0,.039,.012,.039,12);
    const rotary=k.seal();
    d.each(t=>{rotary.rotation.y=-.39+1.264*Math.sin(.537*t);});
  }
  const b=g.at(5.737,1.205,-.493);
  if(p.i===3||p.i===4) {
    for(let j=0;j<4;j++) {
      b.round(p.dark,0,.014,(j-1.5)*.147,.56,.061,.109,.147);
      b.glow([p.accent,p.leaf,p.rim,milk][j],0,.051,(j-1.5)*.147,.475,.023,.057);
    }
  }else{
    const stem=b.at(0,0,0,-HALF);
    envelope(stem,0,0,0,.48,milk,p.dark);
  }
}
export class Landmarks {
  constructor(studio,parent,p) {
    this.studio=studio;this.root=group(parent);this.p=p;
    this.motion=[];
    const base=studio.shape(this.root);
    [maritime,blossom,sunset,glowwood,jade,beats,metro,snow][p.i](this,base);
    sideControls(this,base);
    base.seal();
  }
  each(fn){this.motion.push(fn);}
  halo(x,y,z,w,c,a) {
    const obj=gradientDisc(this.studio,this.root,c,a);
    obj.position.set(x,y,z);
    obj.scale.setScalar(w);
    obj.material.blending=T.AdditiveBlending;
    obj.material.depthTest=false;
    this.each((_,cam,occlude)=>{
      obj.material.depthTest=occlude;
      obj.quaternion.copy(cam.quaternion);
    });
    return obj;
  }
  tick(t,camera,occlude=false){
    for(const fn of this.motion)fn(t,camera,occlude);
  }
}
export function localGarden(b,p,k) {
  const j=k.charCodeAt(0)+p.i;
  switch(p.i){
    case 1:
      if (j%2===0){cherry(b,p,0,.021,-.065,.466);return true;}
      break;
    case 2:
      if (j%3===0){dahlias(b.at(0,-.653,0,0,0,0,.77),p,0,-.02,.96);return true;}
      break;
    case 3:
      mushroom(b,p,.014,.035,-.067,.43,['#b2ed54','#f376ae','#30c8cd'][j%3]);return true;
    case 4:
      if(j%3===1){
        b.cyl(p.dark,-.108,.341,0,.026,.662,.02,7);
        b.rod('#bb5b38',-.175,.618,0,.228,.618,0,.027);
        lantern(b,.144,.373,0,.112);hedge(b,p,-.014,.032,.127,.821);return true;
      } break;
    case 5:
      if(j%2===1){
        b.round(p.dark,0,.275,0,.463,.514,.336,.125);
        b.cyl(p.accent,0,.274,.168,.181,.075,.181,16,HALF);
        b.cyl('#16293a',0,.274,.206,.147,.041,.139,18,HALF);
        b.cyl('#8994aa',0,.274,.236,.063,.04,.061,12,HALF);return true;
      } break;
    case 6:
      tower(b,p,0,.027,0,.402,.379,j);return true;
    case 7:
      if(j%2===0) {
        b.ball('#effaff',0,.209,.003,.194);
        b.ball('#f9feff',0,.467,.002,.134);
        for(const side of [-1,1])b.ball(p.dark,side*.051,.492,.12,.017);
        b.cyl('#e87526',0,.468,.168,.029,.091,.006,7,HALF);
        b.cyl(p.accent,0,.382,0,.154,.058,.147,14);
        b.cyl(p.dark,0,.596,0,.172,.024,.171,14);
        b.cyl(p.dark,0,.643,0,.108,.11,.106,14);
        return true;
      } break;
  }
  return false;
}
