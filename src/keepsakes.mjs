import * as T from 'three';
import { canvasMap, HALF, TAU, slab, seeded, gradientDisc, group } from './kit.mjs';

const brass='#edaf57', cream='#fff1cb', navy='#283454';
function floor(studio,parent) {
  const random=seeded(311);
  const timber=canvasMap(studio,1536,768,(c,w)=>{
    for(let i=0;i<8;i++){
      const y=i*96;
      c.fillStyle=['#ba7651','#b36a4a','#b9714d','#ad6847'][i%4];
      c.fillRect(0,y,w,96);
      c.fillStyle='#5633399c';
      c.fillRect(0,y,w,2);
      c.fillStyle='#ffcf94aa';
      c.fillRect(0,y+2,w,1.5);
      c.save();c.beginPath();c.rect(0,y+3,w,92);c.clip();
      for(let j=0;j<160;j++){
        const x=-180+w*random(),start=y+94*random();
        const a=random()*14-7,b=random()*12-6;
        c.beginPath();c.moveTo(x,start);
        c.bezierCurveTo(x+159,start+a,x+289,start+b,x+485,start+.3*b);
        c.lineWidth=.41+random()**4*2.46;
        c.strokeStyle=j%2?'#58242c29':'#fff2ac29';c.stroke();
      }
      for(let j=0;j<3;j++){
        const x=w*random(),oy=y+87*random();
        for(let r=0;r<4;r++){
          c.beginPath();c.ellipse(x,oy,5+13*r,2+3*r,.021,0,TAU);
          c.lineWidth=r?.9:4;c.strokeStyle='#76312f42';c.stroke();
        }
      }
      c.restore();
    }
  });
  timber.wrapS=timber.wrapT=T.RepeatWrapping;timber.repeat.set(5.4,7.02);
  const wood=new T.Mesh(studio.own(new T.PlaneGeometry(160,104)),
    studio.own(new T.MeshStandardMaterial({map:timber,roughness:.66})));
  wood.rotation.x=-HALF;wood.position.set(0,-.213,38.7);wood.receiveShadow=true;
  parent.add(wood);
  const pad=studio.shape(parent,.65,-.125,0);
  pad.geo(slab(19.14,10.17,.19,.846,.068),'#183452',0,0,0);
  pad.geo(slab(19.06,10.082,.032,.8,.012),brass,0,.081,0);
  pad.seal();
}

function stationery(b) {
  for(let i=0;i<4;i++) {
    const book=b.at(-9.42,.31+i*.643,-6.578,0,.133-.077*i+(i%2)*.124);
    const c=['#273954','#994031','#228690','#e76736'][i];
    book.geo(slab(6.73,4.52,.573,.124),c,0,0,0);
    book.geo(slab(6.52,4.429,.38,.064),cream,.124,0,0);
    book.round(c,-3.08,0,0,.558,.59,4.46,.206);
    book.box('#8d5437',-2.515,.24,-.12,.092,.119,4.26);
    book.box(brass,0,.28,0,3.48,.062,1.64);
    for(let j=0;j<5;j++)book.box(c,0,.316,j*.213-.426,2.68-j*.26,.019,.061);
    for(let j=0;j<4;j++)book.box('#c58c69',0,-.141+.098*j,2.21,5.92,.021,.014);
    if(i===1||i===3)book.box(i>2?'#b22324':'#eb7035',1.86,0,2.47,.418,.089,1.24);
  }
  for(let i=0;i<4;i++) {
    const cut=b.at(-11.01,.052+.071*i,2.02,0,.32-i*.145);
    cut.geo(slab(3.37,5.18,.057,.073,.012),i%2?cream:'#f8d798',0,0,0);
    for(let j=0;j<12;j++)cut.box('#76adbc',0,.034,-1.52+j*.294,2.84,.006,.03);
    cut.box('#e2725a',-1.14,.034,.21,.026,.006,4.46);
    if(i===3){
      for(let j=0;j<3;j++){
        const st=cut.at(-.89+.89*j,.047,-1.985,0,.107*j);
        st.box('#fff8d5',0,0,0,.791,.014,.681);
        st.box(['#e53b2c','#287791','#d99726'][j],0,.013,0,.698,.016,.588);
        st.cyl(cream,0,.036,0,.182,.014);
      }
    }
  }
  const pen=b.at(-10.2,.468,2.38,0,-.414);
  pen.cyl('#ffa923',0,0,0,.149,3.85,.149,6,HALF);
  pen.cyl('#ffd8a8',0,0,2.155,.15,.477,.038,12,HALF);
  pen.cyl(navy,0,0,2.459,.043,.144,.005,10,HALF);
  pen.cyl('#a4babb',0,0,-1.989,.161,.284,.16,18,HALF);
  pen.cyl('#ed654f',0,0,-2.301,.147,.349,.147,17,HALF);
  for(let i=0;i<3;i++) {
    const mail=b.at(8.197,.031+i*.065,6.96,0,.529-i*.181);
    mail.geo(slab(5.47,2.7,.06,.104,.012),['#cee9e3','#fadbaa',cream][i],0,0,0);
    for(let j=0;j<16;j++)for(const s of [-1,1])
      mail.box(j%2?'#d73727':'#25679c',-2.446+.326*j,.038,s*1.205,.186,.009,.195,0,.405);
    mail.rod('#c48762',-2.566,.038,-1.025,0,.038,.497,.021);
    mail.rod('#c48762',2.566,.038,-1.025,0,.038,.497,.021);
    mail.cyl('#c62c26',0,.082,.524,.325,.111,.314,17);
    mail.ring('#902b23',0,.139,.524,.224,.036,HALF);
    mail.ball('#ec4230',0,.139,.518,.134,.023,.127);
  }
}

