import { Landmarks, localGarden } from './landmarks.mjs';
import { group, HALF, keyGeometry } from './kit.mjs';
import { orchard, hedge, parcel, lamp, envelope, tinyBlock, sortingOffice } from './architecture.mjs';

import { caseMould } from './hardware.mjs';
import { screenPrint } from './silk.mjs';
import { Resident } from './figurines.mjs';

function stabilizers(studio,root,p) {
  const coat=studio.shape(root).coat('ceramic');
  const fixed=(x,z,y,w,d,c) => coat.geo(keyGeometry(w,d),c,x,y,z);
  fixed(-5.73,-1.5,1.27,.95,1,p.accent);
  fixed(-5.51,-.5,1.181,1.47,1,p.rim);
  fixed(-5.369,.5,1.092,1.73,1,p.digit);
  fixed(-5.12,1.5,1.003,2.23,1,p.rim);
  fixed(5.495,-1.5,1.27,1.485,1,p.digit);
  fixed(5.746,-.5,1.181,.989,1,p.garden);
  fixed(5.354,.5,1.092,1.69,1,p.accent);
  fixed(4.569,1.5,1.003,3.11,1,p.rim);
  fixed(-5.449,2.497,.919,1.461,1,p.digit);
  fixed(-4.091,2.497,.919,1.25,1,p.garden);
  fixed(3.012,2.497,.919,1.159,1,p.digit);
  fixed(4.287,2.497,.919,1.311,1,p.garden);
  fixed(5.58,2.497,.919,1.217,1,p.digit);
  // A raised return arrow on the red key.
  const arrow=coat.at(5.357,1.104,.504);
  const c='#fff6dd';
  arrow.box(c,.281,.01,-.083,.091,.024,.32);
  arrow.box(c,-.004,.01,.033,.644,.024,.085);
  for(const side of [-1,1]) arrow.box(c,-.24,.01,.033+side*.082,.289,.023,.091,0,-side*.77);
  const row=coat.at(-5.522,1.195,-.504);
  for(const side of [-1,1]) {
    row.box(p.dark,0,.01,.103*side,.547,.024,.04);
    row.box(p.dark,-side*.246,.01,.103*side,.053,.024,.164);
    row.box(p.dark,side*.197,.01,.057*side,.167,.024,.052,0,-.55);
  }
  coat.seal();
  const space=studio.shape(root,-.512,.919,2.499).coat('ceramic');
  space.geo(keyGeometry(5.81,1),p.accent,0,0,0);
  space.coat('brass').round(p.i===7?'#c5efff':'#ffdc85',0,-.18,.471,3.943,.026,.014,.264);
  const bar=space.seal();
  screenPrint(studio,bar,p);
  return bar;
}

export class Island {
  constructor(studio,root,p) {
    this.studio=studio;this.p=p;
    this.root=group(root);
    const land=studio.shape(this.root);
    caseMould(land,p);
    land.seal();
    this.space=stabilizers(studio,this.root,p);
    this.landmarks=new Landmarks(studio,this.root,p);
    const accents=studio.shape(this.root);
    sortingOffice(accents,p,4.812,1.003,1.829,.906,-.083);
    lamp(accents,p,3.42,1.018,1.49,.882);
    hedge(accents,p,3.755,1.023,1.732,.65);
    orchard(accents,p,5.834,1.009,1.648,.86,p.i===0?'palm':'pine');
    hedge(accents,p,5.748,.938,2.526,.902);
    parcel(accents,3.048,.93,2.506,.397,-.186);
    parcel(accents,3.455,.93,2.482,.288,.108,'#ffd364');
    orchard(accents,p,-5.82,1.032,1.317,.94,p.i===0?'palm':'pine');
    orchard(accents,p,-5.055,1.024,1.589,.846,'crown');
    hedge(accents,p,-5.649,1.029,1.648,.83);
    hedge(accents,p,-4.597,1.04,1.293,.872);
    lamp(accents,p,-4.228,.94,2.499,.933);
    hedge(accents,p,-3.845,.934,2.463,.721);
    parcel(accents,-5.822,.928,2.462,.279,.2);
    parcel(accents,-5.812,1.163,2.45,.208,.057,'#f4844d');
    const bs=accents.at(-5.73,1.296,-1.5,-HALF);
    envelope(bs,0,0,0,.571,p.white,p.accent);
    const cp=accents.at(-5.433,1.117,.465);
    cp.box(p.dark,0,0,.076,.18,.019,.294);
    for (const side of [-1,1]) cp.box(p.dark,side*.127,.001,-.077,.414,.024,.127,0,-side*.701);
    cp.box(p.dark,0,0,.294,.505,.022,.056);
    accents.seal();
    this.resident=new Resident(studio,this.root,p.i);
    this.wallModels=new Map();
  }
  dress(keys,b,editing=false) {
    for(const model of this.wallModels.values()) model.visible=false;
    for(const k of b.walls) {
      if(!this.wallModels.has(k)){
        const g=this.studio.shape(keys.caps[k].top);
        if(!localGarden(g,this.p,k)) tinyBlock(g,this.p,k,b.c);
        this.wallModels.set(k,g.seal());
      }
      const model=this.wallModels.get(k);
      model.visible=true;
      model.position.set(editing?.114:0,0,editing?-.097:0);
      model.scale.setScalar(editing?.637:1);
    }
  }
  hideProps() { for (const m of this.wallModels.values()) m.visible=false; }
}
