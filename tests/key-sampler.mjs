// Standalone audition fixture. Each island gets the same physical gesture.
import {renderKey, SAMPLE_RATE, VOICES} from '../src/key-voices.mjs';
import {encodeWave} from '../src/synth.mjs';
import {writeFileSync,mkdirSync} from 'node:fs';
mkdirSync('.work',{recursive:true});
const mono=new Float32Array(SAMPLE_RATE*VOICES.length*1.5);
VOICES.forEach((v,i)=>{
  for(const at of [0,.307,.536,.706,1.104]){
    for(const up of [false,true]){
      const a=renderKey(i,up,at>1);
      const start=Math.round(SAMPLE_RATE*(1.5*i+at+(up?.094:0)));
      for(let j=0;j<a.length;j++)mono[start+j]+=a[j];
    }
  }
});
writeFileSync('.work/key-voices.wav',new Uint8Array(encodeWave([mono,mono])));
