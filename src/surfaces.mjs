import * as T from 'three';

// The fibres stay in the local coordinates of each sewn piece as the bird flies.
// Fade the thread pattern before a single pixel spans a whole stitch.
const shading=`
vec3 eyeDir=normalize(vViewPosition);
vec3 objNormal=normalize(normal);
float facing=clamp(dot(objNormal,eyeDir),0.,1.);
float grazing=1.-facing;
float north=clamp(.49+.52*objNormal.y+.24*objNormal.x,0.,1.);
vec3 reflection=reflect(-eyeDir,objNormal);
float edge=grazing*grazing*(.51+.49*north);
float catchLight=pow(max(0.,dot(reflection,normalize(vec3(-.61,.812,.425)))),14.);
float kicker=pow(max(0.,dot(reflection,normalize(vec3(.85,.519,-.22)))),8.);
vec3 bodyColor=diffuseColor.rgb;
vec3 tint=sqrt(max(vec3(.0001),bodyColor));
vec3 warm=vec3(1.,.927,.751);
vec3 breeze=vec3(.651,.871,1.);
vec3 room=mix(breeze,warm,north);
vec3 lint=tailorPos*vec3(467.,386.,435.);
vec2 nap=vec2(lint.x+lint.z*.728,lint.y+lint.z*.45);
float coverage=1.-smoothstep(2.4,7.,length(fwidth(nap)));
float warp=sin(nap.x+.13*sin(nap.y))*cos(nap.y-nap.x*.584);
float weft=cos(nap.x*1.719+nap.y*.33)*cos(nap.x*.129+nap.y*1.67);
float grain=(warp+.47*weft)*coverage;
`;
const surfaceCodes={
  metal:`
    float lathe=clamp(1.-abs(reflection.y-.392+.069*reflection.x),0.,1.);
    float sheen=pow(lathe,13.)+.364*pow(1.-lathe,3.);
    float lines=sin(tailorPos.y*1436.+tailorPos.x*4.22)*.03*coverage;
    outgoingLight*=(1.+lines);
    outgoingLight+=tint*(.161+.39*sheen+.171*edge+.278*kicker);
    outgoingLight+=room*catchLight*.241;
  `,
  down:`
    outgoingLight=outgoingLight*vec3(.991,.991,.992)+bodyColor*vec3(.061,.066,.055);
    outgoingLight+=room*(.121*edge+.037*catchLight+.044*kicker);
    outgoingLight+=tint*(.12*grazing+.073*(1.-north))*vec3(1.,.916,.826);
    outgoingLight*=1.+.022*grain;
  `,
  uniform:`
    outgoingLight*=vec3(1.018,1.022,1.057)*(1.+grain*.131);
    outgoingLight+=room*(tint*.249+vec3(.061))*edge;
    outgoingLight+=tint*(catchLight*.153+kicker*.176)*room;
    outgoingLight+=bodyColor*.114;
  `,
  leather:`
    outgoingLight+=bodyColor*.091+room*(edge*.104+tint*catchLight*.23);
    outgoingLight*=1.+grain*.074;
  `,
  lacquer:`
    outgoingLight+=tint*.059+room*(catchLight*.247+edge*.094+kicker*.129);
    outgoingLight+=vec3(.076,.16,.195)*pow(max(0.,dot(reflection,normalize(vec3(.23,-.83,.59)))),21.);
  `,
  brass:`
    float band=pow(max(0.,1.-abs(reflection.y-.22-.11*reflection.x)),7.);
    outgoingLight+=bodyColor*(.128+.27*north);
    outgoingLight+=tint*(band*.67+edge*.32+kicker*.44);
    outgoingLight+=warm*catchLight*.52;
  `,
  ceramic:`
    float edgeField=smoothstep(.024,.181,grazing);
    float satin=.015+.032*edgeField;
    outgoingLight+=tint*.046+room*(satin*catchLight+edge*.089+kicker*.069);
    outgoingLight*=1.+.023*grain;
  `,
};
const specs={
  metal:[.379,.491],
  down:[.693,0],uniform:[.808,.005],leather:[.529,.036],lacquer:[.307,.092],brass:[.347,.461],ceramic:[.443,.064],
};
export function surface(name){
  const [roughness,metalness]=specs[name];
  const m=new T.MeshStandardMaterial({vertexColors:true,roughness,metalness});
  m.customProgramCacheKey=()=>name;
  m.onBeforeCompile=shader=>{
    const uv='varying vec3 tailorPos;\n';
    shader.vertexShader=uv+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n tailorPos=position;');
    shader.fragmentShader=uv+shader.fragmentShader.replace('#include <opaque_fragment>',
      '{\n'+shading+'\n'+surfaceCodes[name]+'\n}\n#include <opaque_fragment>');
  };
  return m;
}
export function stock(studio,...names){
  for(const id of names)studio[id]??=studio.own(surface(id));
}
