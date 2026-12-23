"""Play the island instruments offline, check real-time audio and inspect a saved Wave file."""
from pathlib import Path
from array import array
import math
import json
import wave
from playwright.sync_api import sync_playwright
from layout import SIZES,CHECK

ROOT=Path(__file__).resolve().parents[1]
OUT=ROOT/'.work'/'radio'
OUT.mkdir(exist_ok=True)

def activity(browser):
    ctx=browser.new_context(viewport={'width':1366,'height':768},offline=True,accept_downloads=True)
    page=ctx.new_page()
    page.set_default_timeout(8500)
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.on('console',lambda m:errors.append(m.text) if m.type in ('warning','error') else None)
    js=page.evaluate
    wait=lambda x:page.wait_for_function('()=>'+x)
    press=page.keyboard.press
    def action(s):
        sel=('#float ' if js('post.dialog.open') else '')+'[data-action="'+s+'"]:visible'
        page.locator(sel).first.click()
    def open_jam():
        if page.locator('.menuLinks [data-action="arcade"]').count():action('arcade')
        action('jam')
    def shot(k):page.screenshot(path=OUT/(k+'.jpg'),quality=93)
    try:
        page.goto((ROOT/'.work/debug.html').as_uri(),wait_until='networkidle')
        wait('window.post?.mode==="home"')
        js('post.o.sound=false;post.persist()')
        page.reload(wait_until='networkidle')
        open_jam()
        press('Space')
        wait('post.jam.highlighted===3')
        assert not js('!!post.audio.ctx')
        phase=js('post.jam.transport.position(post.jam.now())')
        action('sound')
        now=js('post.jam.transport.position(post.jam.now())')
        assert phase-.3<=now<phase+3,(phase,now)
        wait('post.jam.highlighted>=5')
        press('Escape')
        print('Started silent, unmuted at step',round(phase,2),'->',round(now,2),flush=True)
        page.evaluate('post.go(0)')
        for k in 'TYUJ':press('Key'+k)
        wait('post.panel==="result"')
        action('home')
        open_jam()
        wait('post.audio.ctx?.state==="running"')
        assert js('post.audio.paused')
        js("""()=>{
          window.probe=post.audio.ctx.createAnalyser();probe.fftSize=2048;
          post.audio.fx.connect(probe);
          window.loud=()=>{const f=new Float32Array(probe.fftSize);probe.getFloatTimeDomainData(f);return Math.max(...f.map(Math.abs))};
        }""")
        press('Space')
        wait('post.jam.highlighted===1 && loud()>.002')
        shot('play')
        print('AudioContext',js('post.audio.ctx.sampleRate'),'Hz, live level',js('loud()'),flush=True)
        press('Space')
        assert not js('post.jam.transport.running')
        action('jt-1')
        assert js('post.jam.song.pattern.every(x=>!x)')
        press('Enter')
        assert js('post.jam.transport.armed && !post.jam.transport.recording')
        page.wait_for_timeout(340)
        press('KeyA')
        wait('post.jam.transport.recording')
        assert js("post.jam.song.pattern[0]==='A'")
        for i,k in enumerate(['KeyZ','KeyQ','Digit1','KeyC','KeyG','KeyY','Digit2']):
            wait('post.jam.highlighted==='+str(i+1))
            press(k)
        shot('recording')
        wait('!post.jam.transport.recording && post.jam.transport.running')
        press('Space')
        pattern=js('post.jam.song.pattern')
        print('Recorded',pattern,flush=True)
        assert sum(map(len,pattern))==8
        press('Backspace')
        assert js('post.jam.song.pattern.every(x=>!x)')
        press('Digit6')
        action('jg-3')
        assert js('post.jam.song.pattern[3]')=='6'
        action('jp-0')
        action('jg-3')
        assert js('post.jam.song.pattern[3]')=='67'
        press('KeyQ')
        action('jg-16')
        action('jb-1')
        assert js('post.jam.song.bpm')==96
        action('jc-1')
        assert js('post.jam.song.c')==1
        action('jh')
        assert js('post.panel==="jamHelp"')
        press('Escape')
        action('jl')
        shot('library')
        action('jd-3')
        wait('post.jam.transport.running && post.jam.song.c===3')
        action('ju')
        assert js('post.jam.song.c===1 && post.jam.song.pattern[3]==="67"')
        action('jt-0')
        action('jl')
        action('jd-5')
        press('Space')
        with page.expect_download() as event:
            action('jw')
        path=OUT/'music.wav'
        event.value.save_as(path)
        with wave.open(str(path),'rb') as w:
            assert w.getnchannels()==2 and w.getframerate()==44100 and w.getsampwidth()==2
            n=w.getnframes()
            samples=array('h')
            samples.frombytes(w.readframes(n))
            dur=n/44100
            rms=math.sqrt(sum(v*v for v in samples)/len(samples))/32768
            peak=max(map(abs,samples))/32768
            print('WAVE duration %.2fs, RMS %.2f dBFS, peak %.2f dBFS'%(dur,20*math.log10(rms),20*math.log10(peak)),flush=True)
            assert 15.73<dur<17.84 and .012<rms<.51 and .55<peak<.98
        action('jx')
        assert js('post.jam.song.pattern.every(x=>!x)')
        action('ju')
        assert js('post.jam.song.pattern.some(x=>x)')
        press('Escape')
        assert js('post.mode==="home" && !post.audio.paused')
        page.reload(wait_until='networkidle')
        open_jam()
        assert js('post.jam.song.c===5')
        action('jt-1')
        assert js('post.jam.song.pattern[3]==="67"')
        action('jl')
        action('jbrowse-1')
        action('jr-0')
        assert js('post.jam.song.pattern[0].includes("T") && post.jam.song.pattern[4].includes("Y")')
        action('ju')
        assert js('post.jam.song.pattern[3]==="67"')
        a,b=js('["Q","P"].map(k=>post.world.atScreen(k))')
        page.mouse.move(a["x"],a["y"])
        page.mouse.down()
        page.mouse.move(b["x"],b["y"],steps=20)
        page.mouse.up()
        assert js('post.jam.selected[1]==="P" && post.world.keys.all.every(item=>!item.down)')
        print('Library, grid editing, undo, slot retention and playback passed.',flush=True)
        issues=[]
        page.add_style_tag(content='*,*::before,*::after{animation:none!important;transition:none!important}')
        for w,h in SIZES:
            page.set_viewport_size({'width':w,'height':h})
            js('post.world.resize();post.world.update(0)')
            bad=js(CHECK)
            missed=js("""()=>{
              const w=post.world;return w.keys.all.filter(({k})=>{
                const p=w.atScreen(k);return w.pick(p.x,p.y)!==k||document.elementFromPoint(p.x,p.y)?.id!=='view'
              }).map(({k})=>k)
            }""")
            if bad or missed:
                print(w,h,bad[:6],missed,flush=True)
                issues.append([w,h,bad,missed])
            if bad or missed or w in (320,390,640,768,932,1366):shot(f'jam-{w}x{h}')
        print('Viewport problems',len(issues),flush=True)
        (OUT/'report.json').write_text(json.dumps(dict(errors=errors,issues=issues),ensure_ascii=False,indent=2),encoding='utf8')
        assert not issues
        assert not errors,errors[:6]
    except Exception:
        print('errors',errors[:5],flush=True)
        print(js('document.body.innerText.slice(0,570)'),flush=True)
        shot('stop')
        raise
    finally:
        ctx.close()
if __name__=='__main__':
    with sync_playwright() as p:
        browser=p.chromium.launch(channel='msedge',headless=True)
        try:activity(browser)
        finally:browser.close()
