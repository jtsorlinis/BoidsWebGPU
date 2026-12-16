import{a as e,c as t,l as n,r,v as i}from"./gpu-B1vtX738.js";import{C as a,D as o,M as s,N as c,P as l,_ as u,b as d,g as f,j as p,t as m,w as h,x as g}from"./three.tsl-B__VN48p.js";var _={label:`2d`,include:`// Shared by every 2D kernel

struct Boid {
  pos : vec2<f32>,
  vel : vec2<f32>,
};

alias PackedBoid = vec4<f32>;

fn unpackBoid(boid: PackedBoid) -> Boid {
  return Boid(boid.xy, boid.zw);
}

fn packBoid(boid: Boid) -> PackedBoid {
  return vec4<f32>(boid.pos, boid.vel);
}

// Shared so every kernel that bins a boid gets the exact same cell
fn getGridID(pos: vec2<f32>) -> u32 {
  let x = i32(floor(pos.x * params.gridInverseCellSize * 2.0)) + i32(params.gridDimX / 2u);
  let y = i32(floor(pos.y * params.gridInverseCellSize)) + i32(params.gridDimY / 2u);
  return params.gridDimX * u32(y) + u32(x);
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

  let base = params.rngSeed + index * 4u;
  let boid = Boid(
    vec2<f32>(rand_pcg(base, -params.xBound, params.xBound), rand_pcg(base + 1u, -params.yBound, params.yBound)),
    vec2<f32>(rand_pcg(base + 2u, -params.maxSpeed, params.maxSpeed), rand_pcg(base + 3u, -params.maxSpeed, params.maxSpeed)),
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
// One packed rgba8 colour per pixel, rows from the bottom of the screen up.
// Cleared to 0 each frame, which the display draws as the background.
@binding(7) @group(0) var<storage, read_write> raster : array<u32>;

// Neighbour rows staged once per group, as (pos, vel)
var<workgroup> tile : array<vec4<f32>, tileSize>;

fn addNeighbour(pos: vec2<f32>, otherPos: vec2<f32>, otherVel: vec2<f32>, center: ptr<function, vec2<f32>>, close: ptr<function, vec2<f32>>, avgVel: ptr<function, vec2<f32>>, neighbours: ptr<function, u32>) {
  let diff = pos - otherPos;
  let distSq = dot(diff, diff);
  if (distSq < params.visualRangeSq && distSq > 0.0) {
    *center += otherPos;
    *avgVel += otherVel;
    *neighbours += 1u;
    if (distSq < minDistanceSq) {
      *close += diff * (1.0 / distSq - invMinDistanceSq);
    }
  }
}

fn mergedBehaviours(boid: ptr<function, Boid>, localID: u32) {
  var center : vec2<f32> = vec2<f32>();
  var close : vec2<f32> = vec2<f32>();
  var avgVel : vec2<f32> = vec2<f32>();
  var neighbours: u32 = 0u;

  let pos = (*boid).pos;
  let cell = getGridID(pos);
  let cells = groupCells(cell, localID);

  // Loop around own cell. The group's boids are sorted by cell, so each row
  // they search together is one run of sorted indices, whose boids are staged
  // into the tile when they fit
  for (var i: i32 = -1; i <= 1; i += 1) {
    let row = u32(i * i32(params.gridDimX));
    let start = gridOffsets[cell + row - 2u];
    let end = gridOffsets[cell + row + 3u];
    let tileStart = gridOffsets[cells.x + row - 2u];
    let tileCount = gridOffsets[cells.y + row + 3u] - tileStart;
    let tiled = tileCount <= tileSize;

    // Wait for readers before reusing the tile. The first row has none.
    if (i != -1) {
      workgroupBarrier();
    }
    if (tiled) {
      for (var s = 0u; s < stagePasses; s += 1u) {
        let k = localID + s * searchBlockSize;
        if (k < tileCount) {
          tile[k] = boidsIn[sortedIndices[tileStart + k]];
        }
      }
    }
    workgroupBarrier();

    if (tiled) {
      var j = start - tileStart;
      let tileEnd = end - tileStart;
      for (; j + 3u < tileEnd; j += 4u) {
        let o0 = tile[j];
        let o1 = tile[j + 1u];
        let o2 = tile[j + 2u];
        let o3 = tile[j + 3u];
        addNeighbour(pos, o0.xy, o0.zw, &center, &close, &avgVel, &neighbours);
        addNeighbour(pos, o1.xy, o1.zw, &center, &close, &avgVel, &neighbours);
        addNeighbour(pos, o2.xy, o2.zw, &center, &close, &avgVel, &neighbours);
        addNeighbour(pos, o3.xy, o3.zw, &center, &close, &avgVel, &neighbours);
      }
      // Up to 3 are left. Reading all 3 slots and testing the ones past the
      // end as the boid itself, which is never a neighbour, avoids a branch
      let last = tileEnd - 1u;
      let j0 = min(j, last);
      let j1 = min(j + 1u, last);
      let j2 = min(j + 2u, last);
      let o0 = tile[j0];
      let o1 = tile[j1];
      let o2 = tile[j2];
      addNeighbour(pos, select(pos, o0.xy, j < tileEnd), o0.zw, &center, &close, &avgVel, &neighbours);
      addNeighbour(pos, select(pos, o1.xy, j + 1u < tileEnd), o1.zw, &center, &close, &avgVel, &neighbours);
      addNeighbour(pos, select(pos, o2.xy, j + 2u < tileEnd), o2.zw, &center, &close, &avgVel, &neighbours);
    } else {
      var j = start;
      for (; j + 3u < end; j += 4u) {
        let o0 = boidsIn[sortedIndices[j]];
        let o1 = boidsIn[sortedIndices[j + 1u]];
        let o2 = boidsIn[sortedIndices[j + 2u]];
        let o3 = boidsIn[sortedIndices[j + 3u]];
        addNeighbour(pos, o0.xy, o0.zw, &center, &close, &avgVel, &neighbours);
        addNeighbour(pos, o1.xy, o1.zw, &center, &close, &avgVel, &neighbours);
        addNeighbour(pos, o2.xy, o2.zw, &center, &close, &avgVel, &neighbours);
        addNeighbour(pos, o3.xy, o3.zw, &center, &close, &avgVel, &neighbours);
      }
      for (; j < end; j += 1u) {
        let other = boidsIn[sortedIndices[j]];
        addNeighbour(pos, other.xy, other.zw, &center, &close, &avgVel, &neighbours);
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

fn limitSpeed(boid: ptr<function, Boid>) {
  let speed = length((*boid).vel);
  let clampedSpeed = clamp(speed, params.minSpeed, params.maxSpeed);
  (*boid).vel *= clampedSpeed / speed;
}

fn keepInBounds(boid: ptr<function, Boid>) {
  let bounds = vec2<f32>(params.xBound, params.yBound);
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

    // Drawing here saves a separate pass over every boid
    rasterizeBoid(boid);
  }
}

// Draws boids into the raster, for the 2D boids kernel

const boidScale : f32 = 0.1;
// Covers the triangle's furthest corner from the boid's position, 0.64 away
const boidReach : f32 = boidScale * 0.65;
// White, packed as rgba8
const boidColour : u32 = 0xffffffffu;

fn rasterizeBoid(boid: Boid) {
  let rasterSize = vec2<f32>(f32(params.renderWidth), f32(params.renderHeight));
  let screenScale = rasterSize / (params.viewportHalfSize * 2.0);
  let center = boid.pos * screenScale + rasterSize * 0.5 - params.cameraPos * screenScale;

  // Only the on screen pixels whose centres are within the boid's reach
  let reach = boidReach * screenScale;
  let first = max(vec2<i32>(ceil(center - reach - 0.5)), vec2<i32>(0));
  let last = min(vec2<i32>(floor(center + reach - 0.5)), vec2<i32>(i32(params.renderWidth), i32(params.renderHeight)) - 1);
  if (first.x > last.x || first.y > last.y) {
    return;
  }

  // Each pixel centre is tested in the boid's own axes against the triangle
  // (-0.4, -0.5), (0, 0.5), (0.4, -0.5), pointing along its velocity
  let dir = normalize(boid.vel);
  let toMesh = 1.0 / (screenScale * boidScale);

  for (var y = first.y; y <= last.y; y += 1) {
    let row = u32(y) * params.renderWidth;
    for (var x = first.x; x <= last.x; x += 1) {
      let offset = (vec2<f32>(f32(x), f32(y)) + 0.5 - center) * toMesh;
      let along = dot(offset, dir);
      let across = offset.x * dir.y - offset.y * dir.x;
      if (along >= -0.5 && abs(across) <= 0.4 * (0.5 - along)) {
        raster[row + u32(x)] = boidColour;
      }
    }
  }
}
`,viewBindings:[`raster`],boidBytes:16,searchBlockSize:64,tileSize:192,boidLimitPerGroup:1024},v=(e,n,r,i)=>{let s=d(e,`uint`,n*r).toReadOnly(),c=new t;return c.fragmentNode=m(()=>{let e=h(f),t=g(r-1).sub(e.y),c=s.element(t.mul(n).add(e.x));return u(c.equal(g(0)),o(...i,1),a(c))})(),c},y=[.19215687,.3019608,.4745098],b=async({device:t,renderer:a},o,u)=>{a.outputColorSpace=i;let d=await p(t,_,{renderWidth:`u32`,renderHeight:`u32`,viewportHalfSize:`vec2<f32>`,cameraPos:`vec2<f32>`}),{params:f}=d,m=new AbortController,h=l(o,m.signal),g=u,b=0,x=null,S=null,C=null,w=0,T=0,E=()=>{let i=Math.max(1,o.width),s=Math.max(1,o.height);(i!==w||s!==T)&&(S?.destroy(),C?.dispose(),S=r(t,i*s*4),w=i,T=s,C=v(e(a,S),i,s,y),x?x.material=C:x=new n(C),d.setViewBuffers({raster:S}))},D=()=>{h.resetView(Math.max(2,Math.sqrt(g)/10+s));let e=w/T,t=h.orthoSize*e-s,n=h.orthoSize-s,r=(Math.floor(t*2/c)+30)*2,i=Math.floor(n*2/c)+30;d.setup(g,r*i,{xBound:t,yBound:n,gridDimX:r,gridDimY:i})};return E(),D(),{boidLimit:d.boidLimit,frame:e=>{b>0&&(g=b,b=0,D()),E(),h.update(e);let n=w/T;f.set(`renderWidth`,w),f.set(`renderHeight`,T),f.set(`viewportHalfSize`,[h.orthoSize*n,h.orthoSize]),f.set(`cameraPos`,[h.x,h.y]);let r=t.createCommandEncoder();r.clearBuffer(S),d.encode(r,e),t.queue.submit([r.finish()]),x.render(a)},setNumBoids:e=>{b=Math.min(e,d.boidLimit)},dispose:()=>{m.abort(),d.dispose(),S?.destroy(),C?.dispose()}}};export{b as createSim};