import { CITIES } from './routes.mjs';
import { RESIDENTS } from './residents.mjs';
import { localDay } from './camera-book.mjs';

// One hand-drawn rubber stamp per guest. The guestbook, not the selected
// island, decides which signatures appear at full strength on the print.
const stamps=[
  'M-20 10Q-19 -3 5 -16Q19 -23 20 -10Q19 2 -5 16Q-19 23 -20 10ZM-12 0l6 5M-4 -8l6 6M5 -13l6 6',
  'M-21 -13H21V-5Q13 0 21 5V13H-21V5Q-13 0 -21 -5ZM7 -12V-8M7 -2V2M7 8V12M-10 0H0',
  'M0 -9Q0 -19 8 -20M-19 -5Q0 -19 19 -5V2H-19ZM-14 4Q-13 16 0 20Q13 16 14 4M-9 4L-7 10',
  'M-10 -13Q-4 -26 4 -18Q10 -15 8 -13M-15 -12H15L10 -7V12H-10V-7ZM-14 16H14M-4 5Q-6 2 1 -4Q10 8 0 8Q-2 8 -4 5',
  'M-18 -3H11Q11 14 -3 14Q-17 14 -18 -3ZM11 -1Q23 -4 18 6Q16 9 10 9M-18 18H14M-7 -9Q-11 -13 -6 -18M2 -9Q-2 -13 3 -18',
  'M-17 4V-1A17 17 0 0 1 17 -1V4M-18 -1Q-23 5 -18 13L-10 15V1ZM18 -1Q23 5 18 13L10 15V1Z',
  'M-14 10V-11Q-14 -17 -6 -17H6Q14 -17 14 -11V10ZM-13 -3H13M0 -16V-3M-9 4H-7M7 4H9M-8 11L-15 20M8 11L15 20M-11 17H11',
  'M0 -19L5 -6L19 -6L8 3L12 17L0 9L-12 17L-8 3L-19 -6L-5 -6Z',
];

function signature(c,i,seen) {
  const r=RESIDENTS[i],p=CITIES[i];
  c.save();
  c.translate(632+i*171.5,1304+[2,-6,3,-5,2,-4,0,-3][i]);
  c.rotate([-.106,.085,-.119,.057,.082,-.049,.101,-.086][i]);
  c.lineCap=c.lineJoin='round';
  c.fillStyle=c.strokeStyle=seen?p.ink:'#a8a391';
  if(!seen)c.setLineDash([4,9]);
  c.lineWidth=seen?4:2.8;
  c.beginPath();c.arc(0,0,52,0,2*Math.PI);c.stroke();
  c.setLineDash([]);
  if(seen){
    c.lineWidth=1.55;
    c.beginPath();c.arc(0,0,45,0,2*Math.PI);c.stroke();
    c.save();
    c.scale(1.48,1.48);
    c.lineWidth=2.8;
    c.stroke(new Path2D(stamps[i]));
    c.restore();
  }else{
    c.font='1000 34px Post, sans-serif';
    c.fillText('0'+(i+1),0,2);
  }
  c.font='37px Kuai, sans-serif';
  c.fillText(r.name,0,87);
  c.restore();
}

function stationery(c,city,mask,date) {
  c.fillStyle='#fff9e9';
  c.fillRect(0,0,2048,1484);
  c.lineWidth=11;c.setLineDash([31,31]);
  c.strokeStyle='#de4c31';c.strokeRect(17,17,2014,1450);
  c.lineDashOffset=31;c.strokeStyle='#247598';c.strokeRect(17,17,2014,1450);
  c.setLineDash([]);c.lineDashOffset=0;
  c.strokeStyle='#dfdac6';c.lineWidth=3;
  c.strokeRect(53.5,53.5,1941,1139);
  c.beginPath();c.moveTo(520,1235);c.lineTo(520,1424);c.stroke();
  c.textBaseline='middle';
  c.fillStyle='#d44931';c.font='1000 24px Post, sans-serif';
  c.fillText('K E Y C A P    P O S T     /     0'+(city+1),75,1255);
  c.fillStyle='#193854';c.font='72px Kuai, sans-serif';
  c.fillText('八岛合影',70,1327);
  c.fillStyle=CITIES[city].ink;
  c.font='800 32px Post, "Microsoft YaHei", sans-serif';
  c.fillText(CITIES[city].name+'    ·    '+date,76,1401);
  c.textAlign='center';
  for(let i=0;i<8;i++)signature(c,i,mask&1<<i);
}

export function groupPrint(w,book) {
  const sheet=document.createElement('canvas');
  sheet.width=2048;sheet.height=1484;
  const c=sheet.getContext('2d');
  stationery(c,w.city,book.extras.visits||0,localDay());
  const width=1936,height=1134;
  w.visit.print=true;
  try {
    if(w.flat)w.size(width,height,1);
    else{
      w.camera.aspect=w.aspect=width/height;
      w.renderer.setPixelRatio(1);
      w.renderer.setSize(width,height,false);
      w.lens.resize(w.options.quality==='high');
    }
    w.update(0);
    c.drawImage(w.canvas,56,56,width,height);
  } finally {
    w.visit.print=false;
    w.resize();
    w.update(0);
  }
  return new Promise((resolve,reject)=>sheet.toBlob(b=>b?resolve(b):reject(Error('PNG export failed')),'image/png'));
}
