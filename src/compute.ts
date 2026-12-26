import {
  ComputeShader,
  type ParamType,
  Params,
  createStorageBuffer,
} from "./gpu";
import {
  type BoidKernels,
  PrefixSum,
  blockCells,
  boidBlockSize,
  boidInclude,
  getDispatchSize,
} from "./shaders";

export const edgeMargin = 0.5;
export const visualRange = 0.5;
const maxSpeed = 2;
const minDistanceSq = 0.18 ** 2;
const invMinDistanceSq = 1 / minDistanceSq;
const cohesionFactor = 2;
const alignmentFactor = 5;
const separationFactor = 1;

// Boids can't move further out, so that the search never leaves the grid
export const getGridEdge = (gridDimX: number, ...gridDims: number[]) =>
  [gridDimX / 2, ...gridDims].map(
    (cells) => (Math.floor(cells / 2) - 2) * visualRange,
  );

// Each view adds params of its own
const sharedParams = {
  numBoids: "u32",
  xBound: "f32",
  yBound: "f32",
  maxSpeed: "f32",
  minSpeed: "f32",
  turnSpeed: "f32",
  visualRangeSq: "f32",
  minDistanceSq: "f32",
  invMinDistanceSq: "f32",
  cohesionFactor: "f32",
  alignmentFactor: "f32",
  separationFactor: "f32",
  dt: "f32",
  nextDt: "f32",
  gridDimX: "u32",
  gridDimY: "u32",
  gridInverseCellSize: "f32",
  gridTotalCells: "u32",
  boidStride: "u32",
  updateGroupsX: "u32",
  rngSeed: "u32",
  blocks: "u32",
  blockGroupsX: "u32",
} satisfies Record<string, ParamType>;

