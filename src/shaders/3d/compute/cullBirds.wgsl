@binding(0) @group(0) var<uniform> params : Params;
@binding(1) @group(0) var<storage, read> boids : array<PackedBoid>;
@binding(2) @group(0) var<storage, read_write> triangles : array<u32>;
@binding(3) @group(0) var<storage, read_write> triangleCount : atomic<u32>;

const snap = 1.0 / 128.0;

fn coversPixel(c0: vec3<f32>, c1: vec3<f32>, c2: vec3<f32>) -> bool {
  let p0 = c0.xy / c0.z;
  let p1 = c1.xy / c1.z;
  let p2 = c2.xy / c2.z;
  let lo = min(p0, min(p1, p2));
  let hi = max(p0, max(p1, p2));
  let first = max(ceil(lo - 0.5 - snap), vec2<f32>());
  let last = min(floor(hi - 0.5 + snap), params.viewSize - 1.0);
  let a = p0 - first - 0.5;
  let b = p1 - first - 0.5;
  let c = p2 - first - 0.5;
  let sides = vec3<f32>(a.x * b.y - a.y * b.x, b.x * c.y - b.y * c.x, c.x * a.y - c.y * a.x);
  let slack = snap * 2.0 * dot(hi - lo, vec2<f32>(1.0));
  let surrounds = !(any(sides < vec3<f32>(-slack)) && any(sides > vec3<f32>(slack)));
  let covers = all(first <= last) && (any(first < last) || surrounds);
  let nearest = min(c0.z, min(c1.z, c2.z));
  let farthest = max(c0.z, max(c1.z, c2.z));
  return select(farthest > params.nearPlane, covers, nearest > params.nearPlane);
}

var<workgroup> groupTriangles : atomic<u32>;
var<workgroup> groupFirst : u32;

@compute @workgroup_size(boidBlockSize)
fn main(@builtin(global_invocation_id) id : vec3<u32>, @builtin(local_invocation_index) localID : u32) {
  let i = getBoidIndex(id);
  var visible = 0u;
  if (i < params.numBoids) {
    let bird = unpackBoid(boids[i]);
    let pose = getBirdPose(bird.pos, bird.vel);
    var corners : array<vec3<f32>, 9>;
    for (var corner = 0u; corner < 9u; corner += 1u) {
      corners[corner] = (params.worldToPixel * vec4<f32>(birdCorner(pose, corner) * birdScale + bird.pos, 1.0)).xyw;
    }
    for (var t = 0u; t < 3u; t += 1u) {
      if (coversPixel(corners[t * 3u], corners[t * 3u + 1u], corners[t * 3u + 2u])) {
        visible |= 1u << t;
      }
    }
  }

  var slot = 0u;
  if (visible != 0u) {
    slot = atomicAdd(&groupTriangles, countOneBits(visible));
  }
  workgroupBarrier();
  if (localID == 0u) {
    groupFirst = atomicAdd(&triangleCount, atomicLoad(&groupTriangles));
  }
  workgroupBarrier();
  slot += groupFirst;
  for (var t = 0u; t < 3u; t += 1u) {
    if ((visible & (1u << t)) != 0u) {
      triangles[slot] = i * 3u + t;
      slot += 1u;
    }
  }
}
