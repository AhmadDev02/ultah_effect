import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

export type InteractiveTarget = 'character' | 'cake' | 'gift' | 'plaque';

export interface SceneCallbacks {
  onInteract: (target: InteractiveTarget) => void;
  onHoverTarget: (target: InteractiveTarget | null) => void;
}

export interface BirthdaySceneController {
  setCandleLit: (lit: boolean) => void;
  setGiftOpen: (open: boolean) => void;
  setMotionPaused: (paused: boolean) => void;
  triggerWave: () => void;
  triggerConfetti: (origin?: THREE.Vector3) => void;
  resetCamera: () => void;
  updateSignText: (headline: string, recipient: string) => void;
  dispose: () => void;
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

const DEFAULT_CAM_POS = new THREE.Vector3(0.08, 2.42, 5.8);
const DEFAULT_TARGET = new THREE.Vector3(0.05, 1.08, 0);

function drawSignTexture(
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

  // Outer cobalt border
  ctx.strokeStyle = '#1d4ed8';
  ctx.lineWidth = 18;
  ctx.strokeRect(18, 18, w - 36, h - 36);

  // Warm amber corner ribbon accent
  ctx.fillStyle = '#f59e0b';
  ctx.fillRect(18, 18, w - 36, 36);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  const safeHeadline = headline.trim() || 'Thanks';
  const sub = recipient.trim() ? `Untuk ${recipient.trim()}` : 'Happy Birthday';

  ctx.fillStyle = '#1e40af';
  ctx.font = '700 44px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText(sub, w / 2, h * 0.34, w - 100);

  ctx.fillStyle = '#0e1f38';
  ctx.font = '700 108px "Fredoka", "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText(safeHeadline, w / 2, h * 0.66, w - 90);
}

function tagInteractiveGroup(group: THREE.Object3D, target: InteractiveTarget): void {
  group.userData.interactiveTarget = target;
  group.traverse((child) => {
    child.userData.interactiveTarget = target;
  });
}

export function mountBirthdayScene(
  container: HTMLElement,
  initialHeadline: string,
  initialRecipient: string,
  initialMotionPaused: boolean,
  callbacks: SceneCallbacks
): BirthdaySceneController {
  const width = Math.max(container.clientWidth, 300);
  const height = Math.max(container.clientHeight, 280);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#ebf3fc');
  scene.fog = new THREE.Fog('#ebf3fc', 12, 24);

  const camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 50);
  camera.position.copy(DEFAULT_CAM_POS);

  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(width, height);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  container.appendChild(renderer.domElement);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.target.copy(DEFAULT_TARGET);
  controls.enableDamping = true;
  controls.dampingFactor = 0.07;
  controls.minDistance = 3.2;
  controls.maxDistance = 8.8;
  controls.minPolarAngle = Math.PI * 0.18;
  controls.maxPolarAngle = Math.PI * 0.48;
  controls.enablePan = false;
  controls.update();

  // Studio Lighting
  const hemiLight = new THREE.HemisphereLight('#ffffff', '#bfd7f5', 1.15);
  scene.add(hemiLight);

  const keyLight = new THREE.DirectionalLight('#fffaf0', 1.55);
  keyLight.position.set(4.5, 7.2, 5.2);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(1024, 1024);
  keyLight.shadow.camera.near = 1;
  keyLight.shadow.camera.far = 18;
  keyLight.shadow.camera.left = -4;
  keyLight.shadow.camera.right = 4;
  keyLight.shadow.camera.top = 4;
  keyLight.shadow.camera.bottom = -4;
  keyLight.shadow.bias = -0.0006;
  scene.add(keyLight);

  const rimLight = new THREE.DirectionalLight('#93c5fd', 0.65);
  rimLight.position.set(-4.5, 3.8, -4.0);
  scene.add(rimLight);

