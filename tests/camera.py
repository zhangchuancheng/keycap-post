"""Exercise the camera through actual pointer, touch and keyboard events on an offline page."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import struct

ROOT=Path(__file__).resolve().parents[1]
OUT=ROOT/'.work'/'exposures'
OUT.mkdir(exist_ok=True)
SIZES=[(320,568),(360,640),(390,844),(430,932),(540,720),(620,680),(640,360),(650,412),
       (651,401),(720,415),(844,390),(932,430),(768,1024),(1024,768),(1280,720),(1366,768),
       (1536,864),(1920,1080),(2160,900)]
LAYOUT="""()=>{
  const bad=[];
  const controls=[...document.querySelectorAll('#photoTools button,.tools button')].filter(q=>q.offsetWidth>0);
  const bounds=q=>q.getBoundingClientRect();
  for(let i=0;i<controls.length;i++){
    const el=controls[i],b=bounds(el);
    if(b.left<-.5||b.right>innerWidth+.5||b.top<-.5||b.bottom>innerHeight+.5)bad.push([el.dataset.action,'outside']);
    if(!el.contains(document.elementFromPoint(b.x+b.width/2,b.y+b.height/2)))bad.push([el.dataset.action,'obscured']);
    if(el.scrollWidth>el.clientWidth+1)bad.push([el.dataset.action,'label',el.scrollWidth,el.clientWidth]);
    for(let j=0;j<i;j++){
      const prev=controls[j],a=bounds(prev);
      if(Math.min(b.right,a.right)-Math.max(a.x,b.x)>1&&Math.min(b.bottom,a.bottom)-Math.max(a.y,b.y)>1)
        bad.push([prev.dataset.action,el.dataset.action,'overlap']);
    }
  }
  return bad;
}"""
def play(b):
    page=b.new_page(offline=True,has_touch=True,accept_downloads=True,viewport={'width':1280,'height':720})
    page.set_default_timeout(8000)
    errors=[]
    page.on('console',lambda m:errors.append(m.text) if m.type in ('warning','error') else None)
    page.on('pageerror',lambda err:errors.append(str(err)))
    page.on('request',lambda r:errors.append(r.url) if r.url.startswith('http') else None)
    js=page.evaluate
    key=page.keyboard.press
    wait=page.wait_for_function
    def tap(action):
        page.locator('[data-action="'+action+'"]:visible').last.tap()
    def shot(name):
        page.screenshot(path=OUT/(name+'.jpg'),quality=93)
    def save(name,expected,via_key=False):
        size=js('[post.view.width,post.view.height]')
        with page.expect_download() as event:
            if via_key:key('Enter')
            else:tap('snap')
        img=event.value.path().read_bytes()
        assert img[:8]==bytes.fromhex('89504e470d0a1a0a')
        assert struct.unpack('>II',img[16:24])==expected
        assert len(img)>80000
        (OUT/(name+'.png')).write_bytes(img)
        assert js('[post.view.width,post.view.height]')==size
        print('PNG',name,expected,len(img),flush=True)
    page.goto((ROOT/'.work/debug.html').as_uri(),wait_until='networkidle')
    wait("window.post?.mode==='home'")
    key('Enter')
    wait("post.mode==='play'&&post.world.menu===0")
    key('t')
    wait("post.book.position==='T'&&!post.world.flight")
    position=js('JSON.stringify(post.trip.s)')
    key('.')
    assert js("post.photo&&post.room.depth")
    key('Space')
    assert js('post.room.state.hold')
    tick=js('post.world.t')
    for i in range(6):
        key(str(i+1))
        assert js('post.room.state.index')==i
        assert js('Number.isFinite(post.world.focusDist)&&post.world.focusDist>0')
    tap('camNext')
    assert js('post.room.state.index')==0
    key('ArrowLeft')
    assert js('post.room.state.index')==5
    assert js('post.world.t')==tick
    key('p')
    assert js('post.room.state.index===1&&post.room.state.pose===1')
    tap('camGlass')
    key('f')
    key('b')
    assert js('post.room.state.stock===1&&post.room.state.glass===1&&post.room.state.frame===1')
    page.mouse.click(641,351)
    assert js('post.world.orbit.focus&&!document.querySelector("#focusReticle").hidden')
    shot('focusing')
    key('h')
    assert js('post.room.hidden&&document.querySelector(".tools").hidden')
    save('portrait',(2048,1152),True)
    page.touchscreen.tap(590,205)
    assert js('!post.room.hidden')
    key('d')
    assert js('!post.world.orbit.focus&&post.room.state.glass===2')
    page.mouse.click(630,375)
    assert js('post.room.state.glass===0&&!!post.world.orbit.focus')
    key('p')
    key('b')
    for i in range(3):key('f')
    assert js('post.room.state.stock===4')
    save('film',(2048,1152))
    key('p')
    assert js('post.room.state.pose===3')
    wait('post.world.courier.eyes[0].scale.y<.07')
    page.mouse.move(600,300)
    x=js('post.world.orbit.x')
    page.mouse.down(button='right')
    page.mouse.move(743,400,steps=5)
    page.mouse.up(button='right')
    assert abs(js('post.world.orbit.x')-x)>.1
    assert js('post.room.manual')
    tap('resetPhoto')
    assert js('!post.room.state.hold&&!post.room.manual&&!post.room.state.index&&post.view.style.filter==="none"')
    wait('post.world.t>'+str(tick))
    save('bare',(2048,1152))
    key('h')
    key('Escape')
    assert js('!post.photo&&!post.room&&!post.world.photoFx&&!post.view.style.filter&&!document.querySelector(".tools").hidden')
    assert js('JSON.stringify(post.trip.s)')==position
    key('y')
    wait("post.book.position==='TY'&&!post.world.flight")
    print('Focus, pan, hide, freeze, four poses, colours, aperture, reset and route continuity passed.',flush=True)
    page.add_style_tag(content='*,*::before,*::after{animation:none!important;transition:none!important}')
    bad=[]
    count=0
    for mode in ('high','paper'):
        js("post.home();post.setQuality('"+mode+"');post.go(18);post.world.menu=0;post.startPhoto()")
        assert js('post.room.depth')==(mode=='high')
        js('post.room.choose(3);post.room.act("camHold")')
        for w,h in SIZES:
            page.set_viewport_size({'width':w,'height':h})
            js("post.world.resize();post.world.update(0);post.room.edges()")
            for frame in range(3):
                assert js('post.room.state.frame')==frame
                problems=js(LAYOUT)
                if problems:bad.append([mode,w,h,frame,problems])
                if (w,h,frame) in [(320,568,1),(640,360,1),(390,844,2),(1366,768,1)]:
                    shot(mode+str(w))
                if (w,h,frame)==(390,844,1):
                    save(mode+'-phone',(946,2048))
                js("post.room.act('camFrame')")
                count+=1
        if mode=='paper':
            key('2')
            key('p')
            key('p')
            key('p')
            key('b')
            shot('wink')
        key('Escape')
        assert js("post.mode==='play'&&!post.photo")
    print('Tested',count,'layouts across',len(SIZES),'screen sizes.',flush=True)
    assert not errors,errors
    assert not bad,bad[:14]
    print('Photo desk passed in 3D and paper mode.',flush=True)

if __name__=='__main__':
    with sync_playwright() as p:
        browser=p.chromium.launch(channel='msedge',headless=True)
        try:play(browser)
        finally:browser.close()
