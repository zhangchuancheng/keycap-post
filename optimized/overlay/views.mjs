import { ROUTES, CITIES } from './routes.mjs';
import { grade, par, tally, readMoves, hasEnding, showEnding } from './trip.mjs';
import { btn,icon } from './icons.mjs';
import { postage,postmark } from './stamps.mjs';
import { canFly, legal, CELLS } from './board.mjs';
import { VOICES } from './key-voices.mjs';

export const $=q=>document.querySelector(q);
export const kbd=k=>'<kbd>'+k+'</kbd>';
export const pill=(a,i,l,title)=>btn(a,i,l,'pill',title);
const close=(action='close')=>btn(action,'cross','关闭','disc close','关闭 · Esc');
const audioBtn=on=>btn('sound',on?'sound':'quiet',on?'静音':'打开声音','disc audio');
export const number=i=>String(i).padStart(2,'0');
function duskSwitch(on) {
  const moon='<path d="M17.9 16.9A8.9 8.9 0 0 1 7.1 6.1a8.7 8.7 0 1 0 10.8 10.8Z" fill="currentColor"/><path d="m15 1 1.1 3.8L20 6l-3.9 1.2L15 11l-1.1-3.8L10 6l3.9-1.2ZM21 9l.75 2.25L24 12l-2.25.75L21 15l-.75-2.25L18 12l2.25-.75Z" fill="#ffd36a"/>';
  const sun='<circle cx="12" cy="12" r="5" fill="currentColor"/><path d="M12 1v3m0 16v3M1 12h3m16 0h3M4.2 4.2l2.1 2.1m11.4 11.4 2.1 2.1M4.2 19.8l2.1-2.1M17.7 6.3l2.1-2.1" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>';
  return '<button class="pill duskSwitch" data-action="lanterns" aria-label="灯会夜景" aria-pressed="'+!!on+'" aria-keyshortcuts="Shift+L" title="灯会夜景 · Shift + L"><svg aria-hidden="true" viewBox="0 0 24 24">'+(on?sun:moon)+'</svg><span>'+(on?'熄灯':'点灯')+'</span></button>';
}
export function topbar(mode,o) {
  if (mode==='home') return duskSwitch(o.lanterns)+btn('photo','photo','自由拍照','disc','自由拍照 · .')+btn('scenery','landscape','首页风景','disc','首页风景 · ← →')+audioBtn(o.sound)+btn('settings','gear','设置');
  if (mode==='photo') return btn('close','cross','退出拍照','disc','退出拍照 · Esc');
  return audioBtn(o.sound)+btn('photo','photo','拍照','disc','拍照 · .')+btn('pause','pause','暂停','disc','暂停 · Esc');
}
export function renderTitle(book) {
  const count=tally(book);
  $('.enterGame span').textContent=book.position||count.routes?'继续送信':'出发送信';
  $('.albumLink').innerHTML=icon('book')+'航线册';
  $('.menuLinks [data-action="arcade"]').innerHTML=icon('compass')+'游乐场';
}
export function arcade() {
  const cards=[['jam',5,'海风电台','按键演奏，录一盘自己的磁带'],['sea',0,'鼠标船坞','开船捞信，找八封漂流瓶里的留言'],
    ['daily',2,'每日一封','每天一条新邮路，可以补送近七天的信'],['maker',4,'邮路工坊','摆机关、试走，做一张图纸给朋友'],
    ['echo',3,'回声试轴铺','试听八种键音，跟着亮键敲一遍']];
  return `<article class="panel paper arcadePanel">${close()}<h2 id="titleBar">游乐场</h2>
    <div class="pastimes">${cards.map(([action,c,label,text])=>`
      <button data-action="${action}" style="--city:${CITIES[c].ink}">
        <span class="stampEdge">${postage(c)}</span>
        <span><b>${label}</b><small>${text}</small></span>${icon('next')}
      </button>`).join('')}</div>
    </article>`;
}
export function setupHud(trip,side=null) {
  const {b}=trip,c=CITIES[b.c];
  $('.location').innerHTML=`
    ${side?btn('pause',side.day?'calendar':'pencil',side.day?'每日邮路':'自制邮路','disc'):btn('atlas','map','航线册','disc','航线册 · ,')}
    <div><b>${c.name}</b><small>${side?b.name:number(b.c+1)+'-'+(b.i+1)+'&emsp;'+b.name}</small></div>`;
  $('.playTools').innerHTML=`
    ${b.spring?btn('glide','glide','滑翔','pill glide','切换滑翔 · 空格'):''}
    ${btn('undo','undo','退一步','pill undo','退一步 · Backspace')}
    ${btn('hint','hint','提示','pill hint','给一步提示 · /')}`;
}
export const denied={
  same:'小邮差就在这里，跳到旁边吧',
  wall:'屋顶没有空位，换个能落脚的键',
  broken:'玻璃桥已落下，可以退一步',
  gate:'桥还没亮，先踩开关键',
  tide:'等下一拍，这些键就会升起',
  far:'跳不到那么远，先按周围亮着的键',
  short:'滑翔会跳过一格，按空格可取消',
  used:'这趟的滑翔已经用过了',
};
export function keyTip(trip,k) {
  const {b,s}=trip;
  if(b.exit[k])return '漩涡 '+k+' → '+b.exit[k];
  if(b.wind[k])return '顺风 '+k+' → '+b.wind[k];
  if(b.frag[k])return b.frag[k]&s.broken?'玻璃桥已经落下':'玻璃键，离开后落下';
  if(b.button.includes(k))return s.on?'踩下关闭桥':'踩下点亮桥';
  if(b.gate.includes(k))return s.on?'桥亮了，可以通过':'踩 '+[...b.button].join(' 或 ')+' 开桥';
  if((s.beat?b.low:b.high).includes(k))return '下一拍升起';
  if((s.beat?b.high:b.low).includes(k))return '下一拍落下';
  if(k===b.stamp&&!s.stamp)return '邮票 · '+k;
  if(b.mail.includes(k))return b.mail.indexOf(k)<s.next?'已送达':'第 '+(b.mail.indexOf(k)+1)+' 站 · '+k;
  return '';
}
export function guide(trip) {
  const {b,s,count,next}=trip;
  if (trip.done) return '送达了！';
  if (trip.fly) return legal(b,s,true).length?'滑翔已展开，选第二圈的键。空格取消':'这一圈没有落脚点，先收起滑翔';
  if (trip.stuck) return '前面没有落脚点，退一步换条路吧';
  if (b.id===0) {
    // The opening route also allows detours, undo, and a resumed save. Never
    // present an address as the next button unless a single hop can reach it.
    if(!count)return '按 '+kbd('T')+' 去拿邮票，或按 '+kbd('G')+' 靠近信箱';
    const step=trip.hint(),direct=!trip.try(next).fail;
    if(s.stamp&&direct)return '邮票在包里，按 '+kbd(next)+' 送达';
    if(s.stamp&&s.at==='Y'&&!trip.try('H').fail&&!trip.try('U').fail)
      return '按 '+kbd('H')+' 或 '+kbd('U')+' 靠近信箱';
    if(direct&&step&&!s.stamp)return '按 '+kbd(next)+' 送信，或先按 '+kbd(step.k)+' 去集邮';
    if(step)return '按 '+kbd(step.k)+(s.stamp?' 靠近信箱':step.k===b.stamp?' 拿到邮票':' 往邮票走');
  }
  if (b.id===1&&!count) return '按顺序送到 '+[...b.mail].map(kbd).join(' → ');
  if (b.id===2&&!count) return '数字行也能跳，试试 '+kbd('0');
  if (b.i===0&&!count) return CITIES[b.c].clue;
  if (b.button&&!s.on) return '踩 '+[...b.button].map(kbd).join(' 或 ')+' 点亮桥';
  if (b.spring&&canFly(b,s)) return '空格可滑翔一次，下一站 '+kbd(next);
  if (b.high||b.low) return '每跳一步，升降键就会换班';
  if (!s.stamp&&s.next===b.mail.length-1) return '最后一站 '+kbd(next)+'，邮票还在 '+kbd(b.stamp);
  return '下一站 '+kbd(next)+(s.stamp?'&emsp;邮票已入袋':'&emsp;沿途邮票在 '+kbd(b.stamp));
}
function touchKeys(trip,suggestion) {
  const {b,s,fly}=trip,center=CELLS[s.at];
  const entry=m=>{
    const k=m.k,end=m.s.at,dest=CELLS[k],dx=dest.x-center.x,dy=dest.r-center.r;
    const dir=(dx<0?'左':dx>0?'右':'')+(dy<0?'上':dy>0?'下':'');
    const [label,kind]=m.ride?['到 '+end,'ride']:end===trip.next?['送信','mail']:
      end===b.stamp&&!s.stamp?['邮票','stamp']:b.button.includes(end)?[s.on?'关桥':'开桥','bolt']:
      b.frag[end]?['玻璃','frag']:b.high.includes(end)||b.low.includes(end)?['升降','tide']:['',''];
    const hint=k===suggestion;
    const name=[k,dir,label,hint?'提示落点':''].filter(Boolean).join('，');
    return '<button data-action="hop-'+k+'" class="touchKey '+kind+(hint?' suggested':'')+
      '" aria-label="'+name+'" style="--dx:'+dx+';--dy:'+dy+'">'+k+
      (label?'<small>'+label+'</small>':'')+'</button>';
  };
  const hops=legal(b,s,fly).sort((a,b)=>CELLS[a.k].r-CELLS[b.k].r||CELLS[a.k].x-CELLS[b.k].x);
  if(!hops.length)return '';
  return '<div class="touchCaption">停在 '+s.at+'<span></span>'+(fly?'滑翔到':'跳到')+'</div>'+
    '<div class="touchRow" data-here="'+s.at+'">'+hops.map(entry).join('')+'</div>';
}
export function updateHud(trip,prompt='',suggestion='') {
  const {b,s,count}=trip;
  $('.route').innerHTML=`<div class="address">${icon('mail')}${[...b.mail].map((k,i)=>
      (i?icon('next','then'):'')+'<kbd class="'+(s.next===i?'now':s.next>i?'sent':'')+'">'+(s.next>i?icon('check'):k)+'</kbd>').join('')}</div>
     <div class="want ${s.stamp?'got':''}">${icon('ticket')}${s.stamp?icon('check'):kbd(b.stamp)}</div>`;
  $('.steps').innerHTML=`${icon('steps')}<span><b>${count}</b> 步</span><small>集邮最短 ${par(b)} 步</small>`;
  const undo=$('.undo');if(undo)undo.disabled=!count;
  const glide=$('.glide');
  if (glide) {
    glide.classList.toggle('engaged',trip.fly);
    glide.setAttribute('aria-pressed',String(trip.fly));
    glide.disabled=s.jumped;
    $('button.glide span').textContent=s.jumped?'已用':trip.fly?'收起':'滑翔';
  }
  $('#notice').innerHTML=prompt||guide(trip);
  const choices=$('#choices');
  const focused=choices.contains(document.activeElement);
  choices.innerHTML=touchKeys(trip,suggestion);
  choices.classList.toggle('flying',trip.fly);
  choices.setAttribute('aria-label','邮差在 '+s.at+'，选择'+(trip.fly?'滑翔':'跳跃')+'落点');
  if(focused&&!trip.done){
    const target=choices.querySelector('.suggested')||choices.querySelector('button');
    (target||undo)?.focus({preventScroll:true});
  }
  $('.route').setAttribute('aria-label','当前在 '+s.at+(trip.next?'，送往 '+trip.next:'，已送达')+
    (s.stamp?'，已拿到邮票':'，邮票在 '+b.stamp));
}
export function progressBadge(value) {
  return '<span class="markers" aria-label="奖励 '+value+'/3">'+['mail','ticket','trophy'].map((id,i)=>icon(id,i<value?'found':'missing')).join('')+'</span>';
}

