"""Black-box test of a standalone, renamed HTML file, with no access to the debug object."""
from pathlib import Path
from hashlib import sha256
from playwright.sync_api import sync_playwright
import json,struct

root=Path(__file__).resolve().parents[1]
out=root/'.work'/'release'
src=root/'键盘上的小世界.html'
bundle=src.read_bytes()
digest=sha256(bundle).hexdigest()
isolated=out/digest[:12]
isolated.mkdir(exist_ok=True,parents=True)
game=isolated/'我的小邮局 1.html'
game.write_bytes(bundle)
assert [game]==list(isolated.iterdir())
assert b'<!--BUNDLE-->' not in bundle and b'__DEV__' not in bundle
print(len(bundle),'bytes sha256',digest,flush=True)

def trial(browser,kind):
    limited=kind=='restricted'
    size={'width':390,'height':844} if limited else {'width':1440,'height':900}
    ctx=browser.new_context(offline=True,viewport=size,has_touch=True,accept_downloads=True,reduced_motion='reduce' if limited else 'no-preference')
    page=ctx.new_page()
    page.set_default_timeout(11000)
    if limited:
        page.add_init_script('''Object.defineProperty(window,"localStorage",{get(){throw new DOMException("Storage disabled for offline test","SecurityError");}})''')
    errors=[]
    network=[]
    page.on("pageerror",lambda e:errors.append(str(e)))
    page.on("console",lambda m:errors.append(m.text) if m.type in ('error','warning') else None)
    page.on('request',lambda r:network.append(r.url[:140]) if not r.url.startswith(('data:','blob:')) and r.url!=game.as_uri() else None)
    key=page.keyboard.press
    js=page.evaluate
    wait=page.wait_for_function
    def tap(k):
        modal='dialog[open] ' if page.locator('dialog[open]').count() else ''
        page.locator(modal+'[data-action="'+k+'"]:visible').first.tap()
    def shot(k):page.screenshot(path=out/(kind+'-'+k+'.jpg'),quality=94)
    def prompt():
        return page.locator('dialog[open] h2').first.inner_text()
    def close():
        key('Escape')
        page.locator('dialog[open]').wait_for(state='detached')
    def export(k):
        with page.expect_download() as dl:tap('export')
        data=dl.value.path().read_bytes()
        (out/(kind+'-'+k+'.json')).write_bytes(data)
        return json.loads(data)
    try:
        page.goto(game.as_uri(),wait_until='networkidle')
        page.locator('#app.ready').wait_for()
        assert js("typeof window.post==='undefined'")
        assert js("document.fonts.check('1000 32px Post')&&document.fonts.check('32px Kuai')")
        assert js("!!document.getElementById('view').getContext('webgl2')")!=limited
        if limited:
            assert '无法自动保存' in page.locator('#toast').inner_text()
        shot('home')
        tap('settings')
        assert prompt()=='设置'
        assert ('浏览器无法保存进度' in page.locator('.optionsPanel').inner_text())==limited
        assert ('自动使用平面插画' in page.locator('.optionsPanel').inner_text())==limited
        shot('options')
        close()
        key('Shift+G')
        page.locator('.gatherTop').wait_for()
        tap('inscribe')
        page.locator('#capWords').fill('你好小邮差')
        tap('setLine')
        tap('visitPose')
        with page.expect_download() as item:tap('snap')
        png=item.value.path().read_bytes()
        assert struct.unpack('>II',png[16:24])==(2048,1484)
        (out/(kind+'-card.png')).write_bytes(png)
        key('Escape')
        tap('scenery');tap('visit');tap('visitSpeak');tap('visitSpeak')
        key('Escape')
        key('m')
        page.locator('.tourPlace:visible').wait_for()
        key('Space');key('Escape')
        page.locator('#title:visible').wait_for()
        tap('arcade')
        assert len(page.locator('.arcadePanel button[data-action]').all())==6
        shot('arcade')
        tap('echo')
        tap('echoNext');tap('echoPin')
        js("""()=>{window.visibleSequence=[];const target=document.querySelector('#echoCells');
            new MutationObserver(()=>{const lamp=target.querySelector('.cue');if(lamp)visibleSequence.push(lamp.textContent);}).observe(target,{childList:true});}""")
        tap('echoGo')
        wait("document.querySelector('#echo').dataset.phase==='input'")
        notes=js('visibleSequence')
        assert len(notes)==3,notes
        for k in notes:key(k.lower())
        wait("document.querySelector('#echo').dataset.phase==='pass'")
        shot('relay')
        key('Escape');key('Escape')
        tap('start')
        page.locator('#hud:visible').wait_for()
        key('t')
        wait("document.querySelector('.steps b')?.textContent==='1'")
        key('y')
        wait("document.querySelector('.steps b')?.textContent==='2'")
        key('Escape')
        tap('settings')
        save=export('half')
        assert save['position']=='TY' and save['options']['voice']==1
        assert save['extras']['visits']==1 and save['extras']['echo'][1]==1
        assert '你好小邮差' not in json.dumps(save,ensure_ascii=False)
        print(kind,'fresh offline launch, fonts, toolbar, group PNG, nearby friend, sound game and half-finished route passed',flush=True)
        page.reload(wait_until='networkidle')
        tap('settings')
        restored=export('reload')
        if limited:
            assert restored['position']==''
            page.locator('#importFile').set_input_files(out/(kind+'-half.json'))
            page.locator('[data-action="applyBook"]').wait_for()
            tap('applyBook')
        else:
            assert restored==save
            close()
        tap('start')
        page.locator('#hud:visible').wait_for()
        wait("document.querySelector('.steps b')?.textContent==='2'")
        key('h')
        wait("document.querySelector('.steps b')?.textContent==='3'")
        key('j')
        page.locator('.results').wait_for()
        assert prompt()=='完美投递'
        shot('complete')
        tap('home');tap('settings')
        saved=export('final')
        assert saved['records']['0']['stamp']=='TYHJ'
        assert saved['extras']['visits']==1 and saved['extras']['echo'][1]==1
        assert not network,network
        assert not errors,errors
        print(kind,'resume, export, restored stamps passed. Other file or network requests',network,'errors',errors,flush=True)
    except Exception:
        print(kind,page.locator('body').inner_text()[:700],network,errors,flush=True)
        shot('stopped')
        raise
    finally:ctx.close()

if __name__=='__main__':
    with sync_playwright() as p:
        for label,flags in [('standard',[]),('restricted',['--disable-webgl'])]:
            b=p.chromium.launch(channel='msedge',headless=True,args=flags)
            try:trial(b,label)
            finally:b.close()
    assert src.read_bytes()==bundle
    print('Standalone release passed.',flush=True)
