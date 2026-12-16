// The largest simulation has 65,535 * 1,024 boids, so any rank fits in 26 bits.
// Normally those bits hold the cell, with the rank in the high six bits. If
// either overflows, keep the full rank and recover the cell from the boid.
const cellBits = 26u;
const cellMask = (1u << cellBits) - 1u;
const overflowRank = 0xffffffffu >> cellBits;

fn packSlot(cell: u32, rank: u32) -> u32 {
  return select(cell | (rank << cellBits), rank | (overflowRank << cellBits),
                rank >= overflowRank || cell > cellMask);
}

var<workgroup> groupFirstCell: u32;
var<workgroup> groupLastCell: u32;

// Boids are sorted by cell. Share the two endpoints that the group already
// loaded, including the last boid repeated to fill a partial group.
fn groupCells(cell: u32, localID: u32) -> vec2<u32> {
  if (localID == 0u) {
    groupFirstCell = cell;
  }
  if (localID == searchBlockSize - 1u) {
    groupLastCell = cell;
  }
  workgroupBarrier();
  return vec2<u32>(groupFirstCell, groupLastCell);
}
