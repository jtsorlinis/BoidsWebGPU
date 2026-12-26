import {
  Color,
  DoubleSide,
  MeshStandardNodeMaterial,
  type Node,
  NodeMaterial,
  type StorageBufferAttribute,
  type StorageBufferNode,
} from "three/webgpu";
import {
  Fn,
  mix,
  normalWorldGeometry,
  positionGeometry,
  pow,
  sRGBTransferEOTF,
  screenCoordinate,
  smoothstep,
  storage,
  uint,
  uvec2,
  vec2,
  vec3,
  vec4,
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

export const kernels3d: BoidKernels = {
  label: "3d",
  include,
  generateBoids: generateBoids3d,
  boids: `${boids3d}\n${neighbours}`,
  viewBindings: [],
  // A PackedBoid
  boidBytes: 24,
  searchBlockSize: 64,
  // Keep the tile and shared row range within 5,376 bytes on the RTX 4070
  tileSize: 219,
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
  let vertex: Node<"uint"> = vertexIndex;
  if (triangles) {
    const listed = storage(triangles, "uint", numBoids * 6).toReadOnly();
    vertex = listed.element(vertexIndex.div(3)).mul(3).add(vertexIndex.mod(3));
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

// Copies the shadow map cullBirds drew into three.js's, where area is the flock's part
// of the map (x, y, width and height in texels)
export const createShadowCopyMaterial = (
  depths: StorageBufferNode<"float">,
  area: Node<"vec4">,
  mapSize: number,
) => {
  const material = new NodeMaterial();
  // Otherwise three.js draws it with the shadow material, which ignores the vertexNode
  material.allowOverride = false;
  material.colorWrite = false;
  const corner = positionGeometry.xy.mul(vec2(1, -1)).add(0.5);
  const texel = area.xy.add(corner.mul(area.zw)).div(mapSize);
  material.vertexNode = vec4(texel.x.mul(2).sub(1), texel.y.mul(-2).add(1), 0, 1);
  const slot = uvec2(screenCoordinate.sub(area.xy));
  material.depthNode = depths
    .element(slot.y.mul(uint(area.z)).add(slot.x))
    .oneMinus();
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
