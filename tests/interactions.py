"""End-to-end checks using isolated Edge windows, real keyboard/mouse actions and the debug build."""
from pathlib import Path
import json
import sys
from playwright.sync_api import sync_playwright

ROOT=Path(__file__).resolve().parents[1]
OUT=ROOT/'.work'/'interaction'
OUT.mkdir(exist_ok=True)

def activity(browser):
    ctx=browser.new_context(viewport={'width':1440,'height':860},accept_downloads=True,offline=True)
    page=ctx.new_page()
    page.set_default_timeout(6200)
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.on('console',lambda m:errors.append(m.text) if m.type in ('error','warning') else None)
    js=page.evaluate
    press=page.keyboard.press
    def wait(condition):
        page.wait_for_function("()=>"+condition)
    def move(k):
        x,y=js('k=>Object.values(post.world.atScreen(k))',k)
        page.mouse.click(x,y)
    def action(k):
        selector=('dialog[open] ' if page.locator('dialog[open]').count() else '')+'[data-action="'+k+'"]:visible'
        page.locator(selector).first.click()
    def shot(k):
        page.screenshot(path=OUT/(k+'.jpg'),quality=92)
    try:
        page.goto((ROOT/'.work/debug.html').as_uri(),wait_until='networkidle')
        wait('window.post && post.mode==="home"')
        print('Boot',js('document.title'),flush=True)
        page.keyboard.down("KeyS")
        wait('post.world.keys.caps.S.y<post.world.keys.caps.S.rest-.1')
        page.keyboard.up("KeyS")
        wait('Math.abs(post.world.keys.caps.S.y-post.world.keys.caps.S.rest)<.008')

        action('sound')
        assert not js('post.o.sound')
        action('sound')
        assert js('post.o.sound')
        action('start')
        wait('post.mode==="play" && post.world.menu===0')
        print("Spring and mute toggle passed",flush=True)
        press('KeyP')
        assert js('post.trip.count')==0
        press('Slash')
        assert js('post.world.keys.focus')=='T'
        move('T')
        wait('post.trip.count===1')
        move('Y')
        wait('post.trip.s.stamp')
        assert js('post.trip.path')=='TY'
        press('Backspace')
        assert js('post.trip.path')=='T'
        press('KeyY')
        wait('post.trip.s.stamp')
        press('Escape')
        wait('post.panel==="pause"')
        action('settings')
        page.select_option('#quality','normal')
        assert js('post.o.quality')=='normal'
        page.select_option('#quality','low')
        assert not js('post.world.lens.enabled')
        page.select_option('#quality','high')
        assert js('post.world.lens.enabled')
        action('toggle-reduced')
        assert js('post.o.reduced')
        action('toggle-reduced')
        action('help')
        press('Escape')
        wait('post.panel==="settings"')
        with page.expect_download() as captured:
            action('export')
        dest=OUT/'trip.json'
        captured.value.save_as(dest)
        assert json.loads(dest.read_text(encoding='utf8'))['position']=='TY'
        press('Escape')
        wait('post.panel==="pause"')
        press('Escape')
        wait('post.panel===""')
        print("Mouse, undo, settings and export passed",flush=True)
        press('KeyU')
        press('KeyJ')
        wait('post.panel==="result"')
        action('next')
        wait('post.trip.b.id===1')
        page.reload(wait_until='networkidle')
        action('start')
        assert js('post.trip.b.id')==1
        press('Escape')
        action('settings')
        page.locator('#importFile').set_input_files({'name':'broken.json','mimeType':'application/json','buffer':b'{bad'})
        wait('post.panel==="importError"')
        assert js('post.book.records[0].stamp')=='TYUJ'
        press('Escape')
        wait('post.panel==="settings"')
        page.locator('#importFile').set_input_files(dest)
        wait('post.panel==="import"')
        action('applyBook')
        wait('post.mode==="home"')
        action('start')
        wait('post.world.menu===0')
        assert js('post.trip.path')=='TY'
        print("Record retention and import passed",flush=True)
        press('Delete')
        for k in "TYUJ": press("Key"+k)
        wait('post.panel==="result"')
        action('atlas')
        action('letter-0')
        action('replay')
        wait('!!post.replaying')
        wait('post.panel==="letter"')
        assert js('post.book.records[0].stamp')=='TYUJ'
        action('backAtlas')
        action('city-6')
        action('route-18')
        wait('post.world.menu===0')
        press("Space")
        assert js('post.trip.fly')
        move('Y')
        wait('post.trip.s.jumped')
        press('Backspace')
        assert not js('post.trip.s.jumped')
        press('Slash')
        assert js('post.trip.fly')
        print("Key roll, archive replay and glide passed",flush=True)
        action('photo')
        page.mouse.move(534,422)
        page.mouse.down()
        page.mouse.move(760,510,steps=10)
        page.mouse.up()
        page.mouse.wheel(0,-210)
        wait('post.world.orbit.zoom>1.1')
        assert js('post.world.orbit.yaw')<-.4
        with page.expect_download() as captured:
            action('snap')
        dest=OUT/'photo.png'
        captured.value.save_as(dest)
        assert dest.read_bytes()[:8]==bytes.fromhex('89504e470d0a1a0a')
        press('Escape')
        assert not js('post.photo')
        print("Orbit and native image download passed",flush=True)
        # Press all centres in each island to detect accidental 3D occlusion and hit drift.
        issues=[]
        for i in range(24):
            js('n=>post.go(n)',i)
            wait('post.world.menu===0')
            page.wait_for_timeout(85)
            hits=js("""()=>{const w=post.world;return w.keys.all.map(({k})=>{const p=w.atScreen(k);return [k,w.pick(p.x,p.y)]}).filter(([a,b])=>a!==b)}""")
            if hits:issues.append([i,hits])
        print('Raycast issues',issues,flush=True)
        assert not issues
        assert not errors,errors
        print('Interaction checks passed, no console warnings or errors.',flush=True)
    except Exception:
        print('Errors',errors,flush=True)
        print(page.locator('body').inner_text()[:900],flush=True)
        shot('stop')
        raise
    finally:
        ctx.close()

if __name__=='__main__':
    with sync_playwright() as p:
        browser=p.chromium.launch(channel='msedge',headless=True)
        try: activity(browser)
        finally: browser.close()