function houseplant(b,x,z,size=1) {
  const p=b.at(x,0,z,0,.331,0,size);
  p.cyl('#ab5448',0,.104,0,1.52,.226,1.58,32);
  p.cyl('#ee8042',0,1.137,0,1.08,1.976,1.519,32);
  p.cyl('#fec372',0,1.952,0,1.568,.414,1.631,32);
  p.cyl('#5a3536',0,2.162,0,1.47,.027,1.464,32);
  p.ring(cream,0,1.49,0,1.433,.055,HALF,0,0,32);
  const r=seeded(154);
  for(let i=0;i<19;i++){
    const leaf=p.at(0,2.11,0,0,i*2.39);
    const x=1.03+r()*.716, y=1.14+r()*2.47;
    const c=['#218067','#2a9f6c','#84bc57','#579947','#287358'][i%5];
    leaf.rod('#3d7c4b',0,0,0,x*.91,y-.283,0,.062);
    const stem=leaf.at(x*.929,y-.236,0,.132*r(),.01,-.81-r()*.87);
    stem.ball(c,0,.352,0,.174,.967,.55,.099);
    stem.rod('#adc75e',-.134,-.38,0,-.178,1.12,0,.018);
    if(i%4===1)stem.ball('#a3d55d',.012,.279,.096,.163,.38,.41);
  }
  for(let i=0;i<14;i++){
    const a=i*2.39;
    const d=.87+r()*.411;
    p.ball(i%2?'#c58459':'#956849',d*Math.sin(a),2.155,d*Math.cos(a),.16,.123,.11);
  }
}

function lamp(b) {
  const p=b.at(-4.21,0,-8.06);
  p.cyl(navy,0,.163,0,1.516,.323,1.517,32);
  p.cyl('#c6502b',0,.421,0,1.533,.252,1.231,32);
  p.cyl(brass,0,.571,0,.629,.143,.514,32);
  p.rod(navy,0,.571,0,-1.2,4.61,.106,.262,12);
  p.rod(brass,.311,.571,0,-.896,4.61,.106,.065,12);
  p.cyl(navy,-1.02,4.61,.106,.441,.388,.441,18,HALF);
  p.cyl(brass,-1.02,4.61,.324,.224,.177,.224,16,HALF);
  p.rod(navy,-1.02,4.61,.106,2.41,5.85,.306,.19,12);
  p.rod(brass,-1.02,4.3,.106,2.41,5.54,.306,.071,12);
  const h=p.at(2.41,5.716,.306,-.36,0,.37);
  h.cyl('#fa5b2a',0,-.854,0,1.422,1.384,.634,36);
  h.cyl('#e44926',0,.096,0,.601,.662,.49,26);
  h.ring(brass,0,-1.51,0,1.422,.079,HALF,0,0,32);
  h.cyl('#ffe49a',0,-1.534,0,1.39,.026,1.374,32,0,0,0,'light');
  h.ball('#fff5c6',0,-1.55,0,.689,.436,.681,0,0,0,20,'light');
  h.cyl(navy,0,.451,0,.361,.148,.351,19);
}

