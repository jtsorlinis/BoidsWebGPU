import {
  Box3,
  BufferGeometry,
  Color,
  DirectionalLight,
  HemisphereLight,
  IndirectStorageBufferAttribute,
  InstancedBufferGeometry,
  Matrix4,
  Mesh,
  MeshStandardNodeMaterial,
  type Node,
  type NodeFrame,
  PCFShadowMap,
  PerspectiveCamera,
  PlaneGeometry,
  RedFormat,
  SRGBColorSpace,
  Scene,
  Uint16BufferAttribute,
  Vector3,
} from "three/webgpu";
import {
  cameraPosition,
  mix,
  positionWorld,
  saturate,
  uniform,
  vec4,
} from "three/tsl";
import { CSMShadowNode } from "three/addons/csm/CSMShadowNode.js";
import { createCamera3D } from "./cameras";
import { createBoidCompute, edgeMargin, visualRange } from "./compute";
import {
  ComputeShader,
  type GPUContext,
  createStorageBuffer,
  shareWithRenderer,
} from "./gpu";
import {
  birdsPerInstance,
  buildBirdArgs,
  createBoidMaterial,
  cullBirds,
  kernels3d,
  skyNode,
} from "./shaders/3d";

const sunDirection = new Vector3(
  -0.3213937660622072,
  -0.7660444011712928,
  -0.5566704252156701,
);
const sunColour = new Color().setRGB(1, 0.95686275, 0.8392157, SRGBColorSpace);
const sunIntensity = Math.PI;
const ambientSky = new Color().setRGB(0.36, 0.45, 0.62, SRGBColorSpace);
const ambientGround = new Color().setRGB(0.3, 0.28, 0.26, SRGBColorSpace);
const ambientIntensity = Math.PI;
// Simulation Z has the opposite sign to the scene's
const flipZ = new Vector3(1, 1, -1);
const shadowMapSize = 8192;
// Small flocks keep the single draw for both passes
const singleDrawLimit = 1 << 16;
// Only the shadow cameras see this layer
const shadowLayer = 1;

// Three creates a colour attachment alongside each depth map. Our opaque
// casters only write depth, so one channel suffices. Set the format after
// cascade setup and before the renderer allocates the textures.
class BoidShadows extends CSMShadowNode {
  override updateBefore(frame: NodeFrame) {
    const result = super.updateBefore(frame);
    if (!frame.renderer?.shadowMap.transmitted) {
      for (const light of this.lights) {
        const target = light.shadow?.map;
        if (target) target.texture.format = RedFormat;
      }
    }
    return result;
  }
}

