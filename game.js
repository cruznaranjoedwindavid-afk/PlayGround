import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.169.0/build/three.module.js';

const $ = (id) => document.getElementById(id);
const canvas = $('scene');
const gameEl = $('game');
const scene = new THREE.Scene();
scene.background = new THREE.Color(0xb7c2bd);
scene.fog = new THREE.Fog(0xb7c2bd, 90, 430);
const camera = new THREE.PerspectiveCamera(67, 1, 0.1, 1300);
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.45));
// Keep the full 3D scene responsive on mobile GPUs; desert light and materials carry the form.
renderer.shadowMap.enabled = false;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.15;

scene.add(new THREE.HemisphereLight(0xe4eff0, 0x75543b, 2.15));
const sun = new THREE.DirectionalLight(0xffe1b4, 3.2);
sun.position.set(-90, 130, 45);
sun.castShadow = true;
sun.shadow.mapSize.set(1024, 1024);
sun.shadow.camera.left = -80; sun.shadow.camera.right = 80; sun.shadow.camera.top = 120; sun.shadow.camera.bottom = -120;
sun.shadow.normalBias = 0.035;
scene.add(sun);

const mat = (color, roughness = 1, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness, ...extra });
const dirtMat = mat(0x986c4c);
const roadMat = mat(0x705543);
const shoulderMat = mat(0xb28a60);
const edgeMat = mat(0xe3c69d);
const stripeMat = mat(0xf1dfbe, .8);
const rockMats = [mat(0x826950), mat(0x9b7856), mat(0x6d614f)];
const cactusMat = mat(0x526847);
const ground = new THREE.Mesh(new THREE.PlaneGeometry(2000, 9000), mat(0x9c7959));
ground.rotation.x = -Math.PI / 2;
ground.position.set(0, -1.55, -2800);
ground.receiveShadow = true;
scene.add(ground);

function centerX(z) { return Math.sin(z * .00215) * 34 + Math.sin(z * .0051 + .6) * 11 + Math.sin(z * .00072) * 35; }
function roadY(z) { return Math.sin(z * .006) * .52 + Math.sin(z * .0017) * .62; }
function makeStrip(name, fromZ, toZ, width, material, yOffset = 0, segments = 500) {
  const vertices = [], indices = [];
  for (let i = 0; i <= segments; i++) {
    const z = fromZ + (toZ - fromZ) * i / segments;
    const x = centerX(z), y = roadY(z) + yOffset;
    vertices.push(x - width / 2, y, z, x + width / 2, y, z);
    if (i < segments) { const n = i * 2; indices.push(n, n + 1, n + 2, n + 1, n + 3, n + 2); }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
  geometry.setIndex(indices); geometry.computeVertexNormals();
  const mesh = new THREE.Mesh(geometry, material); mesh.name = name; mesh.receiveShadow = true; scene.add(mesh); return mesh;
}
makeStrip('wide sunbaked shoulders', 100, -1900, 25, shoulderMat, -.03);
makeStrip('racing line', 100, -1900, 17, roadMat, .015);
makeStrip('left track edge', 100, -1900, .26, edgeMat, .03);
// A second edge line sits just inside the shoulder; the road is intentionally rough and unmarked.
function makeDashedCenterline() {
  const group = new THREE.Group();
  for (let z = 55; z > -1900; z -= 32) {
    const geometry = new THREE.BoxGeometry(.17, .035, 8);
    const dash = new THREE.Mesh(geometry, stripeMat);
    dash.position.set(centerX(z) + .04, roadY(z) + .055, z - 4);
    dash.rotation.y = Math.atan((centerX(z - 5) - centerX(z + 5)) / 10);
    group.add(dash);
  }
  scene.add(group);
}
makeDashedCenterline();
function makeEdgeLines() {
  for (const side of [-1, 1]) {
    const vertices = [], indices = [], count = 500;
    for (let i = 0; i <= count; i++) {
      const z = 100 + (-2000 - 100) * i / count, x = centerX(z) + side * 8.18;
      vertices.push(x - .11, roadY(z) + .04, z, x + .11, roadY(z) + .04, z);
      if (i < count) { const n = i * 2; indices.push(n, n + 1, n + 2, n + 1, n + 3, n + 2); }
    }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3)); geo.setIndex(indices); geo.computeVertexNormals();
    const line = new THREE.Mesh(geo, edgeMat); line.receiveShadow = true; scene.add(line);
  }
}
makeEdgeLines();

