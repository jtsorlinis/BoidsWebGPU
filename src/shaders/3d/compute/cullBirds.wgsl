@binding(0) @group(0) var<uniform> params : Params;
@binding(1) @group(0) var<storage, read> boids : array<PackedBoid>;
@binding(2) @group(0) var<storage, read_write> triangles : array<u32>;
@binding(3) @group(0) var<storage, read_write> triangleCount : array<atomic<u32>, 2>;
@binding(4) @group(0) var<storage, read_write> shadowDepth : array<atomic<u32>>;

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

fn drawShadow(a: vec3<f32>, b: vec3<f32>, c: vec3<f32>) {
  let first = max(ceil(min(a.xy, min(b.xy, c.xy)) - 0.5), vec2<f32>());
  let last = min(floor(max(a.xy, max(b.xy, c.xy)) - 0.5), params.shadowSize - 1.0);
  let ab = b - a;
  let ac = c - a;
  let area = ab.x * ac.y - ab.y * ac.x;
  if (any(first > last) || !(abs(area) > 0.0)) {
    return;
  }

  let toB = vec2<f32>(ac.y, -ac.x) / area;
  let toC = vec2<f32>(-ab.y, ab.x) / area;
  let slope = toB * ab.z + toC * ac.z;
  var texel = first;
  let texels = u32((last.x - first.x + 1.0) * (last.y - first.y + 1.0)) & 0xffffu;
  for (var t = 0u; t < texels; t += 1u) {
    let offset = texel + 0.5 - a.xy;
    let weights = vec2<f32>(dot(offset, toB), dot(offset, toC));
    if (min(weights.x, weights.y) >= 0.0 && weights.x + weights.y <= 1.0) {
      let slot = u32(texel.y) * u32(params.shadowSize.x) + u32(texel.x);
      atomicMax(&shadowDepth[slot], bitcast<u32>(saturate(a.z + dot(offset, slope))));
    }
    texel.x += 1.0;
    if (texel.x > last.x) {
      texel = vec2<f32>(first.x, texel.y + 1.0);
    }
  }
}

fn toPixels(corner: vec3<f32>) -> vec3<f32> {
  return (params.worldToPixel * vec4<f32>(corner, 1.0)).xyw;
}

fn toTexels(corner: vec3<f32>) -> vec3<f32> {
  return (params.worldToShadow * vec4<f32>(corner, 1.0)).xyz;
}

var<workgroup> groupTriangles : array<atomic<u32>, 2>;
var<workgroup> groupFirst : vec2<u32>;

@compute @workgroup_size(boidBlockSize)
fn main(@builtin(global_invocation_id) id : vec3<u32>, @builtin(local_invocation_index) localID : u32) {
  let i = getBoidIndex(id);
  var visible = 0u;
  var isNear = false;
  if (i < params.numBoids) {
    let bird = unpackBoid(boids[i]);
    let pose = getBirdPose(bird.pos, bird.vel);
    for (var t = 0u; t < 3u; t += 1u) {
      let a = birdCorner(pose, t * 3u) * birdScale + bird.pos;
      let b = birdCorner(pose, t * 3u + 1u) * birdScale + bird.pos;
      let c = birdCorner(pose, t * 3u + 2u) * birdScale + bird.pos;
      if (coversPixel(toPixels(a), toPixels(b), toPixels(c))) {
        visible |= 1u << t;
      }
      if (params.shadowSize.x > 0.0) {
        drawShadow(toTexels(a), toTexels(b), toTexels(c));
      }
    }
    let shadowPos = toTexels(bird.pos);
    isNear = all(shadowPos > params.nearMin) && all(shadowPos.xy < params.nearMax) &&
      all(bird.pos * vec3<f32>(1.0, 1.0, -1.0) > params.nearCorner);
  }

  var slot = vec2<u32>();
  if (visible != 0u) {
    slot.x = atomicAdd(&groupTriangles[0], countOneBits(visible));
  }
  if (isNear) {
    slot.y = atomicAdd(&groupTriangles[1], 3u);
  }
  workgroupBarrier();
  if (localID == 0u) {
    groupFirst.x = atomicAdd(&triangleCount[0], atomicLoad(&groupTriangles[0]));
    groupFirst.y = atomicAdd(&triangleCount[1], atomicLoad(&groupTriangles[1]));
  }
  workgroupBarrier();
  slot += groupFirst + vec2<u32>(0u, params.numBoids * 3u);
  for (var t = 0u; t < 3u; t += 1u) {
    if ((visible & (1u << t)) != 0u) {
      triangles[slot.x] = i * 3u + t;
      slot.x += 1u;
    }
    if (isNear) {
      triangles[slot.y] = i * 3u + t;
      slot.y += 1u;
    }
  }
}
