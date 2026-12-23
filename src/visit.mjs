import { btn,icon } from './icons.mjs';
import { RESIDENTS } from './residents.mjs';
import { CITIES } from './routes.mjs';

export function visitCard(i) {
  const p=CITIES[i],r=RESIDENTS[i];
  return `<div class="neighborhood">
    ${btn('home','prev','返回首页','disc','返回首页 · Esc')}
    <span>${p.name} · ${r.job}</span>
    <div class="visitPhotos">
      ${btn('visitGroup','paw','合影','pill','八岛合影 · G')}
      ${btn('snap','photo','保存住户照片','disc','保存住户照片 · P')}
    </div>
  </div>
  ${btn('visitPrev','prev','上一位','disc nextDoor leftDoor','上一位 · ←')}
  ${btn('visitNext','next','下一位','disc nextDoor rightDoor','下一位 · →')}
  <button type="button" class="voice" style="--tag:${p.ink}" data-action="visitSpeak" title="继续 · Enter">
    <strong>${r.name}</strong>
    <span id="speech" aria-live="polite"></span>
    <i id="phrase"></i>${icon('next')}
  </button>`;
}
export function say(i,line){
  const list=RESIDENTS[i].speech;
  document.querySelector('#speech').textContent=list[line];
  document.querySelector('#phrase').textContent=line===list.length-1?'下一位':(line+1)+' / '+list.length;
}
export function recordVisit(book,i) {
  book.extras.visits=(book.extras.visits||0)|(1<<i);
}
export function visited(book) {
  return RESIDENTS.filter((_,i)=>book.extras.visits&1<<i).length;
}

export function gatheringCard(i,book) {
  const n=visited(book);
  return `<div class="gatherTop">
    ${btn('visitGroup','prev','返回','disc','返回 · Esc')}
    <div class="gatherPlace">
      ${btn('visitPrev','prev','上座岛','disc','上座岛 · ←')}
      <b>${CITIES[i].name}</b>
      ${btn('visitNext','next','下座岛','disc','下座岛 · →')}
    </div>
    <div class="gatherBadge">${icon('paw')}${n} / 8</div>
  </div>
  <div class="gatherEnd">
    <span>${n===8?'八位住户都在照片上盖过章了':'听完住户的故事，合影上会多一枚印章'}</span>
    <div>
      ${btn('visitPose','again','换姿势','pill','换姿势 · 空格')}
      ${btn('inscribe','pencil','印字','pill','在键帽上留句话 · E')}
      ${btn('snap','photo','存合影','primary','存合影 · P')}
    </div>
  </div>`;
}
