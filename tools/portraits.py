"""Render eight paired character portraits at a requested resolution, in a private offline page."""
from pathlib import Path
import argparse
import base64
import json
from playwright.sync_api import sync_playwright

root=Path(__file__).resolve().parents[1]
parser=argparse.ArgumentParser()
parser.add_argument('folder')
parser.add_argument('--size',default='1280x720')
parser.add_argument('--select',default='01234567')
parser.add_argument('--config',default='{}')
parser.add_argument('--publish',action='store_true',help='Render the local illustrated edition in docs')
args=parser.parse_args()
width,height=map(int,args.size.split('x'))
assert 512<=width<=4096 and 320<=height<=4096 and width*height<=8800000
config=json.loads(args.config)
base=root/('docs' if args.publish else '.work')
out=(base/args.folder).resolve()
assert out.parent==base.resolve()
out.mkdir(exist_ok=True,parents=True)
source=(root/'tools/portraits.js').read_text(encoding='utf8')
with sync_playwright() as p:
    browser=p.chromium.launch(channel='msedge',headless=True)
    try:
        page=browser.new_page(offline=True,viewport={'width':1024,'height':576})
        page.set_default_timeout(12500)
        errors=[]
        page.on('pageerror',lambda e:errors.append(str(e)))
        page.on('console',lambda m:errors.append(m.text) if m.type in ('warning','error') else None)
        page.goto((root/'.work/debug.html').as_uri(),wait_until='networkidle')
        page.wait_for_function('window.post?.world?.lens?.enabled')
        page.evaluate(source)
        for s in args.select:
            picture=page.evaluate('args=>plate(args)',[int(s),width,height,config.get(s,{})])
            jpg=base64.b64decode(picture,validate=True)
            assert jpg[:2]==bytes.fromhex('ffd8') and jpg[-2:]==bytes.fromhex('ffd9')
            assert not errors,errors
            (out/(s+'.jpg')).write_bytes(jpg)
            print(s,width,height,len(jpg),flush=True)
    finally:browser.close()
