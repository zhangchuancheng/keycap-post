import { CELLS, ROWS, KEYS, start } from './board.mjs';
import { CITIES, ROUTES } from './routes.mjs';
import { btn, icon } from './icons.mjs';
import { $, pill, kbd } from './views.mjs';
import { BEATS, TRACKS, HUES, PADS, TITLES, Transport, scaleName, pitchText, preset, copySong, tapCell, keysIn, noteCount, songFromTrail } from './music.mjs';
import { Trip } from './trip.mjs';
import { Instrument, encodeWave } from './synth.mjs';
import { postage } from './stamps.mjs';

const close=()=>btn('close','cross','关闭','disc close','关闭 · Esc');
const firstKeys=['1','Q','A','Z'];
const numbers=Array.from({length:BEATS},(_,i)=>i);
const slots=['A','B','C'];
const pick=(r,k)=>'<button class="soundPick" data-action="jp-'+r+'" title="按第 '+(r+1)+' 排任一键换音"><i></i>'+TRACKS[r]+'<b>'+k+'</b></button>';

function transportView(){
  return `<div class="jamBanner">
    ${btn('home','prev','返回首页','disc','返回首页 · Esc')}
    <div><h2>海风电台</h2><small id="station"></small></div>
  </div>
  <div class="jamTools">
    <span id="muteCell"></span>${btn('jh','info','电台玩法','disc','电台玩法 · /')}
  </div>
  <div class="tuneTitle">
    ${btn('jc-7','prev','上一座岛','disc')}
    <button id="tuneTown" data-action="jl"></button>
    ${btn('jc-1','next','下一座岛','disc')}
  </div>
  <div id="liveNote" aria-hidden="true"></div>
  <div class="console">
    <header>
      <div class="tape">
        ${btn('jl','radio','曲库','flat')}
        <div id="slots">${slots.map((s,i)=>'<button title="磁带 '+s+'" data-action="jt-'+i+'">'+s+'</button>').join('')}</div>
      </div>
      <div class="beatControls">
        <button id="loop" data-action="jplay" title="播放或停止 · 空格"></button>
        <button id="arm" data-action="jar" title="录一圈 · Enter"></button>
      </div>
      <div class="tempo">
        ${btn('jb-0','minus','减慢','disc')}${'<div><b id="bpm"></b><span>BPM</span></div>'}${btn('jb-1','plus','加快','disc')}
      </div>
      <div class="mixActions">
        ${btn('ju','undo','撤销','disc','撤销 · Backspace')}
        ${btn('jx','clear','清空','disc','清空磁带，可撤销')}
        ${btn('jw','download','导出','flat','导出四圈 WAV')}
      </div>
    </header>
    <div id="gridWrap">
      ${TRACKS.map((track,r)=>'<div class="line" style="--pigment:'+HUES[r]+'"><div class="pickBox">'+pick(r,firstKeys[r])+'</div>'+
        '<div class="beatRow" role="group" aria-label="'+track+'">'+numbers.map(i=>'<button data-action="jg-'+(r*16+i)+'" tabindex="'+(r+i===0?0:-1)+'"></button>').join('')+'</div></div>').join('')}
    </div>
    <footer><span id="recordStatus" role="status"></span><span id="noteCount"></span>
      <div class="half"><button data-action="jf-0" aria-label="第一小节" aria-pressed="true">1</button>
      <button data-action="jf-1" aria-label="第二小节" aria-pressed="false">2</button></div>
    </footer>
  </div>`;
}

