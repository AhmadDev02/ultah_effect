import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

export type StationId = 'gift' | 'guide' | 'cake';

export interface GameProgressState {
  starsCollected: number;
  totalStars: number;
  giftOpened: boolean;
  guideTalked: boolean;
  candleBlown: boolean;
  nearbyStation: StationId | null;
  completed: boolean;
  playerPos: { x: number; y: number; z: number };
}

export interface GameWorldCallbacks {
  onProgressChange: (state: GameProgressState) => void;
  onStationTriggered: (station: StationId) => void;
  onStarCollected: (collected: number, total: number) => void;
  onJump: () => void;
  onBounce: () => void;
}

export interface BirthdayGameController {
  setVirtualInput: (x: number, z: number) => void;
  triggerJump: () => void;
  triggerInteract: () => void;
  resetGame: () => void;
  resetCamera: () => void;
  setMotionPaused: (paused: boolean) => void;
  updateSignText: (headline: string, recipient: string) => void;
  getState: () => GameProgressState;
  dispose: () => void;
}

interface StarCollectible {
  id: number;
  mesh: THREE.Group;
  position: THREE.Vector3;
  collected: boolean;
}

interface BoxPlatform {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  topY: number;
}

interface BouncePad {
  mesh: THREE.Mesh;
  x: number;
  z: number;
  baseY: number;
  radius: number;
}

interface ConfettiPiece {
  mesh: THREE.Mesh;
  velocity: THREE.Vector3;
  spin: THREE.Vector3;
  life: number;
  maxLife: number;
}

interface SmokePuff {
  mesh: THREE.Mesh;
  velocity: THREE.Vector3;
  life: number;
  maxLife: number;
}

const ISLAND_RADIUS = 12.6;
const GRAVITY = -22;
const MOVE_SPEED = 6.2;
const JUMP_VELOCITY = 8.4;
const BOUNCE_VELOCITY = 13.2;

function drawMonumentTexture(
  canvas: HTMLCanvasElement,
  headline: string,
  recipient: string
): void {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const w = canvas.width;
  const h = canvas.height;

  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, w, h);

  ctx.strokeStyle = '#1d4ed8';
  ctx.lineWidth = 20;
  ctx.strokeRect(20, 20, w - 40, h - 40);

  ctx.fillStyle = '#f59e0b';
  ctx.fillRect(20, 20, w - 40, 44);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  const safeHeadline = headline.trim() || 'Thanks';
  const sub = recipient.trim() ? `Untuk ${recipient.trim()}` : 'Happy Birthday';

  ctx.fillStyle = '#1e40af';
  ctx.font = '700 46px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText(sub, w / 2, h * 0.36, w - 110);

  ctx.fillStyle = '#0e1f38';
  ctx.font = '700 116px "Fredoka", "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText(safeHeadline, w / 2, h * 0.67, w - 100);
}

