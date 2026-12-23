import * as T from 'three';

// A mirrored view restricted to real objects. Sky colour and wave scattering
// are applied later in the water shader, using the reflected alpha as coverage.
const invertY=new T.Matrix4().makeScale(1,-1,1);
const invertX=new T.Matrix4().makeScale(-1,1,1);
export class TidalMirror {
  constructor(studio,env){
    this.env=env;
    this.target=studio.own(new T.WebGLRenderTarget(512,320,{depthBuffer:true}));
    this.cam=new T.PerspectiveCamera();
    this.cam.matrixAutoUpdate=false;
    this.tint=new T.Color();
    this.dim=new T.Vector2();
    const u=env.surface.material.uniforms;
    u.mirrorTex.value=this.target.texture;
    this.projector=u.mirrorView.value;
  }
  capture(renderer,camera){
    const e=this.env,scene=e.scene;
    const {target,cam}=this;
    const dims=renderer.getDrawingBufferSize(this.dim);
    const factor=Math.min(.573,864/dims.x,674/dims.y);
    const w=Math.max(2,Math.round(dims.x*factor)),h=Math.max(2,Math.round(dims.y*factor));
    if(w!==target.width||h!==target.height)target.setSize(w,h);
    // Flip the world in Y and compensate in camera X to preserve triangle winding.
    camera.updateMatrixWorld();
    cam.matrix.copy(invertY).multiply(camera.matrixWorld).multiply(invertX);
    cam.updateMatrixWorld(true);
    cam.projectionMatrix.copy(camera.projectionMatrix);
    cam.projectionMatrix.elements[8]*=-1;
    cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
    this.projector.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse);
    const backdrop=scene.background,clear=renderer.getClearAlpha(),frame=renderer.getRenderTarget();
    const auto=renderer.shadowMap.autoUpdate;
    const dome=e.dome.visible;
    renderer.getClearColor(this.tint);
    try {
      scene.background=null;
      e.surface.visible=e.dome.visible=false;
      if(e.sun.shadow.map)renderer.shadowMap.autoUpdate=false;
      renderer.setRenderTarget(target);
      renderer.setClearColor(0,0);
      renderer.render(scene,cam);
    } finally {
      e.dome.visible=dome;e.surface.visible=true;
      scene.background=backdrop;
      renderer.setRenderTarget(frame);
      renderer.setClearColor(this.tint,clear);
      renderer.shadowMap.autoUpdate=auto;
    }
  }
}
