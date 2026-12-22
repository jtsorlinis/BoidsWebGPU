import{d as e,n as t,r as n,t as r,y as i}from"./gpu-D1czWbnM.js";var{clamp:a,degToRad:o}=i,s=.1,c=.1,l=(e,t,n)=>Math.abs(t-e)<=n?t:e+Math.sign(t-e)*n,u=(e,t,n)=>{let r=!1,i=0,a=0;e.addEventListener(`pointerdown`,t=>{(t.button===0||t.button===2)&&(r=!0,i=t.clientX,a=t.clientY,e.setPointerCapture(t.pointerId),t.pointerType===`mouse`&&e.requestPointerLock?.()?.catch(()=>{}))},{signal:t}),e.addEventListener(`pointermove`,t=>{let o=document.pointerLockElement===e,s=o?t.movementX:t.clientX-i,c=o?t.movementY:t.clientY-a;i=t.clientX,a=t.clientY,r&&n(s,c)},{signal:t});let o=()=>{r&&(r=!1,document.pointerLockElement===e&&document.exitPointerLock())};return e.addEventListener(`pointerup`,o,{signal:t}),e.addEventListener(`pointercancel`,o,{signal:t}),e.addEventListener(`contextmenu`,e=>e.preventDefault(),{signal:t}),{isDragging:()=>r}},d=(e,t)=>{let n=1,r=1,i={x:0,y:0,orthoSize:1,resetView:e=>{i.x=0,i.y=0,i.orthoSize=e,n=e,r=n+Math.sqrt(n)/2},update:e=>{n=a(n,2,r),i.orthoSize+=(n-i.orthoSize)*Math.min(e*10,1)}};return u(e,t,(e,t)=>{let n=i.orthoSize/57.5;i.x-=e*s*n,i.y+=t*s*n}),e.addEventListener(`wheel`,e=>{let t=e.deltaMode===WheelEvent.DOM_DELTA_LINE?e.deltaY/3:e.deltaY/100;n+=t*c*(i.orthoSize/2)},{signal:t,passive:!0}),i},f=3,p=10,m=3,h=o(88),g=o(s*1.5),_=(e,t,n)=>{e.rotation.order=`YXZ`;let r={x:0,y:0,z:0},i=new Set,o=u(t,n,(t,n)=>{e.rotation.y-=t*g,e.rotation.x=a(e.rotation.x-n*g,-h,h)});window.addEventListener(`keydown`,e=>{e.ctrlKey||e.metaKey||e.altKey||i.add(e.code)},{signal:n}),window.addEventListener(`keyup`,e=>i.delete(e.code),{signal:n}),window.addEventListener(`blur`,()=>i.clear(),{signal:n});let s=(...e)=>e.some(e=>i.has(e)),c=(e,t,n,r)=>{let i=!!n-+!!t;return e*i<0&&(e=0),l(e,i,f*r)};return{resetView:t=>{e.position.set(0,0,t),e.rotation.set(0,0,0)},update:t=>{if(r.x=c(r.x,s(`KeyA`,`ArrowLeft`),s(`KeyD`,`ArrowRight`),t),r.y=c(r.y,s(`KeyQ`),s(`KeyE`),t),r.z=c(r.z,s(`KeyS`,`ArrowDown`),s(`KeyW`,`ArrowUp`),t),o.isDragging()){let n=p*(s(`ShiftLeft`,`ShiftRight`)?m:1)*t;e.translateX(r.x*n),e.translateY(r.y*n),e.translateZ(-r.z*n)}}}},v=`// The largest simulation has 65,535 * 1,024 boids, so any rank fits in 26 bits.\r
// Normally those bits hold the cell, with the rank in the high six bits. If\r
// either overflows, keep the full rank and recover the cell from the boid.\r
const cellBits = 26u;\r
const cellMask = (1u << cellBits) - 1u;\r
const overflowRank = 0xffffffffu >> cellBits;\r
\r
fn packSlot(cell: u32, rank: u32) -> u32 {\r
  return select(cell | (rank << cellBits), rank | (overflowRank << cellBits),\r
                rank >= overflowRank || cell > cellMask);\r
}\r
\r
var<workgroup> groupFirstCell: u32;\r
var<workgroup> groupLastCell: u32;\r
\r
// Boids are sorted by cell. Share the two endpoints that the group already\r
// loaded, including the last boid repeated to fill a partial group.\r
fn groupCells(cell: u32, localID: u32) -> vec2<u32> {\r
  if (localID == 0u) {\r
    groupFirstCell = cell;\r
  }\r
  if (localID == searchBlockSize - 1u) {\r
    groupLastCell = cell;\r
  }\r
  workgroupBarrier();\r
  return vec2<u32>(groupFirstCell, groupLastCell);\r
}\r
`,y=`// Shared by the prefix sum kernels, which also get the boid include for Params and blockSize\r
\r
fn getCell(groupID: u32, localID: u32, row: u32) -> u32 {\r
  return groupID * blockCells + row * blockSize + localID;\r
}\r
\r
var<workgroup> scanTemp : array<array<vec4<u32>, blockSize>, 2>;\r
\r
// Exclusive scan of a group's 4 rows of values in row order, total gets their sum\r
fn groupScan(values: vec4<u32>, localID: u32, total: ptr<function, u32>) -> vec4<u32> {\r
  // The previous scan may still be reading scanTemp\r
  workgroupBarrier();\r
  var inclusive = values;\r
  var buf = 0u;\r
  for (var offset = 1u; offset < blockSize; offset *= 2u) {\r
    scanTemp[buf][localID] = inclusive;\r
    workgroupBarrier();\r
    if (localID >= offset) {\r
      inclusive += scanTemp[buf][localID - offset];\r
    }\r
    buf ^= 1u;\r
  }\r
  buf ^= 1u;\r
  // The last step stored sums of each half of the rows\r
  let rowTotals = scanTemp[buf][blockSize - 1u] + scanTemp[buf][blockSize / 2u - 1u];\r
  *total = rowTotals.x + rowTotals.y + rowTotals.z + rowTotals.w;\r
  return inclusive - values + vec4<u32>(0u, rowTotals.x, rowTotals.x + rowTotals.y, *total - rowTotals.w);\r
}\r
`,b=`@binding(0) @group(0) var<uniform> params : Params;\r
@binding(1) @group(0) var<storage, read> gridOffsetsIn : array<u32>;\r
@binding(2) @group(0) var<storage, read_write> gridSums : array<u32>;\r
\r
var<workgroup> sumTemp : array<u32, blockSize>;\r
\r
@compute @workgroup_size(blockSize)\r
fn main(@builtin(local_invocation_index) localID : u32, @builtin(workgroup_id) GroupID : vec3<u32>) {\r
  let groupID = GroupID.x;\r
\r
  var sum = 0u;\r
  for (var row = 0u; row < 4u; row += 1u) {\r
    let cell = getCell(groupID, localID, row);\r
    if (cell < params.gridTotalCells) {\r
      sum += gridOffsetsIn[cell];\r
    }\r
  }\r
  sumTemp[localID] = sum;\r
  workgroupBarrier();\r
\r
  for (var stride = blockSize / 2u; stride > 0u; stride /= 2u) {\r
    if (localID < stride) {\r
      sumTemp[localID] += sumTemp[localID + stride];\r
    }\r
    workgroupBarrier();\r
  }\r
\r
  if (localID == 0u) {\r
    gridSums[groupID] = sumTemp[0];\r
  }\r
}\r
`,x=`@binding(0) @group(0) var<uniform> params : Params;\r
@binding(1) @group(0) var<storage, read_write> gridSums : array<u32>;\r
\r
// Single group, turns the block totals into block offsets in place\r
@compute @workgroup_size(blockSize)\r
fn main(@builtin(local_invocation_index) localID : u32) {\r
  var carry = 0u;\r
  for (var first = 0u; first < params.blocks; first += blockCells) {\r
    var sums = vec4<u32>();\r
    for (var row = 0u; row < 4u; row += 1u) {\r
      let i = first + row * blockSize + localID;\r
      if (i < params.blocks) {\r
        sums[row] = gridSums[i];\r
      }\r
    }\r
\r
    var total = 0u;\r
    let offsets = groupScan(sums, localID, &total) + carry;\r
    for (var row = 0u; row < 4u; row += 1u) {\r
      let i = first + row * blockSize + localID;\r
      if (i < params.blocks) {\r
        gridSums[i] = offsets[row];\r
      }\r
    }\r
    carry += total;\r
  }\r
}\r
`,S=`@binding(0) @group(0) var<uniform> params : Params;\r
@binding(1) @group(0) var<storage, read_write> gridOffsetsIn : array<u32>;\r
@binding(2) @group(0) var<storage, read_write> gridOffsets : array<u32>;\r
@binding(3) @group(0) var<storage, read> gridSums : array<u32>;\r
\r
// Scans each block of cells, starting from the block's offset from scanSums\r
@compute @workgroup_size(blockSize)\r
fn main(@builtin(local_invocation_index) localID : u32, @builtin(workgroup_id) GroupID : vec3<u32>) {\r
  let groupID = GroupID.x;\r
\r
  var counts = vec4<u32>();\r
  for (var row = 0u; row < 4u; row += 1u) {\r
    let cell = getCell(groupID, localID, row);\r
    if (cell < params.gridTotalCells) {\r
      counts[row] = gridOffsetsIn[cell];\r
    }\r
  }\r
\r
  var total = 0u;\r
  let offsets = groupScan(counts, localID, &total) + gridSums[groupID];\r
  for (var row = 0u; row < 4u; row += 1u) {\r
    let cell = getCell(groupID, localID, row);\r
    if (cell < params.gridTotalCells) {\r
      gridOffsets[cell] = offsets[row];\r
      // Reset the counts so the boids kernel can fill them in for next frame\r
      if (counts[row] != 0u) {\r
        gridOffsetsIn[cell] = 0u;\r
      }\r
    }\r
  }\r
}\r
`,C=`@binding(0) @group(0) var<uniform> params : Params;\r
@binding(1) @group(0) var<storage, read> grid : array<u32>;\r
@binding(2) @group(0) var<storage, read> gridOffsets : array<u32>;\r
@binding(3) @group(0) var<storage, read_write> sortedIndices : array<u32>;\r
@binding(4) @group(0) var<storage, read> boidsIn : array<PackedBoid>;\r
\r
@compute @workgroup_size(boidBlockSize)\r
fn main(@builtin(global_invocation_id) GlobalInvocationID : vec3<u32>) {\r
  let index = getBoidIndex(GlobalInvocationID);\r
\r
  if (index >= params.numBoids) {\r
    return;\r
  }\r
\r
  // Only the index moves, the boids kernel reads the boid through it\r
  let slot = grid[index];\r
  var cell = slot & cellMask;\r
  var rank = slot >> cellBits;\r
  if (rank == overflowRank) {\r
    // The low bits hold the full rank instead of a cell in this case.\r
    rank = cell;\r
    cell = getGridID(unpackBoid(boidsIn[index]).pos);\r
  }\r
  sortedIndices[gridOffsets[cell] + rank] = index;\r
}\r
`,w=256,T=w*4,E=(e,t,n)=>{let r=Math.ceil(e/t),i=Math.max(1,Math.ceil(r/n));return[Math.ceil(r/i),i]},D=(e,t)=>`
const boidBlockSize: u32 = 256;
const blockSize: u32 = ${w};
const blockCells: u32 = ${T};
const searchBlockSize: u32 = ${t.searchBlockSize};
const tileSize: u32 = ${t.tileSize};
// Passes for a group to stage a full tile, one boid per thread each pass
const stagePasses: u32 = (tileSize + searchBlockSize - 1u) / searchBlockSize;

${e}

fn getBoidIndex(id: vec3<u32>) -> u32 {
  return id.y * params.boidStride + id.x;
}

// Stateless random generation
fn pcg_hash(input: u32) -> u32 {
  let state = input * 747796405u + 2891336453u;
  let word = ((state >> ((state >> 28u) + 4u)) ^ state) * 277803737u;
  return (word >> 22u) ^ word;
}

fn rand_pcg(input: u32, min: f32, max: f32) -> f32 {
  let float = f32(pcg_hash(input)) / 4294967296.0;
  return float * (max - min) + min;
}

${t.include}
${v}
`,O=class e{shaders;bindGroups=[];constructor(e){this.shaders=e}static async create(t,n){let i=`${y}\n${n}`,a=await Promise.all([r.create(t,`sumBlocks`,`${b}\n${i}`,[`params`,`gridOffsetsIn`,`gridSums`]),r.create(t,`scanSums`,`${x}\n${i}`,[`params`,`gridSums`]),r.create(t,`prefixSum`,`${S}\n${i}`,[`params`,`gridOffsetsIn`,`gridOffsets`,`gridSums`])]);return new e(a)}setBuffers(e){this.bindGroups=this.shaders.map(t=>t.createBindGroup(e))}dispatch(e,t){let[n,r,i]=this.shaders;n.dispatch(e,this.bindGroups[0],t),r.dispatch(e,this.bindGroups[1],1),i.dispatch(e,this.bindGroups[2],t)}},k=.5,A=.5,j=2,M=.18**2,ee=1/M,N=2,P=5,F=1,I={numBoids:`u32`,xBound:`f32`,yBound:`f32`,maxSpeed:`f32`,minSpeed:`f32`,turnSpeed:`f32`,visualRangeSq:`f32`,minDistanceSq:`f32`,invMinDistanceSq:`f32`,cohesionFactor:`f32`,alignmentFactor:`f32`,separationFactor:`f32`,dt:`f32`,gridDimX:`u32`,gridDimY:`u32`,gridInverseCellSize:`f32`,gridTotalCells:`u32`,boidStride:`u32`,updateGroupsX:`u32`,rngSeed:`u32`,blocks:`u32`},L=async(e,i,a)=>{let o=e.limits.maxComputeWorkgroupsPerDimension,s=Math.min(e.limits.maxStorageBufferBindingSize,e.limits.maxBufferSize),c=Math.min(i.boidLimitPerGroup*o,Math.floor(s/i.boidBytes)),l=new t(e,{...I,...a});l.set(`maxSpeed`,j),l.set(`minSpeed`,j*.75),l.set(`turnSpeed`,6),l.set(`visualRangeSq`,A*A),l.set(`minDistanceSq`,M),l.set(`invMinDistanceSq`,ee),l.set(`cohesionFactor`,N),l.set(`alignmentFactor`,P),l.set(`separationFactor`,F),l.set(`gridInverseCellSize`,1/A);let u=D(l.wgsl,i),{label:d}=i,[f,p,m,h]=await Promise.all([r.create(e,`generateBoids${d}`,`${i.generateBoids}\n${u}`,[`params`,`boids`,`gridOffsetsIn`,`grid`]),r.create(e,`rearrangeBoids${d}`,`${C}\n${u}`,[`params`,`grid`,`gridOffsets`,`sortedIndices`,`boidsIn`]),r.create(e,`boids${d}`,`${i.boids}\n${u}`,[`params`,`boidsIn`,`boidsOut`,`sortedIndices`,`gridOffsets`,`gridOffsetsIn`,`grid`,...i.viewBindings]),O.create(e,u)]),g=0,_=[0,0],v=[0,0],y=[],b={},x={},S=[],w=[],k=0,L=()=>({params:l.buffer,...b,...x}),R=()=>{w=y.map((e,t)=>m.createBindGroup({...L(),boidsIn:e,boidsOut:y[1-t]}))},z=()=>{for(let e of y)e.destroy();for(let e of Object.values(b))e.destroy()};return{params:l,boidLimit:c,get boidBuffers(){return y},get current(){return k},setViewBuffers:e=>{x=e,R()},setup:(t,r,a)=>{z(),g=Math.ceil(r/T),_=E(t,256,o),v=E(t,i.searchBlockSize,o);for(let e in a)l.set(e,a[e]);l.set(`numBoids`,t),l.set(`gridTotalCells`,r),l.set(`boidStride`,_[0]*256),l.set(`updateGroupsX`,v[0]),l.set(`rngSeed`,Math.floor(Math.random()*1e7)),l.set(`blocks`,g),l.update(),y=[n(e,t*i.boidBytes),n(e,t*i.boidBytes)],b={grid:n(e,t*4),sortedIndices:n(e,t*4),gridOffsetsIn:n(e,r*4),gridOffsets:n(e,r*4),gridSums:n(e,g*4)},h.setBuffers(L()),S=y.map(e=>p.createBindGroup({...L(),boidsIn:e})),R(),k=0;let s=e.createCommandEncoder(),c=s.beginComputePass();f.dispatch(c,f.createBindGroup({...L(),boids:y[0]}),..._),c.end(),e.queue.submit([s.finish()])},encode:(e,t)=>{l.set(`dt`,t),l.update();let n=e.beginComputePass();h.dispatch(n,g),p.dispatch(n,S[k],..._),m.dispatch(n,w[k],...v),n.end(),k=1-k},dispose:()=>{z(),l.dispose()}}};e.BRDF_GGX,e.BRDF_Lambert,e.BRDF_Sheen,e.BasicPointShadowFilter,e.BasicShadowFilter,e.Break,e.Const,e.Continue,e.DFGLUT,e.D_GGX,e.D_GGX_Anisotropic,e.Discard,e.EPSILON,e.EnvironmentBRDF,e.F_Schlick;var R=e.Fn;e.HALF_PI,e.INFINITY;var z=e.If;e.LTC_Evaluate,e.LTC_Evaluate_Volume,e.LTC_Uv,e.Loop,e.NodeAccess,e.NodeShaderStage,e.NodeType,e.NodeUpdateType,e.OnAfterObjectUpdate,e.OnAfterRenderPipeline,e.OnBeforeFrameUpdate,e.OnBeforeMaterialUpdate,e.OnBeforeObjectUpdate,e.OnBeforeRenderPipeline,e.OnFrameUpdate,e.OnMaterialUpdate,e.OnObjectUpdate,e.PCFShadowFilter,e.PI,e.PI2,e.PointShadowFilter,e.Return,e.Schlick_to_F0,e.ShaderNode,e.Stack,e.Switch,e.TBNViewMatrix,e.TWO_PI,e.VSMShadowFilter,e.V_GGX_SmithCorrelated,e.V_GGX_SmithCorrelated_Anisotropic,e.Var,e.VarIntent,e.abs,e.acesFilmicToneMapping,e.acos,e.acosh,e.add,e.addMethodChaining,e.addNodeElement,e.agxToneMapping,e.all,e.alphaT,e.ambientOcclusion,e.and,e.anisotropy,e.anisotropyB,e.anisotropyT,e.any,e.array,e.asin,e.asinh,e.assign,e.atan,e.atanh,e.atomicAdd,e.atomicAnd,e.atomicFunc,e.atomicLoad,e.atomicMax,e.atomicMin,e.atomicOr,e.atomicStore,e.atomicSub,e.atomicXor,e.attenuationColor,e.attenuationDistance,e.attribute,e.attributeArray,e.backgroundBlurriness,e.backgroundIntensity,e.backgroundRotation,e.batch,e.batchColor,e.batchIndirectIndex,e.bentNormalView,e.billboarding,e.bitAnd,e.bitNot,e.bitOr,e.bitXor,e.bitangentGeometry,e.bitangentLocal,e.bitangentView,e.bitangentViewFrame,e.bitangentWorld,e.bitcast,e.blendBurn,e.blendColor,e.blendDodge,e.blendOverlay,e.blendScreen,e.bool,e.buffer,e.bufferAttribute,e.builtin,e.builtinAOContext,e.builtinGIContext,e.builtinShadowContext,e.bumpMap,e.bvec2,e.bvec3,e.bvec4,e.bypass,e.cache,e.call,e.cameraFar,e.cameraIndex,e.cameraNear,e.cameraNormalMatrix;var B=e.cameraPosition;e.cameraProjectionMatrix,e.cameraProjectionMatrixInverse,e.cameraViewMatrix,e.cameraViewport,e.cameraWorldMatrix,e.cbrt,e.cdl,e.ceil,e.checker,e.cineonToneMapping,e.clamp,e.clearcoat,e.clearcoatNormalView,e.clearcoatRoughness,e.clipSpace,e.clipping,e.clippingAlpha,e.code,e.color,e.colorSpaceToWorking,e.colorToDirection,e.compute,e.computeKernel,e.computeSkinning,e.context,e.convert,e.convertColorSpace,e.convertToTexture,e.cos,e.cosh,e.countLeadingZeros,e.countOneBits,e.countTrailingZeros,e.cross,e.cubeTexture,e.cubeTextureBase,e.dFdx,e.dFdy,e.dashSize,e.debug,e.decrement,e.decrementBefore,e.defaultBuildStages,e.defaultShaderStages,e.defined,e.degrees,e.deltaTime,e.densityFogFactor,e.depth,e.depthPass,e.determinant,e.difference,e.diffuseColor,e.diffuseContribution,e.directPointLight,e.directionToColor,e.directionToFaceDirection,e.dispersion,e.distance,e.div,e.dot,e.dot4I8Packed,e.dot4U8Packed,e.drawIndex,e.dynamicBufferAttribute,e.element,e.emissive,e.equal,e.equirectDirection,e.equirectUV,e.exp,e.exp2,e.exponentialHeightFogFactor,e.expression,e.faceDirection,e.faceForward,e.faceforward;var V=e.float;e.floatBitsToInt,e.floatBitsToUint,e.floor,e.fog,e.fract,e.frameGroup,e.frameId,e.frontFacing,e.fwidth,e.gain,e.gapSize,e.getConstNodeType,e.getCurrentStack,e.getDistanceAttenuation,e.getGeometryRoughness,e.getNormalFromDepth,e.getParallaxCorrectNormal,e.getRoughness,e.getScreenPosition,e.getScreenPositionFromClip,e.getShIrradianceAt,e.getTextureIndex,e.getViewPosition,e.globalId,e.glsl,e.glslFn,e.grayscale,e.greaterThan,e.greaterThanEqual,e.hardwareClipping,e.hash,e.highpModelNormalViewMatrix,e.highpModelViewMatrix,e.hue,e.increment,e.incrementBefore,e.inspect,e.instance,e.instanceColor;var H=e.instanceIndex;e.instancedArray,e.instancedBufferAttribute,e.instancedDynamicBufferAttribute,e.instancedMesh,e.int,e.intBitsToFloat,e.interleavedGradientNoise,e.inverse,e.inverseSqrt,e.inversesqrt,e.invocationLocalIndex,e.invocationSubgroupIndex,e.ior,e.iridescence,e.iridescenceIOR,e.iridescenceThickness,e.isolate,e.ivec2,e.ivec3,e.ivec4,e.js,e.label,e.length,e.lengthSq,e.lessThan,e.lessThanEqual,e.lightPosition,e.lightProjectionUV,e.lightShadowMatrix,e.lightTargetDirection,e.lightTargetPosition,e.lightViewPosition,e.lightingContext,e.lights,e.linearDepth,e.linearToneMapping,e.localId,e.log,e.log2,e.logarithmicDepthToViewZ,e.luminance,e.mat2,e.mat3,e.mat4,e.matcapUV,e.materialAO,e.materialAlphaTest,e.materialAnisotropy,e.materialAnisotropyVector,e.materialAttenuationColor,e.materialAttenuationDistance,e.materialClearcoat,e.materialClearcoatNormal,e.materialClearcoatRoughness,e.materialColor,e.materialDispersion,e.materialEmissive,e.materialEnvIntensity,e.materialEnvRotation,e.materialIOR,e.materialIridescence,e.materialIridescenceIOR,e.materialIridescenceThickness,e.materialLightMap,e.materialLineDashOffset,e.materialLineDashSize,e.materialLineGapSize,e.materialLineScale,e.materialLineWidth,e.materialMetalness,e.materialNormal,e.materialOpacity,e.materialPointSize,e.materialReference,e.materialReflectivity,e.materialRefractionRatio,e.materialRetroreflectivity,e.materialRotation,e.materialRoughness,e.materialSheen,e.materialSheenRoughness,e.materialShininess,e.materialSpecular,e.materialSpecularColor,e.materialSpecularIntensity,e.materialSpecularStrength,e.materialThickness,e.materialTransmission,e.max,e.maxMipLevel,e.mediumpModelViewMatrix,e.metalness;var U=e.min,W=e.mix;e.mixElement,e.mod,e.modelDirection,e.modelNormalMatrix,e.modelPosition,e.modelRadius,e.modelScale,e.modelViewMatrix,e.modelViewPosition,e.modelViewProjection,e.modelWorldMatrix,e.modelWorldMatrixInverse,e.morphReference,e.mrt,e.mul,e.mx_aastep,e.mx_add,e.mx_atan2,e.mx_cell_noise_float,e.mx_cell_noise_vec3,e.mx_contrast,e.mx_divide,e.mx_fractal_noise_float,e.mx_fractal_noise_float_2d,e.mx_fractal_noise_vec2,e.mx_fractal_noise_vec3,e.mx_fractal_noise_vec4,e.mx_frame,e.mx_heighttonormal,e.mx_hsvtorgb,e.mx_ifequal,e.mx_ifgreater,e.mx_ifgreatereq,e.mx_invert,e.mx_modulo,e.mx_multiply,e.mx_noise_float,e.mx_noise_vec3,e.mx_noise_vec4,e.mx_place2d,e.mx_power,e.mx_ramp4,e.mx_ramplr,e.mx_ramptb,e.mx_rgbtohsv,e.mx_rotate2d,e.mx_rotate3d,e.mx_safepower,e.mx_separate,e.mx_smoothstep,e.mx_splitlr,e.mx_splittb,e.mx_srgb_texture_to_lin_rec709,e.mx_subtract,e.mx_timer,e.mx_transform_uv,e.mx_unifiednoise2d,e.mx_unifiednoise3d,e.mx_worley_noise_float,e.mx_worley_noise_float_2d,e.mx_worley_noise_float_3d,e.mx_worley_noise_vec2,e.mx_worley_noise_vec3,e.mx_worley_noise_vec3_style,e.negate,e.negateOnBackSide,e.neutralToneMapping,e.nodeArray,e.nodeImmutable,e.nodeObject,e.nodeObjectIntent,e.nodeObjects,e.nodeProxy,e.nodeProxyConstructor,e.nodeProxyIntent,e.normalFlat,e.normalGeometry,e.normalLocal,e.normalMap,e.normalView,e.normalViewGeometry,e.normalWorld;var G=e.normalWorldGeometry;e.normalize,e.not,e.notEqual,e.numWorkgroups,e.objectDirection,e.objectGroup,e.objectPosition,e.objectRadius,e.objectScale,e.objectViewPosition,e.objectWorldMatrix,e.oneMinus,e.or,e.orthographicDepthToViewZ,e.oscSawtooth,e.oscSine,e.oscSquare,e.oscTriangle,e.output,e.outputStruct,e.overloadingFn,e.overrideNode,e.overrideNodes,e.pack4xI8,e.pack4xI8Clamp,e.pack4xU8,e.pack4xU8Clamp,e.packHalf2x16,e.packNormalToRGB,e.packSnorm2x16,e.packSnorm4x8,e.packUnorm2x16,e.packUnorm4x8,e.parabola,e.parallaxDirection,e.parallaxUV,e.parameter,e.pass,e.passTexture,e.pcurve,e.perspectiveDepthToViewZ,e.pmremTexture,e.pointShadow,e.pointUV,e.pointWidth,e.positionGeometry,e.positionLocal,e.positionPrevious;var K=e.positionView;e.positionViewDirection;var q=e.positionWorld;e.positionWorldDirection,e.posterize;var J=e.pow;e.pow2,e.pow3,e.pow4,e.premultiplyAlpha,e.property,e.quadBroadcast,e.quadSwapDiagonal,e.quadSwapX,e.quadSwapY,e.radians,e.rand,e.range,e.rangeFogFactor,e.reciprocal;var te=e.reference;e.referenceBuffer,e.reflect,e.reflectVector,e.reflectView,e.reflector,e.refract,e.refractVector,e.refractView,e.reinhardToneMapping,e.remap,e.remapClamp;var Y=e.renderGroup;e.renderOutput,e.rendererReference,e.replaceDefaultUV,e.retroreflectivity,e.rotate,e.rotateUV,e.roughness,e.round,e.rtt;var X=e.sRGBTransferEOTF;e.sRGBTransferOETF,e.sample,e.sampler,e.samplerComparison;var Z=e.saturate;e.saturation;var Q=e.screenCoordinate;e.screenDPR,e.screenSize,e.screenUV;var ne=e.select;e.setCurrentStack,e.setName,e.shaderStages;var re=e.shadow;e.shadowPositionWorld,e.shapeCircle,e.sharedUniformGroup,e.sheen,e.sheenRoughness,e.shiftLeft,e.shiftRight,e.shininess,e.sign,e.sin,e.sinc,e.sinh,e.skinning;var ie=e.smoothstep;e.smoothstepElement,e.specularColor,e.specularColorBlended,e.specularF90,e.spherizeUV,e.split,e.spritesheetUV,e.sqrt,e.stack,e.step,e.stepElement;var ae=e.storage;e.storageBarrier,e.storageElement,e.storageTexture,e.storageTexture3D,e.struct,e.sub,e.subBuild,e.subgroupAdd,e.subgroupAll,e.subgroupAnd,e.subgroupAny,e.subgroupBallot,e.subgroupBroadcast,e.subgroupBroadcastFirst,e.subgroupElect,e.subgroupExclusiveAdd,e.subgroupExclusiveMul,e.subgroupInclusiveAdd,e.subgroupInclusiveMul,e.subgroupIndex,e.subgroupMax,e.subgroupMin,e.subgroupMul,e.subgroupOr,e.subgroupShuffle,e.subgroupShuffleDown,e.subgroupShuffleUp,e.subgroupShuffleXor,e.subgroupSize,e.subgroupXor,e.tan,e.tangentGeometry,e.tangentLocal,e.tangentView,e.tangentViewFrame,e.tangentWorld,e.tanh,e.texture,e.texture3D,e.texture3DLevel,e.texture3DLoad,e.textureBarrier,e.textureBicubic,e.textureBicubicLevel,e.textureLevel,e.textureLoad,e.textureSize,e.textureStore,e.thickness,e.time,e.toneMapping,e.toneMappingExposure,e.toonOutlinePass,e.transformDirection,e.transformNormal,e.transformNormalByInverseViewMatrix,e.transformNormalByViewMatrix,e.transformNormalToView,e.transformedClearcoatNormalView,e.transformedNormalView,e.transformedNormalWorld,e.transmission,e.transpose,e.triNoise3D,e.triplanarTexture,e.triplanarTextures,e.trunc;var oe=e.uint;e.uintBitsToFloat;var se=e.uniform;e.uniformArray,e.uniformCubeTexture,e.uniformFlow,e.uniformGroup,e.uniformTexture,e.unpack4xI8,e.unpack4xU8,e.unpackHalf2x16,e.unpackNormal,e.unpackRGBToNormal,e.unpackSnorm2x16,e.unpackSnorm4x8,e.unpackUnorm2x16;var ce=e.unpackUnorm4x8;e.unpremultiplyAlpha,e.userData,e.uv;var le=e.uvec2;e.uvec3,e.uvec4,e.varying,e.varyingProperty;var ue=e.vec2,de=e.vec3,$=e.vec4;e.vectorComponents,e.velocity,e.vertexColor;var fe=e.vertexIndex;e.vertexStage,e.vibrance,e.viewZToLogarithmicDepth;var pe=e.viewZToOrthographicDepth;e.viewZToPerspectiveDepth,e.viewZToReversedOrthographicDepth,e.viewZToReversedPerspectiveDepth,e.viewport,e.viewportCoordinate,e.viewportDepthTexture,e.viewportLinearDepth,e.viewportMipTexture,e.viewportOpaqueMipTexture,e.viewportSafeUV,e.viewportSharedTexture,e.viewportSize,e.viewportTexture,e.viewportUV,e.vogelDiskSample,e.wgsl;var me=e.wgslFn;e.workgroupArray,e.workgroupBarrier,e.workgroupId,e.workingToColorSpace,e.xor;var he=`// The index buffer is sorted by cell. Each group visits the same row offsets,\r
// so threads with overlapping search ranges can share one tile.\r
// Each view defines its BoidVector, zRadius, storeTile and loadTile.\r
\r
fn addNeighbour(pos: BoidVector, otherPos: BoidVector, otherVel: BoidVector, center: ptr<function, BoidVector>, close: ptr<function, BoidVector>, avgVel: ptr<function, BoidVector>, neighbours: ptr<function, u32>) {\r
  let diff = pos - otherPos;\r
  let distSq = dot(diff, diff);\r
  let visible = distSq > 0.0 && distSq < params.visualRangeSq;\r
  if (visible && distSq < params.minDistanceSq) {\r
    *close += diff * (1.0 / distSq - params.invMinDistanceSq);\r
  }\r
  if (visible) {\r
    *center += otherPos;\r
    *avgVel += otherVel;\r
    *neighbours += 1u;\r
  }\r
}\r
\r
fn mergedBehaviours(boid: ptr<function, Boid>, localID: u32) {\r
  var center = BoidVector();\r
  var close = BoidVector();\r
  var avgVel = BoidVector();\r
  var neighbours = 0u;\r
\r
  let pos = (*boid).pos;\r
  let cell = getGridID(pos);\r
  let cells = groupCells(cell, localID);\r
  let zStep = i32(params.gridDimX * params.gridDimY);\r
\r
  for (var z: i32 = -zRadius; z <= zRadius; z += 1) {\r
    for (var y: i32 = -1; y <= 1; y += 1) {\r
      let row = u32(z * zStep + y * i32(params.gridDimX));\r
      let start = gridOffsets[cell + row - 2u];\r
      let end = gridOffsets[cell + row + 3u];\r
      let tileStart = gridOffsets[cells.x + row - 2u];\r
      let tileCount = min(gridOffsets[cells.y + row + 3u] - tileStart, tileSize);\r
\r
      // Wait for readers before reusing the tile. The first row has none.\r
      if (z != -zRadius || y != -1) {\r
        workgroupBarrier();\r
      }\r
\r
      // Reuse the shared prefix even when the full row exceeds the tile.\r
      for (var s = 0u; s < stagePasses; s += 1u) {\r
        let k = localID + s * searchBlockSize;\r
        if (k < tileCount) {\r
          storeTile(k, unpackBoid(boidsIn[sortedIndices[tileStart + k]]));\r
        }\r
      }\r
      workgroupBarrier();\r
\r
      {\r
        var j = min(start - tileStart, tileSize);\r
        let tileEnd = min(end - tileStart, tileSize);\r
        for (; j + 3u < tileEnd; j += 4u) {\r
          let o0 = loadTile(j);\r
          let o1 = loadTile(j + 1u);\r
          let o2 = loadTile(j + 2u);\r
          let o3 = loadTile(j + 3u);\r
          addNeighbour(pos, o0.pos, o0.vel, &center, &close, &avgVel, &neighbours);\r
          addNeighbour(pos, o1.pos, o1.vel, &center, &close, &avgVel, &neighbours);\r
          addNeighbour(pos, o2.pos, o2.vel, &center, &close, &avgVel, &neighbours);\r
          addNeighbour(pos, o3.pos, o3.vel, &center, &close, &avgVel, &neighbours);\r
        }\r
        // Up to 3 are left. Reading all 3 slots and testing the ones past the\r
        // end as the boid itself, which is never a neighbour, avoids a branch.\r
        // When tileEnd is zero, j is also zero. The unsigned subtraction\r
        // wraps and the three masked reads stay at indices 0, 1 and 2.\r
        let last = tileEnd - 1u;\r
        let j0 = min(j, last);\r
        let j1 = min(j + 1u, last);\r
        let j2 = min(j + 2u, last);\r
        let o0 = loadTile(j0);\r
        let o1 = loadTile(j1);\r
        let o2 = loadTile(j2);\r
        addNeighbour(pos, select(pos, o0.pos, j < tileEnd), o0.vel, &center, &close, &avgVel, &neighbours);\r
        addNeighbour(pos, select(pos, o1.pos, j + 1u < tileEnd), o1.vel, &center, &close, &avgVel, &neighbours);\r
        addNeighbour(pos, select(pos, o2.pos, j + 2u < tileEnd), o2.vel, &center, &close, &avgVel, &neighbours);\r
      }\r
\r
      // Continue in grid order, loading only this boid's uncached suffix.\r
      if (end - tileStart > tileSize) {\r
        var j = max(start, tileStart + tileSize);\r
        for (; j + 3u < end; j += 4u) {\r
          let o0 = unpackBoid(boidsIn[sortedIndices[j]]);\r
          let o1 = unpackBoid(boidsIn[sortedIndices[j + 1u]]);\r
          let o2 = unpackBoid(boidsIn[sortedIndices[j + 2u]]);\r
          let o3 = unpackBoid(boidsIn[sortedIndices[j + 3u]]);\r
          addNeighbour(pos, o0.pos, o0.vel, &center, &close, &avgVel, &neighbours);\r
          addNeighbour(pos, o1.pos, o1.vel, &center, &close, &avgVel, &neighbours);\r
          addNeighbour(pos, o2.pos, o2.vel, &center, &close, &avgVel, &neighbours);\r
          addNeighbour(pos, o3.pos, o3.vel, &center, &close, &avgVel, &neighbours);\r
        }\r
        for (; j < end; j += 1u) {\r
          let other = unpackBoid(boidsIn[sortedIndices[j]]);\r
          addNeighbour(pos, other.pos, other.vel, &center, &close, &avgVel, &neighbours);\r
        }\r
      }\r
    }\r
  }\r
\r
  if (neighbours > 0u) {\r
    let invNeighbours = 1.0 / f32(neighbours);\r
    center *= invNeighbours;\r
    avgVel *= invNeighbours;\r
    (*boid).vel += (center - (*boid).pos) * (params.cohesionFactor * params.dt);\r
    (*boid).vel += (avgVel - (*boid).vel) * (params.alignmentFactor * params.dt);\r
  }\r
\r
  (*boid).vel += close * (params.separationFactor * params.dt);\r
}\r
`;export{pe as A,se as C,de as D,ue as E,d as F,_ as I,L as M,k as N,$ as O,A as P,oe as S,le as T,Q as _,V as a,ie as b,W as c,q as d,J as f,Z as g,X as h,B as i,me as j,fe as k,G as l,Y as m,R as n,H as o,te as p,z as r,U as s,he as t,K as u,ne as v,ce as w,ae as x,re as y};