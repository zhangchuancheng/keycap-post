import { KEYS, CELLS, solve, replay, start, legal, boardOf } from './board.mjs';
import { seeded, shuffle } from './random.mjs';
import { design, preview } from './blueprints.mjs';
import { ROUTES } from './routes.mjs';

export const levels=['散步','绕路','远征'];
const focus=['','glass','wind','gate','portals','pulse','spring','combo'];
const pad=n=>String(n).padStart(2,'0');
export function localDay(date=new Date()){
  return date.getFullYear()+'-'+pad(date.getMonth()+1)+'-'+pad(date.getDate());
}
export function dayIndex(label) {
  if(typeof label!=='string'||!/^\d{4}-\d\d-\d\d$/.test(label))throw Error('无效日期');
  const [y,m,d]=label.split('-').map(Number);
  const midnight=Date.UTC(y,m-1,d);
  if(y<1000||new Date(midnight).toISOString().slice(0,10)!==label)throw Error('无效日期');
  return midnight/86400000;
}
export function isoDay(index){
  return new Date(index*86400000).toISOString().slice(0,10);
}

function draw(c,level,rand){
  const keys=shuffle([...KEYS],rand);
  const take=n=>keys.splice(0,n).join('');
  const d=design({c,start:take(1),mail:take(level+1),stamp:take(1)});
  const kind=focus[c];
  const count=level+1;
  if(kind==='glass')d.glass=take(count+1);
  if(kind==='gate'){
    d.button=take(level===2?2:1);
    d.gate=take(count+2);
  }
  if(kind==='pulse'){
    d.low=take(count+1);d.high=take(count+1);
  }
  if(kind==='portals'||kind==='combo')d.portals=take(level===2&&kind==='portals'?4:2);
  if(kind==='spring'||kind==='combo')d.spring=true;
  if(kind==='wind'||kind==='combo') {
    for(let i=0;i<(kind==='combo'?1:count);i++){
      const entry=take(1);
      const landing=keys.findIndex(k=>Math.abs(CELLS[entry].x-CELLS[k].x)>2.5);
      d.wind[entry]=keys.splice(Math.max(0,landing),1)[0];
    }
  }
  if(kind==='combo'&&level)d.glass=take(2);
  if(level===2&&(kind==='wind'||kind==='spring')){d.high=take(2);d.low=take(2);}
  d.walls=take(5+level*2+Math.floor(rand()*4));
  return preview(d);
}

function active(b,path){
  const moves=replay(b,path);
  const special=new Set();
  for(const m of moves){
    if(m.ride)special.add(m.ride==='port'?'portals':'wind');
    if(b.frag[m.k])special.add('glass');
    if(b.gate.includes(m.s.at))special.add('gate');
    if(b.high.includes(m.s.at)||b.low.includes(m.s.at))special.add('pulse');
    if(m.fly)special.add('spring');
  }
  return special;
}

// Remove the featured mechanism and check whether equally short solutions still exist.
function bypass(b,kind,length){
  if(kind==='combo'||!kind)return false;
  const d=design(b);
  let remove='';
  if(kind==='gate'){remove=d.gate;d.button=d.gate='';}
  if(kind==='glass'){remove=d.glass;d.glass='';}
  if(kind==='pulse'){remove=d.high+d.low;d.high=d.low='';}
  if(kind==='wind'){remove=Object.keys(d.wind).join('');d.wind={};}
  if(kind==='portals'){remove=d.portals;d.portals='';}
  if(kind==='spring')d.spring=false;
  d.walls+=remove;
  const other=solve(boardOf(d));
  return other!==null&&other.length<=length;
}

function rate(b,path,level) {
  const kind=focus[b.c],distance=path.length;
  const uses=active(b,path);
  if(distance<4+level*3||distance>12+level*10)return -100;
  const delta=Math.abs(distance-[7,13,20][level]);
  const wants=kind==='combo'?Math.min(2,uses.size):kind?+uses.has(kind):1;
  let score=9*wants-delta*.9;
  const doors=legal(b,start(b)).length;
  if(doors>=2&&doors<=4)score+=1.376;
  if(wants&&!bypass(b,kind,distance))score+=3;
  // Prefer a meaningful choice between express delivery and an extra trip for the stamp.
  const minimum=solve(b,start(b),false)?.length??distance;
  if(distance>minimum)score+=2.186;
  if(distance>minimum+1&&distance<=minimum+6)score+=1.056;
  return score;
}
export function generate(c,level,seed) {
  if(!Number.isInteger(c)||c<0||c>7||![0,1,2].includes(level)||!Number.isInteger(seed))throw Error('Unknown puzzle type');
  const rand=seeded(seed),budget=level===2?17:14;
  let best=null,quality=-100;
  for(let i=0;i<budget;i++){
    const b=draw(c,level,rand);
    const path=solve(b);
    if(!path)continue;
    const score=rate(b,path,level);
    if(score>quality){
      best=b;quality=score;
      if(quality>=15.1+(c===7?8:0))break;
    }
  }
  if(!best){
    const known=ROUTES[c*3+level];
    const b=design(known);
    b.glass=b.glass.slice(0,5);
    best=preview(b);
  }
  return design(best);
}
export function daily(label=localDay()){
  const day=dayIndex(label);
  const c=(day%8+8)%8;
  const level=[0,1,0,1,1,2,2][(day%7+7)%7];
  const map=generate(c,level,Math.imul(day+76231,711773));
  return {map,level,label};
}
