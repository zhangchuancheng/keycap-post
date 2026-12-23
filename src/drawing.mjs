import { icon, btn } from './icons.mjs';
import { pill, kbd, progressBadge } from './views.mjs';
import { postage } from './stamps.mjs';
import { CITIES } from './routes.mjs';
import { par, readMoves } from './trip.mjs';
import { slots } from './scrapbook.mjs';
import { layerNames, readCode } from './blueprints.mjs';
import { levels, dayIndex } from './puzzles.mjs';

export const TOOLS=[
  ['start','wings','#197ab5','把小邮差放到新的起点'],
  ['mail','mail','#d33726','按顺序放 1 到 3 个信箱，再点可移除'],
  ['stamp','ticket','#935211','把邮票移到一个键上'],
  ['walls','home','#187667','放一间挡路的小屋，再点可拆掉'],
  ['glass','glass','#197292','离开后塌下，最多放 5 个'],
  ['portals','portal','#7351a7','依次选两个键，组成一对漩涡'],
  ['button','bolt','#913c88','落脚时让所有灯桥开或关'],
  ['gate','gate','#435d89','开关点亮时才能通过'],
  ['wind','wind','#11776b','先选起风的键，再选落点'],
  ['high','rise','#197390','开局时降下，跳一步后升起'],
  ['low','sink','#264173','开局时升起，跳一步后降下'],
  ['erase','eraser','#b14f2a','移除一个机关、房屋或多余的信箱'],
];
export const label=(id)=>'图纸 '+slots[id];
const close=()=>btn('close','cross','关闭','disc close','关闭 · Esc');
const bestRun=(r)=>r?.stamp?'集邮 '+readMoves(r.stamp).length+' 步':r?.best?'送达 '+readMoves(r.best).length+' 步':r?.position?'上次走了 '+readMoves(r.position).length+' 步':'还没出发';
export function toolbox() {
  return `<div class="labHead">
    <div class="labGroup">
      ${btn('labExit','prev','回游乐场')}
      ${btn('labSheets','book','图纸 A','pill','图纸夹')}
      ${btn('labUndo','undo','撤销','disc','撤销 · Backspace')}
      ${btn('labRedo','again','重做','disc','重做 · Shift + Backspace')}
    </div>
    <div class="labCity">
      ${btn('labPrev','prev','上一座岛')}<span id="labCityName"></span>${btn('labNext','next','下一座岛')}
    </div>
    <div class="labGroup">
      ${btn('labHelp','info','使用说明')}
      ${btn('labRandom','dice','随机构图')}
      ${btn('labCode','code','图纸码','pill')}
      ${btn('labTry','play','试走','primary','试走 · Enter')}
    </div>
  </div>
  <div class="labDock">
    <div class="labReadout"><span id="labLine"></span><span id="labState" role="status"></span>
      <button type="button" data-action="labFly" class="pill" aria-pressed="false">${icon('glide')}滑翔</button>
    </div>
    <div class="labBox" role="group" aria-label="绘制工具">
      ${TOOLS.map(([id,symbol,color,help])=>`<button data-action="labTool-${id}" title="${help}" aria-pressed="false" style="--tint:${color}">${icon(symbol)}<span>${layerNames[id]}</span></button>`).join('')}
    </div>
    <div id="labHint" aria-live="polite"></div>
  </div>`;
}
export function tutorial() {
  return `<article class="panel paper helpPanel">
    ${close()}<h2 id="titleBar">画一张邮路图</h2>
    <p>选下面的工具，再点键帽或按对应的键。起点和邮票各有一个，点新位置就能搬家。</p>
    <ul>
      <li>${icon('mail')}<span>按投递顺序放一到三个信箱。有多个信箱时，重复点按可撤掉一个。</span></li>
      <li>${icon('portal')}<span>漩涡和顺风都要选两次。漩涡是双向的，顺风从第一个键吹到第二个键。</span></li>
      <li>${icon('bolt')}<span>灯桥和开关搭配使用。先升和先降是轮流交换的升降键。</span></li>
      <li>${icon('pencil')}<span>四张图纸会分别存档。通过检查的图可以分享图纸码。编辑后试走的成绩会重新计算。</span></li>
    </ul>
    <div class="hotkeys">${[['Enter','试走'],['空格','允许滑翔'],['Delete','清空图纸'],['Backspace','撤销']].map(([k,l])=>'<span>'+kbd(k)+l+'</span>').join('')}</div>
  </article>`;
}
export function sheets(lab) {
  return `<article class="panel paper sheetPanel">
    ${close()}<h2 id="titleBar">图纸夹</h2>
    <p>四张图纸各自保存，随时可以换一张。</p>
    <div class="sheetGrid">${lab.plans.map((r,i)=>{
      const d=readCode(r.code,true);
      return `<button data-action="labSlot-${i}" aria-pressed="${i===lab.index}">
        <span class="stampEdge">${postage(d.c)}</span>
        <span><b>${label(i)} · ${CITIES[d.c].name}</b><small>${[...d.mail].join(' → ')}&emsp;${bestRun(r)}</small></span>
      </button>`;
    }).join('')}</div>
    <div class="actions">${pill('labClear','clear','清空当前图纸')}${pill('labCode','code','读写图纸码')}</div>
  </article>`;
}
export function clearSheet(lab){
  return `<article class="panel paper optionsPanel">
    <h2 id="titleBar">重新画${label(lab.index)}？</h2>
    <p>只留下起点、邮票和一个信箱。可以用撤销恢复。</p>
    <div class="actions">${pill('close','prev','取消')}${btn('labBlank','clear','清空','primary')}</div>
  </article>`;
}
export function pickLevel(c){
  return `<article class="panel paper optionsPanel">
    ${close()}<h2 id="titleBar">随机构图</h2>
    <p>在${CITIES[c].name}生成一张能集邮通关的图纸。它会替换当前这张，点撤销可以恢复。</p>
    <div class="puzzleLevels">${levels.map((name,i)=>`<button data-action="labMake-${i}">${icon(['steps','compass','star'][i])}<b>${name}</b><small>${i+1} 个信箱</small></button>`).join('')}</div>
  </article>`;
}
export function shareCode(code,index,readonly=false) {
  return `<article class="panel paper optionsPanel mapCode">
    ${close()}<h2 id="titleBar">图纸码</h2>
    ${code?`<p>把这行码发给朋友，在邮路工坊打开就能玩。</p>
      <textarea readonly id="outputCode" aria-label="这条邮路的图纸码" spellcheck="false">${code}</textarea>
      <div class="codeActions">${btn('labSelect','code','选中图纸码','footBtn')}${btn('labDownload','download','存为文本','footBtn')}</div>`:'<p>当前图纸还没通过检查，修好后才能导出。</p>'}
    ${readonly?'':`<label for="inputCode">在${label(index)} 打开另一张图</label>
      <textarea maxlength="180" id="inputCode" spellcheck="false" placeholder="粘贴 KP1- 开头的图纸码"></textarea>
      <small id="labCodeError" role="alert">替换后可按撤销恢复原图。</small>
      <div class="actions">${pill('close','prev','返回')}${btn('labLoad','upload','打开图纸','primary')}</div>`}
  </article>`;
}

