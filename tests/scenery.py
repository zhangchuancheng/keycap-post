"""Verify interactive scenery switching, geometry framing and saved route isolation."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import json

ROOT=Path(__file__).resolve().parents[1]
out=ROOT/'.work'/'scenery'
out.mkdir(exist_ok=True)
sizes=[(320,568),(390,844),(640,360),(540,720),(768,1024),(803,862),(625,620),(1024,768),(1440,900),(1920,1080),(2180,920),(2844,800)]
with sync_playwright() as p:
    browser=p.chromium.launch(channel="msedge",headless=True)
    try:
        page=browser.new_page(offline=True,has_touch=True,viewport=dict(width=1330,height=768))
        page.set_default_timeout(7400)
        errors=[]
        page.on('pageerror',lambda e:errors.append(str(e)))
        page.on('console',lambda e:errors.append(e.text) if e.type in ('error','warning') else None)
        page.on('request',lambda q:errors.append(q.url) if q.url.startswith('http') else None)
        def click(id):
            page.locator('[data-action="'+id+'"]:visible').first.click()
        def capture(name):
            page.screenshot(path=out/(name+'.jpg'),quality=91)
        js=page.evaluate
        page.goto((ROOT/'.work'/'debug.html').as_uri(),wait_until='networkidle')
        page.wait_for_function("window.post?.mode==='home'")
        page.mouse.move(44,640)
        page.wait_for_function('post.world.courier.lookX<-.2')
        page.mouse.move(1304,87)
        page.wait_for_function('post.world.courier.lookX>.226')
        bounds=js("""()=>{const w=post.world;const p=w.courier.dome.localToWorld(w.camera.position.clone().set(0,.03,.047)).project(w.camera);
            return [(p.x+1)*innerWidth/2,(1-p.y)*innerHeight/2]}""")
        page.mouse.click(*bounds)
        assert js("post.world.cheer>0")
        print("Gaze and greeting by mouse passed",flush=True)
        js("post.go(8);post.world.menu=0")
        assert js("post.book.last")==8
        js("post.home()")
        for i in [1,2,3,4,5,6,7,0]:
            click('scenery')
            assert page.locator('.sceneryGrid img').count()==8
            assert js("Array.from(document.querySelectorAll('.sceneryGrid img')).every(s=>s.complete&&s.naturalWidth>=320)")
            click('cover-'+str(i))
            assert js("[post.world.city,post.book.last,post.o.scenery,post.audio.city]")==[i,8,i,i]
        page.keyboard.press('ArrowLeft')
        assert js('post.world.city')==7
        page.reload(wait_until='networkidle')
        assert js('[post.world.city,post.book.last]')==[7,8]
        page.keyboard.press('Enter')
        assert js("[post.trip.b.id,post.mode]")==[8,"play"]
        js("post.home()")
        page.keyboard.press('ArrowRight')
        assert js('post.world.city')==0
        js("post.clearToast();post.tick=()=>{}")
        print("8 covers, arrows, reload and resume passed",flush=True)
        issues=[]
        for w,h in sizes:
            page.set_viewport_size(dict(width=w,height=h))
            preview=js("""()=>{
                const w=post.world;w.resize();
                const result=[];
                for(const t of [0,1.25,3.16,7.858,10.43,18.53]){
                    w.t=t;w.update(0);
                    const screen=(root,x,y,z)=>{
                        const v=root.localToWorld(w.camera.position.clone().set(x,y,z)).project(w.camera);
                        return [(v.x+1)*.5,(1-v.y)*.5];
                    }
                    const head=screen(w.courier.dome,0,.294,.043);
                    const foot=screen(w.courier.root,0,.026,.17);
                    const stern=screen(w.ferry.body,0,.08,-.958);
                    const bow=screen(w.ferry.body,0,.058,1.012);
                    const base=screen(w.ferry.body,-.441,.039,-.211);
                    result.push({head,foot,stern,bow,base});
                }
                return result;
            }""")
            for k in ['head','foot','stern','bow','base']:
                if any(min(f[k])<0 or max(f[k])>1 for f in preview):
                    issues.append((w,h,k,[[round(z,3) for z in f[k]] for f in preview]))
            capture(str(w))
            click('scenery')
            assert js("""()=>{
                  const d=document.querySelector('dialog');
                  return d.scrollWidth<=innerWidth+1&&Array.from(d.querySelectorAll('button')).every(q=>q.getBoundingClientRect().width>=24);
            }""")
            if w in [390,640,1440]:
                page.wait_for_timeout(320)
                capture('grid'+str(w))
            page.keyboard.press('Escape')
        js("post.setQuality('paper')")
        click('scenery')
        assert page.locator('.sceneryGrid .stampArt').count()==8
        page.locator('[data-action="cover-3"]').tap()
        assert js('post.world.city===3&&post.world.flat')
        print("Scenery dialogs, paper touch and framing",len(sizes),"sizes",flush=True)
        print("FRAMING",json.dumps(issues),flush=True)
        assert not errors,errors
        assert not issues,issues
    finally:browser.close()
