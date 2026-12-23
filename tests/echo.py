"""Drive the sound shop, memory relay and settings exclusively inside a fresh offline browser."""
from pathlib import Path
import json
from playwright.sync_api import sync_playwright
from layout import SIZES, CHECK

ROOT=Path(__file__).resolve().parents[1]
out=ROOT/'.work'/'relay'
out.mkdir(exist_ok=True)
GEOMETRY="""()=>{
 const errors=[];
 const selectors=['.echoOrigin','.echoPicker','.echoStatus','.echoCabinet'];
 const boxes=selectors.map(x=>document.querySelector(x).getBoundingClientRect());
 for(const [i,a] of boxes.entries()){
   for(let j=0;j<i;j++){
     const b=boxes[j];
     if(Math.min(a.right,b.right)-Math.max(a.x,b.x)>1&&Math.min(a.bottom,b.bottom)-Math.max(a.y,b.y)>1)
       errors.push(['overlap',selectors[i],selectors[j]]);
   }
 }
 for(const el of document.querySelectorAll('#echo b,#echo strong,#echo small,.echoTrack,#echoCells,.echoPicker,.echoCabinet,#echoText,#echo .primary')){
   if(!el.offsetWidth)continue;
   const r=el.getBoundingClientRect();
   if(r.x<-.5||r.y<-.5||r.right>innerWidth+.5||r.bottom>innerHeight+.5||el.scrollWidth>el.clientWidth+1)
     errors.push(['text overflow',el.id||el.className||el.textContent,r.x,r.right,el.scrollWidth,el.clientWidth]);
 }
 const w=post.world;
 for(const k of '1234567890QWERTYUIOPASDFGHJKLZXCVBNM'){
    const {x,y}=w.atScreen(k);
    if(w.pick(x,y)!==k||document.elementFromPoint(x,y)?.id!=='view'||boxes.some(b=>b.x<x&&x<b.right&&b.y<y&&y<b.bottom))
        errors.push(['key',k,Math.round(x),Math.round(y)]);
 }
 return errors;
}"""
def relay(b):
    page=b.new_page(offline=True,has_touch=True,viewport=dict(width=1280,height=720))
    page.set_default_timeout(13500)
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.on('console',lambda m:errors.append(m.text) if m.type in ('error','warning') else None)
    page.on('request',lambda r:errors.append(r.url) if r.url.startswith('http') else None)
    js=page.evaluate
    key=page.keyboard.press
    wait=page.wait_for_function
    def tap(op):page.locator('[data-action="'+op+'"]:visible').first.tap()
    def shot(name):page.screenshot(path=out/(name+'.jpg'),quality=95)
    def point(k):
        a=js('k=>post.world.atScreen(k)',k)
        return a['x'],a['y']
    page.goto((ROOT/'.work/debug.html').as_uri(),wait_until='networkidle')
    wait('window.post?.mode==="home"')
    key('Enter');wait('post.world.menu===0');key('t');wait('post.book.position==="T"')
    js('post.home()')
    tap('arcade');shot('menu');tap('echo')
    assert js("post.mode==='echo'&&post.audio.ctx.state==='running'&&post.audio.paused")
    js("""()=>{const a=post.audio.keys,f=a.sound.bind(a);window.tones=[];
         a.sound=(fx,i,k,up,time)=>{tones.push([i,k,up]);return f(fx,i,k,up,time)};}""")
    for i in range(8):
        assert js('post.echo.city')==i
        for k in ['q','k','1','Space']:key(k)
        assert js('tones.slice(-8)')==[[i,k,up] for k in ('Q','K','1','space') for up in (False,True)]
        assert not js('post.world.spaceDown||post.echo.held.size')
        if i==2:shot('space')
        tap('echoNext')
    assert js('post.echo.city')==0
    page.mouse.move(*point('A'));page.mouse.down();page.mouse.move(*point('H'),steps=12);page.mouse.up()
    assert js("post.echo.held.size===0&&tones.slice(-1)[0][1]==='H'")
    key('ArrowLeft');assert js('post.echo.city===7')
    key('ArrowRight');assert js('post.echo.city===0')
    tap('echoPin');assert js('post.o.voice===0')
    tap('echoPin');assert js('post.o.voice===-1')
    for _ in range(4):tap('echoNext')
    tap('echoPin');assert js('post.o.voice===4')
    tap('sound')
    assert not js('post.o.sound')
    n=js('tones.length');key('J')
    assert n==js('tones.length')
    tap('sound')
    shot('porcelain')
    print('8 voices, down/return/space, mouse drag, mute, pin and unpin passed.',flush=True)
    key('Enter')
    wait("post.echo.round.mode==='show'&&post.echo.round.lamp!==''")
    assert js("post.echo.cue===post.echo.round.target[0]")
    key('1')
    shot('observe')
    wait("post.echo.round.mode==='input'")
    assert js('post.echo.round.answer===""')
    page.touchscreen.tap(*point('Z'))
    assert js("post.echo.round.mode==='miss'")
    target=js('post.echo.round.target')
    shot('mistake')
    tap('echoGo')
    assert js("post.echo.round.period>.85&&post.echo.round.mode==='show'")
    assert js("post.echo.round.target")==target
    for i in range(1,9):
        if i>1:
            key('Enter')
            assert js("post.echo.round.mode==='show'")
        wait("post.echo.round.mode==='input'")
        target=js("post.echo.round.target")
        assert len(target)==i+2
        assert js("document.querySelector('#echoCells').textContent")=='·'*(i+2)
        for j,k in enumerate(target):
            if j%3==0:key(k.lower())
            elif j%3==1:page.touchscreen.tap(*point(k))
            else:page.mouse.click(*point(k))
        assert js('post.echo.round.mode')==('pass' if i<8 else 'win'),(i,target,js('post.echo.round'))
        assert js('post.book.extras.echo[4]')==i
        print('Round',i,'keys',len(target),'passed',flush=True)
    shot('win')
    key('Escape');assert js('post.echo.round.mode==="free"')
    key('Escape');assert js('post.mode==="home"&&!post.echo&&!post.audio.paused&&!post.world.keys.echo')
    assert js("post.book.position==='T'")
    page.reload(wait_until='networkidle')
    assert js("post.book.extras.echo[4]===8&&post.o.voice===4&&post.book.position==='T'")
    tap('settings')
    sel=page.locator('#keyVoice')
    assert sel.input_value()=='4'
    sel.select_option('-2');assert js("post.o.voice===-2")
    sel.select_option('6');assert js("post.o.voice===6")
    sel.select_option('-1');assert js("post.o.voice===-1")
    shot('settings')
    key('Escape');key('Enter')
    wait('post.world.menu===0')
    assert js('post.trip.s.at==="T"&&post.trip.count===1')
    print('Persistent scores, settings and campaign resume passed.',flush=True)
    js('post.home();post.tick=()=>{}')
    page.add_style_tag(content='*,*::before,*::after{animation:none!important;transition:none!important}')
    failures=[]
    count=0
    for quality in ('high','paper'):
        js("post.setQuality('"+quality+"');post.startEcho()")
        for w,h in SIZES+[(375,667),(568,320),(795,850),(780,560),(880,540),(820,810)]:
            page.set_viewport_size(dict(width=w,height=h))
            js('post.world.resize();post.world.update(0)')
            for phase in ('free','pin','show','miss','win'):
                js("""phase=>{
                    const g=post,r=g.echo.round;
                    r.reset();g.o.voice=-1;
                    if(phase==='pin'){g.o.voice=g.echo.city;g.echo.strike('space');g.echo.lift('space');}
                    if(!['free','pin'].includes(phase)){
                      r.start();r.round=8;
                      if(phase==='show'){r.tick(.3);g.echo.mark(r.lamp);}
                      if(phase==='miss'){r.mode='input';r.press('Z');}
                      if(phase==='win'){r.mode='input';for(const k of r.target)r.press(k);}
                    }
                    g.echo.paint();g.world.update(0);
                }""",phase)
                bad=js(CHECK)+js(GEOMETRY)
                count+=1
                if bad:failures.append([quality,w,h,phase,bad])
                if (w,phase) in [(320,'win'),(390,'free'),(640,'show'),(768,'pin'),(1280,'win')]:
                    shot(quality+str(w)+phase)
        key('Escape');key('Escape')
    print('Inspected',count,'desk sizes and states.',flush=True)
    if failures:(out/'failures.json').write_text(json.dumps(failures,ensure_ascii=False,indent=1),encoding='utf-8')
    assert not errors,errors
    assert not failures,failures[:4]
    print('Echo suite passed.',flush=True)
if __name__=='__main__':
    with sync_playwright() as p:
        b=p.chromium.launch(channel='msedge',headless=True)
        try:relay(b)
        finally:b.close()
