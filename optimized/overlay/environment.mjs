import * as T from 'three';
import { HALF, group, color } from './kit.mjs';
import { atmosphere, horizon, skyFragment } from './horizon.mjs';
import { TidalMirror } from './reflection.mjs';
import { Seabirds } from './flight.mjs';

const common = {
  ink:'#143966', steel:'#284364', gold:'#ffb434', white:'#fff9e8', timber:'#b57545',
  sky:'#259feb',horizon:'#d6f9fc', sea:'#168ac9', reef:'#63efde', foam:'#fcffef', cloud:'#fffdf2',
  shell:'#47b8d0', rim:'#f5f3e7', socket:'#1a4566', garden:'#3ba8b6', inactive:'#465475',
  face:'#fff6e2',roof:'#f95b43', accent:'#ef4331', dark:'#205584',
  leaf:'#48c17e',tree:'#228983', keys:'#fdf9ef',digit:'#b8e8ee', type:'#1c4067',
  sun:'#fff2d7',base:'#e1f2ff',fill:'#8eabd0',ambient:1.85,brightness:2.11, night:false, width:13.38, depth:6.76,
};
export const PALETTES=[
  {},
  {
    sky:'#94b2ae',horizon:'#ffedcf',sea:'#4894b6',reef:'#8bdece',foam:'#fffee0',cloud:'#fff5ea',
    shell:'#ed91b0',rim:'#ffdcdf',socket:'#814467',garden:'#ed97ad',inactive:'#8f6382',face:'#fff0d6',
    roof:'#da506c',accent:'#e95d84',dark:'#882e56',leaf:'#ff9aba',tree:'#dc5881',keys:'#fff8f1',digit:'#ffd4df',
    type:'#673553',sun:'#ffeacd',base:'#ffeef2',fill:'#c1a5bc',
  },
  {
    sky:'#ff8261',horizon:'#ffdf9e',sea:'#d6694b',reef:'#ffbb58',foam:'#fff2bd',cloud:'#ffe4ba',
    shell:'#db582b',rim:'#ffad4d',socket:'#78382b',garden:'#f18a39',inactive:'#8e4d45',face:'#fff1c4',
    roof:'#d83122',accent:'#ce3b25',dark:'#742825',leaf:'#95b552',tree:'#617e38',keys:'#fff5e1',digit:'#ffd68a',
    type:'#643124',sun:'#ffdeb1',base:'#fff4e2',fill:'#ca939b',width:12.78,depth:6.51,
  },
  {
    sky:'#201952',horizon:'#7b69bd',sea:'#24194e',reef:'#4c429c',foam:'#9decd1',cloud:'#a199eb',
    shell:'#6646b0',rim:'#9be855',socket:'#171938',garden:'#483884',inactive:'#433563',face:'#ede5fb',
    roof:'#604ac4',accent:'#a1e83e',dark:'#261856',leaf:'#82e859',tree:'#238b89',keys:'#e3dafc',digit:'#baa5e8',
    type:'#39215b',sun:'#d6e4ff',base:'#e5dfff',fill:'#765ba4',ambient:1.8,brightness:1.9,night:true,
  },
  {
    sky:'#6ccfea',horizon:'#e9ffed',sea:'#0a7788',reef:'#70e4b3',foam:'#eaffe4',cloud:'#f9fff2',
    shell:'#0c8f8b',rim:'#ecdb90',socket:'#0a4150',garden:'#329998',inactive:'#425f70',face:'#f5ecd2',
    roof:'#037783',accent:'#f39039',dark:'#183948',leaf:'#81cc5f',tree:'#168962',keys:'#f7f5e4',digit:'#99e1cf',
    type:'#134651',sun:'#fff0bf',base:'#d3f5ff',fill:'#7dacac',
  },
  {
    sky:'#494969',horizon:'#efaf83',sea:'#403453',reef:'#be7960',foam:'#ffc693',cloud:'#f9ceb0',
    shell:'#3f4650',rim:'#fd473c',socket:'#181f32',garden:'#555161',inactive:'#483049',face:'#f2e8d6',
    roof:'#9e2b38',accent:'#ed3b24',dark:'#232338',leaf:'#e79845',tree:'#aa393b',keys:'#efe9ec',digit:'#ffbaa1',
    type:'#461e36',sun:'#ffe0be',base:'#f4e4eb',fill:'#946b81',ambient:2.22,brightness:1.97,
  },
  {
    sky:'#0c1c49',horizon:'#5178b2',sea:'#091738',reef:'#104c77',foam:'#80dcff',cloud:'#8196de',
    shell:'#162841',rim:'#45b7eb',socket:'#0e1330',garden:'#284367',inactive:'#323453',face:'#c7e4f5',
    roof:'#216892',accent:'#ff684f',dark:'#132337',leaf:'#4a9caf',tree:'#3a6a80',keys:'#d1e7ff',digit:'#97c1e4',
    type:'#0a3153',sun:'#c7e6ff',base:'#c7ebff',fill:'#7773b0',ambient:2.0,brightness:1.92,night:true,width:14.55,
  },
  {
    sky:'#4889bf',horizon:'#d9f6ff',sea:'#235788',reef:'#84d9ec',foam:'#f8ffff',cloud:'#edfaff',
    shell:'#a5bcd2',rim:'#f1ffff',socket:'#294361',garden:'#88b3ce',inactive:'#5b6682',face:'#f9fcfe',
    roof:'#59759b',accent:'#e77c3e',dark:'#24395a',leaf:'#a9cede',tree:'#4a91a8',keys:'#f5f9fb',digit:'#cddfee',
    type:'#283d5a',sun:'#fff2d8',base:'#e0f3ff',fill:'#a5b1d4',width:12.85,depth:6.44,
  },
].map((fields,i)=>({...common,...fields,i}));