export function radioLibrary(song,book,byRoute=false) {
  const sent=ROUTES.filter(b=>book.records[b.id]);
  const routes=sent.length?sent.map(b=>{
    const city=CITIES[b.c];
    const rec=book.records[b.id];
    const line=(rec.stamp||rec.best).replaceAll('^','');
    return `<button data-action="jr-${b.id}" style="--city:${city.ink}">
      <span class="stampEdge">${postage(b.c)}</span>
      <span><b>${b.name}</b><small>${line.slice(0,15)}${line.length>15?'…':''} · ${line.length} 步</small></span>
      </button>`;
  }).join(''):'<div class="noSong">'+icon('mail')+'送到第一封信后，就能把走过的键谱成曲子。</div>';
  return `<article class="panel paper radioLibrary">
    ${close()}<h2 id="titleBar">海风曲库</h2>
    <div class="stations">
      <button data-action="jbrowse-0" aria-pressed="${!byRoute}">${icon('radio')}岛屿小曲</button>
      <button data-action="jbrowse-1" aria-pressed="${byRoute}">${icon('mail')}我的邮路 · ${sent.length}</button>
    </div>
    <p>${byRoute?'将投递回放中的按键编成两小节。送达和集邮时，还能听到额外的和声。':'选一首放到当前磁带，接着按键就能跟弹。想换回上一首，可以撤销。'}</p>
    <div class="airSongs">${byRoute?routes:CITIES.map((city,c)=>`
      <button data-action="jd-${c}" style="--city:${city.ink}">
        <span class="stampEdge">${postage(c)}</span>
        <span><b>${TITLES[c]}</b><small>${city.name} · ${preset(c).bpm} BPM</small></span>
      </button>`).join('')}</div>
    <div class="storageBtns">${pill('jx','plus','从空白开始')}${pill('close','prev','回到'+CITIES[song.c].name)}</div>
  </article>`;
}
export function jamGuide() {
  return `<article class="panel paper helpPanel radioHelp">
      ${close()}<h2 id="titleBar">来录一小段</h2>
      <p>按字母、数字或点岛上的键。四排从上到下是风铃、拨弦、低音和鼓。每个音都配好了调，可以放心合奏。</p>
      <p><b>先听听</b>&emsp;点曲库选首小曲，或按 ${kbd('空格')} 播放当前磁带。岛名两边的箭头只换调和风景。</p>
      <p><b>自己录</b>&emsp;切到空白磁带，按 ${kbd('Enter')}，敲下第一个音开始。两小节后停止录入，自动循环。再录一圈就能叠加乐器。</p>
      <p><b>改几拍</b>&emsp;按一个键选音，再点对应轨道的小格添加或去掉这个音。点轨道名能试音和换音。每轨每格能放三个音。</p>
      <p>鼓组从 ${kbd('Z')} 到 ${kbd('M')} 依次是${PADS.join('、')}。</p>
      <div class="hotkeys">${[['Backspace','撤销'],['Esc','返回'],['− / =','调速'],['/','电台玩法']].map(([k,t])=>'<span>'+kbd(k)+' '+t+'</span>').join('')}</div>
      <p class="footnote">三盘磁带随航线册一起保存。导出会生成四圈立体声 WAV。这里只记游戏内的音符，不采集麦克风。</p>
  </article>`;
}

