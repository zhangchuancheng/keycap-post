import { $, kbd } from './views.mjs';
import { icon } from './icons.mjs';
import { CITIES } from './routes.mjs';
import { codeToKey, start } from './board.mjs';
import { restoreLab, freshPlan, dayPlan } from './scrapbook.mjs';
import { generate, daily, localDay, dayIndex, isoDay } from './puzzles.mjs';
import { design, used, paint, examine, planCode, readCode, preview, keySummary } from './blueprints.mjs';
import { toolbox, TOOLS, sheets, clearSheet, tutorial, pickLevel, calendar, label, shareCode } from './drawing.mjs';

const stampName=date=>date.slice(5).replace('-',' / ')+' 每日';
export class Workshop {
  constructor(game,download) {
    this.g=game;this.world=game.world;this.download=download;
    this.book=game.book.extras.lab??=restoreLab();
    this.view=$('#workshop');
    this.undo=[[],[],[],[]];this.redo=[[],[],[],[]];
    this.tool='walls';this.pending='';this.choice=6;
    this.loadSlot(this.book.index);
  }
  get record(){return this.book.plans[this.book.index];}
  loadSlot(index){
    this.book.index=index;
    this.d=readCode(this.record.code,true);
    this.pending='';
    this.recalculate();
  }
  recalculate(){
    this.report=examine(this.d,label(this.book.index)+' 试走');
  }
  draw(){
    const g=this.g;
    g.hidePanel();g.clearToast();g.releaseAll();
    g.mode='design';g.side=null;g.resultsDelay=0;
    g.photo=false;g.replaying=false;
    this.view.innerHTML=toolbox();
    g.showScreen();
    this.pending='';
    this.refresh();
  }
  refresh(){
    const w=this.world,{b,path,issue}=this.report,index=this.book.index;
    w.setStage(b,start(b),'design');
    if(this.g.audio.city!==b.c)this.g.audio.arrive(b.c);
    $('#labCityName').textContent=CITIES[b.c].name;
    const slot=$('[data-action="labSheets"]');
    slot.querySelector('span').textContent=label(index);slot.setAttribute('aria-label',label(index));
    $('[data-action="labUndo"]').disabled=!this.undo[index].length;
    $('[data-action="labRedo"]').disabled=!this.redo[index].length;
    $('[data-action="labTry"]').disabled=!!issue;
    $('[data-action="labFly"]').setAttribute('aria-pressed',String(b.spring));
    $('#labState').classList.toggle('invalid',!!issue);
    $('#labState').innerHTML=issue?icon('info')+issue:icon('check')+'集邮最短 '+path.length+' 步';
    $('#labLine').innerHTML=icon('wings')+kbd(b.start)+[...b.mail].map(k=>icon('next')+kbd(k)).join('')+icon('ticket')+kbd(b.stamp);
    this.showTool();
    w.update(0);
    this.g.persist();
  }
  showTool(){
    for(const b of this.view.querySelectorAll('.labBox button')){
      b.setAttribute('aria-pressed',String(b.dataset.action==='labTool-'+this.tool));
    }
    this.world.keys.focus=this.pending;
    this.world.keys.refresh();
    this.hint('');
  }
  hint(k){
    const hint=this.pending?(this.tool==='wind'?'起风键 ':'漩涡 ')+this.pending+'，再选一个落点':
      TOOLS.find(([id])=>id===this.tool)[3];
    const text=(k?.length===1?keySummary(this.d,k)+'　':'')+hint;
    if($('#labHint').textContent!==text)$('#labHint').textContent=text;
  }
  change(d){
    const i=this.book.index,next=freshPlan(d);
    if(next.code===this.record.code)return false;
    const list=this.undo[i];list.push(this.record);
    if(list.length>40)list.shift();
    this.redo[i]=[];
    this.book.plans[i]=next;this.loadSlot(i);this.refresh();
    return true;
  }
  travel(reverse=false) {
    if(this.pending){this.pending='';this.showTool();return;}
    const i=this.book.index,source=(reverse?this.redo:this.undo)[i],target=(reverse?this.undo:this.redo)[i];
    const last=source.pop();
    if(!last)return;
    target.push(this.record);this.book.plans[i]=last;
    this.loadSlot(i);this.refresh();this.g.audio.cue('undo');
  }
  stroke(k){
    const g=this.g,tool=this.tool;
    if(k.length!==1)return;
    if(!this.pending&&['portals','wind'].includes(tool)&&used(this.d,k)!==tool){
      if(['stamp','start'].includes(used(this.d,k))||this.d.mail===k){
        g.toast('请先把这里的起点、邮票或信箱移开');return;
      }
      this.pending=k;this.showTool();
      g.world.keys.punch(k);g.audio.cue('hint');return;
    }
    if(k===this.pending){this.pending='';this.showTool();return;}
    try {
      const next=paint(this.d,tool,this.pending||k,this.pending?k:'');
      g.clearToast();this.change(next);
      g.world.keys.punch(k);g.audio.tap(k);
    } catch (e) {
      g.toast(e.message);g.audio.cue('low');
    }
  }
  calendar(){
    const today=localDay();
    if(today!==this.today){
      this.today=today;this.choice=6;
      this.week=Array.from({length:7},(_,i)=>{
        const date=isoDay(dayIndex(today)+i-6),entry=daily(date);
        const b=preview(entry.map,stampName(date));
        return {...entry,b};
      });
    }
    for(const e of this.week){
      const r=this.book.dates[e.label];
      e.record=r?.code===planCode(e.map)?r:null;
    }
    this.g.openPanel('labWeek');
  }
  attempt(){
    if(this.report.issue)return this.g.toast(this.report.issue);
    this.g.go(0,true,'',{b:this.report.b,record:this.record});
  }
  begin(){
    const chosen=this.week[this.choice];
    const {record}=dayPlan(this.book,chosen.label);
    this.g.go(0,true,'',{b:chosen.b,day:chosen.label,record});
  }
  returnFromTrip(){
    if(this.g.side.day)this.calendar();else this.draw();
  }
  exit(){
    this.g.home();
    this.g.openPanel('arcade');
  }
  back(){
    const g=this.g;
    if(g.panel==='labWeek')return this.exit();
    if(g.panel==='labCode'&&this.codeParent){
      const previous=this.codeParent;this.codeParent='';
      return g.openPanel(previous);
    }
    if(g.panel==='labClear'&&this.clearParent)return g.openPanel(this.clearParent);
    if(g.panel?.startsWith('lab'))return g.hidePanel();
    if(g.panel==='result')return this.returnFromTrip();
    if(this.pending){this.pending='';return this.showTool();}
    this.exit();
  }
  panel(name,focus=''){
    const g=this.g;
    if(name==='labHelp')g.present(tutorial(),focus);
    if(name==='labWeek')g.present(calendar(this.week,this.choice),focus);
    if(name==='labSheets')g.present(sheets(this.book),focus);
    if(name==='labClear')g.present(clearSheet(this.book),focus);
    if(name==='labRandom')g.present(pickLevel(this.d.c),focus);
    if(name==='labCode')g.present(shareCode(this.currentCode,this.book.index,this.readonly),focus);
  }
  openCode(){
    const g=this.g;
    this.codeParent=g.panel;
    this.readonly=g.mode!=='design';
    this.currentCode=g.panel==='labWeek'?planCode(this.week[this.choice].map):g.side?g.side.record.code:
      this.report.issue?'':this.record.code;
    g.openPanel('labCode');
  }
  load(){
    try{
      const d=readCode($('#inputCode').value);
      this.g.hidePanel();this.change(d);this.g.toast('图纸已打开');
      this.g.audio.cue('post');
    }catch{
      $('#labCodeError').textContent='图纸码无效或无法集邮。原图已保留。';
      $('#labCodeError').classList.add('invalid');
    }
  }
  action(op,arg){
    const g=this.g;
    if(op==='labTry')return this.attempt();
    if(op==='labExit')return this.exit();
    if(op==='labEdit')return this.draw();
    if(op==='labWeek')return this.calendar();
    if(op==='labDay'){
      this.choice=Number(arg);g.audio.cue('hint');return g.openPanel('labWeek','labDay-'+arg);
    }
    if(op==='labBegin')return this.begin();
    if(op==='labCode')return this.openCode();
    if(op==='labSelect')return $('#outputCode').select();
    if(op==='labDownload')return this.download(new Blob([this.currentCode],{type:'text/plain;charset=utf-8'}),'键帽邮局-图纸码.txt');
    if(op==='labLoad')return this.load();
    if(op==='labTool'){
      this.pending='';this.tool=arg;this.showTool();g.clearToast();g.audio.cue('hint');return;
    }
    if(op==='labUndo'||op==='labRedo')return this.travel(op==='labRedo');
    if(op==='labNext'||op==='labPrev')return this.change({...this.d,c:(this.d.c+(op==='labPrev'?7:1))%8});
    if(op==='labFly'){g.audio.cue('fly');return this.change({...this.d,spring:!this.d.spring});}
    if(op==='labSlot'){
      g.hidePanel();this.loadSlot(Number(arg));this.refresh();g.audio.cue('open');return;
    }
    if(op==='labClear')this.clearParent=g.panel;
    if(op==='labBlank'){g.hidePanel();this.change(design({c:this.d.c}));return;}
    if(op==='labMake'){
      const next=generate(this.d.c,Number(arg),Math.floor(Math.random()*4294967296));
      g.hidePanel();this.change(next);g.audio.cue('post');return;
    }
    if(['labSheets','labHelp','labRandom','labClear'].includes(op))g.openPanel(op);
  }
  keydown(e){
    const code=e.code;
    const k=codeToKey(code);
    if(k){e.preventDefault();this.stroke(k);return;}
    const act={Enter:'labTry',NumpadEnter:'labTry',Backspace:e.shiftKey?'labRedo':'labUndo',Delete:'labClear',Space:'labFly',Slash:'labHelp',ArrowLeft:'labPrev',ArrowRight:'labNext'}[code];
    if(act){e.preventDefault();this.action(act);}
  }
  dispose(){
    this.view.replaceChildren();
  }
}
