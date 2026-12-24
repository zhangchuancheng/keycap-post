// Redirect only module reads in the test process. Relative specifiers and
// package resolution stay rooted in the shipping tree. No source is written.
import {registerHooks} from 'node:module';
import {readdirSync,readFileSync} from 'node:fs';

const src=new URL('../../src/',import.meta.url);
const work=new URL('../overlay/',import.meta.url);
const edits=new Map(readdirSync(work).filter(name=>name.endsWith('.mjs'))
  .map(name=>[new URL(name,src).href,new URL(name,work)]));
registerHooks({
  resolve(specifier,context,nextResolve){
    if(specifier.startsWith('.')&&context.parentURL?.startsWith('file:')){
      const url=new URL(specifier,context.parentURL).href;
      if(edits.has(url))return {shortCircuit:true,url,format:'module'};
    }
    return nextResolve(specifier,context);
  },
  load(url,context,nextLoad){
    if(edits.has(url))return {shortCircuit:true,format:'module',source:readFileSync(edits.get(url),'utf8')};
    return nextLoad(url,context);
  },
});
