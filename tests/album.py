"""Read all eight offline letters, compare every download and test photo controls."""
from pathlib import Path
from playwright.sync_api import sync_playwright
from layout import SIZES

base=Path(__file__).resolve().parents[1]
root=base/'docs'/'八岛壁纸'
out=base/'.work'/'album'
out.mkdir(exist_ok=True)
check=r"""()=>{
 const issues=[];
 for(const el of document.querySelectorAll('article,header a,#zoom,.where,#save,nav button,article h2,.float,dialog button')){
   const r=el.getBoundingClientRect();
   if(!el.clientWidth||el.closest('dialog')&&!document.querySelector('dialog').open)continue;
   const name=el.id||el.textContent.slice(0,8);
   if(r.left<-.3||r.right>innerWidth+.3||el.scrollWidth-el.clientWidth>1)issues.push([name,r.x,r.right,el.scrollWidth,el.clientWidth])
   if(el.matches('a,button')&&r.bottom<=innerHeight&&r.y>0&&!el.closest('dialog')&&!document.querySelector('dialog').open&&
     !el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)))issues.push(['covered',name]);
 }
 if(document.body.scrollWidth>innerWidth+1)issues.push(['body',document.body.scrollWidth,innerWidth]);
 return issues;
}"""
def run(browser):
    pg=browser.new_page(offline=True,accept_downloads=True,has_touch=True,viewport={'width':1440,'height':900})
    pg.set_default_timeout(6500)
    errors=[]
    pg.on('pageerror',lambda e:errors.append(str(e)))
    pg.on('console',lambda m:errors.append(m.text) if m.type in ('warning','error') else None)
    pg.on('request',lambda r:errors.append(r.url) if r.url.startswith('http') else None)
    js=pg.evaluate
    key=pg.keyboard.press
    def focused(i):
        pg.wait_for_function("i=>location.hash==='#'+(i+1)&&document.querySelector('button[aria-current=true]')?.dataset.for==i&&document.getElementById('cover').complete",arg=i)
        assert js("['cover','full'].every(id=>{const img=document.getElementById(id);return img.naturalWidth===3840&&img.naturalHeight===2160})")
    def shot(name):pg.screenshot(path=out/(name+'.jpg'),quality=94,full_page=True)
    pg.goto((root/'八岛来信.html').as_uri(),wait_until='networkidle')
    focused(0)
    shot('wide')
    names=set()
    for i in range(8):
        pg.locator('[data-for="'+str(i)+'"]').tap()
        focused(i)
        with pg.expect_download() as dl:pg.locator('#save').click()
        filename=dl.value.suggested_filename
        assert filename.endswith('.jpg')
        assert dl.value.path().read_bytes()==(root/(str(i)+'.jpg')).read_bytes(),filename
        names.add(filename)
        print(i,filename,flush=True)
    assert len(names)==8
    pg.reload(wait_until='networkidle');focused(7)
    key('ArrowRight');focused(0)
    key('ArrowLeft');focused(7)
    key('4');focused(3)
    pg.locator('#zoom').click()
    pg.locator('dialog[open]').wait_for()
    pg.locator('dialog [data-move="1"]').click()
    focused(4);shot('large')
    key('Escape')
    pg.locator('dialog[open]').wait_for(state='detached')
    r=pg.locator('#zoom').bounding_box()
    x,y=r['x']+.7*r['width'],r['y']+.4*r['height']
    pg.mouse.move(x,y);pg.mouse.down();pg.mouse.move(x-160,y,steps=5);pg.mouse.up()
    focused(5)
    assert not js('document.querySelector("dialog").open')
    pg.add_style_tag(content='*{transition:none!important;animation:none!important}')
    issues=[];trials=0
    for w,h in SIZES+[(861,650),(865,860),(320,640),(543,920),(1120,640),(468,820),(2560,1440)]:
        pg.set_viewport_size({'width':w,'height':h})
        for n in range(8):
            js('n=>visit(n)',n)
            bad=js(check)
            if bad:issues.append([w,h,n,bad])
            if (w,n) in [(320,1),(390,6),(1280,2),(768,5),(640,4),(861,7),(1920,3)]:shot('letter'+str(w))
            trials+=1
    print('Checked',trials,'layouts. Issues',len(issues),issues[:6],flush=True)
    pg.locator('header a').click()
    pg.locator('#app.ready #title:visible').wait_for()
    assert pg.url==(base/'键盘上的小世界.html').as_uri()
    assert not errors,errors
    assert not issues,issues[:7]
    print('Gallery launch, touch, arrows, drag, zoom, full 4K downloads and game link passed.',flush=True)

if __name__=='__main__':
    with sync_playwright() as p:
        b=p.chromium.launch(channel='msedge',headless=True)
        try:run(b)
        finally:b.close()
