import {
  Color,
  DoubleSide,
  MeshStandardNodeMaterial,
  type StorageBufferAttribute,
} from "three/webgpu";
import {
  Fn,
  instanceIndex,
  mix,
  normalWorldGeometry,
  pow,
  sRGBTransferEOTF,
  select,
  smoothstep,
  storage,
  uint,
  uniform,
  vec3,
  vertexIndex,
  wgsl,
  wgslFn,
} from "three/tsl";
import type { BoidKernels } from "..";
import neighbours from "../neighbours.wgsl?raw";
import birdShape from "./birdShape.wgsl?raw";
import include from "./boid3d.wgsl?raw";
import boids3d from "./compute/boids3d.wgsl?raw";
import cullBirds3d from "./compute/cullBirds.wgsl?raw";
import generateBoids3d from "./compute/generateBoids3d.wgsl?raw";

export { default as buildBirdArgs } from "./compute/buildBirdArgs.wgsl?raw";
export const cullBirds = `${cullBirds3d}\n${birdShape}`;

export const birdsPerInstance = 256;

export const kernels3d: BoidKernels = {
  label: "3d",
  include,
  generateBoids: generateBoids3d,
  boids: `${boids3d}\n${neighbours}\nconst birdsPerInstance = ${birdsPerInstance}u;`,
  viewBindings: ["shadowDraw"],
  // A PackedBoid
  boidBytes: 24,
  searchBlockSize: 64,
  // Keep the tile and shared row range within 5,376 bytes on the RTX 4070
  tileSize: 222,
  boidLimitPerGroup: 256,
};

const triangleVertex = wgslFn(`
fn triangleVertex(pos: vec3<f32>, vel: vec3<f32>, corner: u32) -> vec3<f32> {
  const halfPi = 1.57079632679;
  const boidScale = 0.1;

  // The triangle's corners: (-0.4, -0.5), (0, 0.5), (0.4, -0.5)
  let local = vec3<f32>((f32(corner) - 1.0) * 0.4, select(-0.5, 0.5, corner == 1u), 0.0);
  var v = local * boidScale;

  let pitch = atan2(vel.y, length(vel.xz)) - halfPi;
  v = vec3<f32>(-v.y * sin(pitch) + v.x * cos(pitch), v.y * cos(pitch) + v.x * sin(pitch), v.z);
  let yaw = atan2(vel.x, vel.z) - halfPi;
  v = vec3<f32>(v.x * cos(yaw) + v.z * sin(yaw), v.y, v.z * cos(yaw) - v.x * sin(yaw));

  let world = v + pos;
  return vec3<f32>(world.xy, -world.z);
}
`);

const birdVertex = wgslFn(
  `
fn birdVertex(pos: vec3<f32>, vel: vec3<f32>, corner: u32) -> vec3<f32> {
  let world = birdCorner(getBirdPose(pos, vel), corner) * birdScale + pos;
  return vec3<f32>(world.xy, -world.z);
}
`,
  [wgsl(birdShape)],
);

// Places each boid's triangle or bird from a boid buffer, or just the bird
// triangles listed
export const createBoidMaterial = (
  boids: StorageBufferAttribute,
  numBoids: number,
  birds: boolean,
  triangles?: StorageBufferAttribute,
) => {
  const boidVertex = birds ? birdVertex : triangleVertex;
  // Each boid is 6 floats, see PackedBoid
  const packed = storage(boids, "float", numBoids * 6).toReadOnly();
  const vertices = birds ? 9 : 3;
  let vertex = birds
    ? instanceIndex.mul(birdsPerInstance * 9).add(vertexIndex)
    : vertexIndex;
  if (triangles) {
    const visible = storage(triangles, "uint", numBoids * 3).toReadOnly();
    vertex = visible.element(vertexIndex.div(3)).mul(3).add(vertexIndex.mod(3));
  } else if (birds && numBoids % birdsPerInstance !== 0) {
    // Collapse any padding in the final instance to the first bird's beak.
    // A literal here would compile a new shader for every slider position.
    const vertexCount = uniform(numBoids * vertices, "uint");
    vertex = select(vertex.lessThan(vertexCount), vertex, uint(0));
  }
  const boid = vertex.div(vertices).mul(6);

  // Flat triangles, so their normals face whichever side is visible, and follow the wings
  const material = new MeshStandardNodeMaterial({
    color: new Color(1, 0.02, 0),
    roughness: 0.5,
    metalness: 0,
    side: DoubleSide,
    flatShading: true,
  });
  material.positionNode = boidVertex({
    pos: vec3(
      packed.element(boid),
      packed.element(boid.add(1)),
      packed.element(boid.add(2)),
    ),
    vel: vec3(
      packed.element(boid.add(3)),
      packed.element(boid.add(4)),
      packed.element(boid.add(5)),
    ),
    corner: vertex.mod(vertices),
  });
  return material;
};

const zenithSky = vec3(0.45, 0.55, 0.71);
const horizonSky = vec3(0.65, 0.76, 0.88);
const horizonGlow = vec3(0.84, 0.92, 0.94);
const groundSky = vec3(0.44, 0.42, 0.4);

export const skyNode = Fn(() => {
  const dirY = normalWorldGeometry.y;

  const skyBlend = smoothstep(0.0, 0.95, dirY.mul(0.5).add(0.5));
  const groundBlend = smoothstep(-0.08, 0.02, dirY);
  const skyMix = pow(skyBlend, 0.8);
  const glow = smoothstep(-0.01, 0.05, dirY).mul(
    smoothstep(0.08, 0.22, dirY).oneMinus(),
  );

  const sky = mix(horizonSky, zenithSky, skyMix);
  const base = mix(groundSky, sky, groundBlend);
  // The renderer works in linear, and converts back to sRGB for the screen
  return sRGBTransferEOTF(mix(base, horizonGlow, glow.mul(0.7)));
})();
