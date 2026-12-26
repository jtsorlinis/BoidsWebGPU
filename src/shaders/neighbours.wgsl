// The index buffer is sorted by cell. Each group visits the same row offsets,
// so threads with overlapping search ranges can share one tile.
// Each view defines its BoidVector, rowCount, zRadius, storeTile and loadTile.
const farAway = 1e18;

var<workgroup> firstCell: u32;
var<workgroup> lastCell: u32;
var<workgroup> rowStart: u32;
var<workgroup> rowEnd: u32;

struct Neighbour {
  pos: BoidVector,
  pull: BoidVector,
};

fn getPull(boid: Boid) -> BoidVector {
  let alignment = params.alignmentFactor * params.dt;
  let cohesion = params.cohesionFactor * params.dt * (1.0 - alignment);
  return boid.vel * alignment + boid.pos * cohesion;
}

fn loadNeighbour(index: u32) -> Neighbour {
  let boid = unpackBoid(boidsIn[index]);
  return Neighbour(boid.pos, getPull(boid));
}

fn addNeighbour(pos: BoidVector, other: Neighbour, pull: ptr<function, BoidVector>, close: ptr<function, BoidVector>, neighbours: ptr<function, u32>) {
  let diff = pos - other.pos;
  let distSq = dot(diff, diff);
  let visible = distSq < params.visualRangeSq;
  if (distSq < params.minDistanceSq) {
    *close += diff * (1.0 / max(distSq, 1e-20) - params.invMinDistanceSq);
  }
  if (visible) {
    *pull += other.pull;
    *neighbours += 1u;
  }
}

fn addNeighbours(pos: BoidVector, o0: Neighbour, o1: Neighbour, o2: Neighbour, o3: Neighbour, pull: ptr<function, BoidVector>, close: ptr<function, BoidVector>, neighbours: ptr<function, u32>) {
  let d0 = pos - o0.pos;
  let d1 = pos - o1.pos;
  let d2 = pos - o2.pos;
  let d3 = pos - o3.pos;
  let distSq = vec4<f32>(dot(d0, d0), dot(d1, d1), dot(d2, d2), dot(d3, d3));
  let visible = distSq < vec4<f32>(params.visualRangeSq);
  let near = distSq < vec4<f32>(params.minDistanceSq);
  if (any(near)) {
    let push = select(vec4<f32>(), 1.0 / max(distSq, vec4<f32>(1e-20)) - params.invMinDistanceSq, near);
    *close += d0 * push.x + d1 * push.y + d2 * push.z + d3 * push.w;
  }
  if (visible.x) { *pull += o0.pull; *neighbours += 1u; }
  if (visible.y) { *pull += o1.pull; *neighbours += 1u; }
  if (visible.z) { *pull += o2.pull; *neighbours += 1u; }
  if (visible.w) { *pull += o3.pull; *neighbours += 1u; }
}

fn mergedBehaviours(boid: ptr<function, Boid>, localID: u32) {
  var pull = BoidVector();
  var close = BoidVector();
  var neighbours = 0u;
  var longRows = 0u;
  var rowBit = 1u;

  let pos = (*boid).pos;
  let cell = getGridID(pos);
  if (localID == 0u) {
    firstCell = cell;
  }
  if (localID == searchBlockSize - 1u) {
    lastCell = cell;
  }
  workgroupBarrier();
  let sparse = lastCell - firstCell >= params.gridDimX - 6u;
  let zStep = params.gridDimX * params.gridDimY;
  var rowCell = cell - params.gridDimX - zRadius * zStep;
  var start = gridOffsets[rowCell - 2u];
  var end = gridOffsets[rowCell + 3u];

  for (var row = 0u; row < rowCount; row += 1u) {
    if (localID == 0u) {
      rowStart = start;
    }
    if (localID == searchBlockSize - 1u) {
      rowEnd = end;
    }
    workgroupBarrier();
    let tileStart = rowStart;
    let tileCount = min(rowEnd - tileStart, tileSize);

    for (var s = 0u; s < stagePasses; s += 1u) {
      let k = localID + s * searchBlockSize;
      if (k < tileCount) {
        storeTile(k, loadNeighbour(sortedIndices[tileStart + k]));
      }
    }
    if (localID < 3u) {
      storeTile(tileCount + localID, Neighbour(BoidVector(farAway), BoidVector()));
    }
    workgroupBarrier();

    if (row < rowCount - 1u) {
      rowCell += select(params.gridDimX, zStep - 2u * params.gridDimX, row % 3u == 2u);
    }
    let nextStart = gridOffsets[rowCell - 2u];
    let nextEnd = gridOffsets[rowCell + 3u];

    let tileEnd = min(end - tileStart, tileCount);
    var j = min(start - tileStart, tileEnd);
    if (sparse) {
      for (; ((tileEnd - j) & 3u) != 0u; j += 1u) {
        addNeighbour(pos, loadTile(j), &pull, &close, &neighbours);
      }
    }
    let paddedEnd = j + ((tileEnd - j + 3u) & ~3u);
    for (; j != paddedEnd; j += 4u) {
      addNeighbours(pos, loadTile(j), loadTile(j + 1u), loadTile(j + 2u), loadTile(j + 3u), &pull, &close, &neighbours);
    }
    if (end - tileStart > tileCount) {
      longRows |= rowBit;
    }
    rowBit <<= 1u;
    start = nextStart;
    end = nextEnd;
  }

  while (longRows != 0u) {
    let row = firstTrailingBit(longRows);
    longRows &= longRows - 1u;
    let offset = u32((i32(row / 3u) - zRadius) * i32(zStep) + (i32(row % 3u) - 1) * i32(params.gridDimX));
    let end = gridOffsets[cell + offset + 3u];
    var j = max(gridOffsets[cell + offset - 2u], gridOffsets[firstCell + offset - 2u] + tileSize);
    for (; j < end; j += 1u) {
      addNeighbour(pos, loadNeighbour(sortedIndices[j]), &pull, &close, &neighbours);
    }
  }

  if (neighbours > 1u) {
    (*boid).vel += (pull - f32(neighbours) * getPull(*boid)) / f32(neighbours - 1u);
  }

  (*boid).vel += close * (params.separationFactor * params.dt);
}