export class Jam {
  constructor(game,download) {
    this.game=game;
    this.audio=game.audio;this.world=game.world;
    this.download=download;
    this.selected=firstKeys.slice();
    this.transport=new Transport();
    const extras=game.book.extras;
    this.tapes=extras.radio??={slot:0,songs:[preset(0),null,null]};
    this.song=this.tapes.songs[this.tapes.slot]??=preset(0,true);
    this.history=this.tapes.history??=[[],[],[]];
    this.pending=[];this.silence=new Map();this.sources=new Set();
    this.audioClock=!!this.audio.ctx;
    this.instrument=new Instrument(this.song.c);
    this.audio.paused=true;this.audio.apply();
    this.keyNoteTime=0;
    this.stage();
    this.view=$('#jam');
    this.view.innerHTML=transportView();
    this.pads=[...this.view.querySelectorAll('.beatRow button')];
    this.paint();this.save();
  }
  now() {
    const ctx=this.audio.ctx;
    if(!ctx)return performance.now()/1000;
    if(!this.audioClock){
      // Audio can be unlocked midway through a silent take. Both clocks count seconds
      // but start at different instants, so rebase scheduled flashes along with the playhead.
      this.audioClock=true;
      const shift=ctx.currentTime-performance.now()/1000;
      if(this.transport.running)this.transport.clock+=shift;
      for(const cue of this.pending)cue.when+=shift;
    }
    return ctx.currentTime;
  }
  save() {
    this.tapes.songs[this.tapes.slot]=this.song;
    this.game.persist();
  }
  stage() {
    const b=ROUTES[this.song.c*3];
    this.world.setStage(b,start(b),'jam');
    this.world.keys.selected=this.selected;this.world.keys.refresh();
    this.world.update(0);
    this.instrument.setTown(this.song.c);
    this.prepare=[...new Set(this.song.pattern.join('')+KEYS)];
  }
  remember() {
    const list=this.history[this.tapes.slot];
    list.push(copySong(this.song));
    if(list.length>16)list.shift();
  }
  undo() {
    this.stop();
    const previous=this.history[this.tapes.slot].pop();
    if(!previous)return;
    const changed=previous.c!==this.song.c;
    this.song=previous;
    if(changed)this.stage();
    this.paint();this.save();
  }
  load(song,play=false) {
    this.stop();
    const changed=song.c!==this.song.c;
    this.song=song;
    if(changed)this.stage();
    this.paint();this.save();
    if(play)this.togglePlay();
  }
  label() {
    const s=this.song;
    $('#station').textContent='磁带 '+slots[this.tapes.slot]+' · '+scaleName(s.c);
    $('#tuneTown').innerHTML=icon('note')+'<span>'+CITIES[s.c].name+'</span>';
    $('#bpm').textContent=s.bpm;
    $('#muteCell').innerHTML=this.audio.options.sound?btn('sound','sound','静音'):btn('sound','quiet','打开声音');
    for(const [i,cell] of [...this.view.querySelectorAll('#slots button')].entries()){
      cell.setAttribute('aria-pressed',String(i===this.tapes.slot));
      cell.title='磁带 '+slots[i]+(this.tapes.songs[i]&&noteCount(this.tapes.songs[i])?' · 已录音':' · 空白');
    }
  }
  status() {
    const t=this.transport;
    const rec=t.recording||t.armed;
    this.view.classList.toggle('playing',t.running);
    this.view.classList.toggle('recording',rec);
    $('#loop').innerHTML=icon(t.running?'stop':'play')+'<span>'+(t.running?'停止':'播放')+'</span>';
    $('#loop').setAttribute('aria-pressed',String(t.running));
    $('#arm').innerHTML=icon('rec')+'<span>'+(t.armed?'取消':t.recording?'结束':'录一圈')+'</span>';
    $('#arm').setAttribute('aria-pressed',String(rec));
    $('#recordStatus').textContent=t.armed?'按下第一个音开始录制':t.recording?'正在叠录，这一圈结束后自动回放':
      t.running?'跟着灯光弹奏，点格子修改旋律':'按键试音 · 空格播放 · 回车录一圈';
    if(!this.audio.options.sound||this.audio.options.volume===0)$('#recordStatus').textContent='当前已静音，仍可编曲和导出';
    if(this.audio.unavailable)$('#recordStatus').textContent='浏览器无法播放声音，仍可编曲和导出';
    $('#noteCount').textContent=noteCount(this.song)+' 个音 · 2 小节';
    this.view.querySelector('[data-action="ju"]').disabled=!this.history[this.tapes.slot].length;
    this.view.querySelector('[data-action="jw"]').disabled=!noteCount(this.song);
    this.view.querySelector('[data-action="jx"]').disabled=!noteCount(this.song);
  }
  grid() {
    this.pads.forEach((el,n)=>{
      const row=n>>4,i=n%16;
      const hits=keysIn(this.song.pattern[i],row);
      el.classList.toggle('lit',!!hits);
      el.setAttribute('aria-pressed',String(hits.includes(this.selected[row])));
      el.textContent=hits;
      el.classList.toggle('multi',hits.length>1);
      el.title=TRACKS[row]+' · 第 '+(i+1)+' 格 · '+(hits||'空')+' · 切换 '+this.selected[row];
      el.setAttribute('aria-label',el.title);
    });
    this.selected.forEach((k,i)=>{
      const pick=this.view.querySelector('[data-action="jp-'+i+'"]');
      pick.querySelector('b').textContent=k;
      pick.title=TRACKS[i]+' · '+pitchText(k,this.song.c)+' · 试下一个音';
    });
  }
  paint(){this.label();this.status();this.grid();this.highlight(-1);}
  page(i) {
    this.view.querySelector('.console').classList.toggle('second',i===1);
    this.view.querySelectorAll('.half button').forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)));
  }
  highlight(i) {
    if(i===this.highlighted)return;
    this.highlighted=i;
    if(i>=0&&i%8===0)this.page(i>>3);
    this.pads.forEach((el,n)=>el.classList.toggle('now',n%16===i));
  }
  sound(k,when) {
    const source=this.instrument.play(this.audio,k,when);
    if(source){
      this.sources.add(source);
      source.onended=()=>this.sources.delete(source);
    }
  }
  strike(k,pressed=true) {
    const t=this.transport;
    const now=this.now(),j=t.input(now,this.song.bpm);
    if(j>=0) {
      if(!this.recordSaved){
        this.remember();this.recordSaved=true;
      }
      tapCell(this.song,j,k,true);
      if(t.next<=Math.round(t.position(now)))this.silence.set(k,Math.round(t.position(now)));
      this.save();
    }
    this.sound(k,now);
    const row=CELLS[k].r;
    this.selected[row]=k;
    this.world.keys.refresh();
    if(pressed)this.world.keys.down(k);
    this.world.keys.punch(k,1.34);
    if(!this.game.o.reduced)this.world.notes?.give(this.world.keys.caps[k]);
    this.world.rhythm=1;
    this.shout(k);
    this.grid();this.status();
  }
  shout(k) {
    const el=$('#liveNote');
    el.textContent=k+' · '+pitchText(k,this.song.c);
    el.style.setProperty('--sound',HUES[CELLS[k].r]);
    el.classList.add('on');
    this.keyNoteTime=.72;
  }
  togglePlay() {
    if(this.transport.running||this.transport.armed){this.stop();return;}
    this.transport.play(this.now()+.08,this.song.bpm);
    this.status();
  }
  stop() {
    this.transport.stop();
    this.silence.clear();
    this.pending.length=0;
    for(const voice of this.sources)voice.stop();
    this.sources.clear();
    this.highlight(-1);this.status();
  }
  dispose() {
    this.stop();
    this.audio.paused=false;this.audio.apply();
    this.view.replaceChildren();
  }
  tick(dt) {
    if(this.song.c===5&&!this.game.o.reduced&&this.world.island?.landmarks){
      this.world.island.landmarks.spectrum=this.audio.spectrum();
    }
    if(this.prepare.length)this.instrument.sample(this.prepare.shift());
    if(this.keyNoteTime>0&&(this.keyNoteTime-=dt)<=0)$('#liveNote').classList.remove('on');
    const t=this.transport;
    if(!t.running)return;
    const now=this.now();
    const ended=t.advance(now,.105,(i,when,absolute)=>{
      const chord=this.song.pattern[i];
      for(const k of chord){
        if(this.silence.get(k)===absolute)this.silence.delete(k);
        else this.sound(k,when);
      }
      this.pending.push({when,i,chord});
    });
    if(ended){this.save();this.status();}
    while(this.pending[0]?.when<=now+.006){
      const {i,chord}=this.pending.shift();
      this.highlight(i);
      for(const k of chord){
        this.world.keys.punch(k,1.16);
        if(!this.game.o.reduced)this.world.notes?.give(this.world.keys.caps[k]);
      }
      if(i%2===0)this.world.rhythm=1;
    }
  }
  keydown(e) {
    const code=e.code;
    const idx=this.pads.indexOf(e.target);
    if(idx>=0&&['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(code)) {
      const delta={ArrowLeft:-1,ArrowRight:1,ArrowUp:-16,ArrowDown:16}[code];
      const pad=this.pads[(idx+delta+64)%64];
      this.pads[idx].tabIndex=-1;pad.tabIndex=0;pad.focus();
      e.preventDefault();return true;
    }
    if(e.target instanceof HTMLButtonElement&&(code==='Enter'||code==='Space'))return false;
    const action={Enter:'jar',NumpadEnter:'jar',Space:'jplay',Backspace:'ju',Slash:'jh',Minus:'jb-0',Equal:'jb-1'}[code];
    if(action){e.preventDefault();this.game.act(action);return true;}
    return false;
  }
  action(op,arg) {
    const t=this.transport;
    const s=this.song,i=Number(arg);
    if(op==='jplay')return this.togglePlay();
    if(op==='jf')return this.page(i);
    if(op==='jar'){
      this.recordSaved=false;
      t.arm(this.now());this.status();return;
    }
    if(op==='jh'||op==='jl'){
      this.byRoute=false;
      this.stop();this.game.openPanel(op==='jl'?'library':'jamHelp');return;
    }
    if(op==='jbrowse') {
      this.byRoute=i===1;
      return this.game.openPanel('library','jbrowse-'+i);
    }
    if(op==='jr'){
      const b=ROUTES[i],rec=this.game.book.records[b.id];
      const trip=new Trip(b,rec.stamp||rec.best);
      this.game.hidePanel();this.remember();this.load(songFromTrail(b,trip.history),true);
      this.game.toast('正在播放《'+b.name+'》的 '+trip.count+' 步邮路');
      return;
    }
    if(op==='jd'){
      this.game.hidePanel();this.remember();this.load(preset(i),true);return;
    }
    if(op==='jt'){
      if(i===this.tapes.slot)return;
      this.tapes.slot=i;
      this.load(this.tapes.songs[i]||preset(s.c,true));return;
    }
    if(op==='jc'){
      this.remember();
      this.load({...s,c:(s.c+i)%8},t.running);return;
    }
    if(op==='ju')return this.undo();
    if(op==='jx'){
      this.game.hidePanel();
      this.remember();
      this.load({...s,pattern:Array(BEATS).fill('')});
      this.game.toast('磁带已清空，按退格键可以撤销');
      return;
    }
    if(op==='jb'){
      const bpm=Math.min(156,Math.max(64,s.bpm+(i?2:-2)));
      if(bpm!==s.bpm){
        this.remember();
        t.changeTempo(this.now(),bpm);s.bpm=bpm;
        this.save();this.label();this.status();
      }
      return;
    }
    if(op==='jp') {
      const row=ROWS[i];
      this.strike(row[(row.indexOf(this.selected[i])+1)%row.length],false);
      return;
    }
    if(op==='jg'){
      this.remember();
      const k=this.selected[i>>4];
      tapCell(s,i%16,k);
      if(s.pattern[i%16].includes(k)&&!t.running) {
        this.world.keys.punch(k);this.sound(k);this.shout(k);
      }
      this.grid();this.status();this.save();return;
    }
    if(op==='jw'&&noteCount(s)) {
      const bytes=encodeWave(this.instrument.mix(s));
      this.download(new Blob([bytes],{type:'audio/wav'}),'海风电台-'+CITIES[s.c].name+'-'+slots[this.tapes.slot]+'.wav');
      this.game.toast('已经录成四圈立体声 WAV');
    }
  }
}
