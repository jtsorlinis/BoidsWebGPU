import{d as e,n as t,r as n,t as r,v as i}from"./gpu-BNP3NfTy.js";var{clamp:a,degToRad:o}=i,s=.1,c=.1,l=(e,t,n)=>Math.abs(t-e)<=n?t:e+Math.sign(t-e)*n,u=(e,t,n)=>{let r=!1,i=0,a=0;e.addEventListener(`pointerdown`,t=>{(t.button===0||t.button===2)&&(r=!0,i=t.clientX,a=t.clientY,e.setPointerCapture(t.pointerId),t.pointerType===`mouse`&&e.requestPointerLock?.()?.catch(()=>{}))},{signal:t}),e.addEventListener(`pointermove`,t=>{let o=document.pointerLockElement===e,s=o?t.movementX:t.clientX-i,c=o?t.movementY:t.clientY-a;i=t.clientX,a=t.clientY,r&&n(s,c)},{signal:t});let o=()=>{r&&(r=!1,document.pointerLockElement===e&&document.exitPointerLock())};return e.addEventListener(`pointerup`,o,{signal:t}),e.addEventListener(`pointercancel`,o,{signal:t}),e.addEventListener(`contextmenu`,e=>e.preventDefault(),{signal:t}),{isDragging:()=>r}},d=(e,t)=>{let n=1,r=1,i={x:0,y:0,orthoSize:1,resetView:e=>{i.x=0,i.y=0,i.orthoSize=e,n=e,r=n+Math.sqrt(n)/2},update:e=>{n=a(n,2,r),i.orthoSize+=(n-i.orthoSize)*Math.min(e*10,1)}};return u(e,t,(e,t)=>{let n=i.orthoSize/57.5;i.x-=e*s*n,i.y+=t*s*n}),e.addEventListener(`wheel`,e=>{let t=e.deltaMode===WheelEvent.DOM_DELTA_LINE?e.deltaY/3:e.deltaY/100;n+=t*c*(i.orthoSize/2)},{signal:t,passive:!0}),i},f=3,p=10,m=3,h=o(88),g=o(s*1.5),_=(e,t,n)=>{e.rotation.order=`YXZ`;let r={x:0,y:0,z:0},i=new Set,o=u(t,n,(t,n)=>{e.rotation.y-=t*g,e.rotation.x=a(e.rotation.x-n*g,-h,h)});window.addEventListener(`keydown`,e=>{e.ctrlKey||e.metaKey||e.altKey||i.add(e.code)},{signal:n}),window.addEventListener(`keyup`,e=>i.delete(e.code),{signal:n}),window.addEventListener(`blur`,()=>i.clear(),{signal:n});let s=(...e)=>e.some(e=>i.has(e)),c=(e,t,n,r)=>{let i=!!n-+!!t;return e*i<0&&(e=0),l(e,i,f*r)};return{resetView:t=>{e.position.set(0,0,t),e.rotation.set(0,0,0)},update:t=>{if(r.x=c(r.x,s(`KeyA`,`ArrowLeft`),s(`KeyD`,`ArrowRight`),t),r.y=c(r.y,s(`KeyQ`),s(`KeyE`),t),r.z=c(r.z,s(`KeyS`,`ArrowDown`),s(`KeyW`,`ArrowUp`),t),o.isDragging()){let n=p*(s(`ShiftLeft`,`ShiftRight`)?m:1)*t;e.translateX(r.x*n),e.translateY(r.y*n),e.translateZ(-r.z*n)}}}},v=`// Shared by the prefix sum kernels, which also get the boid include for Params and blockSize\r
\r
fn getBlock(groupID: vec3<u32>) -> u32 {\r
  return groupID.y * params.blockGroupsX + groupID.x;\r
}\r
\r
fn getCell(groupID: vec3<u32>, localID: u32, row: u32) -> u32 {\r
  return getBlock(groupID) * blockCells + row * blockSize + localID;\r
}\r
\r
var<workgroup> scanTemp : array<array<vec4<u32>, blockSize>, 2>;\r
\r
// Inclusive scan of a group's 4 rows of values in row order, total gets their sum\r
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
  return inclusive + vec4<u32>(0u, rowTotals.x, rowTotals.x + rowTotals.y, *total - rowTotals.w);\r
}\r
`,y=`@binding(0) @group(0) var<uniform> params : Params;\r
@binding(1) @group(0) var<storage, read> gridOffsetsIn : array<u32>;\r
@binding(2) @group(0) var<storage, read_write> gridSums : array<u32>;\r
\r
var<workgroup> sumTemp : array<u32, blockSize>;\r
\r
@compute @workgroup_size(blockSize)\r
fn main(@builtin(local_invocation_index) localID : u32, @builtin(workgroup_id) groupID : vec3<u32>) {\r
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
    gridSums[getBlock(groupID)] = sumTemp[0];\r
  }\r
}\r
`,b=`@binding(0) @group(0) var<uniform> params : Params;\r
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
    let offsets = groupScan(sums, localID, &total) - sums + carry;\r
    for (var row = 0u; row < 4u; row += 1u) {\r
      let i = first + row * blockSize + localID;\r
      if (i < params.blocks) {\r
        gridSums[i] = offsets[row];\r
      }\r
    }\r
    carry += total;\r
  }\r
}\r
`,x=`@binding(0) @group(0) var<uniform> params : Params;\r
@binding(1) @group(0) var<storage, read_write> gridOffsetsIn : array<u32>;\r
@binding(2) @group(0) var<storage, read_write> nextOffsets : array<u32>;\r
@binding(3) @group(0) var<storage, read> gridSums : array<u32>;\r
\r
// Scans each block of cells, starting from the block's offset from scanSums\r
@compute @workgroup_size(blockSize)\r
fn main(@builtin(local_invocation_index) localID : u32, @builtin(workgroup_id) groupID : vec3<u32>) {\r
  var counts = vec4<u32>();\r
  for (var row = 0u; row < 4u; row += 1u) {\r
    let cell = getCell(groupID, localID, row);\r
    if (cell < params.gridTotalCells) {\r
      counts[row] = gridOffsetsIn[cell];\r
    }\r
  }\r
\r
  var total = 0u;\r
  let ends = groupScan(counts, localID, &total) + gridSums[getBlock(groupID)];\r
  for (var row = 0u; row < 4u; row += 1u) {\r
    let cell = getCell(groupID, localID, row);\r
    if (cell < params.gridTotalCells) {\r
      nextOffsets[cell] = ends[row];\r
      // Reset the counts so the boids kernel can fill them in for next frame\r
      if (counts[row] != 0u) {\r
        gridOffsetsIn[cell] = 0u;\r
      }\r
    }\r
  }\r
}\r
`,S=256,C=S*4,w=(e,t,n)=>{let r=Math.ceil(e/t),i=Math.max(1,Math.ceil(r/n));return[Math.ceil(r/i),i]},T=(e,t)=>`
const boidBlockSize: u32 = 256;
const blockSize: u32 = ${S};
const blockCells: u32 = ${C};
const searchBlockSize: u32 = ${t.searchBlockSize};
const tileSize: u32 = ${t.tileSize};
// The tile ends with three entries out of everyone's range
const tileSlots: u32 = tileSize + 3u;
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
`,E=class e{shaders;bindGroups=[];constructor(e){this.shaders=e}static async create(t,n){let i=`${v}
${n}`,a=await Promise.all([r.create(t,`sumBlocks`,`${y}
${i}`,[`params`,`gridOffsetsIn`,`gridSums`]),r.create(t,`scanSums`,`${b}
${i}`,[`params`,`gridSums`]),r.create(t,`prefixSum`,`${x}
${i}`,[`params`,`gridOffsetsIn`,`nextOffsets`,`gridSums`])]);return new e(a)}setBuffers(e){this.bindGroups=e.map(e=>this.shaders.map(t=>t.createBindGroup(e)))}dispatch(e,t,n){let[r,i,a]=this.shaders,o=this.bindGroups[t];r.dispatch(e,o[0],...n),i.dispatch(e,o[1],1),a.dispatch(e,o[2],...n)}},D=.5,O=.5,k=2,A=.18**2,j=1/A,M=2,N=5,ee=1,P=(e,...t)=>[e/2,...t].map(e=>(Math.floor(e/2)-2)*O),F={numBoids:`u32`,xBound:`f32`,yBound:`f32`,maxSpeed:`f32`,minSpeed:`f32`,turnSpeed:`f32`,visualRangeSq:`f32`,minDistanceSq:`f32`,invMinDistanceSq:`f32`,cohesionFactor:`f32`,alignmentFactor:`f32`,separationFactor:`f32`,dt:`f32`,nextDt:`f32`,gridDimX:`u32`,gridDimY:`u32`,gridInverseCellSize:`f32`,gridTotalCells:`u32`,boidStride:`u32`,updateGroupsX:`u32`,rngSeed:`u32`,blocks:`u32`,blockGroupsX:`u32`},I=async(e,i,a)=>{let o=e.limits.maxComputeWorkgroupsPerDimension,s=Math.min(e.limits.maxStorageBufferBindingSize,e.limits.maxBufferSize),c=Math.min(i.boidLimitPerGroup*o,Math.floor(s/i.boidBytes)),l=new t(e,{...F,...a});l.set(`maxSpeed`,k),l.set(`minSpeed`,k*.75),l.set(`turnSpeed`,6),l.set(`visualRangeSq`,O*O),l.set(`minDistanceSq`,A),l.set(`invMinDistanceSq`,j),l.set(`cohesionFactor`,M),l.set(`alignmentFactor`,N),l.set(`separationFactor`,ee),l.set(`gridInverseCellSize`,1/O);let u=T(l.wgsl,i),{label:d}=i,[f,p,m]=await Promise.all([r.create(e,`generateBoids${d}`,`${i.generateBoids}
${u}`,[`params`,`boidsIn`,`cells`,`gridOffsetsIn`]),r.create(e,`boids${d}`,`${i.boids}
${u}`,[`params`,`boidsIn`,`boidsOut`,`cells`,`nextCells`,`gridOffsets`,`nextOffsets`,`gridOffsetsIn`,...i.viewBindings]),E.create(e,u)]),h=[0,0],g=[0,0],_=[0,0],v=[],y=[],b=[],x={},S={},D=[],P=0,I=0,L=()=>v.map((e,t)=>({params:l.buffer,boidsIn:e,boidsOut:v[1-t],cells:y[t],nextCells:y[1-t],gridOffsets:b[t],nextOffsets:b[1-t],...x,...S})),R=()=>{D=L().map(e=>p.createBindGroup(e))},z=()=>{for(let e of[...v,...y,...b,...Object.values(x)])e.destroy()};return{params:l,boidLimit:c,include:u,get boidGroups(){return g},get boidBuffers(){return v},get current(){return P},setViewBuffers:e=>{S=e,R()},setup:(t,r,a)=>{z(),h=w(r,C,o);let s=h[0]*h[1];g=w(t,256,o),_=w(t,i.searchBlockSize,o);for(let e in a)l.set(e,a[e]);l.set(`numBoids`,t),l.set(`gridTotalCells`,r),l.set(`boidStride`,g[0]*256),l.set(`updateGroupsX`,_[0]),l.set(`rngSeed`,Math.floor(Math.random()*1e7)),l.set(`blocks`,s),l.set(`blockGroupsX`,h[0]),l.update();let c=t=>[0,1].map(()=>n(e,t));v=c(t*i.boidBytes),y=c(t*4),b=c(r*4),x={gridOffsetsIn:n(e,r*4),gridSums:n(e,s*4)};let u=L();m.setBuffers(u),R(),P=0,I=0;let d=e.createCommandEncoder(),p=d.beginComputePass();f.dispatch(p,f.createBindGroup(u[0]),...g),p.end(),e.queue.submit([d.finish()])},encode:(e,t)=>{l.set(`dt`,I),l.set(`nextDt`,t),l.update(),I=t;let n=e.beginComputePass();m.dispatch(n,P,h),p.dispatch(n,D[P],..._),n.end(),P=1-P},dispose:()=>{z(),l.dispose()}}};e.BRDF_GGX,e.BRDF_Lambert,e.BRDF_Sheen,e.BasicPointShadowFilter,e.BasicShadowFilter,e.Break,e.Const,e.Continue,e.DFGLUT,e.D_GGX,e.D_GGX_Anisotropic,e.Discard,e.EPSILON,e.EnvironmentBRDF,e.F_Schlick;var L=e.Fn;e.HALF_PI,e.INFINITY;var R=e.If;e.LTC_Evaluate,e.LTC_Evaluate_Volume,e.LTC_Uv,e.Loop,e.NodeAccess,e.NodeShaderStage,e.NodeType,e.NodeUpdateType,e.OnAfterObjectUpdate,e.OnAfterRenderPipeline,e.OnBeforeFrameUpdate,e.OnBeforeMaterialUpdate,e.OnBeforeObjectUpdate,e.OnBeforeRenderPipeline,e.OnFrameUpdate,e.OnMaterialUpdate,e.OnObjectUpdate,e.PCFShadowFilter,e.PI,e.PI2,e.PointShadowFilter,e.Return,e.Schlick_to_F0,e.ShaderNode,e.Stack,e.Switch,e.TBNViewMatrix,e.TWO_PI,e.VSMShadowFilter,e.V_GGX_SmithCorrelated,e.V_GGX_SmithCorrelated_Anisotropic,e.Var,e.VarIntent,e.abs,e.acesFilmicToneMapping,e.acos,e.acosh,e.add,e.addMethodChaining,e.addNodeElement,e.agxToneMapping,e.all,e.alphaT,e.ambientOcclusion,e.and,e.anisotropy,e.anisotropyB,e.anisotropyT,e.any,e.array,e.asin,e.asinh,e.assign,e.atan,e.atanh,e.atomicAdd,e.atomicAnd,e.atomicFunc,e.atomicLoad,e.atomicMax,e.atomicMin,e.atomicOr,e.atomicStore,e.atomicSub,e.atomicXor,e.attenuationColor,e.attenuationDistance,e.attribute,e.attributeArray,e.backgroundBlurriness,e.backgroundIntensity,e.backgroundRotation,e.batch,e.batchColor,e.batchIndirectIndex,e.bentNormalView,e.billboarding,e.bitAnd,e.bitNot,e.bitOr,e.bitXor,e.bitangentGeometry,e.bitangentLocal,e.bitangentView,e.bitangentViewFrame,e.bitangentWorld,e.bitcast,e.blendBurn,e.blendColor,e.blendDodge,e.blendOverlay,e.blendScreen,e.bool,e.buffer,e.bufferAttribute,e.builtin,e.builtinAOContext,e.builtinGIContext,e.builtinShadowContext,e.bumpMap,e.bvec2,e.bvec3,e.bvec4,e.bypass,e.cache,e.call,e.cameraFar,e.cameraIndex,e.cameraNear,e.cameraNormalMatrix;var z=e.cameraPosition;e.cameraProjectionMatrix,e.cameraProjectionMatrixInverse,e.cameraViewMatrix,e.cameraViewport,e.cameraWorldMatrix,e.cbrt,e.cdl,e.ceil,e.checker,e.cineonToneMapping,e.clamp,e.clearcoat,e.clearcoatNormalView,e.clearcoatRoughness,e.clipSpace,e.clipping,e.clippingAlpha,e.code,e.color,e.colorSpaceToWorking,e.colorToDirection,e.compute,e.computeKernel,e.computeSkinning,e.context,e.convert,e.convertColorSpace,e.convertToTexture,e.cos,e.cosh,e.countLeadingZeros,e.countOneBits,e.countTrailingZeros,e.cross,e.cubeTexture,e.cubeTextureBase,e.dFdx,e.dFdy,e.dashSize,e.debug,e.decrement,e.decrementBefore,e.defaultBuildStages,e.defaultShaderStages,e.defined,e.degrees,e.deltaTime,e.densityFogFactor,e.depth,e.depthPass,e.determinant,e.difference,e.diffuseColor,e.diffuseContribution,e.directPointLight,e.directionToColor,e.directionToFaceDirection,e.dispersion,e.distance,e.div,e.dot,e.dot4I8Packed,e.dot4U8Packed,e.drawIndex,e.dynamicBufferAttribute,e.element,e.emissive,e.equal,e.equirectDirection,e.equirectUV,e.exp,e.exp2,e.exponentialHeightFogFactor,e.expression,e.faceDirection,e.faceForward,e.faceforward;var B=e.float;e.floatBitsToInt,e.floatBitsToUint,e.floor,e.fog,e.fract,e.frameGroup,e.frameId,e.frontFacing,e.fwidth,e.gain,e.gapSize,e.getConstNodeType,e.getCurrentStack,e.getDistanceAttenuation,e.getGeometryRoughness,e.getNormalFromDepth,e.getParallaxCorrectNormal,e.getRoughness,e.getScreenPosition,e.getScreenPositionFromClip,e.getShIrradianceAt,e.getTextureIndex,e.getViewPosition,e.globalId,e.glsl,e.glslFn,e.grayscale,e.greaterThan,e.greaterThanEqual,e.hardwareClipping,e.hash,e.highpModelNormalViewMatrix,e.highpModelViewMatrix,e.hue,e.increment,e.incrementBefore,e.inspect,e.instance,e.instanceColor,e.instanceIndex,e.instancedArray,e.instancedBufferAttribute,e.instancedDynamicBufferAttribute,e.instancedMesh,e.int,e.intBitsToFloat,e.interleavedGradientNoise,e.inverse,e.inverseSqrt,e.inversesqrt,e.invocationLocalIndex,e.invocationSubgroupIndex,e.ior,e.iridescence,e.iridescenceIOR,e.iridescenceThickness,e.isolate,e.ivec2,e.ivec3,e.ivec4,e.js,e.label,e.length,e.lengthSq,e.lessThan,e.lessThanEqual,e.lightPosition,e.lightProjectionUV,e.lightShadowMatrix,e.lightTargetDirection,e.lightTargetPosition,e.lightViewPosition,e.lightingContext,e.lights,e.linearDepth,e.linearToneMapping,e.localId,e.log,e.log2,e.logarithmicDepthToViewZ,e.luminance,e.mat2,e.mat3,e.mat4,e.matcapUV,e.materialAO,e.materialAlphaTest,e.materialAnisotropy,e.materialAnisotropyVector,e.materialAttenuationColor,e.materialAttenuationDistance,e.materialClearcoat,e.materialClearcoatNormal,e.materialClearcoatRoughness,e.materialColor,e.materialDispersion,e.materialEmissive,e.materialEnvIntensity,e.materialEnvRotation,e.materialIOR,e.materialIridescence,e.materialIridescenceIOR,e.materialIridescenceThickness,e.materialLightMap,e.materialLineDashOffset,e.materialLineDashSize,e.materialLineGapSize,e.materialLineScale,e.materialLineWidth,e.materialMetalness,e.materialNormal,e.materialOpacity,e.materialPointSize,e.materialReference,e.materialReflectivity,e.materialRefractionRatio,e.materialRetroreflectivity,e.materialRotation,e.materialRoughness,e.materialSheen,e.materialSheenRoughness,e.materialShininess,e.materialSpecular,e.materialSpecularColor,e.materialSpecularIntensity,e.materialSpecularStrength,e.materialThickness,e.materialTransmission,e.max,e.maxMipLevel,e.mediumpModelViewMatrix,e.metalness;var V=e.min,H=e.mix;e.mixElement,e.mod,e.modelDirection,e.modelNormalMatrix,e.modelPosition,e.modelRadius,e.modelScale,e.modelViewMatrix,e.modelViewPosition,e.modelViewProjection,e.modelWorldMatrix,e.modelWorldMatrixInverse,e.morphReference,e.mrt,e.mul,e.mx_aastep,e.mx_add,e.mx_atan2,e.mx_cell_noise_float,e.mx_cell_noise_vec3,e.mx_contrast,e.mx_divide,e.mx_fractal_noise_float,e.mx_fractal_noise_float_2d,e.mx_fractal_noise_vec2,e.mx_fractal_noise_vec3,e.mx_fractal_noise_vec4,e.mx_frame,e.mx_heighttonormal,e.mx_hsvtorgb,e.mx_ifequal,e.mx_ifgreater,e.mx_ifgreatereq,e.mx_invert,e.mx_modulo,e.mx_multiply,e.mx_noise_float,e.mx_noise_vec3,e.mx_noise_vec4,e.mx_place2d,e.mx_power,e.mx_ramp4,e.mx_ramplr,e.mx_ramptb,e.mx_rgbtohsv,e.mx_rotate2d,e.mx_rotate3d,e.mx_safepower,e.mx_separate,e.mx_smoothstep,e.mx_splitlr,e.mx_splittb,e.mx_srgb_texture_to_lin_rec709,e.mx_subtract,e.mx_timer,e.mx_transform_uv,e.mx_unifiednoise2d,e.mx_unifiednoise3d,e.mx_worley_noise_float,e.mx_worley_noise_float_2d,e.mx_worley_noise_float_3d,e.mx_worley_noise_vec2,e.mx_worley_noise_vec3,e.mx_worley_noise_vec3_style,e.negate,e.negateOnBackSide,e.neutralToneMapping,e.nodeArray,e.nodeImmutable,e.nodeObject,e.nodeObjectIntent,e.nodeObjects,e.nodeProxy,e.nodeProxyConstructor,e.nodeProxyIntent,e.normalFlat,e.normalGeometry,e.normalLocal,e.normalMap,e.normalView,e.normalViewGeometry,e.normalWorld;var U=e.normalWorldGeometry;e.normalize,e.not,e.notEqual,e.numWorkgroups,e.objectDirection,e.objectGroup,e.objectPosition,e.objectRadius,e.objectScale,e.objectViewPosition,e.objectWorldMatrix,e.oneMinus,e.or,e.orthographicDepthToViewZ,e.oscSawtooth,e.oscSine,e.oscSquare,e.oscTriangle,e.output,e.outputStruct,e.overloadingFn,e.overrideNode,e.overrideNodes,e.pack4xI8,e.pack4xI8Clamp,e.pack4xU8,e.pack4xU8Clamp,e.packHalf2x16,e.packNormalToRGB,e.packSnorm2x16,e.packSnorm4x8,e.packUnorm2x16,e.packUnorm4x8,e.parabola,e.parallaxDirection,e.parallaxUV,e.parameter,e.pass,e.passTexture,e.pcurve,e.perspectiveDepthToViewZ,e.pmremTexture,e.pointShadow,e.pointUV,e.pointWidth;var W=e.positionGeometry;e.positionLocal,e.positionPrevious;var G=e.positionView;e.positionViewDirection;var K=e.positionWorld;e.positionWorldDirection,e.posterize;var q=e.pow;e.pow2,e.pow3,e.pow4,e.premultiplyAlpha,e.property,e.quadBroadcast,e.quadSwapDiagonal,e.quadSwapX,e.quadSwapY,e.radians,e.rand,e.range,e.rangeFogFactor,e.reciprocal;var J=e.reference;e.referenceBuffer,e.reflect,e.reflectVector,e.reflectView,e.reflector,e.refract,e.refractVector,e.refractView,e.reinhardToneMapping,e.remap,e.remapClamp;var Y=e.renderGroup;e.renderOutput,e.rendererReference,e.replaceDefaultUV,e.retroreflectivity,e.rotate,e.rotateUV,e.roughness,e.round,e.rtt;var te=e.sRGBTransferEOTF;e.sRGBTransferOETF,e.sample,e.sampler,e.samplerComparison;var X=e.saturate;e.saturation;var Z=e.screenCoordinate;e.screenDPR,e.screenSize,e.screenUV;var Q=e.select;e.setCurrentStack,e.setName,e.shaderStages;var ne=e.shadow;e.shadowPositionWorld,e.shapeCircle,e.sharedUniformGroup,e.sheen,e.sheenRoughness,e.shiftLeft,e.shiftRight,e.shininess,e.sign,e.sin,e.sinc,e.sinh,e.skinning;var re=e.smoothstep;e.smoothstepElement,e.specularColor,e.specularColorBlended,e.specularF90,e.spherizeUV,e.split,e.spritesheetUV,e.sqrt,e.stack,e.step,e.stepElement;var ie=e.storage;e.storageBarrier,e.storageElement,e.storageTexture,e.storageTexture3D,e.struct,e.sub,e.subBuild,e.subgroupAdd,e.subgroupAll,e.subgroupAnd,e.subgroupAny,e.subgroupBallot,e.subgroupBroadcast,e.subgroupBroadcastFirst,e.subgroupElect,e.subgroupExclusiveAdd,e.subgroupExclusiveMul,e.subgroupInclusiveAdd,e.subgroupInclusiveMul,e.subgroupIndex,e.subgroupMax,e.subgroupMin,e.subgroupMul,e.subgroupOr,e.subgroupShuffle,e.subgroupShuffleDown,e.subgroupShuffleUp,e.subgroupShuffleXor,e.subgroupSize,e.subgroupXor,e.tan,e.tangentGeometry,e.tangentLocal,e.tangentView,e.tangentViewFrame,e.tangentWorld,e.tanh,e.texture,e.texture3D,e.texture3DLevel,e.texture3DLoad,e.textureBarrier,e.textureBicubic,e.textureBicubicLevel,e.textureLevel,e.textureLoad,e.textureSize,e.textureStore,e.thickness,e.time,e.toneMapping,e.toneMappingExposure,e.toonOutlinePass,e.transformDirection,e.transformNormal,e.transformNormalByInverseViewMatrix,e.transformNormalByViewMatrix,e.transformNormalToView,e.transformedClearcoatNormalView,e.transformedNormalView,e.transformedNormalWorld,e.transmission,e.transpose,e.triNoise3D,e.triplanarTexture,e.triplanarTextures,e.trunc;var ae=e.uint;e.uintBitsToFloat;var oe=e.uniform;e.uniformArray,e.uniformCubeTexture,e.uniformFlow,e.uniformGroup,e.uniformTexture,e.unpack4xI8,e.unpack4xU8,e.unpackHalf2x16,e.unpackNormal,e.unpackRGBToNormal,e.unpackSnorm2x16,e.unpackSnorm4x8,e.unpackUnorm2x16;var $=e.unpackUnorm4x8;e.unpremultiplyAlpha,e.userData,e.uv;var se=e.uvec2;e.uvec3,e.uvec4,e.varying,e.varyingProperty;var ce=e.vec2,le=e.vec3,ue=e.vec4;e.vectorComponents,e.velocity,e.vertexColor;var de=e.vertexIndex;e.vertexStage,e.vibrance,e.viewZToLogarithmicDepth;var et=e.viewZToOrthographicDepth;e.viewZToPerspectiveDepth,e.viewZToReversedOrthographicDepth,e.viewZToReversedPerspectiveDepth,e.viewport,e.viewportCoordinate,e.viewportDepthTexture,e.viewportLinearDepth,e.viewportMipTexture,e.viewportOpaqueMipTexture,e.viewportSafeUV,e.viewportSharedTexture,e.viewportSize,e.viewportTexture,e.viewportUV,e.vogelDiskSample;var tt=e.wgsl,nt=e.wgslFn;e.workgroupArray,e.workgroupBarrier,e.workgroupId,e.workingToColorSpace,e.xor;var rt=`// The boids are sorted by cell. Each group visits the same row offsets,\r
// so threads with overlapping search ranges can share one tile.\r
// Each view defines its BoidVector, rowCount, zRadius, storeTile and loadTile.\r
const farAway = 1e18;\r
\r
var<workgroup> firstCell: u32;\r
var<workgroup> lastCell: u32;\r
var<workgroup> rowStart: u32;\r
var<workgroup> rowEnd: u32;\r
\r
struct Neighbour {\r
  pos: BoidVector,\r
  pull: BoidVector,\r
};\r
\r
fn getPull(boid: Boid) -> BoidVector {\r
  let alignment = params.alignmentFactor * params.dt;\r
  let cohesion = params.cohesionFactor * params.dt * (1.0 - alignment);\r
  return boid.vel * alignment + boid.pos * cohesion;\r
}\r
\r
fn loadNeighbour(index: u32) -> Neighbour {\r
  let boid = unpackBoid(boidsIn[index]);\r
  return Neighbour(boid.pos, getPull(boid));\r
}\r
\r
fn addNeighbour(pos: BoidVector, other: Neighbour, pull: ptr<function, BoidVector>, close: ptr<function, BoidVector>, neighbours: ptr<function, u32>) {\r
  let diff = pos - other.pos;\r
  let distSq = dot(diff, diff);\r
  let visible = distSq < params.visualRangeSq;\r
  if (distSq < params.minDistanceSq) {\r
    *close += diff * (1.0 / max(distSq, 1e-20) - params.invMinDistanceSq);\r
  }\r
  if (visible) {\r
    *pull += other.pull;\r
    *neighbours += 1u;\r
  }\r
}\r
\r
fn addNeighbours(pos: BoidVector, o0: Neighbour, o1: Neighbour, o2: Neighbour, o3: Neighbour, pull: ptr<function, BoidVector>, close: ptr<function, BoidVector>, neighbours: ptr<function, u32>) {\r
  let d0 = pos - o0.pos;\r
  let d1 = pos - o1.pos;\r
  let d2 = pos - o2.pos;\r
  let d3 = pos - o3.pos;\r
  let distSq = vec4<f32>(dot(d0, d0), dot(d1, d1), dot(d2, d2), dot(d3, d3));\r
  let visible = distSq < vec4<f32>(params.visualRangeSq);\r
  let near = distSq < vec4<f32>(params.minDistanceSq);\r
  if (any(near)) {\r
    let push = select(vec4<f32>(), 1.0 / max(distSq, vec4<f32>(1e-20)) - params.invMinDistanceSq, near);\r
    *close += d0 * push.x + d1 * push.y + d2 * push.z + d3 * push.w;\r
  }\r
  if (visible.x) { *pull += o0.pull; *neighbours += 1u; }\r
  if (visible.y) { *pull += o1.pull; *neighbours += 1u; }\r
  if (visible.z) { *pull += o2.pull; *neighbours += 1u; }\r
  if (visible.w) { *pull += o3.pull; *neighbours += 1u; }\r
}\r
\r
fn mergedBehaviours(boid: ptr<function, Boid>, localID: u32) {\r
  var pull = BoidVector();\r
  var close = BoidVector();\r
  var neighbours = 0u;\r
  var longRows = 0u;\r
  var rowBit = 1u;\r
\r
  let pos = (*boid).pos;\r
  let cell = getGridID(pos);\r
  if (localID == 0u) {\r
    firstCell = cell;\r
  }\r
  if (localID == searchBlockSize - 1u) {\r
    lastCell = cell;\r
  }\r
  workgroupBarrier();\r
  let sparse = lastCell - firstCell >= params.gridDimX - 6u;\r
  let zStep = params.gridDimX * params.gridDimY;\r
  var rowCell = cell - params.gridDimX - zRadius * zStep;\r
  var start = gridOffsets[rowCell - 2u];\r
  var end = gridOffsets[rowCell + 3u];\r
\r
  for (var row = 0u; row < rowCount; row += 1u) {\r
    if (localID == 0u) {\r
      rowStart = start;\r
    }\r
    if (localID == searchBlockSize - 1u) {\r
      rowEnd = end;\r
    }\r
    workgroupBarrier();\r
    let tileStart = rowStart;\r
    let tileCount = min(rowEnd - tileStart, tileSize);\r
\r
    for (var s = 0u; s < stagePasses; s += 1u) {\r
      let k = localID + s * searchBlockSize;\r
      if (k < tileCount) {\r
        storeTile(k, loadNeighbour(tileStart + k));\r
      }\r
    }\r
    if (localID < 3u) {\r
      storeTile(tileCount + localID, Neighbour(BoidVector(farAway), BoidVector()));\r
    }\r
    workgroupBarrier();\r
\r
    if (row < rowCount - 1u) {\r
      rowCell += select(params.gridDimX, zStep - 2u * params.gridDimX, row % 3u == 2u);\r
    }\r
    let nextStart = gridOffsets[rowCell - 2u];\r
    let nextEnd = gridOffsets[rowCell + 3u];\r
\r
    let tileEnd = min(end - tileStart, tileCount);\r
    var j = min(start - tileStart, tileEnd);\r
    if (sparse) {\r
      for (; ((tileEnd - j) & 3u) != 0u; j += 1u) {\r
        addNeighbour(pos, loadTile(j), &pull, &close, &neighbours);\r
      }\r
    }\r
    let paddedEnd = j + ((tileEnd - j + 3u) & ~3u);\r
    for (; j != paddedEnd; j += 4u) {\r
      addNeighbours(pos, loadTile(j), loadTile(j + 1u), loadTile(j + 2u), loadTile(j + 3u), &pull, &close, &neighbours);\r
    }\r
    if (end - tileStart > tileCount) {\r
      longRows |= rowBit;\r
    }\r
    rowBit <<= 1u;\r
    start = nextStart;\r
    end = nextEnd;\r
  }\r
\r
  while (longRows != 0u) {\r
    let row = firstTrailingBit(longRows);\r
    longRows &= longRows - 1u;\r
    let offset = u32((i32(row / 3u) - zRadius) * i32(zStep) + (i32(row % 3u) - 1) * i32(params.gridDimX));\r
    let end = gridOffsets[cell + offset + 3u];\r
    var j = max(gridOffsets[cell + offset - 2u], gridOffsets[firstCell + offset - 2u] + tileSize);\r
    for (; j < end; j += 1u) {\r
      addNeighbour(pos, loadNeighbour(j), &pull, &close, &neighbours);\r
    }\r
  }\r
\r
  if (neighbours > 1u) {\r
    (*boid).vel += (pull - f32(neighbours) * getPull(*boid)) / f32(neighbours - 1u);\r
  }\r
\r
  (*boid).vel += close * (params.separationFactor * params.dt);\r
}\r
`;export{et as A,oe as C,le as D,ce as E,P as F,O as I,d as L,nt as M,I as N,ue as O,D as P,_ as R,ae as S,se as T,Z as _,B as a,re as b,U as c,K as d,q as f,X as g,te as h,z as i,tt as j,de as k,W as l,Y as m,L as n,V as o,J as p,R as r,H as s,rt as t,G as u,Q as v,$ as w,ie as x,ne as y};