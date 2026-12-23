// A small photographic set using only the playable scene, camera, lights and articulated cast.
// Each still is rendered afresh in WebGL, including the water and the contact shadows.
()=>{
  const g=globalThis.post;
  g.tick=()=>{};
  g.o.reduced=false;
  const scenes=[
    {time:1.156,hero:['F',1.44,-.49,1,.078],friend:['D',1.277,.616,.092,-.073],
      shot:[-2.081,1.79,.32,.206,.394,3.433],blur:1.158},
    {time:7.559,hero:['U',1.064,-.148,1],friend:['I',1.141,-.911,.02],
      shot:[.461,1.877,-.618,.268,-.263,3.209],blur:.836},
    {time:1.43,hero:['S',1.469,.718,1,-.095],friend:['D',1.253,-.29,.516,.093],
      shot:[-3.558,1.809,.422,.215,.243,3.823],blur:.776},
    {time:4.465,hero:['W',1.382,.973,1],friend:['E',1.221,-.276,.899],
      shot:[-2.501,1.843,-.571,.155,.289,2.773],blur:1.114},
    {time:2.11,hero:['Y',1.287,.263,3,-.095],friend:['U',1.178,-.895,.114,.086],
      shot:[1.669,1.847,-.768,.254,-.538,3.457],blur:.71},
    {time:5.68,hero:['Q',1.084,.88,2,-.078],friend:['W',1.206,-.213,.173,.085],
      shot:[-3.77,1.86,-.704,.187,.482,3.494],blur:.786},
    {time:6.143,hero:['U',1.248,-1.011,1,.116],friend:['Y',1.177,.032,.974,-.104],
      shot:[.36,1.966,-.906,.186,-.401,3.289],blur:.693},
    {time:1.873,hero:['W',1.315,.877,0,-.052],friend:['E',1.213,-.269,.11,.043],
      shot:[-3.515,1.921,-.595,.242,.063,3.191],blur:.83}
  ];
  const place=(w,who,[k,size,,,dx=0,dz=0])=>{
    const at=w.keys.caps[k];
    who.root.position.set(at.x+dx,at.y+.011,at.z+dz);
    who.root.scale.setScalar(size);
  };
  globalThis.plate=([city,width,height,over={}])=>{
    const params={...scenes[city],...over};
    const {time,hero,friend,shot,blur}=params;
    const w=g.world;
    g.o.scenery=city;g.home();
    const wip={...g.trip.b,walls:''};
    if(city===5)w.setStage(wip,g.trip.s,'jam');
    w.setStage(wip,g.trip.s,'home');
    w.renderer.setPixelRatio(1);
    w.renderer.setSize(width,height,false);
    w.camera.aspect=w.aspect=width/height;
    w.lens.resize(true);
    w.mode='photo';
    w.photoFx={index:1,free:true,pose:hero[3],glass:0};
    const [x,y,z,pitch,yaw,extent]=shot;
    w.orbit={x,y,z,pitch,yaw,extent,zoom:1,span:0};
    w.t=time;
    w.update(0);
    const bird=w.courier,guest=w.island.resident;
    place(w,guest,friend);
    place(w,bird,hero);
    guest.tick(time+.553,{enter:1,pulse:friend[3]},false);
    guest.root.rotation.y=friend[2];
    guest.head.rotation.set(-pitch*.649-.036,.078*Math.cos(time),.127*Math.sin(time));
    for(const eye of guest.eyes)eye.scale.y=1;
    bird.face=hero[2];
    bird.lookX=yaw*.23;bird.lookY=.328-pitch*.79;
    bird.pose(time,0,{face:hero[2],menu:1,portrait:{pose:hero[3]}});
    for(const [i,eye] of bird.eyes.entries())eye.scale.y=hero[3]===3&&i===0?.061:1;
    if(city===5) {
      w.island.landmarks.spectrum=Array.from({length:20},(_,j)=>.138+.814*Math.abs(Math.cos(j*.569)*Math.sin(j*.896+2.357)));
      w.island.landmarks.tick(time,w.camera,true);
      for(const [i,base]of [hero,friend,hero,friend].entries()){
        const at=w.keys.caps[base[0]];
        w.notes.give({...at,r:i,x:at.x+[-.493,.729,.242,.198][i],y:at.y+[.29,.287,.18,.335][i]});
        w.notes.items.at(-1).age=[.37,.243,.525,.516][i];
      }
      w.notes.update(0);
    }
    const focus=bird.root.position.clone().lerp(guest.root.position,.494);
    focus.y+=.68;focus.z+=.187;
    const d=-focus.applyMatrix4(w.camera.matrixWorldInverse).z;
    w.env.mirror?.capture(w.renderer,w.camera);
    w.lens.present(w.scene,w.camera,d,blur,.239,w.palette.night,params.scale||1.418);
    const data=w.canvas.toDataURL('image/jpeg',.968);
    w.photoFx=null;
    if(w.canvas.width!==width||w.canvas.height!==height||data.length<20000||w.renderer.getContext().isContextLost())throw Error('Render unavailable');
    return data.slice(data.indexOf(',')+1);
  };
}
