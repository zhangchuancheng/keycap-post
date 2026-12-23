"""Free sailing, bottle collection, mouse helm, and responsive layout checks."""
from pathlib import Path
import json
from playwright.sync_api import sync_playwright
from layout import SIZES, CHECK

ROOT=Path(__file__).resolve().parents[1]
OUT=ROOT/'.work'/'harbour'
OUT.mkdir(exist_ok=True)
VERIFY=CHECK.replace('.wordmark,.mainMenu','.wordmark,.mainMenu,.boarding,.pickShip,.wharfHeading,.boatTools,.raceID,.raceMeter,.sailPrompt,.navRadar,.speedDevice')

def verify(browser):
    ctx=browser.new_context(offline=True,has_touch=True,viewport={'width':390,'height':844})
    page=ctx.new_page()
    page.set_default_timeout(6500)
    issues=[];errors=[]
    js=page.evaluate
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.on('console',lambda m:errors.append(m.text) if m.type in ('warning','error') else None)
    wait=lambda x:page.wait_for_function('()=>'+x)
    action=lambda k:page.locator(('dialog ' if js('post.dialog.open') else '')+'[data-action="'+k+'"]:visible').first.tap()
    def shot(k):page.screenshot(path=OUT/(k+'.jpg'),quality=87)
    try:
        page.goto((ROOT/'.work/debug.html').as_uri(),wait_until='networkidle')
        wait('window.post?.mode==="home"')
        action('arcade');action('sea');action('seaFree')
        wait('post.boats.run.free')
        page.mouse.move(160,490);page.mouse.down()
        wait('post.boats.run.speed>4')
        start=js('post.boats.run.h')
        page.mouse.move(269,475,steps=5)
        page.wait_for_timeout(441)
        page.mouse.up()
        assert abs(js('post.boats.run.h')-start)>.49
        assert not js('!!post.boats.drag')
        for i in range(8):
            # Enter the last metre of the bottle's catchment zone to test pickup and persistence.
            js("""i=>{const s=post.boats;s.dock(i);s.start(true);
              s.run.x=s.course.bottle.x;s.run.z=s.course.bottle.z+1;s.started=true;}""",i)
            wait('post.panel==="seaRead"')
            assert js('post.boats.record.bottle')
            if i==5:shot('bottle')
            action('close')
            assert js('post.boats.run.free&&!post.panel')
            action('seaPause');action('seaDock')
        page.reload(wait_until='networkidle')
        action('arcade');action('sea');action('seaList')
        assert js('post.boats.log.courses.every(r=>r.bottle&&!r.best)')
        action('seaRead-0')
        assert js('post.panel==="seaRead"')
        action('close')
        assert js('post.panel==="seaList"')
        action('close')
        print('Mouse drag, touch buttons, eight bottles, reload and reread passed.',flush=True)
        page.add_style_tag(content='*,*::before,*::after{animation:none!important;transition:none!important}')
        for w,h in SIZES+[(740,749),(821,821),(1100,560),(394,700),(412,745),(480,640),(550,680)]:
            page.set_viewport_size({'width':w,'height':h})
            js('post.world.resize();post.boats.dock(7);post.world.update(0)')
            for k,task in [
                ('port',''),('map','post.boats.open("seaList")'),
                ('race','post.boats.start()'),('pause','post.boats.open("seaPause")'),
                ('free','post.boats.start(true)'),('results','post.boats.open("seaResult")')]:
                js(task+';post.world.update(0);')
                bad=js(VERIFY)
                key=f'{w}x{h}-{k}'
                if bad:
                    issues.append([key,bad])
                    print(key,bad[:4],flush=True)
                if bad or (w in (320,390,394,480,640,768,821,1024,1366) and k in ('port','race')):shot(key)
        print(len(issues),'problematic layouts of',6*(len(SIZES)+7),flush=True)
        assert not issues
        assert not errors,errors[:5]
    except Exception:
        print(errors[:4],flush=True)
        print(js('document.body.innerText.slice(0,620)'),flush=True)
        shot('stop')
        raise
    finally:
        (OUT/'report.json').write_text(json.dumps(dict(issues=issues,errors=errors),indent=2,ensure_ascii=False),encoding='utf-8')
        ctx.close()

if __name__=='__main__':
    with sync_playwright() as p:
        browser=p.chromium.launch(channel='msedge',headless=True)
        try:verify(browser)
        finally:browser.close()
