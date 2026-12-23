import { PERCH } from './residents.mjs';
import { clamp } from './kit.mjs';

export const glass=['自然','微距','全清'];
export const frames=['无边框','航空信','底片'];
export const poses=['随意','挥手','展翅','眨眼'];
export const stocks=[
  ['原色','none'],
  ['蜜橘','sepia(.34) saturate(1.35) contrast(1.043) brightness(1.038)'],
  ['薄荷','hue-rotate(345deg) saturate(.91) brightness(1.103) contrast(.963)'],
  ['旧相片','sepia(.619) saturate(.926) contrast(.856) brightness(1.118)'],
  ['黑白','grayscale(1) contrast(1.138) brightness(1.021)'],
];
export const angles=['全岛','小邮差','街角住户','岛上地标','邮局','俯瞰'];
const landmarks=[
  [-5.081,2.115,-2.341,3.601,3.243,.557],[-.652,1.807,-2.632,3.51,4.955,-.337],
  [-4.84,2.011,-2.512,3.816,3.763,.331],[-4.466,1.931,-2.609,3.628,4.68,.345],
  [-4.712,1.966,-2.551,3.758,3.153,.522],[-4.343,1.825,-2.665,3.421,3.587,.43],
  [1.46,1.963,-2.431,4.184,5.006,-.67],[-4.645,2.014,-2.558,3.738,3.42,.506],
];

export function printSize(w,h) {
  const long=Math.max(w,h);
  const k=Math.min(Math.max(1,2048/long),Math.sqrt(4150000/(w*h)),3200/long);
  return [Math.max(1,Math.round(w*k)),Math.max(1,Math.round(h*k))];
}
export function defaultOrbit(){
  return {yaw:-.36,pitch:.69,zoom:1,x:0,z:0};
}
export function viewOf(i,w) {
  const normal=defaultOrbit();
  if(!i)return normal;
  const city=w.city,at=w.keys.caps[w.photoFx?.free?'F':w.s.at];
  let [x,y,z,h,width,yaw]=landmarks[city],pitch=.289;
  if(i===1) {
    x=at.x+.115;y=at.y+.412;z=at.z-.082;
    h=1.731;width=1.54;yaw=.334;pitch=.289;
  }else if(i===2){
    x=PERCH.x;y=PERCH.y+.409;z=PERCH.z;
    h=1.883;width=1.713;yaw=.105;pitch=.254;
  }else if(i===4){
    x=4.626;y=1.584;z=1.781;
    h=2.736;width=2.981;yaw=-.41;pitch=.315;
  }else if(i===5) {
    return {...normal,yaw:0,pitch:1.512,extent:9.84,span:w.palette.width+1.44};
  }
  if(w.flat){
    yaw=i===1?-.079:i===4?.09:-.083;pitch=.958;
    if(i===1){z=at.py-.274;h=2.141;width=1.875;}
    if(i===2){x=-5.392;z=2.269;h=2.141;width=1.681;}
    if(i===3){
      const railway=city===1||city===6;
      z=city===6?-3.12:-2.913;h=railway?3.015:3.454;width=railway?5.341:3.824;
      x=railway?(city===6?1.15:-.618):city===0?-5.17:-4.859;
    }
    if(i===4){x=4.774;z=1.42;h=2.816;}
  }
  return {...normal,yaw,pitch,x,y,z,extent:h,span:width};
}

export function pan(orbit,dx,dy,w,h) {
  const c=Math.cos(orbit.yaw),s=Math.sin(orbit.yaw);
  const step=orbit.extent?Math.max(orbit.extent/h,orbit.span/w)/orbit.zoom:15/Math.min(1200,w)/orbit.zoom;
  orbit.x=clamp(orbit.x-(dx*c+dy*s)*step,-7,7);
  orbit.z=clamp(orbit.z-(dy*c-dx*s)*step,-4.4,4.4);
}
export function clearFocus(o){delete o.focus;}
export function lensScale(o,zoom) {
  return clamp(zoom,o.extent?.278:.62,o.extent?(o.extent>5?4:2.057):5.735);
}
export function lensDepth(focus,preference) {
  const macro=preference===1;
  if(preference===2)return {blur:0,near:0,scale:1};
  return {blur:macro?1.302:.777,near:macro?.779:.483,scale:macro?1.879:focus<6?1.102:1};
}
export function localDay(date=new Date()){
  return [date.getFullYear(),date.getMonth()+1,date.getDate()].map(n=>String(n).padStart(2,'0')).join('.');
}
