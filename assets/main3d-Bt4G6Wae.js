import{A as e,C as t,D as n,E as r,O as i,S as a,T as o,_ as s,a as c,b as l,f as u,g as d,h as f,k as p,m,o as ee,p as te,s as ne,u as h,w as re,x as g,y as _}from"./gpu-D1czWbnM.js";import{A as v,C as y,D as b,E as x,I as ie,M as ae,N as S,O as C,P as w,S as T,a as E,b as D,c as O,d as oe,f as k,g as se,h as A,i as ce,j,k as M,l as N,m as P,n as F,o as I,p as L,r as R,s as le,t as z,u as B,v as V,x as H,y as U}from"./neighbours-7yfIu-Rn.js";var W=new l,G=class e{constructor(e){e||={},this.zNear=e.webGL===!0?-1:0,this.zFar=1,this.vertices={near:[new p,new p,new p,new p],far:[new p,new p,new p,new p]},e.projectionMatrix!==void 0&&this.setFromProjectionMatrix(e.projectionMatrix,e.maxFar||1e4),e.reversedDepth===!0&&(this.zNear=1,this.zFar=0)}setFromProjectionMatrix(e,t){let n=this.zNear,r=this.zFar,i=e.elements[11]===0;return W.copy(e).invert(),this.vertices.near[0].set(1,1,n),this.vertices.near[1].set(1,-1,n),this.vertices.near[2].set(-1,-1,n),this.vertices.near[3].set(-1,1,n),this.vertices.near.forEach(function(e){e.applyMatrix4(W)}),this.vertices.far[0].set(1,1,r),this.vertices.far[1].set(1,-1,r),this.vertices.far[2].set(-1,-1,r),this.vertices.far[3].set(-1,1,r),this.vertices.far.forEach(function(e){e.applyMatrix4(W);let n=Math.abs(e.z);i?e.z*=Math.min(t/n,1):e.multiplyScalar(Math.min(t/n,1))}),this.vertices}split(t,n){for(;t.length>n.length;)n.push(new e);n.length=t.length;let r=this.vertices.near[0].z,i=this.vertices.far[0].z;for(let e=0;e<t.length;e++){let a=n[e];if(e===0)for(let e=0;e<4;e++)a.vertices.near[e].copy(this.vertices.near[e]);else{let n=(t[e-1]*i-r)/(i-r);for(let e=0;e<4;e++)a.vertices.near[e].lerpVectors(this.vertices.near[e],this.vertices.far[e],n)}if(e===t.length-1)for(let e=0;e<4;e++)a.vertices.far[e].copy(this.vertices.far[e]);else{let n=(t[e]*i-r)/(i-r);for(let e=0;e<4;e++)a.vertices.far[e].lerpVectors(this.vertices.near[e],this.vertices.far[e],n)}}}toSpace(e,t){for(let n=0;n<4;n++)t.vertices.near[n].copy(this.vertices.near[n]).applyMatrix4(e),t.vertices.far[n].copy(this.vertices.far[n]).applyMatrix4(e)}},K=new l,q=new G,J=new p,Y=new u,X=[],Z=[],Q=new p,$=new l,ue=new l,de=new p(0,1,0),fe=class extends a{constructor(){super(),this.target=new a}},pe=class extends h{constructor(e,t={}){super(e),this.camera=null,this.cascades=t.cascades||3,this.maxFar=t.maxFar||1e5,this.mode=t.mode||`practical`,this.lightMargin=t.lightMargin||200,this.customSplitsCallback=t.customSplitsCallback,this.fade=!1,this.breaks=[],this._cascades=[],this.mainFrustum=null,this.frustums=[],this.lights=[],this._shadowNodes=[]}_init({camera:t,renderer:n}){this.camera=t;let r={webGL:n.coordinateSystem===e,reversedDepth:n.reversedDepthBuffer};this.mainFrustum=new G(r);let a=this.light;for(let e=0;e<this.cascades;e++){let t=new fe;t.castShadow=!0;let n=a.shadow.clone();n.bias*=e+1,this.lights.push(t),t.shadow=n,this._shadowNodes.push(U(t,n)),this._cascades.push(new i)}this.updateFrustums()}_initCascades(){let e=this.camera;e.updateProjectionMatrix(),this.mainFrustum.setFromProjectionMatrix(e.projectionMatrix,this.maxFar),this.mainFrustum.split(this.breaks,this.frustums)}_getBreaks(){let e=this.camera,t=Math.min(e.far,this.maxFar);switch(this.breaks.length=0,this.mode){case`uniform`:n(this.cascades,e.near,t,this.breaks);break;case`logarithmic`:r(this.cascades,e.near,t,this.breaks);break;case`practical`:i(this.cascades,e.near,t,.5,this.breaks);break;case`custom`:this.customSplitsCallback===void 0&&console.error(`CSM: Custom split scheme callback not defined.`),this.customSplitsCallback(this.cascades,e.near,t,this.breaks)}function n(e,t,n,r){for(let i=1;i<e;i++)r.push((t+(n-t)*i/e)/n);r.push(1)}function r(e,t,n,r){for(let i=1;i<e;i++)r.push(t*(n/t)**(i/e)/n);r.push(1)}function i(e,t,i,a,o){X.length=0,Z.length=0,r(e,t,i,Z),n(e,t,i,X);for(let t=1;t<e;t++)o.push(_.lerp(X[t-1],Z[t-1],a));o.push(1)}}_setLightBreaks(){for(let e=0,t=this.cascades;e<t;e++){let t=this.breaks[e],n=this.breaks[e-1]||0;this._cascades[e].set(n,t)}}_updateShadowBounds(){let e=this.frustums;for(let t=0;t<e.length;t++){let e=this.lights[t].shadow.camera,n=this.frustums[t],r=n.vertices.near,i=n.vertices.far,a=i[0],o;o=a.distanceTo(i[2])>a.distanceTo(r[2])?i[2]:r[2];let s=a.distanceTo(o);if(this.fade){let e=this.camera,t=Math.max(e.far,this.maxFar),r=.25*(n.vertices.far[0].z/(t-e.near))**2*(t-e.near);s+=r}e.left=-s/2,e.right=s/2,e.top=s/2,e.bottom=-s/2,e.updateProjectionMatrix()}}updateFrustums(){this._getBreaks(),this._initCascades(),this._updateShadowBounds(),this._setLightBreaks()}_setupFade(){let e=L(`camera.near`,`float`,this).setGroup(P),t=L(`_cascades`,`vec2`,this).setGroup(P).setName(`cascades`),n=y(`float`).setGroup(P).setName(`shadowFar`).onRenderUpdate(()=>Math.min(this.maxFar,this.camera.far)),r=v(B.z,e,n).toVar(`linearDepth`),i=this.cascades-1;return F(e=>{this.setupShadowPosition(e);let n=C(1,1,1,1).toVar(`shadowValue`),a=x().toVar(`cascade`),o=E().toVar(`cascadeCenter`),s=E().toVar(`margin`),c=E().toVar(`csmX`),l=E().toVar(`csmY`);for(let e=0;e<this.cascades;e++){let u=e===i;a.assign(t.element(e)),o.assign(a.x.add(a.y).div(2));let d=r.lessThan(o).select(a.x,a.y);s.assign(E(.25).mul(d.pow(2))),c.assign(a.x.sub(s.div(2))),u?l.assign(a.y):l.assign(a.y.add(s.div(2)));let f=r.greaterThanEqual(c).and(r.lessThanEqual(l));R(f,()=>{let t=le(r.sub(c),l.sub(r)).toVar().div(s).clamp(0,1);e===0&&(t=r.greaterThan(o).select(t,1)),n.subAssign(this._shadowNodes[e].oneMinus().mul(t))})}return n})()}_setupStandard(){let e=L(`camera.near`,`float`,this).setGroup(P),t=L(`_cascades`,`vec2`,this).setGroup(P).setName(`cascades`),n=y(`float`).setGroup(P).setName(`shadowFar`).onRenderUpdate(()=>Math.min(this.maxFar,this.camera.far)),r=v(B.z,e,n).toVar(`linearDepth`);return F(e=>{this.setupShadowPosition(e);let n=C(1,1,1,1).toVar(`shadowValue`),i=x().toVar(`cascade`);for(let e=0;e<this.cascades;e++)i.assign(t.element(e)),R(r.greaterThanEqual(i.x).and(r.lessThanEqual(i.y)),()=>{n.assign(this._shadowNodes[e])});return n})()}build(e){return e.addSequentialNode(this),super.build(e)}setup(e){return this.camera===null&&this._init(e),this.fade===!0?this._setupFade():this._setupStandard()}updateBefore(){let e=this.light,t=e.parent,n=this.camera,r=this.frustums;for(let e=0;e<this.lights.length;e++){let n=this.lights[e];n.parent===null&&(t.add(n.target),t.add(n))}Q.subVectors(e.target.position,e.position).normalize(),$.lookAt(e.position,e.target.position,de),ue.copy($).invert();for(let e=0;e<r.length;e++){let t=this.lights[e],i=t.shadow,a=i.camera,o=(a.right-a.left)/i.mapSize.width,s=(a.top-a.bottom)/i.mapSize.height;K.multiplyMatrices(ue,n.matrixWorld),r[e].toSpace(K,q);let c=q.vertices.near,l=q.vertices.far;Y.makeEmpty();for(let e=0;e<4;e++)Y.expandByPoint(c[e]),Y.expandByPoint(l[e]);Y.getCenter(J),J.z=Y.max.z+this.lightMargin,J.x=Math.floor(J.x/o)*o,J.y=Math.floor(J.y/s)*s,J.applyMatrix4($),t.position.copy(J),t.target.position.copy(J),t.target.position.add(Q),t.updateMatrixWorld(),t.target.updateMatrixWorld()}}dispose(){for(let e=0;e<this.lights.length;e++){let t=this.lights[e],n=t.parent;n!==null&&(n.remove(t.target),n.remove(t))}super.dispose()}},me={label:`3d`,include:`// Shared by every 3D kernel\r
\r
struct Boid {\r
  pos : vec3<f32>,\r
  vel : vec3<f32>,\r
};\r
\r
// vec3s are 16 byte aligned in storage, so boids are stored as 6 floats\r
// (24 bytes instead of 32) and unpacked into Boid\r
struct PackedBoid {\r
  posX : f32,\r
  posY : f32,\r
  posZ : f32,\r
  velX : f32,\r
  velY : f32,\r
  velZ : f32,\r
};\r
\r
fn unpackBoid(boid: PackedBoid) -> Boid {\r
  return Boid(\r
    vec3<f32>(boid.posX, boid.posY, boid.posZ),\r
    vec3<f32>(boid.velX, boid.velY, boid.velZ),\r
  );\r
}\r
\r
fn packBoid(boid: Boid) -> PackedBoid {\r
  return PackedBoid(boid.pos.x, boid.pos.y, boid.pos.z, boid.vel.x, boid.vel.y, boid.vel.z);\r
}\r
\r
// Shared so every kernel that bins a boid gets the exact same cell\r
fn getGridID(pos: vec3<f32>) -> u32 {\r
  let x = i32(floor(pos.x * params.gridInverseCellSize * 2.0)) + i32(params.gridDimX / 2u);\r
  let y = i32(floor(pos.y * params.gridInverseCellSize)) + i32(params.gridDimY / 2u);\r
  let z = i32(floor(pos.z * params.gridInverseCellSize)) + i32(params.gridDimZ / 2u);\r
  return params.gridDimX * params.gridDimY * u32(z) + params.gridDimX * u32(y) + u32(x);\r
}\r
`,generateBoids:`@binding(0) @group(0) var<uniform> params : Params;\r
@binding(1) @group(0) var<storage, read_write> boids : array<PackedBoid>;\r
@binding(2) @group(0) var<storage, read_write> gridOffsetsIn : array<atomic<u32>>;\r
@binding(3) @group(0) var<storage, read_write> grid : array<u32>;\r
\r
@compute @workgroup_size(boidBlockSize)\r
fn main(@builtin(global_invocation_id) GlobalInvocationID : vec3<u32>) {\r
  let index = getBoidIndex(GlobalInvocationID);\r
\r
  if (index >= params.numBoids) {\r
    return;\r
  }\r
\r
  let base = params.rngSeed + index * 6u;\r
  let boid = Boid(\r
    vec3<f32>(\r
      rand_pcg(base, -params.xBound, params.xBound),\r
      rand_pcg(base + 1u, -params.yBound, params.yBound),\r
      rand_pcg(base + 2u, -params.zBound, params.zBound),\r
    ),\r
    vec3<f32>(\r
      rand_pcg(base + 3u, -params.maxSpeed, params.maxSpeed),\r
      rand_pcg(base + 4u, -params.maxSpeed, params.maxSpeed),\r
      rand_pcg(base + 5u, -params.maxSpeed, params.maxSpeed),\r
    ),\r
  );\r
  boids[index] = packBoid(boid);\r
\r
  // Bin into the first frame's grid, after that the boids kernel keeps it up to date\r
  let cell = getGridID(boid.pos);\r
  grid[index] = packSlot(cell, atomicAdd(&gridOffsetsIn[cell], 1u));\r
}\r
`,boids:`@binding(0) @group(0) var<uniform> params : Params;\r
@binding(1) @group(0) var<storage, read> boidsIn : array<PackedBoid>;\r
@binding(2) @group(0) var<storage, read_write> boidsOut : array<PackedBoid>;\r
@binding(3) @group(0) var<storage, read> sortedIndices : array<u32>;\r
@binding(4) @group(0) var<storage, read> gridOffsets : array<u32>;\r
@binding(5) @group(0) var<storage, read_write> gridOffsetsIn : array<atomic<u32>>;\r
@binding(6) @group(0) var<storage, read_write> grid : array<u32>;\r
@binding(7) @group(0) var<storage, read_write> shadowDraw : array<u32>;\r
\r
alias BoidVector = vec3<f32>;\r
const zRadius = 1;\r
\r
// Neighbour rows staged once per group, as (pos, vel.x) and vel.yz\r
var<workgroup> tilePosVelX : array<vec4<f32>, tileSize>;\r
var<workgroup> tileVelYZ : array<vec2<f32>, tileSize>;\r
\r
fn storeTile(k: u32, other: Boid) {\r
  tilePosVelX[k] = vec4<f32>(other.pos, other.vel.x);\r
  tileVelYZ[k] = other.vel.yz;\r
}\r
\r
fn loadTile(k: u32) -> Boid {\r
  let data = tilePosVelX[k];\r
  return Boid(data.xyz, vec3<f32>(data.w, tileVelYZ[k]));\r
}\r
\r
fn limitSpeed(boid: ptr<function, Boid>) {\r
  let speed = length((*boid).vel);\r
  let clampedSpeed = clamp(speed, params.minSpeed, params.maxSpeed);\r
  (*boid).vel *= clampedSpeed / speed;\r
}\r
\r
fn keepInBounds(boid: ptr<function, Boid>) {\r
  let bounds = vec3<f32>(params.xBound, params.yBound, params.zBound);\r
  let outside = step(bounds, abs((*boid).pos));\r
  (*boid).vel -= sign((*boid).pos) * outside * (params.turnSpeed * params.dt);\r
}\r
\r
@compute @workgroup_size(searchBlockSize)\r
fn main(@builtin(workgroup_id) GroupID : vec3<u32>, @builtin(local_invocation_index) localID : u32) {\r
  let first = (GroupID.y * params.updateGroupsX + GroupID.x) * searchBlockSize;\r
  if (first >= params.numBoids) {\r
    return;\r
  }\r
\r
  // Threads past the last boid still take part in the staging, as copies of the last boid\r
  let last = min(first + searchBlockSize, params.numBoids) - 1u;\r
  let index = first + localID;\r
  var boid = unpackBoid(boidsIn[sortedIndices[min(index, last)]]);\r
\r
  mergedBehaviours(&boid, localID);\r
  limitSpeed(&boid);\r
  keepInBounds(&boid);\r
\r
  boid.pos += boid.vel * params.dt;\r
\r
  // Written in cell order, so next frame's neighbour reads stay close together\r
  if (index < params.numBoids) {\r
    boidsOut[index] = packBoid(boid);\r
\r
    // Bin the boid into next frame's grid, saving a separate update grid pass\r
    let cell = getGridID(boid.pos);\r
    grid[index] = packSlot(cell, atomicAdd(&gridOffsetsIn[cell], 1u));\r
  }\r
\r
  // The output is in the input grid's cell order, with z as the major axis.\r
  // Round up to whole instances so we only omit entire out-of-range batches.\r
  if (index == 0u) {\r
    var count = params.numBoids;\r
    let plane = i32(floor(params.shadowZ * params.gridInverseCellSize)) + i32(params.gridDimZ / 2u) + 1;\r
    if (plane < i32(params.gridDimZ)) {\r
      count = gridOffsets[u32(max(0, plane)) * params.gridDimX * params.gridDimY];\r
    }\r
    shadowDraw[0] = birdsPerInstance * 9u;\r
    shadowDraw[1] = (count + birdsPerInstance - 1u) / birdsPerInstance;\r
  }\r
}\r
\n${z}\nconst birdsPerInstance = 256u;`,viewBindings:[`shadowDraw`],boidBytes:24,searchBlockSize:64,tileSize:222,boidLimitPerGroup:256},he=j(`
fn triangleVertex(pos: vec3<f32>, vel: vec3<f32>, corner: u32) -> vec3<f32> {
  const halfPi = 1.57079632679;
  const boidScale = 0.1;

  // The triangle's corners: (-0.4, -0.5), (0, 0.5), (0.4, -0.5)
  let local = vec3<f32>((f32(corner) - 1.0) * 0.4, select(-0.5, 0.5, corner == 1u), 0.0);
  var v = local * boidScale;

  let pitch = atan2(vel.y, length(vel.xz)) - halfPi;
  v = vec3<f32>(-v.y * sin(pitch) + v.x * cos(pitch), v.y * cos(pitch) + v.x * sin(pitch), v.z);
  let yaw = atan2(vel.x, vel.z) - halfPi;
  v = vec3<f32>(v.x * cos(yaw) + v.z * sin(yaw), v.y, v.z * cos(yaw) - v.x * sin(yaw));

  let world = v + pos;
  return vec3<f32>(world.xy, -world.z);
}
`),ge=j(`
fn birdVertex(pos: vec3<f32>, vel: vec3<f32>, corner: u32) -> vec3<f32> {
  const boidScale = 0.1;
  // How far the wingtips swing above and below where they rest in level flight, as a
  // share of the wing
  const wingSwing = 0.7;
  // How far above level the wingtips rest, so they lift higher than they drop
  const wingRest = 0.15;
  // How far above level the wingtips are held in a glide
  const wingGlide = 0.3;
  // The slope it glides down, and the climb it flaps hardest on, as the sine of the angle
  const glideSlope = 0.4;
  // How much further the wingtips swing on that climb
  const climbSwing = 0.15;
  // How far a dive straight down tucks the wingtips back, in body lengths, and in
  // towards the spine, as a share of the way
  const tuckBack = 0.3;
  const tuckIn = 0.55;
  // Radians of wave per unit flown along it
  const waveNumber = 16.0;
  // Three directions at right angles to each other, and none along the bounds
  const waveAxes = mat3x3<f32>(2.0, 3.0, 6.0, 3.0, -6.0, 2.0, 6.0, 2.0, -3.0) * (1.0 / 7.0);

  // Each corner's (distance back from the beak, distance out to the side, 1 if a wingtip),
  // in body lengths. The body widens from the beak to a fanned tail, and each wing sweeps
  // back from the spine to its tip, so lifting the two tips folds the bird along its spine.
  const shape = array<vec3<f32>, 9>(
    vec3<f32>(0.0, 0.0, 0.0), vec3<f32>(1.0, 0.14, 0.0), vec3<f32>(1.0, -0.14, 0.0),
    vec3<f32>(0.2, 0.0, 0.0), vec3<f32>(0.55, 0.0, 0.0), vec3<f32>(0.62, 0.7, 1.0),
    vec3<f32>(0.2, 0.0, 0.0), vec3<f32>(0.55, 0.0, 0.0), vec3<f32>(0.62, -0.7, 1.0),
  );
  let tip = shape[corner].z;

  // Level across the wings, however steeply the boid climbs
  let forward = normalize(vel);
  let level = vec3<f32>(forward.z, 0.0, -forward.x);
  let side = level * inverseSqrt(max(dot(level, level), 1e-12));
  let up = cross(forward, side);

  // Diving steeper than it glides, the wingtips tuck back and in
  let tuck = smoothstep(glideSlope, 1.0, -forward.y) * tip;
  let back = shape[corner].x + tuck * tuckBack;
  let out = shape[corner].y * (1.0 - tuck * tuckIn);

  // The wings follow waves that stay where they are, so they beat as the boid flies
  // through them: faster boids beat faster, and neighbours are out of step. That needs
  // nothing stored per boid, which there's nowhere to keep as the boids are re-sorted
  // each frame. Each wave counts by how much of the boid's heading is along it.
  let heading = waveAxes * forward;
  let beat = dot(heading * heading, sin(waveAxes * pos * waveNumber));

  // How hard it flaps: not at all down the glide slope, 1 in level flight, and hardest up
  // a climb that steep
  let steep = clamp(forward.y / glideSlope, -1.0, 1.0);
  let effort = 1.0 + steep * select(climbSwing, 1.0, steep < 0.0);

  // A wingtip turns about the spine, so the wing keeps its length as it lifts
  let rest = mix(wingGlide, wingRest, min(effort, 1.0));
  let lift = (beat * wingSwing * effort + rest) * tip;
  let reach = sqrt(1.0 - lift * lift);

  let local = forward * (0.5 - back) + side * (out * reach) + up * (abs(out) * lift);
  let world = pos + local * boidScale;
  return vec3<f32>(world.xy, -world.z);
}
`),_e=(e,t,n)=>{let r=n?ge:he,i=H(e,`float`,t*6).toReadOnly(),a=n?9:3,o=n?I.mul(2304).add(M):M;if(n&&t%256!=0){let e=y(t*a,`uint`);o=V(o.lessThan(e),o,T(0))}let s=o.div(a).mul(6),c=new ne({color:new m(1,.02,0),roughness:.5,metalness:0,side:2,flatShading:!0});return c.positionNode=r({pos:b(i.element(s),i.element(s.add(1)),i.element(s.add(2))),vel:b(i.element(s.add(3)),i.element(s.add(4)),i.element(s.add(5))),corner:o.mod(a)}),c},ve=b(.45,.55,.71),ye=b(.65,.76,.88),be=b(.84,.92,.94),xe=b(.44,.42,.4),Se=F(()=>{let e=N.y,t=D(0,.95,e.mul(.5).add(.5)),n=D(-.08,.02,e),r=k(t,.8),i=D(-.01,.05,e).mul(D(.08,.22,e).oneMinus()),a=O(ye,ve,r),o=O(xe,a,n);return A(O(o,be,i.mul(.7)))})(),Ce=new p(-.3213937660622072,-.7660444011712928,-.5566704252156701),we=new m().setRGB(1,.95686275,.8392157,r),Te=Math.PI,Ee=new m().setRGB(.36,.45,.62,r),De=new m().setRGB(.3,.28,.26,r),Oe=Math.PI,ke=8192,Ae=class extends pe{updateBefore(e){let t=super.updateBefore(e);if(!e.renderer?.shadowMap.transmitted)for(let e of this.lights){let t=e.shadow?.map;t&&(t.texture.format=o)}return t}},je=async({device:e,renderer:i},a,o)=>{i.outputColorSpace=r,i.shadowMap.enabled=!0,i.shadowMap.type=1;let l=await ae(e,me,{zBound:`f32`,gridDimZ:`u32`,shadowZ:`f32`}),p=e.createBuffer({size:20,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.INDIRECT}),m=new ee(new Uint32Array(5),1);c(i,p,m),l.setViewBuffers({shadowDraw:p});let h=new n;h.backgroundNode=Se;let _=new t(60,a.width/a.height,.3,1e3),v=new AbortController,b=ie(_,a,v.signal),x=new f(we,Te);x.position.copy(Ce).negate(),x.castShadow=!0;let T=Math.min(ke,e.limits.maxTextureDimension2D);x.shadow.mapSize.set(T,T),x.shadow.bias=-1e-4,x.shadow.normalBias=.01,x.shadow.radius=2;let E=new Ae(x,{cascades:2,mode:`custom`,customSplitsCallback:(e,t,n,r)=>{r.push(.2,1)}}),D=y(0),k=y(0),A=oe.sub(ce),j=se(A.dot(A).mul(D).add(k)),M=E;x.shadow.shadowNode=O(M,C(1,1,1,1),j),h.add(x,x.target),h.add(new d(Ee,De,Oe));let N=new re(1,1).rotateX(-Math.PI/2),P=new ne({color:16777215,roughness:.5,metalness:0}),F=new g(N,P);F.receiveShadow=!0,h.add(F);let I=new te,L=new s,R=[];for(let e=0;e<256;++e)for(let t of[0,1,2,3,4,5,3,4,8])R.push(e*9+t);L.setIndex(R);let le=(e,t)=>{let n=new g(t?L:I,e);return n.frustumCulled=!1,n.castShadow=n.receiveShadow=!0,n.onBeforeShadow=(e,n,r,i,a,o)=>{o.colorWrite=!1,t&&i===E.lights[0].shadow.camera&&a.setIndirect(m)},n.onAfterShadow=()=>{t&&L.setIndirect(null)},h.add(n),n},z=o,B=0,V=0,H=0,U=[],W=[],G=!0,K=()=>{for(let e=0;e<W.length;++e)W[e].visible=G&&l.current===e,U[e].visible=!G&&l.current===e},q=()=>{for(let e of[...U,...W])h.remove(e),e.material.dispose()},J=new u,Y=new u,X=()=>{if(!E.camera)return;_.updateMatrixWorld(),Y.copy(J).applyMatrix4(_.matrixWorldInverse);let e=Math.min(_.far,E.maxFar),t=_.near;for(let n=0;n<E.lights.length;n++){let r=_.near+E.breaks[n]*(e-_.near),i=E.lights[n].shadow;if(i.autoUpdate=-Y.min.z>=t&&-Y.max.z<=r,n===0&&i.autoUpdate){let e=_.matrixWorld.elements,t=_.projectionMatrix.elements,n=e[10]+Math.abs(e[2]/t[0])+Math.abs(e[6]/t[5]),a=r*Math.max(0,n)-_.position.z,o=(i.camera.right-i.camera.left)/T;l.params.set(`shadowZ`,a+2+4*o)}t=r}},Z=e=>{let t=e*6.5;E.maxFar=t,E.lightMargin=e*4;let n=E.lightMargin+t*2;for(let{shadow:e}of[x,...E.lights])e.camera.far=n,e.camera.updateProjectionMatrix();let r=(.95*t)**2;D.value=1/(t**2-r),k.value=-r*D.value,E.camera&&E.updateFrustums()},Q=()=>{let e=Math.max(1,z**(1/3)/7.5+S);b.resetView(e*3.8),F.scale.set(e*4,1,e*4),F.position.y=-e-1,Z(e);let t=2*e-S,n=e-S,r=2*e-S,a=(Math.floor(t*2/w)+20)*2,o=Math.floor(n*2/w)+20,s=Math.floor(r*2/w)+20;J.max.set(a/4,o/2,s/2).multiplyScalar(w).addScalar(2),J.min.copy(J.max).negate(),q(),l.setup(z,a*o*s,{xBound:t,yBound:n,zBound:r,gridDimX:a,gridDimY:o,gridDimZ:s,shadowZ:s*w}),I.setDrawRange(0,z*3),L.instanceCount=Math.ceil(z/256);let u=l.boidBuffers.map(e=>c(i,e)),d=e=>u.map(t=>le(_e(t,z,e),e));U=d(!1),W=d(!0),K()};return Q(),{boidLimit:l.boidLimit,frame:t=>{B>0&&(z=B,B=0,Q()),(a.width!==V||a.height!==H)&&(V=a.width,H=a.height,_.aspect=V/H,_.updateProjectionMatrix(),E.camera&&E.updateFrustums()),b.update(t),X();let n=e.createCommandEncoder();l.encode(n,t),e.queue.submit([n.finish()]),K(),i.render(h,_)},setNumBoids:e=>{B=Math.min(e,l.boidLimit)},setBirds:e=>{G=e},dispose:()=>{v.abort(),q(),p.destroy(),l.dispose();for(let e of E.lights)e.shadow.dispose();E.dispose(),x.shadow.dispose(),N.dispose(),P.dispose(),I.dispose(),L.dispose()}}};export{je as createSim};