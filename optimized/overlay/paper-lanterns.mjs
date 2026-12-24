import { lampSpans } from './festival.mjs';

// Ink and silk share the paper renderer's transformations and clipping.
function lamp(a,x,y,s,amber,tilt) {
  a.push(x,y,s,tilt);
  const halo=a.c.createRadialGradient(0,0,.04,0,0,.974);
  halo.addColorStop(0,'#fff3a9cf');halo.addColorStop(.42,'#ff902968');halo.addColorStop(1,'#ff6f1100');
  a.oval(0,0,1,1,halo);
  a.line('#652b47',.038,0,-.425,0,.319);
  a.box(0,-.212,.244,.105,.051,'#682744');
  a.oval(0,0,.25,.229,amber?'#ffb435':'#fa4a25','#98313b',.024);
  a.oval(0,0,.158,.216,amber?'#ffda68':'#ff8038','#ffbd50',.021);
  a.oval(0,0,.058,.179,amber?'#fff1ab':'#ffc357');
  a.box(0,.216,.232,.074,.028,'#682744');
  a.oval(0,.26,.048,.048,'#ffbe42');
  a.poly('#f84d28',null,0,0,.256,.052,.447,-.052,.447);
  a.pop();
}
export function paperLanterns(a,w) {
  const time=w.t;
  for(const [x0,x1] of lampSpans(w.palette.i)){
    const span=x1-x0;
    const at=f=>[x0+span*f,-3.81+1.519*f*(1-f)];
    for(let i=0;!w.visit?.group&&i<=12;i++){
      const [x,y]=at(i/12);
      if(!i||i===12)a.line('#522b48',.044,x,y,x,-2.389);
      if(i)a.line('#632b49',.027,...at((i-1)/12),x,y);
      if(i%3===0)a.oval(x,y,.047,.047,'#ffe699');
      if(i%3===1)lamp(a,x,y+.292,.742,i===4||i===10,.102*Math.sin(time*.984+x));
    }
  }
  for (const side of [-1,1]){
    const x=side*(w.palette.width*.5+1.042);
    for(let i=0;i<3;i++){
      const px=x+side*.672*Math.sin(3.74*i)+.242*Math.sin(time*.63+i*5);
      const py=-3.214+i*2.62+.229*Math.cos(time*.691+i*3.44);
      lamp(a,px,py,.938-.192*(i%2),i===1,Math.sin(time*.841+i)*.143);
      for(let j=0;j<3;j++){
        const r=.132+.079*Math.sin(time*1.48+j*1.975);
        a.oval(px+.057*j,py+.71+.123*j,r,.023,'#ffcd739e');
      }
    }
  }
}
