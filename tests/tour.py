"""Verify free photographs, scenic cuts, visitor controls and campaign isolation."""
from pathlib import Path
from playwright.sync_api import sync_playwright
from camera import SIZES, LAYOUT
import json

ROOT=Path(__file__).resolve().parents[1]
OUT=ROOT/'.work'/'walking'
OUT.mkdir(exist_ok=True)

def test(browser):
    page=browser.new_page(offline=True,accept_downloads=True,has_touch=True,viewport=dict(width=1280,height=720))
    page.set_default_timeout(7200)
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.on('console',lambda v:errors.append(v.text) if v.type in ('warning','error') else None)
    page.on('request',lambda r:errors.append(r.url) if r.url.startswith('http') else None)
    js=page.evaluate
    def tap(k):
        page.locator('[data-action="'+k+'"]:visible').first.tap()
    def shot(k):
        page.screenshot(path=OUT/(k+'.jpg'),quality=95)
    key=page.keyboard.press
    wait=page.wait_for_function
    page.goto((ROOT/'.work/debug.html').as_uri(),wait_until='networkidle')
    wait('window.post?.mode==="home"')
    key('Enter');wait("post.mode==='play'&&post.world.menu===0")
    key('t');wait("post.book.position==='T'")
    js("post.home()")
    key('ArrowLeft')
    assert js('post.o.scenery')==7
    book=js('JSON.stringify(post.book)')
    tap('scenery')
    shot('scenery')
    tap('tour')
    assert js('post.mode==="tour"&&post.room.tour.step===0&&post.room.hidden')
    wait('post.room.tour.elapsed>0.31')
    assert js('post.room.tour.notice.offsetWidth>0&&post.room.tour.place.offsetWidth>0')
    key('ArrowRight')
    assert js('post.room.tour.dissolve.offsetWidth>0&&post.room.tour.crossing>0')
    wait("post.world.city===0&&post.room.tour.crossing===0")
    shot('bay')
    key('ArrowLeft')
    wait("post.world.city===7&&post.room.tour.crossing===0")
    assert js('post.room.state.city===7&&post.audio.city===7')
    page.touchscreen.tap(640,380)
    assert js('!post.room.tour&&!post.room.hidden&&post.room.manual')
    key('4')
    tap('camFrame')
    wait('!!post.room.stamp')
    old=js('post.room.stamp.src')
    tap('camEast')
    wait('!!post.room.stamp')
    assert js('post.room.stamp.src')!=old
    assert js('post.room.state.city')==0
    key('ArrowUp')
    assert js('post.room.state.city')==7
    key('ArrowDown')
    assert js('post.room.state.city')==0
    key('2')
    assert js('post.room.state.index')==1
    key('m')
    assert js('!!post.room.tour')
    key('Space')
    assert js('!post.room.tour&&!post.room.hidden')
    key('Escape')
    assert js('post.world.city===7&&!post.room&&post.mode==="home"&&!post.photo')
    assert book==js('JSON.stringify(post.book)')
    print('Scenery buttons, postcard art, keyboard and touch takeover passed.',flush=True)
    key('m')
    assert js('!!post.room.tour')
    page.mouse.move(640,300)
    page.mouse.down()
    page.mouse.move(800,430,steps=3)
    page.mouse.up()
    assert js('!post.room.tour&&post.room.manual')
    key('Escape')
    key('Enter')
    wait("post.mode==='play'")
    assert js('post.trip.s.at==="T"&&post.trip.count===1')
    js("post.home();post.tick=()=>{}")
    page.add_style_tag(content='*,*::before,*::after{animation:none!important;transition:none!important}')
    bad=[]
    total=0
    for quality in ['high','paper']:
        js("post.setQuality('"+quality+"')")
        tap('photo')
        assert js('post.room.state.free&&post.world.keys.home')
        for w,h in SIZES+[(568,320),(600,375),(640,620),(1024,1000),(760,600),(654,420),(885,615)]:
            page.set_viewport_size(dict(width=w,height=h))
            js('post.world.resize();post.room.choose(1);post.room.edges()')
            issues=js(LAYOUT)
            total+=1
            if issues:bad.append((quality,w,h,issues))
            if w in (320,390,640,885,1280):shot(quality+str(w)+'x'+str(h))
        page.set_viewport_size(dict(width=1030,height=650))
        js('post.world.resize();post.room.act("camTour")')
        visits=js("""()=>{const g=post,w=g.world,r=g.room,seen=[];
            const tour=r.tour;
            for(let i=0;i<65;i++){
              w.t=1.47;
              const start=tour.span;
              tour.tick(.821);w.update(.033);
              seen.push([w.city,r.state.index,w.orbit.x,w.orbit.zoom,w.renderer?.info.memory.geometries||0]);
              tour.tick(start-.817);w.update(.033);
            }
            return seen;
        }""")
        print('Full loop',quality,'visits',len(visits),'geometry counts',[a[-1] for a in visits[::4]],flush=True)
        assert visits[0][:2]==visits[-1][:2] and len(set(map(lambda q:tuple(q[:2]),visits[:32])))==32
        assert all(n[2]!=None and n[3]>0 for n in visits)
        # The first island was already visited by the menu and manual camera.
        # Compare fresh arrivals at each island with the identical scene one lap later.
        assert all(abs(visits[i][-1]-visits[i+32][-1])<=2 for i in range(4,33))
        assert visits[-1][-1]<=visits[0][-1]+2
        assert not errors,errors
        key('Escape')
        assert js('post.world.city===7&&post.mode==="home"')
    print('Inspected',total,'free camera layouts.',flush=True)
    assert not errors,errors
    if bad:
        (OUT/'layout-issues.json').write_text(json.dumps(bad))
        raise AssertionError(bad[:8])
    print('All tour checks passed.',flush=True)

if __name__=='__main__':
    with sync_playwright() as p:
        browser=p.chromium.launch(channel='msedge',headless=True)
        try:test(browser)
        finally:browser.close()
