"""Complete a book out of order, open the last envelope and print offline across layouts."""
from pathlib import Path
import json
import subprocess
import struct
from playwright.sync_api import sync_playwright
from layout import SIZES, CHECK

ROOT=Path(__file__).resolve().parents[1]
OUT=ROOT/'.work'/'finale'
OUT.mkdir(exist_ok=True)
PLAN=json.loads(subprocess.check_output(['node','tests/paths.mjs'],cwd=ROOT))
RECORDS={}
for b in PLAN[1:]:
    path=''.join(('^' if v['fly'] else '')+v['k'] for v in b['path'])
    RECORDS[b['id']]=dict(best=path,stamp=path)


def verify(browser):
    ctx=browser.new_context(offline=True,viewport={'width':1280,'height':800},accept_downloads=True)
    p=ctx.new_page()
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.on('console',lambda m:errors.append(m.text) if m.type in ('error','warning') else None)
    js=p.evaluate
    press=p.keyboard.press
    p.set_default_timeout(9500)
    wait=lambda s:p.wait_for_function('()=>'+s)
    def action(k):
        parent='dialog[open] ' if p.locator('dialog[open]').count() else ''
        p.locator(parent+'[data-action="'+k+'"]:visible').first.click()
    shot=lambda k:p.screenshot(path=OUT/(k+'.jpg'),quality=91)
    def card(label):
        with p.expect_download() as captured:
            action('deskPrint')
        dest=OUT/(label+'.png')
        captured.value.save_as(dest)
        raw=dest.read_bytes()
        assert raw[1:4]==b'PNG' and struct.unpack('>II',raw[16:24])==(2048,1456)
        assert len(raw)>250000,len(raw)
        print(label,captured.value.suggested_filename,len(raw),flush=True)
    try:
        p.goto((ROOT/'.work/debug.html').as_uri(),wait_until='networkidle')
        js('records=>{post.book.records=records;post.persist()}',RECORDS)
        p.reload(wait_until='networkidle')
        action('atlas')
        assert not p.locator('[data-action=desk]').count()
        action('route-0')
        for k in 'TYUJ':
            press('Key'+k)
        wait('post.panel==="result"')
        assert p.locator('[data-action=next]').inner_text()=='回到桌边'
        press('Enter')
        wait('post.mode==="desk"')
        p.wait_for_timeout(800)
        shot('reveal')
        wait('post.panel==="lastLetter"')
        assert '55 封信' in p.locator('dialog').inner_text()
        shot('last')
        press('Escape')
        wait('post.panel===""')
        shot('first')
        card('print')
        p.mouse.move(610,490)
        p.mouse.down()
        p.mouse.move(543,401,steps=6)
        p.mouse.up()
        p.mouse.wheel(0,-230)
        wait('post.desk.pose.zoom>1.3&&post.desk.pose.pitch<.6')
        press('Backspace')
        assert js('post.desk.pose.zoom')==1
        for i in range(8):
            if i:press('ArrowRight')
            assert js('post.desk.i')==i
            press('KeyG')
            shot('city-'+str(i+1))
        errors_layout=[]
        for w,h in SIZES:
            p.set_viewport_size({'width':w,'height':h})
            wait('post.world.w===innerWidth')
            for panel in ('desk','read'):
                if panel=='read':js('post.desk.read()')
                errors_layout.extend((w,h,panel,b) for b in js(CHECK))
                if w in (390,640,768):shot(f'{panel}-{w}')
                if panel=='read':js('post.back()')
            if w==390:
                card('portrait')
                assert js('post.world.w===390&&post.view.clientWidth===390')
        press('Escape')
        wait('post.mode==="home"&&!post.world.desk')
        p.reload(wait_until='networkidle')
        assert js('post.book.ending')
        action('settings')
        action('toggle-reduced')
        action('close')
        action('atlas')
        action('desk')
        wait('post.mode==="desk"&&post.desk.started&&!post.panel')
        press('Space')
        wait('post.panel==="lastLetter"')
        action('close')
        action('home')
        action('start')
        assert js('post.mode==="play"&&!post.world.desk')
        print('Final letter, 8 scenes, PNGs and reload OK. Layout',len(SIZES)*2,'issues',errors_layout,errors,flush=True)
        assert not errors_layout and not errors
    except Exception:
        shot('stop')
        print(p.locator('body').inner_text()[:810],errors,flush=True)
        raise
    finally:
        ctx.close()


if __name__=='__main__':
    with sync_playwright() as pw:
        b=pw.chromium.launch(channel='msedge',headless=True)
        try:verify(b)
        finally:b.close()
