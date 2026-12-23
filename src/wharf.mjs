import { icon, btn } from './icons.mjs';
import { FLEET } from './ferry.mjs';
import { CITIES } from './routes.mjs';
import { COURSES, timeText, medal } from './navigation.mjs';
import { pill, kbd, number } from './views.mjs';
import { postage } from './stamps.mjs';

const close=()=>btn('close','cross','关闭','disc close','关闭 · Esc');
const titles=['','平安进港','乘风破浪','金锚船长'];
const soundBtn=o=>btn('sound',o.sound?'sound':'quiet',o.sound?'静音':'打开声音');
export function wharf(log,o){
  const c=COURSES[log.c],city=CITIES[log.c],rec=log.courses[log.c],med=medal(c,rec.best);
  return `<div class="wharfHeading">
    ${btn('home','prev','返回首页','disc','返回首页 · Esc')}
    <b>鼠标船坞</b>
  </div>
  <div class="boatTools"><span class="seaMute">${soundBtn(o)}</span>
    ${btn('seaHelp','info','驾驶手册','disc','驾驶手册 · /')}</div>
  <article class="boarding panel paper" style="--city:${city.ink}">
    <div class="boardingTitle"><span>${icon('anchor')}航线 ${number(log.c+1)}</span>
      ${btn('seaList','map','海图','flat')}</div>
    <h2>${c.name}</h2><div class="quaySub">${city.name} · ${c.points.length} 封信</div>
    <p>${c.clue}</p>
    <dl class="personal">
      <dt>${icon('trophy')}金锚目标</dt><dd>${timeText(c.gold)}</dd>
      <dt>${icon('speed')}${med?titles[med]:'个人纪录'}</dt><dd>${med?timeText(rec.best):'尚未起航'}</dd>
    </dl>
    <div class="changeRoute">${btn('seaCity-7','prev','上一条航线')}
      <div class="courseDots">${COURSES.map(k=>'<i class="'+(k.id===log.c?'here':log.courses[k.id].best?'won':'')+'"></i>').join('')}</div>
      ${btn('seaCity-1','next','下一条航线')}</div>
    <div class="boardingActions">
      ${btn('seaRace','play','出海捞信','primary','出海捞信 · Enter')}
      ${pill('seaFree','compass','自由航行')}
    </div>
  </article>
  <div class="pickShip" style="--boat:${FLEET[log.ship].line}">
    <div class="shipName">${icon('ship')}<b>${FLEET[log.ship].name}</b><small>${number(log.ship+1)} / 08</small></div>
    <div class="fleet">${FLEET.map((f,i)=>`<button data-action="seaShip-${i}" style="--hull:${f.hull};--coat:${f.body};--mark:${f.line}" aria-label="${f.name}" aria-pressed="${i===log.ship}" title="${f.name}"><i></i></button>`).join('')}</div>
  </div>`;
}

export function raceView(run,log,o){
  const c=run.c,best=log.courses[log.c].best;
  return `<div class="raceTop"><div class="raceID">
    ${btn('seaPause','pause','暂停','disc','暂停 · Esc')}
    <span><b>${run.free?'自由航行':c.name}</b><small>${FLEET[log.ship].name}</small></span>
  </div>
  <div class="raceMeter">
    ${run.free?icon('bottle')+'<b id="foundText">寻找漂流瓶</b>':
      icon('mail')+'<b id="collected">0 / '+c.points.length+'</b><span id="clock">00:00.00</span>'}
  </div>
  <div class="boatTools">
    <span class="seaMute">${soundBtn(o)}</span>
    ${btn('seaCam','cameraMode','切换视角','disc','俯瞰或跟随 · C')}
    ${btn('seaSnap','photo','保存照片','disc','拍照 · P')}
  </div></div>
  <div class="navRadar">
    <canvas id="radar" width="356" height="356" aria-label="海上航线图"></canvas>
    <span>${run.free?CITIES[c.id].name:best?'最佳 '+timeText(best):'金锚 '+timeText(c.gold)}</span>
  </div>
  <div class="sailPrompt">
    <div class="steerHint">按住 ${kbd('W')} 前进，${kbd('A')} ${kbd('D')} 转向</div>
    <div class="dragHint">也可以按住水面，左右拖动掌舵</div>
    <div class="touchHint">按住水面前进 · 左右拖动掌舵</div>
  </div>
  <div class="speedDevice">
    <div class="boostLine"><div class="fuel"><i></i></div>
    <div class="speedNum"><b id="velocity">0.0</b><small>节</small></div></div>
    ${btn('seaBoost','turbo','加速','boost','按住加速 · 空格')}
  </div>
  <div id="guideArrow" hidden><i></i><b></b></div>
  <div id="seaStick" hidden><i></i></div>`;
}

