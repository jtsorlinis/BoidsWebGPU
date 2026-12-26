@binding(0) @group(0) var<uniform> params : Params;
@binding(1) @group(0) var<storage, read_write> boidsIn : array<PackedBoid>;
@binding(2) @group(0) var<storage, read_write> cells : array<u32>;
@binding(3) @group(0) var<storage, read_write> gridOffsetsIn : array<atomic<u32>>;

@compute @workgroup_size(boidBlockSize)
fn main(@builtin(global_invocation_id) GlobalInvocationID : vec3<u32>) {
  let index = getBoidIndex(GlobalInvocationID);

  if (index >= params.numBoids) {
    return;
  }

  let base = params.rngSeed + index * 6u;
  let boid = Boid(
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
  boidsIn[index] = packBoid(boid);

  let cell = getGridID(boid.pos);
  cells[index] = cell;
  atomicAdd(&gridOffsetsIn[cell], 1u);
}
