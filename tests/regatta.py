"""Drive every course with page-scoped physical keys. Never uses the desktop or changes game state directly."""
from pathlib import Path
import json
import math
import sys
from time import monotonic
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]
OUT=ROOT/'.work'/'regatta'
OUT.mkdir(exist_ok=True)
LOOK=r"""()=>{
    const r=post.boats.run;
    const dx=r.goal.x-r.x,dz=r.goal.z-r.z;
    const a=Math.atan2(dx,-dz)-r.h;
    return {d:Math.hypot(dx,dz),angle:Math.atan2(Math.sin(a),Math.cos(a)),speed:r.speed,charge:r.charge,
       index:r.index,t:r.time,turn:r.rudder,done:r.done,bumps:r.bumps,now:post.panel};
}"""
def verify(browser):
    ctx=browser.new_context(viewport={'width':1152,'height':692},offline=True,accept_downloads=True)
    page=ctx.new_page()
    page.set_default_timeout(7500)
    errors=[]
    js=page.evaluate
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.on('console',lambda m:errors.append(m.text) if m.type in ('error','warning') else None)
    wait=lambda c:page.wait_for_function("()=>"+c)
    press=page.keyboard.press
    def action(s):
        selector=('dialog ' if js('post.dialog.open') else '')+'[data-action="'+s+'"]:visible'
        page.locator(selector).first.click()
    def shot(name):
        page.screenshot(path=OUT/(name+'.jpg'),quality=90)
    def steer(wanted):
        for code in held-wanted:page.keyboard.up(code)
        for code in wanted-held:page.keyboard.down(code)
        held.clear()
        held.update(wanted)
    reports=[]
    held=set()
    try:
        page.goto((ROOT/'.work/debug.html').as_uri(),wait_until='networkidle')
        wait('window.post?.mode==="home"')
        action('arcade')
        action('sea')
        wait('!!post.boats')
        action('seaHelp')
        press('Escape')
        action('seaList')
        action('seaGhost')
        assert not js('post.boats.log.ghost')
        action('seaGhost')
        press('Escape')
        page.mouse.move(778,360)
        page.mouse.down()
        page.mouse.move(905,355,steps=8)
        page.mouse.up()
        assert js('post.boats.scene.yawOffset')>1
        press('Enter')
        page.keyboard.down('ArrowUp')
        wait('post.boats.run.speed>4')
        page.keyboard.up('ArrowUp')
        press('Escape')
        wait('post.panel==="seaPause"')
        a=js('post.boats.run.time')
        page.wait_for_timeout(414)
        assert js('post.boats.run.time')==a
        action('seaHelp')
        press('Escape')
        assert js('post.panel==="seaPause"')
        action('close')
        press('KeyC')
        assert js('post.boats.log.view===1')
        press('KeyC')
        with page.expect_download() as dl:
            press('KeyP')
        link=OUT/'snapshot.png'
        dl.value.save_as(link)
        assert link.read_bytes()[:8]==bytes.fromhex('89504e470d0a1a0a')
        if js('post.panel!=="seaPause"'):press('Escape')
        action('seaDock')
        print('Helm drag, camera, photo, nested pause and ghost settings passed.',flush=True)
        for i in range(int(sys.argv[1]) if len(sys.argv)>1 else 8):
            press("Digit"+str(i+1))
            assert js('post.boats.log.ship')==i
            assert js('post.boats.course.id')==i
            shot(f'port-{i}')
            action('seaRace')
            wait('!!post.boats.run')
            shot(f'go-{i}')
            seen=set()
            wall=monotonic()
            while monotonic()-wall<74:
                r=js(LOOK)
                if r['done']:break
                if r['now']:raise AssertionError('Unexpected pause '+r['now'])
                wanted=set()
                a=r['angle']
                err=a-r['turn']*.174
                if abs(a)<1.3:wanted.add('KeyW')
                if abs(err)>.111:wanted.add('ArrowRight' if err>0 else 'ArrowLeft')
                if abs(a)<.115 and r['charge']>.13 and r['d']>4.35:wanted.add('Space')
                steer(wanted)
                if r['index'] in (1,4,7) and r['index'] not in seen and abs(a)<.145:
                    seen.add(r['index']);shot('sail-'+str(i)+'-'+str(r['index']))
                page.wait_for_timeout(48)
            steer(set())
            assert r['done'],r
            wait('post.panel==="seaResult"')
            report=js("""()=>{const q=post.boats,r=q.run;return {course:q.course.name,time:r.time,
                letters:r.index,bumps:r.bumps,best:q.record.best,ghost:q.record.ghost.length}}""")
            print(report,flush=True)
            reports.append(report)
            assert report['ghost']>42 and report['best']>0
            shot(f'arrived-{i}')
            action('seaNext')
            (OUT/'partial.json').write_text(json.dumps(reports,ensure_ascii=False,indent=2),encoding='utf8')
        press('Escape')
        assert js('post.mode==="home"')
        page.reload(wait_until='networkidle')
        action('arcade')
        action('sea')
        assert js("post.boats.log.courses.filter(c=>c.ghost).length")==len(reports)
        action('seaList')
        shot('hall')
        action('seaVisit-0')
        action('seaRace')
        page.wait_for_timeout(1184)
        assert not js('post.boats.scene.ghost.visible')
        page.keyboard.down('KeyW')
        page.wait_for_timeout(1450)
        page.keyboard.up('KeyW')
        page.wait_for_timeout(695)
        assert js('post.boats.scene.ghost.visible')
        shot('ghost')
        press('Escape')
        action('home')
        action('start')
        wait('post.world.menu===0 && post.mode==="play"')
        press('KeyT')
        wait('post.trip.s.at==="T"')
        print('Reload, pace boat and delivery after sea trip passed.',flush=True)
        assert not errors,errors[:5]
    except Exception:
        print('errors',errors[:3],flush=True)
        print(js('document.body.innerText.slice(0,900)'),flush=True)
        shot('stop')
        raise
    finally:
        (OUT/'race-log.json').write_text(json.dumps(dict(courses=reports,errors=errors),ensure_ascii=False,indent=2),encoding='utf8')
        ctx.close()
if __name__=='__main__':
    with sync_playwright() as p:
        browser=p.chromium.launch(channel='msedge',headless=True)
        try:verify(browser)
        finally:browser.close()
