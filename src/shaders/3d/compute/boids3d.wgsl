@binding(0) @group(0) var<uniform> params : Params;
@binding(1) @group(0) var<storage, read> boidsIn : array<PackedBoid>;
@binding(2) @group(0) var<storage, read_write> boidsOut : array<PackedBoid>;
@binding(3) @group(0) var<storage, read> sortedIndices : array<u32>;
@binding(4) @group(0) var<storage, read> gridOffsets : array<u32>;
@binding(5) @group(0) var<storage, read_write> gridOffsetsIn : array<atomic<u32>>;
@binding(6) @group(0) var<storage, read_write> grid : array<u32>;
@binding(7) @group(0) var<storage, read_write> shadowDraw : array<u32>;

alias BoidVector = vec3<f32>;
const rowCount = 9u;
const zRadius = 1;

// Neighbour rows staged once per group, as (pos, pull.x) and pull.yz
var<workgroup> tilePosPullX : array<vec4<f32>, tileSlots>;
var<workgroup> tilePullYZ : array<vec2<f32>, tileSlots>;

fn storeTile(k: u32, other: Neighbour) {
  tilePosPullX[k] = vec4<f32>(other.pos, other.pull.x);
  tilePullYZ[k] = other.pull.yz;
}

fn loadTile(k: u32) -> Neighbour {
  let data = tilePosPullX[k];
  return Neighbour(data.xyz, vec3<f32>(data.w, tilePullYZ[k]));
}

fn limitSpeed(boid: ptr<function, Boid>) {
  let speed = length((*boid).vel);
  let clampedSpeed = clamp(speed, params.minSpeed, params.maxSpeed);
  (*boid).vel *= clampedSpeed / speed;
}

fn keepInBounds(boid: ptr<function, Boid>) {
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

  boid.pos = clamp(boid.pos + boid.vel * params.dt, -params.gridEdge, params.gridEdge);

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
