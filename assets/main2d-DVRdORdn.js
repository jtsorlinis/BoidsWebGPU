import{_ as e,a as t,c as n,l as r,r as i}from"./gpu-BNP3NfTy.js";import{F as a,I as o,L as s,N as c,O as l,P as u,S as d,T as f,_ as p,n as m,t as h,v as g,w as _,x as v}from"./neighbours-B_uLOtEc.js";var y={label:`2d`,include:`// Shared by every 2D kernel\r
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
  let base = params.rngSeed + index * 4u;\r
  let boid = Boid(\r
    vec2<f32>(rand_pcg(base, -params.xBound, params.xBound), rand_pcg(base + 1u, -params.yBound, params.yBound)),\r
    vec2<f32>(rand_pcg(base + 2u, -params.maxSpeed, params.maxSpeed), rand_pcg(base + 3u, -params.maxSpeed, params.maxSpeed)),\r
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
// One packed rgba8 colour per pixel, rows from the bottom of the screen up.\r
// Cleared to 0 each frame, which the display draws as the background.\r
@binding(8) @group(0) var<storage, read_write> raster : array<u32>;\r
\r
alias BoidVector = vec2<f32>;\r
const rowCount = 3u;\r
const zRadius = 0;\r
\r
// Neighbour rows staged once per group, as (pos, pull)\r
var<workgroup> tile : array<vec4<f32>, tileSlots>;\r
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
  let speed = max(length((*boid).vel), 1e-20);\r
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
\r
    // Drawing here saves a separate pass over every boid\r
    rasterizeBoid(next);\r
  }\r
}\r

${h}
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
`,viewBindings:[`raster`],boidBytes:16,searchBlockSize:64,tileSize:189,boidLimitPerGroup:1024},b=(e,t,r,i)=>{let a=v(e,`uint`,t*r).toReadOnly(),o=new n;return o.fragmentNode=m(()=>{let e=f(p),n=d(r-1).sub(e.y),o=a.element(n.mul(t).add(e.x));return g(o.equal(d(0)),l(...i,1),_(o))})(),o},x=[.19215687,.3019608,.4745098],S=async({device:n,renderer:l},d,f)=>{l.outputColorSpace=e;let p=await c(n,y,{renderWidth:`u32`,renderHeight:`u32`,viewportHalfSize:`vec2<f32>`,cameraPos:`vec2<f32>`,gridEdge:`vec2<f32>`}),{params:m}=p,h=new AbortController,g=s(d,h.signal),_=f,v=0,S=null,C=null,w=null,T=0,E=0,D=()=>{let e=Math.max(1,d.width),a=Math.max(1,d.height);(e!==T||a!==E)&&(C?.destroy(),w?.dispose(),C=i(n,e*a*4),T=e,E=a,w=b(t(l,C),e,a,x),S?S.material=w:S=new r(w),p.setViewBuffers({raster:C}))},O=()=>{g.resetView(Math.max(2,Math.sqrt(_)/10+u));let e=T/E,t=g.orthoSize*e-u,n=g.orthoSize-u,r=(Math.floor(t*2/o)+30)*2,i=Math.floor(n*2/o)+30;p.setup(_,r*i,{xBound:t,yBound:n,gridDimX:r,gridDimY:i,gridEdge:a(r,i)})};return D(),O(),{boidLimit:p.boidLimit,frame:e=>{v>0&&(_=v,v=0,O()),D(),g.update(e);let t=T/E;m.set(`renderWidth`,T),m.set(`renderHeight`,E),m.set(`viewportHalfSize`,[g.orthoSize*t,g.orthoSize]),m.set(`cameraPos`,[g.x,g.y]);let r=n.createCommandEncoder();r.clearBuffer(C),p.encode(r,e),n.queue.submit([r.finish()]),S.render(l)},setNumBoids:e=>{v=Math.min(e,p.boidLimit)},dispose:()=>{h.abort(),p.dispose(),C?.destroy(),w?.dispose()}}};export{S as createSim};