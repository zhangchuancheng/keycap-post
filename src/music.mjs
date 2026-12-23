import { ROWS, CELLS, KEYS } from './board.mjs';

export const BEATS=16;
export const TRACKS=['风铃','拨弦','低音','鼓组'];
export const PADS=['底鼓','军鼓','踩镲','开镲','落地鼓','通鼓','木鱼'];
export const HUES=['#ffcf63','#6be3d6','#b9adff','#ff857b'];
const MAJOR=[0,2,4,7,9],MINOR=[0,3,5,7,10];
const TUNINGS=[[60,MAJOR],[62,MAJOR],[65,MAJOR],[57,MINOR],[62,MINOR],[60,MINOR],[59,MINOR],[63,MAJOR]];
const ROOTS=['C','C♯','D','E♭','E','F','F♯','G','A♭','A','B♭','B'];
export function pitch(k,c) {
  const key=CELLS[k], [base,intervals]=TUNINGS[c];
  if(!key||key.r===3)return null;
  return base+[12,0,-24][key.r]+12*Math.floor(key.i/5)+intervals[key.i%5];
}
export function pitchText(k,c){
  const note=pitch(k,c);
  return note===null?PADS[CELLS[k].i]:ROOTS[note%12]+(Math.floor(note/12)-1);
}
export function scaleName(c) {
  return ROOTS[TUNINGS[c][0]%12]+(TUNINGS[c][1]===MAJOR?' 大调':' 小调');
}
export const secondsPerStep=bpm=>30/bpm;
export const firstKeyIn=(chord,r)=>[...chord].find(k=>CELLS[k].r===r);
export const keysIn=(chord,r)=>[...chord].filter(k=>CELLS[k].r===r).join('');
export const noteCount=s=>s.pattern.reduce((a,k)=>a+k.length,0);
const TEMPOS=[94,108,112,76,84,122,103,81];

export const TITLES=['海盐汽水','上行列车','橘子风车','萤火留声','水巷泛舟','红胶唱片','零点十七','落雪之前'];
// Sixteen eighth notes. Every layer is handed to the same instruments as live input.
const TRACKS_BY_TOWN=[
  ['1...3.2.5..32.1.','Q.ER.T.EW.R.E.W.','A..F.H..D..A.S..','Z.C.X.C.ZZC.X.CV'],
  ['3.6.5..3..2.1.2.','Y.R.Y.UT.R.E.Q.W','D.F.H..F.S.AF.D.','ZCX.CBZ.X.CZX.CN'],
  ['.35.6.5..4.3..2.','QWR.T.R.Y.U.T.R.','A...F..HD..H.F..','Z.CNX.C.ZM.CX.BC'],
  ['1......3..2.5...','Q..T.R.EW..Y.E.R','A.....DS....F...','Z..CM...Z..CX..M'],
  ['2.3..5..1..2..3.','T.E.R.W.Q..T.Y.R','S..H.A..F...S..D','Z.M.C.N.Z.C.M..B'],
  ['1..3..5..6..32.1','Q..E.T.Y.R.Y.UT.','AF.A..GH.D.F.A..','ZCX.CZCNZCX.CZXV'],
  ['..2.3.5..6..5.3.','Q..YET..W..ER.Y.','A..H..AF.D.H.F.S','ZVC.X.C.Z.CZX.BC'],
  ['6...3..21..2..3.','E.Y.T.R.Q...W.ER','D...F...A..H.S..','Z...C.M.Z..B..CM'],
];
export function cleanChord(raw) {
  if(typeof raw!=='string'||raw.length>36)return '';
  let result='';
  for(const row of ROWS) {
    const hit=[...row].filter(k=>raw.includes(k));
    result+=hit.slice(0,3).join('');
  }
  return result;
}
export function preset(c=0,blank=false) {
  const tracks=TRACKS_BY_TOWN[c];
  const pattern=Array.from({length:BEATS},(_,i)=>
    blank?'':cleanChord(tracks.map(row=>row[i]).join('')));
  return {c,bpm:TEMPOS[c],pattern};
}
export function parseSong(data) {
  if(!data||!Number.isInteger(data.c)||data.c<0||data.c>=8||
    !Array.isArray(data.pattern)||data.pattern.length!==BEATS||
    !Number.isInteger(data.bpm)||data.bpm<64||data.bpm>156)return null;
  const pattern=[];
  for(const chord of data.pattern) {
    if(typeof chord!=='string'||chord.length>12||[...chord].some(k=>!KEYS.includes(k))||cleanChord(chord)!==chord)return null;
    pattern.push(chord);
  }
  return {c:data.c,bpm:data.bpm,pattern};
}
export function tapCell(song,index,k,stamp=false) {
  if(index<0||index>=BEATS||!CELLS[k])return false;
  const chord=song.pattern[index],row=CELLS[k].r;
  const here=keysIn(chord,row);
  if(chord.includes(k)){
    if(stamp)return false;
    song.pattern[index]=chord.replace(k,'');
  } else {
    const base=here.length<3?chord:chord.replace(here[0],'');
    song.pattern[index]=cleanChord(base+k);
  }
  return true;
}
export const copySong=song=>({...song,pattern:song.pattern.slice()});

