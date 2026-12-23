"""Record the game from a fresh offline page, with no OS-level input or microphone."""
from pathlib import Path
from time import monotonic
import argparse
import json
import os
import subprocess
from playwright.sync_api import sync_playwright

ROOT=Path(__file__).resolve().parents[1]
OUT=ROOT/'.work'/'reel'
OUT.mkdir(exist_ok=True,parents=True)
parser=argparse.ArgumentParser()
parser.add_argument('--shots',action='store_true',help='Produce a shot list without a movie')
parser.add_argument('--size',default='1920x1080')
parser.add_argument('--fps',type=int,default=60)
parser.add_argument('--seconds',type=float,default=45)
parser.add_argument('--output',default='picture')
parser.add_argument('--quality',type=int,default=17)
args=parser.parse_args()
W,H=map(int,args.size.split('x'))
FPS=args.fps
N=round(args.seconds*FPS)
assert 15<=FPS<=90 and 0<args.seconds<=45 and W%2==H%2==0
target=OUT/(args.output+'.mp4')
assert target.parent.resolve()==OUT.resolve()

def record(browser):
    page=browser.new_page(offline=True,viewport={'width':W,'height':H},device_scale_factor=1)
    errors=[]
    page.set_default_timeout(15000)
    page.on('pageerror',lambda err:errors.append(str(err)))
    page.on('console',lambda v:errors.append(v.text) if v.type in ('warning','error') else None)
    page.on('request',lambda r:errors.append(r.url[:280]) if r.url.startswith('http') else None)
    page.goto((ROOT/'.work'/'debug.html').as_uri(),wait_until='networkidle')
    page.wait_for_function('window.post?.mode==="home"')
    assert page.evaluate('!!post.world.lens?.enabled')
    page.evaluate((ROOT/'tools'/'reel-scene.js').read_text(encoding='utf-8'))
    encoder=None
    start=monotonic()
    if not args.shots:
        cmd=['ffmpeg','-hide_banner','-loglevel','error','-y',
             '-threads','2','-f','image2pipe','-framerate',str(FPS),'-vcodec','mjpeg','-i','pipe:0',
             '-an','-vf','scale=out_color_matrix=bt709:out_range=tv,format=yuv420p,fade=in:st=0:d=0.2,fade=out:st=44.4:d=0.59',
             '-c:v','libx264','-preset','fast','-crf',str(args.quality),'-threads','4',
             '-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709',
             '-movflags','+faststart',str(target)]
        flags=(subprocess.CREATE_NO_WINDOW|subprocess.BELOW_NORMAL_PRIORITY_CLASS) if os.name=='nt' else 0
        encoder=subprocess.Popen(cmd,stdin=subprocess.PIPE,creationflags=flags)
    report=[]
    try:
        samples={min(N-1,round(i*FPS*.625)) for i in range(round(args.seconds/.625))}
        samples.add(N-1)
        for frame in sorted(samples) if args.shots else range(N):
            desc=page.evaluate('x=>reel(x)',[frame,FPS])
            if desc['stage']=='portrait':
                page.evaluate('()=>post.room.imageReady.then(()=>true)')
            photo=page.screenshot(type='jpeg',quality=96,timeout=10000)
            if encoder:encoder.stdin.write(photo)
            if frame in samples:
                report.append(desc)
                # Store a tiny index of representative frames for human inspection.
                file=OUT/(args.output+'-'+format(round(desc['t']*1000),'05d')+'-'+desc['stage']+'.jpg')
                file.write_bytes(photo)
            if frame%round(FPS*2.5)==0 or frame==N-1:
                elapsed=monotonic()-start
                print(f"{frame+1}/{N} {desc['t']:6.2f}s {desc['stage']:10s} {elapsed:.1f}s elapsed",flush=True)
            if errors:raise RuntimeError(errors)
    finally:
        (OUT/(args.output+'-frames.json')).write_text(json.dumps(report,indent=2),encoding='utf-8')
        if encoder:
            encoder.stdin.close()
            assert encoder.wait(timeout=120)==0
        page.close()
    print('Saved',len(report),'timing samples',flush=True)

if __name__=='__main__':
    with sync_playwright() as p:
        b=p.chromium.launch(channel='msedge',headless=True)
        try:record(b)
        finally:b.close()
