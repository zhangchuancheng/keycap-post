/* global letters, originals, document, location, window, URL, Blob, atob */
const at=id=>document.getElementById(id);
// File URLs can have different opaque origins. A same-document blob URL lets
// the browser save the unmodified JPEG even when the album is opened offline.
const photos=[];
function photoURL(i){
  if(!photos[i]){
    const raw=atob(originals[i]),data=new Uint8Array(raw.length);
    for(let j=0;j<raw.length;j++)data[j]=raw.charCodeAt(j);
    photos[i]=URL.createObjectURL(new Blob([data],{type:'image/jpeg'}));
    originals[i]='';
  }
  return photos[i];
}
const frame=document.querySelector('dialog');
const pins=[...document.querySelectorAll('[data-for]')];
const route=()=>/^#[1-8]$/.test(location.hash)?Number(location.hash.slice(1))-1:0;
let page=-1,down=null,swiped=false;
function visit(n){
  const i=(n+letters.length)%letters.length;
  if(i===page)return;
  page=i;
  const a=letters[i],photo=photoURL(i);
  const number='0'+(i+1);
  if(location.hash!=='#'+(i+1))location.replace('#'+(i+1));
  const cover=at('cover'),full=at('full');
  cover.alt=full.alt=a.alt;
  cover.src=full.src=photo;
  const save=at('save');
  save.href=photo;
  save.download=number+' '+a.place+' · '+a.title+'.jpg';
  at('place').textContent=a.place;
  at('english').textContent=a.english;
  at('number').textContent=number+'  /  08';
  at('caption').textContent=a.title;
  at('lineOne').textContent=a.a;
  at('lineTwo').textContent=a.b;
  at('job').textContent=a.sender;
  at('name').textContent=a.name;
  at('legend').textContent=number+'   '+a.place;
  document.title='八岛来信 · '+a.place+' · '+a.title;
  document.documentElement.style.setProperty('--ink',a.ink);
  document.documentElement.style.setProperty('--haze',a.haze);
  pins.forEach((b,j)=>b.setAttribute('aria-current',String(i===j)));
}
function zoom(){
  if(frame.open)frame.close();
  else frame.showModal();
}
for(const el of document.querySelectorAll('button[data-move]')){
  el.addEventListener('click',()=>visit(page+Number(el.dataset.move)));
}
pins.forEach((b,i)=>b.addEventListener('click',()=>visit(i)));
at('exit').addEventListener('click',zoom);
for(const view of [at('zoom'),at('full')]){
  view.addEventListener('pointerdown',e=>{
    if(e.button!==0)return;
    down=[e.clientX,e.clientY,e.pointerId];
    swiped=false;
    view.setPointerCapture(e.pointerId);
  });
  view.addEventListener('pointerup',e=>{
    if(down?.[2]!==e.pointerId)return;
    const dx=e.clientX-down[0],dy=e.clientY-down[1];
    if(Math.abs(dx)>Math.max(44,Math.abs(dy)*1.21)){
      swiped=true;
      visit(page+(dx>0?-1:1));
    }
    down=null;
  });
  view.addEventListener('pointercancel',()=>{down=null;});
  view.addEventListener('click',e=>{
    if(!swiped||!e.detail)zoom();
    swiped=false;
  });
}
window.addEventListener('hashchange',()=>visit(route()));
window.addEventListener('keydown',e=>{
  if(e.altKey||e.ctrlKey||e.metaKey||e.repeat)return;
  if(e.code==='ArrowLeft'||e.code==='ArrowRight'){
    e.preventDefault();visit(page+(e.code==='ArrowLeft'?-1:1));
  }else if(e.code==='Space'&&!e.target.closest('button,a')){
    e.preventDefault();zoom();
  }else if(/^Digit[1-8]$/.test(e.code)){
    e.preventDefault();visit(Number(e.code.at(-1))-1);
  }
});
visit(route());
