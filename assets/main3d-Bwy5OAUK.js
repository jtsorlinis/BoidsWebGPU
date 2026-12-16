import{C as e,D as t,E as n,O as r,S as i,T as a,_ as o,a as s,b as c,f as l,g as u,h as ee,k as d,m as f,o as te,p as ne,s as p,u as m,w as re,x as h,y as g}from"./gpu-B1vtX738.js";import{A as _,D as v,E as y,F as ie,M as b,N as x,O as S,S as C,T as w,_ as T,a as E,b as D,c as O,d as k,f as A,h as ae,i as j,j as oe,k as M,l as N,m as P,n as F,o as I,p as L,r as se,s as R,t as z,u as ce,v as le,x as B,y as V}from"./three.tsl-B__VN48p.js";var H=new c,U=class e{constructor(e){e||={},this.zNear=e.webGL===!0?-1:0,this.zFar=1,this.vertices={near:[new r,new r,new r,new r],far:[new r,new r,new r,new r]},e.projectionMatrix!==void 0&&this.setFromProjectionMatrix(e.projectionMatrix,e.maxFar||1e4),e.reversedDepth===!0&&(this.zNear=1,this.zFar=0)}setFromProjectionMatrix(e,t){let n=this.zNear,r=this.zFar,i=e.elements[11]===0;return H.copy(e).invert(),this.vertices.near[0].set(1,1,n),this.vertices.near[1].set(1,-1,n),this.vertices.near[2].set(-1,-1,n),this.vertices.near[3].set(-1,1,n),this.vertices.near.forEach(function(e){e.applyMatrix4(H)}),this.vertices.far[0].set(1,1,r),this.vertices.far[1].set(1,-1,r),this.vertices.far[2].set(-1,-1,r),this.vertices.far[3].set(-1,1,r),this.vertices.far.forEach(function(e){e.applyMatrix4(H);let n=Math.abs(e.z);i?e.z*=Math.min(t/n,1):e.multiplyScalar(Math.min(t/n,1))}),this.vertices}split(t,n){for(;t.length>n.length;)n.push(new e);n.length=t.length;let r=this.vertices.near[0].z,i=this.vertices.far[0].z;for(let e=0;e<t.length;e++){let a=n[e];if(e===0)for(let e=0;e<4;e++)a.vertices.near[e].copy(this.vertices.near[e]);else{let n=(t[e-1]*i-r)/(i-r);for(let e=0;e<4;e++)a.vertices.near[e].lerpVectors(this.vertices.near[e],this.vertices.far[e],n)}if(e===t.length-1)for(let e=0;e<4;e++)a.vertices.far[e].copy(this.vertices.far[e]);else{let n=(t[e]*i-r)/(i-r);for(let e=0;e<4;e++)a.vertices.far[e].lerpVectors(this.vertices.near[e],this.vertices.far[e],n)}}}toSpace(e,t){for(let n=0;n<4;n++)t.vertices.near[n].copy(this.vertices.near[n]).applyMatrix4(e),t.vertices.far[n].copy(this.vertices.far[n]).applyMatrix4(e)}},W=new c,G=new U,K=new r,q=new l,J=[],Y=[],X=new r,Z=new c,Q=new c,$=new r(0,1,0),ue=class extends i{constructor(){super(),this.target=new i}},de=class extends m{constructor(e,t={}){super(e),this.camera=null,this.cascades=t.cascades||3,this.maxFar=t.maxFar||1e5,this.mode=t.mode||`practical`,this.lightMargin=t.lightMargin||200,this.customSplitsCallback=t.customSplitsCallback,this.fade=!1,this.breaks=[],this._cascades=[],this.mainFrustum=null,this.frustums=[],this.lights=[],this._shadowNodes=[]}_init({camera:e,renderer:n}){this.camera=e;let r={webGL:n.coordinateSystem===d,reversedDepth:n.reversedDepthBuffer};this.mainFrustum=new U(r);let i=this.light;for(let e=0;e<this.cascades;e++){let n=new ue;n.castShadow=!0;let r=i.shadow.clone();r.bias*=e+1,this.lights.push(n),n.shadow=r,this._shadowNodes.push(le(n,r)),this._cascades.push(new t)}this.updateFrustums()}_initCascades(){let e=this.camera;e.updateProjectionMatrix(),this.mainFrustum.setFromProjectionMatrix(e.projectionMatrix,this.maxFar),this.mainFrustum.split(this.breaks,this.frustums)}_getBreaks(){let e=this.camera,t=Math.min(e.far,this.maxFar);switch(this.breaks.length=0,this.mode){case`uniform`:n(this.cascades,e.near,t,this.breaks);break;case`logarithmic`:r(this.cascades,e.near,t,this.breaks);break;case`practical`:i(this.cascades,e.near,t,.5,this.breaks);break;case`custom`:this.customSplitsCallback===void 0&&console.error(`CSM: Custom split scheme callback not defined.`),this.customSplitsCallback(this.cascades,e.near,t,this.breaks)}function n(e,t,n,r){for(let i=1;i<e;i++)r.push((t+(n-t)*i/e)/n);r.push(1)}function r(e,t,n,r){for(let i=1;i<e;i++)r.push(t*(n/t)**(i/e)/n);r.push(1)}function i(e,t,i,a,o){J.length=0,Y.length=0,r(e,t,i,Y),n(e,t,i,J);for(let t=1;t<e;t++)o.push(g.lerp(J[t-1],Y[t-1],a));o.push(1)}}_setLightBreaks(){for(let e=0,t=this.cascades;e<t;e++){let t=this.breaks[e],n=this.breaks[e-1]||0;this._cascades[e].set(n,t)}}_updateShadowBounds(){let e=this.frustums;for(let t=0;t<e.length;t++){let e=this.lights[t].shadow.camera,n=this.frustums[t],r=n.vertices.near,i=n.vertices.far,a=i[0],o;o=a.distanceTo(i[2])>a.distanceTo(r[2])?i[2]:r[2];let s=a.distanceTo(o);if(this.fade){let e=this.camera,t=Math.max(e.far,this.maxFar),r=.25*(n.vertices.far[0].z/(t-e.near))**2*(t-e.near);s+=r}e.left=-s/2,e.right=s/2,e.top=s/2,e.bottom=-s/2,e.updateProjectionMatrix()}}updateFrustums(){this._getBreaks(),this._initCascades(),this._updateShadowBounds(),this._setLightBreaks()}_setupFade(){let e=A(`camera.near`,`float`,this).setGroup(L),t=A(`_cascades`,`vec2`,this).setGroup(L).setName(`cascades`),n=C(`float`).setGroup(L).setName(`shadowFar`).onRenderUpdate(()=>Math.min(this.maxFar,this.camera.far)),r=M(N.z,e,n).toVar(`linearDepth`),i=this.cascades-1;return z(e=>{this.setupShadowPosition(e);let n=v(1,1,1,1).toVar(`shadowValue`),a=w().toVar(`cascade`),o=j().toVar(`cascadeCenter`),s=j().toVar(`margin`),c=j().toVar(`csmX`),l=j().toVar(`csmY`);for(let e=0;e<this.cascades;e++){let u=e===i;a.assign(t.element(e)),o.assign(a.x.add(a.y).div(2));let ee=r.lessThan(o).select(a.x,a.y);s.assign(j(.25).mul(ee.pow(2))),c.assign(a.x.sub(s.div(2))),u?l.assign(a.y):l.assign(a.y.add(s.div(2)));let d=r.greaterThanEqual(c).and(r.lessThanEqual(l));F(d,()=>{let t=I(r.sub(c),l.sub(r)).toVar().div(s).clamp(0,1);e===0&&(t=r.greaterThan(o).select(t,1)),n.subAssign(this._shadowNodes[e].oneMinus().mul(t))})}return n})()}_setupStandard(){let e=A(`camera.near`,`float`,this).setGroup(L),t=A(`_cascades`,`vec2`,this).setGroup(L).setName(`cascades`),n=C(`float`).setGroup(L).setName(`shadowFar`).onRenderUpdate(()=>Math.min(this.maxFar,this.camera.far)),r=M(N.z,e,n).toVar(`linearDepth`);return z(e=>{this.setupShadowPosition(e);let n=v(1,1,1,1).toVar(`shadowValue`),i=w().toVar(`cascade`);for(let e=0;e<this.cascades;e++)i.assign(t.element(e)),F(r.greaterThanEqual(i.x).and(r.lessThanEqual(i.y)),()=>{n.assign(this._shadowNodes[e])});return n})()}build(e){return e.addSequentialNode(this),super.build(e)}setup(e){return this.camera===null&&this._init(e),this.fade===!0?this._setupFade():this._setupStandard()}updateBefore(){let e=this.light,t=e.parent,n=this.camera,r=this.frustums;for(let e=0;e<this.lights.length;e++){let n=this.lights[e];n.parent===null&&(t.add(n.target),t.add(n))}X.subVectors(e.target.position,e.position).normalize(),Z.lookAt(e.position,e.target.position,$),Q.copy(Z).invert();for(let e=0;e<r.length;e++){let t=this.lights[e],i=t.shadow,a=i.camera,o=(a.right-a.left)/i.mapSize.width,s=(a.top-a.bottom)/i.mapSize.height;W.multiplyMatrices(Q,n.matrixWorld),r[e].toSpace(W,G);let c=G.vertices.near,l=G.vertices.far;q.makeEmpty();for(let e=0;e<4;e++)q.expandByPoint(c[e]),q.expandByPoint(l[e]);q.getCenter(K),K.z=q.max.z+this.lightMargin,K.x=Math.floor(K.x/o)*o,K.y=Math.floor(K.y/s)*s,K.applyMatrix4(Z),t.position.copy(K),t.target.position.copy(K),t.target.position.add(X),t.updateMatrixWorld(),t.target.updateMatrixWorld()}}dispose(){for(let e=0;e<this.lights.length;e++){let t=this.lights[e],n=t.parent;n!==null&&(n.remove(t.target),n.remove(t))}super.dispose()}},fe={label:`3d`,include:`// Shared by every 3D kernel

struct Boid3d {
  pos : vec3<f32>,
  vel : vec3<f32>,
};

// vec3s are 16 byte aligned in storage, so boids are stored as 6 floats
// (24 bytes instead of 32) and unpacked into Boid3d
struct PackedBoid {
  posX : f32,
  posY : f32,
  posZ : f32,
  velX : f32,
  velY : f32,
  velZ : f32,
};

fn unpackBoid(boid: PackedBoid) -> Boid3d {
  return Boid3d(
    vec3<f32>(boid.posX, boid.posY, boid.posZ),
    vec3<f32>(boid.velX, boid.velY, boid.velZ),
  );
}

fn packBoid(boid: Boid3d) -> PackedBoid {
  return PackedBoid(boid.pos.x, boid.pos.y, boid.pos.z, boid.vel.x, boid.vel.y, boid.vel.z);
}

// Shared so every kernel that bins a boid gets the exact same cell
fn getGridID(pos: vec3<f32>) -> u32 {
  let x = i32(floor(pos.x * params.gridInverseCellSize * 2.0)) + i32(params.gridDimX / 2u);
  let y = i32(floor(pos.y * params.gridInverseCellSize)) + i32(params.gridDimY / 2u);
  let z = i32(floor(pos.z * params.gridInverseCellSize)) + i32(params.gridDimZ / 2u);
  return params.gridDimX * params.gridDimY * u32(z) + params.gridDimX * u32(y) + u32(x);
}
`,generateBoids:`@binding(0) @group(0) var<uniform> params : Params;
@binding(1) @group(0) var<storage, read_write> boids : array<PackedBoid>;
@binding(2) @group(0) var<storage, read_write> gridOffsetsIn : array<atomic<u32>>;
@binding(3) @group(0) var<storage, read_write> grid : array<u32>;

@compute @workgroup_size(boidBlockSize)
fn main(@builtin(global_invocation_id) GlobalInvocationID : vec3<u32>) {
  let index = getBoidIndex(GlobalInvocationID);

  if (index >= params.numBoids) {
    return;
  }

  let base = params.rngSeed + index * 6u;
  let boid = Boid3d(
    vec3<f32>(
      rand_pcg(base, -params.xBound, params.xBound),
      rand_pcg(base + 1u, -params.yBound, params.yBound),
      rand_pcg(base + 2u, -params.zBound, params.zBound),
    ),
    vec3<f32>(
      rand_pcg(base + 3u, -params.maxSpeed, params.maxSpeed),
      rand_pcg(base + 4u, -params.maxSpeed, params.maxSpeed),
      rand_pcg(base + 5u, -params.maxSpeed, params.maxSpeed),
    ),
  );
  boids[index] = packBoid(boid);

  // Bin into the first frame's grid, after that the boids kernel keeps it up to date
  let cell = getGridID(boid.pos);
  grid[index] = packSlot(cell, atomicAdd(&gridOffsetsIn[cell], 1u));
}
`,boids:`@binding(0) @group(0) var<uniform> params : Params;
@binding(1) @group(0) var<storage, read> boidsIn : array<PackedBoid>;
@binding(2) @group(0) var<storage, read_write> boidsOut : array<PackedBoid>;
@binding(3) @group(0) var<storage, read> sortedIndices : array<u32>;
@binding(4) @group(0) var<storage, read> gridOffsets : array<u32>;
@binding(5) @group(0) var<storage, read_write> gridOffsetsIn : array<atomic<u32>>;
@binding(6) @group(0) var<storage, read_write> grid : array<u32>;
@binding(7) @group(0) var<storage, read_write> shadowDraw : array<u32>;

// Neighbour rows staged once per group, as (pos, vel.x) and vel.yz
var<workgroup> tilePosVelX : array<vec4<f32>, tileSize>;
var<workgroup> tileVelYZ : array<vec2<f32>, tileSize>;

fn addNeighbour(pos: vec3<f32>, otherPos: vec3<f32>, otherVel: vec3<f32>, center: ptr<function, vec3<f32>>, close: ptr<function, vec3<f32>>, avgVel: ptr<function, vec3<f32>>, neighbours: ptr<function, u32>) {
  let diff = pos - otherPos;
  let distSq = dot(diff, diff);
  if (distSq < params.visualRangeSq && distSq > 0.0) {
    if (distSq < params.minDistanceSq) {
      *close += diff * (1.0 / distSq - params.invMinDistanceSq);
    }
    *center += otherPos;
    *avgVel += otherVel;
    *neighbours += 1u;
  }
}

fn mergedBehaviours(boid: ptr<function, Boid3d>, localID: u32) {
  var center : vec3<f32> = vec3<f32>();
  var close : vec3<f32> = vec3<f32>();
  var avgVel : vec3<f32> = vec3<f32>();
  var neighbours: u32 = 0u;

  let pos = (*boid).pos;
  let cell = getGridID(pos);
  let cells = groupCells(cell, localID);
  let zStep = i32(params.gridDimX * params.gridDimY);

  // Loop around own cell (3x3x3 neighborhood). The group's boids are sorted
  // by cell, so each row they search together is one run of sorted indices,
  // whose boids are staged into the tile when they fit
  for (var z: i32 = -1; z <= 1; z += 1) {
    for (var y: i32 = -1; y <= 1; y += 1) {
      let row = u32(z * zStep + y * i32(params.gridDimX));
      let start = gridOffsets[cell + row - 2u];
      let end = gridOffsets[cell + row + 3u];
      let tileStart = gridOffsets[cells.x + row - 2u];
      let tileCount = gridOffsets[cells.y + row + 3u] - tileStart;
      let tiled = tileCount <= tileSize;

      // Wait for readers before reusing the tile. The first row has none.
      if (z != -1 || y != -1) {
        workgroupBarrier();
      }
      if (tiled) {
        for (var s = 0u; s < stagePasses; s += 1u) {
          let k = localID + s * searchBlockSize;
          if (k < tileCount) {
            let other = unpackBoid(boidsIn[sortedIndices[tileStart + k]]);
            tilePosVelX[k] = vec4<f32>(other.pos, other.vel.x);
            tileVelYZ[k] = other.vel.yz;
          }
        }
      }
      workgroupBarrier();

      if (tiled) {
        var j = start - tileStart;
        let tileEnd = end - tileStart;
        for (; j + 3u < tileEnd; j += 4u) {
          let o0 = tilePosVelX[j];
          let o1 = tilePosVelX[j + 1u];
          let o2 = tilePosVelX[j + 2u];
          let o3 = tilePosVelX[j + 3u];
          let v0 = tileVelYZ[j];
          let v1 = tileVelYZ[j + 1u];
          let v2 = tileVelYZ[j + 2u];
          let v3 = tileVelYZ[j + 3u];
          addNeighbour(pos, o0.xyz, vec3<f32>(o0.w, v0), &center, &close, &avgVel, &neighbours);
          addNeighbour(pos, o1.xyz, vec3<f32>(o1.w, v1), &center, &close, &avgVel, &neighbours);
          addNeighbour(pos, o2.xyz, vec3<f32>(o2.w, v2), &center, &close, &avgVel, &neighbours);
          addNeighbour(pos, o3.xyz, vec3<f32>(o3.w, v3), &center, &close, &avgVel, &neighbours);
        }
        // Up to 3 are left. Reading all 3 slots and testing the ones past the
        // end as the boid itself, which is never a neighbour, avoids a branch
        let last = tileEnd - 1u;
        let j0 = min(j, last);
        let j1 = min(j + 1u, last);
        let j2 = min(j + 2u, last);
        let o0 = tilePosVelX[j0];
        let o1 = tilePosVelX[j1];
        let o2 = tilePosVelX[j2];
        addNeighbour(pos, select(pos, o0.xyz, j < tileEnd), vec3<f32>(o0.w, tileVelYZ[j0]), &center, &close, &avgVel, &neighbours);
        addNeighbour(pos, select(pos, o1.xyz, j + 1u < tileEnd), vec3<f32>(o1.w, tileVelYZ[j1]), &center, &close, &avgVel, &neighbours);
        addNeighbour(pos, select(pos, o2.xyz, j + 2u < tileEnd), vec3<f32>(o2.w, tileVelYZ[j2]), &center, &close, &avgVel, &neighbours);
      } else {
        var j = start;
        for (; j + 3u < end; j += 4u) {
          let o0 = unpackBoid(boidsIn[sortedIndices[j]]);
          let o1 = unpackBoid(boidsIn[sortedIndices[j + 1u]]);
          let o2 = unpackBoid(boidsIn[sortedIndices[j + 2u]]);
          let o3 = unpackBoid(boidsIn[sortedIndices[j + 3u]]);
          addNeighbour(pos, o0.pos, o0.vel, &center, &close, &avgVel, &neighbours);
          addNeighbour(pos, o1.pos, o1.vel, &center, &close, &avgVel, &neighbours);
          addNeighbour(pos, o2.pos, o2.vel, &center, &close, &avgVel, &neighbours);
          addNeighbour(pos, o3.pos, o3.vel, &center, &close, &avgVel, &neighbours);
        }
        for (; j < end; j += 1u) {
          let other = unpackBoid(boidsIn[sortedIndices[j]]);
          addNeighbour(pos, other.pos, other.vel, &center, &close, &avgVel, &neighbours);
        }
      }
    }
  }

  if (neighbours > 0u) {
    let invNeighbours = 1.0 / f32(neighbours);
    center *= invNeighbours;
    avgVel *= invNeighbours;
    (*boid).vel += (center - (*boid).pos) * (params.cohesionFactor * params.dt);
    (*boid).vel += (avgVel - (*boid).vel) * (params.alignmentFactor * params.dt);
  }

  (*boid).vel += close * (params.separationFactor * params.dt);
}

fn limitSpeed(boid: ptr<function, Boid3d>) {
  let speed = length((*boid).vel);
  let clampedSpeed = clamp(speed, params.minSpeed, params.maxSpeed);
  (*boid).vel *= clampedSpeed / speed;
}

fn keepInBounds(boid: ptr<function, Boid3d>) {
  let bounds = vec3<f32>(params.xBound, params.yBound, params.zBound);
  let outside = step(bounds, abs((*boid).pos));
  (*boid).vel -= sign((*boid).pos) * outside * (params.turnSpeed * params.dt);
}

@compute @workgroup_size(searchBlockSize)
fn main(@builtin(workgroup_id) GroupID : vec3<u32>, @builtin(local_invocation_index) localID : u32) {
  let first = (GroupID.y * params.updateGroupsX + GroupID.x) * searchBlockSize;
  if (first >= params.numBoids) {
    return;
  }

  // Threads past the last boid still take part in the staging, as copies of the last boid
  let last = min(first + searchBlockSize, params.numBoids) - 1u;
  let index = first + localID;
  var boid = unpackBoid(boidsIn[sortedIndices[min(index, last)]]);

  mergedBehaviours(&boid, localID);
  limitSpeed(&boid);
  keepInBounds(&boid);

  boid.pos += boid.vel * params.dt;

  // Written in cell order, so next frame's neighbour reads stay close together
  if (index < params.numBoids) {
    boidsOut[index] = packBoid(boid);

    // Bin the boid into next frame's grid, saving a separate update grid pass
    let cell = getGridID(boid.pos);
    grid[index] = packSlot(cell, atomicAdd(&gridOffsetsIn[cell], 1u));
  }

  // The output is in the input grid's cell order, with z as the major axis.
  // Round up to whole instances so we only omit entire out-of-range batches.
  if (index == 0u) {
    var count = params.numBoids;
    let plane = i32(floor(params.shadowZ * params.gridInverseCellSize)) + i32(params.gridDimZ / 2u) + 1;
    if (plane < i32(params.gridDimZ)) {
      count = gridOffsets[u32(max(0, plane)) * params.gridDimX * params.gridDimY];
    }
    shadowDraw[0] = birdsPerInstance * 9u;
    shadowDraw[1] = (count + birdsPerInstance - 1u) / birdsPerInstance;
  }
}

const birdsPerInstance = 256u;`,viewBindings:[`shadowDraw`],boidBytes:24,searchBlockSize:64,tileSize:222,boidLimitPerGroup:256},pe=_(`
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
`),me=_(`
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
`),he=(e,t,n)=>{let r=n?me:pe,i=D(e,`float`,t*6).toReadOnly(),a=n?9:3,o=n?E.mul(2304).add(S):S;if(n&&t%256!=0){let e=C(t*a,`uint`);o=T(o.lessThan(e),o,B(0))}let s=o.div(a).mul(6),c=new p({color:new f(1,.02,0),roughness:.5,metalness:0,side:2,flatShading:!0});return c.positionNode=r({pos:y(i.element(s),i.element(s.add(1)),i.element(s.add(2))),vel:y(i.element(s.add(3)),i.element(s.add(4)),i.element(s.add(5))),corner:o.mod(a)}),c},ge=y(.45,.55,.71),_e=y(.65,.76,.88),ve=y(.84,.92,.94),ye=y(.44,.42,.4),be=z(()=>{let e=O.y,t=V(0,.95,e.mul(.5).add(.5)),n=V(-.08,.02,e),r=k(t,.8),i=V(-.01,.05,e).mul(V(.08,.22,e).oneMinus()),a=R(_e,ge,r),o=R(ye,a,n);return P(R(o,ve,i.mul(.7)))})(),xe=new r(-.3213937660622072,-.7660444011712928,-.5566704252156701),Se=new f().setRGB(1,.95686275,.8392157,a),Ce=Math.PI,we=new f().setRGB(.36,.45,.62,a),Te=new f().setRGB(.3,.28,.26,a),Ee=Math.PI,De=8192,Oe=async({device:t,renderer:r},i,c)=>{r.outputColorSpace=a,r.shadowMap.enabled=!0,r.shadowMap.type=1;let d=await oe(t,fe,{zBound:`f32`,gridDimZ:`u32`,shadowZ:`f32`}),f=t.createBuffer({size:20,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.INDIRECT}),m=new te(new Uint32Array(5),1);s(r,f,m),d.setViewBuffers({shadowDraw:f});let g=new n;g.backgroundNode=be;let _=new e(60,i.width/i.height,.3,1e3),y=new AbortController,S=ie(_,i,y.signal),w=new ee(Se,Ce);w.position.copy(xe).negate(),w.castShadow=!0;let T=Math.min(De,t.limits.maxTextureDimension2D);w.shadow.mapSize.set(T,T),w.shadow.bias=-1e-4,w.shadow.normalBias=.01,w.shadow.radius=2;let E=new de(w,{cascades:2,mode:`custom`,customSplitsCallback:(e,t,n,r)=>{r.push(.2,1)}}),D=C(0),O=C(0),k=ce.sub(se),A=ae(k.dot(k).mul(D).add(O)),j=E;w.shadow.shadowNode=R(j,v(1,1,1,1),A),g.add(w,w.target),g.add(new u(we,Te,Ee));let M=new re(1,1).rotateX(-Math.PI/2),N=new p({color:16777215,roughness:.5,metalness:0}),P=new h(M,N);P.receiveShadow=!0,g.add(P);let F=new ne,I=new o,L=2304,z=[];for(let e of[4,7])for(let t=0;t<256;++t)for(let n of[0,1,2,3,4,5,3,e,8])z.push(t*9+n);I.setIndex(z),I.setDrawRange(L,L);let le=(e,t)=>{let n=new h(t?I:F,e);return n.frustumCulled=!1,n.castShadow=n.receiveShadow=!0,n.onBeforeShadow=(e,n,r,i,a,o)=>{o.colorWrite=!1,t&&(a.setDrawRange(0,L),i===E.lights[0].shadow.camera&&a.setIndirect(m))},n.onAfterShadow=()=>{t&&(I.setIndirect(null),I.setDrawRange(L,L))},g.add(n),n},B=c,V=0,H=0,U=0,W=[],G=[],K=!0,q=()=>{for(let e=0;e<G.length;++e)G[e].visible=K&&d.current===e,W[e].visible=!K&&d.current===e},J=()=>{for(let e of[...W,...G])g.remove(e),e.material.dispose()},Y=new l,X=new l,Z=()=>{if(!E.camera)return;_.updateMatrixWorld(),X.copy(Y).applyMatrix4(_.matrixWorldInverse);let e=Math.min(_.far,E.maxFar),t=_.near;for(let n=0;n<E.lights.length;n++){let r=_.near+E.breaks[n]*(e-_.near),i=E.lights[n].shadow;if(i.autoUpdate=-X.min.z>=t&&-X.max.z<=r,n===0&&i.autoUpdate){let e=_.matrixWorld.elements,t=_.projectionMatrix.elements,n=e[10]+Math.abs(e[2]/t[0])+Math.abs(e[6]/t[5]),a=r*Math.max(0,n)-_.position.z,o=(i.camera.right-i.camera.left)/T;d.params.set(`shadowZ`,a+2+4*o)}t=r}},Q=e=>{let t=e*6.5;E.maxFar=t,E.lightMargin=e*4;let n=E.lightMargin+t*2;for(let{shadow:e}of[w,...E.lights])e.camera.far=n,e.camera.updateProjectionMatrix();let r=(.95*t)**2;D.value=1/(t**2-r),O.value=-r*D.value,E.camera&&E.updateFrustums()},$=()=>{let e=Math.max(1,B**(1/3)/7.5+b);S.resetView(e*3.8),P.scale.set(e*4,1,e*4),P.position.y=-e-1,Q(e);let t=2*e-b,n=e-b,i=2*e-b,a=(Math.floor(t*2/x)+20)*2,o=Math.floor(n*2/x)+20,c=Math.floor(i*2/x)+20;Y.max.set(a/4,o/2,c/2).multiplyScalar(x).addScalar(2),Y.min.copy(Y.max).negate(),J(),d.setup(B,a*o*c,{xBound:t,yBound:n,zBound:i,gridDimX:a,gridDimY:o,gridDimZ:c,shadowZ:c*x}),F.setDrawRange(0,B*3),I.instanceCount=Math.ceil(B/256);let l=d.boidBuffers.map(e=>s(r,e)),u=e=>l.map(t=>le(he(t,B,e),e));W=u(!1),G=u(!0),q()};return $(),{boidLimit:d.boidLimit,frame:e=>{V>0&&(B=V,V=0,$()),(i.width!==H||i.height!==U)&&(H=i.width,U=i.height,_.aspect=H/U,_.updateProjectionMatrix(),E.camera&&E.updateFrustums()),S.update(e),Z();let n=t.createCommandEncoder();d.encode(n,e),t.queue.submit([n.finish()]),q(),r.render(g,_)},setNumBoids:e=>{V=Math.min(e,d.boidLimit)},setBirds:e=>{K=e},dispose:()=>{y.abort(),J(),f.destroy(),d.dispose();for(let e of E.lights)e.shadow.dispose();E.dispose(),w.shadow.dispose(),M.dispose(),N.dispose(),F.dispose(),I.dispose()}}};export{Oe as createSim};