export function mountBirthdayGameWorld(
  container: HTMLElement,
  initialHeadline: string,
  initialRecipient: string,
  initialMotionPaused: boolean,
  callbacks: GameWorldCallbacks
): BirthdayGameController {
  const width = Math.max(container.clientWidth, 300);
  const height = Math.max(container.clientHeight, 300);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#e3effc');
  scene.fog = new THREE.Fog('#e3effc', 18, 40);

  const camera = new THREE.PerspectiveCamera(48, width / height, 0.1, 80);
  camera.position.set(0, 5.4, 12.2);

  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(width, height);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.06;
  container.appendChild(renderer.domElement);

  // Lights
  const hemiLight = new THREE.HemisphereLight('#ffffff', '#b8d4f4', 1.15);
  scene.add(hemiLight);

  const sunLight = new THREE.DirectionalLight('#fffaf0', 1.5);
  sunLight.position.set(8, 14, 9);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.set(1536, 1536);
  sunLight.shadow.camera.near = 1;
  sunLight.shadow.camera.far = 36;
  sunLight.shadow.camera.left = -14;
  sunLight.shadow.camera.right = 14;
  sunLight.shadow.camera.top = 14;
  sunLight.shadow.camera.bottom = -14;
  sunLight.shadow.bias = -0.0005;
  scene.add(sunLight);

  const fillLight = new THREE.DirectionalLight('#93c5fd', 0.55);
  fillLight.position.set(-9, 6, -8);
  scene.add(fillLight);

  // Shared Materials
  const cobaltMat = new THREE.MeshStandardMaterial({ color: '#1d4ed8', roughness: 0.35 });
  const cobaltDarkMat = new THREE.MeshStandardMaterial({ color: '#1e3a8a', roughness: 0.42 });
  const skyMat = new THREE.MeshStandardMaterial({ color: '#60a5fa', roughness: 0.38 });
  const groundMat = new THREE.MeshStandardMaterial({ color: '#dce9fa', roughness: 0.8 });
  const pathMat = new THREE.MeshStandardMaterial({ color: '#eff6ff', roughness: 0.72 });
  const waterMat = new THREE.MeshStandardMaterial({ color: '#93c5fd', roughness: 0.25, metalness: 0.08 });
  const whiteMat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.45 });
  const amberMat = new THREE.MeshStandardMaterial({ color: '#f59e0b', roughness: 0.26, metalness: 0.12 });
  const skinMat = new THREE.MeshStandardMaterial({ color: '#fde2cc', roughness: 0.62 });
  const eyeMat = new THREE.MeshStandardMaterial({ color: '#0e1f38', roughness: 0.18 });
  const blushMat = new THREE.MeshStandardMaterial({ color: '#f8a5a5', roughness: 0.7 });
  const navyMat = new THREE.MeshStandardMaterial({ color: '#1e3a5f', roughness: 0.55 });

  // Outer sky-water plane below island
  const seaPlane = new THREE.Mesh(new THREE.CylinderGeometry(42, 42, 0.4, 48), waterMat);
  seaPlane.position.y = -0.85;
  scene.add(seaPlane);

  // Main Island Ground
  const islandBase = new THREE.Mesh(new THREE.CylinderGeometry(ISLAND_RADIUS, ISLAND_RADIUS + 0.5, 0.9, 56), groundMat);
  islandBase.position.y = -0.45;
  islandBase.receiveShadow = true;
  scene.add(islandBase);

  const islandBorder = new THREE.Mesh(new THREE.TorusGeometry(ISLAND_RADIUS, 0.18, 14, 72), cobaltMat);
  islandBorder.rotation.x = Math.PI / 2;
  islandBorder.position.y = 0;
  scene.add(islandBorder);

  // Path tiles leading from Spawn (0, 6.2) to Plaza (0, -6.2)
  for (let z = 5.4; z >= -2.6; z -= 1.6) {
    const tile = new THREE.Mesh(new RoundedBoxGeometry(2.1, 0.08, 1.15, 2, 0.03), pathMat);
    tile.position.set(0, 0.02, z);
    tile.receiveShadow = true;
    scene.add(tile);
  }

  // Platforms list (axis-aligned for reliable ground height collision)
  const platforms: BoxPlatform[] = [
    // Step 1 & Step 2 ramp up to North Plaza
    { minX: -2.2, maxX: 2.2, minZ: -4.2, maxZ: -3.0, topY: 0.36 },
    // North Celebration Plaza
    { minX: -4.6, maxX: 4.6, minZ: -9.8, maxZ: -4.2, topY: 0.72 },
    // East Stepping Blocks (for fun platforming star)
    { minX: 4.0, maxX: 6.4, minZ: -1.2, maxZ: 1.2, topY: 0.65 },
    { minX: 5.2, maxX: 7.6, minZ: -4.2, maxZ: -1.8, topY: 1.2 },
    // West Gift Gazebo Pad
    { minX: -6.8, maxX: -2.8, minZ: -0.8, maxZ: 3.2, topY: 0.25 },
  ];

  const platformVisuals = [
    { x: 0, y: 0.18, z: -3.6, w: 4.4, h: 0.36, d: 1.2, mat: skyMat },
    { x: 0, y: 0.36, z: -7.0, w: 9.2, h: 0.72, d: 5.6, mat: pathMat },
    { x: 5.2, y: 0.325, z: 0, w: 2.4, h: 0.65, d: 2.4, mat: skyMat },
    { x: 6.4, y: 0.6, z: -3.0, w: 2.4, h: 1.2, d: 2.4, mat: cobaltMat },
    { x: -4.8, y: 0.125, z: 1.2, w: 4.0, h: 0.25, d: 4.0, mat: pathMat },
  ];

  platformVisuals.forEach((p) => {
    const mesh = new THREE.Mesh(new RoundedBoxGeometry(p.w, p.h, p.d, 3, 0.08), p.mat);
    mesh.position.set(p.x, p.y, p.z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    scene.add(mesh);
  });

  // Decorative Blue Stylized Trees / Pillars around island edge
  const treeCoords = [
    [-8.5, -5.2],
    [-9.2, 3.8],
    [8.8, -5.4],
    [9.4, 3.2],
    [-6.2, -8.8],
    [6.4, -8.6],
  ];
  treeCoords.forEach(([tx, tz], i) => {
    const tree = new THREE.Group();
    tree.position.set(tx, 0, tz);
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.24, 1.1, 10), cobaltDarkMat);
    trunk.position.y = 0.55;
    trunk.castShadow = true;
    const crownMat = i % 2 === 0 ? cobaltMat : skyMat;
    const crown1 = new THREE.Mesh(new THREE.ConeGeometry(0.95, 1.5, 16), crownMat);
    crown1.position.y = 1.6;
    crown1.castShadow = true;
    const crown2 = new THREE.Mesh(new THREE.ConeGeometry(0.68, 1.15, 16), crownMat);
    crown2.position.y = 2.35;
    crown2.castShadow = true;
    tree.add(trunk, crown1, crown2);
    scene.add(tree);
  });

  // Bounce Pads
  const bouncePads: BouncePad[] = [];
  const bounceSpecs = [
    { x: 3.1, z: 1.4, baseY: 0 },
    { x: -3.2, z: -4.8, baseY: 0 },
  ];
  bounceSpecs.forEach((spec) => {
    const pad = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.95, 0.22, 24), amberMat);
    pad.position.set(spec.x, spec.baseY + 0.11, spec.z);
    pad.castShadow = true;
    pad.receiveShadow = true;
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.06, 10, 24), whiteMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.12;
    pad.add(ring);
    scene.add(pad);
    bouncePads.push({ mesh: pad, x: spec.x, z: spec.z, baseY: spec.baseY, radius: 0.95 });
  });

  // 3D "Thanks" Monument on North Plaza
  const signCanvas = document.createElement('canvas');
  signCanvas.width = 768;
  signCanvas.height = 384;
  drawMonumentTexture(signCanvas, initialHeadline, initialRecipient);
  const signTexture = new THREE.CanvasTexture(signCanvas);
  signTexture.colorSpace = THREE.SRGBColorSpace;
  signTexture.anisotropy = 4;

  const monumentGroup = new THREE.Group();
  monumentGroup.position.set(0, 0.72, -8.5);
  const pillarL = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 2.2, 16), cobaltMat);
  pillarL.position.set(-1.65, 1.1, 0);
  pillarL.castShadow = true;
  const pillarR = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 2.2, 16), cobaltMat);
  pillarR.position.set(1.65, 1.1, 0);
  pillarR.castShadow = true;
  const boardBack = new THREE.Mesh(new RoundedBoxGeometry(3.8, 1.9, 0.22, 4, 0.07), cobaltDarkMat);
  boardBack.position.set(0, 2.35, 0);
  boardBack.castShadow = true;
  const boardFace = new THREE.Mesh(
    new THREE.PlaneGeometry(3.52, 1.66),
    new THREE.MeshStandardMaterial({ map: signTexture, roughness: 0.42 })
  );
  boardFace.position.set(0, 2.35, 0.12);
  monumentGroup.add(pillarL, pillarR, boardBack, boardFace);
  scene.add(monumentGroup);

  // Station 1: Interactive 3D Gift Box (West Pad)
  const giftPos = new THREE.Vector3(-4.8, 0.25, 1.2);
  const giftGroup = new THREE.Group();
  giftGroup.position.copy(giftPos);

  const giftBase = new THREE.Mesh(new RoundedBoxGeometry(1.1, 0.86, 1.1, 3, 0.08), cobaltMat);
  giftBase.position.y = 0.43;
  giftBase.castShadow = true;
  const gRib1 = new THREE.Mesh(new THREE.BoxGeometry(1.14, 0.88, 0.22), amberMat);
  gRib1.position.y = 0.43;
  const gRib2 = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.88, 1.14), amberMat);
  gRib2.position.y = 0.43;
  const giftRing = new THREE.Mesh(new THREE.TorusGeometry(1.25, 0.05, 10, 32), amberMat);
  giftRing.rotation.x = Math.PI / 2;
  giftRing.position.y = 0.04;
  giftGroup.add(giftBase, gRib1, gRib2, giftRing);

  const giftCore = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.28, 0),
    new THREE.MeshBasicMaterial({ color: '#fef08a' })
  );
  giftCore.position.y = 0.72;
  giftCore.visible = false;
  giftGroup.add(giftCore);

  const giftLidPivot = new THREE.Group();
  giftLidPivot.position.set(0, 0.87, -0.55);
  const giftLid = new THREE.Mesh(new RoundedBoxGeometry(1.22, 0.22, 1.22, 3, 0.06), skyMat);
  giftLid.position.set(0, 0.08, 0.55);
  giftLid.castShadow = true;
  const lidRib1 = new THREE.Mesh(new THREE.BoxGeometry(1.24, 0.24, 0.22), amberMat);
  lidRib1.position.set(0, 0.08, 0.55);
  const lidRib2 = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.24, 1.24), amberMat);
  lidRib2.position.set(0, 0.08, 0.55);
  giftLidPivot.add(giftLid, lidRib1, lidRib2);
  giftGroup.add(giftLidPivot);
  scene.add(giftGroup);

  // Station 2: Blue Birthday Bunny Guide NPC (Near Entrance Plaza)
  const guidePos = new THREE.Vector3(2.5, 0, 4.2);
  const guideGroup = new THREE.Group();
  guideGroup.position.copy(guidePos);
  guideGroup.rotation.y = -0.45;

  const guideBody = new THREE.Mesh(new RoundedBoxGeometry(0.68, 0.7, 0.54, 4, 0.16), skyMat);
  guideBody.position.y = 0.42;
  guideBody.castShadow = true;
  const guideHead = new THREE.Mesh(new RoundedBoxGeometry(0.72, 0.62, 0.62, 4, 0.18), whiteMat);
  guideHead.position.y = 1.05;
  guideHead.castShadow = true;
  const earL = new THREE.Mesh(new RoundedBoxGeometry(0.16, 0.48, 0.14, 3, 0.06), cobaltMat);
  earL.position.set(-0.2, 1.54, 0);
  earL.rotation.z = 0.14;
  const earR = new THREE.Mesh(new RoundedBoxGeometry(0.16, 0.48, 0.14, 3, 0.06), cobaltMat);
  earR.position.set(0.2, 1.54, 0);
  earR.rotation.z = -0.14;
  const gEyeL = new THREE.Mesh(new THREE.SphereGeometry(0.055, 12, 12), eyeMat);
  gEyeL.position.set(-0.15, 1.07, 0.3);
  const gEyeR = new THREE.Mesh(new THREE.SphereGeometry(0.055, 12, 12), eyeMat);
  gEyeR.position.set(0.15, 1.07, 0.3);
  const guideMarker = new THREE.Mesh(new THREE.OctahedronGeometry(0.14, 0), amberMat);
  guideMarker.position.y = 2.05;
  const guideRing = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.04, 10, 28), skyMat);
  guideRing.rotation.x = Math.PI / 2;
  guideRing.position.y = 0.03;
  guideGroup.add(guideBody, guideHead, earL, earR, gEyeL, gEyeR, guideMarker, guideRing);
  scene.add(guideGroup);

  // Station 3: Giant 3D Birthday Cake on North Plaza
  const cakePos = new THREE.Vector3(0, 0.72, -6.15);
  const cakeGroup = new THREE.Group();
  cakeGroup.position.copy(cakePos);

  const cakeTier1 = new THREE.Mesh(new THREE.CylinderGeometry(1.05, 1.1, 0.56, 32), skyMat);
  cakeTier1.position.y = 0.28;
  cakeTier1.castShadow = true;
  const cakeFrost1 = new THREE.Mesh(new THREE.CylinderGeometry(1.07, 1.07, 0.12, 32), whiteMat);
  cakeFrost1.position.y = 0.55;
  const cakeTier2 = new THREE.Mesh(new THREE.CylinderGeometry(0.72, 0.75, 0.44, 32), cobaltMat);
  cakeTier2.position.y = 0.82;
  cakeTier2.castShadow = true;
  const cakeFrost2 = new THREE.Mesh(new THREE.CylinderGeometry(0.74, 0.74, 0.1, 32), whiteMat);
  cakeFrost2.position.y = 1.05;
  const cakeCandle = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.52, 16), whiteMat);
  cakeCandle.position.y = 1.34;
  cakeCandle.castShadow = true;

  const flameMesh = new THREE.Mesh(
    new THREE.ConeGeometry(0.11, 0.28, 14),
    new THREE.MeshBasicMaterial({ color: '#f59e0b' })
  );
  flameMesh.position.y = 1.72;
  const flameCore = new THREE.Mesh(
    new THREE.SphereGeometry(0.06, 12, 12),
    new THREE.MeshBasicMaterial({ color: '#fef08a' })
  );
  flameCore.position.y = 1.66;
  const candleLight = new THREE.PointLight('#fbbf24', 1.6, 5.5);
  candleLight.position.y = 1.8;

  const cakeRing = new THREE.Mesh(new THREE.TorusGeometry(1.42, 0.05, 10, 36), amberMat);
  cakeRing.rotation.x = Math.PI / 2;
  cakeRing.position.y = 0.03;

  cakeGroup.add(
    cakeTier1,
    cakeFrost1,
    cakeTier2,
    cakeFrost2,
    cakeCandle,
    flameMesh,
    flameCore,
    candleLight,
    cakeRing
  );
  scene.add(cakeGroup);

  // Floating Balloons beside Monument
  const balloonSpecs = [
    { x: -2.8, y: 3.1, z: -8.1, mat: cobaltMat },
    { x: 2.8, y: 3.3, z: -8.0, mat: amberMat },
    { x: 3.3, y: 2.8, z: -7.5, mat: skyMat },
  ];
  const balloons: { mesh: THREE.Group; baseY: number; phase: number }[] = [];
  balloonSpecs.forEach((b, idx) => {
    const g = new THREE.Group();
    g.position.set(b.x, b.y, b.z);
    const s = new THREE.Mesh(new THREE.SphereGeometry(0.36, 18, 18), b.mat);
    s.scale.set(0.92, 1.15, 0.92);
    s.castShadow = true;
    const str = new THREE.Mesh(
      new THREE.CylinderGeometry(0.01, 0.01, 2.2, 6),
      new THREE.MeshBasicMaterial({ color: '#647d9e' })
    );
    str.position.y = -1.25;
    g.add(s, str);
    scene.add(g);
    balloons.push({ mesh: g, baseY: b.y, phase: idx * 1.4 });
  });

  // 5 Collectible Stars
  const starPositions = [
    new THREE.Vector3(0, 0.85, 2.2),
    new THREE.Vector3(-4.8, 1.1, -0.5),
    new THREE.Vector3(5.2, 1.5, 0),
    new THREE.Vector3(6.4, 2.05, -3.0),
    new THREE.Vector3(-2.4, 1.55, -5.8),
  ];

  const stars: StarCollectible[] = starPositions.map((pos, id) => {
    const group = new THREE.Group();
    group.position.copy(pos);
    const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.34, 0), amberMat);
    gem.scale.set(1, 1.25, 0.55);
    gem.castShadow = true;
    const halo = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.035, 8, 24), skyMat);
    group.add(gem, halo);
    scene.add(group);
    return { id, mesh: group, position: pos.clone(), collected: false };
  });

  // Playable 3D Blue Chibi Hero Character
  const playerRoot = new THREE.Group();
  const playerVisual = new THREE.Group();
  playerRoot.add(playerVisual);

  const leftLegPivot = new THREE.Group();
  leftLegPivot.position.set(-0.18, 0.46, 0);
  const legMeshL = new THREE.Mesh(new RoundedBoxGeometry(0.24, 0.44, 0.24, 3, 0.06), navyMat);
  legMeshL.position.y = -0.2;
  legMeshL.castShadow = true;
  const shoeL = new THREE.Mesh(new RoundedBoxGeometry(0.28, 0.14, 0.34, 3, 0.04), whiteMat);
  shoeL.position.set(0, -0.4, 0.04);
  leftLegPivot.add(legMeshL, shoeL);

  const rightLegPivot = new THREE.Group();
  rightLegPivot.position.set(0.18, 0.46, 0);
  const legMeshR = new THREE.Mesh(new RoundedBoxGeometry(0.24, 0.44, 0.24, 3, 0.06), navyMat);
  legMeshR.position.y = -0.2;
  legMeshR.castShadow = true;
  const shoeR = new THREE.Mesh(new RoundedBoxGeometry(0.28, 0.14, 0.34, 3, 0.04), whiteMat);
  shoeR.position.set(0, -0.4, 0.04);
  rightLegPivot.add(legMeshR, shoeR);

  const torsoMesh = new THREE.Mesh(new RoundedBoxGeometry(0.7, 0.66, 0.44, 4, 0.11), cobaltMat);
  torsoMesh.position.y = 0.8;
  torsoMesh.castShadow = true;
  const pocketMesh = new THREE.Mesh(new RoundedBoxGeometry(0.42, 0.2, 0.07, 2, 0.04), skyMat);
  pocketMesh.position.set(0, 0.64, 0.22);
  const starBadge = new THREE.Mesh(new THREE.OctahedronGeometry(0.075, 0), amberMat);
  starBadge.position.set(0.16, 0.92, 0.23);

  const leftArmPivot = new THREE.Group();
  leftArmPivot.position.set(-0.44, 1.02, 0);
  const armL = new THREE.Mesh(new RoundedBoxGeometry(0.2, 0.5, 0.2, 3, 0.06), cobaltMat);
  armL.position.y = -0.2;
  armL.castShadow = true;
  const handL = new THREE.Mesh(new THREE.SphereGeometry(0.1, 14, 14), skinMat);
  handL.position.y = -0.46;
  leftArmPivot.add(armL, handL);

  const rightArmPivot = new THREE.Group();
  rightArmPivot.position.set(0.44, 1.02, 0);
  const armR = new THREE.Mesh(new RoundedBoxGeometry(0.2, 0.5, 0.2, 3, 0.06), cobaltMat);
  armR.position.y = -0.2;
  armR.castShadow = true;
  const handR = new THREE.Mesh(new THREE.SphereGeometry(0.1, 14, 14), skinMat);
  handR.position.y = -0.46;
  rightArmPivot.add(armR, handR);

  const headGroup = new THREE.Group();
  headGroup.position.set(0, 1.44, 0);
  const headMesh = new THREE.Mesh(new RoundedBoxGeometry(0.8, 0.72, 0.72, 5, 0.16), skinMat);
  headMesh.castShadow = true;
  const hairTop = new THREE.Mesh(new RoundedBoxGeometry(0.84, 0.26, 0.76, 4, 0.1), cobaltDarkMat);
  hairTop.position.set(0, 0.26, -0.02);
  const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.06, 14, 14), eyeMat);
  eyeL.scale.set(0.9, 1.25, 0.7);
  eyeL.position.set(-0.17, 0.02, 0.35);
  const eyeR = new THREE.Mesh(new THREE.SphereGeometry(0.06, 14, 14), eyeMat);
  eyeR.scale.set(0.9, 1.25, 0.7);
  eyeR.position.set(0.17, 0.02, 0.35);
  const cheekL = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 10), blushMat);
  cheekL.scale.set(1.2, 0.7, 0.4);
  cheekL.position.set(-0.25, -0.08, 0.34);
  const cheekR = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 10), blushMat);
  cheekR.scale.set(1.2, 0.7, 0.4);
  cheekR.position.set(0.25, -0.08, 0.34);
  const smileMesh = new THREE.Mesh(new THREE.TorusGeometry(0.08, 0.018, 8, 16, Math.PI), eyeMat);
  smileMesh.rotation.z = Math.PI;
  smileMesh.position.set(0, -0.1, 0.36);

  const partyHat = new THREE.Group();
  partyHat.position.set(0.1, 0.52, 0.03);
  partyHat.rotation.z = -0.18;
  const hatCone = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.48, 20), cobaltMat);
  const hatRim = new THREE.Mesh(new THREE.TorusGeometry(0.21, 0.032, 10, 20), amberMat);
  hatRim.rotation.x = Math.PI / 2;
  hatRim.position.y = -0.22;
  const hatPom = new THREE.Mesh(new THREE.SphereGeometry(0.068, 12, 12), amberMat);
  hatPom.position.y = 0.26;
  partyHat.add(hatCone, hatRim, hatPom);

  headGroup.add(headMesh, hairTop, eyeL, eyeR, cheekL, cheekR, smileMesh, partyHat);
  playerVisual.add(
    leftLegPivot,
    rightLegPivot,
    torsoMesh,
    pocketMesh,
    starBadge,
    leftArmPivot,
    rightArmPivot,
    headGroup
  );
  scene.add(playerRoot);

  // Confetti & Smoke Pools
  const confettiGeo = new THREE.PlaneGeometry(0.11, 0.17);
  const confettiMats = ['#1d4ed8', '#60a5fa', '#f59e0b', '#ffffff'].map(
    (c) => new THREE.MeshBasicMaterial({ color: c, side: THREE.DoubleSide })
  );
  const confettiPieces: ConfettiPiece[] = [];
  const smokePuffs: SmokePuff[] = [];

  const spawnConfetti = (origin: THREE.Vector3, count = 60) => {
    for (let i = 0; i < count; i++) {
      const mesh = new THREE.Mesh(confettiGeo, confettiMats[i % confettiMats.length]);
      mesh.position.copy(origin);
      scene.add(mesh);
      const angle = Math.random() * Math.PI * 2;
      const speed = 1.6 + Math.random() * 3.8;
      confettiPieces.push({
        mesh,
        velocity: new THREE.Vector3(
          Math.cos(angle) * speed,
          3.5 + Math.random() * 4.2,
          Math.sin(angle) * speed
        ),
        spin: new THREE.Vector3(
          (Math.random() - 0.5) * 11,
          (Math.random() - 0.5) * 11,
          (Math.random() - 0.5) * 11
        ),
        life: 0,
        maxLife: 2.3 + Math.random() * 1.1,
      });
    }
  };

  const spawnSmoke = (origin: THREE.Vector3) => {
    for (let i = 0; i < 10; i++) {
      const puff = new THREE.Mesh(
        new THREE.SphereGeometry(0.06 + Math.random() * 0.04, 10, 10),
        new THREE.MeshBasicMaterial({ color: '#cbd5e1', transparent: true, opacity: 0.78 })
      );
      puff.position.copy(origin);
      scene.add(puff);
      smokePuffs.push({
        mesh: puff,
        velocity: new THREE.Vector3((Math.random() - 0.5) * 0.3, 0.75 + Math.random() * 0.4, 0),
        life: 0,
        maxLife: 1.25,
      });
    }
  };

  // Player Physics & Input State
  const playerPos = new THREE.Vector3(0, 0, 5.8);
  let velocityY = 0;
  let isGrounded = true;
  let playerYaw = Math.PI; // Facing north (-Z) toward the cake & monument
  let walkCycle = 0;
  let celebrationTimer = 0;
  let camYawOffset = 0;

  let giftOpened = false;
  let guideTalked = false;
  let candleBlown = false;
  let starsCollected = 0;
  let nearbyStation: StationId | null = null;
  let motionPaused = initialMotionPaused;

  const keysPressed = new Set<string>();
  let virtualInput = { x: 0, z: 0 };

  const getGroundHeight = (x: number, z: number, currentY: number): number => {
    let ground = 0;
    for (const p of platforms) {
      if (x >= p.minX && x <= p.maxX && z >= p.minZ && z <= p.maxZ) {
        if (currentY >= p.topY - 0.42 && p.topY > ground) {
          ground = p.topY;
        }
      }
    }
    return ground;
  };

  const buildProgressState = (): GameProgressState => ({
    starsCollected,
    totalStars: stars.length,
    giftOpened,
    guideTalked,
    candleBlown,
    nearbyStation,
    completed: candleBlown && giftOpened && starsCollected === stars.length,
    playerPos: {
      x: Number(playerPos.x.toFixed(2)),
      y: Number(playerPos.y.toFixed(2)),
      z: Number(playerPos.z.toFixed(2)),
    },
  });

  const emitProgress = () => {
    callbacks.onProgressChange(buildProgressState());
  };

  const triggerJump = () => {
    if (isGrounded) {
      velocityY = JUMP_VELOCITY;
      isGrounded = false;
      callbacks.onJump();
    }
  };

  const triggerInteract = () => {
    if (!nearbyStation) return;

    if (nearbyStation === 'gift') {
      if (!giftOpened) {
        giftOpened = true;
        spawnConfetti(giftPos.clone().add(new THREE.Vector3(0, 0.9, 0)), 55);
      }
      celebrationTimer = 1.4;
      emitProgress();
      callbacks.onStationTriggered('gift');
    } else if (nearbyStation === 'guide') {
      guideTalked = true;
      celebrationTimer = 1.1;
      emitProgress();
      callbacks.onStationTriggered('guide');
    } else if (nearbyStation === 'cake') {
      if (!candleBlown) {
        candleBlown = true;
        spawnSmoke(cakePos.clone().add(new THREE.Vector3(0, 1.72, 0)));
        spawnConfetti(cakePos.clone().add(new THREE.Vector3(0, 1.8, 0)), 90);
      } else {
        spawnConfetti(cakePos.clone().add(new THREE.Vector3(0, 1.8, 0)), 50);
      }
      celebrationTimer = 2.0;
      emitProgress();
      callbacks.onStationTriggered('cake');
    }
  };

  // Keyboard Listeners (ignored while typing inside input/textarea)
  const handleKeyDown = (e: KeyboardEvent) => {
    const tag = (e.target as HTMLElement | null)?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || document.querySelector('[role="dialog"]')) {
      return;
    }

    const code = e.code;
    if (
      ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(
        code
      )
    ) {
      if (code.startsWith('Arrow')) e.preventDefault();
      keysPressed.add(code);
    } else if (code === 'Space') {
      e.preventDefault();
      triggerJump();
    } else if (code === 'KeyE' || code === 'Enter') {
      if (nearbyStation) {
        e.preventDefault();
        triggerInteract();
      }
    }
  };

  const handleKeyUp = (e: KeyboardEvent) => {
    keysPressed.delete(e.code);
  };

  // Drag on canvas rotates camera yaw around player
  let isDraggingCam = false;
  let lastPointerX = 0;

  const handlePointerDown = (e: PointerEvent) => {
    isDraggingCam = true;
    lastPointerX = e.clientX;
    renderer.domElement.style.cursor = 'grabbing';
  };

  const handlePointerMove = (e: PointerEvent) => {
    if (!isDraggingCam) return;
    const dx = e.clientX - lastPointerX;
    lastPointerX = e.clientX;
    camYawOffset -= dx * 0.0075;
  };

  const handlePointerUp = () => {
    isDraggingCam = false;
    renderer.domElement.style.cursor = 'grab';
  };

  window.addEventListener('keydown', handleKeyDown);
  window.addEventListener('keyup', handleKeyUp);
  renderer.domElement.style.cursor = 'grab';
  renderer.domElement.addEventListener('pointerdown', handlePointerDown);
  window.addEventListener('pointermove', handlePointerMove);
  window.addEventListener('pointerup', handlePointerUp);

  const resizeObserver = new ResizeObserver(() => {
    const w = Math.max(container.clientWidth, 260);
    const h = Math.max(container.clientHeight, 260);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
  });
  resizeObserver.observe(container);

  // Main Game Loop
  let animFrameId = 0;
  let elapsed = 0;
  let prevTime = performance.now();
  let giftLidAngle = 0;

  const animate = (now: number) => {
    animFrameId = window.requestAnimationFrame(animate);
    const dt = Math.min((now - prevTime) / 1000, 0.05);
    prevTime = now;

    if (!motionPaused) {
      elapsed += dt;
    }

    // Gather movement input relative to camera yaw
    let inputX = virtualInput.x;
    let inputZ = virtualInput.z;
    if (keysPressed.has('KeyA') || keysPressed.has('ArrowLeft')) inputX -= 1;
    if (keysPressed.has('KeyD') || keysPressed.has('ArrowRight')) inputX += 1;
    if (keysPressed.has('KeyW') || keysPressed.has('ArrowUp')) inputZ -= 1;
    if (keysPressed.has('KeyS') || keysPressed.has('ArrowDown')) inputZ += 1;

    const inputLen = Math.hypot(inputX, inputZ);
    const isMoving = inputLen > 0.05;

    if (isMoving) {
      const nx = inputX / Math.max(1, inputLen);
      const nz = inputZ / Math.max(1, inputLen);

      // Rotate movement by camera yaw offset
      const sinY = Math.sin(camYawOffset);
      const cosY = Math.cos(camYawOffset);
      const worldMoveX = nx * cosY + nz * sinY;
      const worldMoveZ = -nx * sinY + nz * cosY;

      const candidateX = playerPos.x + worldMoveX * MOVE_SPEED * dt;
      const candidateZ = playerPos.z + worldMoveZ * MOVE_SPEED * dt;

      // Clamp to island circle
      const distFromCenter = Math.hypot(candidateX, candidateZ);
      if (distFromCenter <= ISLAND_RADIUS - 0.6) {
        playerPos.x = candidateX;
        playerPos.z = candidateZ;
      } else {
        const scale = (ISLAND_RADIUS - 0.6) / distFromCenter;
        playerPos.x = candidateX * scale;
        playerPos.z = candidateZ * scale;
      }

      // Smoothly turn character toward movement direction
      const targetYaw = Math.atan2(worldMoveX, worldMoveZ);
      let diff = targetYaw - playerYaw;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      playerYaw += diff * Math.min(1, dt * 12);

      walkCycle += dt * 11;
    }

    // Vertical physics & platform collision
    velocityY += GRAVITY * dt;
    playerPos.y += velocityY * dt;

    const groundY = getGroundHeight(playerPos.x, playerPos.z, playerPos.y);
    if (playerPos.y <= groundY) {
      playerPos.y = groundY;
      velocityY = 0;
      isGrounded = true;
    } else {
      isGrounded = false;
    }

    // Bounce pad collision
    for (const pad of bouncePads) {
      const d = Math.hypot(playerPos.x - pad.x, playerPos.z - pad.z);
      if (d < pad.radius && Math.abs(playerPos.y - pad.baseY) < 0.45 && velocityY <= 0.5) {
        velocityY = BOUNCE_VELOCITY;
        isGrounded = false;
        pad.mesh.scale.set(1.18, 0.72, 1.18);
        callbacks.onBounce();
      }
      pad.mesh.scale.lerp(new THREE.Vector3(1, 1, 1), 0.15);
    }

    // Update character transform & animations
    playerRoot.position.copy(playerPos);
    playerRoot.rotation.y = playerYaw;

    if (celebrationTimer > 0) {
      celebrationTimer = Math.max(0, celebrationTimer - dt);
      const wave = Math.sin(celebrationTimer * 14);
      playerVisual.position.y = Math.abs(wave) * 0.22;
      rightArmPivot.rotation.z = -2.4 + wave * 0.35;
      leftArmPivot.rotation.z = 2.4 - wave * 0.35;
      leftLegPivot.rotation.x = 0;
      rightLegPivot.rotation.x = 0;
    } else if (isMoving) {
      const swing = Math.sin(walkCycle) * 0.72;
      leftLegPivot.rotation.x = swing;
      rightLegPivot.rotation.x = -swing;
      leftArmPivot.rotation.x = -swing * 0.85;
      rightArmPivot.rotation.x = swing * 0.85;
      leftArmPivot.rotation.z = 0.14;
      rightArmPivot.rotation.z = -0.14;
      playerVisual.position.y = Math.abs(Math.cos(walkCycle)) * 0.08;
    } else {
      leftLegPivot.rotation.x *= 0.8;
      rightLegPivot.rotation.x *= 0.8;
      leftArmPivot.rotation.x *= 0.8;
      rightArmPivot.rotation.x *= 0.8;
      leftArmPivot.rotation.z = 0.14;
      rightArmPivot.rotation.z = -0.14;
      playerVisual.position.y = motionPaused ? 0 : Math.sin(elapsed * 2.4) * 0.03;
    }

    // Star collection & rotation
    for (const star of stars) {
      if (star.collected) continue;
      if (!motionPaused) {
        star.mesh.rotation.y += dt * 2.2;
        star.mesh.position.y = star.position.y + Math.sin(elapsed * 2.6 + star.id) * 0.12;
      }
      const dist = playerPos.distanceTo(
        new THREE.Vector3(star.position.x, Math.max(0, star.position.y - 0.85), star.position.z)
      );
      if (dist < 1.25 && Math.abs(playerPos.y + 0.85 - star.position.y) < 1.35) {
        star.collected = true;
        star.mesh.visible = false;
        starsCollected += 1;
        spawnConfetti(star.position.clone(), 28);
        emitProgress();
        callbacks.onStarCollected(starsCollected, stars.length);
      }
    }

    // Station proximity detection
    let closestStation: StationId | null = null;
    if (playerPos.distanceTo(giftPos) < 2.2) {
      closestStation = 'gift';
    } else if (playerPos.distanceTo(guidePos) < 2.1) {
      closestStation = 'guide';
    } else if (playerPos.distanceTo(cakePos) < 2.45) {
      closestStation = 'cake';
    }

    if (closestStation !== nearbyStation) {
      nearbyStation = closestStation;
      emitProgress();
    }

    // Animate NPC Guide, Gift Lid, Candle, Balloons
    if (!motionPaused) {
      guideGroup.position.y = Math.sin(elapsed * 2.4) * 0.06;
      guideMarker.rotation.y += dt * 2.0;
      guideMarker.position.y = 2.05 + Math.sin(elapsed * 3.2) * 0.08;
    }

    const targetLid = giftOpened ? -1.85 : 0;
    giftLidAngle += (targetLid - giftLidAngle) * 0.14;
    giftLidPivot.rotation.x = giftLidAngle;
    giftCore.visible = giftOpened;
    if (giftOpened && !motionPaused) {
      giftCore.rotation.y += dt * 2;
    }

    if (!candleBlown) {
      flameMesh.visible = true;
      flameCore.visible = true;
      const flicker = motionPaused ? 1 : 0.92 + Math.sin(elapsed * 14) * 0.1;
      flameMesh.scale.set(flicker, 0.95 + (flicker - 1) * 1.3, flicker);
      candleLight.intensity = 1.55 * flicker;
    } else {
      flameMesh.visible = false;
      flameCore.visible = false;
      candleLight.intensity = 0;
    }

    balloons.forEach((b) => {
      b.mesh.position.y = motionPaused
        ? b.baseY
        : b.baseY + Math.sin(elapsed * 1.4 + b.phase) * 0.14;
    });

    // Update confetti & smoke
    for (let i = confettiPieces.length - 1; i >= 0; i--) {
      const p = confettiPieces[i];
      p.life += dt;
      if (p.life >= p.maxLife || p.mesh.position.y < -0.2) {
        scene.remove(p.mesh);
        confettiPieces.splice(i, 1);
        continue;
      }
      p.velocity.y -= 6.2 * dt;
      p.mesh.position.addScaledVector(p.velocity, dt);
      p.mesh.rotation.x += p.spin.x * dt;
      p.mesh.rotation.y += p.spin.y * dt;
      p.mesh.rotation.z += p.spin.z * dt;
    }

    for (let i = smokePuffs.length - 1; i >= 0; i--) {
      const s = smokePuffs[i];
      s.life += dt;
      if (s.life >= s.maxLife) {
        scene.remove(s.mesh);
        (s.mesh.material as THREE.Material).dispose();
        s.mesh.geometry.dispose();
        smokePuffs.splice(i, 1);
        continue;
      }
      s.mesh.position.addScaledVector(s.velocity, dt);
      s.mesh.scale.addScalar(dt * 0.9);
      (s.mesh.material as THREE.MeshBasicMaterial).opacity = 0.72 * (1 - s.life / s.maxLife);
    }

    // Smooth third-person follow camera
    const camDistance = 7.4;
    const camHeight = 4.2;
    const desiredCamPos = new THREE.Vector3(
      playerPos.x + Math.sin(camYawOffset) * camDistance,
      playerPos.y + camHeight,
      playerPos.z + Math.cos(camYawOffset) * camDistance
    );
    camera.position.lerp(desiredCamPos, 0.12);
    camera.lookAt(playerPos.x, playerPos.y + 1.15, playerPos.z);

    renderer.render(scene, camera);
  };

  emitProgress();
  animFrameId = window.requestAnimationFrame(animate);

  return {
    setVirtualInput: (x: number, z: number) => {
      virtualInput = { x, z };
    },
    triggerJump,
    triggerInteract,
    resetGame: () => {
      playerPos.set(0, 0, 5.8);
      velocityY = 0;
      playerYaw = Math.PI;
      camYawOffset = 0;
      giftOpened = false;
      guideTalked = false;
      candleBlown = false;
      starsCollected = 0;
      nearbyStation = null;
      stars.forEach((s) => {
        s.collected = false;
        s.mesh.visible = true;
      });
      emitProgress();
    },
    resetCamera: () => {
      camYawOffset = 0;
    },
    setMotionPaused: (paused: boolean) => {
      motionPaused = paused;
    },
    updateSignText: (headline: string, recipient: string) => {
      drawMonumentTexture(signCanvas, headline, recipient);
      signTexture.needsUpdate = true;
    },
    getState: buildProgressState,
    dispose: () => {
      window.cancelAnimationFrame(animFrameId);
      resizeObserver.disconnect();
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      renderer.domElement.removeEventListener('pointerdown', handlePointerDown);
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
      signTexture.dispose();
      confettiGeo.dispose();
      confettiMats.forEach((m) => m.dispose());
      scene.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
          obj.geometry.dispose();
          if (Array.isArray(obj.material)) {
            obj.material.forEach((m) => m.dispose());
          } else {
            obj.material.dispose();
          }
        }
      });
      renderer.dispose();
      if (renderer.domElement.parentElement === container) {
        container.removeChild(renderer.domElement);
      }
    },
  };
}
