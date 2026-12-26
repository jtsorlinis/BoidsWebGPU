import{A as e,C as t,D as n,E as r,O as i,S as a,T as o,a as s,b as c,c as l,f as u,g as d,h as ee,k as te,m as f,o as ne,p as re,r as ie,s as ae,t as oe,u as p,v as se,w as ce,x as le,y as m}from"./gpu-BNP3NfTy.js";import{A as h,C as g,D as _,E as v,F as ue,I as de,M as et,N as tt,O as y,P as b,R as nt,S as rt,T as x,_ as S,a as C,b as w,c as T,d as it,f as E,g as at,h as D,i as ot,j as st,k as O,l as ct,m as k,n as A,o as lt,p as j,r as M,s as N,t as P,u as F,x as ut,y as I}from"./neighbours-B_uLOtEc.js";var L=new m,R=class e{constructor(e){e||={},this.zNear=e.webGL===!0?-1:0,this.zFar=1,this.vertices={near:[new i,new i,new i,new i],far:[new i,new i,new i,new i]},e.projectionMatrix!==void 0&&this.setFromProjectionMatrix(e.projectionMatrix,e.maxFar||1e4),e.reversedDepth===!0&&(this.zNear=1,this.zFar=0)}setFromProjectionMatrix(e,t){let n=this.zNear,r=this.zFar,i=e.elements[11]===0;return L.copy(e).invert(),this.vertices.near[0].set(1,1,n),this.vertices.near[1].set(1,-1,n),this.vertices.near[2].set(-1,-1,n),this.vertices.near[3].set(-1,1,n),this.vertices.near.forEach(function(e){e.applyMatrix4(L)}),this.vertices.far[0].set(1,1,r),this.vertices.far[1].set(1,-1,r),this.vertices.far[2].set(-1,-1,r),this.vertices.far[3].set(-1,1,r),this.vertices.far.forEach(function(e){e.applyMatrix4(L);let n=Math.abs(e.z);i?e.z*=Math.min(t/n,1):e.multiplyScalar(Math.min(t/n,1))}),this.vertices}split(t,n){for(;t.length>n.length;)n.push(new e);n.length=t.length;let r=this.vertices.near[0].z,i=this.vertices.far[0].z;for(let e=0;e<t.length;e++){let a=n[e];if(e===0)for(let e=0;e<4;e++)a.vertices.near[e].copy(this.vertices.near[e]);else{let n=(t[e-1]*i-r)/(i-r);for(let e=0;e<4;e++)a.vertices.near[e].lerpVectors(this.vertices.near[e],this.vertices.far[e],n)}if(e===t.length-1)for(let e=0;e<4;e++)a.vertices.far[e].copy(this.vertices.far[e]);else{let n=(t[e]*i-r)/(i-r);for(let e=0;e<4;e++)a.vertices.far[e].lerpVectors(this.vertices.near[e],this.vertices.far[e],n)}}}toSpace(e,t){for(let n=0;n<4;n++)t.vertices.near[n].copy(this.vertices.near[n]).applyMatrix4(e),t.vertices.far[n].copy(this.vertices.far[n]).applyMatrix4(e)}},z=new m,B=new R,V=new i,H=new u,U=[],W=[],G=new i,K=new m,q=new m,dt=new i(0,1,0),J=class extends le{constructor(){super(),this.target=new le}},en=class extends p{constructor(e,t={}){super(e),this.camera=null,this.cascades=t.cascades||3,this.maxFar=t.maxFar||1e5,this.mode=t.mode||`practical`,this.lightMargin=t.lightMargin||200,this.customSplitsCallback=t.customSplitsCallback,this.fade=!1,this.breaks=[],this._cascades=[],this.mainFrustum=null,this.frustums=[],this.lights=[],this._shadowNodes=[]}_init({camera:t,renderer:r}){this.camera=t;let i={webGL:r.coordinateSystem===e,reversedDepth:r.reversedDepthBuffer};this.mainFrustum=new R(i);let a=this.light;for(let e=0;e<this.cascades;e++){let t=new J;t.castShadow=!0;let r=a.shadow.clone();r.bias*=e+1,this.lights.push(t),t.shadow=r,this._shadowNodes.push(I(t,r)),this._cascades.push(new n)}this.updateFrustums()}_initCascades(){let e=this.camera;e.updateProjectionMatrix(),this.mainFrustum.setFromProjectionMatrix(e.projectionMatrix,this.maxFar),this.mainFrustum.split(this.breaks,this.frustums)}_getBreaks(){let e=this.camera,t=Math.min(e.far,this.maxFar);switch(this.breaks.length=0,this.mode){case`uniform`:n(this.cascades,e.near,t,this.breaks);break;case`logarithmic`:r(this.cascades,e.near,t,this.breaks);break;case`practical`:i(this.cascades,e.near,t,.5,this.breaks);break;case`custom`:this.customSplitsCallback===void 0&&console.error(`CSM: Custom split scheme callback not defined.`),this.customSplitsCallback(this.cascades,e.near,t,this.breaks)}function n(e,t,n,r){for(let i=1;i<e;i++)r.push((t+(n-t)*i/e)/n);r.push(1)}function r(e,t,n,r){for(let i=1;i<e;i++)r.push(t*(n/t)**(i/e)/n);r.push(1)}function i(e,t,i,a,o){U.length=0,W.length=0,r(e,t,i,W),n(e,t,i,U);for(let t=1;t<e;t++)o.push(se.lerp(U[t-1],W[t-1],a));o.push(1)}}_setLightBreaks(){for(let e=0,t=this.cascades;e<t;e++){let t=this.breaks[e],n=this.breaks[e-1]||0;this._cascades[e].set(n,t)}}_updateShadowBounds(){let e=this.frustums;for(let t=0;t<e.length;t++){let e=this.lights[t].shadow.camera,n=this.frustums[t],r=n.vertices.near,i=n.vertices.far,a=i[0],o;o=a.distanceTo(i[2])>a.distanceTo(r[2])?i[2]:r[2];let s=a.distanceTo(o);if(this.fade){let e=this.camera,t=Math.max(e.far,this.maxFar),r=.25*(n.vertices.far[0].z/(t-e.near))**2*(t-e.near);s+=r}e.left=-s/2,e.right=s/2,e.top=s/2,e.bottom=-s/2,e.updateProjectionMatrix()}}updateFrustums(){this._getBreaks(),this._initCascades(),this._updateShadowBounds(),this._setLightBreaks()}_setupFade(){let e=j(`camera.near`,`float`,this).setGroup(k),t=j(`_cascades`,`vec2`,this).setGroup(k).setName(`cascades`),n=g(`float`).setGroup(k).setName(`shadowFar`).onRenderUpdate(()=>Math.min(this.maxFar,this.camera.far)),r=h(F.z,e,n).toVar(`linearDepth`),i=this.cascades-1;return A(e=>{this.setupShadowPosition(e);let n=y(1,1,1,1).toVar(`shadowValue`),a=v().toVar(`cascade`),o=C().toVar(`cascadeCenter`),s=C().toVar(`margin`),c=C().toVar(`csmX`),l=C().toVar(`csmY`);for(let e=0;e<this.cascades;e++){let u=e===i;a.assign(t.element(e)),o.assign(a.x.add(a.y).div(2));let d=r.lessThan(o).select(a.x,a.y);s.assign(C(.25).mul(d.pow(2))),c.assign(a.x.sub(s.div(2))),u?l.assign(a.y):l.assign(a.y.add(s.div(2)));let ee=r.greaterThanEqual(c).and(r.lessThanEqual(l));M(ee,()=>{let t=lt(r.sub(c),l.sub(r)).toVar().div(s).clamp(0,1);e===0&&(t=r.greaterThan(o).select(t,1)),n.subAssign(this._shadowNodes[e].oneMinus().mul(t))})}return n})()}_setupStandard(){let e=j(`camera.near`,`float`,this).setGroup(k),t=j(`_cascades`,`vec2`,this).setGroup(k).setName(`cascades`),n=g(`float`).setGroup(k).setName(`shadowFar`).onRenderUpdate(()=>Math.min(this.maxFar,this.camera.far)),r=h(F.z,e,n).toVar(`linearDepth`);return A(e=>{this.setupShadowPosition(e);let n=y(1,1,1,1).toVar(`shadowValue`),i=v().toVar(`cascade`);for(let e=0;e<this.cascades;e++)i.assign(t.element(e)),M(r.greaterThanEqual(i.x).and(r.lessThanEqual(i.y)),()=>{n.assign(this._shadowNodes[e])});return n})()}build(e){return e.addSequentialNode(this),super.build(e)}setup(e){return this.camera===null&&this._init(e),this.fade===!0?this._setupFade():this._setupStandard()}updateBefore(){let e=this.light,t=e.parent,n=this.camera,r=this.frustums;for(let e=0;e<this.lights.length;e++){let n=this.lights[e];n.parent===null&&(t.add(n.target),t.add(n))}G.subVectors(e.target.position,e.position).normalize(),K.lookAt(e.position,e.target.position,dt),q.copy(K).invert();for(let e=0;e<r.length;e++){let t=this.lights[e],i=t.shadow,a=i.camera,o=(a.right-a.left)/i.mapSize.width,s=(a.top-a.bottom)/i.mapSize.height;z.multiplyMatrices(q,n.matrixWorld),r[e].toSpace(z,B);let c=B.vertices.near,l=B.vertices.far;H.makeEmpty();for(let e=0;e<4;e++)H.expandByPoint(c[e]),H.expandByPoint(l[e]);H.getCenter(V),V.z=H.max.z+this.lightMargin,V.x=Math.floor(V.x/o)*o,V.y=Math.floor(V.y/s)*s,V.applyMatrix4(K),t.position.copy(V),t.target.position.copy(V),t.target.position.add(G),t.updateMatrixWorld(),t.target.updateMatrixWorld()}}dispose(){for(let e=0;e<this.lights.length;e++){let t=this.lights[e],n=t.parent;n!==null&&(n.remove(t.target),n.remove(t))}super.dispose()}},Y=`// Each corner's (distance back from the beak, distance out to the side, 1 if a wingtip),\r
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
`,tn=`@binding(0) @group(0) var<storage, read_write> triangleCount : array<u32, 2>;\r
@binding(1) @group(0) var<storage, read_write> birdDraws : array<vec4<u32>, 2>;\r
\r
@compute @workgroup_size(1)\r
fn main() {\r
  for (var list = 0u; list < 2u; list += 1u) {\r
    birdDraws[list].x = triangleCount[list] * 3u;\r
    triangleCount[list] = 0u;\r
  }\r
}\r
`,nn=`@binding(0) @group(0) var<uniform> params : Params;\r
@binding(1) @group(0) var<storage, read> boids : array<PackedBoid>;\r
@binding(2) @group(0) var<storage, read_write> triangles : array<u32>;\r
@binding(3) @group(0) var<storage, read_write> triangleCount : array<atomic<u32>, 2>;\r
@binding(4) @group(0) var<storage, read_write> shadowDepth : array<atomic<u32>>;\r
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
fn drawShadow(a: vec3<f32>, b: vec3<f32>, c: vec3<f32>) {\r
  let first = max(ceil(min(a.xy, min(b.xy, c.xy)) - 0.5), vec2<f32>());\r
  let last = min(floor(max(a.xy, max(b.xy, c.xy)) - 0.5), params.shadowSize - 1.0);\r
  let ab = b - a;\r
  let ac = c - a;\r
  let area = ab.x * ac.y - ab.y * ac.x;\r
  if (any(first > last) || !(abs(area) > 0.0)) {\r
    return;\r
  }\r
\r
  let toB = vec2<f32>(ac.y, -ac.x) / area;\r
  let toC = vec2<f32>(-ab.y, ab.x) / area;\r
  let slope = toB * ab.z + toC * ac.z;\r
  var texel = first;\r
  let texels = u32((last.x - first.x + 1.0) * (last.y - first.y + 1.0)) & 0xffffu;\r
  for (var t = 0u; t < texels; t += 1u) {\r
    let offset = texel + 0.5 - a.xy;\r
    let weights = vec2<f32>(dot(offset, toB), dot(offset, toC));\r
    if (min(weights.x, weights.y) >= 0.0 && weights.x + weights.y <= 1.0) {\r
      let slot = u32(texel.y) * u32(params.shadowSize.x) + u32(texel.x);\r
      atomicMax(&shadowDepth[slot], bitcast<u32>(saturate(a.z + dot(offset, slope))));\r
    }\r
    texel.x += 1.0;\r
    if (texel.x > last.x) {\r
      texel = vec2<f32>(first.x, texel.y + 1.0);\r
    }\r
  }\r
}\r
\r
fn toPixels(corner: vec3<f32>) -> vec3<f32> {\r
  return (params.worldToPixel * vec4<f32>(corner, 1.0)).xyw;\r
}\r
\r
fn toTexels(corner: vec3<f32>) -> vec3<f32> {\r
  return (params.worldToShadow * vec4<f32>(corner, 1.0)).xyz;\r
}\r
\r
var<workgroup> groupTriangles : array<atomic<u32>, 2>;\r
var<workgroup> groupFirst : vec2<u32>;\r
\r
@compute @workgroup_size(boidBlockSize)\r
fn main(@builtin(global_invocation_id) id : vec3<u32>, @builtin(local_invocation_index) localID : u32) {\r
  let i = getBoidIndex(id);\r
  var visible = 0u;\r
  var isNear = false;\r
  if (i < params.numBoids) {\r
    let bird = unpackBoid(boids[i]);\r
    let pose = getBirdPose(bird.pos, bird.vel);\r
    for (var t = 0u; t < 3u; t += 1u) {\r
      let a = birdCorner(pose, t * 3u) * birdScale + bird.pos;\r
      let b = birdCorner(pose, t * 3u + 1u) * birdScale + bird.pos;\r
      let c = birdCorner(pose, t * 3u + 2u) * birdScale + bird.pos;\r
      if (coversPixel(toPixels(a), toPixels(b), toPixels(c))) {\r
        visible |= 1u << t;\r
      }\r
      if (params.shadowSize.x > 0.0) {\r
        drawShadow(toTexels(a), toTexels(b), toTexels(c));\r
      }\r
    }\r
    let shadowPos = toTexels(bird.pos);\r
    isNear = all(shadowPos > params.nearMin) && all(shadowPos.xy < params.nearMax) &&\r
      all(bird.pos * vec3<f32>(1.0, 1.0, -1.0) > params.nearCorner);\r
  }\r
\r
  var slot = vec2<u32>();\r
  if (visible != 0u) {\r
    slot.x = atomicAdd(&groupTriangles[0], countOneBits(visible));\r
  }\r
  if (isNear) {\r
    slot.y = atomicAdd(&groupTriangles[1], 3u);\r
  }\r
  workgroupBarrier();\r
  if (localID == 0u) {\r
    groupFirst.x = atomicAdd(&triangleCount[0], atomicLoad(&groupTriangles[0]));\r
    groupFirst.y = atomicAdd(&triangleCount[1], atomicLoad(&groupTriangles[1]));\r
  }\r
  workgroupBarrier();\r
  slot += groupFirst + vec2<u32>(0u, params.numBoids * 3u);\r
  for (var t = 0u; t < 3u; t += 1u) {\r
    if ((visible & (1u << t)) != 0u) {\r
      triangles[slot.x] = i * 3u + t;\r
      slot.x += 1u;\r
    }\r
    if (isNear) {\r
      triangles[slot.y] = i * 3u + t;\r
      slot.y += 1u;\r
    }\r
  }\r
}\r

${Y}`,rn={label:`3d`,include:`// Shared by every 3D kernel\r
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
@binding(1) @group(0) var<storage, read_write> boidsIn : array<PackedBoid>;\r
@binding(2) @group(0) var<storage, read_write> cells : array<u32>;\r
@binding(3) @group(0) var<storage, read_write> gridOffsetsIn : array<atomic<u32>>;\r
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
  boidsIn[index] = packBoid(boid);\r
\r
  let cell = getGridID(boid.pos);\r
  cells[index] = cell;\r
  atomicAdd(&gridOffsetsIn[cell], 1u);\r
}\r
`,boids:`@binding(0) @group(0) var<uniform> params : Params;\r
@binding(1) @group(0) var<storage, read> boidsIn : array<PackedBoid>;\r
@binding(2) @group(0) var<storage, read_write> boidsOut : array<PackedBoid>;\r
@binding(3) @group(0) var<storage, read> cells : array<u32>;\r
@binding(4) @group(0) var<storage, read_write> nextCells : array<u32>;\r
@binding(5) @group(0) var<storage, read> gridOffsets : array<u32>;\r
@binding(6) @group(0) var<storage, read_write> nextOffsets : array<atomic<u32>>;\r
@binding(7) @group(0) var<storage, read_write> gridOffsetsIn : array<atomic<u32>>;\r
\r
alias BoidVector = vec3<f32>;\r
const rowCount = 9u;\r
const zRadius = 1;\r
\r
// Neighbour rows staged once per group, as (pos, pull.x) and pull.yz\r
var<workgroup> tilePosPullX : array<vec4<f32>, tileSlots>;\r
var<workgroup> tilePullYZ : array<vec2<f32>, tileSlots>;\r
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
  let speed = max(length((*boid).vel), 1e-20);\r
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
fn moved(boid: Boid, dt: f32) -> BoidVector {\r
  return clamp(boid.pos + boid.vel * dt, -params.gridEdge, params.gridEdge);\r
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
  let boid = unpackBoid(boidsIn[min(index, last)]);\r
  var next = boid;\r
\r
  mergedBehaviours(&next, localID);\r
  limitSpeed(&next);\r
  keepInBounds(&next);\r
\r
  if (index < params.numBoids) {\r
    let cell = cells[index];\r
    next.pos = moved(next, params.dt);\r
    if (getGridID(next.pos) != cell) {\r
      next.pos = moved(boid, params.dt);\r
    }\r
    let place = atomicSub(&nextOffsets[cell], 1u) - 1u;\r
    boidsOut[place] = packBoid(next);\r
    let nextCell = getGridID(moved(next, params.nextDt));\r
    nextCells[place] = nextCell;\r
    atomicAdd(&gridOffsetsIn[nextCell], 1u);\r
  }\r
}\r

${P}`,viewBindings:[],boidBytes:24,searchBlockSize:64,tileSize:219,boidLimitPerGroup:256},an=et(`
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
`),on=et(`
fn birdVertex(pos: vec3<f32>, vel: vec3<f32>, corner: u32) -> vec3<f32> {
  let world = birdCorner(getBirdPose(pos, vel), corner) * birdScale + pos;
  return vec3<f32>(world.xy, -world.z);
}
`,[st(Y)]),sn=(e,t,n,r)=>{let i=n?on:an,a=ut(e,`float`,t*6).toReadOnly(),o=n?9:3,s=O;r&&(s=ut(r,`uint`,t*6).toReadOnly().element(O.div(3)).mul(3).add(O.mod(3)));let c=s.div(o).mul(6),l=new ae({color:new f(1,.02,0),roughness:.5,metalness:0,side:2,flatShading:!0});return l.positionNode=i({pos:_(a.element(c),a.element(c.add(1)),a.element(c.add(2))),vel:_(a.element(c.add(3)),a.element(c.add(4)),a.element(c.add(5))),corner:s.mod(o)}),l},cn=(e,t,n)=>{let r=new l;r.allowOverride=!1,r.colorWrite=!1;let i=ct.xy.mul(v(1,-1)).add(.5),a=t.xy.add(i.mul(t.zw)).div(n);r.vertexNode=y(a.x.mul(2).sub(1),a.y.mul(-2).add(1),0,1);let o=x(S.sub(t.xy));return r.depthNode=e.element(o.y.mul(rt(t.z)).add(o.x)).oneMinus(),r},X=_(.45,.55,.71),ln=_(.65,.76,.88),un=_(.84,.92,.94),dn=_(.44,.42,.4),er=A(()=>{let e=T.y,t=w(0,.95,e.mul(.5).add(.5)),n=w(-.08,.02,e),r=E(t,.8),i=w(-.01,.05,e).mul(w(.08,.22,e).oneMinus()),a=N(ln,X,r),o=N(dn,a,n);return D(N(o,un,i.mul(.7)))})(),tr=new i(-.3213937660622072,-.7660444011712928,-.5566704252156701),nr=new f().setRGB(1,.95686275,.8392157,o),rr=Math.PI,ir=new f().setRGB(.36,.45,.62,o),ar=new f().setRGB(.3,.28,.26,o),or=Math.PI,sr=new i(1,1,-1),cr=8192,lr=3<<18,ur=1,dr=.6,ei=class extends en{updateBefore(e){let t=super.updateBefore(e);if(!e.renderer?.shadowMap.transmitted)for(let e of this.lights){let t=e.shadow?.map;t&&(t.texture.format=ce)}return t}place(){super.updateBefore({});for(let e of this.lights)e.shadow.updateMatrices(e)}},ti=async({device:e,renderer:n},l,f)=>{n.outputColorSpace=o,n.shadowMap.enabled=!0,n.shadowMap.type=1;let p=await tt(e,rn,{zBound:`f32`,gridDimZ:`u32`,worldToPixel:`mat4x4<f32>`,viewSize:`vec2<f32>`,nearPlane:`f32`,worldToShadow:`mat4x4<f32>`,shadowSize:`vec2<f32>`,nearMin:`vec3<f32>`,nearMax:`vec2<f32>`,nearCorner:`vec3<f32>`,gridEdge:`vec3<f32>`}),[ce,le]=await Promise.all([oe.create(e,`cullBirds`,`${nn}
${p.include}`,[`params`,`boids`,`triangles`,`triangleCount`,`shadowDepth`]),oe.create(e,`buildBirdArgs`,tn,[`triangleCount`,`birdDraws`])]),h=ie(e,8),_=e.createBuffer({size:32,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.INDIRECT|GPUBufferUsage.COPY_DST}),v=new ne(new Uint32Array(8),1);s(n,_,v);let et=le.createBindGroup({triangleCount:h,birdDraws:_}),rt=[],x=new r;x.backgroundNode=er;let S=new a(60,l.width/l.height,.3,1e3),C=new AbortController,w=nt(S,l,C.signal),T=new ee(nr,rr);T.position.copy(tr).negate(),T.castShadow=!0;let E=Math.min(cr,e.limits.maxTextureDimension2D);T.shadow.mapSize.set(E,E),T.shadow.bias=-1e-4,T.shadow.normalBias=.01,T.shadow.radius=2;let D=new ei(T,{cascades:2,mode:`custom`,customSplitsCallback:(e,t,n,r)=>{r.push(.2,1)}}),st=g(0),O=g(0),ct=it.sub(ot),k=at(ct.dot(ct).mul(st).add(O)),A=D;T.shadow.shadowNode=N(A,y(1,1,1,1),k);let lt=new d(ir,ar,or);for(let e of[T,lt])e.layers.enableAll();x.add(T,T.target,lt);let j=new t(1,1).rotateX(-Math.PI/2),M=new ae({color:0xffffff,roughness:.5,metalness:0}),P=new c(j,M);P.receiveShadow=!0,x.add(P);let F=new re,I=new re,L=new re;L.setDrawRange(0,3),L.setIndirect(v);let R=(e,t)=>{let n=new c(e,t);return n.frustumCulled=!1,n.castShadow=n.receiveShadow=!0,n.onBeforeShadow=(e,t,n,r,i,a)=>{a.colorWrite=!1,L.indirectOffset=16},n.onAfterShadow=()=>{L.indirectOffset=0},x.add(n),n},z=g(new te),B=ie(e,4),V=ut(s(n,B),`float`,E*E).toReadOnly(),H=new c(new t(1,1),cn(V,z,E));H.layers.set(ur),H.frustumCulled=!1,H.castShadow=!0,x.add(H);let U=f,W=0,G=!1,K=0,q=0,dt=[],J=[],en=[],Y=!0,an=()=>{for(let e=0;e<J.length;++e){let t=p.current===e;dt[e].visible=!Y&&t,en[e].visible=Y&&t,J[e].visible=Y&&t&&!G}},on=()=>{for(let e of[...dt,...J,...en])x.remove(e),e.material.dispose()},X=new u,ln=new u,un=()=>{S.updateMatrixWorld(),ln.copy(X).applyMatrix4(S.matrixWorldInverse);let e=Math.min(S.far,D.maxFar),t=S.near;for(let n=0;n<D.lights.length;n++){let r=S.near+D.breaks[n]*(e-S.near),i=D.lights[n].shadow;i.autoUpdate=-ln.min.z>=t&&-ln.max.z<=r,t=r}},dn=e=>{let t=e*6.5;D.maxFar=t,D.lightMargin=e*4;for(let{shadow:e}of D.lights)e.camera.far=D.lightMargin+t*2;D.updateFrustums();let n=(.95*t)**2;st.value=1/(t**2-n),O.value=-n*st.value},ti=t=>{B.destroy(),B=ie(e,t*4),V.value=s(n,B),rt=p.boidBuffers.map((e,t)=>ce.createBindGroup({params:p.params.buffer,boids:e,triangles:p.boidBuffers[1-t],triangleCount:h,shadowDepth:B}))},ni=()=>{let t=Math.max(1,U**(1/3)/7.5+b);w.resetView(t*3.8),P.scale.set(t*4,1,t*4),P.position.y=-t-1,dn(t);let r=2*t-b,i=t-b,a=2*t-b,o=(Math.floor(r*2/de)+20)*2,c=Math.floor(i*2/de)+20,l=Math.floor(a*2/de)+20,u=ue(o,c,l);X.max.fromArray(u).addScalar(.1),X.min.copy(X.max).negate(),on(),p.setup(U,o*c*l,{xBound:r,yBound:i,zBound:a,gridDimX:o,gridDimY:c,gridDimZ:l,gridEdge:u}),F.setDrawRange(0,U*3),I.setDrawRange(0,U*9);let d=p.boidBuffers.map(e=>s(n,e)),ee=(e,t)=>d.map(n=>R(e,sn(n,U,t)));dt=ee(F,!1),J=ee(I,!0);for(let e of J)e.layers.set(ur);en=d.map((e,t)=>R(L,sn(e,U,!0,d[1-t]))),e.queue.writeBuffer(_,0,new Uint32Array([0,1,0,0,0,1,U*9,0])),G=U>lr&&e.limits.maxStorageBufferBindingSize>=E*E*4,H.visible=G,ti(1),an()},ri=new m,Z=new m,Q=new u,ii=new i,$=new i,ai=()=>{D.place();let[e,t]=D.lights.map(e=>e.shadow);Z.makeScale(E,-E,-1).setPosition(0,E,1).multiply(t.matrix);let n=G&&t.autoUpdate?E:0;Q.copy(X).applyMatrix4(Z),Q.getSize($);let r=Math.min(Math.ceil($.x)+1,n),i=Math.min(Math.ceil($.y)+1,n),a=se.clamp(Math.floor(Q.min.x),0,E-r),o=se.clamp(Math.floor(Q.min.y),0,E-i);if(z.value.set(a,o,r,i),Z.premultiply(new m().makeTranslation(-a,-o,0)),Q.makeEmpty(),ii.setScalar(1/0),e.autoUpdate){let{vertices:e}=D.frustums[0];for(let t of[...e.near,...e.far])$.copy(t).applyMatrix4(S.matrixWorld),ii.min($),Q.expandByPoint($.applyMatrix4(Z));let{left:n,right:r,top:i,bottom:a,near:o,far:s}=t.camera;$.set(E/(r-n),E/(i-a),1/(s-o)),Q.expandByVector($.multiplyScalar(dr))}let{params:s}=p;s.set(`worldToShadow`,Z.scale(sr).elements),s.set(`shadowSize`,[r,i]),s.set(`nearMin`,Q.min.toArray()),s.set(`nearMax`,[Q.max.x,Q.max.y]),s.set(`nearCorner`,ii.subScalar(dr).toArray())},oi=e=>{ri.makeScale(K/2,q/2,1).setPosition(K/2,q/2,0).multiply(S.projectionMatrix).multiply(S.matrixWorldInverse).scale(sr),p.params.set(`worldToPixel`,ri.elements),p.params.set(`viewSize`,[K,q]),p.params.set(`nearPlane`,S.near),ai(),p.params.update();let t=z.value.z*z.value.w;B.size<t*4&&ti((t-1|8388607)+1),e.clearBuffer(B,0,t*4);let n=e.beginComputePass();ce.dispatch(n,rt[p.current],...p.boidGroups),le.dispatch(n,et,1),n.end()};return n.render(x,S),ni(),{boidLimit:p.boidLimit,frame:t=>{W>0&&(U=W,W=0,ni()),(l.width!==K||l.height!==q)&&(K=l.width,q=l.height,S.aspect=K/q,S.updateProjectionMatrix(),D.updateFrustums()),w.update(t),un();let r=e.createCommandEncoder();p.encode(r,t),Y&&oi(r),D.lights[1].shadow.camera.layers.set(Y?ur:0),e.queue.submit([r.finish()]),an(),n.render(x,S)},setNumBoids:e=>{W=Math.min(e,p.boidLimit)},setBirds:e=>{Y=e},dispose:()=>{C.abort(),on(),_.destroy(),h.destroy(),B.destroy(),H.geometry.dispose(),H.material.dispose(),p.dispose();for(let e of D.lights)e.shadow.dispose();D.dispose(),T.shadow.dispose(),j.dispose(),M.dispose(),F.dispose(),I.dispose(),L.dispose()}}};export{ti as createSim};