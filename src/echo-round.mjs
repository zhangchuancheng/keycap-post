import { KEYS, CELLS } from './board.mjs';

export const ROUNDS=8;
export const bestOnEachIsland=values=>Array.from({length:8},(_,i)=>{
  const v=Array.isArray(values)?values[i]:0;
  return Number.isInteger(v)&&v>=0&&v<=ROUNDS?v:0;
});
const banks=['ASDFGHJKL','ASDFGHJKL','ASDFGHJKL','QWERTYUIOPASDFGHJKL','QWERTYUIOP','ZXCVBNM',KEYS,KEYS,KEYS,KEYS];
export function phrase(rand=Math.random) {
  let result='';
  for(const chars of banks){
    const options=[...chars].filter(k=>!result.slice(-3).includes(k));
    result+=options[Math.floor(rand()*options.length)];
  }
  return result;
}

// Display only one cue at a time, then clear the lamps and wait without
// a deadline. A mistake never erases rounds already completed.
export class EchoRound {
  constructor() {this.reset();}
  reset(){
    this.pattern='';this.answer='';this.mode='free';this.round=0;
    this.lamp='';this.elapsed=0;this.index=0;
  }
  get target(){return this.pattern.slice(0,this.round+2);}
  get score(){return Math.max(0,this.round-(this.mode==='win'||this.mode==='pass'?0:1));}
  get correct(){
    return this.answer.length-(this.mode==='miss'?1:0);
  }
  start(rand=Math.random) {
    this.pattern=phrase(rand);
    this.round=1;
    this.play();
  }
  play(slow=false){
    if(!this.round)return;
    this.answer='';this.mode='show';
    this.index=0;this.elapsed=-.294;
    this.period=slow?.892:.706-(this.round-1)*.029;
    this.lamp='';
  }
  next(){
    if(this.mode==='pass'){
      this.round++;
      this.play();
    }else if(this.mode==='miss'||this.mode==='input')this.play(true);
    else if(this.mode==='free'||this.mode==='win')this.start();
  }
  tick(dt){
    if(this.mode!=='show')return null;
    this.elapsed+=dt;
    if(this.elapsed<0)return null;
    if(this.lamp&&this.elapsed>=this.period*.542){
      this.lamp='';
      return {kind:'rest'};
    }
    if(!this.index||this.elapsed>=this.period){
      if(this.index===this.target.length){
        this.mode='input';this.lamp='';
        return {kind:'input'};
      }
      if(this.index)this.elapsed-=this.period;
      this.lamp=this.target[this.index++];
      return {kind:'cue',k:this.lamp};
    }
    return null;
  }
  press(k){
    if(this.mode!=='input'||!Object.hasOwn(CELLS,k))return false;
    this.answer+=k;
    if(!this.target.startsWith(this.answer))this.mode='miss';
    else if(this.target===this.answer)this.mode=this.round===ROUNDS?'win':'pass';
    return true;
  }
}
