@binding(0) @group(0) var<storage, read_write> triangleCount : u32;
@binding(1) @group(0) var<storage, read_write> birdDraw : array<u32>;

@compute @workgroup_size(1)
fn main() {
  birdDraw[0] = triangleCount * 3u;
  birdDraw[1] = 1u;
  triangleCount = 0u;
}
