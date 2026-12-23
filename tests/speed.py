"""Measure render submissions, including the game's own cap, without assuming GPU completion."""
from pathlib import Path
import json
import argparse
from playwright.sync_api import sync_playwright

ROOT=Path(__file__).resolve().parents[1]
STORE=ROOT/'.work'
MEASURE="""frames => new Promise(resolve=>{
    let last=0, times=[];
    const world=post.world,update=world.update;
    world.update=function(dt){
      update.call(this,dt);
      const now=post.last;
      if(last>0)times.push(now-last);
      last=now;
      if(times.length>=frames+25){
        world.update=update;
        const sorted=times.slice(25).sort((a,b)=>a-b);
        const mid=sorted[Math.floor(frames*.5)], tail=sorted[Math.floor(frames*.95)];
        const fps=1000*frames/sorted.reduce((a,b)=>a+b);
        resolve({fps:+fps.toFixed(1),p50:+mid.toFixed(2),p95:+tail.toFixed(2),max:+sorted.at(-1).toFixed(2)});
      }
    };
})"""
if __name__=='__main__':
    ap=argparse.ArgumentParser()
    ap.add_argument('--size',default="1920x1080")
    ap.add_argument('--samples',default=100,type=int)
    ap.add_argument('--modes',default='high,normal,low')
    options=ap.parse_args()
    width,height=map(int,options.size.split('x'))
    with sync_playwright() as p:
        browser=p.chromium.launch(channel='msedge',headless=True)
        try:
            page=browser.new_page(viewport={'width':width,'height':height},device_scale_factor=1)
            page.on('pageerror',lambda e:print('ERROR',e,flush=True))
            page.on('console',lambda m:print(m.type,m.text[:800],flush=True) if m.type in ('warning','error') else None)
            page.goto((STORE/'debug.html').as_uri(),wait_until='networkidle')
            page.wait_for_function("!!window.post")
            board=[]
            for quality in options.modes.split(','):
                page.evaluate('q=>post.setQuality(q)',quality)
                for scenario,action in [('title','post.home()'),('harbour','post.go(0);post.world.menu=0'),('woods','post.go(9)'),('rhythm','post.go(15)'),('holding','post.go(13);post.press.add("KeyY");post.world.keys.down("Y")')]:
                    page.evaluate(action)
                    measurement=page.evaluate(MEASURE,options.samples)
                    row=dict(quality=quality,scenario=scenario,viewport=options.size,**measurement)
                    board.append(row)
                    print(json.dumps(row),flush=True)
            (STORE/('fps-'+options.size+'.json')).write_text(json.dumps(board,indent=2))
        finally:
            browser.close()
