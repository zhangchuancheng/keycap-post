"""Inspect visible controls in offline isolated browser contexts, including a simulated touch display."""
from pathlib import Path
import json
from playwright.sync_api import sync_playwright

ROOT=Path(__file__).resolve().parents[1]
OUT=ROOT/'.work'/'layout'
OUT.mkdir(exist_ok=True)
SIZES=[(320,568),(360,640),(390,844),(430,932),(540,720),(620,680),(640,360),
       (720,415),(844,390),(932,430),(768,1024),(1024,768),(1280,720),(1366,768),(1536,864),(1920,1080),(2160,900)]
CHECK=r"""()=>{
  let bad=[];
  const rect=q=>q.getBoundingClientRect();
  const live=q=>q.clientWidth>1&&q.clientHeight>1&&getComputedStyle(q).display!=='none';
  const buttons=[...document.querySelectorAll('button,select,input[type="range"]')].filter(live);
  const probes=post.panel?buttons.filter(q=>q.closest('dialog')):buttons.filter(q=>!q.closest('#choices')||live(document.querySelector('#choices')));
  const what=b=>b.dataset.action||b.id||b.className;
  for(const el of probes) {
    const a=rect(el);
    if (a.left<-.8||a.right>innerWidth+.8||!post.panel&&(a.top<-.8||a.bottom>innerHeight+.8))
      bad.push(['outside',what(el),a.x,a.y,innerWidth,innerHeight]);
    if(el.disabled||a.y<0||a.bottom>innerHeight)continue;
    const cover=document.elementFromPoint(a.x+a.width/2,a.y+a.height/2);
    if(!el.contains(cover)) bad.push(['obscured',what(el),what(cover)]);
  }
  if(!post.panel) {
    const cards=[...document.querySelectorAll('.route,.location,.tools,.playTools,.steps,#notice,#choices,.wordmark,.mainMenu')].filter(live);
    for(let i=0;i<cards.length;i++)for(let j=i+1;j<cards.length;j++) {
      const a=rect(cards[i]),b=rect(cards[j]);
      if(Math.min(a.right,b.right)-Math.max(a.left,b.left)>1 && Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)>1)
        bad.push(['overlap',what(cards[i]),what(cards[j])]);
    }
    if(post.mode==='play'&&!post.photo){
      for(const k of '1234567890QWERTYUIOPASDFGHJKLZXCVBNM'){
        let {x,y}=post.world.atScreen(k);
        const el=document.elementFromPoint(x,y);
        if(!el||el.id!=='view')bad.push(['key',k,el?.id||el?.tagName||null]);
      }
    }
  }else if(document.querySelector('dialog').scrollWidth>innerWidth+1)bad.push(['wide dialog',post.panel]);
  return bad;
}"""
def verify(browser):
    ctx=browser.new_context(offline=True,has_touch=True,device_scale_factor=1,viewport={'width':390,'height':844})
    page=ctx.new_page()
    page.set_default_timeout(7600)
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.on('console',lambda m:errors.append(m.text) if m.type in ('warning','error') else None)
    js=page.evaluate
    sel=lambda k:page.locator('[data-action="'+k+'"]:visible').first
    tap=lambda k:sel(k).tap()
    wait=lambda cond:page.wait_for_function('()=>'+cond)
    def shot(k):
        page.screenshot(path=OUT/(k+'.jpg'),quality=89)
    try:
        page.goto((ROOT/'.work/debug.html').as_uri(),wait_until='networkidle')
        wait('window.post?.mode==="home"')
        tap('start')
        wait('post.world.menu===0')
        for n,k in enumerate('TYUJ'):
            tap('hop-'+k)
            wait('post.trip.count==='+str(n+1))
        wait('post.panel==="result"')
        assert js("post.book.records[0].stamp")== 'TYUJ'
        tap('next')
        wait('post.trip.b.id===1')
        tap('photo')
        assert js('post.photo')
        js("""()=>{
          const v=document.getElementById('view');
          // Dispatch a pair of touch moves through the same listeners used by the canvas.
          let a=[{id:3,x:110},{id:4,x:210}];
          let b=[{id:3,x:95},{id:4,x:272}];
          const handlers=v.setPointerCapture;
          v.setPointerCapture=()=>{};
          for(const [type,pts] of [['pointerdown',a],['pointermove',b],['pointerup',b]]){
            for(const p of pts)v.dispatchEvent(new PointerEvent(type,{pointerId:p.id,pointerType:'touch',clientX:p.x,clientY:375,button:0}));
          }
          v.setPointerCapture=handlers;
        }""")
        assert 1.7<js('post.world.orbit.zoom')<1.79
        tap('close')
        assert not js('post.photo')
        print('Portrait tap delivery and two-pointer gesture passed.',flush=True)
        js('post.act("home");post.o.reduced=true;post.showBar()')
        page.add_style_tag(content='*, *::before, *::after {animation:none!important;transition:none!important}')
        issues=[]
        for w,h in SIZES:
            page.set_viewport_size({'width':w,'height':h})
            js("post.world.resize();post.home();post.world.update(0)")
            for case,procedure in [
                ('home',''),('play','post.go(0)'),('last','post.go(23)'),
                ('gliding','post.go(18);post.toggleGlide()'),('pause','post.openPanel("pause")'),
                ('settings','post.openPanel("settings")'),('help','post.openPanel("help")'),
                ('atlas','post.openPanel("atlas")'),('completed','post.letter=0;post.openPanel("letter")'),
                ('photo','post.hidePanel();post.startPhoto()')]:
                js(procedure+';post.world.update(0)')
                bad=js(CHECK)
                key=f'{w}x{h}-{case}'
                if bad:
                    issues.append([key,bad])
                    print(key,bad[:5],flush=True)
                if bad or (w in (320,390,640,844,1366) and case in ('gliding','home','completed','settings')):
                    shot(key)
            print('Checked',w,h,flush=True)
        (OUT/'report.json').write_text(json.dumps(dict(issues=issues,errors=errors),indent=2,ensure_ascii=False),encoding='utf-8')
        assert not errors,errors[:5]
        assert not issues,len(issues)
        print('All',len(SIZES)*10,'layout checks passed.',flush=True)
    finally:
        ctx.close()

if __name__=='__main__':
    with sync_playwright() as playwright:
        browser=playwright.chromium.launch(channel='msedge',headless=True)
        try: verify(browser)
        finally: browser.close()
