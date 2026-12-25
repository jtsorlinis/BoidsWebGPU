import{a as e,c as t,l as n,r,v as i}from"./gpu-bzRrlWU3.js";import{F as a,I as o,N as s,O as c,P as l,S as u,T as d,_ as f,n as p,t as m,v as h,w as g,x as _}from"./neighbours-BRYEiYzU.js";var v={label:`2d`,include:`// Shared by every 2D kernel\r
\r
struct Boid {\r
  pos : vec2<f32>,\r
  vel : vec2<f32>,\r
};\r
\r
alias PackedBoid = vec4<f32>;\r
\r
fn unpackBoid(boid: PackedBoid) -> Boid {\r
  return Boid(boid.xy, boid.zw);\r
}\r
\r
fn packBoid(boid: Boid) -> PackedBoid {\r
  return vec4<f32>(boid.pos, boid.vel);\r
}\r
\r
// Shared so every kernel that bins a boid gets the exact same cell\r
fn getGridID(pos: vec2<f32>) -> u32 {\r
  let x = i32(floor(pos.x * params.gridInverseCellSize * 2.0)) + i32(params.gridDimX / 2u);\r
  let y = i32(floor(pos.y * params.gridInverseCellSize)) + i32(params.gridDimY / 2u);\r
  return params.gridDimX * u32(y) + u32(x);\r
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
  let base = params.rngSeed + index * 4u;\r
  let boid = Boid(\r
    vec2<f32>(rand_pcg(base, -params.xBound, params.xBound), rand_pcg(base + 1u, -params.yBound, params.yBound)),\r
    vec2<f32>(rand_pcg(base + 2u, -params.maxSpeed, params.maxSpeed), rand_pcg(base + 3u, -params.maxSpeed, params.maxSpeed)),\r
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
// One packed rgba8 colour per pixel, rows from the bottom of the screen up.\r
// Cleared to 0 each frame, which the display draws as the background.\r
@binding(7) @group(0) var<storage, read_write> raster : array<u32>;\r
\r
alias BoidVector = vec2<f32>;\r
const rowCount = 3u;\r
const zRadius = 0;\r
\r
// Neighbour rows staged once per group, as (pos, pull)\r
var<workgroup> tile : array<vec4<f32>, tileSize>;\r
\r
fn storeTile(k: u32, other: Neighbour) {\r
  tile[k] = vec4<f32>(other.pos, other.pull);\r
}\r
\r
fn loadTile(k: u32) -> Neighbour {\r
  let data = tile[k];\r
  return Neighbour(data.xy, data.zw);\r
}\r
\r
fn limitSpeed(boid: ptr<function, Boid>) {\r
  let speed = length((*boid).vel);\r
  let clampedSpeed = clamp(speed, params.minSpeed, params.maxSpeed);\r
  (*boid).vel *= clampedSpeed / speed;\r
}\r
\r
fn keepInBounds(boid: ptr<function, Boid>) {\r
  let bounds = vec2<f32>(params.xBound, params.yBound);\r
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
\r
    // Drawing here saves a separate pass over every boid\r
    rasterizeBoid(boid);\r
  }\r
}\r

${m}
// Draws boids into the raster, for the 2D boids kernel\r
\r
const boidScale : f32 = 0.1;\r
// Covers the triangle's furthest corner from the boid's position, 0.64 away\r
const boidReach : f32 = boidScale * 0.65;\r
// White, packed as rgba8\r
const boidColour : u32 = 0xffffffffu;\r
\r
fn rasterizeBoid(boid: Boid) {\r
  let rasterSize = vec2<f32>(f32(params.renderWidth), f32(params.renderHeight));\r
  let screenScale = rasterSize / (params.viewportHalfSize * 2.0);\r
  let center = boid.pos * screenScale + rasterSize * 0.5 - params.cameraPos * screenScale;\r
\r
  // Only the on screen pixels whose centres are within the boid's reach\r
  let reach = boidReach * screenScale;\r
  let first = max(vec2<i32>(ceil(center - reach - 0.5)), vec2<i32>(0));\r
  let last = min(vec2<i32>(floor(center + reach - 0.5)), vec2<i32>(i32(params.renderWidth), i32(params.renderHeight)) - 1);\r
  if (first.x > last.x || first.y > last.y) {\r
    return;\r
  }\r
\r
  // Each pixel centre is tested in the boid's own axes against the triangle\r
  // (-0.4, -0.5), (0, 0.5), (0.4, -0.5), pointing along its velocity\r
  let dir = normalize(boid.vel);\r
  let toMesh = 1.0 / (screenScale * boidScale);\r
\r
  for (var y = first.y; y <= last.y; y += 1) {\r
    let row = u32(y) * params.renderWidth;\r
    for (var x = first.x; x <= last.x; x += 1) {\r
      let offset = (vec2<f32>(f32(x), f32(y)) + 0.5 - center) * toMesh;\r
      let along = dot(offset, dir);\r
      let across = offset.x * dir.y - offset.y * dir.x;\r
      if (along >= -0.5 && abs(across) <= 0.4 * (0.5 - along)) {\r
        raster[row + u32(x)] = boidColour;\r
      }\r
    }\r
  }\r
}\r
`,viewBindings:[`raster`],boidBytes:16,searchBlockSize:64,tileSize:192,boidLimitPerGroup:1024},y=(e,n,r,i)=>{let a=_(e,`uint`,n*r).toReadOnly(),o=new t;return o.fragmentNode=p(()=>{let e=d(f),t=u(r-1).sub(e.y),o=a.element(t.mul(n).add(e.x));return h(o.equal(u(0)),c(...i,1),g(o))})(),o},b=[.19215687,.3019608,.4745098],x=async({device:t,renderer:c},u,d)=>{c.outputColorSpace=i;let f=await s(t,v,{renderWidth:`u32`,renderHeight:`u32`,viewportHalfSize:`vec2<f32>`,cameraPos:`vec2<f32>`}),{params:p}=f,m=new AbortController,h=o(u,m.signal),g=d,_=0,x=null,S=null,C=null,w=0,T=0,E=()=>{let i=Math.max(1,u.width),a=Math.max(1,u.height);(i!==w||a!==T)&&(S?.destroy(),C?.dispose(),S=r(t,i*a*4),w=i,T=a,C=y(e(c,S),i,a,b),x?x.material=C:x=new n(C),f.setViewBuffers({raster:S}))},D=()=>{h.resetView(Math.max(2,Math.sqrt(g)/10+l));let e=w/T,t=h.orthoSize*e-l,n=h.orthoSize-l,r=(Math.floor(t*2/a)+30)*2,i=Math.floor(n*2/a)+30;f.setup(g,r*i,{xBound:t,yBound:n,gridDimX:r,gridDimY:i})};return E(),D(),{boidLimit:f.boidLimit,frame:e=>{_>0&&(g=_,_=0,D()),E(),h.update(e);let n=w/T;p.set(`renderWidth`,w),p.set(`renderHeight`,T),p.set(`viewportHalfSize`,[h.orthoSize*n,h.orthoSize]),p.set(`cameraPos`,[h.x,h.y]);let r=t.createCommandEncoder();r.clearBuffer(S),f.encode(r,e),t.queue.submit([r.finish()]),x.render(c)},setNumBoids:e=>{_=Math.min(e,f.boidLimit)},dispose:()=>{m.abort(),f.dispose(),S?.destroy(),C?.dispose()}}};export{x as createSim};