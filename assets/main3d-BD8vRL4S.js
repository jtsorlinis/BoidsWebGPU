import{A as e,C as t,D as n,E as r,O as i,S as a,T as o,_ as s,a as c,b as l,f as u,g as ee,h as te,k as d,m as f,o as ne,p as re,r as ie,s as ae,t as oe,u as p,w as se,x as m,y as h}from"./gpu-bzRrlWU3.js";import{A as g,C as _,D as v,E as y,F as b,L as ce,M as x,N as le,O as S,P as C,S as ue,a as w,b as T,c as E,d as de,f as D,g as et,h as tt,i as nt,j as rt,k as O,l as k,m as A,n as j,o as M,p as N,r as P,s as it,t as F,u as I,v as L,x as R,y as z}from"./neighbours-BRYEiYzU.js";var B=new l,V=class e{constructor(e){e||={},this.zNear=e.webGL===!0?-1:0,this.zFar=1,this.vertices={near:[new d,new d,new d,new d],far:[new d,new d,new d,new d]},e.projectionMatrix!==void 0&&this.setFromProjectionMatrix(e.projectionMatrix,e.maxFar||1e4),e.reversedDepth===!0&&(this.zNear=1,this.zFar=0)}setFromProjectionMatrix(e,t){let n=this.zNear,r=this.zFar,i=e.elements[11]===0;return B.copy(e).invert(),this.vertices.near[0].set(1,1,n),this.vertices.near[1].set(1,-1,n),this.vertices.near[2].set(-1,-1,n),this.vertices.near[3].set(-1,1,n),this.vertices.near.forEach(function(e){e.applyMatrix4(B)}),this.vertices.far[0].set(1,1,r),this.vertices.far[1].set(1,-1,r),this.vertices.far[2].set(-1,-1,r),this.vertices.far[3].set(-1,1,r),this.vertices.far.forEach(function(e){e.applyMatrix4(B);let n=Math.abs(e.z);i?e.z*=Math.min(t/n,1):e.multiplyScalar(Math.min(t/n,1))}),this.vertices}split(t,n){for(;t.length>n.length;)n.push(new e);n.length=t.length;let r=this.vertices.near[0].z,i=this.vertices.far[0].z;for(let e=0;e<t.length;e++){let a=n[e];if(e===0)for(let e=0;e<4;e++)a.vertices.near[e].copy(this.vertices.near[e]);else{let n=(t[e-1]*i-r)/(i-r);for(let e=0;e<4;e++)a.vertices.near[e].lerpVectors(this.vertices.near[e],this.vertices.far[e],n)}if(e===t.length-1)for(let e=0;e<4;e++)a.vertices.far[e].copy(this.vertices.far[e]);else{let n=(t[e]*i-r)/(i-r);for(let e=0;e<4;e++)a.vertices.far[e].lerpVectors(this.vertices.near[e],this.vertices.far[e],n)}}}toSpace(e,t){for(let n=0;n<4;n++)t.vertices.near[n].copy(this.vertices.near[n]).applyMatrix4(e),t.vertices.far[n].copy(this.vertices.far[n]).applyMatrix4(e)}},H=new l,U=new V,W=new d,G=new u,K=[],q=[],J=new d,Y=new l,X=new l,at=new d(0,1,0),ot=class extends a{constructor(){super(),this.target=new a}},Z=class extends p{constructor(e,t={}){super(e),this.camera=null,this.cascades=t.cascades||3,this.maxFar=t.maxFar||1e5,this.mode=t.mode||`practical`,this.lightMargin=t.lightMargin||200,this.customSplitsCallback=t.customSplitsCallback,this.fade=!1,this.breaks=[],this._cascades=[],this.mainFrustum=null,this.frustums=[],this.lights=[],this._shadowNodes=[]}_init({camera:t,renderer:n}){this.camera=t;let r={webGL:n.coordinateSystem===e,reversedDepth:n.reversedDepthBuffer};this.mainFrustum=new V(r);let a=this.light;for(let e=0;e<this.cascades;e++){let t=new ot;t.castShadow=!0;let n=a.shadow.clone();n.bias*=e+1,this.lights.push(t),t.shadow=n,this._shadowNodes.push(z(t,n)),this._cascades.push(new i)}this.updateFrustums()}_initCascades(){let e=this.camera;e.updateProjectionMatrix(),this.mainFrustum.setFromProjectionMatrix(e.projectionMatrix,this.maxFar),this.mainFrustum.split(this.breaks,this.frustums)}_getBreaks(){let e=this.camera,t=Math.min(e.far,this.maxFar);switch(this.breaks.length=0,this.mode){case`uniform`:n(this.cascades,e.near,t,this.breaks);break;case`logarithmic`:r(this.cascades,e.near,t,this.breaks);break;case`practical`:i(this.cascades,e.near,t,.5,this.breaks);break;case`custom`:this.customSplitsCallback===void 0&&console.error(`CSM: Custom split scheme callback not defined.`),this.customSplitsCallback(this.cascades,e.near,t,this.breaks)}function n(e,t,n,r){for(let i=1;i<e;i++)r.push((t+(n-t)*i/e)/n);r.push(1)}function r(e,t,n,r){for(let i=1;i<e;i++)r.push(t*(n/t)**(i/e)/n);r.push(1)}function i(e,t,i,a,o){K.length=0,q.length=0,r(e,t,i,q),n(e,t,i,K);for(let t=1;t<e;t++)o.push(h.lerp(K[t-1],q[t-1],a));o.push(1)}}_setLightBreaks(){for(let e=0,t=this.cascades;e<t;e++){let t=this.breaks[e],n=this.breaks[e-1]||0;this._cascades[e].set(n,t)}}_updateShadowBounds(){let e=this.frustums;for(let t=0;t<e.length;t++){let e=this.lights[t].shadow.camera,n=this.frustums[t],r=n.vertices.near,i=n.vertices.far,a=i[0],o;o=a.distanceTo(i[2])>a.distanceTo(r[2])?i[2]:r[2];let s=a.distanceTo(o);if(this.fade){let e=this.camera,t=Math.max(e.far,this.maxFar),r=.25*(n.vertices.far[0].z/(t-e.near))**2*(t-e.near);s+=r}e.left=-s/2,e.right=s/2,e.top=s/2,e.bottom=-s/2,e.updateProjectionMatrix()}}updateFrustums(){this._getBreaks(),this._initCascades(),this._updateShadowBounds(),this._setLightBreaks()}_setupFade(){let e=N(`camera.near`,`float`,this).setGroup(A),t=N(`_cascades`,`vec2`,this).setGroup(A).setName(`cascades`),n=_(`float`).setGroup(A).setName(`shadowFar`).onRenderUpdate(()=>Math.min(this.maxFar,this.camera.far)),r=g(I.z,e,n).toVar(`linearDepth`),i=this.cascades-1;return j(e=>{this.setupShadowPosition(e);let n=S(1,1,1,1).toVar(`shadowValue`),a=y().toVar(`cascade`),o=w().toVar(`cascadeCenter`),s=w().toVar(`margin`),c=w().toVar(`csmX`),l=w().toVar(`csmY`);for(let e=0;e<this.cascades;e++){let u=e===i;a.assign(t.element(e)),o.assign(a.x.add(a.y).div(2));let ee=r.lessThan(o).select(a.x,a.y);s.assign(w(.25).mul(ee.pow(2))),c.assign(a.x.sub(s.div(2))),u?l.assign(a.y):l.assign(a.y.add(s.div(2)));let te=r.greaterThanEqual(c).and(r.lessThanEqual(l));P(te,()=>{let t=it(r.sub(c),l.sub(r)).toVar().div(s).clamp(0,1);e===0&&(t=r.greaterThan(o).select(t,1)),n.subAssign(this._shadowNodes[e].oneMinus().mul(t))})}return n})()}_setupStandard(){let e=N(`camera.near`,`float`,this).setGroup(A),t=N(`_cascades`,`vec2`,this).setGroup(A).setName(`cascades`),n=_(`float`).setGroup(A).setName(`shadowFar`).onRenderUpdate(()=>Math.min(this.maxFar,this.camera.far)),r=g(I.z,e,n).toVar(`linearDepth`);return j(e=>{this.setupShadowPosition(e);let n=S(1,1,1,1).toVar(`shadowValue`),i=y().toVar(`cascade`);for(let e=0;e<this.cascades;e++)i.assign(t.element(e)),P(r.greaterThanEqual(i.x).and(r.lessThanEqual(i.y)),()=>{n.assign(this._shadowNodes[e])});return n})()}build(e){return e.addSequentialNode(this),super.build(e)}setup(e){return this.camera===null&&this._init(e),this.fade===!0?this._setupFade():this._setupStandard()}updateBefore(){let e=this.light,t=e.parent,n=this.camera,r=this.frustums;for(let e=0;e<this.lights.length;e++){let n=this.lights[e];n.parent===null&&(t.add(n.target),t.add(n))}J.subVectors(e.target.position,e.position).normalize(),Y.lookAt(e.position,e.target.position,at),X.copy(Y).invert();for(let e=0;e<r.length;e++){let t=this.lights[e],i=t.shadow,a=i.camera,o=(a.right-a.left)/i.mapSize.width,s=(a.top-a.bottom)/i.mapSize.height;H.multiplyMatrices(X,n.matrixWorld),r[e].toSpace(H,U);let c=U.vertices.near,l=U.vertices.far;G.makeEmpty();for(let e=0;e<4;e++)G.expandByPoint(c[e]),G.expandByPoint(l[e]);G.getCenter(W),W.z=G.max.z+this.lightMargin,W.x=Math.floor(W.x/o)*o,W.y=Math.floor(W.y/s)*s,W.applyMatrix4(Y),t.position.copy(W),t.target.position.copy(W),t.target.position.add(J),t.updateMatrixWorld(),t.target.updateMatrixWorld()}}dispose(){for(let e=0;e<this.lights.length;e++){let t=this.lights[e],n=t.parent;n!==null&&(n.remove(t.target),n.remove(t))}super.dispose()}},Q=`// Each corner's (distance back from the beak, distance out to the side, 1 if a wingtip),\r
// in body lengths. The body widens from the beak to a fanned tail, and each wing sweeps\r
// back from the spine to its tip, so lifting the two tips folds the bird along its spine.\r
const birdShape = array<vec3<f32>, 9>(\r
  vec3<f32>(0.0, 0.0, 0.0), vec3<f32>(1.0, 0.14, 0.0), vec3<f32>(1.0, -0.14, 0.0),\r
  vec3<f32>(0.2, 0.0, 0.0), vec3<f32>(0.55, 0.0, 0.0), vec3<f32>(0.62, 0.7, 1.0),\r
  vec3<f32>(0.2, 0.0, 0.0), vec3<f32>(0.55, 0.0, 0.0), vec3<f32>(0.62, -0.7, 1.0),\r
);\r
const birdScale = 0.1;\r
// Three directions at right angles to each other, and none along the bounds\r
const waveAxes = mat3x3<f32>(2.0, 3.0, 6.0, 3.0, -6.0, 2.0, 6.0, 2.0, -3.0) * (1.0 / 7.0);\r
// Radians of wave per unit flown along it\r
const waveNumber = 16.0;\r
// How far the wingtips swing above and below where they rest in level flight, as a\r
// share of the wing\r
const wingSwing = 0.7;\r
// How far above level the wingtips rest, so they lift higher than they drop\r
const wingRest = 0.15;\r
// How far above level the wingtips are held in a glide\r
const wingGlide = 0.3;\r
// The slope it glides down, and the climb it flaps hardest on, as the sine of the angle\r
const glideSlope = 0.4;\r
// How much further the wingtips swing on that climb\r
const climbSwing = 0.15;\r
// How far a dive straight down tucks the wingtips back, in body lengths, and in\r
// towards the spine, as a share of the way\r
const tuckBack = 0.3;\r
const tuckIn = 0.55;\r
\r
struct BirdPose {\r
  forward: vec3<f32>,\r
  side: vec3<f32>,\r
  up: vec3<f32>,\r
  tuck: f32,\r
  wingLift: f32,\r
};\r
\r
fn getBirdPose(pos: vec3<f32>, vel: vec3<f32>) -> BirdPose {\r
  // Level across the wings, however steeply the boid climbs\r
  let forward = normalize(vel);\r
  let level = vec3<f32>(forward.z, 0.0, -forward.x);\r
  let side = level * inverseSqrt(max(dot(level, level), 1e-12));\r
  let up = cross(forward, side);\r
\r
  // Diving steeper than it glides, the wingtips tuck back and in\r
  let tuck = smoothstep(glideSlope, 1.0, -forward.y);\r
\r
  // The wings follow waves that stay where they are, so they beat as the boid flies\r
  // through them: faster boids beat faster, and neighbours are out of step. That needs\r
  // nothing stored per boid, which there's nowhere to keep as the boids are re-sorted\r
  // each frame. Each wave counts by how much of the boid's heading is along it.\r
  let heading = waveAxes * forward;\r
  let beat = dot(heading * heading, sin(waveAxes * pos * waveNumber));\r
\r
  // How hard it flaps: not at all down the glide slope, 1 in level flight, and hardest up\r
  // a climb that steep\r
  let steep = clamp(forward.y / glideSlope, -1.0, 1.0);\r
  let effort = 1.0 + steep * select(climbSwing, 1.0, steep < 0.0);\r
  let rest = mix(wingGlide, wingRest, min(effort, 1.0));\r
  let wingLift = beat * wingSwing * effort + rest;\r
  return BirdPose(forward, side, up, tuck, wingLift);\r
}\r
\r
fn birdCorner(pose: BirdPose, corner: u32) -> vec3<f32> {\r
  let shape = birdShape[corner];\r
  let tuck = pose.tuck * shape.z;\r
  let back = shape.x + tuck * tuckBack;\r
  let out = shape.y * (1.0 - tuck * tuckIn);\r
\r
  // A wingtip turns about the spine, so the wing keeps its length as it lifts\r
  let lift = pose.wingLift * shape.z;\r
  let reach = sqrt(1.0 - lift * lift);\r
  return pose.forward * (0.5 - back) + pose.side * (out * reach) + pose.up * (abs(out) * lift);\r
}\r
`,st=`@binding(0) @group(0) var<storage, read_write> triangleCount : u32;\r
@binding(1) @group(0) var<storage, read_write> birdDraw : array<u32>;\r
\r
@compute @workgroup_size(1)\r
fn main() {\r
  birdDraw[0] = triangleCount * 3u;\r
  birdDraw[1] = 1u;\r
  triangleCount = 0u;\r
}\r
`,ct=`@binding(0) @group(0) var<uniform> params : Params;\r
@binding(1) @group(0) var<storage, read> boids : array<PackedBoid>;\r
@binding(2) @group(0) var<storage, read_write> triangles : array<u32>;\r
@binding(3) @group(0) var<storage, read_write> triangleCount : atomic<u32>;\r
\r
const snap = 1.0 / 128.0;\r
\r
fn coversPixel(c0: vec3<f32>, c1: vec3<f32>, c2: vec3<f32>) -> bool {\r
  let p0 = c0.xy / c0.z;\r
  let p1 = c1.xy / c1.z;\r
  let p2 = c2.xy / c2.z;\r
  let lo = min(p0, min(p1, p2));\r
  let hi = max(p0, max(p1, p2));\r
  let first = max(ceil(lo - 0.5 - snap), vec2<f32>());\r
  let last = min(floor(hi - 0.5 + snap), params.viewSize - 1.0);\r
  let a = p0 - first - 0.5;\r
  let b = p1 - first - 0.5;\r
  let c = p2 - first - 0.5;\r
  let sides = vec3<f32>(a.x * b.y - a.y * b.x, b.x * c.y - b.y * c.x, c.x * a.y - c.y * a.x);\r
  let slack = snap * 2.0 * dot(hi - lo, vec2<f32>(1.0));\r
  let surrounds = !(any(sides < vec3<f32>(-slack)) && any(sides > vec3<f32>(slack)));\r
  let covers = all(first <= last) && (any(first < last) || surrounds);\r
  let nearest = min(c0.z, min(c1.z, c2.z));\r
  let farthest = max(c0.z, max(c1.z, c2.z));\r
  return select(farthest > params.nearPlane, covers, nearest > params.nearPlane);\r
}\r
\r
var<workgroup> groupTriangles : atomic<u32>;\r
var<workgroup> groupFirst : u32;\r
\r
@compute @workgroup_size(boidBlockSize)\r
fn main(@builtin(global_invocation_id) id : vec3<u32>, @builtin(local_invocation_index) localID : u32) {\r
  let i = getBoidIndex(id);\r
  var visible = 0u;\r
  if (i < params.numBoids) {\r
    let bird = unpackBoid(boids[i]);\r
    let pose = getBirdPose(bird.pos, bird.vel);\r
    var corners : array<vec3<f32>, 9>;\r
    for (var corner = 0u; corner < 9u; corner += 1u) {\r
      corners[corner] = (params.worldToPixel * vec4<f32>(birdCorner(pose, corner) * birdScale + bird.pos, 1.0)).xyw;\r
    }\r
    for (var t = 0u; t < 3u; t += 1u) {\r
      if (coversPixel(corners[t * 3u], corners[t * 3u + 1u], corners[t * 3u + 2u])) {\r
        visible |= 1u << t;\r
      }\r
    }\r
  }\r
\r
  var slot = 0u;\r
  if (visible != 0u) {\r
    slot = atomicAdd(&groupTriangles, countOneBits(visible));\r
  }\r
  workgroupBarrier();\r
  if (localID == 0u) {\r
    groupFirst = atomicAdd(&triangleCount, atomicLoad(&groupTriangles));\r
  }\r
  workgroupBarrier();\r
  slot += groupFirst;\r
  for (var t = 0u; t < 3u; t += 1u) {\r
    if ((visible & (1u << t)) != 0u) {\r
      triangles[slot] = i * 3u + t;\r
      slot += 1u;\r
    }\r
  }\r
}\r

${Q}`,lt={label:`3d`,include:`// Shared by every 3D kernel\r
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
const rowCount = 9u;\r
const zRadius = 1;\r
\r
// Neighbour rows staged once per group, as (pos, pull.x) and pull.yz\r
var<workgroup> tilePosPullX : array<vec4<f32>, tileSize>;\r
var<workgroup> tilePullYZ : array<vec2<f32>, tileSize>;\r
\r
fn storeTile(k: u32, other: Neighbour) {\r
  tilePosPullX[k] = vec4<f32>(other.pos, other.pull.x);\r
  tilePullYZ[k] = other.pull.yz;\r
}\r
\r
fn loadTile(k: u32) -> Neighbour {\r
  let data = tilePosPullX[k];\r
  return Neighbour(data.xyz, vec3<f32>(data.w, tilePullYZ[k]));\r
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

${F}
const birdsPerInstance = 256u;`,viewBindings:[`shadowDraw`],boidBytes:24,searchBlockSize:64,tileSize:222,boidLimitPerGroup:256},ut=x(`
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
`),dt=x(`
fn birdVertex(pos: vec3<f32>, vel: vec3<f32>, corner: u32) -> vec3<f32> {
  let world = birdCorner(getBirdPose(pos, vel), corner) * birdScale + pos;
  return vec3<f32>(world.xy, -world.z);
}
`,[rt(Q)]),en=(e,t,n,r)=>{let i=n?dt:ut,a=R(e,`float`,t*6).toReadOnly(),o=n?9:3,s=n?M.mul(2304).add(O):O;if(r)s=R(r,`uint`,t*3).toReadOnly().element(O.div(3)).mul(3).add(O.mod(3));else if(n&&t%256!=0){let e=_(t*o,`uint`);s=L(s.lessThan(e),s,ue(0))}let c=s.div(o).mul(6),l=new ae({color:new f(1,.02,0),roughness:.5,metalness:0,side:2,flatShading:!0});return l.positionNode=i({pos:v(a.element(c),a.element(c.add(1)),a.element(c.add(2))),vel:v(a.element(c.add(3)),a.element(c.add(4)),a.element(c.add(5))),corner:s.mod(o)}),l},tn=v(.45,.55,.71),$=v(.65,.76,.88),nn=v(.84,.92,.94),rn=v(.44,.42,.4),an=j(()=>{let e=k.y,t=T(0,.95,e.mul(.5).add(.5)),n=T(-.08,.02,e),r=D(t,.8),i=T(-.01,.05,e).mul(T(.08,.22,e).oneMinus()),a=E($,tn,r),o=E(rn,a,n);return tt(E(o,nn,i.mul(.7)))})(),on=new d(-.3213937660622072,-.7660444011712928,-.5566704252156701),sn=new f().setRGB(1,.95686275,.8392157,r),cn=Math.PI,ln=new f().setRGB(.36,.45,.62,r),un=new f().setRGB(.3,.28,.26,r),dn=Math.PI,er=new d(1,1,-1),tr=8192,nr=65536,rr=1,ir=class extends Z{updateBefore(e){let t=super.updateBefore(e);if(!e.renderer?.shadowMap.transmitted)for(let e of this.lights){let t=e.shadow?.map;t&&(t.texture.format=o)}return t}},ar=async({device:e,renderer:i},a,o)=>{i.outputColorSpace=r,i.shadowMap.enabled=!0,i.shadowMap.type=1;let d=await le(e,lt,{zBound:`f32`,gridDimZ:`u32`,shadowZ:`f32`,worldToPixel:`mat4x4<f32>`,viewSize:`vec2<f32>`,nearPlane:`f32`}),f=e.createBuffer({size:20,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.INDIRECT}),p=new ne(new Uint32Array(5),1);c(i,f,p),d.setViewBuffers({shadowDraw:f});let[h,g]=await Promise.all([oe.create(e,`cullBirds`,`${ct}
${d.include}`,[`params`,`boids`,`triangles`,`triangleCount`]),oe.create(e,`buildBirdArgs`,st,[`triangleCount`,`birdDraw`])]),v=ie(e,4),y=e.createBuffer({size:16,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.INDIRECT}),x=new ne(new Uint32Array(4),1);c(i,y,x);let ue=g.createBindGroup({triangleCount:v,birdDraw:y}),w=[],T=new n;T.backgroundNode=an;let D=new t(60,a.width/a.height,.3,1e3),tt=new AbortController,rt=ce(D,a,tt.signal),O=new te(sn,cn);O.position.copy(on).negate(),O.castShadow=!0;let k=Math.min(tr,e.limits.maxTextureDimension2D);O.shadow.mapSize.set(k,k),O.shadow.bias=-1e-4,O.shadow.normalBias=.01,O.shadow.radius=2,O.shadow.camera.layers.enable(rr);let A=new ir(O,{cascades:2,mode:`custom`,customSplitsCallback:(e,t,n,r)=>{r.push(.2,1)}}),j=_(0),M=_(0),N=de.sub(nt),P=et(N.dot(N).mul(j).add(M)),it=A;O.shadow.shadowNode=E(it,S(1,1,1,1),P),T.add(O,O.target),T.add(new ee(ln,un,dn));let F=new se(1,1).rotateX(-Math.PI/2),I=new ae({color:0xffffff,roughness:.5,metalness:0}),L=new m(F,I);L.receiveShadow=!0,T.add(L);let R=new re,z=new s,B=[];for(let e=0;e<256;++e)for(let t of[0,1,2,3,4,5,3,4,8])B.push(e*9+t);z.setIndex(B);let V=new re;V.setDrawRange(0,3),V.setIndirect(x);let H=(e,t)=>{let n=new m(t?z:R,e);return n.frustumCulled=!1,n.castShadow=n.receiveShadow=!0,n.onBeforeShadow=(e,n,r,i,a,o)=>{o.colorWrite=!1,t&&i===A.lights[0].shadow.camera&&a.setIndirect(p)},n.onAfterShadow=()=>{t&&z.setIndirect(null)},T.add(n),n},U=o,W=0,G=0,K=0,q=[],J=[],Y=[],X=!0,at=()=>{for(let e=0;e<J.length;++e)J[e].visible=X&&d.current===e,q[e].visible=!X&&d.current===e;Y.forEach((e,t)=>{e.visible=J[t].visible})},ot=()=>{for(let e of[...q,...J,...Y])T.remove(e),e.material.dispose()},Z=new u,Q=new u,ut=()=>{if(!A.camera)return;D.updateMatrixWorld(),Q.copy(Z).applyMatrix4(D.matrixWorldInverse);let e=Math.min(D.far,A.maxFar),t=D.near;for(let n=0;n<A.lights.length;n++){let r=D.near+A.breaks[n]*(e-D.near),i=A.lights[n].shadow;if(i.autoUpdate=-Q.min.z>=t&&-Q.max.z<=r,n===0&&i.autoUpdate){let e=D.matrixWorld.elements,t=D.projectionMatrix.elements,n=e[10]+Math.abs(e[2]/t[0])+Math.abs(e[6]/t[5]),a=r*Math.max(0,n)-D.position.z,o=(i.camera.right-i.camera.left)/k;d.params.set(`shadowZ`,a+2+4*o)}t=r}},dt=e=>{let t=e*6.5;A.maxFar=t,A.lightMargin=e*4;let n=A.lightMargin+t*2;for(let{shadow:e}of[O,...A.lights])e.camera.far=n,e.camera.updateProjectionMatrix();let r=(.95*t)**2;j.value=1/(t**2-r),M.value=-r*j.value,A.camera&&A.updateFrustums()},tn=()=>{let e=Math.max(1,U**(1/3)/7.5+C);rt.resetView(e*3.8),L.scale.set(e*4,1,e*4),L.position.y=-e-1,dt(e);let t=2*e-C,n=e-C,r=2*e-C,a=(Math.floor(t*2/b)+20)*2,o=Math.floor(n*2/b)+20,s=Math.floor(r*2/b)+20;Z.max.set(a/4,o/2,s/2).multiplyScalar(b).addScalar(2),Z.min.copy(Z.max).negate(),ot(),d.setup(U,a*o*s,{xBound:t,yBound:n,zBound:r,gridDimX:a,gridDimY:o,gridDimZ:s,shadowZ:s*b}),R.setDrawRange(0,U*3),z.instanceCount=Math.ceil(U/256);let l=d.boidBuffers.map(e=>c(i,e)),u=e=>l.map(t=>H(en(t,U,e),e));if(q=u(!1),J=u(!0),Y=[],U>nr){for(let e of J)e.layers.set(rr);Y=l.map((e,t)=>{let n=en(e,U,!0,l[1-t]),r=new m(V,n);return r.frustumCulled=!1,r.receiveShadow=!0,T.add(r),r}),w=d.boidBuffers.map((e,t)=>h.createBindGroup({params:d.params.buffer,boids:e,triangles:d.boidBuffers[1-t],triangleCount:v}))}at()},$=new l,nn=e=>{D.updateMatrixWorld(),$.makeScale(G/2,K/2,1).setPosition(G/2,K/2,0).multiply(D.projectionMatrix).multiply(D.matrixWorldInverse).scale(er),d.params.set(`worldToPixel`,$.elements),d.params.set(`viewSize`,[G,K]),d.params.set(`nearPlane`,D.near),d.params.update();let t=e.beginComputePass();h.dispatch(t,w[d.current],...d.boidGroups),g.dispatch(t,ue,1),t.end()};return tn(),{boidLimit:d.boidLimit,frame:t=>{W>0&&(U=W,W=0,tn()),(a.width!==G||a.height!==K)&&(G=a.width,K=a.height,D.aspect=G/K,D.updateProjectionMatrix(),A.camera&&A.updateFrustums()),rt.update(t),ut();let n=e.createCommandEncoder();d.encode(n,t),X&&U>nr&&nn(n),e.queue.submit([n.finish()]),at(),i.render(T,D)},setNumBoids:e=>{W=Math.min(e,d.boidLimit)},setBirds:e=>{X=e},dispose:()=>{tt.abort(),ot(),f.destroy(),y.destroy(),v.destroy(),d.dispose();for(let e of A.lights)e.shadow.dispose();A.dispose(),O.shadow.dispose(),F.dispose(),I.dispose(),R.dispose(),z.dispose(),V.dispose()}}};export{ar as createSim};