  // Materials
  const cobaltMat = new THREE.MeshStandardMaterial({ color: '#1d4ed8', roughness: 0.35, metalness: 0.05 });
  const cobaltDarkMat = new THREE.MeshStandardMaterial({ color: '#1e3a8a', roughness: 0.45 });
  const skyMat = new THREE.MeshStandardMaterial({ color: '#60a5fa', roughness: 0.35 });
  const softSkyMat = new THREE.MeshStandardMaterial({ color: '#dce9fa', roughness: 0.7 });
  const whiteMat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.45 });
  const amberMat = new THREE.MeshStandardMaterial({ color: '#f59e0b', roughness: 0.28, metalness: 0.1 });
  const skinMat = new THREE.MeshStandardMaterial({ color: '#fde2cc', roughness: 0.62 });
  const eyeMat = new THREE.MeshStandardMaterial({ color: '#0e1f38', roughness: 0.18 });
  const blushMat = new THREE.MeshStandardMaterial({ color: '#f8a5a5', roughness: 0.7 });
  const navyPantsMat = new THREE.MeshStandardMaterial({ color: '#1e3a5f', roughness: 0.55 });

  // Diorama Platform
  const stageGroup = new THREE.Group();
  const basePlate = new THREE.Mesh(new THREE.CylinderGeometry(3.15, 3.3, 0.28, 48), softSkyMat);
  basePlate.position.y = -0.14;
  basePlate.receiveShadow = true;
  stageGroup.add(basePlate);

  const baseRim = new THREE.Mesh(new THREE.TorusGeometry(3.16, 0.07, 16, 64), cobaltMat);
  baseRim.rotation.x = Math.PI / 2;
  baseRim.position.y = 0;
  stageGroup.add(baseRim);

  // Subtle backdrop step arch
  const backdropArc = new THREE.Mesh(
    new THREE.CylinderGeometry(3.05, 3.05, 0.14, 48, 1, false, Math.PI * 0.72, Math.PI * 0.56),
    skyMat
  );
  backdropArc.position.y = 0.04;
  backdropArc.receiveShadow = true;
  stageGroup.add(backdropArc);
  scene.add(stageGroup);

  // 3D Sign Plaque ("Thanks")
  const signCanvas = document.createElement('canvas');
  signCanvas.width = 768;
  signCanvas.height = 384;
  drawSignTexture(signCanvas, initialHeadline, initialRecipient);
  const signTexture = new THREE.CanvasTexture(signCanvas);
  signTexture.colorSpace = THREE.SRGBColorSpace;
  signTexture.anisotropy = 4;

  const plaqueGroup = new THREE.Group();
  plaqueGroup.position.set(0.62, 0, -1.62);

  const plaquePillar = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.11, 1.68, 16), cobaltMat);
  plaquePillar.position.y = 0.84;
  plaquePillar.castShadow = true;
  plaqueGroup.add(plaquePillar);

  const plaqueBoard = new THREE.Mesh(new RoundedBoxGeometry(2.28, 1.14, 0.14, 4, 0.05), cobaltDarkMat);
  plaqueBoard.position.y = 2.08;
  plaqueBoard.castShadow = true;
  plaqueGroup.add(plaqueBoard);

  const plaqueFaceMat = new THREE.MeshStandardMaterial({ map: signTexture, roughness: 0.42 });
  const plaqueFace = new THREE.Mesh(new THREE.PlaneGeometry(2.12, 1.0), plaqueFaceMat);
  plaqueFace.position.set(0, 2.08, 0.075);
  plaqueGroup.add(plaqueFace);

  tagInteractiveGroup(plaqueGroup, 'plaque');
  scene.add(plaqueGroup);

  // 3D Chibi Toy Character (Center-Left)
  const characterRoot = new THREE.Group();
  characterRoot.position.set(-0.42, 0, 0.18);
  characterRoot.rotation.y = 0.18;

  const characterBodyPivot = new THREE.Group();
  characterRoot.add(characterBodyPivot);

  // Legs + Sneakers
  const leftLegPivot = new THREE.Group();
  leftLegPivot.position.set(-0.2, 0.52, 0);
  const leftLeg = new THREE.Mesh(new RoundedBoxGeometry(0.26, 0.48, 0.26, 3, 0.06), navyPantsMat);
  leftLeg.position.y = -0.22;
  leftLeg.castShadow = true;
  const leftShoe = new THREE.Mesh(new RoundedBoxGeometry(0.3, 0.16, 0.38, 3, 0.05), whiteMat);
  leftShoe.position.set(0, -0.44, 0.05);
  leftShoe.castShadow = true;
  const leftShoeSole = new THREE.Mesh(new RoundedBoxGeometry(0.31, 0.05, 0.39, 2, 0.02), cobaltMat);
  leftShoeSole.position.set(0, -0.5, 0.05);
  leftLegPivot.add(leftLeg, leftShoe, leftShoeSole);
  characterBodyPivot.add(leftLegPivot);

  const rightLegPivot = new THREE.Group();
  rightLegPivot.position.set(0.2, 0.52, 0);
  const rightLeg = new THREE.Mesh(new RoundedBoxGeometry(0.26, 0.48, 0.26, 3, 0.06), navyPantsMat);
  rightLeg.position.y = -0.22;
  rightLeg.castShadow = true;
  const rightShoe = new THREE.Mesh(new RoundedBoxGeometry(0.3, 0.16, 0.38, 3, 0.05), whiteMat);
  rightShoe.position.set(0, -0.44, 0.05);
  rightShoe.castShadow = true;
  const rightShoeSole = new THREE.Mesh(new RoundedBoxGeometry(0.31, 0.05, 0.39, 2, 0.02), cobaltMat);
  rightShoeSole.position.set(0, -0.5, 0.05);
  rightLegPivot.add(rightLeg, rightShoe, rightShoeSole);
  characterBodyPivot.add(rightLegPivot);

  // Hoodie Torso
  const torso = new THREE.Mesh(new RoundedBoxGeometry(0.76, 0.72, 0.48, 4, 0.12), cobaltMat);
  torso.position.y = 0.88;
  torso.castShadow = true;
  characterBodyPivot.add(torso);

  const hoodiePocket = new THREE.Mesh(new RoundedBoxGeometry(0.46, 0.22, 0.08, 3, 0.04), skyMat);
  hoodiePocket.position.set(0, 0.7, 0.23);
  characterBodyPivot.add(hoodiePocket);

  const chestBadge = new THREE.Mesh(new THREE.OctahedronGeometry(0.085, 0), amberMat);
  chestBadge.position.set(0.18, 1.0, 0.24);
  chestBadge.scale.set(1, 1, 0.45);
  characterBodyPivot.add(chestBadge);

  // Arms
  const leftArmPivot = new THREE.Group();
  leftArmPivot.position.set(-0.48, 1.12, 0);
  const leftArm = new THREE.Mesh(new RoundedBoxGeometry(0.22, 0.54, 0.22, 3, 0.07), cobaltMat);
  leftArm.position.y = -0.22;
  leftArm.castShadow = true;
  const leftHand = new THREE.Mesh(new THREE.SphereGeometry(0.11, 16, 16), skinMat);
  leftHand.position.y = -0.5;
  leftArmPivot.add(leftArm, leftHand);
  leftArmPivot.rotation.z = 0.14;
  characterBodyPivot.add(leftArmPivot);

  const rightArmPivot = new THREE.Group();
  rightArmPivot.position.set(0.48, 1.12, 0);
  const rightArm = new THREE.Mesh(new RoundedBoxGeometry(0.22, 0.54, 0.22, 3, 0.07), cobaltMat);
  rightArm.position.y = -0.22;
  rightArm.castShadow = true;
  const rightHand = new THREE.Mesh(new THREE.SphereGeometry(0.11, 16, 16), skinMat);
  rightHand.position.y = -0.5;
  rightArmPivot.add(rightArm, rightHand);
  rightArmPivot.rotation.z = -0.14;
  characterBodyPivot.add(rightArmPivot);

  // Head Group
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 1.56, 0);

  const headMesh = new THREE.Mesh(new RoundedBoxGeometry(0.86, 0.76, 0.76, 5, 0.18), skinMat);
  headMesh.castShadow = true;
  headGroup.add(headMesh);

  // Navy Hair Crown + Fringe
  const hairCap = new THREE.Mesh(new RoundedBoxGeometry(0.9, 0.28, 0.8, 4, 0.12), cobaltDarkMat);
  hairCap.position.set(0, 0.28, -0.02);
  hairCap.castShadow = true;
  headGroup.add(hairCap);

  const hairBack = new THREE.Mesh(new RoundedBoxGeometry(0.88, 0.44, 0.24, 4, 0.09), cobaltDarkMat);
  hairBack.position.set(0, 0.08, -0.32);
  headGroup.add(hairBack);

  // Eyes + Catchlights
  const leftEye = new THREE.Mesh(new THREE.SphereGeometry(0.065, 16, 16), eyeMat);
  leftEye.scale.set(0.9, 1.25, 0.7);
  leftEye.position.set(-0.18, 0.03, 0.36);

  const rightEye = new THREE.Mesh(new THREE.SphereGeometry(0.065, 16, 16), eyeMat);
  rightEye.scale.set(0.9, 1.25, 0.7);
  rightEye.position.set(0.18, 0.03, 0.36);

  const leftShine = new THREE.Mesh(new THREE.SphereGeometry(0.02, 10, 10), whiteMat);
  leftShine.position.set(-0.16, 0.06, 0.405);
  const rightShine = new THREE.Mesh(new THREE.SphereGeometry(0.02, 10, 10), whiteMat);
  rightShine.position.set(0.2, 0.06, 0.405);

  // Rosy cheeks + smile
  const leftCheek = new THREE.Mesh(new THREE.SphereGeometry(0.065, 12, 12), blushMat);
  leftCheek.scale.set(1.2, 0.75, 0.4);
  leftCheek.position.set(-0.27, -0.08, 0.36);

  const rightCheek = new THREE.Mesh(new THREE.SphereGeometry(0.065, 12, 12), blushMat);
  rightCheek.scale.set(1.2, 0.75, 0.4);
  rightCheek.position.set(0.27, -0.08, 0.36);

  const smile = new THREE.Mesh(new THREE.TorusGeometry(0.085, 0.02, 10, 20, Math.PI), eyeMat);
  smile.rotation.z = Math.PI;
  smile.position.set(0, -0.1, 0.375);

  headGroup.add(leftEye, rightEye, leftShine, rightShine, leftCheek, rightCheek, smile);

  // Birthday Party Hat
  const partyHatGroup = new THREE.Group();
  partyHatGroup.position.set(0.12, 0.56, 0.04);
  partyHatGroup.rotation.z = -0.18;

  const hatCone = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.52, 24), cobaltMat);
  hatCone.castShadow = true;
  const hatBand = new THREE.Mesh(new THREE.TorusGeometry(0.23, 0.035, 12, 24), amberMat);
  hatBand.rotation.x = Math.PI / 2;
  hatBand.position.y = -0.24;
  const hatPom = new THREE.Mesh(new THREE.SphereGeometry(0.075, 14, 14), amberMat);
  hatPom.position.y = 0.28;
  partyHatGroup.add(hatCone, hatBand, hatPom);
  headGroup.add(partyHatGroup);

  characterBodyPivot.add(headGroup);
  tagInteractiveGroup(characterRoot, 'character');
  scene.add(characterRoot);

  // 3D Birthday Cake on Pedestal (Right)
  const cakeRoot = new THREE.Group();
  cakeRoot.position.set(1.25, 0, 0.35);

  const tableStand = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.55, 0.42, 32), whiteMat);
  tableStand.position.y = 0.21;
  tableStand.castShadow = true;
  tableStand.receiveShadow = true;
  cakeRoot.add(tableStand);

  const cakeTier1 = new THREE.Mesh(new THREE.CylinderGeometry(0.44, 0.46, 0.34, 32), skyMat);
  cakeTier1.position.y = 0.59;
  cakeTier1.castShadow = true;
  cakeRoot.add(cakeTier1);

  const frosting1 = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.08, 32), whiteMat);
  frosting1.position.y = 0.75;
  cakeRoot.add(frosting1);

  const cakeTier2 = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.31, 0.26, 32), cobaltMat);
  cakeTier2.position.y = 0.9;
  cakeTier2.castShadow = true;
  cakeRoot.add(cakeTier2);

  const frosting2 = new THREE.Mesh(new THREE.CylinderGeometry(0.31, 0.31, 0.06, 32), whiteMat);
  frosting2.position.y = 1.03;
  cakeRoot.add(frosting2);

  // Decorative frosting pearls
  for (let i = 0; i < 10; i++) {
    const angle = (i / 10) * Math.PI * 2;
    const pearl = new THREE.Mesh(new THREE.SphereGeometry(0.036, 10, 10), amberMat);
    pearl.position.set(Math.cos(angle) * 0.41, 0.77, Math.sin(angle) * 0.41);
    cakeRoot.add(pearl);
  }

  // Candle + Animated Flame
  const candleStick = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.28, 14), whiteMat);
  candleStick.position.y = 1.19;
  candleStick.castShadow = true;
  cakeRoot.add(candleStick);

  const flameMat = new THREE.MeshBasicMaterial({ color: '#f59e0b' });
  const flameMesh = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.16, 14), flameMat);
  flameMesh.position.y = 1.42;
  cakeRoot.add(flameMesh);

  const flameCoreMat = new THREE.MeshBasicMaterial({ color: '#fef08a' });
  const flameCore = new THREE.Mesh(new THREE.SphereGeometry(0.03, 12, 12), flameCoreMat);
  flameCore.position.y = 1.38;
  cakeRoot.add(flameCore);

  const candleLight = new THREE.PointLight('#fbbf24', 1.2, 3.8);
  candleLight.position.set(0, 1.46, 0);
  cakeRoot.add(candleLight);

  tagInteractiveGroup(cakeRoot, 'cake');
  scene.add(cakeRoot);

  // 3D Gift Box (Left)
  const giftRoot = new THREE.Group();
  giftRoot.position.set(-1.68, 0, 0.55);
  giftRoot.rotation.y = 0.35;

  const giftBase = new THREE.Mesh(new RoundedBoxGeometry(0.68, 0.56, 0.68, 3, 0.05), cobaltMat);
  giftBase.position.y = 0.28;
  giftBase.castShadow = true;
  giftRoot.add(giftBase);

  const ribbonH = new THREE.Mesh(new THREE.BoxGeometry(0.71, 0.57, 0.13), amberMat);
  ribbonH.position.y = 0.28;
  const ribbonV = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.57, 0.71), amberMat);
  ribbonV.position.y = 0.28;
  giftRoot.add(ribbonH, ribbonV);

  const giftGlowCore = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.16, 0),
    new THREE.MeshBasicMaterial({ color: '#fef08a' })
  );
  giftGlowCore.position.y = 0.45;
  giftGlowCore.visible = false;
  giftRoot.add(giftGlowCore);

  // Hinged Lid Pivot
  const giftLidPivot = new THREE.Group();
  giftLidPivot.position.set(0, 0.57, -0.34);

  const giftLid = new THREE.Mesh(new RoundedBoxGeometry(0.76, 0.14, 0.76, 3, 0.04), skyMat);
  giftLid.position.set(0, 0.05, 0.34);
  giftLid.castShadow = true;
  const lidRibbon1 = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.15, 0.14), amberMat);
  lidRibbon1.position.set(0, 0.05, 0.34);
  const lidRibbon2 = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.15, 0.78), amberMat);
  lidRibbon2.position.set(0, 0.05, 0.34);

  const bowLeft = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.028, 10, 20), amberMat);
  bowLeft.position.set(-0.08, 0.17, 0.34);
  bowLeft.rotation.y = 0.4;
  const bowRight = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.028, 10, 20), amberMat);
  bowRight.position.set(0.08, 0.17, 0.34);
  bowRight.rotation.y = -0.4;

  giftLidPivot.add(giftLid, lidRibbon1, lidRibbon2, bowLeft, bowRight);
  giftRoot.add(giftLidPivot);

  tagInteractiveGroup(giftRoot, 'gift');
  scene.add(giftRoot);

  // Floating 3D Balloons
  const balloonsGroup = new THREE.Group();
  balloonsGroup.position.set(2.12, 0, -0.78);

  const balloonSpecs = [
    { pos: new THREE.Vector3(0, 2.35, 0), mat: cobaltMat },
    { pos: new THREE.Vector3(-0.42, 2.6, -0.22), mat: skyMat },
    { pos: new THREE.Vector3(0.38, 2.15, -0.18), mat: amberMat },
  ];

  const balloonMeshes: { mesh: THREE.Group; baseY: number; phase: number }[] = [];
  const stringMat = new THREE.MeshBasicMaterial({ color: '#647d9e' });

  balloonSpecs.forEach((spec, index) => {
    const bGroup = new THREE.Group();
    bGroup.position.copy(spec.pos);

    const sphere = new THREE.Mesh(new THREE.SphereGeometry(0.28, 20, 20), spec.mat);
    sphere.scale.set(0.92, 1.15, 0.92);
    sphere.castShadow = true;
    bGroup.add(sphere);

    const knot = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.06, 10), spec.mat);
    knot.position.y = -0.33;
    bGroup.add(knot);

    const stringLine = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, spec.pos.y, 6), stringMat);
    stringLine.position.y = -spec.pos.y / 2 - 0.32;
    bGroup.add(stringLine);

    balloonsGroup.add(bGroup);
    balloonMeshes.push({ mesh: bGroup, baseY: spec.pos.y, phase: index * 1.6 });
  });
  scene.add(balloonsGroup);

  // Confetti Pool
  const confettiGeo = new THREE.PlaneGeometry(0.09, 0.14);
  const confettiPalette = ['#1d4ed8', '#60a5fa', '#f59e0b', '#ffffff'];
  const confettiMats = confettiPalette.map(
    (c) => new THREE.MeshBasicMaterial({ color: c, side: THREE.DoubleSide })
  );
  const confettiPieces: ConfettiPiece[] = [];
  const smokePuffs: SmokePuff[] = [];

  const spawnConfetti = (origin: THREE.Vector3) => {
    for (let i = 0; i < 65; i++) {
      const mat = confettiMats[i % confettiMats.length];
      const mesh = new THREE.Mesh(confettiGeo, mat);
      mesh.position.copy(origin);
      scene.add(mesh);

      const angle = Math.random() * Math.PI * 2;
      const speed = 1.2 + Math.random() * 2.8;
      confettiPieces.push({
        mesh,
        velocity: new THREE.Vector3(
          Math.cos(angle) * speed,
          2.8 + Math.random() * 3.1,
          Math.sin(angle) * speed
        ),
        spin: new THREE.Vector3(
          (Math.random() - 0.5) * 10,
          (Math.random() - 0.5) * 10,
          (Math.random() - 0.5) * 10
        ),
        life: 0,
        maxLife: 2.2 + Math.random() * 1.1,
      });
    }
  };

  const spawnSmoke = (origin: THREE.Vector3) => {
    for (let i = 0; i < 8; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: '#cbd5e1',
        transparent: true,
        opacity: 0.75,
      });
      const puff = new THREE.Mesh(new THREE.SphereGeometry(0.045 + Math.random() * 0.03, 10, 10), mat);
      puff.position.copy(origin).add(
        new THREE.Vector3((Math.random() - 0.5) * 0.08, i * 0.03, (Math.random() - 0.5) * 0.08)
      );
      scene.add(puff);
      smokePuffs.push({
        mesh: puff,
        velocity: new THREE.Vector3((Math.random() - 0.5) * 0.22, 0.55 + Math.random() * 0.35, 0),
        life: 0,
        maxLife: 1.15,
      });
    }
  };

  // Interactive state
  let candleLit = true;
  let giftOpen = false;
  let motionPaused = initialMotionPaused;
  let waveTimer = 0;
  let blinkTimer = 2.6;
  let lidProgress = 0;
  let camResetting = false;

  // Raycasting for hover & click (distinguish click from drag)
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  let pointerDownPos = { x: 0, y: 0 };
  let lastHovered: InteractiveTarget | null = null;

  const getHitTarget = (clientX: number, clientY: number): InteractiveTarget | null => {
    const rect = renderer.domElement.getBoundingClientRect();
    pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;

    raycaster.setFromCamera(pointer, camera);
    const hits = raycaster.intersectObjects(
      [characterRoot, cakeRoot, giftRoot, plaqueGroup],
      true
    );
    if (hits.length === 0) return null;
    const hitTarget = hits[0].object.userData.interactiveTarget as InteractiveTarget | undefined;
    return hitTarget ?? null;
  };

  const handlePointerMove = (e: PointerEvent) => {
    const target = getHitTarget(e.clientX, e.clientY);
    if (target !== lastHovered) {
      lastHovered = target;
      renderer.domElement.style.cursor = target ? 'pointer' : 'grab';
      callbacks.onHoverTarget(target);
    }
  };

  const handlePointerDown = (e: PointerEvent) => {
    pointerDownPos = { x: e.clientX, y: e.clientY };
    camResetting = false;
    if (!lastHovered) {
      renderer.domElement.style.cursor = 'grabbing';
    }
  };

  const handlePointerUp = (e: PointerEvent) => {
    const dist = Math.hypot(e.clientX - pointerDownPos.x, e.clientY - pointerDownPos.y);
    renderer.domElement.style.cursor = lastHovered ? 'pointer' : 'grab';
    if (dist < 6) {
      const target = getHitTarget(e.clientX, e.clientY);
      if (target) {
        callbacks.onInteract(target);
      }
    }
  };

  const handlePointerLeave = () => {
    if (lastHovered !== null) {
      lastHovered = null;
      callbacks.onHoverTarget(null);
    }
    renderer.domElement.style.cursor = 'grab';
  };

  renderer.domElement.style.cursor = 'grab';
  renderer.domElement.addEventListener('pointermove', handlePointerMove);
  renderer.domElement.addEventListener('pointerdown', handlePointerDown);
  renderer.domElement.addEventListener('pointerup', handlePointerUp);
  renderer.domElement.addEventListener('pointerleave', handlePointerLeave);

  // Responsive ResizeObserver
  const resizeObserver = new ResizeObserver(() => {
    const w = Math.max(container.clientWidth, 260);
    const h = Math.max(container.clientHeight, 240);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
  });
  resizeObserver.observe(container);

  // Animation loop
  let animFrameId = 0;
  let elapsed = 0;
  let prevTime = performance.now();

  const animate = (now: number) => {
    animFrameId = window.requestAnimationFrame(animate);
    const dt = Math.min((now - prevTime) / 1000, 0.05);
    prevTime = now;

    if (!motionPaused) {
      elapsed += dt;
    }

    // Smooth camera reset
    if (camResetting) {
      camera.position.lerp(DEFAULT_CAM_POS, 0.1);
      controls.target.lerp(DEFAULT_TARGET, 0.1);
      if (camera.position.distanceTo(DEFAULT_CAM_POS) < 0.02) {
        camera.position.copy(DEFAULT_CAM_POS);
        controls.target.copy(DEFAULT_TARGET);
        camResetting = false;
      }
    }
    controls.update();

    // Character idle + wave animation
    if (waveTimer > 0) {
      waveTimer = Math.max(0, waveTimer - dt);
      const progress = 1 - waveTimer / 1.5;
      const hop = Math.abs(Math.sin(progress * Math.PI * 2)) * 0.22;
      characterBodyPivot.position.y = hop;
      rightArmPivot.rotation.z = -2.35 + Math.sin(progress * Math.PI * 6) * 0.38;
      leftArmPivot.rotation.z = 0.45;
      headGroup.rotation.z = Math.sin(progress * Math.PI * 4) * 0.08;
    } else if (!motionPaused) {
      characterBodyPivot.position.y = Math.sin(elapsed * 2.2) * 0.035;
      rightArmPivot.rotation.z = -0.14 + Math.sin(elapsed * 2.2) * 0.05;
      leftArmPivot.rotation.z = 0.14 - Math.sin(elapsed * 2.2) * 0.05;
      headGroup.rotation.z = Math.sin(elapsed * 1.1) * 0.04;
      headGroup.rotation.y = Math.sin(elapsed * 0.7) * 0.08;
    } else {
      characterBodyPivot.position.y = 0;
      rightArmPivot.rotation.z = -0.14;
      leftArmPivot.rotation.z = 0.14;
      headGroup.rotation.z = 0;
      headGroup.rotation.y = 0;
    }

    // Eye blink
    if (!motionPaused) {
      blinkTimer -= dt;
      if (blinkTimer <= 0) {
        blinkTimer = 2.8 + Math.random() * 2.2;
      }
      const isBlinking = blinkTimer < 0.12;
      const eyeScaleY = isBlinking ? 0.15 : 1.25;
      leftEye.scale.y = eyeScaleY;
      rightEye.scale.y = eyeScaleY;
      leftShine.visible = !isBlinking;
      rightShine.visible = !isBlinking;
    } else {
      leftEye.scale.y = 1.25;
      rightEye.scale.y = 1.25;
      leftShine.visible = true;
      rightShine.visible = true;
    }

    // Candle flicker
    if (candleLit) {
      flameMesh.visible = true;
      flameCore.visible = true;
      const flicker = motionPaused ? 1 : 0.92 + Math.sin(elapsed * 14) * 0.1 + Math.cos(elapsed * 9) * 0.06;
      flameMesh.scale.set(flicker, 0.95 + (flicker - 1) * 1.4, flicker);
      candleLight.intensity = 1.25 * flicker;
    } else {
      flameMesh.visible = false;
      flameCore.visible = false;
      candleLight.intensity = 0;
    }

    // Gift lid opening interpolation
    const targetLid = giftOpen ? 1 : 0;
    lidProgress += (targetLid - lidProgress) * 0.14;
    giftLidPivot.rotation.x = -lidProgress * 1.85;
    giftGlowCore.visible = lidProgress > 0.25;
    if (giftGlowCore.visible && !motionPaused) {
      giftGlowCore.rotation.y += dt * 1.6;
      giftGlowCore.position.y = 0.56 + Math.sin(elapsed * 3) * 0.06;
    }

    // Balloons float
    balloonMeshes.forEach((b) => {
      if (!motionPaused) {
        b.mesh.position.y = b.baseY + Math.sin(elapsed * 1.5 + b.phase) * 0.11;
      } else {
        b.mesh.position.y = b.baseY;
      }
    });

    // Confetti update
    for (let i = confettiPieces.length - 1; i >= 0; i--) {
      const p = confettiPieces[i];
      p.life += dt;
      if (p.life >= p.maxLife || p.mesh.position.y < -0.2) {
        scene.remove(p.mesh);
        confettiPieces.splice(i, 1);
        continue;
      }
      p.velocity.y -= 5.8 * dt;
      p.velocity.x *= 0.99;
      p.velocity.z *= 0.99;
      p.mesh.position.addScaledVector(p.velocity, dt);
      p.mesh.rotation.x += p.spin.x * dt;
      p.mesh.rotation.y += p.spin.y * dt;
      p.mesh.rotation.z += p.spin.z * dt;
    }

    // Smoke puffs update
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
      s.mesh.scale.addScalar(dt * 0.85);
      (s.mesh.material as THREE.MeshBasicMaterial).opacity = 0.7 * (1 - s.life / s.maxLife);
    }

    renderer.render(scene, camera);
  };

  animFrameId = window.requestAnimationFrame(animate);

  return {
    setCandleLit: (lit: boolean) => {
      if (candleLit && !lit) {
        spawnSmoke(new THREE.Vector3(1.25, 1.44, 0.35));
        spawnConfetti(new THREE.Vector3(1.25, 1.45, 0.35));
      }
      candleLit = lit;
    },
    setGiftOpen: (open: boolean) => {
      if (!giftOpen && open) {
        spawnConfetti(new THREE.Vector3(-1.68, 0.72, 0.55));
      }
      giftOpen = open;
    },
    setMotionPaused: (paused: boolean) => {
      motionPaused = paused;
    },
    triggerWave: () => {
      waveTimer = 1.5;
    },
    triggerConfetti: (origin?: THREE.Vector3) => {
      spawnConfetti(origin ?? new THREE.Vector3(0, 1.4, 0.2));
    },
    resetCamera: () => {
      camResetting = true;
    },
    updateSignText: (headline: string, recipient: string) => {
      drawSignTexture(signCanvas, headline, recipient);
      signTexture.needsUpdate = true;
    },
    dispose: () => {
      window.cancelAnimationFrame(animFrameId);
      resizeObserver.disconnect();
      renderer.domElement.removeEventListener('pointermove', handlePointerMove);
      renderer.domElement.removeEventListener('pointerdown', handlePointerDown);
      renderer.domElement.removeEventListener('pointerup', handlePointerUp);
      renderer.domElement.removeEventListener('pointerleave', handlePointerLeave);
      controls.dispose();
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
