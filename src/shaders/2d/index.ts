import { NodeMaterial, type StorageBufferAttribute } from "three/webgpu";
import {
  Fn,
  screenCoordinate,
  select,
  storage,
  uint,
  unpackUnorm4x8,
  uvec2,
  vec4,
} from "three/tsl";
import type { BoidKernels } from "..";
import neighbours from "../neighbours.wgsl?raw";
import include from "./boid.wgsl?raw";
import boids from "./compute/boids.wgsl?raw";
import generateBoids from "./compute/generateBoids.wgsl?raw";
import raster from "./raster.wgsl?raw";

export const kernels2d: BoidKernels = {
  label: "2d",
  include,
  generateBoids,
  boids: `${boids}\n${neighbours}\n${raster}`,
  viewBindings: ["raster"],
  boidBytes: 16,
  searchBlockSize: 64,
  tileSize: 192,
  boidLimitPerGroup: 1024,
};

// Shows the raster the boids kernel draws into, one pixel per screen pixel. Pixels
// no boid covered are still 0, and show the background.
export const createRasterMaterial = (
  raster: StorageBufferAttribute,
  width: number,
  height: number,
  background: readonly [number, number, number],
) => {
  const pixels = storage(raster, "uint", width * height).toReadOnly();
  const material = new NodeMaterial();
  material.fragmentNode = Fn(() => {
    // The raster's rows go from the bottom of the screen up
    const pixel = uvec2(screenCoordinate);
    const row = uint(height - 1).sub(pixel.y);
    const packed = pixels.element(row.mul(width).add(pixel.x));
    return select(
      packed.equal(uint(0)),
      vec4(...background, 1),
      unpackUnorm4x8(packed),
    );
  })();
  return material;
};