export function mechanics(b) {
  const items=[[b.glass,'玻璃'],[b.portals,'漩涡'],[b.button,'开关'],[b.low||b.high,'升降'],[b.spring,'滑翔'],[Object.keys(b.wind).length,'顺风']];
  return items.filter(([ok])=>ok).map(([,l])=>l).join(' · ')||'普通跳跃';
}
export function calendar(choices,choice){
  const {b,record,level,label:day}=choices[choice];
  const city=CITIES[b.c];
  const count=choices.filter(e=>e.record?.best).length;
  const dayOf=label=>'日一二三四五六'[(dayIndex(label)+4)%7];
  return `<article class="panel paper calendarPanel" style="--city:${city.ink}">
    ${close()}<h2 id="titleBar">每日一封</h2>
    <div class="dateChoices">${choices.map(({label,record},i)=>
      `<button data-action="labDay-${i}" aria-pressed="${i===choice}" aria-label="${label}" title="${bestRun(record)}">
      <span>${i===6?'今天':'周'+dayOf(label)}</span>
      <b>${label.slice(-2)}</b>
      <small class="${record?.best?'posted':''}">${icon(record?.stamp?'ticket':record?.best?'check':'mail')}</small>
      </button>`).join('')}</div>
    <div class="challenge">
      <div class="stampEdge">${postage(b.c)}</div>
      <div>
        <small>${day.replaceAll('-',' / ')} · ${levels[level]}</small>
        <h3>${city.name}</h3>
        <p>${mechanics(b)}&emsp;集邮最短 ${par(b)} 步</p>
        <div class="labTrip">${icon('wings')}${kbd(b.start)} ${[...b.mail].map(k=>icon('next')+kbd(k)).join('')}${icon('ticket')}${kbd(b.stamp)}</div>
      </div>
    </div>
    <div class="challengeState"><span>${bestRun(record)}</span><span>近七天已送 ${count} 封</span></div>
    <div class="actions">${pill('labCode','code','图纸码')}${btn('labBegin','play',record?.position?'接着送':record?.best?'再走一次':'出发送信','primary')}</div>
  </article>`;
}
export function specialPause(trip,side){
  return `<article class="panel paper pausePanel">
    ${close()}<h2 id="titleBar">${side.day?'每日一封':'图纸试走'}</h2>
    <p>${CITIES[trip.b.c].name}&emsp;${trip.b.name}</p>
    <div class="pauseList">
      ${btn('close','play','继续送信','primary')}${btn('restart','again','重新出发','rowBtn')}
      ${side.day?btn('labWeek','calendar','换一天','rowBtn'):btn('labEdit','pencil','接着画图','rowBtn')}
      ${btn('help','info','怎么玩','rowBtn')}${btn('settings','gear','设置','rowBtn')}${btn('labExit','compass','回游乐场','rowBtn')}
    </div>
  </article>`;
}
export function specialResult(trip,side){
  const {b,s,count}=trip,city=CITIES[b.c],n=par(b);
  const grade=s.stamp?(count===n?3:2):1;
  return `<article class="panel paper trialResult" style="--city:${city.ink}">
    <h2 id="titleBar">${grade===3?'最短邮路！':side.day?'今日信已送达':'试走成功'}</h2>
    <div class="challenge">
      <div class="stampEdge">${postage(b.c)}</div>
      <div><small>${city.name} · ${b.name}</small><h3>${count} 步 ${progressBadge(grade)}</h3>
        <p>${!s.stamp?'邮票还在 '+b.stamp+'，试试带上它':grade===3?'这已经是集邮的最短路线了':'最快可以用 '+n+' 步带回邮票'}</p>
      </div>
    </div>
    <div class="actions">
      ${btn('labExit','compass','回游乐场')}${btn('labCode','code','图纸码')}${pill('restart','again','重试')}
      ${btn('next',side.day?'calendar':'pencil',side.day?'换一天':'回工坊','primary')}
    </div>
  </article>`;
}