// A quiet ridgeline gives the long desert horizon some scale without crowding the track.
const ridgeMat = mat(0x927c66);
for (let i = 0; i < 13; i++) {
  const height = 28 + (i % 5) * 10, width = 90 + (i % 4) * 38;
  const ridge = new THREE.Mesh(new THREE.ConeGeometry(width, height, 5), ridgeMat);
  ridge.position.set((i - 6) * 74 + (i % 3) * 20, height / 2 - 3, -300 - (i % 4) * 95);
  ridge.rotation.y = i * .73; scene.add(ridge);
}

let seed = 90731;
function random() { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; }
const rocks = new THREE.Group();
for (let i = 0; i < 135; i++) {
  const z = 80 - random() * 2100;
  const side = random() < .5 ? -1 : 1;
  const x = centerX(z) + side * (13 + random() * 62);
  let mesh;
  if (random() < .13) {
    mesh = new THREE.Group();
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(.28, .4, 3.5 + random() * 2, 7), cactusMat);
    trunk.position.y = 1.8; trunk.castShadow = true; mesh.add(trunk);
    if (random() < .72) {
      const arm = new THREE.Mesh(new THREE.CylinderGeometry(.17, .22, 1.35, 7), cactusMat);
      arm.position.set(side < 0 ? -.57 : .57, 2.2, 0); arm.rotation.z = side < 0 ? -.5 : .5; arm.castShadow = true; mesh.add(arm);
      const tip = new THREE.Mesh(new THREE.CylinderGeometry(.19, .23, .72, 7), cactusMat);
      tip.position.set(side < 0 ? -.94 : .94, 2.65, 0); tip.castShadow = true; mesh.add(tip);
    }
  } else {
    mesh = new THREE.Mesh(new THREE.DodecahedronGeometry(.7 + random() * 1.8, 0), rockMats[Math.floor(random() * rockMats.length)]);
    mesh.scale.set(1 + random(), .55 + random() * .5, .8 + random()); mesh.castShadow = true; mesh.receiveShadow = true;
  }
  mesh.position.set(x, roadY(z) - .1, z); mesh.rotation.y = random() * Math.PI; rocks.add(mesh);
}
scene.add(rocks);

const tireMat = mat(0x171816, .92), rubberEdge = mat(0x383630), rimMat = mat(0xb6b0a1, .55, { metalness: .48 });
const bodyMat = mat(0xd95c2b, .52, { metalness: .1 });
const darkMat = mat(0x292c28, .4, { metalness: .2 });
const glassMat = new THREE.MeshStandardMaterial({ color: 0x455b59, roughness: .25, metalness: .22, transparent: true, opacity: .78 });
function buildTruck(paint = bodyMat, number = '01') {
  const root = new THREE.Group();
  const chassis = new THREE.Mesh(new THREE.BoxGeometry(1.82, .49, 3.35), paint); chassis.position.y = .79; chassis.castShadow = true; root.add(chassis);
  const hood = new THREE.Mesh(new THREE.BoxGeometry(1.78, .28, 1.18), paint); hood.position.set(0, 1.09, -.96); hood.castShadow = true; root.add(hood);
  const cab = new THREE.Mesh(new THREE.BoxGeometry(1.55, .81, 1.44), paint); cab.position.set(0, 1.35, .29); cab.castShadow = true; root.add(cab);
  const windshield = new THREE.Mesh(new THREE.BoxGeometry(1.4, .58, .055), glassMat); windshield.position.set(0, 1.42, -.435); windshield.rotation.x = -.12; root.add(windshield);
  const backGlass = new THREE.Mesh(new THREE.BoxGeometry(1.3, .46, .05), glassMat); backGlass.position.set(0, 1.41, 1.01); root.add(backGlass);
  const roof = new THREE.Mesh(new THREE.BoxGeometry(1.64, .13, 1.47), darkMat); roof.position.set(0, 1.8, .28); roof.castShadow = true; root.add(roof);
  const bumper = new THREE.Mesh(new THREE.BoxGeometry(2.04, .18, .24), darkMat); bumper.position.set(0, .52, -1.72); root.add(bumper);
  const grille = new THREE.Mesh(new THREE.BoxGeometry(.74, .3, .055), darkMat); grille.position.set(0, .83, -1.654); root.add(grille);
  for (const side of [-1, 1]) {
    const lamp = new THREE.Mesh(new THREE.BoxGeometry(.32, .19, .06), mat(0xffe7ac, .25, { emissive: 0x72572b }));
    lamp.position.set(side * .63, 1.02, -1.64); root.add(lamp);
    const mirror = new THREE.Mesh(new THREE.BoxGeometry(.14, .12, .21), darkMat); mirror.position.set(side * .91, 1.33, -.35); root.add(mirror);
  }
  const wheels = [];
  for (const x of [-.99, .99]) for (const z of [-1.12, 1.1]) {
    const wheel = new THREE.Group(); wheel.position.set(x, .54, z);
    const tire = new THREE.Mesh(new THREE.CylinderGeometry(.48, .48, .34, 16), tireMat); tire.rotation.z = Math.PI / 2; tire.castShadow = true; wheel.add(tire);
    const rim = new THREE.Mesh(new THREE.CylinderGeometry(.25, .25, .36, 12), rimMat); rim.rotation.z = Math.PI / 2; wheel.add(rim);
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(.09, .09, .38, 10), darkMat); hub.rotation.z = Math.PI / 2; wheel.add(hub);
    root.add(wheel); wheels.push(wheel);
  }
  // Number plate / race livery on the roof.
  const plate = new THREE.Mesh(new THREE.BoxGeometry(.52, .035, .62), mat(0xf2eee2)); plate.position.set(0, 1.876, .2); root.add(plate);
  const bar = new THREE.Mesh(new THREE.BoxGeometry(.42, .04, .07), paint); bar.position.set(0, 1.904, .21); root.add(bar);
  root.userData.wheels = wheels;
  return root;
}
const player = buildTruck(); scene.add(player);
const rivals = [];
const rivalPaints = [mat(0xe2c237, .53), mat(0x34716c, .53), mat(0xd4d0c4, .6), mat(0x567eb4, .5)];
for (let i = 0; i < 4; i++) {
  const model = buildTruck(rivalPaints[i]);
  const car = { model, progress: i < 2 ? 110 + i * 88 : -70 - (i - 2) * 100, offset: i % 2 ? 3.5 : -3.4, speed: 26 + random() * 7, phase: random() * 6 };
  scene.add(model); rivals.push(car);
}