export function atlas(book,index) {
  const city=CITIES[index], stats=tally(book);
  return `<article class="panel atlasPanel paper" aria-labelledby="titleBar" style="--city:${city.ink}">
    ${close()}
    <header class="albumHead">
      <div class="bookName">${icon('book')}<h2 id="titleBar">航线册</h2></div>
      <div class="totals"><b>${icon('mail')}${stats.routes} / 24</b><b>${icon('ticket')}${stats.stamps} / 24</b><b>${icon('trophy')}${stats.medals} / 24</b></div>
    </header>
    <div class="destinations" role="group" aria-label="岛屿">
      ${CITIES.map((c,i)=>`
        <button class="stampSlot ${i===index?'chosen':''}" data-action="city-${i}" aria-label="${c.name}" aria-pressed="${i===index}" style="--turn:${[-2,2,-1.4,2,-1,1.4,-1.5,2][i]}deg;--off:${i%2===0?0:1};--city:${c.ink}">
          <span class="stampEdge">${postage(i)}</span>
          ${[0,1,2].every(j=>book.records[i*3+j])?'<span class="seal">'+icon('check')+'</span>':''}
        </button>`).join('')}
    </div>
    <div class="atlasBody">
      <div class="destination">
        <h3>${city.name}</h3>
        <div class="english">${city.english}</div>
        <p>${city.clue}</p>
      </div>
      <div class="routeList">
        ${[0,1,2].map(j=>{
          const b=ROUTES[index*3+j], rec=book.records[b.id], resume=book.position&&book.last===b.id;
          return `<div class="entryRow">
              <button data-action="route-${b.id}" class="entry" aria-label="${resume?'继续':''}${b.name}">
                <span class="no">${j+1}</span><span class="shortName">${b.name}${resume?'<em>继续</em>':''}</span>
                ${progressBadge(grade(book,b))}${icon('next','arrow')}
              </button>
              ${rec?btn('letter-'+b.id,'book','读回信','disc letterLink',b.who+'的回信'):''}
            </div>`;
        }).join('')}
      </div>
    </div>
    ${hasEnding(book)?'<div class="completeBook">'+pill('desk','mail','桌边来信')+'</div>':''}
    <footer class="albumFoot">${icon('mail')}送达&emsp;${icon('ticket')}带回邮票&emsp;${icon('trophy')}用最少步数带回邮票</footer>
  </article>`;
}

