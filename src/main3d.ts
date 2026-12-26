import {
  Box3,
  BufferGeometry,
  Color,
  DirectionalLight,
  HemisphereLight,
  IndirectStorageBufferAttribute,
  MathUtils,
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
  Vector3,
  Vector4,
} from "three/webgpu";
import {
  cameraPosition,
  mix,
  positionWorld,
  saturate,
  storage,
  uniform,
  vec4,
} from "three/tsl";
import { CSMShadowNode } from "three/addons/csm/CSMShadowNode.js";
import { createCamera3D } from "./cameras";
import {
  createBoidCompute,
  edgeMargin,
  getGridEdge,
  visualRange,
} from "./compute";
import {
  ComputeShader,
  type GPUContext,
  createStorageBuffer,
  shareWithRenderer,
} from "./gpu";
import {
  buildBirdArgs,
  createBoidMaterial,
  createShadowCopyMaterial,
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
// Small flocks keep the single draw for all passes
const singleDrawLimit = 1 << 16;
// From about here cullBirds draws the far shadow map faster than the hardware
const drawnShadowLimit = 3 << 18;
// Once the birds are culled, the far shadow camera only sees this layer
const farShadowLayer = 1;
// Around what the near cascade covers, for a bird's wings, the shadow filter and
// the end of the cascade, which three.js's frustum for it falls just short of
const nearMargin = 0.6;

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

  // Moves the cascades to where they'll be in this frame. three.js only does so as it renders.
  place() {
    super.updateBefore({} as NodeFrame);
    for (const light of this.lights) {
      light.shadow!.updateMatrices(light as unknown as DirectionalLight);
    }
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
    worldToPixel: "mat4x4<f32>",
    viewSize: "vec2<f32>",
    nearPlane: "f32",
    worldToShadow: "mat4x4<f32>",
    shadowSize: "vec2<f32>",
    nearMin: "vec3<f32>",
    nearMax: "vec2<f32>",
    gridEdge: "vec3<f32>",
  });

  const [cullBirdsShader, buildBirdArgsShader] = await Promise.all([
    ComputeShader.create(device, "cullBirds", `${cullBirds}\n${compute.include}`, [
      "params",
      "boids",
      "triangles",
      "triangleCount",
      "shadowDepth",
    ]),
    ComputeShader.create(device, "buildBirdArgs", buildBirdArgs, [
      "triangleCount",
      "birdDraws",
    ]),
  ]);
  // The visible triangles and the near shadow map's are listed one after the other
  const triangleCount = createStorageBuffer(device, 8);
  const birdDraws = device.createBuffer({
    size: 32,
    usage: GPUBufferUsage.STORAGE | GPUBufferUsage.INDIRECT | GPUBufferUsage.COPY_DST,
  });
  const nearDrawOffset = 16;
  const indirect = new IndirectStorageBufferAttribute(new Uint32Array(8), 1);
  shareWithRenderer(renderer, birdDraws, indirect);
  const birdArgsBindGroup = buildBirdArgsShader.createBindGroup({
    triangleCount,
    birdDraws,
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
  const ambient = new HemisphereLight(ambientSky, ambientGround, ambientIntensity);
  // three.js builds the scene's pipelines again if the far shadow pass has other lights
  for (const light of [sun, ambient]) light.layers.enableAll();
  scene.add(sun, sun.target, ambient);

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
  const birdGeometry = new BufferGeometry();
  const visibleBirds = new BufferGeometry();
  // The GPU fills in the count, but three.js skips a draw with no range
  visibleBirds.setDrawRange(0, 3);
  visibleBirds.setIndirect(indirect);

  // Three caches the shadow material per mesh. Keep the position shader
  // and buffer fixed for each mesh, including when switching shapes.
  const createMesh = (geometry: BufferGeometry, material: MeshStandardNodeMaterial) => {
    const mesh = new Mesh(geometry, material);
    mesh.frustumCulled = false;
    mesh.castShadow = mesh.receiveShadow = true;
    mesh.onBeforeShadow = (_renderer, _object, _camera, _shadowCamera, _geometry, depth) => {
      depth.colorWrite = false;
      visibleBirds.indirectOffset = nearDrawOffset;
    };
    mesh.onAfterShadow = () => {
      visibleBirds.indirectOffset = 0;
    };
    scene.add(mesh);
    return mesh;
  };

  // cullBirds draws the far shadow map of a large flock, this only copies it
  const shadowArea = uniform(new Vector4());
  let shadowDepth = createStorageBuffer(device, 4);
  const shadowDepthNode = storage(
    shareWithRenderer(renderer, shadowDepth),
    "float",
    mapSize * mapSize,
  ).toReadOnly();
  const shadowCopy = new Mesh(
    new PlaneGeometry(1, 1),
    createShadowCopyMaterial(shadowDepthNode, shadowArea, mapSize),
  );
  shadowCopy.layers.set(farShadowLayer);
  shadowCopy.frustumCulled = false;
  shadowCopy.castShadow = true;
  scene.add(shadowCopy);

  let numBoids = initialBoids;
  let pendingNumBoids = 0;
  let computeShadows = false;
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
      birdMeshes[i].visible = birds && !computeShadows && compute.current === i;
      triangleMeshes[i].visible = !birds && compute.current === i;
    }
    visibleBirdMeshes.forEach((mesh, i) => {
      mesh.visible = birds && compute.current === i;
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

  const createShadowDepth = (texels: number) => {
    shadowDepth.destroy();
    shadowDepth = createStorageBuffer(device, texels * 4);
    shadowDepthNode.value = shareWithRenderer(renderer, shadowDepth);
    cullBindGroups = compute.boidBuffers.map((boids, i) =>
      cullBirdsShader.createBindGroup({
        params: compute.params.buffer,
        boids,
        // Free until the next step, and just big enough for both lists
        triangles: compute.boidBuffers[1 - i],
        triangleCount,
        shadowDepth,
      }),
    );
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

    // Covers the floor and the boids, which are less than 0.1 from their centre to a wingtip
    const gridEdge = getGridEdge(gridDimX, gridDimY, gridDimZ);
    receivers.max.fromArray(gridEdge).addScalar(0.1);
    receivers.min.copy(receivers.max).negate();

    disposeMeshes();
    compute.setup(numBoids, gridDimX * gridDimY * gridDimZ, {
      xBound,
      yBound,
      zBound,
      gridDimX,
      gridDimY,
      gridDimZ,
      gridEdge,
    });

    triangles.setDrawRange(0, numBoids * 3);
    birdGeometry.setDrawRange(0, numBoids * 9);

    // Only the shape that's drawn gets its shaders built
    const buffers = compute.boidBuffers.map((boids) =>
      shareWithRenderer(renderer, boids),
    );
    const meshes = (geometry: BufferGeometry, birds: boolean) =>
      buffers.map((boids) =>
        createMesh(geometry, createBoidMaterial(boids, numBoids, birds)),
      );
    triangleMeshes = meshes(triangles, false);
    birdMeshes = meshes(birdGeometry, true);
    visibleBirdMeshes = [];

    computeShadows =
      numBoids > drawnShadowLimit &&
      device.limits.maxStorageBufferBindingSize >= mapSize * mapSize * 4;
    shadowCopy.visible = computeShadows;
    createShadowDepth(1);

    if (numBoids > singleDrawLimit) {
      for (const mesh of birdMeshes) mesh.layers.set(farShadowLayer);
      visibleBirdMeshes = buffers.map((boids, i) =>
        createMesh(
          visibleBirds,
          createBoidMaterial(boids, numBoids, true, buffers[1 - i]),
        ),
      );
      device.queue.writeBuffer(
        birdDraws,
        0,
        new Uint32Array([0, 1, 0, 0, 0, 1, numBoids * 9, 0]),
      );
    }
    showBoids();
  };

  const worldToPixel = new Matrix4();
  const worldToShadow = new Matrix4();
  const shadowBounds = new Box3();
  const point = new Vector3();

  // Where cullBirds draws the far shadow map, and which birds it lists for the near one
  const placeShadows = () => {
    csm.place();
    const [near, far] = csm.lights.map((light) => light.shadow!);
    // To texels, and to 1 for what's closest to the sun
    worldToShadow
      .makeScale(mapSize, -mapSize, -1)
      .setPosition(0, mapSize, 1)
      .multiply(far.matrix);
    // The part of the map that the flock can reach, the same size wherever the camera
    // is, or none of it if cullBirds doesn't need to draw it
    const limit = computeShadows && far.autoUpdate ? mapSize : 0;
    shadowBounds.copy(receivers).applyMatrix4(worldToShadow);
    shadowBounds.getSize(point);
    const width = Math.min(Math.ceil(point.x) + 1, limit);
    const height = Math.min(Math.ceil(point.y) + 1, limit);
    const x = MathUtils.clamp(Math.floor(shadowBounds.min.x), 0, mapSize - width);
    const y = MathUtils.clamp(Math.floor(shadowBounds.min.y), 0, mapSize - height);
    shadowArea.value.set(x, y, width, height);
    worldToShadow.premultiply(new Matrix4().makeTranslation(-x, -y, 0));

    // Birds between the sun and what the camera sees of the near cascade
    shadowBounds.makeEmpty();
    if (near.autoUpdate) {
      const { vertices } = csm.frustums[0];
      for (const corner of [...vertices.near, ...vertices.far]) {
        shadowBounds.expandByPoint(
          point.copy(corner).applyMatrix4(camera.matrixWorld).applyMatrix4(worldToShadow),
        );
      }
      const { left, right, top, bottom, near: start, far: end } = far.camera;
      point.set(mapSize / (right - left), mapSize / (top - bottom), 1 / (end - start));
      shadowBounds.expandByVector(point.multiplyScalar(nearMargin));
    }

    const { params } = compute;
    params.set("worldToShadow", worldToShadow.scale(flipZ).elements);
    params.set("shadowSize", [width, height]);
    params.set("nearMin", shadowBounds.min.toArray());
    params.set("nearMax", [shadowBounds.max.x, shadowBounds.max.y]);
  };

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
    if (csm.camera) placeShadows();
    compute.params.update();
    // Grows in steps of 8M texels, as the area depends on the window's shape
    const texels = shadowArea.value.z * shadowArea.value.w;
    if (shadowDepth.size < texels * 4) {
      createShadowDepth(((texels - 1) | 0x7fffff) + 1);
    }
    encoder.clearBuffer(shadowDepth, 0, texels * 4);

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
    const culled = birds && numBoids > singleDrawLimit;
    if (culled) {
      cullBirdsInView(encoder);
    }
    csm.lights[1]?.shadow!.camera.layers.set(culled ? farShadowLayer : 0);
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
      birdDraws.destroy();
      triangleCount.destroy();
      shadowDepth.destroy();
      shadowCopy.geometry.dispose();
      shadowCopy.material.dispose();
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
