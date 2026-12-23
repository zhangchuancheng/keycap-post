"""Play daily puzzles, draw and try a route, exchange text plans, and check adaptive controls."""
from pathlib import Path
from playwright.sync_api import sync_playwright
from layout import SIZES, CHECK

ROOT=Path(__file__).resolve().parents[1]
OUT=ROOT/'.work'/'workshop'
OUT.mkdir(exist_ok=True)
SIZES=SIZES+[(480,650),(568,320),(680,499),(810,1000),(641,522),(767,550),(842,709),(1280,1024),(660,850)]
EDITOR="""()=>{
  const bad=[];
  for(const k of '1234567890QWERTYUIOPASDFGHJKLZXCVBNM'){
    const p=post.world.atScreen(k);
    const el=document.elementFromPoint(p.x,p.y);
    if(!el||el.id!=='view')bad.push(['covered key',k,el?.id,el?.className]);
    const v=post.world.pick(p.x,p.y);
    if(v!==k)bad.push(['miss',v,k]);
  }
  for(const a of ['.labGroup','.labCity','#labState','.labBox','#labHint','.labReadout']){
    const items=[...document.querySelectorAll(a)];
    for(const item of items){
      const r=item.getBoundingClientRect();
      if(r.x<-1||r.right>innerWidth+1)bad.push(['size',a,r.x,r.width]);
    }
  }
  return bad;
}"""

