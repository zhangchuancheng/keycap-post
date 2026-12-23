import * as T from 'three';

// Depth-aware shading for the miniature set. Keep type and all play cues in focus.
// The radius of each occlusion sample is specified in world units (one key pitch = 1).
const vertexShader=`
varying vec2 tex;
void main() {
  tex = uv;
  gl_Position = vec4(position.xy, 0.0, 1.0);
}`;
const depthFunctions=`
varying vec2 tex;
uniform sampler2D frame;
uniform sampler2D zMap;
uniform vec2 pitchPx, range;
uniform float distanceToFocus, magnification, depthBlur, nearBlur, aoAmount, night, falloffScale;
float linearDepth(vec2 xy) {
  float z=texture2D(zMap,xy).x;
  return range.x * range.y / max(.0001, range.y + (range.x-range.y)*z);
}
float dither(vec2 p) {
  return fract(52.982*fract(dot(p,vec2(.06711056,.00583715))));
}
`;
const contactShader=depthFunctions+`
float rise(float delta,float r) {
  return (delta*inversesqrt(delta*delta+r*r))*(1.0-smoothstep(.182,.53,abs(delta)));
}
float opposite(vec2 offset,float d,float radius){
  float a=linearDepth(tex+offset), b=linearDepth(tex-offset);
  return max(0.,rise(d-a,radius)+rise(d-b,radius)-.043);
}
void main() {
  float z=linearDepth(tex);
  vec2 pixel=pitchPx*magnification/max(1.9,z);
  float occ=0.;
  if(z<distanceToFocus+8.0) {
    float rot=3.1415926*dither(gl_FragCoord.xy);
    vec2 dir=vec2(cos(rot),sin(rot));
    float shift=dither(gl_FragCoord.yx+2.);
    for(int i=0;i<9;i++) {
      float r=.018+.175*pow((float(i)+shift)/9.,1.34);
      occ+=opposite(dir*r*pixel,z,r);
      dir=mat2(.397296,.917691,-.917691,.397296)*dir;
    }
    occ=clamp(occ*.11,0.,.72);
  }
  vec3 tint=texture2D(frame,tex).rgb;
  float peak=max(tint.r,max(tint.g,tint.b));
  float sat=peak-min(tint.r,min(tint.g,tint.b));
  vec3 bright=tint*smoothstep(.77,1.,peak)*smoothstep(.29,.53,sat);
  gl_FragColor=vec4(bright,occ);
}
`;
const fragmentShader=depthFunctions+`
uniform sampler2D lights;
uniform vec2 halfPx;
vec4 smoothContacts(float d) {
  float ao=0.,norm=0.;
  vec3 glow=vec3(.0);
  for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++) {
    vec2 sampleAt=tex+vec2(float(i),float(j))*halfPx;
    float diff=abs(linearDepth(sampleAt)-d);
    float weight=exp(-diff*17.0)*(i==0?1.5:1.)*(j==0?1.5:1.);
    vec4 pixel=texture2D(lights,sampleAt);
    ao+=pixel.a*weight;norm+=weight;
    glow+=texture2D(lights,tex+vec2(float(i),float(j))*halfPx*2.45).rgb;
  }
  return vec4(glow*(.004+.016*night),ao/max(.01,norm));
}
// Each point on the aperture covers an area, especially in high resolution prints.
// Pre-filter that area and reject samples of the subject when gathering the background.
vec3 blurCircle(float radius, float depth) {
  float level=max(0.,log2(radius*.363));
  float behind=smoothstep(.17,1.36,depth-distanceToFocus);
  vec3 accum=textureLod(frame,tex,level).rgb;
  float w=1.;
  float rot=.375*(dither(gl_FragCoord.xy)-.5);
  vec2 dir=vec2(cos(rot),sin(rot));
  for(int i=0;i<17;i++){
    dir=mat2(-.73737,.67549,-.67549,-.73737)*dir;
    vec2 uv=tex+dir*sqrt((float(i)+1.)/17.5)*pitchPx*radius;
    float c=linearDepth(uv);
    float f=mix(1.,smoothstep(.09,.79,c-distanceToFocus),behind);
    accum+=textureLod(frame,uv,level).rgb*f;
    w+=f;
  }
  return accum/w;
}
void main(){
  vec3 base=texture2D(frame,tex).rgb;
  float depth=linearDepth(tex);
  float diff=depth-distanceToFocus;
  float closeUp=1.-smoothstep(3.63,8.64,distanceToFocus);
  float defocus=pow(smoothstep(mix(.68,.261,closeUp),mix(7.92,1.656,closeUp),abs(diff)*falloffScale),.68)*depthBlur;
  defocus*=mix(nearBlur,1.,step(0.,diff));
  float radius=(.0113/pitchPx.y)*defocus;
  if(radius>.5)base=blurCircle(radius,depth);

  vec4 contacts=smoothContacts(depth);
  float occ=contacts.a*aoAmount*(1.0-smoothstep(.09,.64,defocus));
  base*=vec3(1.0)-vec3(1.,.95,.78)*occ;
  base+=contacts.rgb*(1.-.893*smoothstep(.19,.822,defocus));
  float lum=dot(base,vec3(.24,.69,.07));
  base=mix(vec3(lum),base,1.044);
  base*=vec3(1.02,1.012,1.0);
  base+=vec3(.002,.0027,.0055)*(1.-smoothstep(0.,.33,lum));
  vec2 centered=tex*2.-1.;
  float falloff=smoothstep(.61,1.62,length(centered));
  base*=1.-(.112+.047*night)*falloff;
  gl_FragColor=vec4(max(vec3(0.),base),1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

export class Lens {
  constructor(renderer) {
    this.renderer=renderer;
    this.enabled=false;
    this.highSupported=renderer.capabilities.maxSamples>=2;
    this.quadScene=new T.Scene();
    this.cam=new T.OrthographicCamera(-1,1,1,-1,0,1);
    this.u={
      frame:{value:null},zMap:{value:null},pitchPx:{value:new T.Vector2()},range:{value:new T.Vector2()},
      magnification:{value:0},distanceToFocus:{value:0},depthBlur:{value:0},nearBlur:{value:.24},
      falloffScale:{value:1},
      lights:{value:null},halfPx:{value:new T.Vector2()},aoAmount:{value:.639},night:{value:0},
    };
    this.contact=new T.ShaderMaterial({vertexShader,fragmentShader:contactShader,uniforms:this.u,depthTest:false,depthWrite:false});
    this.pass=new T.ShaderMaterial({vertexShader,fragmentShader,uniforms:this.u,depthTest:false,depthWrite:false});
    this.plane=new T.PlaneGeometry(2,2);
    const screen=new T.Mesh(this.plane,this.pass);
    screen.frustumCulled=false;
    this.screen=screen;
    this.quadScene.add(screen);
  }
  resize(active) {
    this.enabled=active&&this.highSupported;
    if (!this.enabled) {
      this.target?.dispose();
      this.contactMap?.dispose();
      this.contactMap=null;
      this.target=null;
      return;
    }
    const {x:w,y:h}=this.renderer.getDrawingBufferSize(new T.Vector2());
    if (!this.target) {
      this.target = new T.WebGLRenderTarget(w,h,{
        samples:Math.min(4,this.renderer.capabilities.maxSamples),depthBuffer:true,
        minFilter:T.LinearMipmapLinearFilter,generateMipmaps:true,
        depthTexture:new T.DepthTexture(w,h,T.UnsignedIntType),
      });
    } else this.target.setSize(w,h);
    const cw=Math.ceil(w*.52),ch=Math.ceil(h*.52);
    if(!this.contactMap)this.contactMap=new T.WebGLRenderTarget(cw,ch,{depthBuffer:false});
    else this.contactMap.setSize(cw,ch);
    this.u.halfPx.value.set(1/cw,1/ch);
    this.u.lights.value=this.contactMap.texture;
    this.u.frame.value=this.target.texture;
    this.u.zMap.value=this.target.depthTexture;
    this.u.pitchPx.value.set(1/w,1/h);
  }
  present(scene,camera,focus,blur,near,night,scale=1) {
    const r=this.renderer;
    if (!this.enabled||!this.target) return r.render(scene,camera);
    this.u.range.value.set(camera.near,camera.far);
    this.u.distanceToFocus.value=focus;
    this.u.magnification.value=.5*camera.projectionMatrix.elements[5]*this.target.height;
    this.u.depthBlur.value=blur;
    this.u.falloffScale.value=scale;
    this.u.nearBlur.value=near;
    this.u.night.value=Number(night);
    r.setRenderTarget(this.target);
    r.render(scene,camera);
    this.screen.material=this.contact;
    r.setRenderTarget(this.contactMap);
    r.render(this.quadScene,this.cam);
    this.screen.material=this.pass;
    r.setRenderTarget(null);
    r.render(this.quadScene,this.cam);
  }
  dispose(){
    this.target?.dispose();
    this.contactMap?.dispose();this.contact.dispose();this.pass.dispose();this.plane.dispose();
  }
}