// The transport works in unwrapped eighth-note time. The display wraps every
// two bars, while recording boundaries stay unambiguous across a loop seam.
export class Transport {
  constructor() {this.stop();}
  stop() {
    this.running=false;this.armed=false;this.recording=false;
    this.clock=0;this.cursor=-1;this.next=0;this.stopAt=Infinity;
  }
  play(now,bpm,start=0){
    this.stop();
    this.speed=secondsPerStep(bpm);
    this.clock=now-start*this.speed;
    this.next=start;
    this.running=true;
  }
  position(now) {return this.running?(now-this.clock)/this.speed:0;}
  changeTempo(now,bpm) {
    const p=this.position(now);
    this.speed=secondsPerStep(bpm);
    this.clock=now-p*this.speed;
  }
  arm(now){
    if(this.recording||this.armed){
      this.recording=this.armed=false;
      this.stopAt=Infinity;
    }else if(this.running) {
      this.recording=true;
      this.stopAt=Math.round(this.position(now))+BEATS;
    }else this.armed=true;
  }
  input(now,bpm) {
    if(this.armed) {
      this.play(now,bpm);
      this.recording=true;this.stopAt=BEATS;
    }
    const tick=Math.max(0,Math.round(this.position(now)));
    if(!this.recording||tick>=this.stopAt)return -1;
    return tick%BEATS;
  }
  advance(now,horizon,callback) {
    if(!this.running)return false;
    const pos=this.position(now);
    this.cursor=Math.max(0,Math.floor(pos))%BEATS;
    const finished=this.recording&&pos>=this.stopAt;
    if(finished){this.recording=false;this.stopAt=Infinity;}
    // Late background frames skip old ticks instead of firing them all at once.
    this.next=Math.max(this.next,Math.ceil(pos-.18));
    for(;this.next<=(pos+horizon/this.speed);this.next++) {
      callback(this.next%BEATS,Math.max(now,this.clock+this.next*this.speed),this.next);
    }
    return finished;
  }
}

// Turn the courier's actual itinerary into a two-bar arrangement. Keep the keys
// that the player pressed, and give shortcuts, stamps and addresses a reply.
export function songFromTrail(board,steps) {
  const song=preset(board.c,true);
  const home=preset(board.c);
  const n=steps.length;
  if(!n)return song;
  const roots=[0,3,2,0];
  for(let j=0;j<16;j++){
    const drum=keysIn(home.pattern[j],3);
    if(j%2===0||j===15)song.pattern[j]=drum;
    if(j%4===0)tapCell(song,j,ROWS[2][roots[j>>2]],true);
  }
  let previous={next:0,stamp:false};
  for(let i=0;i<n;i++) {
    const {k,s,ride,fly}=steps[i];
    const at=Math.floor(16*i/n);
    const x=CELLS[s.at].i;
    tapCell(song,at,k,true);
    if(ride)tapCell(song,(at+1)%16,s.at,true);
    if(fly||(!previous.stamp&&s.stamp))tapCell(song,at,ROWS[0][x],true);
    if(previous.next<s.next){
      tapCell(song,at,ROWS[1][x],true);
      tapCell(song,at,'M',true);
    } else if(CELLS[k].r>1&&n<15)tapCell(song,at,ROWS[1][x],true);
    previous=s;
  }
  return song;
}
