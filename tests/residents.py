"""Check miniature neighbours, saved visits, camera exports and dialogue layout."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import struct

ROOT=Path(__file__).resolve().parents[1]
out=ROOT/'.work'/'neighbors'
out.mkdir(exist_ok=True)
sizes=[(320,568),(360,640),(390,844),(414,736),(540,720),(640,360),(700,425),(667,375),(768,1024),
    (812,375),(844,390),(896,414),(915,412),(932,430),(1024,600),(1080,810),(1280,720),(1440,900),(1920,1080),(2230,999)]
with sync_playwright() as p:
    browser=p.chromium.launch(channel='msedge',headless=True)
    try:
        page=browser.new_page(offline=True,has_touch=True,viewport=dict(width=1280,height=720),accept_downloads=True)
        page.set_default_timeout(8400)
        errors=[]
        page.on('console',lambda m:errors.append(m.text) if m.type in ('warning','error') else None)
        page.on('pageerror',lambda e:errors.append(str(e)))
        page.on('request',lambda r:errors.append(r.url) if r.url.startswith('http') else None)
        js=page.evaluate
        key=page.keyboard.press
        def tap(k):
            page.locator('[data-action="'+k+'"]:visible').first.tap()
        def shot(n):
            page.screenshot(path=out/(n+'.jpg'),quality=93)
        def saveImage(kind):
            with page.expect_download() as info:
                key('p')
            img=info.value.path().read_bytes()
            assert img[:8]==bytes.fromhex('89504e470d0a1a0a')
            assert struct.unpack('>II',img[16:24])==(1280,720)
            (out/(kind+'.png')).write_bytes(img)
        page.goto((ROOT/'.work/debug.html').as_uri(),wait_until='networkidle')
        page.wait_for_function("window.post?.mode==='home'")
        js("post.go(0);post.world.menu=0")
        key("g")
        page.wait_for_function("post.book.position==='G'")
        js("post.home()")
        for i in range(8):
            pos=js("""()=>{
                const w=post.world,resident=w.island.resident;
                const v=resident.head.localToWorld(w.camera.position.clone().set(0,.019,.06)).project(w.camera);
                const x=(v.x+1)*.5*innerWidth,y=(1-v.y)*.5*innerHeight;
                return [x,y,w.pick(x,y),document.elementFromPoint(x,y)?.id];
            }""")
            assert pos[2:]==['neighbor','view'],(i,pos)
            page.mouse.click(*pos[:2])
            page.wait_for_function('post.world.visit?.enter===1')
            assert js('[post.mode,post.world.visit.i,post.world.visit.line,post.book.position]')==['visit',i,0,'G']
            if i in (0,5):shot('resident'+str(i))
            if i==7:saveImage('penguin3d')
            key('Enter')
            assert js('post.world.visit.line')==1
            page.touchscreen.tap(639,262)
            assert js('post.world.visit.line')==2
            key('Escape')
            assert js('post.book.extras.visits')==(1<<(i+1))-1
            key('ArrowRight')
        print('Real canvas picks, all 24 lines, saved bit flags and PNG passed',flush=True)
        page.reload(wait_until='networkidle')
        tap('scenery')
        assert page.locator('.visitFooter b').inner_text()=='8/8'
        tap('visit')
        key('ArrowLeft')
        assert js('post.world.visit.i')==7
        tap('visitNext')
        assert js('post.world.visit.i')==0
        key('Escape')
        js("post.setQuality('paper')")
        x,y=js("()=>Object.values(post.world.frame.at(-5.393,2.282))")
        page.touchscreen.tap(x,y)
        page.wait_for_function('post.world.visit?.enter===1')
        saveImage('cat2d')
        assert js('post.world.flat')
        for i in range(8):
            assert js('post.world.visit.i')==i
            tap('visitSpeak')
            tap('visitSpeak')
            if i in (0,1,7):shot('sketch'+str(i))
            tap('visitSpeak')
        key('Escape')
        key('Enter')
        assert js("post.trip.path==='G'&&post.mode==='play'")
        print('Visit state persisted, paper portraits, touchscreen, resume passed',flush=True)
        js('post.home();post.visit(0);post.tick=()=>{}')
        issues=[]
        for w,h in sizes:
            page.set_viewport_size(dict(width=w,height=h))
            info=js("""()=>{
              const g=post,result=[];
              g.world.resize();
              for(let i=0;i<8;i++){
                g.visit(i);
                for(let j=0;j<3;j++){
                  if(j>0)g.speak();
                  const all=[...document.querySelectorAll('#visit button,.neighborhood span')];
                  for(const el of all){
                    const b=el.getBoundingClientRect();
                    if(b.x<-.15||b.y<-.15||b.right>innerWidth+.15||b.bottom>innerHeight+.15)result.push([i,j,'overflow',el.className]);
                    if(!el.classList.contains('voice')&&el.tagName==='BUTTON'&&
                       !el.contains(document.elementFromPoint(b.x+b.width*.5,b.y+b.height*.5)))result.push([i,j,'covered',el.className]);
                  }
                  const rect=id=>document.querySelector(id).getBoundingClientRect();
                  if(rect('#speech').bottom>rect('#phrase').y+2)result.push([i,j,'phrase overlaps',rect('#speech').bottom-rect('#phrase').y]);
                  if(rect('.voice').top<innerHeight*.542)result.push([i,j,'actor hidden',rect('.voice').top/innerHeight]);
                }
              }
              return result;
            }""")
            if info:issues.append([w,h,info[:3]])
            if w in (320,390,640,1080,1280):shot('check'+str(w))
        print('Dialogues',len(sizes)*8*3,'states',issues,flush=True)
        assert not issues,issues
        assert not errors,errors
    finally:browser.close()