export const createSim = async (
  { device, renderer }: GPUContext,
  canvas: HTMLCanvasElement,
  initialBoids: number,
) => {
  renderer.outputColorSpace = SRGBColorSpace;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;

  const compute = await createBoidCompute(device, kernels3d, {
    zBound: "f32",
    gridDimZ: "u32",
    shadowZ: "f32",
    worldToPixel: "mat4x4<f32>",
    viewSize: "vec2<f32>",
    nearPlane: "f32",
  });

  // One indexed draw for the near cascade. The GPU fills in the counts and
  // the three offsets stay zero.
  const shadowDraw = device.createBuffer({
    size: 20,
    usage: GPUBufferUsage.STORAGE | GPUBufferUsage.INDIRECT,
  });
  const indirect = new IndirectStorageBufferAttribute(new Uint32Array(5), 1);
  shareWithRenderer(renderer, shadowDraw, indirect);
  compute.setViewBuffers({ shadowDraw });

  const [cullBirdsShader, buildBirdArgsShader] = await Promise.all([
    ComputeShader.create(device, "cullBirds", `${cullBirds}\n${compute.include}`, [
      "params",
      "boids",
      "triangles",
      "triangleCount",
    ]),
    ComputeShader.create(device, "buildBirdArgs", buildBirdArgs, [
      "triangleCount",
      "birdDraw",
    ]),
  ]);
  const triangleCount = createStorageBuffer(device, 4);
  const birdDraw = device.createBuffer({
    size: 16,
    usage: GPUBufferUsage.STORAGE | GPUBufferUsage.INDIRECT,
  });
  const birdIndirect = new IndirectStorageBufferAttribute(new Uint32Array(4), 1);
  shareWithRenderer(renderer, birdDraw, birdIndirect);
  const birdArgsBindGroup = buildBirdArgsShader.createBindGroup({
    triangleCount,
    birdDraw,
  });
  let cullBindGroups: GPUBindGroup[] = [];

  const scene = new Scene();
  scene.backgroundNode = skyNode;

  const camera = new PerspectiveCamera(
    60,
    canvas.width / canvas.height,
    0.3,
    1000,
  );
  const abort = new AbortController();
  const controls = createCamera3D(camera, canvas, abort.signal);

  const sun = new DirectionalLight(sunColour, sunIntensity);
  sun.position.copy(sunDirection).negate();
  sun.castShadow = true;
  const mapSize = Math.min(shadowMapSize, device.limits.maxTextureDimension2D);
  sun.shadow.mapSize.set(mapSize, mapSize);
  sun.shadow.bias = -0.0001;
  sun.shadow.normalBias = 0.01;
  sun.shadow.radius = 2;
  sun.shadow.camera.layers.enable(shadowLayer);
  const csm = new BoidShadows(sun, {
    cascades: 2,
    mode: "custom",
    customSplitsCallback: (_cascades, _near, _far, breaks) => {
      breaks.push(0.2, 1);
    },
  });
  const shadowFadeScale = uniform(0);
  const shadowFadeBias = uniform(0);
  const cameraToPixel = positionWorld.sub(cameraPosition);
  const shadowFade = saturate(
    cameraToPixel.dot(cameraToPixel).mul(shadowFadeScale).add(shadowFadeBias),
  );
  // CSMShadowNode is a vec4, its types just don't say so
  const csmShadow = csm as unknown as Node<"vec4">;
  sun.shadow.shadowNode = mix(csmShadow, vec4(1, 1, 1, 1), shadowFade);
  scene.add(sun, sun.target);
  scene.add(new HemisphereLight(ambientSky, ambientGround, ambientIntensity));

  const floorGeometry = new PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
  const floorMaterial = new MeshStandardNodeMaterial({
    color: 0xffffff,
    roughness: 0.5,
    metalness: 0,
  });
  const floor = new Mesh(floorGeometry, floorMaterial);
  floor.receiveShadow = true;
  scene.add(floor);

  const triangles = new BufferGeometry();
  const birdGeometry = new InstancedBufferGeometry();
  // Each wing starts with the same two points on the spine, so share both.
  // Batch many birds per instance.
  const indices = [];
  for (let i = 0; i < birdsPerInstance; ++i) {
    for (const corner of [0, 1, 2, 3, 4, 5, 3, 4, 8]) {
      indices.push(i * 9 + corner);
    }
  }
  const sharedIndex = new Uint16BufferAttribute(indices, 1);
  birdGeometry.setDrawRange(0, indices.length);
  const visibleBirds = new BufferGeometry();
  // The GPU fills in the count, but three.js skips a draw with no range
  visibleBirds.setDrawRange(0, 3);
  visibleBirds.setIndirect(birdIndirect);

  // Three caches the shadow material per mesh. Keep the position shader
  // and buffer fixed for each mesh, including when switching shapes.
  const createMesh = (material: MeshStandardNodeMaterial, birds: boolean) => {
    const mesh = new Mesh(birds ? birdGeometry : triangles, material);
    mesh.frustumCulled = false;
    mesh.castShadow = mesh.receiveShadow = true;
    mesh.onBeforeShadow = (_renderer, _object, _camera, camera, geometry, depth) => {
      depth.colorWrite = false;
      if (birds && camera === csm.lights[0].shadow!.camera) geometry.setIndirect(indirect);
    };
    mesh.onAfterShadow = () => {
      if (birds) birdGeometry.setIndirect(null);
    };
    scene.add(mesh);
    return mesh;
  };

  let numBoids = initialBoids;
  let pendingNumBoids = 0;
  let viewWidth = 0;
  let viewHeight = 0;

  // One of each for each boid buffer, the boids are drawn from whichever was just written
  let triangleMeshes: ReturnType<typeof createMesh>[] = [];
  let birdMeshes: typeof triangleMeshes = [];
  let visibleBirdMeshes: typeof triangleMeshes = [];
  // On to begin with, like the card's switch
  let birds = true;

  // Draws the boids just written, as the shape picked
  const showBoids = () => {
    for (let i = 0; i < birdMeshes.length; ++i) {
      birdMeshes[i].visible = birds && compute.current === i;
      triangleMeshes[i].visible = !birds && compute.current === i;
    }
    visibleBirdMeshes.forEach((mesh, i) => {
      mesh.visible = birdMeshes[i].visible;
    });
  };

  const disposeMeshes = () => {
    for (const mesh of [...triangleMeshes, ...birdMeshes, ...visibleBirdMeshes]) {
      scene.remove(mesh);
      mesh.material.dispose();
    }
  };

  const receivers = new Box3();
  const viewBounds = new Box3();

  // A cascade is sampled only at its slice of camera depth. Skip its shadow
  // pass when neither the floor nor the flock can receive a shadow there.
  const updateShadowVisibility = () => {
    if (!csm.camera) return;
    camera.updateMatrixWorld();
    viewBounds.copy(receivers).applyMatrix4(camera.matrixWorldInverse);
    const far = Math.min(camera.far, csm.maxFar);
    let start = camera.near;
    for (let i = 0; i < csm.lights.length; i++) {
      const end = camera.near + csm.breaks[i] * (far - camera.near);
      const shadow = csm.lights[i].shadow!;
      shadow.autoUpdate = -viewBounds.min.z >= start && -viewBounds.max.z <= end;
      if (i === 0 && shadow.autoUpdate) {
        // Light travels towards -Z. Find the most negative world Z of
        // the near frustum (simulation Z has the opposite sign).
        const m = camera.matrixWorld.elements;
        const p = camera.projectionMatrix.elements;
        const slope = m[10] + Math.abs(m[2] / p[0]) + Math.abs(m[6] / p[5]);
        const z = end * Math.max(0, slope) - camera.position.z;
        // A 1/3 s step moves a boid at most 4/3 along Z after steering.
        // Round out to 2 for wings and bias, then allow for PCF filtering.
        const texel = (shadow.camera.right - shadow.camera.left) / mapSize;
        compute.params.set("shadowZ", z + 2 + 4 * texel);
      }
      start = end;
    }
  };

  const updateShadows = (spaceBounds: number) => {
    const shadowDistance = spaceBounds * 6.5;
    csm.maxFar = shadowDistance;
    // Far enough back towards the sun to catch every boid between it and the view
    csm.lightMargin = spaceBounds * 4;
    const far = csm.lightMargin + shadowDistance * 2;
    for (const { shadow } of [sun, ...csm.lights]) {
      shadow!.camera.far = far;
      shadow!.camera.updateProjectionMatrix();
    }

    const fadeNearSq = (0.95 * shadowDistance) ** 2;
    shadowFadeScale.value = 1 / (shadowDistance ** 2 - fadeNearSq);
    shadowFadeBias.value = -fadeNearSq * shadowFadeScale.value;

    // The cascades are made on the first render, after that they need updating
    if (csm.camera) {
      csm.updateFrustums();
    }
  };

  const setup = () => {
    const spaceBounds = Math.max(
      1,
      Math.pow(numBoids, 1 / 3) / 7.5 + edgeMargin,
    );
    controls.resetView(spaceBounds * 3.8);
    floor.scale.set(spaceBounds * 4, 1, spaceBounds * 4);
    floor.position.y = -spaceBounds - 1;
    updateShadows(spaceBounds);

    const xBound = 2 * spaceBounds - edgeMargin;
    const yBound = spaceBounds - edgeMargin;
    const zBound = 2 * spaceBounds - edgeMargin;

    // Spatial grid setup, GPU cells are half as wide in x
    const gridDimX = (Math.floor((xBound * 2) / visualRange) + 20) * 2;
    const gridDimY = Math.floor((yBound * 2) / visualRange) + 20;
    const gridDimZ = Math.floor((zBound * 2) / visualRange) + 20;

    // The padded grid covers the floor and the boids. Allow for a final
    // step (up to 1.34 units), the bird's wings and rounding to whole cells.
    receivers.max
      .set(gridDimX / 4, gridDimY / 2, gridDimZ / 2)
      .multiplyScalar(visualRange)
      .addScalar(2);
    receivers.min.copy(receivers.max).negate();

    disposeMeshes();
    compute.setup(numBoids, gridDimX * gridDimY * gridDimZ, {
      xBound,
      yBound,
      zBound,
      gridDimX,
      gridDimY,
      gridDimZ,
      // Draw all casters until the cascades exist.
      shadowZ: gridDimZ * visualRange,
    });

    triangles.setDrawRange(0, numBoids * 3);
    birdGeometry.instanceCount = Math.ceil(numBoids / birdsPerInstance);
    // Apple's GPUs mix the wings' shading across shared points. In large flocks
    // only the shadows use this geometry.
    birdGeometry.setIndex(numBoids > singleDrawLimit ? sharedIndex : null);

    // Only the shape that's drawn gets its shaders built
    const buffers = compute.boidBuffers.map((boids) =>
      shareWithRenderer(renderer, boids),
    );
    const meshes = (birds: boolean) =>
      buffers.map((boids) =>
        createMesh(createBoidMaterial(boids, numBoids, birds), birds),
      );
    triangleMeshes = meshes(false);
    birdMeshes = meshes(true);
    visibleBirdMeshes = [];
    if (numBoids > singleDrawLimit) {
      for (const mesh of birdMeshes) mesh.layers.set(shadowLayer);
      visibleBirdMeshes = buffers.map((boids, i) => {
        const material = createBoidMaterial(boids, numBoids, true, buffers[1 - i]);
        const mesh = new Mesh(visibleBirds, material);
        mesh.frustumCulled = false;
        mesh.receiveShadow = true;
        scene.add(mesh);
        return mesh;
      });
      cullBindGroups = compute.boidBuffers.map((boids, i) =>
        cullBirdsShader.createBindGroup({
          params: compute.params.buffer,
          boids,
          // Free until the next step, so the visible triangles go there
          triangles: compute.boidBuffers[1 - i],
          triangleCount,
        }),
      );
    }
    showBoids();
  };

  const worldToPixel = new Matrix4();

  // Most birds are smaller than a pixel: list the triangles that cover a pixel
  // centre in the view about to be drawn
  const cullBirdsInView = (encoder: GPUCommandEncoder) => {
    camera.updateMatrixWorld();
    worldToPixel
      .makeScale(viewWidth / 2, viewHeight / 2, 1)
      .setPosition(viewWidth / 2, viewHeight / 2, 0)
      .multiply(camera.projectionMatrix)
      .multiply(camera.matrixWorldInverse)
      .scale(flipZ);
    compute.params.set("worldToPixel", worldToPixel.elements);
    compute.params.set("viewSize", [viewWidth, viewHeight]);
    compute.params.set("nearPlane", camera.near);
    compute.params.update();

    const pass = encoder.beginComputePass();
    cullBirdsShader.dispatch(
      pass,
      cullBindGroups[compute.current],
      ...compute.boidGroups,
    );
    buildBirdArgsShader.dispatch(pass, birdArgsBindGroup, 1);
    pass.end();
  };

  setup();

  const frame = (deltaTime: number) => {
    // Restart here rather than from the slider, so it happens at most once a frame
    if (pendingNumBoids > 0) {
      numBoids = pendingNumBoids;
      pendingNumBoids = 0;
      setup();
    }

    if (canvas.width !== viewWidth || canvas.height !== viewHeight) {
      viewWidth = canvas.width;
      viewHeight = canvas.height;
      camera.aspect = viewWidth / viewHeight;
      camera.updateProjectionMatrix();
      if (csm.camera) {
        csm.updateFrustums();
      }
    }
    controls.update(deltaTime);
    updateShadowVisibility();

    const encoder = device.createCommandEncoder();
    compute.encode(encoder, deltaTime);
    if (birds && numBoids > singleDrawLimit) {
      cullBirdsInView(encoder);
    }
    device.queue.submit([encoder.finish()]);

    showBoids();
    renderer.render(scene, camera);
  };

  return {
    boidLimit: compute.boidLimit,
    frame,
    setNumBoids: (count: number) => {
      pendingNumBoids = Math.min(count, compute.boidLimit);
    },
    setBirds: (enabled: boolean) => {
      birds = enabled;
    },
    dispose: () => {
      abort.abort();
      disposeMeshes();
      shadowDraw.destroy();
      birdDraw.destroy();
      triangleCount.destroy();
      compute.dispose();
      // CSM detaches its cloned lights but leaves their render targets alive.
      for (const light of csm.lights) light.shadow!.dispose();
      csm.dispose();
      sun.shadow.dispose();
      floorGeometry.dispose();
      floorMaterial.dispose();
      triangles.dispose();
      birdGeometry.dispose();
      visibleBirds.dispose();
    },
  };
};
