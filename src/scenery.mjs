import { CITIES } from './routes.mjs';
import { btn, icon } from './icons.mjs';
import { postage } from './stamps.mjs';
import { visited } from './visit.mjs';
import card0 from '../assets/card0.jpg';
import card1 from '../assets/card1.jpg';
import card2 from '../assets/card2.jpg';
import card3 from '../assets/card3.jpg';
import card4 from '../assets/card4.jpg';
import card5 from '../assets/card5.jpg';
import card6 from '../assets/card6.jpg';
import card7 from '../assets/card7.jpg';

const cards=[card0,card1,card2,card3,card4,card5,card6,card7];

export function scenery(current,flat,book) {
  const views=CITIES.map((c,i)=>{
    const photo=flat?postage(i):'<img alt="" src="'+cards[i]+'">';
    return `<button data-action="cover-${i}" aria-pressed="${current===i}" style="--tint:${c.ink}">${photo}
      <b>${c.name}</b>${i===current?icon('check'):''}</button>`;
  });
  return `<article class="panel paper sceneryPanel">
    ${btn('close','cross','关闭','disc close','关闭 · Esc')}<h2 id="titleBar">首页风景</h2>
    <div class="sceneryGrid">${views.join('')}</div>
    <footer class="visitFooter"><p>首页按 <kbd>←</kbd> <kbd>→</kbd> 换景，<kbd>M</kbd> 自动漫游。</p>
      <div class="visitButtons">
        <button data-action="tour">${icon('play')}漫游八岛</button>
        <button data-action="visit">${icon('paw')}拜访住户 <b>${visited(book)}/8</b></button>
      </div>
    </footer>
  </article>`;
}