const waterVertex=`
varying vec3 vPos;
void main(){
  vPos = (modelMatrix * vec4(position,1.0)).xyz;
  gl_Position = projectionMatrix * viewMatrix * vec4(vPos,1.0);
}
`;
const tideVertex=`
varying vec3 vPos;
uniform float uTime;
uniform vec2 size;
void main() {
  vec3 pos=(modelMatrix*vec4(position,1.)).xyz;
  float st=uTime;
  float outside=length(max(vec2(0.),abs(pos.xz)-size));
  float off=sin(dot(pos.xz,vec2(.96,1.33))-1.62*st)*.013
      +sin(dot(pos.xz,vec2(-2.44,1.133))+.997*st)*.009
      +sin(dot(pos.xz,vec2(.163,3.262))-1.283*st)*.005;
  pos.y+=off*smoothstep(.66,2.44,outside);
  vPos=pos;
  gl_Position=projectionMatrix*viewMatrix*vec4(vPos,1.);
}`;

function waveMesh(quality) {
  // Concentrate the tessellation on the playable coast and leave the horizon sparse.
  const n=quality==='low'?46:quality==='normal'?80:134;
  const mesh=new T.PlaneGeometry(2,2,n,n);
  const pos=mesh.attributes.position;
  const deform=a=>19.5*a+87.5*a**5;
  for(let i=0;i<pos.count;i++)pos.setXY(i,deform(pos.getX(i)),deform(pos.getY(i)));
  return mesh;
}
const waterFragment=atmosphere+`
uniform float uTime;
uniform vec3 deep, reef, dfoam, haze;
uniform vec2 size;
uniform float dark, racing, eye, desk, festival;
uniform sampler2D mirrorTex;
uniform mat4 mirrorView;
uniform vec3 solar, sunTint, skyTop;
uniform float amber;
varying vec3 vPos;
float hash(vec2 p) {
  vec3 p3=fract(vec3(p.xyx)*vec3(.1031,.11369,.13787));
  p3+=dot(p3,p3.yzx+19.19);
  return fract((p3.x+p3.y)*p3.z);
}
float noise(vec2 p) {
  vec2 a=floor(p), b=fract(p);
  b=b*b*(3.0-2.0*b);
  return mix(mix(hash(a),hash(a+vec2(1,0)),b.x),mix(hash(a+vec2(0,1)),hash(a+1.0),b.x),b.y);
}
float sdBoard(vec2 p) {
  vec2 q=abs(p)-size+.6;
  return length(max(q,0.0))+min(max(q.x,q.y),0.0)-.6;
}
float lacing(vec2 p, float t){
  vec2 q=p*1.473;
  q+=.321*vec2(sin(p.y*2.33+t*.34)+sin(p.x*1.81-p.y-.41*t),
                cos(p.x*2.16+t*.52)+sin(p.y*1.083+t*.39));
  vec2 g=floor(q),u=fract(q);
  float a=10.,b=10.;
  for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++){
    vec2 off=vec2(float(i),float(j));
    float h=hash(g+off)*31.4;
    vec2 d=off+.5-u+.325*vec2(sin(h+.428*t),cos(h*1.863+.525*t));
    float square=dot(d,d);
    b=min(b,max(a,square));
    a=min(a,square);
  }
  float area=sqrt(b)-sqrt(a);
  return (1.-smoothstep(.016,.115,area))*.58+(1.-smoothstep(.025,.306,area))*.42;
}
void main(){
  float time=uTime;
  vec2 p=vPos.xz;
  float dist=length(cameraPosition-vPos);
  float shore=sdBoard(p);
  vec2 pad=max(vec2(0.),abs(p-vec2(.65,0.))-vec2(8.73,4.24));
  float seam=length(pad);
  if(desk>.5&&seam>.69) discard;
  float shoal=noise(p*.34+time*.022)+noise(p*.67+vec2(.05*time,1.0))*.36;
  float depth=clamp(1.029-mix(.113,.054,racing)*shore+.648*(shoal-.69),0.0,1.0);
  float swell=noise(p*vec2(1.3,2.8)+vec2(.108*time,-.105*time));
  vec3 sea=mix(deep,reef,depth*.83);
  sea*=.91+.22*swell;
  float wide=sin(dot(p,vec2(.96,1.33))-1.62*time);
  float crosswave=sin(dot(p,vec2(-2.44,1.133))+.997*time);
  float lens=sin(1.45*p.x+.44*time)*.11+sin(p.y*2.36-.63*time)*.058;
  vec2 forward=normalize(vec2(.947,.327));
  vec2 bent=vec2(dot(p,forward),dot(p,vec2(-forward.y,forward.x)));
  vec2 rip=bent*vec2(1.95,4.52)+vec2(lens+.08*crosswave,-.41*time+.19*wide);
  float n=noise(rip)+.25*noise(rip*2.86+vec2(-time*.13,time*.38));
  float spread=length(fwidth(rip));
  float farFade=1.-smoothstep(.42,1.43,spread);
  float glitter=smoothstep(.966,1.087,n)*(.133+.372*swell)*farFade;
  vec3 gaze=normalize(vPos-cameraPosition);
  vec3 norm=normalize(vec3(.091*wide+.166*(n-.66),1.,.091*crosswave+.227*(swell-.46)));
  vec3 reflected=reflect(gaze,norm);
  float facing=clamp(dot(reflected,solar),0.,1.);
  float sun=pow(facing,95.)*.29+pow(facing,494.)*.101;
  sea+=sunTint*sun*(.29+.71*farFade)*(1.-dark*.52);
  float fresnel=pow(max(0.,1.-abs(dot(norm,gaze))),4.);
  sea=mix(sea,haze,.25*fresnel);
  float coastNoise=noise(p*4.351+vec2(.368,.32)*time);
  float scallop=shore-.134+.236*(swell-.5)+.131*(coastNoise-.5)+.097*sin(time*1.57+p.x*1.74+p.y*.613);
  float filigree=.109*smoothstep(.106,.879,depth)*(1.-dark*.82)*farFade;
  if(filigree>.002){
    float lace=lacing(p+norm.xz*.493+.079*vec2(n-1.,coastNoise),time);
    sea+=vec3(.688,1.,.857)*filigree*lace*(.253+1.076*swell);
  }
  float foam=.857*(1.-smoothstep(.061,.214,scallop))*(.29+.71*coastNoise);
  float wash=scallop-.28-.076*sin(p.y*3.77-.76*time)-.053*sin(p.x*2.57+time*.58);
  foam+=.736*(1.-smoothstep(.011,.076,abs(wash)))*smoothstep(.25,.59,swell+.14*coastNoise);
  foam+=.43*(1.-smoothstep(.012,.051,abs(wash-.164)))*smoothstep(.47,.83,n);
  float band=smoothstep(.043,.175,shore+.021*swell);
  sea*=mix(.356,1.0,smoothstep(.067,1.423,shore));
  sea+=reef*vec3(.042,.081,.086)*smoothstep(.708,.96,swell);
  #ifdef TIDAL_MIRROR
  if(desk<.5){
    vec4 clip=mirrorView*vec4(p.x,0.,p.y,1.);
    vec2 uv=clip.xy*(.5/clip.w)+.5;
    float field=smoothstep(.0,.027,min(min(uv.x,uv.y),min(1.-uv.x,1.-uv.y)));
    float perspective=clamp(10./dist,.289,1.1);
    vec2 warp=vec2(.071*norm.x+.024*(swell-.5),.182*norm.z+.061*(n-.56))*perspective*(.63+.64*farFade);
    vec4 image=texture2D(mirrorTex,uv+warp);
    vec4 p2=texture2D(mirrorTex,uv+warp*1.21+vec2(.0024,.0021));
    vec4 p3=texture2D(mirrorTex,uv+warp*.77-vec2(.0018,.0027));
    image=(image*2.+p2+p3)*.25;
    float strength=(.272+.466*pow(max(0.,1.-abs(gaze.y)),2.)+.139*dark)*field;
    sea=sea*(1.-image.a*strength)+image.rgb*strength*vec3(.732,.871,.942);
  }
  #endif
  if(racing>.5){
    float crest=abs(length(p)-25.78+.16*sin(p.y*.45+time*.72)+.045*swell);
    float coast=1.0-smoothstep(.037,.16,crest);
    sea=mix(sea,dfoam,.64*coast);
    sea+=reef*.125*noise(p*vec2(.18,.26)+time*.014);
  }
  sea=mix(sea,dfoam,clamp((glitter+band*foam)*(.82-.36*dark),0.0,1.0));
  if(festival>.5&&racing<.5&&desk<.5){
    // Scatter the lamps' warm light in the troughs of nearby waves.
    vec2 q=p+norm.xz*.63;
    vec2 bank=vec2(abs(q.x)-5.05,(q.y-3.23)*.614);
    vec2 side=vec2((abs(q.x)-8.61)*1.44,(q.y+1.56)*.639);
    float pool=exp(-1.48*dot(bank,bank))+.61*exp(-.79*dot(side,side));
    float glints=smoothstep(.764,1.08,n)*(.28+swell*1.22);
    sea+=vec3(.99,.38,.056)*pool*(.059+glints*.83)*farFade;
  }
  float glow=pow(max(0.0,1.0-abs(.86*p.x+.19*p.y+5.8-lens*6.0)*.138),3.0);
  sea+=dfoam*glow*max(.0,n-.5)*.275*farFade;
  float air=smoothstep(17.0,57.0,max(.0,dist-max(.0,eye-16.0)))*.78;
  if(desk>.5){
    sea*=vec3(.84,.884,.89)*(1.-smoothstep(.54,.7,seam)*.41);
    sea=mix(sea,vec3(1.,.811,.428),(1.-smoothstep(.007,.023,abs(seam-.51)))*.74);
    sea+=vec3(.18,.061,.022)*smoothstep(.12,.81,n)*clamp(.71-p.x*.056-p.y*.053,0.,1.);
    air=0.;
  }
  vec3 water=mix(sea,haze,air);
  float oceanEdge=max(abs(p.x),abs(p.y));
  if(oceanEdge>44.0&&desk<.5) {
    vec3 mist=skyLight(gaze,skyTop,haze,sunTint,solar,dark,amber);
    water=mix(water,mist,smoothstep(44.,97.,oceanEdge));
  }
  gl_FragColor=vec4(water,1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`;

