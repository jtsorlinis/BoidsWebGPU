@binding(0) @group(0) var<storage, read_write> triangleCount : array<u32, 2>;
@binding(1) @group(0) var<storage, read_write> birdDraws : array<vec4<u32>, 2>;

@compute @workgroup_size(1)
fn main() {
  for (var list = 0u; list < 2u; list += 1u) {
    birdDraws[list].x = triangleCount[list] * 3u;
    triangleCount[list] = 0u;
  }
}