export function captainBook(){
  return `<article class="panel helpPanel paper seaHelp">
    ${close()}<h2 id="titleBar">驾驶手册</h2>
    <p>按顺序驶进亮着的金圈，把海上的信捞起来。金色信封是当前目标，白色信封是下一站。收齐后就能靠岸，没有倒计时。</p>
    <div class="hotkeys">
      <span>${kbd('W')} 前进</span><span>${kbd('S')} 刹车、倒船</span>
      <span>${kbd('A')} 左转</span><span>${kbd('D')} 右转</span>
      <span>${kbd('空格')} 加速</span><span>${kbd('C')} 切换视角</span>
      <span>${kbd('P')} 保存照片</span><span>${kbd('Esc')} 暂停、返回</span>
    </div>
    <p>方向键也能开船。用鼠标或手指按住水面前进，左右拖动转弯，往下拖可以倒船。</p>
    <p>直道上按住加速，捞信和松开加速都会补充能量。急转弯时松一松油门，船会沿水面滑行一段。</p>
    <p class="mechs">想慢慢逛就选自由航行。每处海湾都藏着一封瓶中信，捡到后可以在海图里随时重读。</p>
  </article>`;
}
export function seaAtlas(log) {
  const count=log.courses.filter(r=>r.bottle).length;
  return `<article class="panel paper seaBook">
    ${close()}<h2 id="titleBar">海图</h2>
    <p>找到的瓶中信 ${count} / 8 · 点击船票换航线</p>
    <div class="seaTickets">${COURSES.map(c=>{
      const record=log.courses[c.id],rank=medal(c,record.best);
      return `<div class="seaTicket">
        <button class="seaCourse" data-action="seaVisit-${c.id}" aria-pressed="${log.c===c.id}">
          <span class="stampEdge">${postage(c.id)}</span>
          <span><b>${c.name}</b><small>${rank?titles[rank]+' · '+timeText(record.best):'金锚 · '+timeText(c.gold)}</small></span>
        </button>
        <button class="readBottle disc" data-action="seaRead-${c.id}" ${record.bottle?'':'disabled'} title="${record.bottle?'读瓶中信':'漂流瓶还在海上'}" aria-label="${CITIES[c.id].name}的瓶中信">${icon('bottle')}</button>
      </div>`;
    }).join('')}</div>
    <button class="switchRow ghostToggle" role="switch" aria-checked="${log.ghost}" data-action="seaGhost">跟自己的最佳航迹比赛<i></i></button>
  </article>`;
}
export function bottled(c) {
  return `<article class="panel paper vial">
    ${close()}<span class="stampEdge">${postage(c.id)}</span>
    <h2 id="titleBar">${CITIES[c.id].name}的瓶中信</h2>
    <p>${c.text}</p>
    <div class="actions">${btn('close','check','收进海图','primary')}</div>
  </article>`;
}
export function seaPause(run){
  return `<article class="panel paper pausePanel">
    ${close()}<h2 id="titleBar">暂时抛锚</h2><p>${run.free?CITIES[run.c.id].name+' · 自由航行':run.c.name+' · '+timeText(run.time)}</p>
    <div class="pauseList">
      ${btn('close','play','继续航行','primary')}
      ${btn('seaRestart','again','重新出发','rowBtn')}
      ${btn('seaHelp','info','驾驶手册','rowBtn')}
      ${btn('seaDock','ship','回到船坞','rowBtn')}
      ${btn('home','home','回到首页','rowBtn')}
    </div>
  </article>`;
}
export function finishView(run,rec,improved){
  const c=run.c;
  const seconds=Math.ceil(run.time*100-.000001)/100;
  const rank=medal(c,seconds);
  return `<article class="panel paper finishCard" style="--city:${CITIES[c.id].ink}">
    <div class="medallion grade${rank}">${icon('anchor')}</div>
    <h2 id="titleBar">${titles[rank]}</h2>
    <p>${c.name} · 捞起 ${run.index} 封信</p>
    <strong>${timeText(seconds)}</strong>
    <span class="bestRace">${improved?'个人新纪录':'个人最佳 '+timeText(rec.best)}</span>
    <div class="raceSummary">
      <span>航程 ${Math.round(run.distance)} 米</span>
      <span>碰撞 ${run.bumps} 次</span>
      <span>金锚 ${timeText(c.gold)}</span>
    </div>
    ${run.stowed?btn('seaRead-'+c.id,'bottle','打开瓶中信','footBtn'):''}
    <div class="actions">
      ${pill('seaDock','ship','船坞')}
      ${pill('seaRace','again','重试')}
      ${btn('seaNext','next',c.id===7?'回海盐湾':'下一湾','primary')}
    </div>
  </article>`;
}