const game = { running: false, paused: false, finished: false, speed: 0, offset: 0, lateralVelocity: 0, progress: 0, elapsed: 0, fourwd: false, cameraMode: 0, steer: 0, throttle: false, braking: false, handbrake: false, startedAt: 0 };
const keys = new Set();
const controlButtons = new Map();
let noticeTimer;
function notify(message) { const el = $('notice'); el.textContent = message; el.classList.add('show'); clearTimeout(noticeTimer); noticeTimer = setTimeout(() => el.classList.remove('show'), 2200); }
function showToast(message) { const toast = $('raceToast'); toast.textContent = message; toast.classList.add('visible'); setTimeout(() => toast.classList.remove('visible'), 1900); }
function onResize() {
  const width = Math.max(1, gameEl.clientWidth), height = Math.max(1, gameEl.clientHeight);
  renderer.setSize(width, height, false); camera.aspect = width / height; camera.fov = width < height ? 79 : (width / height < 1.6 ? 71 : 65); camera.updateProjectionMatrix();
}
window.addEventListener('resize', onResize, { passive: true });
window.addEventListener('orientationchange', () => setTimeout(onResize, 120), { passive: true });
if (window.visualViewport) window.visualViewport.addEventListener('resize', onResize, { passive: true });
onResize();

async function enterImmersive() {
  try {
    if (!document.fullscreenElement && gameEl.requestFullscreen) await gameEl.requestFullscreen({ navigationUI: 'hide' });
  } catch (error) { notify('Fullscreen unavailable here — race can still be played.'); }
  try {
    if (screen.orientation?.lock) await screen.orientation.lock('landscape');
  } catch (error) { /* Platform may require install mode, fullscreen, or a supported device. */ }
  onResize();
}
$('fullscreenButton').addEventListener('click', enterImmersive);
document.addEventListener('fullscreenchange', onResize);
function beginRace() {
  if (game.finished) resetRace();
  $('menuScreen').hidden = true; $('pauseScreen').hidden = true; $('finishScreen').hidden = true;
  $('hud').hidden = false; $('touchControls').hidden = false;
  game.running = true; game.paused = false;
  enterImmersive();
  showToast('GREEN LIGHT — GO!');
}
$('startButton').addEventListener('click', beginRace);
function pauseRace() { if (!game.running || game.finished) return; game.paused = true; game.running = false; $('pauseScreen').hidden = false; }
function resumeRace() { $('pauseScreen').hidden = true; game.running = true; game.paused = false; lastTime = performance.now(); }
$('pauseButton').addEventListener('click', pauseRace);
$('resumeButton').addEventListener('click', resumeRace);
$('restartButton').addEventListener('click', () => { resetRace(); beginRace(); });
$('againButton').addEventListener('click', () => { resetRace(); beginRace(); });
function resetRace() {
  Object.assign(game, { running: false, paused: false, finished: false, speed: 0, offset: 0, lateralVelocity: 0, progress: 0, elapsed: 0, fourwd: false, cameraMode: 0, steer: 0, throttle: false, braking: false, handbrake: false });
  rivals.forEach((car, i) => { car.progress = i < 2 ? 110 + i * 88 : -70 - (i - 2) * 100; car.speed = 26 + random() * 7; });
  $('fourWdButton').classList.remove('selected'); $('gear').textContent = '1'; $('finishScreen').hidden = true; $('pauseScreen').hidden = true;
  $('hud').hidden = true; $('touchControls').hidden = true; $('menuScreen').hidden = false;
}

