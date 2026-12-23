import * as T from 'three';
import { canvasMap, TAU, shadowObject } from './kit.mjs';
import { surface } from './surfaces.mjs';

function circle(c,x,y,r,tone){
  c.beginPath();c.arc(x,y,r,0,TAU);c.fillStyle=tone;c.fill();
}
function stroke(c,d,tone,size){
  c.strokeStyle=tone;c.lineWidth=size;
  c.stroke(new Path2D(d));
}
function flower(c,x,y,s,ink,line) {
  c.save();c.translate(x,y);c.scale(s,s);
  for(let j=0;j<5;j++){
    c.rotate(TAU/5);
    c.beginPath();c.ellipse(0,19,13,23,0,0,TAU);c.fillStyle=ink;c.fill();
  }
  circle(c,0,0,11,line);
  c.restore();
}
function bay(c,{line,hull}) {
  stroke(c,'M179 -509C310 -221 154 30 185 220S265 405 264 542',line,47);
  stroke(c,'M157 -509C288 -221 132 30 163 220S243 405 242 542',hull,8);
  stroke(c,'M104 -507C243 -181 95 30 141 219S221 405 220 542','#ffc044',7);
  for(let k=0;k<3;k++)stroke(c,'M70 '+(126+25*k)+'l27 13 27 -13',hull,10);
}
function petal(c,{line,hull}){
  stroke(c,'M253 -500C175 -300 285 29 201 251S69 376 123 511',line,26);
  stroke(c,'M228 -500C150 -300 260 29 176 251S44 376 98 511','#ed568e',8);
  flower(c,129,157,.988,'#ffecdc','#f37299');
  flower(c,94,219,.528,hull,line);
  flower(c,162,88,.474,line,hull);
  for(let j=0;j<13;j++)circle(c,214+13*Math.sin(j*.577),j*53-395,7,line);
}
function speed(c,{line,hull}) {
  c.fillStyle=hull;
  c.fill(new Path2D('M70 -50H148L107 418L19 506L82 316Z'));
  c.fillStyle=line;
  c.fill(new Path2D('M149 -45H210L173 347L118 406Z'));
  for(let j=-8;j<=8;j++)for(let i=0;i<2;i++){
    c.fillStyle=(j+i)%2===0?'#fff4d0':hull;
    c.fillRect(222+i*23,23*j,23,23);
  }
  stroke(c,'M230 -470L89 -99L123 -155',line,31);
}
function lightning(c,{hull,line}){
  c.fillStyle=hull;c.fill(new Path2D('M167 -510L76 123L133 76L64 440L198 285L316 57L296 -389Z'));
  c.fillStyle=line;
  c.fill(new Path2D('M217 -399L112 211L167 168L83 410L254 87L156 153Z'));
  for(let j=0;j<6;j++){
    const y=-223+j*53;
    stroke(c,'M219 '+y+'l54 16','#afe7fb',13);
  }
  stroke(c,'M62 272L105 35','#9be748',8);
}
function jade(c,{line,hull}){
  for(let i=0;i<3;i++) {
    c.save();c.translate(i*18,i*14);
    stroke(c,'M209 -425 C304 -222 98 -148 184 -62 C275 34 259 152 155 252 Q86 321 191 482',
      [hull,line,'#fff8ca'][i],24);
    c.restore();
  }
  for(const [x,y,r] of [[110,129,43],[76,211,17],[148,51,18]]){
    circle(c,x,y,r,line);circle(c,x,y,r*.72,'#fff9db');circle(c,x,y,r*.433,hull);
  }
}
function stereo(c,{line,hull}){
  c.fillStyle=hull;c.fillRect(169,-538,147,1063);
  c.fillStyle=line;c.fillRect(146,-538,12,1063);
  for(let i=-13;i<16;i++){
    const n=Math.abs(Math.sin(i*.773)*Math.cos(i*.39));
    c.fillStyle=i%3?'#ff7353':line;
    c.fillRect(179,34*i,7+72*n,15);
  }
  for(let i=0;i<4;i++){
    const y=116+i*28;
    stroke(c,'M77 '+y+'l45 0',i%2?line:'#fff0c1',10);
  }
}
function nightTrain(c,{line,hull}){
  stroke(c,'M229 -527 V-127 L141 -39 V231 L46 326 V519',hull,97);
  stroke(c,'M229 -527 V-127 L141 -39 V231 L46 326 V519',line,18);
  for(const [x,y] of [[229,-200],[141,109],[141,206],[89,283]]){
    circle(c,x,y,22,line);circle(c,x,y,12,hull);
  }
  stroke(c,'M191 24 V241 L93 339 V536','#ff7258',11);
}
function snow(c,{line,hull}){
  stroke(c,'M178 -541 Q303 -120 182 239 L134 509','#b7cbe2',25);
  stroke(c,'M156 -541 Q281 -120 160 239 L112 509',hull,8);
  stroke(c,'M122 -541 Q247 -120 136 239 L88 509',line,16);
  c.save();c.translate(109,170);
  for(let j=0;j<6;j++){
    c.rotate(Math.PI/3);
    stroke(c,'M0 0V49 M-17 26L0 39L17 26',hull,6);
  }
  c.restore();
}
const masks=[bay,petal,speed,lightning,jade,stereo,nightTrain,snow];

export function livery(studio,f,index) {
  const map=canvasMap(studio,600,1080,(c,w,h)=>{
    c.fillStyle=f.body;c.fillRect(0,0,w,h);
    c.lineCap='round';c.lineJoin='round';
    for(const side of [-1,1]) {
      c.save();c.translate(300,540);c.scale(side,1);
      masks[index](c,f);
      c.restore();
      c.save();
      c.translate(300+side*108,540+343);
      c.fillStyle=[0,4,6,7].includes(index)?f.hull:'#fffcf2';
      c.strokeStyle=[0,4,6,7].includes(index)?'#fdfbe8':f.hull;
      c.lineWidth=6;
      if(side===1){
        c.font='1000 60px Post, sans-serif';c.textAlign='center';c.textBaseline='middle';
        const num='0'+(index+1);
        c.strokeText(num,0,0);c.fillText(num,0,0);
      }else {
        c.fillStyle='#fffbe4';
        c.beginPath();c.roundRect(-37,-26,74,52,7);c.fill();
        stroke(c,'M-31 -15L0 7L31 -15',f.hull,7);
      }
      c.restore();
    }
  });
  const paint=studio.own(surface('lacquer'));
  paint.map=map;
  return paint;
}

export function cladding(studio,parent,geo,paint) {
  const p=geo.attributes.position,uv=[];
  for(let i=0;i<p.count;i++)uv.push(.5+p.getX(i)/1.2,.5-p.getZ(i)/2.16);
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  const mesh=shadowObject(new T.Mesh(studio.own(geo),paint));
  parent.add(mesh);
  return mesh;
}