// The simulation both views run: each frame every boid steers by the boids in its
// neighbouring cells, then moves straight to its place in the next frame's grid order
export const createBoidCompute = async <Name extends string>(
  device: GPUDevice,
  kernels: BoidKernels,
  viewParams: Record<Name, ParamType>,
) => {
  const maxBlocks = device.limits.maxComputeWorkgroupsPerDimension;
  const maxBufferSize = Math.min(
    device.limits.maxStorageBufferBindingSize,
    device.limits.maxBufferSize,
  );
  const boidLimit = Math.min(
    kernels.boidLimitPerGroup * maxBlocks,
    Math.floor(maxBufferSize / kernels.boidBytes),
  );

  const params = new Params(device, { ...sharedParams, ...viewParams });
  params.set("maxSpeed", maxSpeed);
  params.set("minSpeed", maxSpeed * 0.75);
  params.set("turnSpeed", maxSpeed * 3);
  params.set("visualRangeSq", visualRange * visualRange);
  params.set("minDistanceSq", minDistanceSq);
  params.set("invMinDistanceSq", invMinDistanceSq);
  params.set("cohesionFactor", cohesionFactor);
  params.set("alignmentFactor", alignmentFactor);
  params.set("separationFactor", separationFactor);
  params.set("gridInverseCellSize", 1 / visualRange);

  const include = boidInclude(params.wgsl, kernels);
  const { label } = kernels;
  const [generateBoidsShader, boidsShader, prefixSum] = await Promise.all([
    ComputeShader.create(
      device,
      `generateBoids${label}`,
      `${kernels.generateBoids}\n${include}`,
      ["params", "boidsIn", "cells", "gridOffsetsIn"],
    ),
    ComputeShader.create(device, `boids${label}`, `${kernels.boids}\n${include}`, [
      "params",
      "boidsIn",
      "boidsOut",
      "cells",
      "nextCells",
      "gridOffsets",
      "nextOffsets",
      "gridOffsetsIn",
      ...kernels.viewBindings,
    ]),
    PrefixSum.create(device, include),
  ]);

  let blockGroups: readonly [number, number] = [0, 0];
  let boidGroups: readonly [number, number] = [0, 0];
  let updateGroups: readonly [number, number] = [0, 0];

  // The boids in grid order, the cell each one was counted in for its next step, and
  // where each cell starts. A step reads one buffer of each pair and writes the other,
  // so the kernels have a bind group for each way round.
  let boidBuffers: GPUBuffer[] = [];
  let cellBuffers: GPUBuffer[] = [];
  let offsetBuffers: GPUBuffer[] = [];
  let gridBuffers: Record<string, GPUBuffer> = {};
  let viewBuffers: Record<string, GPUBuffer> = {};
  let boidsBindGroups: GPUBindGroup[] = [];
  let current = 0;
  let stepTime = 0;

  // By binding name, for a step from each boid buffer
  const stepBuffers = () =>
    boidBuffers.map((boidsIn, i) => ({
      params: params.buffer,
      boidsIn,
      boidsOut: boidBuffers[1 - i],
      cells: cellBuffers[i],
      nextCells: cellBuffers[1 - i],
      gridOffsets: offsetBuffers[i],
      nextOffsets: offsetBuffers[1 - i],
      ...gridBuffers,
      ...viewBuffers,
    }));

  const bindBoids = () => {
    boidsBindGroups = stepBuffers().map((buffers) =>
      boidsShader.createBindGroup(buffers),
    );
  };

  const destroyBuffers = () => {
    for (const buffer of [
      ...boidBuffers,
      ...cellBuffers,
      ...offsetBuffers,
      ...Object.values(gridBuffers),
    ]) {
      buffer.destroy();
    }
  };

  return {
    params,
    boidLimit,
    // For kernels that the view runs itself
    include,
    get boidGroups() {
      return boidGroups;
    },
    get boidBuffers() {
      return boidBuffers;
    },
    // The boid buffer the last frame wrote
    get current() {
      return current;
    },

    // Buffers the view's boids kernel binds as well (2D's raster)
    setViewBuffers: (buffers: Record<string, GPUBuffer>) => {
      viewBuffers = buffers;
      bindBoids();
    },

    // Restarts with newly generated boids, in the bounds and grid the view gives
    setup: <Grid extends keyof typeof sharedParams | Name>(
      numBoids: number,
      gridTotalCells: number,
      gridParams: Record<Grid, number | readonly number[]>,
    ) => {
      destroyBuffers();
      blockGroups = getDispatchSize(gridTotalCells, blockCells, maxBlocks);
      const blocks = blockGroups[0] * blockGroups[1];
      boidGroups = getDispatchSize(numBoids, boidBlockSize, maxBlocks);
      updateGroups = getDispatchSize(
        numBoids,
        kernels.searchBlockSize,
        maxBlocks,
      );

      for (const name in gridParams) {
        params.set(name, gridParams[name]);
      }
      params.set("numBoids", numBoids);
      params.set("gridTotalCells", gridTotalCells);
      params.set("boidStride", boidGroups[0] * boidBlockSize);
      params.set("updateGroupsX", updateGroups[0]);
      params.set("rngSeed", Math.floor(Math.random() * 10000000));
      params.set("blocks", blocks);
      params.set("blockGroupsX", blockGroups[0]);
      params.update();

      const createPair = (size: number) =>
        [0, 1].map(() => createStorageBuffer(device, size));
      boidBuffers = createPair(numBoids * kernels.boidBytes);
      cellBuffers = createPair(numBoids * 4);
      offsetBuffers = createPair(gridTotalCells * 4);
      gridBuffers = {
        // Cell counts, which the prefix sum turns into offsets
        gridOffsetsIn: createStorageBuffer(device, gridTotalCells * 4),
        gridSums: createStorageBuffer(device, blocks * 4),
      };
      const buffers = stepBuffers();
      prefixSum.setBuffers(buffers);
      bindBoids();
      current = 0;
      // The first step only puts the boids in grid order: with no offsets yet, it
      // finds no neighbours either
      stepTime = 0;

      const encoder = device.createCommandEncoder();
      const pass = encoder.beginComputePass();
      generateBoidsShader.dispatch(
        pass,
        generateBoidsShader.createBindGroup(buffers[0]),
        ...boidGroups,
      );
      pass.end();
      device.queue.submit([encoder.finish()]);
    },

    // Runs a frame of the simulation, after the view has set its params for it
    encode: (encoder: GPUCommandEncoder, deltaTime: number) => {
      // The boids were counted for a step this long, so the frame's time is for the next
      params.set("dt", stepTime);
      params.set("nextDt", deltaTime);
      params.update();
      stepTime = deltaTime;

      const pass = encoder.beginComputePass();
      prefixSum.dispatch(pass, current, blockGroups);
      // Compute boid behaviours (2D also draws the boids here)
      boidsShader.dispatch(pass, boidsBindGroups[current], ...updateGroups);
      pass.end();
      current = 1 - current;
    },

    dispose: () => {
      destroyBuffers();
      params.dispose();
    },
  };
};
