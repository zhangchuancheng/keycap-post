"""Exercise the neighbours' group portrait. No system cursor, no network, no real save."""
from pathlib import Path
import struct
from playwright.sync_api import sync_playwright
from layout import SIZES,CHECK

root=Path(__file__).resolve().parents[1]
out=root/'.work'/'gathering'
out.mkdir(exist_ok=True)
inspect=r"""()=>{
 const v=post.world.visit,w=post.world;
 const failure=[];
 const boxes=[];
 for(const el of document.querySelectorAll('.gatherTop>*,.gatherEnd>*,.neighborhood>*')){
   const a=el.getBoundingClientRect();
   if(!el.clientWidth) continue;
   if(a.y<-.1||a.x<-.1||a.bottom>innerHeight+.1||a.right>innerWidth+.1||el.scrollWidth>el.clientWidth+1) failure.push(['bounds',el.className,a.x,a.y,a.right,a.bottom]);
   for(const b of boxes){
      if(Math.min(a.right,b.right)-Math.max(a.x,b.x)>0&&Math.min(a.bottom,b.bottom)-Math.max(a.y,b.y)>0)failure.push(['overlap',el.className]);
   }
   boxes.push(a);
 }
 if(v.group){
   const actors=[];
   if(w.flat){
     for(const [x,y] of [[-1.55,-1.3],[-.54,-1.3],[.47,-1.3],[1.48,-1.3],[-2.012,0],[-1.039,0],[0,0],[1.039,0],[2.012,0]])actors.push(w.frame.at(x,y));
   }else{
     for(const model of [...w.family.cast.map(p=>p.head),w.courier.dome]){
       const p=model.localToWorld(w.camera.position.clone().set(0,0,.11)).project(w.camera);
       actors.push({x:(p.x+1)*.5*w.w,y:(1-p.y)*.5*w.h});
     }
     if(w.island.resident.root.visible||!w.family.root.visible)failure.push('cast');
   }
   const letters=w.flat?[-2.5,-1.5,-.5,.5,1.5,2.5].map(x=>w.frame.at(x,1.46)):[...'XCVBNM'].map(k=>w.atScreen(k));
   for(const {x,y} of [...actors,...letters]){
      if(!Number.isFinite(x+y)||x<0||x>innerWidth||y<0||y>innerHeight||document.elementFromPoint(x,y)?.id!=='view'||boxes.some(b=>b.left<x&&x<b.right&&b.top<y&&y<b.bottom))failure.push(['cropped',x,y]);
   }
 }
 return failure;
}"""

