import { writeFile,mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
import { Instrument, RATE, encodeWave } from '../src/synth.mjs';
import { preset, secondsPerStep } from '../src/music.mjs';
import { CELLS } from '../src/board.mjs';

// "回邮信封", 18 bars in 4/4. The radio on screen plays bar 9 and 10.
// This is an offline arrangement for the trailer using the game's sample bank.
const dir=fileURLToPath(new URL('../.work/reel/',import.meta.url));
await mkdir(dir,{recursive:true});
const n=RATE*45, L=new Float32Array(n),R=new Float32Array(n);
const bank=Array.from({length:8},(_,i)=>new Instrument(i));
const tick=secondsPerStep(96);
const tau=Math.PI*2;
const hz=m=>440*2**((m-69)/12);
const {sin,cos,exp,min,max,sqrt}=Math;
let seed=406451;
const noise=()=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/2147483648-1;};
function sound(c,k,at,amount=1) {
  const [l,r]=bank[c].sample(k),start=Math.round(RATE*at);
  const len=min(n-start,l.length);
  for(let j=0;j<len;j++) {
    L[start+j]+=l[j]*amount;
    R[start+j]+=r[j]*amount;
  }
}
function lane(c,bar,pattern,amount,swing=0) {
  if(pattern.length!==16)throw Error('16 eighth notes expected in '+pattern);
  for(const [i,k] of Array.from(pattern).entries())if(k!=='.'){
    if(!CELLS[k])throw Error(k);
    const when=(bar*16+i)*tick+(i%2?swing:0);
    sound(c,k,when,amount*(i%2?.817:i%4?.932:1));
  }
}
function layer(at,seconds,volume,pan,fn) {
  const start=Math.round(RATE*at),count=Math.min(n-start,Math.round(seconds*RATE));
  const left=sqrt(1-pan)*volume,right=sqrt(1+pan)*volume;
  for(let j=0;j<count;j++){
    const t=j/RATE,v=fn(t,j/count)*min(1,j/(.002*RATE),(count-1-j)/(.02*RATE));
    L[start+j]+=left*v;R[start+j]+=right*v;
  }
}
function cushion(at,chord,amount) {
  for(let i=0;i<chord.length;i++) {
    const f=tau*hz(chord[i]);
    const pan=(i%2?.39:-.3);
    layer(at+i*.023,2.846,amount,pan,(t,u)=>{
      const env=Math.min(1,u*8.9,(1-u)*2.31);
      return env*(sin(t*f+.06*sin(t*23))+.59*sin(t*f*.997+.242)+.176*sin(t*f*2.008));
    });
  }
}
function clack(at,weight,pan=0) {
  let previous=0;
  layer(at,.102,weight,pan,t=>{
    const raw=noise(),r=raw-previous;previous+=r*.43;
    const key=sin(tau*(194*t+1.46*(1-exp(-142*t))))+.16*sin(tau*1438*t);
    return (.42*r+key*.548)*exp(-62*t);
  });
}
function gliss(at,notes,vol,spacing=.072) {
  for(let j=0;j<notes.length;j++){
    const pitch=tau*hz(notes[j]);
    layer(at+spacing*j,.89,vol,-.184+j*.087,t=>exp(-6.9*t)*(sin(pitch*t)+.33*sin(pitch*2.011*t)*exp(-5.3*t)));
  }
}
function surf(at,len,vol,pan,phase) {
  let high=0,low=0;
  layer(at,len,vol,pan,(t,u)=>{
    const v=noise();
    low+=.061*(v-low);high+=.386*(v-high);
    const swell=sin(tau*(.35*t+.18*sin(1.54*t))+phase);
    return (.79+.51*swell)*(.549*low+.302*high)*min(1,u*7,(1-u)*7);
  });
}
const sections=[
  [0,'1...3.2.5..3.21.','Q.ER.T.EW.R.E.W.','A...F...D..A.S..','....M.C.Z.C.X.C.',.69],
  [0,'3...2.1.4..32.1.','Q..R.T.EW.R.T.W.','A..F.H..F...A.S.','Z.C.X.C.ZZC.X..M',.68],
  [1,'3.6.5..3..2.1.2.','Y.R.Y.UT.R.E.Q.W','D.F.H..F.S.AF.D.','ZCX.CBZ.X.CZX.CN',.73],
  [3,'1......3..2.5...','Q..T.R.EW..Y.E.R','A.....DS....F...','Z..CM...Z..CX..M',.71],
  null,
  [5,'1.3...5..6..35..','Q..E.T.Y.R.Y.UT.','A..F.A.H.D.F.A.F','Z.CNX.C.ZZ.CX.CV',.74],
  [5,'6.5..3...2.3..1.','Y..T.E.RW..T.Y.E','F...A..HS..F.A..','Z.C.X.C.Z.CNX.BC',.74],
  [7,'6...3..21..2..3.','E.Y.T.R.Q...W.ER','D...F...A..H.S..','Z...C.M.Z..B..CM',.7],
  [0,'1...3.2.5..31...','Q.ER.T.EW.R.Q...','A...F...S..FA...','Z.C.M.C.Z...Z...',.66],
];
for(const [i,s] of sections.entries()){
  if(i===4){
    const radio=preset(5);
    for(const [j,notes]of radio.pattern.entries())for(const k of notes){
      sound(radio.c,k,20+j*tick,.72);
    }
    continue;
  }
  const [c,bells,pluck,bass,drums,gain]=s;
  lane(c,i,bells,gain*.86,.013);
  lane(c,i,pluck,gain,.014);
  lane(c,i,bass,gain*.842);
  lane(c,i,drums,gain*.747,.011);
}
const chords=[
  [48,55,64,69],[53,60,64,67],[48,55,64,69],[55,62,67,71],
  [50,57,66,69],[55,62,66,71],[45,52,60,67],[50,57,65,69],
  [],[],[48,55,63,70],[53,60,63,68],[43,50,58,65],[48,55,63,70],
  [51,58,67,70],[55,62,67,71],[48,55,64,69],[48,55,60,64],
];
chords.forEach((notes,i)=>cushion(i*2.5,notes,i===0?.017:.013));
for(const t of [0,25.1,39.92]){
  const length=t===0?3.882:t===25.1?7.821:4.91;
  surf(t,length,.087,-.65,.73);
  surf(t,length,.084,.62,-.457);
}
for(let j=0;j<4;j++){
  const at=3.445+j*.625;
  clack(at,.374,-.183+j*.119);
  clack(at+.146,.148,-.183+j*.119);
}
gliss(4.32,[76,83,88],.071);
gliss(5.577,[65,69,72,79,77,84],.068,.104);
clack(6.347,.46);
gliss(7.538,[72,76,79],.066,.102);
// The little electric train continues across the cut into the paper drawing.
for(const t of [10,32.5]) {
  const len=t===10?2.52:4.94;
  for(let j=0;j<len/.3125-1;j++){
    const x=.56-j/len*.338;
    clack(t+.053+j*.3125,.117,x);
    clack(t+.129+j*.3125,.064,x);
  }
  for(const pan of [-.65,.65]){
    layer(t,len,.035,pan,(s,u)=>{
      const flyby=cos((u-.5)*2.49);
      return (sin(2.73*s+tau*77*s)+.33*sin(tau*309*s))*flyby*flyby*min(1,u*5,(1-u)*5);
    });
  }
}
gliss(12.53,[66,69,74],.048,.091);
gliss(15.22,[69,72,76,81],.063,.147);
gliss(17.672,[74,77,81],.038,.147);
clack(19.924,.289,-.217);
gliss(27.498,[63,67,72],.076,.064);
layer(27.5,4.999,.068,0,(t,u)=>{
  const phase=tau*(72*t-3.46*(1-exp(-9*t))+.626*sin(t*4));
  return sin(phase)*(.44+.182*sin(4*t))*min(1,u*7,(1-u)*6);
});
for(const t of [29.019,30.567,32.12])gliss(t,[67,72,79],.053,.055);
gliss(37.521,[75,82,87],.058,.23);
clack(40,.374,.138);
clack(40.127,.172,.051);
gliss(43.75,[60,67,72,76,79,84],.069,.043);
let peak=0,rms=0;
for(let i=0;i<n;i++){
  const u=i/RATE;
  const env=min(1,u/.071,(45-u)/.775);
  for(const ch of [L,R]){
    const v=env*Math.tanh(1.696*ch[i]);
    rms+=v*v;peak=max(peak,Math.abs(v));ch[i]=v;
  }
}
const gain=.857/peak;
for(let i=0;i<n;i++){L[i]*=gain;R[i]*=gain;}
console.log('Master',n,'stereo frames, peak',peak.toFixed(4),'RMS after gain',(sqrt(rms/n/2)*gain).toFixed(4));
await writeFile(join(dir,'score.wav'),new Uint8Array(encodeWave([L,R])));
