import { HALF, TAU, canvasMap, plaque } from './kit.mjs';

function disc(c,x,y,r,ink){
  c.beginPath();c.arc(x,y,r,0,TAU);c.fillStyle=ink;c.fill();
}
function line(c,d,ink,w=9){
  c.strokeStyle=ink;c.lineWidth=w;c.stroke(new Path2D(d));
}
function petal(c,x,y,r,ink) {
  c.save();c.translate(x,y);c.scale(r,r);
  for(let i=0;i<5;i++){
    c.rotate(TAU/5);
    c.beginPath();c.moveTo(0,0);
    c.bezierCurveTo(-.416,-.38,-.475,-1.001,-.117,-1.005);
    c.lineTo(0,-.885);c.lineTo(.116,-1);
    c.bezierCurveTo(.48,-.99,.411,-.37,0,0);
    c.fillStyle=ink;c.fill();
  }
  c.restore();
}
function wings(c,ink,alt){
  line(c,'M-139 -47 H-16 L72 0 L-16 49 H-139 M-74 0 H72',ink,16);
  for(const x of [19,77]){
    c.beginPath();c.moveTo(x,-72);c.lineTo(x+117,-5);c.lineTo(x+81,-1);c.lineTo(x-13,-54);
    c.closePath();c.fillStyle=alt;c.fill();
    c.beginPath();c.moveTo(x,72);c.lineTo(x+117,5);c.lineTo(x+81,1);c.lineTo(x-13,54);
    c.closePath();c.fill();
  }
}
function blossom(c,ink,alt){
  line(c,'M-169 34 Q-63 72 48 -19 T177 -36 M-66 36 Q-68 12 -102 -22',ink,9);
  for(const [x,y,r,col] of [[-112,-27,34,alt],[-21,18,60,ink],[58,-29,38,alt],[142,8,29,ink]]){
    petal(c,x,y,r,col);disc(c,x,y,r*.172,'#db577d');
  }
  disc(c,-139,-5,9,ink);disc(c,82,39,13,alt);
}
function sun(c,ink,alt) {
  disc(c,0,0,53,alt);
  for(let i=0;i<12;i++){
    c.rotate(TAU/12);
    line(c,'M67 0H86',ink,12);
  }
  line(c,'M-177 -15 H-111 M-154 16 H-108 M110 -15 H155 M110 16 H177',ink,11);
}
function glow(c,ink,alt) {
  c.fillStyle=ink;
  c.fill(new Path2D('M-177 0L-104 -11L-76 -66L-55 -13L-2 0L-55 14L-79 68L-104 13Z'));
  c.fillStyle=alt;
  c.fill(new Path2D('M31 0 L98 -15 L113 -65 L134 -16 L177 0 L133 12 L111 64 L97 14Z'));
  line(c,'M-49 -64 L15 -22 L44 -22 L81 -53 M-49 64 L15 22 L44 22 L81 53',ink,9);
}
function cloud(c,ink,alt) {
  line(c,'M-173 51 H80 A41 41 0 1 0 60 -26 A70 70 0 0 0 -63 -22 A43 43 0 0 0 -126 16 H17 A23 23 0 1 0 -4 -17',ink,13);
  line(c,'M-136 80 H-42 M134 -28 H174 M126 -54 H150',alt,8);
}
function groove(c,ink,alt) {
  for(let i=-7;i<=7;i++) {
    const height=11+Math.abs(Math.cos(i*.519)*Math.cos(.332*i))*68;
    c.fillStyle=Math.abs(i)>4?alt:ink;
    c.beginPath();c.roundRect(i*23-6,-height,12,height*2,6);c.fill();
  }
}
function metro(c,ink,alt) {
  line(c,'M-180 39 H-81 L0 -42 H181',ink,18);
  line(c,'M-181 0 H-128 L-94 -34 H-51',alt,10);
  for(const [x,y] of [[-117,39],[-32,-10],[80,-42],[143,-42]]){
    disc(c,x,y,22,ink);disc(c,x,y,11,'#ec5e38');
  }
  line(c,'M37 14 H136 L162 40 H181',ink,9);
}
function frost(c,ink,alt) {
  c.save();
  for(let j=0;j<6;j++){
    c.rotate(TAU/6);
    line(c,'M0 0 V78 M-23 43 L0 62 L23 43 M-18 18 L0 35 L18 18',ink,9);
  }
  c.restore();
  for(const side of [-1,1]){
    disc(c,111*side,0,13,alt);disc(c,152*side,0,7,ink);
  }
}
const motifs=[wings,blossom,sun,glow,cloud,groove,metro,frost];
export function screenPrint(studio,bar,p) {
  const label=canvasMap(studio,1920,256,(c,w,h)=>{
    const ink=p.i===3?'#322857':'#fffbea';
    const alt=p.i===3?'#fffbd4':['#ffe7a6','#ffdd7d','#ffe689','#fff6ce','#f8eca3','#ffd06e','#ffcf78','#b4eeff'][p.i];
    c.textAlign='center';c.textBaseline='middle';
    c.lineCap='round';c.lineJoin='round';
    c.font='1000 97px Post, sans-serif';c.letterSpacing='8px';
    c.fillStyle=ink;
    c.fillText('KEYCAP POST',w*.5,h*.534,914);
    for(const side of [-1,1]){
      c.save();
      c.translate(w*.5+side*704,h*.5);
      c.scale(-side,1);
      motifs[p.i](c,ink,alt);
      c.restore();
    }
  });
  return plaque(studio,bar,label,0,.005,-.006,5.342,.706,-HALF);
}