def run(b):
    p=b.new_page(offline=True,has_touch=True,viewport={'width':1366,'height':768},accept_downloads=True)
    p.set_default_timeout(13000)
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.on('console',lambda m:errors.append(m.text) if m.type in ('warning','error') else None)
    p.on('request',lambda r:errors.append(r.url) if r.url.startswith('http') else None)
    js=p.evaluate
    press=p.keyboard.press
    wait=p.wait_for_function
    def tap(k):p.locator('[data-action="'+k+'"]:visible').first.tap()
    def shot(name):p.screenshot(path=out/(name+'.jpg'),quality=95)
    def save(n,button=False):
        with p.expect_download() as dl:
            if button:tap('snap')
            else:press('p')
        image=dl.value.path().read_bytes()
        assert dl.value.suggested_filename.startswith('八岛合影-')
        assert image[:8]==bytes.fromhex('89504e470d0a1a0a')
        assert struct.unpack('>II',image[16:24])==(2048,1484)
        (out/(n+'.png')).write_bytes(image)
        assert js('!post.world.visit.print&&post.world.w===innerWidth&&post.world.canvas.clientHeight===innerHeight')
    p.goto((root/'.work/debug.html').as_uri(),wait_until='networkidle')
    wait('window.post?.mode==="home"')
    press('Enter');wait('post.world.menu===0');press('t');wait('post.book.position==="T"');js('post.home()')
    press('Shift+G')
    wait('post.world.visit?.group===true')
    assert js('post.mode==="visit"&&post.world.city===0&&!post.book.extras.visits')
    shot('first')
    save('empty')
    press('e')
    assert js("post.panel==='greeting'&&document.activeElement.id==='capWords'")
    field=p.locator('#capWords')
    assert field.input_value()=='见字如面'
    field.fill('1234567')
    assert p.locator('[data-action="setLine"]').is_disabled()
    press('Enter')
    assert js("post.panel==='greeting'")
    field.fill('<img>')
    assert p.locator('[data-action="setLine"]').is_disabled()
    field.fill('ｆｊ ８')
    press('Enter')
    assert js('post.world.b.greeting')==['mail','F','J',' ','8','mail']
    tap('inscribe')
    tap('recipe-2')
    assert field.input_value()=='寄一片海给你'
    press('Escape')
    wait('!post.panel')
    assert js('post.world.b.greeting')==['mail','F','J',' ','8','mail']
    tap('inscribe')
    field.fill('键盘上的世界')
    tap('setLine')
    assert js('post.world.b.greeting.join("")')=='键盘上的世界'
    save('words')
    tap('inscribe')
    tap('recipe-0')
    tap('setLine')
    print('Custom letters, invalid input, normalization, cancel and default passed.',flush=True)
    press('Space');assert js('post.world.visit.pose')==1
    press('Enter');assert js('post.world.visit.pose')==2
    press('Escape');assert js('post.mode==="home"&&!post.world.family.root.visible&&post.world.island.resident.root.visible')
    tap('scenery');tap('visit');tap('visitSpeak');tap('visitGroup')
    press('ArrowLeft');assert js('post.world.city===7&&post.world.visit.origin.line===1')
    tap('visitPose');tap('visitNext')
    assert js('post.world.city===0&&post.world.visit.pose===1')
    press('Escape')
    assert js('post.world.visit.line===1&&!post.world.visit.group&&post.world.city===0')
    tap('visitSpeak');press('g')
    assert js('post.book.extras.visits===1')
    save('cat',True)
    press('g')
    assert js('post.world.visit.line===2')
    for i in range(1,8):
        tap('visitNext');tap('visitSpeak');tap('visitSpeak')
        assert js('post.book.extras.visits')==(1<<(i+1))-1
        if i==5:shot('six')
    tap('visitGroup')
    assert js("document.querySelector('.gatherBadge').innerText.trim()==='8 / 8'")
    print('Visit from the cover and a half-read dialogue, return position, turns and poses, eight autographs passed.',flush=True)
    for i in range(8):
        press('ArrowRight')
        assert js('post.world.city')==i
        js('post.clearToast()')
        if i%3==1:tap('visitPose')
        if i%3==2:p.touchscreen.tap(601,292)
        p.wait_for_timeout(90)
        shot('town'+str(i))
        if i in (0,2,3,6,7):save('group'+str(i))
    js('post.world.renderer.getContext().getExtension("WEBGL_lose_context").loseContext()')
    wait('post.graphicsUnavailable&&post.world.flat')
    assert js('post.world.visit.group&&post.world.city===7')
    save('paper',True)
    press('Escape')
    assert js('post.world.visit.i===7&&post.world.visit.line===2')
    press('Escape');press('Enter');wait('post.world.menu===0')
    assert js('post.trip.path==="T"')
    print('Eight backdrops, 9 exported PNGs, simulated WebGL loss and undisturbed route passed.',flush=True)
    js('post.home();post.tick=()=>{}')
    p.add_style_tag(content='*,*::before,*::after{animation:none!important;transition:none!important}')
    issues=[]
    checks=0
    for style in ['paper','high']:
        js('s=>{post.setQuality(s);post.visit(0);post.world.visit.enter=1;}',style)
        for a,h in SIZES+[(568,320),(812,375),(320,640),(360,740),(480,480),(620,300),(1024,510)]:
            p.set_viewport_size({'width':a,'height':h})
            js('post.world.resize();post.world.update(0)')
            for state in ('visit','group','wave','wink'):
                if state=='group':js("post.speak('visitGroup')")
                elif state!='visit':js("post.speak('visitPose')")
                bad=js(inspect)+js(CHECK)
                if bad:issues.append((style,a,h,state,bad))
                checks+=1
                if a in (320,390,640,1280) and state in ('visit','wave'):shot(style+str(a)+state)
                if state=='wink':
                    js("post.act('inscribe')")
                    bad=js(CHECK)
                    checks+=1
                    if bad:issues.append((style,a,h,'greeting',bad))
                    if a in (320,390,640,1280):shot(style+str(a)+'write')
                    js('post.back()')
            js("post.speak('visitGroup')")
        press('Escape')
    print('Checked',checks,'responsive views. Issues',len(issues),issues[:4],flush=True)
    assert not errors,errors
    assert not issues,issues[:8]
    print('Portrait suite passed.',flush=True)
if __name__=='__main__':
    with sync_playwright() as p:
        b=p.chromium.launch(channel='msedge',headless=True)
        try:run(b)
        finally:b.close()
