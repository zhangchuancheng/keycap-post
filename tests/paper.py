"""Switch renderers in flight and force a browser WebGL context loss on a real isolated canvas."""
from pathlib import Path
from playwright.sync_api import sync_playwright
from layout import SIZES, CHECK

ROOT=Path(__file__).resolve().parents[1]
OUT=ROOT/'.work'/'paper'
OUT.mkdir(exist_ok=True)


def verify(browser):
    context=browser.new_context(offline=True,accept_downloads=True,viewport={'width':1440,'height':864})
    page=context.new_page()
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.on('console',lambda m:errors.append(m.text) if m.type in ('error','warning') else None)
    page.set_default_timeout(7000)
    js=page.evaluate
    press=page.keyboard.press
    def action(name):
        sel=('dialog[open] ' if page.locator('dialog[open]').count() else '')+'[data-action="'+name+'"]:visible'
        page.locator(sel).first.click()
    def wait(cond):page.wait_for_function('()=>'+cond)
    shot=lambda name:page.screenshot(path=OUT/(name+'.jpg'),quality=94)
    def loss():
        js('post.world.renderer.getContext().getExtension("WEBGL_lose_context").loseContext()')
        wait('post.world.flat&&post.graphicsUnavailable')
    try:
        page.goto((ROOT/'.work/debug.html').as_uri(),wait_until='networkidle')
        assert not js('!!post.world.flat')
        action('start')
        wait('post.world.menu===0')
        js('post.step("T");post.openPanel("pause")')
        assert js('post.world.flight.step.k')=='T'
        action('settings')
        page.select_option('#quality','paper')
        assert js('post.world.flat&&post.world.flight.step.k==="T"')
        press('Escape')
        wait('post.panel==="pause"')
        press('Escape')
        wait('post.trip.path==="T"')
        press('KeyY')
        wait('post.trip.s.stamp')
        press('Escape')
        action('settings')
        page.select_option('#quality','high')
        assert not js('!!post.world.flat')
        press('Escape')
        press('Escape')
        assert js('post.trip.path')=='TY'
        js('post.step("U")')
        loss()
        wait('post.trip.path==="TYU"&&!post.world.flight')
        press('KeyJ')
        wait('post.panel==="result"')
        assert js('post.book.records[0].stamp')=='TYUJ'
        print('One commit per jump after a live 3D to paper switch and simulated context loss.',flush=True)
        action('home')
        action('settings')
        page.select_option('#quality','normal')
        assert not js('post.graphicsUnavailable||!!post.world.flat')
        action('close')
        action('arcade')
        action('sea')
        action('seaFree')
        page.keyboard.down('KeyW')
        wait('post.boats.run.speed>1')
        page.keyboard.up('KeyW')
        loss()
        wait('post.world.coast.run===post.boats.run')
        press('KeyC')
        shot('race')
        press('Escape')
        action('seaDock')
        shot('port')
        press('Escape')
        action('settings')
        page.select_option('#quality','paper')
        action('close')
        page.reload(wait_until='networkidle')
        assert js('post.o.quality==="paper"&&post.world.flat')
        shot('title')
        action('arcade')
        action('jam')
        press('KeyD')
        press('Space')
        wait('post.jam.highlighted>1')
        shot('radio')
        press('Escape')
        action('arcade')
        action('maker')
        press('KeyR')
        assert 'R' in js('post.lab.d.walls')
        shot('workshop')
        press('Escape')
        press('Escape')
        issues=[]
        js('post.o.reduced=true')
        for width,height in SIZES:
            page.set_viewport_size(dict(width=width,height=height))
            wait('post.world.w===innerWidth')
            for route in [0,9,20,23]:
                js('id=>{post.go(id);post.world.update(0)}',route)
                failures=js(CHECK)
                missed=js('''()=>post.world.keys.all.filter(({k})=>{
                    const p=post.world.atScreen(k);
                    return post.world.pick(p.x,p.y)!==k;
                }).map(it=>it.k)''')
                if failures or missed:issues.append([width,height,route,failures,missed])
                if (width in [390,1366] and route in (9,23)) or failures or missed:shot(f'route-{route}-{width}')
        print('Checked',len(SIZES)*4,'paper layouts. Issues',issues[:9],flush=True)
        js('post.home();post.book.ending=true;post.startDesk()')
        with page.expect_download() as captured:
            action('deskPrint')
        captured.value.save_as(OUT/'print.png')
        assert (OUT/'print.png').stat().st_size>85000
        assert not errors and not issues,(errors,issues[:5])
    except Exception:
        shot('stop')
        print(page.locator('body').inner_text()[:930],errors,flush=True)
        raise
    finally:context.close()


if __name__=='__main__':
    with sync_playwright() as pw:
        b=pw.chromium.launch(channel='msedge',headless=True)
        try:verify(b)
        finally:b.close()