function tea(studio,parent,b){
  const p=b.at(9.76,.015,-6.98,0,-.43);
  p.cyl('#613a31',0,.079,0,1.862,.149,1.853,40);
  p.cyl('#e5a05d',0,.162,0,1.817,.054,1.815,40);
  p.cyl('#dae7d8',0,.353,0,1.247,.31,1.419,40);
  p.cyl('#f3eed0',0,1.717,0,1.41,2.46,1.509,44,0,0,0,'enamel');
  p.ring('#16667a',0,2.942,0,1.433,.101,HALF,0,0,44);
  p.ring('#ed7e29',0,.688,0,1.401,.081,HALF,0,0,44);
  p.ring('#faf3d9',1.711,1.619,0,.78,.213,0,0,0,22,'enamel');
  p.ring('#247889',0,2.854,0,1.502,.067,HALF,0,0,44);
  p.cyl('#753833',0,2.964,0,1.362,.029,1.358,40);
  p.ring('#d68944',0,2.987,0,1.182,.115,HALF,0,0,40);
  p.cyl('#e89954',0,2.986,0,1.158,.017,1.16,40);
  p.ball(cream,-.247,2.993,-.16,.394,.047,.453);
  p.ball(cream,.247,2.993,-.16,.394,.047,.453);
  p.ball(cream,0,2.993,.131,.486,.048,.556);
  p.ball('#f3ba79',0,3.01,.021,.319,.038,.341);
  p.cyl('#25879a',0,1.758,1.451,.73,.127,.694,32,HALF);
  p.box(cream,0,1.744,1.532,.899,.585,.053);
  for(const s of [-1,1])p.rod('#dd4435',0,1.662,1.563,.45*s,2.037,1.563,.038);
  const steam=Array.from({length:11},()=>{
    const s=gradientDisc(studio,parent,'#ffeac6',.17);
    return s;
  });
  return (t,camera)=>steam.forEach((s,i)=>{
    const a=(i/steam.length+t*.45)%1;
    s.position.set(9.78+.323*Math.sin(i*2.39+t*2.05)-a*.43,3.14+a*2.95,-6.91+Math.cos(i*1.45)*.264);
    s.scale.set(.59+a*.742,.566+a*1.73,1);s.quaternion.copy(camera.quaternion);
    s.material.opacity=.23*Math.sin(a*Math.PI);
  });
}

function windowLights(b){
  b.box('#272640',0,-1.01,-13,80,2.1,1.232);
  b.box('#161937',0,15,-13.21,80,30,.421);
  const r=seeded(200);
  for(let j=0;j<61;j++){
    const x=r()*74-37,y=1+r()*11.1;
    b.glow(['#ffe99e','#c3ecff','#ef844c'][j%3],x,y,-12.85,.082+r()*.12,.071+r()*.17,.235);
  }
  for(let j=0;j<6;j++){
    const y=1.86+.34*Math.sin(j*5);
    b.box('#573c42',-32+j*12.64,14,-12.025,.646,28,1.15);
    for(let k=0;k<10;k++) {
      const p=b.at(-29+j*12+k*1.15,y+2*Math.abs(.5-k*.1)**2+Math.sin(k*.28+j),-11.44);
      p.ball(k%2?'#ffe39c':'#fa9e61',0,0,0,.111,.164,.111,0,0,0,7,'light');
    }
  }
  b.box('#492c35',0,.442,-11.976,80,.886,2.23);
  b.box('#eb9654',0,.961,-11.976,80,.15,2.28);
}
export function keepsakes(w) {
  const studio=w.studio, root=group(w.scene);
  w.env.surface.material.uniforms.desk.value=1;
  w.env.back.visible=false;
  w.scene.fog.color.set('#443758');
  w.scene.children.filter(n=>n.isHemisphereLight).forEach(n=>{n.color.set('#c1ccf7');n.groundColor.set('#9e6b8d');n.intensity=1.44;});
  w.env.sun.color.set('#ffdbac');
  w.env.sun.position.set(-6.97,11.52,-4.21);
  w.env.sun.intensity=1.872;
  const glow=new T.PointLight('#ffc06a',45,18,1.728);
  glow.position.set(-1.15,3.49,-6.23);
  const softbox=new T.DirectionalLight('#ffebe0',.921);
  softbox.position.set(0,2,7);
  w.scene.add(glow,softbox);
  floor(studio,root);
  const b=studio.shape(root,0,-.211,0);
  windowLights(b);stationery(b);lamp(b);
  houseplant(b,4.781,-8.131,1.08);
  houseplant(b,-14.164,-3.813,1.17);
  houseplant(b,14.35,3.64,1.21);
  const steam=tea(studio,root,b);
  b.seal();
  return steam;
}
