import { boardOf, KEYS, solve, start } from './board.mjs';

const lists=['mail','walls','glass','button','gate','portals','high','low'];
const roles=['start','stamp',...lists];
const single=['start','stamp'];
const limits={mail:3,glass:5,button:5,gate:8,portals:4,wind:4};
export const layerNames={start:'起点',mail:'信箱',stamp:'邮票',walls:'房屋',glass:'玻璃',portals:'漩涡',
  button:'开关',gate:'灯桥',wind:'顺风',high:'先升',low:'先降',erase:'橡皮'};
const key=k=>typeof k==='string'&&k.length===1&&KEYS.includes(k);
const swap=(value,x,y)=>value===x?y:value===y?x:value;
const drop=(s,k)=>s.replace(k,'');
function pairs(text){
  if(text.length%2)throw Error('配对不完整');
  const obj={};
  for(let i=0;i<text.length;i+=2){
    if(obj[text[i]])throw Error('同一个键只能放一个风向');
    obj[text[i]]=text[i+1];
  }
  return obj;
}
export function design(src={}){
  return {c:src.c??0,start:src.start??'F',stamp:src.stamp??'Y',mail:src.mail??'J',
    walls:src.walls??'',glass:src.glass??'',button:src.button??'',gate:src.gate??'',
    portals:src.portals??'',wind:{...src.wind},high:src.high??'',low:src.low??'',spring:!!src.spring};
}

// A one-sided bridge is allowed while drawing. The planner will only start a complete map.
export function preview(draft,title='自制邮路'){
  const d=design(draft);
  if(!Number.isInteger(d.c)||d.c<0||d.c>7)throw Error('未知的小岛');
  for(const [role,n] of Object.entries(limits)) {
    if((role==='wind'?Object.keys(d.wind):d[role]).length>n)throw Error(layerNames[role]+'数量太多');
  }
  const extra=!!d.gate!==!!d.button;
  const fields=extra?{...d,button:'',gate:'',low:d.low+d.gate+d.button}:d;
  const b=boardOf({...fields,name:title,i:-1,id:-1});
  if(extra)Object.assign(b,{button:d.button,gate:d.gate,low:d.low});
  return b;
}

export function examine(draft,title){
  const b=preview(draft,title);
  if(!!b.gate!==!!b.button)return {b,issue:b.gate?'灯桥需要一个开关':'开关还缺一座灯桥'};
  const path=solve(b);
  if(!path)return {b,issue:solve(b,start(b),false)?'能送信，带不回邮票':'这条路还走不通'};
  return {b,path,issue:''};
}

export function planCode(draft) {
  const b=preview(draft);
  const winds=Object.entries(b.wind).map(e=>e.join('')).join('');
  const fields=[...lists.map(k=>b[k]),winds];
  while(!fields.at(-1))fields.pop();
  return ['KP1',''+(b.c+1)+Number(b.spring)+b.start+b.stamp,...fields].join('-');
}
export function readCode(value,allowDraft=false) {
  if(typeof value!=='string'||value.length>180)throw Error('图纸太长');
  const raw=value.toUpperCase().replace(/\s+/g,'');
  if(!/^KP1-[1-8][01][0-9A-Z]{2}-[0-9A-Z]{1,3}(?:-[0-9A-Z]{0,36}){0,8}$/.test(raw))throw Error('不是有效的图纸码');
  const [,head,...parts]=raw.split('-');
  const d=design({c:+head[0]-1,spring:head[1]==='1',start:head[2],stamp:head[3],
    ...Object.fromEntries(lists.map((key,i)=>[key,parts[i]||''])),wind:pairs(parts[8]||'')});
  if(allowDraft)preview(d);
  else {
    const result=examine(d);
    if(result.issue)throw Error(result.issue);
  }
  return d;
}
export function used(d,k){
  return roles.find(r=>d[r].includes(k))||(d.wind[k]?'wind':'');
}
function erase(d,k){
  const role=used(d,k);
  if(!role)return;
  if(single.includes(role)||role==='mail'&&d.mail.length===1)throw Error('请先将'+layerNames[role]+'移到别的键');
  if(role==='wind'){delete d.wind[k];return;}
  if(role==='portals'){
    const i=d.portals.indexOf(k)&~1;
    d.portals=d.portals.slice(0,i)+d.portals.slice(i+2);
  }else d[role]=drop(d[role],k);
}
function moveEndpoints(d,x,y){
  for(const r of roles)d[r]=[...d[r]].map(k=>swap(k,x,y)).join('');
  for(const k in d.wind)d.wind[k]=swap(d.wind[k],x,y);
}
function cleanWind(d){
  for(const [k,dest] of Object.entries(d.wind)){
    if(d.wind[dest]||d.walls.includes(dest)||d.portals.includes(dest))delete d.wind[k];
  }
}
export function paint(draft,role,k,other='') {
  const d=design(draft);
  if(!key(k)||!Object.hasOwn(layerNames,role))throw Error('请选择字母或数字键');
  const before=used(d,k);
  if(single.includes(role)){
    if(single.includes(before)||before==='mail')moveEndpoints(d,d[role],k);
    else {erase(d,k);d[role]=k;}
  } else if(before===role||role==='erase'){
    erase(d,k);
  } else if(role==='wind'||role==='portals'){
    if(!key(other)||other===k)throw Error('请选择另一个键');
    erase(d,k);
    if(role==='portals'){
      erase(d,other);
      d.portals+=k+other;
    }else{
      if(d.walls.includes(other)||d.portals.includes(other)||d.wind[other])throw Error('这里不能当顺风落点');
      d.wind[k]=other;
    }
  } else {
    erase(d,k);
    if(role==='mail'&&d.mail.length>=limits.mail)throw Error('最多三个信箱，先点旧信箱移除');
    d[role]+=k;
  }
  cleanWind(d);
  preview(d);
  return d;
}
export function keySummary(d,k){
  const role=used(d,k);
  if(!role)return k+' · 空键';
  if(role==='mail')return k+' · 第 '+(d.mail.indexOf(k)+1)+' 站';
  if(role==='wind')return '顺风 '+k+' → '+d.wind[k];
  if(role==='portals')return '漩涡 '+k+' ↔ '+d.portals[d.portals.indexOf(k)^1];
  return k+' · '+layerNames[role];
}