export function results(trip,book,archive=false) {
  const {b,s,count}=trip, city=CITIES[b.c], rec=book.records[b.id];
  const score=archive?grade(book,b):s.stamp?(par(b)===count?3:2):1;
  const actual=archive?readMoves(rec.stamp||rec.best).length:count;
  const final=b.id===ROUTES.length-1;
  const sendTo=showEnding(book,b)?'回到桌边':final?'返回航线册':b.i===2?'乘船去下一站':'下一封信';
  return `<article class="panel results" style="--city:${city.ink}">
    <div class="paper card">
      ${archive?close('backAtlas'):''}
      <header><h2 id="titleBar">${archive?'岛上来信':score===3?'完美投递':'信送到了'}</h2>
        <span class="cardTown">${city.name}&emsp;${b.name}</span>
      </header>
      <div class="postcard">
        <div class="story"><p>${b.text.replaceAll('\n','<br>')}</p><span>—— ${b.who}</span></div>
        <div class="stampArea">
          <div class="stampEdge ${score===1?'ghost':''}">${postage(b.c)}</div>
          ${postmark(b.c,score===3?'特快件':score===2?'已集邮':'已送达')}
        </div>
      </div>
      <div class="earned">${progressBadge(score)}
        <span class="actual">${actual} 步</span>
        <small>${score===3?'集邮最短路线':score===2?'最短 '+par(b)+' 步可拿奖杯':'下次可以顺路去 '+b.stamp+' 拿邮票'}</small>
      </div>
    </div>
    <div class="actions">
      ${archive?'':btn('home','home','回到首页','disc')}
      ${archive?pill('backAtlas','prev','航线册'):btn('atlas','map','航线册','disc')}
      ${pill('restart','again','再送一次')}
      ${archive?btn('replay','play','看回放','primary'):btn('next','play',sendTo,'primary')}
    </div>
  </article>`;
}
export function pauseView(trip) {
  return `<article class="panel paper pausePanel">
    ${close()}<h2 id="titleBar">歇一会儿</h2>
    <p>${CITIES[trip.b.c].name}&emsp;${trip.b.name}</p>
    <div class="pauseList">
      ${btn('close','play','继续送信','primary')}
      ${btn('restart','again','重新出发','rowBtn')}
      ${btn('atlas','map','航线册','rowBtn')}
      ${btn('help','info','怎么玩','rowBtn')}
      ${btn('settings','gear','设置','rowBtn')}
      ${btn('home','home','回到首页','rowBtn')}
    </div>
  </article>`;
}

