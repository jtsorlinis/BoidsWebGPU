// The index buffer is sorted by cell. Each group visits the same row offsets,
// so threads with overlapping search ranges can share one tile.
// Each view defines its BoidVector, zRadius, storeTile and loadTile.

fn addNeighbour(pos: BoidVector, otherPos: BoidVector, otherVel: BoidVector, center: ptr<function, BoidVector>, close: ptr<function, BoidVector>, avgVel: ptr<function, BoidVector>, neighbours: ptr<function, u32>) {
  let diff = pos - otherPos;
  let distSq = dot(diff, diff);
  let visible = distSq > 0.0 && distSq < params.visualRangeSq;
  if (visible && distSq < params.minDistanceSq) {
    *close += diff * (1.0 / distSq - params.invMinDistanceSq);
  }
  if (visible) {
    *center += otherPos;
    *avgVel += otherVel;
    *neighbours += 1u;
  }
}

fn mergedBehaviours(boid: ptr<function, Boid>, localID: u32) {
  var center = BoidVector();
  var close = BoidVector();
  var avgVel = BoidVector();
  var neighbours = 0u;

  let pos = (*boid).pos;
  let cell = getGridID(pos);
  let cells = groupCells(cell, localID);
  let zStep = i32(params.gridDimX * params.gridDimY);

  for (var z: i32 = -zRadius; z <= zRadius; z += 1) {
    for (var y: i32 = -1; y <= 1; y += 1) {
      let row = u32(z * zStep + y * i32(params.gridDimX));
      let start = gridOffsets[cell + row - 2u];
      let end = gridOffsets[cell + row + 3u];
      let tileStart = gridOffsets[cells.x + row - 2u];
      let tileCount = min(gridOffsets[cells.y + row + 3u] - tileStart, tileSize);

      // Wait for readers before reusing the tile. The first row has none.
      if (z != -zRadius || y != -1) {
        workgroupBarrier();
      }

      // Reuse the shared prefix even when the full row exceeds the tile.
      for (var s = 0u; s < stagePasses; s += 1u) {
        let k = localID + s * searchBlockSize;
        if (k < tileCount) {
          storeTile(k, unpackBoid(boidsIn[sortedIndices[tileStart + k]]));
        }
      }
      workgroupBarrier();

      {
        var j = min(start - tileStart, tileSize);
        let tileEnd = min(end - tileStart, tileSize);
        for (; j + 3u < tileEnd; j += 4u) {
          let o0 = loadTile(j);
          let o1 = loadTile(j + 1u);
          let o2 = loadTile(j + 2u);
          let o3 = loadTile(j + 3u);
          addNeighbour(pos, o0.pos, o0.vel, &center, &close, &avgVel, &neighbours);
          addNeighbour(pos, o1.pos, o1.vel, &center, &close, &avgVel, &neighbours);
          addNeighbour(pos, o2.pos, o2.vel, &center, &close, &avgVel, &neighbours);
          addNeighbour(pos, o3.pos, o3.vel, &center, &close, &avgVel, &neighbours);
        }
        // Up to 3 are left. Reading all 3 slots and testing the ones past the
        // end as the boid itself, which is never a neighbour, avoids a branch.
        // When tileEnd is zero, j is also zero. The unsigned subtraction
        // wraps and the three masked reads stay at indices 0, 1 and 2.
        let last = tileEnd - 1u;
        let j0 = min(j, last);
        let j1 = min(j + 1u, last);
        let j2 = min(j + 2u, last);
        let o0 = loadTile(j0);
        let o1 = loadTile(j1);
        let o2 = loadTile(j2);
        addNeighbour(pos, select(pos, o0.pos, j < tileEnd), o0.vel, &center, &close, &avgVel, &neighbours);
        addNeighbour(pos, select(pos, o1.pos, j + 1u < tileEnd), o1.vel, &center, &close, &avgVel, &neighbours);
        addNeighbour(pos, select(pos, o2.pos, j + 2u < tileEnd), o2.vel, &center, &close, &avgVel, &neighbours);
      }

      // Continue in grid order, loading only this boid's uncached suffix.
      if (end - tileStart > tileSize) {
        var j = max(start, tileStart + tileSize);
        for (; j + 3u < end; j += 4u) {
          let o0 = unpackBoid(boidsIn[sortedIndices[j]]);
          let o1 = unpackBoid(boidsIn[sortedIndices[j + 1u]]);
          let o2 = unpackBoid(boidsIn[sortedIndices[j + 2u]]);
          let o3 = unpackBoid(boidsIn[sortedIndices[j + 3u]]);
          addNeighbour(pos, o0.pos, o0.vel, &center, &close, &avgVel, &neighbours);
          addNeighbour(pos, o1.pos, o1.vel, &center, &close, &avgVel, &neighbours);
          addNeighbour(pos, o2.pos, o2.vel, &center, &close, &avgVel, &neighbours);
          addNeighbour(pos, o3.pos, o3.vel, &center, &close, &avgVel, &neighbours);
        }
        for (; j < end; j += 1u) {
          let other = unpackBoid(boidsIn[sortedIndices[j]]);
          addNeighbour(pos, other.pos, other.vel, &center, &close, &avgVel, &neighbours);
        }
      }
    }
  }

  if (neighbours > 0u) {
    let invNeighbours = 1.0 / f32(neighbours);
    center *= invNeighbours;
    avgVel *= invNeighbours;
    (*boid).vel += (center - (*boid).pos) * (params.cohesionFactor * params.dt);
    (*boid).vel += (avgVel - (*boid).vel) * (params.alignmentFactor * params.dt);
  }

  (*boid).vel += close * (params.separationFactor * params.dt);
}
