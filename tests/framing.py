"""Project the actual hat and hull vertices through the dock camera at each boat pose."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import json
ROOT=Path(__file__).resolve().parents[1]
OUT=ROOT/'.work'/'framing'
OUT.mkdir(exist_ok=True)
SIZES=[(320,568),(375,812),(430,932),(768,1024),(616,658),(844,390),(640,360),
       (1024,768),(990,984),(1280,720),(1440,900),(1920,1080),(2560,1080)]
CHECK="""()=> {
 const w=post.world,coast=w.coast,cam=w.camera;
 const tile=document.querySelector('.pickShip').getBoundingClientRect();
 const card=document.querySelector('.boarding').getBoundingClientRect();
 const heading=document.querySelector('.wharfHeading').getBoundingClientRect();
 const tools=document.querySelector('.boatTools').getBoundingClientRect();
 const v=cam.position.clone(), m=cam.matrixWorld.clone();
 const out={minTop:1,minGate:1,ship:0,when:0,yaw:0,leaks:0};
 const box=(root)=>{
   let t=1e6,b=-1e6,l=1e6,r=-1e6;
   root.traverseVisible(obj=>{
     if(!obj.isMesh||obj.isInstancedMesh||obj.material?.depthWrite===false)return;
     const p=obj.geometry.attributes.position;
     m.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse);m.multiply(obj.matrixWorld);
     for(let j=0;j<p.count;j+=2){
       v.fromBufferAttribute(p,j).applyMatrix4(m);
       t=Math.min(t,(1-v.y)/2);b=Math.max(b,(1-v.y)/2);l=Math.min(l,(1+v.x)/2);r=Math.max(r,(1+v.x)/2);
     }
   });
   return {x:l*w.w,y:t*w.h,right:r*w.w,bottom:b*w.h};
 };
 for(let i=0;i<8;i++){
    coast.choose(i);
    for(let q=0;q<12;q++){
       const t=2.139*q+.314;
       coast.yawOffset=q<5?0:(q-5)*Math.PI/3;
       w.t=t;coast.update(t,.053);
       const cap=box(w.courier.brim),boat=box(coast.ferry.body);
       const y=cap.y/w.h;
       if(y<out.minTop)Object.assign(out,{minTop:y,ship:i,when:t,yaw:coast.yawOffset});
       const edge=(tile.top-boat.bottom)/w.h;
       if(edge<out.minGate)Object.assign(out,{minGate:edge,low:i,lowWhen:t,lowYaw:coast.yawOffset});
       for(const a of [cap,boat]) {
         const overlap=b=>Math.min(a.right,b.right)>Math.max(a.x,b.x)+1&&Math.min(a.bottom,b.bottom)>Math.max(a.y,b.y)+1;
         if(a.x<0||a.y<0||a.right>w.w||a.bottom>w.h||[tile,card,heading,tools].some(overlap)){
             out.leaks++;
             if(!out.first)out.first={i,t,q,cap,boat,tile:tile.toJSON(),card:card.toJSON()};
         }
       }
    }
 }
 return out;
}"""
with sync_playwright() as p:
    b=p.chromium.launch(channel='msedge',headless=True)
    try:
        page=b.new_page(offline=True,viewport=dict(width=1050,height=720))
        errors=[]
        page.on('pageerror',lambda e:errors.append(str(e)))
        page.on('console',lambda v:errors.append(v.text) if v.type in ('error','warning') else None)
        js=page.evaluate
        page.goto((ROOT/'.work/debug.html').as_uri(),wait_until='networkidle')
        page.wait_for_function('window.post?.mode==="home"')
        page.add_style_tag(content='*,*::before,*::after{animation:none!important;transition:none!important}')
        js('post.tick=()=>{};post.startSea()')
        result=[]
        for w,h in SIZES:
            page.set_viewport_size(dict(width=w,height=h))
            js('post.world.resize();post.world.update(0)')
            row=js(CHECK)
            result.append([w,h,row])
            print(w,h,'cap',round(row['minTop']*100,2),'lower',round(row['minGate']*100,2),'violations',row['leaks'],flush=True)
            if row['leaks'] or w in (320,1280,990):
                js('''x=>{const w=post.world,f=x.first;
                    w.coast.choose(f?f.i:x.ship);w.t=f?f.t:x.when;
                    w.coast.yawOffset=f?(f.q<5?0:(f.q-5)*Math.PI/3):x.yaw;
                    w.update(.05)}''',row)
                page.screenshot(path=OUT/(str(w)+'.jpg'),quality=93)
        (OUT/'frame-check.json').write_text(json.dumps(result,indent=1))
        assert not errors,errors
        assert not any(r['leaks'] for _,_,r in result)
        print(len(SIZES)*96,'poses passed.',flush=True)
    finally:b.close()
