// Each corner's (distance back from the beak, distance out to the side, 1 if a wingtip),
// in body lengths. The body widens from the beak to a fanned tail, and each wing sweeps
// back from the spine to its tip, so lifting the two tips folds the bird along its spine.
const birdShape = array<vec3<f32>, 9>(
  vec3<f32>(0.0, 0.0, 0.0), vec3<f32>(1.0, 0.14, 0.0), vec3<f32>(1.0, -0.14, 0.0),
  vec3<f32>(0.2, 0.0, 0.0), vec3<f32>(0.55, 0.0, 0.0), vec3<f32>(0.62, 0.7, 1.0),
  vec3<f32>(0.2, 0.0, 0.0), vec3<f32>(0.55, 0.0, 0.0), vec3<f32>(0.62, -0.7, 1.0),
);
const birdScale = 0.1;
// Three directions at right angles to each other, and none along the bounds
const waveAxes = mat3x3<f32>(2.0, 3.0, 6.0, 3.0, -6.0, 2.0, 6.0, 2.0, -3.0) * (1.0 / 7.0);
// Radians of wave per unit flown along it
const waveNumber = 16.0;
// How far the wingtips swing above and below where they rest in level flight, as a
// share of the wing
const wingSwing = 0.7;
// How far above level the wingtips rest, so they lift higher than they drop
const wingRest = 0.15;
// How far above level the wingtips are held in a glide
const wingGlide = 0.3;
// The slope it glides down, and the climb it flaps hardest on, as the sine of the angle
const glideSlope = 0.4;
// How much further the wingtips swing on that climb
const climbSwing = 0.15;
// How far a dive straight down tucks the wingtips back, in body lengths, and in
// towards the spine, as a share of the way
const tuckBack = 0.3;
const tuckIn = 0.55;

struct BirdPose {
  forward: vec3<f32>,
  side: vec3<f32>,
  up: vec3<f32>,
  tuck: f32,
  wingLift: f32,
};

fn getBirdPose(pos: vec3<f32>, vel: vec3<f32>) -> BirdPose {
  // Level across the wings, however steeply the boid climbs
  let forward = normalize(vel);
  let level = vec3<f32>(forward.z, 0.0, -forward.x);
  let side = level * inverseSqrt(max(dot(level, level), 1e-12));
  let up = cross(forward, side);

  // Diving steeper than it glides, the wingtips tuck back and in
  let tuck = smoothstep(glideSlope, 1.0, -forward.y);

  // The wings follow waves that stay where they are, so they beat as the boid flies
  // through them: faster boids beat faster, and neighbours are out of step. That needs
  // nothing stored per boid, which there's nowhere to keep as the boids are re-sorted
  // each frame. Each wave counts by how much of the boid's heading is along it.
  let heading = waveAxes * forward;
  let beat = dot(heading * heading, sin(waveAxes * pos * waveNumber));

  // How hard it flaps: not at all down the glide slope, 1 in level flight, and hardest up
  // a climb that steep
  let steep = clamp(forward.y / glideSlope, -1.0, 1.0);
  let effort = 1.0 + steep * select(climbSwing, 1.0, steep < 0.0);
  let rest = mix(wingGlide, wingRest, min(effort, 1.0));
  let wingLift = beat * wingSwing * effort + rest;
  return BirdPose(forward, side, up, tuck, wingLift);
}

fn birdCorner(pose: BirdPose, corner: u32) -> vec3<f32> {
  let shape = birdShape[corner];
  let tuck = pose.tuck * shape.z;
  let back = shape.x + tuck * tuckBack;
  let out = shape.y * (1.0 - tuck * tuckIn);

  // A wingtip turns about the spine, so the wing keeps its length as it lifts
  let lift = pose.wingLift * shape.z;
  let reach = sqrt(1.0 - lift * lift);
  return pose.forward * (0.5 - back) + pose.side * (out * reach) + pose.up * (abs(out) * lift);
}
