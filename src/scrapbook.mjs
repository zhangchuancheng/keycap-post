import { replay, complete } from './board.mjs';
import { planCode, readCode, preview, design } from './blueprints.mjs';
import { dayIndex, daily } from './puzzles.mjs';
import { readMoves } from './trail.mjs';

const examples=[
  {c:0,walls:'12QP0LZ'},
  {c:1,start:'W',stamp:'3',mail:'GKM',walls:'4R68I0PHN',glass:'TFJ'},
  {c:4,start:'A',stamp:'K',mail:'PZ',walls:'15TGB6Q0',portals:'DLI3'},
  {c:7,start:'P',stamp:'1',mail:'WNM',walls:'58CKOL',spring:true},
];
export const slots=['A','B','C','D'];
export function freshPlan(d) {
  return {code:planCode(d),best:'',stamp:'',position:''};
}
function restorePlan(raw) {
  if(!raw)return null;
  try{
    const d=readCode(raw.code,true);
    const b=preview(d);
    const clean=freshPlan(d);
    if(!!b.gate!==!!b.button)return clean;
    for(const key of ['best','stamp','position']){
      if(!raw[key])continue;
      try{
        const last=replay(b,readMoves(raw[key])).at(-1)?.s;
        if(!last||complete(b,last)===(key==='position'))continue;
        if(key==='stamp'&&!last.stamp)continue;
        clean[key]=raw[key];
        if(key==='best'&&last.stamp)clean.stamp=raw[key];
      }catch{ /* Keep the draft even when one run is invalid. */ }
    }
    return clean;
  }catch{return null;}
}
export function restoreLab(raw={}) {
  const index=[0,1,2,3].includes(raw?.index)?raw.index:0;
  const plans=examples.map((d,i)=>restorePlan(raw?.plans?.[i])||freshPlan(design(d)));
  const dates={};
  if(raw?.dates&&typeof raw.dates==='object'){
    for(const label of Object.keys(raw.dates).sort().slice(-31)){
      try {
        dayIndex(label);
        const stored=restorePlan(raw.dates[label]);
        if(stored)dates[label]=stored;
      }catch { /* Unknown dates have no corresponding challenge. */ }
    }
  }
  return {index,plans,dates};
}
export function dayPlan(lab,label) {
  const entry=daily(label);
  const code=planCode(entry.map);
  if(lab.dates[label]?.code!==code)lab.dates[label]=freshPlan(entry.map);
  const record=lab.dates[label];
  const earlier=Object.keys(lab.dates).filter(k=>k!==label).sort().slice(0,-30);
  for(const k of earlier)delete lab.dates[k];
  return {...entry,record};
}
// A side trip never writes to the main campaign. Keep the two categories of best routes distinct.
export function noteTrial(record,trip) {
  if(trip.done) {
    if(!record.best||readMoves(record.best).length>trip.count)record.best=trip.path;
    if(trip.s.stamp&&(!record.stamp||readMoves(record.stamp).length>trip.count))record.stamp=trip.path;
    record.position='';
  } else record.position=trip.path;
}
