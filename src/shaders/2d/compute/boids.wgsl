@binding(0) @group(0) var<uniform> params : Params;
@binding(1) @group(0) var<storage, read> boidsIn : array<PackedBoid>;
@binding(2) @group(0) var<storage, read_write> boidsOut : array<PackedBoid>;
@binding(3) @group(0) var<storage, read> cells : array<u32>;
@binding(4) @group(0) var<storage, read_write> nextCells : array<u32>;
@binding(5) @group(0) var<storage, read> gridOffsets : array<u32>;
@binding(6) @group(0) var<storage, read_write> nextOffsets : array<atomic<u32>>;
@binding(7) @group(0) var<storage, read_write> gridOffsetsIn : array<atomic<u32>>;
// One packed rgba8 colour per pixel, rows from the bottom of the screen up.
// Cleared to 0 each frame, which the display draws as the background.
@binding(8) @group(0) var<storage, read_write> raster : array<u32>;

alias BoidVector = vec2<f32>;
const rowCount = 3u;
const zRadius = 0;

// Neighbour rows staged once per group, as (pos, pull)
var<workgroup> tile : array<vec4<f32>, tileSlots>;

fn storeTile(k: u32, other: Neighbour) {
  tile[k] = vec4<f32>(other.pos, other.pull);
}

fn loadTile(k: u32) -> Neighbour {
  let data = tile[k];
  return Neighbour(data.xy, data.zw);
}

fn limitSpeed(boid: ptr<function, Boid>) {
  let speed = max(length((*boid).vel), 1e-20);
  let clampedSpeed = clamp(speed, params.minSpeed, params.maxSpeed);
  (*boid).vel *= clampedSpeed / speed;
}

fn keepInBounds(boid: ptr<function, Boid>) {
  let bounds = vec2<f32>(params.xBound, params.yBound);
  let outside = step(bounds, abs((*boid).pos));
  (*boid).vel -= sign((*boid).pos) * outside * (params.turnSpeed * params.dt);
}

fn moved(boid: Boid, dt: f32) -> BoidVector {
  return clamp(boid.pos + boid.vel * dt, -params.gridEdge, params.gridEdge);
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
  let boid = unpackBoid(boidsIn[min(index, last)]);
  var next = boid;

  mergedBehaviours(&next, localID);
  limitSpeed(&next);
  keepInBounds(&next);

  if (index < params.numBoids) {
    let cell = cells[index];
    next.pos = moved(next, params.dt);
    if (getGridID(next.pos) != cell) {
      next.pos = moved(boid, params.dt);
    }
    let place = atomicSub(&nextOffsets[cell], 1u) - 1u;
    boidsOut[place] = packBoid(next);
    let nextCell = getGridID(moved(next, params.nextDt));
    nextCells[place] = nextCell;
    atomicAdd(&gridOffsetsIn[nextCell], 1u);

    // Drawing here saves a separate pass over every boid
    rasterizeBoid(next);
  }
}
