import { btn,icon } from './icons.mjs';

export const originalLine='见字如面';
export const recipes=[originalLine,'好久不见','寄一片海给你','我们到家啦','KEYCAP'];
const allowed=/^[a-zA-Z0-9\u3400-\u9fff!?.,· +\-。]+$/u;

export function lineError(value){
  const words=value.normalize('NFKC').trim();
  if(!words)return '给照片写几个字吧';
  if([...words].length>6)return '只有六颗键帽，再短一点';
  if(!allowed.test(words))return '可用汉字、英文字母、数字和简单标点';
  return '';
}
export function keyLine(value){
  return lineError(value)?originalLine:value.normalize('NFKC').trim().toUpperCase();
}

export function sixCaps(value) {
  const text=[...keyLine(value)];
  const shift=Math.floor((6-text.length)/2);
  return Array.from({length:6},(_,i)=>text[i-shift]??(i===0||i===5?'mail':'spot'));
}

export function writingDesk(){
  return `<article class="panel paper greetingPanel">
    ${btn('close','cross','取消','disc close','取消 · Esc')}
    <h2 id="titleBar">在键帽上留句话</h2>
    <p>一键一字，写在合影的最前排。</p>
    <div id="capPreview" aria-hidden="true"></div>
    <input id="capWords" type="text" autocapitalize="characters" autocomplete="off" spellcheck="false"
      aria-label="合影印字，最多六个字" aria-describedby="writingHint">
    <small id="writingHint" role="status"></small>
    <div class="sayings">${recipes.map((a,i)=>btn('recipe-'+i,'',a,'wordChip')).join('')}</div>
    <div class="actions">${btn('close','prev','取消','pill')}${btn('setLine','check','装上键帽','primary')}</div>
  </article>`;
}

export function previewLine(phrase) {
  const input=document.querySelector('#capWords');
  if(phrase!==undefined){
    input.value=phrase;
    input.focus({preventScroll:true});
    input.select();
  }
  const value=input.value;
  const error=lineError(value);
  document.querySelector('[data-action="setLine"]').disabled=!!error;
  document.querySelector('#writingHint').textContent=error||'最多 6 个字，刷新后恢复「见字如面」';
  input.setAttribute('aria-invalid',String(!!error));
  const cells=error?[]:sixCaps(value);
  const parts=Array.from({length:6},(_,i)=>{
    const k=cells[i],b=document.createElement('b');
    if(k==='mail')b.innerHTML=icon('mail');
    else b.textContent=k==='spot'?'·':k||'';
    return b;
  });
  document.querySelector('#capPreview').replaceChildren(...parts);
}
