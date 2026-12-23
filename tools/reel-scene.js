/* global document, post */
// Run only in a fresh, offline test page. Advance normal game animation and CSS
// animations with the same clock, regardless of the speed of the encoder.
() => {
  const g=post,step=g.tick.bind(g),css=new WeakMap();
  g.tick=()=>{};
  g.audio.unlock=()=>{}; // Silent render. The score is mixed by tools/reel-score.mjs.
  g.o.reduced=false;
  let cursor=-1,lastStage='',local=0,oldKey='',clock=0;
  const scenes=[
    [0,'intro'],[2.5,'delivery'],[7.5,'baker'],
    [10,'rail'],[12.5,'mill'],[15,'fox'],[17.5,'pagoda'],
    [20,'radio'],[25,'port'],[27.5,'race'],[32.5,'metro'],
    [35,'ink'],[37.5,'snow'],[40,'portrait'],[42.5,'ending'],
  ];
  function welcome(city,t=0){
    g.o.scenery=city;g.home();
    g.world.t=t;g.world.update(0);
  }
  function take(city,time,place=1,length=2.5){
    welcome(city,time);
    g.startPhoto(true);
    const q=g.room.tour;
    q.step=place;q.shot();q.span=length;q.tips=0;
  }
  function begin(name){
    switch(name){
      case 'intro':welcome(0,.322);break;
      case 'delivery':g.go(0);break;
      case 'baker':
        if(!g.book.records[0]?.stamp||!g.trip.done)throw Error('The first delivery did not finish');
        welcome(0,2.9);g.visit(0);break;
      case 'rail':take(1,6.06);break;
      case 'mill':take(2,2.17);break;
      case 'fox':take(3,1.09,2);break;
      case 'pagoda':take(4,.41);break;
      case 'radio':
        welcome(5,1.4);g.startJam();
        g.jam.now=()=>local;
        g.jam.action('jd',5);
        g.jam.stop();
        for(let i=0;i<13;i++)g.jam.action('jb',0);
        if(g.jam.song.bpm!==96)throw Error('Mismatched radio tempo');
        g.jam.transport.play(0,96);g.jam.status();break;
      case 'port':
        welcome(2,1.43);g.startSea();g.boats.dock(2);g.boats.action('seaShip','2');break;
      case 'race':g.boats.start();break;
      case 'metro':
        if(g.boats.run.index<2||g.boats.run.bumps)throw Error('Check the sailing clip');
        take(6,2.57);break;
      case 'ink':
        welcome(6);g.setQuality('paper');take(6,6.359);break;
      case 'snow':
        welcome(7);g.setQuality('high');take(7,.682);break;
      case 'portrait':
        welcome(0,.031);
        g.startPhoto();g.room.choose(1);g.room.act('camPose');g.room.act('camFrame');g.room.toggle(true);
        break;
      case 'ending':welcome(6,.22);break;
    }
  }
  function animate(name,dt){
    if(name==='delivery'){
      const n=Math.floor((local-.945)/.625);
      const k=n>=0&&n<4?'TYHJ'[n]:'';
      if(oldKey!==k){
        if(oldKey)g.world.keys.up(oldKey);
        if(k)g.step(k,true);
        oldKey=k;
      }
      if(k&&(local-.945)% .625>.146)g.world.keys.up(k);
    }
    if(name==='race'){
      const q=g.boats,r=q.run;
      const x=r.goal.x-r.x,z=r.goal.z-r.z;
      const a=Math.atan2(x,-z)-r.h;
      const err=Math.atan2(Math.sin(a),Math.cos(a)),turn=err-r.rudder*.174;
      q.held.clear();
      if(Math.abs(err)<1.29)q.held.add('KeyW');
      if(Math.abs(turn)>.11)q.held.add(turn>0?'KeyD':'KeyA');
      if(Math.abs(err)<.113&&r.charge>.134&&Math.hypot(x,z)>4.38)q.held.add('Space');
    }
    g.nextFrame=0;
    g.last=(clock-dt)*1000;
    step(clock*1000);
    for(const a of document.getAnimations()){
      if(!css.has(a)){css.set(a,clock);a.pause();}
      a.currentTime=1000*(clock-css.get(a));
    }
  }
  globalThis.reel=([frame,fps])=>{
    const dt=1/fps;
    for(let f=cursor+1;f<=frame;f++){
      clock=f/fps;
      const [start,id]=scenes.findLast(([at])=>at<=clock);
      local=clock-start;
      if(lastStage!==id){begin(id);lastStage=id;}
      animate(id,dt);
    }
    cursor=frame;
    return {stage:lastStage,t:clock,mode:g.mode,city:g.world.city,
      mail:g.boats?.run?.index,notes:g.jam?.highlighted,style:g.world.flat?'paper':'3D'};
  };
}