for (const button of document.querySelectorAll('[data-control]')) {
  const control = button.dataset.control;
  const down = (event) => { event.preventDefault(); button.classList.add('pressed'); controlButtons.set(event.pointerId, control); button.setPointerCapture?.(event.pointerId); updateInputs(); };
  const up = (event) => { event.preventDefault(); button.classList.remove('pressed'); controlButtons.delete(event.pointerId); updateInputs(); };
  button.addEventListener('pointerdown', down);
  button.addEventListener('pointerup', up); button.addEventListener('pointercancel', up); button.addEventListener('lostpointercapture', up);
}
function updateInputs() {
  const controls = [...controlButtons.values()];
  const left = keys.has('ArrowLeft') || keys.has('a') || keys.has('A') || controls.includes('left');
  const right = keys.has('ArrowRight') || keys.has('d') || keys.has('D') || controls.includes('right');
  game.steer = (right ? 1 : 0) - (left ? 1 : 0);
  game.throttle = keys.has('ArrowUp') || keys.has('w') || keys.has('W') || controls.includes('accelerate');
  game.braking = keys.has('ArrowDown') || keys.has('s') || keys.has('S') || controls.includes('brake');
  game.handbrake = keys.has(' ') || controls.includes('handbrake');
}
window.addEventListener('keydown', (event) => {
  if (['ArrowLeft','ArrowRight','ArrowUp','ArrowDown',' '].includes(event.key)) event.preventDefault();
  if ((event.key === 'Escape' || event.key.toLowerCase() === 'p') && game.running) { pauseRace(); return; }
  keys.add(event.key); updateInputs();
});
window.addEventListener('keyup', (event) => { keys.delete(event.key); updateInputs(); });
window.addEventListener('blur', () => { keys.clear(); controlButtons.clear(); updateInputs(); });
$('fourWdButton').addEventListener('click', () => { game.fourwd = !game.fourwd; $('fourWdButton').classList.toggle('selected', game.fourwd); notify(game.fourwd ? '4WD ENGAGED · MAXIMUM TRACTION' : '4WD DISENGAGED'); });
document.querySelector('[data-action="camera"]').addEventListener('click', () => { game.cameraMode = (game.cameraMode + 1) % 2; notify(game.cameraMode ? 'CAMERA · CLOSE CHASE' : 'CAMERA · WIDE CHASE'); });