export class Lagoon {
  constructor(studio, scene, palette, quality='high') {
    const p=palette;
    this.studio=studio; this.p=p; this.scene=scene;
    scene.background=color(p.sky);
    scene.fog = new T.Fog(p.horizon,19,54);
    const hemi = new T.HemisphereLight(p.base,p.fill,p.ambient);
    this.sun = new T.DirectionalLight(p.sun,p.brightness);
    this.sun.position.set(-7.8,10.55,5.2);
    this.sun.castShadow=true;
    Object.assign(this.sun.shadow.camera,{left:-9.8, right:9.8, top:8.7, bottom:-8.7, near:.8, far:34});
    this.sun.shadow.mapSize.setScalar(quality==='high'?2048:1024);
    this.sun.shadow.bias=-.00031;
    this.sun.shadow.normalBias=.014;
    this.sun.shadow.radius=3.5;
    this.sun.shadow.intensity=.846;
    studio.own(this.sun);
    const rim = new T.DirectionalLight(p.lanterns?'#ffbd80':p.night?'#c1eaff':'#ffefcf',p.lanterns?.843:p.night?.68:.678);
    rim.position.set(3,5,-7);
    scene.add(hemi,this.sun,rim);

    this.time={value:0};
    const warm=!p.lanterns&&(p.i===2||p.i===5);
    const solar=new T.Vector3(-.757,warm?.033:p.night?.048:.186,-.652).normalize();
    const sky=studio.own(new T.ShaderMaterial({
      uniforms:{up:{value:color(p.sky)},low:{value:color(p.horizon)},time:this.time,night:{value:+p.night},
        solar:{value:solar},sunTint:{value:color(p.night?'#e2fbff':p.sun)},amber:{value:warm?1:0}},
      side:T.BackSide,depthWrite:false,vertexShader:waterVertex,fragmentShader:skyFragment,
    }));
    this.dome=new T.Mesh(studio.own(new T.SphereGeometry(110,32,18)),sky);
    this.dome.renderOrder=-5;
    scene.add(this.dome);
    const water=studio.own(new T.ShaderMaterial({
      defines:quality==='high'?{TIDAL_MIRROR:1}:{},
      vertexShader:tideVertex,fragmentShader:waterFragment,
      uniforms:{uTime:this.time,festival:{value:p.lanterns?1:0},desk:{value:0},racing:{value:0},eye:{value:0},deep:{value:color(p.sea)},reef:{value:color(p.reef)},dfoam:{value:color(p.foam)},
        mirrorTex:{value:null},mirrorView:{value:new T.Matrix4()},
        haze:{value:color(p.horizon)},solar:{value:solar},sunTint:sky.uniforms.sunTint,
        skyTop:sky.uniforms.up,amber:sky.uniforms.amber,
        size:{value:new T.Vector2(p.width*.5-.14,p.depth*.5-.12)},dark:{value:+p.night}},
    }));
    this.surface=new T.Mesh(studio.own(waveMesh(quality)),water);
    this.surface.rotation.x=-HALF;
    if(quality==='high')this.mirror=new TidalMirror(studio,this);
    scene.add(this.surface);
    this.back=group(scene);
    this.buildHorizon();
    this.flock=new Seabirds(studio,this.back,p);
  }
  buildHorizon() {
    const {clouds,hills}=horizon(this.studio,this.back,this.p);
    this.clouds=clouds;this.hills=hills;
  }
  update(t,camera) {
    this.time.value=t;
    this.surface.material.uniforms.eye.value=camera.position.y;
    this.dome.position.copy(camera.position);
    // A portrait camera backs out beyond the home islands. Keep distant clouds
    // and the horizon on the outside of that orbit, never in the foreground.
    const radius=Math.hypot(camera.position.x,camera.position.z);
    const background=this.surface.material.uniforms.racing.value?1:Math.max(1,(radius+5.6)/19.2);
    this.clouds.scale.set(background,1,background);
    this.hills.scale.set(background,1,background);
    this.clouds.rotation.y=t*.0034;
    if(this.back.visible)this.flock.update(t,camera);
  }
}