export function settings(o,storage,noGPU=false) {
  const toggle=(key,label)=>`<button class="switchRow" data-action="toggle-${key}" role="switch" aria-checked="${o[key]}"><span>${label}</span><i></i></button>`;
  return `<article class="panel paper optionsPanel">
    ${close()}<h2 id="titleBar">设置</h2>
    ${toggle('sound','游戏声音')}${toggle('music','背景音乐')}
    <label class="switchRow"><span>敲击声</span><select id="keyVoice" aria-label="敲击声">
      ${['关闭','随岛切换',...VOICES.map(p=>p.name)].map((label,i)=>'<option value="'+(i-2)+'" '+(o.voice===i-2?'selected':'')+'>'+label+'</option>').join('')}
    </select></label>
    <label class="switchRow"><span>音量</span><input type="range" id="volume" aria-label="音量" min="0" max="100" value="${Math.round(o.volume*100)}"></label>
    <label class="switchRow"><span>画质</span><select aria-label="画质" id="quality">
      ${[['high','3D 高清'],['normal','3D 标准'],['low','3D 省电'],['paper','平面插画']].map(([v,l])=>'<option value="'+v+'" '+((noGPU?'paper':o.quality)===v?'selected':'')+'>'+l+'</option>').join('')}
    </select></label>
    ${noGPU?'<p class="footnote">图形加速暂不可用，已自动使用平面插画。</p>':''}
    ${toggle('reduced','减少动态效果')}
    <div class="storageBtns">${pill('export','download','导出存档')}${pill('import','upload','导入存档')}</div>
    <p class="footnote">${storage?'进度自动保存在当前浏览器。移动游戏文件前建议导出存档。':'浏览器无法保存进度，关掉游戏前请导出存档。'}</p>
    ${btn('help','info','玩法与按键','footBtn')}
  </article>`;
}
export function guideText(b) {
  const list=[
    ['glass','玻璃键','跳走后会塌下，撤回能恢复。'],
    ['wind','顺风键','沿箭头再飞一段，只计一步。'],
    ['button','开关键','踩一下点亮桥，再踩一下关闭。'],
    ['portals','漩涡键','一对圆环相通，另一对是菱形。'],
    ['high','升降键','上箭头能落脚，每跳一步上下换班。'],
    ['spring','滑翔','按空格选第二圈的键，每关只能用一次。'],
  ].filter(([key])=>key==='wind'?Object.keys(b.wind).length:key==='high'?b.high||b.low:b[key]);
  return `<article class="panel paper helpPanel">
    ${close()}<h2 id="titleBar">怎么玩</h2>
    <p>你是住在键盘上的小邮差。按下亮边的字母或数字，或者点一下键帽，就能跳过去。</p>
    <ul>
      <li>${icon('mail')}<span>按上方顺序，把信送到红色信箱。碰到最后一只信箱就过关。</span></li>
      <li>${icon('ticket')}<span>想集邮的话，送完最后一封前去拿金色邮票。</span></li>
      <li>${icon('trophy')}<span>集邮并走完最短路线可拿奖杯。按一次提示看下一步，再按一次让纸飞机沿途引路。点停止即可收起。</span></li>
    </ul>
    ${list.length?'<div class="mechs">'+list.map(([,h,t])=>'<p><b>'+h+'</b> '+t+'</p>').join('')+'</div>':''}
    <div class="hotkeys">${[['Backspace','退一步'],['Delete','重走'],['/','提示'],['方向键','选落点'],['Enter','起跳'],['Esc','暂停或返回'],[',','航线册'],['.','拍照']].map(([k,t])=>'<span>'+kbd(k)+' '+t+'</span>').join('')}</div>
    <p class="footnote">首页按 <kbd>M</kbd> 漫游八岛，按 <kbd>Shift + G</kbd> 召集住户合影。想听他们的故事，点键盘左下角的小动物。</p>
    <p class="footnote">中文输入法拦截按键时，可切换到英文输入。也可以用鼠标或触屏。</p>
  </article>`;
}