function update(dt) {
  const accelerating = game.throttle;
  const maxSpeed = game.fourwd ? 59 : 54;
  const traction = game.fourwd ? 1 : .82;
  if (accelerating) game.speed += (game.fourwd ? 13.2 : 11.6) * dt;
  else game.speed -= (game.speed > 0 ? 1.6 : 0) * dt;
  if (game.braking) game.speed -= 25 * dt;
  if (game.handbrake) game.speed -= 8 * dt;
  game.speed = THREE.MathUtils.clamp(game.speed, 0, maxSpeed);
  const edge = Math.abs(game.offset) > 7.3;
  if (edge) game.speed = Math.max(0, game.speed - (game.fourwd ? 7 : 12) * dt);
  const steeringPower = (0.25 + game.speed / 50) * (game.handbrake ? 1.45 : 1) * traction;
  game.lateralVelocity += game.steer * steeringPower * 14 * dt;
  game.lateralVelocity *= Math.exp(-(game.steer ? .8 : 3.4) * dt);
  game.offset += game.lateralVelocity * dt;
  game.offset = THREE.MathUtils.clamp(game.offset, -16, 16);
  const travel = game.speed * dt;
  game.progress += travel;
  game.elapsed += dt;
  const z = -game.progress;
  const x = centerX(z) + game.offset;
  const y = roadY(z);
  player.position.set(x, y, z);
  const curve = (centerX(z - 2) - centerX(z + 2)) / 4;
  player.rotation.y = Math.atan(curve) + THREE.MathUtils.clamp(-game.lateralVelocity * .028, -.27, .27);
  player.rotation.z = THREE.MathUtils.clamp(-game.lateralVelocity * .012, -.18, .18);
  player.userData.wheels.forEach((wheel, i) => { wheel.rotation.x -= travel / .48; if (i < 2) wheel.rotation.y = game.steer * -.12; });
  rivals.forEach((car) => {
    car.progress += car.speed * dt * (1 + Math.sin(game.elapsed * .21 + car.phase) * .045);
    const rz = -car.progress, rx = centerX(rz) + car.offset;
    car.model.position.set(rx, roadY(rz), rz);
    car.model.rotation.y = Math.atan((centerX(rz - 2) - centerX(rz + 2)) / 4);
    car.model.userData.wheels.forEach((wheel) => wheel.rotation.x -= car.speed * dt / .48);
  });
  const target = new THREE.Vector3(x, y + (game.cameraMode ? 2.7 : 4.3), z + (game.cameraMode ? 6.7 : 10.2));
  const look = new THREE.Vector3(centerX(z - 20) + game.offset * .74, y + 1.25, z - (game.cameraMode ? 13 : 20));
  camera.position.lerp(target, 1 - Math.exp(-dt * 4.3));
  camera.lookAt(look);
  const rank = 1 + rivals.filter((car) => car.progress > game.progress).length;
  $('position').innerHTML = `${String(rank).padStart(2, '0')}<span> / 05</span>`;
  $('speed').textContent = String(Math.round(game.speed * 3.6)).padStart(3, '0');
  const rpm = game.speed < 1 ? 1 : 1.2 + ((game.speed * 3.6 / 42) % 1) * 5.3;
  $('rpmValue').textContent = rpm.toFixed(1); $('rpmBar').style.width = `${Math.min(100, rpm / 6.5 * 100)}%`;
  $('gear').textContent = String(Math.max(1, Math.min(5, Math.floor(game.speed / 11) + 1)));
  $('distance').innerHTML = `${(game.progress / 1000).toFixed(1)} <i>KM</i>`;
  const minutes = Math.floor(game.elapsed / 60), seconds = Math.floor(game.elapsed % 60), tenths = Math.floor(game.elapsed * 10 % 10);
  $('timer').textContent = `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}.${tenths}`;
  if (game.progress >= 1000) finishRace(rank);
}
function finishRace(rank) {
  game.running = false; game.finished = true; $('hud').hidden = true; $('touchControls').hidden = true;
  const mins = Math.floor(game.elapsed / 60), secs = Math.floor(game.elapsed % 60), tenth = Math.floor(game.elapsed * 10 % 10);
  $('finishStats').textContent = `TIME ${String(mins).padStart(2,'0')}:${String(secs).padStart(2,'0')}.${tenth} · ${rank === 1 ? '1ST' : rank + (rank === 2 ? 'ND' : rank === 3 ? 'RD' : 'TH')} PLACE`;
  $('finishScreen').hidden = false;
}

let lastTime = performance.now();
function animate(now) {
  requestAnimationFrame(animate);
  const dt = Math.min(.04, Math.max(0, (now - lastTime) / 1000)); lastTime = now;
  if (game.running && !game.paused) update(dt);
  else if (!game.running && !game.finished) {
    const z = 8, x = centerX(z) + 1;
    player.position.set(x, roadY(z), z); player.rotation.y = Math.atan((centerX(z - 2) - centerX(z + 2)) / 4);
    const target = new THREE.Vector3(x + 13, 10.5, 23); camera.position.lerp(target, 1 - Math.exp(-dt * 1.7)); camera.lookAt(centerX(-30), 1.4, -26);
    rivals.forEach((car, i) => { const rz = -78 - i * 56; car.model.position.set(centerX(rz) + car.offset, roadY(rz), rz); car.model.rotation.y = Math.atan((centerX(rz - 2) - centerX(rz + 2)) / 4); });
  }
  renderer.render(scene, camera);
}
requestAnimationFrame(animate);
