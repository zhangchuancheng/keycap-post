import { CITIES } from './routes.mjs';
import { stocks,localDay,printSize } from './camera-book.mjs';

// Preview and print share these physical proportions. No controls, focus rings
// or touch pointers are copied into a print.
function airmail(c,w,h,city,img,day) {
  const u=Math.min(w,h)/1000;
  const p=CITIES[city],border=22*u;
  const pad=43*u,tail=(w>h?108:141)*u;
  c.fillStyle='#fff7e0';
  c.fillRect(0,0,w,border);c.fillRect(0,0,border,h);c.fillRect(w-border,0,border,h);
  c.fillRect(0,h-tail,w,tail);
  c.lineWidth=8*u;c.setLineDash([26*u,26*u]);
  for(const [color,offset]of [['#dd4835',0],['#2b789b',26]]) {
    c.lineDashOffset=offset*u;c.strokeStyle=color;
    c.strokeRect(9*u,9*u,w-18*u,h-18*u);
  }
  c.setLineDash([]);c.lineDashOffset=0;
  c.textBaseline='middle';c.fillStyle='#163453';
  c.textAlign='left';
  c.font=(w<h?58:54)*u+'px Kuai, sans-serif';
  c.fillText(p.name,pad,h-tail*.562);
  const margin=pad+195*u;
  c.fillStyle=p.ink;
  c.font='1000 '+26*u+'px Post, sans-serif';
  c.fillText(p.english.toUpperCase(),margin,h-tail*.682,284*u);
  c.font='800 '+19*u+'px Post, sans-serif';
  c.fillStyle='#936343';
  c.fillText('K E Y C A P    P O S T',margin,h-tail*.392);
  c.font='900 '+22*u+'px Post, sans-serif';
  c.fillStyle='#254462';c.textAlign='right';
  c.fillText(day,w-pad-197*u,h-tail*.51);
  c.save();c.translate(w-132*u,h-tail-25*u);c.scale(u,u);c.rotate(.122);
  c.shadowColor='#16294656';c.shadowBlur=8;c.shadowOffsetY=5;
  c.fillStyle='#fffefa';c.fillRect(-83,-67,166,134);
  c.shadowColor='transparent';c.strokeStyle='#fffefa';c.lineWidth=8;c.setLineDash([7,5]);
  c.strokeRect(-82,-66,164,132);c.setLineDash([]);
  if(img)c.drawImage(img,-76,-60,152,120);
  c.translate(-67,10);c.rotate(-.318);
  c.globalAlpha=.788;c.strokeStyle='#153a5a';c.lineWidth=3.3;
  for(const r of [49,40]) {
    c.beginPath();c.arc(0,0,r,0,Math.PI*2);c.stroke();
  }
  c.fillStyle='#143859';c.textAlign='center';c.font='1000 27px Post, sans-serif';
  c.fillText('0'+(city+1),0,0);
  for(const y of [-19,-5,9,23]){
    c.beginPath();c.moveTo(51,y);c.bezierCurveTo(65,y-14,79,y+14,97,y);c.stroke();
  }
  c.restore();
}

function film(c,w,h,city,day) {
  const u=Math.min(w,h)/1000,band=71*u;
  c.fillStyle='#16171c';c.fillRect(0,0,w,band);c.fillRect(0,h-band,w,band);
  const n=Math.max(12,Math.floor(w/(53*u))),step=w/n;
  for(let j=0;j<n;j++){
    for(const bottom of [false,true]){
      const y=bottom?h-band*.5:band*.5;
      if(bottom&&j<Math.ceil(289*u/step))continue;
      if(!bottom&&j>=n-Math.ceil(253*u/step))continue;
      c.fillStyle='#fcf4de';c.beginPath();
      c.roundRect((.5+j)*step-12*u,y-16*u,24*u,32*u,5*u);c.fill();
    }
  }
  c.font='1000 '+23*u+'px Post, sans-serif';c.fillStyle='#ffc05b';c.textBaseline='middle';c.textAlign='left';
  c.fillText('K E Y C A P   ▸   0'+(city+1),25*u,h-band*.5);
  c.textAlign='right';
  c.fillText(day,w-29*u,band*.5);
}

export function border(canvas,state,stamp) {
  const c=canvas.getContext('2d');
  const w=canvas.width,h=canvas.height;
  c.save();
  c.clearRect(0,0,w,h);
  if(state.frame===1)airmail(c,w,h,state.city,stamp,state.date||localDay());
  if(state.frame===2)film(c,w,h,state.city,state.date||localDay());
  c.restore();
}

export function printExposure(w,state,stamp) {
  const paper=document.createElement('canvas');
  const [width,height]=printSize(w.canvas.width,w.canvas.height);
  paper.width=width;paper.height=height;
  const c=paper.getContext('2d');
  const originalW=w.w,originalH=w.h;
  try {
    if(w.flat) w.size(originalW,originalH,width/originalW);
    else{
      w.camera.aspect=w.aspect=width/height;
      w.renderer.setPixelRatio(1);
      w.renderer.setSize(width,height,false);
      w.lens.resize(w.options.quality==='high');
    }
    w.update(0);
    c.save();
    c.filter=stocks[state.stock][1];
    c.drawImage(w.canvas,0,0,width,height);
    c.restore();
    if(state.frame===1)airmail(c,width,height,state.city,stamp,state.date);
    if(state.frame===2)film(c,width,height,state.city,state.date);
  } finally {
    w.resize();w.update(0);
  }
  return new Promise((resolve,reject)=>paper.toBlob(b=>b?resolve(b):reject(Error('PNG export failed')),'image/png'));
}