def verify(browser):
    context=browser.new_context(offline=True,accept_downloads=True,has_touch=True,viewport={'width':1380,'height':832},reduced_motion='reduce')
    page=context.new_page()
    page.set_default_timeout(6500)
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.on('console',lambda m:errors.append(m.text) if m.type in ('error','warning') else None)
    js=page.evaluate
    press=page.keyboard.press
    def action(k):
        parent='dialog[open] ' if page.locator('dialog[open]').count() else ''
        page.locator(parent+'[data-action="'+k+'"]:visible').first.click()
    def click(k,touch=False):
        q=js('(k)=>post.world.atScreen(k)',k)
        (page.touchscreen.tap if touch else page.mouse.click)(q['x'],q['y'])
    shot=lambda k:page.screenshot(path=OUT/(k+'.jpg'),quality=92)
    wait=lambda s:page.wait_for_function('()=>'+s)
    def step():
        hint=js('post.trip.hint()')
        assert hint and not hint['miss'],hint
        count=js('post.trip.count')
        k=hint['k']
        if hint['fly']:press('Space')
        press(('Digit' if k.isdigit() else 'Key')+k)
        wait('post.trip.count==='+str(count+1))
    def solve():
        while not js('post.trip.done'):
            step()
        wait('post.panel==="result"')
        assert '最短邮路' in page.locator('#titleBar').inner_text()
    try:
        page.goto((ROOT/'.work/debug.html').as_uri(),wait_until='networkidle')
        action('start')
        press('KeyT')
        wait('post.trip.path==="T"')
        press('Escape')
        action('home')
        action('arcade')
        action('maker')
        assert js('post.mode==="design"')
        original=js('post.lab.record.code')
        shot('default')
        click('1')
        wait('!post.lab.d.walls.includes("1")')
        press('Backspace')
        assert js('post.lab.record.code')==original
        press('Shift+Backspace')
        assert js('post.lab.record.code')!=original
        action('labUndo')
        action('labTool-gate')
        click('H',True)
        assert js('post.lab.d.gate')=='H'
        assert page.locator('[data-action=labTry]').is_disabled()
        action('labTool-button')
        press('KeyG')
        assert not page.locator('[data-action=labTry]').is_disabled()
        action('labTool-portals')
        press('KeyR')
        assert js('post.lab.pending')=='R'
        press('Escape')
        assert js('post.lab.pending')==''
        click('R')
        click('K')
        assert js('post.lab.d.portals')=='RK'
        action('labTool-wind')
        press('KeyA')
        click('V')
        assert js('post.lab.d.wind.A')=='V'
        press('Space')
        assert js('post.lab.d.spring')
        code=js('post.lab.record.code')
        shot('edited')
        action('labCode')
        action('labSelect')
        assert js('document.querySelector("#outputCode").selectionEnd')==len(code)
        with page.expect_download() as download:action('labDownload')
        path=OUT/'blueprint.txt'
        download.value.save_as(path)
        assert path.read_text(encoding='utf8')==code
        page.fill('#inputCode','<svg onload=invalid()>')
        action('labLoad')
        assert js('post.lab.record.code')==code
        assert '原图已保留' in page.locator('#labCodeError').inner_text()
        press('Escape')
        action('labSheets')
        action('labSlot-3')
        action('labCode')
        page.fill('#inputCode',code)
        action('labLoad')
        assert js('post.lab.record.code')==code
        action('labRandom')
        action('labMake-2')
        assert js('post.lab.d.mail.length')==3
        press('Backspace')
        assert js('post.lab.record.code')==code
        press('Delete')
        action('labBlank')
        assert not js('post.lab.d.walls')
        press('Backspace')
        assert js('post.lab.record.code')==code
        press('Enter')
        step()
        press('Escape')
        action('labEdit')
        action('labTry')
        assert js('post.trip.count')==1
        press('Backspace')
        assert js('post.trip.count')==0
        solve()
        shot('custom-result')
        press('Enter')
        wait('post.mode==="design"')
        assert js('post.lab.record.stamp')
        assert js('post.book.position')=='T'
        print('Draw, undo, solve, export/import and isolated save OK',code,flush=True)
        page.reload(wait_until='networkidle')
        action('arcade')
        action('maker')
        assert js('post.lab.record.code')==code and js('post.lab.record.stamp')
        action('labExit')
        action('daily')
        assert js('post.lab.choice')==6
        press('ArrowRight')
        assert js('post.lab.choice')==0
        action('labDay-6')
        shot('calendar')
        action('labBegin')
        step()
        press('Escape')
        action('labWeek')
        action('labBegin')
        assert js('post.trip.count')==1
        for i in range(7):
            if i:
                action('labDay-'+str(i-1))
                action('labBegin')
            solve()
            assert js('post.book.position')=='T'
            print('Solved',js('post.side.day'),js('post.trip.count'),'steps',flush=True)
            if i==0:
                shot('day-result')
                action('labCode')
                assert page.locator('#outputCode').input_value().startswith('KP1-')
                press('Escape')
                wait('post.panel==="result"')
            action('next')
        assert '近七天已送 7 封' in page.locator('dialog').inner_text()
        shot('week')
        action('close')
        action('maker')
        js('post.lab.action("labSlot","1")')
        issues=[]
        def check(w,h,s):
            problems=js(CHECK)
            if s=='design':problems+=js(EDITOR)
            if problems:issues.append([w,h,s,problems])
            if problems or (w in (390,640,1280) and s in ('design','labSheets','labWeek','labCode')):shot(f'{s}-{w}-{h}')
        for w,h in SIZES:
            page.set_viewport_size({'width':w,'height':h})
            wait('post.world.w===innerWidth')
            check(w,h,'design')
            for s in ['labCode','labSheets','labHelp','labRandom','labClear']:
                js('post.act("'+s+'")')
                check(w,h,s)
                js('post.hidePanel()')
        js('post.lab.exit();post.act("daily")')
        for w,h in SIZES:
            page.set_viewport_size({'width':w,'height':h})
            wait('post.world.w===innerWidth')
            check(w,h,'labWeek')
        action('close')
        action('close')
        action('start')
        assert js('post.trip.path')=='T'
        print('Verified',len(SIZES)*7,'layouts. Issues',issues[:12],errors,flush=True)
        assert not issues and not errors
    except Exception:
        print('Stop',page.locator('body').inner_text()[:1024],errors,flush=True)
        shot('stop')
        raise
    finally:context.close()

if __name__=='__main__':
    with sync_playwright() as pw:
        b=pw.chromium.launch(channel='msedge',headless=True)
        try:verify(b)
        finally:b.close()
