"""Deterministic captures for inspecting materials, lights and composition in a hidden browser."""
from pathlib import Path
import argparse
from playwright.sync_api import sync_playwright

ROOT=Path(__file__).resolve().parents[1]
parser=argparse.ArgumentParser()
parser.add_argument('folder')
parser.add_argument('scenes',nargs='*',default=['home','play0','hero','town3','town6','town7'])
parser.add_argument('--size',default='1112x688')
parser.add_argument('--release',action='store_true')
parser.add_argument('--cards',action='store_true',help='Regenerate the eight in-game scenery thumbnails')
parser.add_argument('--time',type=float,default=1.247)
parser.add_argument('--format',choices=('jpg','png'),default='jpg')
args=parser.parse_args()
w,h=[int(n) for n in args.size.split('x')]
out=ROOT/'.work'/args.folder
if args.cards:
    assert not args.release
    out=ROOT/'assets'
    w,h=384,264
    args.scenes=['card'+str(i) for i in range(8)]
out.mkdir(exist_ok=True)
with sync_playwright() as p:
    b=p.chromium.launch(channel='msedge',headless=True)
    try:
        page=b.new_page(offline=True,viewport={'width':w,'height':h},device_scale_factor=1)
        error=[]
        page.on('pageerror',lambda e:error.append(str(e)))
        page.on('console',lambda m:error.append(m.text) if m.type in ('error','warning') else None)
        page.goto((ROOT/('键盘上的小世界.html' if args.release else '.work/debug.html')).as_uri(),wait_until='networkidle')
        page.locator('#app.ready').wait_for(timeout=8500)
        if not args.release:
            page.evaluate('post.tick=()=>{}')
        for name in args.scenes:
            if args.release:
                if name=='play0':page.keyboard.press('Enter')
                page.wait_for_timeout(960)
            else:
                page.evaluate(r"""([name,t])=>{
                  const g=post,w=g.world,idx=Number(name.match(/\d+/)?.[0]||0);
                  g.o.reduced=false;
                  g.home();
                  if(name.startsWith('play')){g.go(idx);w.menu=0}
                  if(name.startsWith('shot')){g.go(0);g.startPhoto();g.room.choose(idx);}
                  if(name.startsWith('pic')){
                    g.go(idx*3);g.startPhoto();g.room.choose(3);g.room.act('camFrame');g.room.toggle(true);
                  }
                  if(name.startsWith('print')){
                    g.setQuality('paper');g.go(0);g.startPhoto();g.room.choose(idx);g.world.update(0);return;
                  }
                  if(name.startsWith('ink')){
                    g.setQuality('paper');g.go(idx*3);g.startPhoto();g.room.choose(3);g.room.act('camFrame');g.room.toggle(true);
                    g.world.t=t;g.world.update(0);return;
                  }
                  if(name.startsWith('town')||name.startsWith('lens')) {
                    g.go(idx*3);g.startPhoto();document.querySelector('#photoTools').hidden=true;document.querySelector('.tools').hidden=true;
                    const wide=name.startsWith('town');
                    w.orbit={yaw:wide?-.41:.356,pitch:wide?.418:.31,zoom:wide?1.215:1.746,x:0,z:wide?0:-.74};
                  }
                  if(name.startsWith('cover')||name.startsWith('card')||name.startsWith('model')||name==='hero') {
                    g.go(idx*3);w.setStage(g.trip.b,g.trip.s,'home');
                    g.mode='home';g.showScreen();
                  }
                  if(name.startsWith('model')){
                    document.querySelector('#title').hidden=true;document.querySelector('.tools').hidden=true;
                    w.visit={enter:1,pulse:0};
                  }
                  if(name.startsWith('card')){
                    document.querySelector('#title').hidden=true;document.querySelector('.tools').hidden=true;
                    Object.assign(w.homeShot,{tilt:.302,yaw:.471,height:7.49,ox:.19,oy:.048});
                  }
                  if(name==='hero'){
                    document.querySelector('#title').hidden=true;document.querySelector('.tools').hidden=true;
                    w.lookAt=function(t){
                      const c=w.camera;
                      const at=w.keys.caps.F;
                      c.fov=31;w.pitch=.29;const d=6.39;
                      c.position.set(at.x+Math.sin(.29)*Math.cos(.29)*d,at.y+1.35+Math.sin(.29)*d,at.z+Math.cos(.29)**2*d);
                      c.lookAt(at.x,at.y+1.35,at.z);c.updateProjectionMatrix();c.updateMatrixWorld(true);w.focusDist=d-.29;
                      w.env.update(t,c);
                    };
                  }
                  if(name.startsWith('port')){g.startSea();g.boats.dock(idx);g.boats.action('seaShip',String(idx));}
                  if(name.startsWith('sail')){g.startSea();g.boats.dock(idx);g.boats.start();}
                  if(name.startsWith('jam')){g.startJam()}
                  if(name.startsWith('visit')){g.visit(idx);w.visit.enter=1;w.visit.pulse=.1;}
                  if(name.startsWith('sketch')){
                    g.setQuality('paper');g.visit(idx);g.world.visit.enter=1;g.world.update(0);return;
                  }
                  w.t=t-.25;
                  for(let i=0;i<5;i++)w.update(.05);
                }""",[name,args.time])
            if args.format=='jpg':page.screenshot(path=out/(name+'.jpg'),quality=87 if args.cards else 96)
            else:page.screenshot(path=out/(name+'.png'))
            print(name,flush=True)
            if error:break
        assert not error,error
    finally:b.close()
