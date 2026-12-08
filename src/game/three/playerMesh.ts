import * as THREE from 'three';
import { BALL_RADIUS, PITCH_H, PITCH_W } from '../engine';
import { Ball, CelebrationType, HairStyle, Player, TeamPreset } from '../types';
import { WORLD_SCALE } from './stadium';
import { createNameplateTexture, createSoccerBallTexture } from './textures';

export interface PlayerRig {
  root: THREE.Group;
  bodyPivot: THREE.Group;
  leftLegPivot: THREE.Group;
  rightLegPivot: THREE.Group;
  leftArmPivot: THREE.Group;
  rightArmPivot: THREE.Group;
  headGroup: THREE.Group;
  activeRing: THREE.Mesh;
  activeCone: THREE.Mesh;
  nameSprite: THREE.Sprite;
  chargeBarGroup: THREE.Group;
  chargeFill: THREE.Mesh;
  stunGroup: THREE.Group;
  disposables: Array<{ dispose: () => void }>;
}

export interface BallRig {
  root: THREE.Group;
  mesh: THREE.Mesh;
  shadow: THREE.Mesh;
  trailMeshes: THREE.Mesh[];
  disposables: Array<{ dispose: () => void }>;
}

export interface SharedPlayerAssets {
  shadowGeo: THREE.PlaneGeometry;
  shadowMat: THREE.MeshBasicMaterial;
  ringGeo: THREE.RingGeometry;
  ringMat: THREE.MeshBasicMaterial;
  shortLegGeo: THREE.CylinderGeometry;
  sockGeo: THREE.CylinderGeometry;
  bootGeo: THREE.BoxGeometry;
  pelvisGeo: THREE.BoxGeometry;
  torsoGeo: THREE.CylinderGeometry;
  collarGeo: THREE.TorusGeometry;
  sleeveGeo: THREE.CylinderGeometry;
  cuffGeo: THREE.CylinderGeometry;
  forearmGeo: THREE.CylinderGeometry;
  handGeo: THREE.SphereGeometry;
  gkHandGeo: THREE.SphereGeometry;
  headGeo: THREE.SphereGeometry;
  earGeo: THREE.SphereGeometry;
  eyeWhiteGeo: THREE.SphereGeometry;
  pupilGeo: THREE.SphereGeometry;
  browGeo: THREE.BoxGeometry;
  noseGeo: THREE.SphereGeometry;
  starGeo: THREE.OctahedronGeometry;
  starMat: THREE.MeshBasicMaterial;
  coneGeo: THREE.ConeGeometry;
  coneMat: THREE.MeshBasicMaterial;
  barBgGeo: THREE.PlaneGeometry;
  barBgMat: THREE.MeshBasicMaterial;
  barFillGeo: THREE.PlaneGeometry;
  curlyPuffGeo: THREE.SphereGeometry;
  spikeGeo: THREE.ConeGeometry;
  spikyBaseCapGeo: THREE.SphereGeometry;
  mohawkRidgeGeo: THREE.BoxGeometry;
  fadeTopGeo: THREE.CylinderGeometry;
  shortCapGeo: THREE.SphereGeometry;
  bootMat: THREE.MeshLambertMaterial;
  whiteMat: THREE.MeshLambertMaterial;
  darkMat: THREE.MeshLambertMaterial;
  disposables: Array<{ dispose: () => void }>;
}

export function createSharedPlayerAssets(shadowTex: THREE.Texture, lite: boolean): SharedPlayerAssets {
  const seg = lite ? 6 : 8;
  const sphereSegW = lite ? 8 : 11;
  const sphereSegH = lite ? 6 : 9;

  const shadowGeo = new THREE.PlaneGeometry(1.75, 1.75);
  const shadowMat = new THREE.MeshBasicMaterial({
    map: shadowTex,
    transparent: true,
    opacity: 0.72,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });

  const ringGeo = new THREE.RingGeometry(0.76, 0.98, lite ? 14 : 20);
  const ringMat = new THREE.MeshBasicMaterial({
    color: '#FACC15',
    side: THREE.DoubleSide,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });

  const shortLegGeo = new THREE.CylinderGeometry(0.16, 0.14, 0.26, seg);
  const sockGeo = new THREE.CylinderGeometry(0.11, 0.095, 0.36, seg);
  const bootGeo = new THREE.BoxGeometry(0.24, 0.16, 0.38);
  const pelvisGeo = new THREE.BoxGeometry(0.76, 0.28, 0.44);
  const torsoGeo = new THREE.CylinderGeometry(0.36, 0.4, 0.76, seg);
  const collarGeo = new THREE.TorusGeometry(0.21, 0.055, 5, lite ? 8 : 12);

  const sleeveGeo = new THREE.CylinderGeometry(0.13, 0.12, 0.24, seg);
  const cuffGeo = new THREE.CylinderGeometry(0.125, 0.125, 0.05, seg);
  const forearmGeo = new THREE.CylinderGeometry(0.095, 0.085, 0.34, seg);
  const handGeo = new THREE.SphereGeometry(0.11, 5, 4);
  const gkHandGeo = new THREE.SphereGeometry(0.16, 5, 4);

  const headGeo = new THREE.SphereGeometry(0.54, sphereSegW, sphereSegH);
  const earGeo = new THREE.SphereGeometry(0.11, 5, 4);
  const eyeWhiteGeo = new THREE.SphereGeometry(0.11, 5, 4);
  const pupilGeo = new THREE.SphereGeometry(0.068, 5, 4);
  const browGeo = new THREE.BoxGeometry(0.19, 0.055, 0.06);
  const noseGeo = new THREE.SphereGeometry(0.055, 5, 4);

  const starGeo = new THREE.OctahedronGeometry(0.12, 0);
  const starMat = new THREE.MeshBasicMaterial({ color: '#FACC15' });

  const coneGeo = new THREE.ConeGeometry(0.26, 0.42, 4);
  const coneMat = new THREE.MeshBasicMaterial({ color: '#FACC15' });

  const barBgGeo = new THREE.PlaneGeometry(1.5, 0.22);
  const barBgMat = new THREE.MeshBasicMaterial({ color: '#0F172A', side: THREE.DoubleSide });
  const barFillGeo = new THREE.PlaneGeometry(1.42, 0.14);

  const curlyPuffGeo = new THREE.SphereGeometry(0.24, lite ? 5 : 7, lite ? 4 : 6);
  const spikeGeo = new THREE.ConeGeometry(0.17, 0.42, 4);
  const spikyBaseCapGeo = new THREE.SphereGeometry(0.53, lite ? 8 : 11, 5, 0, Math.PI * 2, 0, Math.PI * 0.55);
  const mohawkRidgeGeo = new THREE.BoxGeometry(0.18, 0.38, 0.72);
  const fadeTopGeo = new THREE.CylinderGeometry(0.42, 0.48, 0.28, lite ? 6 : 10);
  const shortCapGeo = new THREE.SphereGeometry(0.56, lite ? 8 : 11, 6, 0, Math.PI * 2, 0, Math.PI * 0.56);

  const bootMat = new THREE.MeshLambertMaterial({ color: '#181826' });
  const whiteMat = new THREE.MeshLambertMaterial({ color: '#FFFFFF' });
  const darkMat = new THREE.MeshLambertMaterial({ color: '#181826' });

  const disposables: Array<{ dispose: () => void }> = [
    shadowGeo,
    shadowMat,
    ringGeo,
    ringMat,
    shortLegGeo,
    sockGeo,
    bootGeo,
    pelvisGeo,
    torsoGeo,
    collarGeo,
    sleeveGeo,
    cuffGeo,
    forearmGeo,
    handGeo,
    gkHandGeo,
    headGeo,
    earGeo,
    eyeWhiteGeo,
    pupilGeo,
    browGeo,
    noseGeo,
    starGeo,
    starMat,
    coneGeo,
    coneMat,
    barBgGeo,
    barBgMat,
    barFillGeo,
    curlyPuffGeo,
    spikeGeo,
    spikyBaseCapGeo,
    mohawkRidgeGeo,
    fadeTopGeo,
    shortCapGeo,
    bootMat,
    whiteMat,
    darkMat,
  ];

  return {
    shadowGeo,
    shadowMat,
    ringGeo,
    ringMat,
    shortLegGeo,
    sockGeo,
    bootGeo,
    pelvisGeo,
    torsoGeo,
    collarGeo,
    sleeveGeo,
    cuffGeo,
    forearmGeo,
    handGeo,
    gkHandGeo,
    headGeo,
    earGeo,
    eyeWhiteGeo,
    pupilGeo,
    browGeo,
    noseGeo,
    starGeo,
    starMat,
    coneGeo,
    coneMat,
    barBgGeo,
    barBgMat,
    barFillGeo,
    curlyPuffGeo,
    spikeGeo,
    spikyBaseCapGeo,
    mohawkRidgeGeo,
    fadeTopGeo,
    shortCapGeo,
    bootMat,
    whiteMat,
    darkMat,
    disposables,
  };
}

function makeLambert(opts: { color?: THREE.ColorRepresentation; map?: THREE.Texture }): THREE.MeshLambertMaterial {
  return new THREE.MeshLambertMaterial({
    color: opts.color ?? 0xffffff,
    map: opts.map,
  });
}

function createJerseyNumberTexture(num: number, bg: string, fg: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 64, 64);
  ctx.fillStyle = fg;
  ctx.font = '800 34px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(num), 32, 34);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function buildPlayerRig(
  player: Player,
  team: TeamPreset,
  assets: SharedPlayerAssets,
  enableShadows: boolean
): PlayerRig {
  const disposables: Array<{ dispose: () => void }> = [];
  const root = new THREE.Group();

  const isGK = player.role === 'GK';
  const jerseyHex = isGK ? team.gkPrimary : team.primary;
  const collarHex = isGK ? team.gkSecondary : team.secondary;

  const jerseyTex = createJerseyNumberTexture(player.number, jerseyHex, collarHex);
  const jerseyMat = makeLambert({ map: jerseyTex });
  const jerseySolidMat = makeLambert({ color: jerseyHex });
  const collarMat = makeLambert({ color: collarHex });
  const shortsMat = makeLambert({ color: team.shorts });
  const socksMat = makeLambert({ color: team.socks });
  const skinMat = makeLambert({ color: player.appearance.skin });
  const hairMat = makeLambert({ color: player.appearance.hairColor });

  disposables.push(
    jerseyTex,
    jerseyMat,
    jerseySolidMat,
    collarMat,
    shortsMat,
    socksMat,
    skinMat,
    hairMat
  );

  // Contact shadow disc
  const shadow = new THREE.Mesh(assets.shadowGeo, assets.shadowMat);
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.02;
  root.add(shadow);

  // Active player turf ring
  const activeRing = new THREE.Mesh(assets.ringGeo, assets.ringMat);
  activeRing.rotation.x = -Math.PI / 2;
  activeRing.position.y = 0.035;
  activeRing.visible = false;
  root.add(activeRing);

  const bodyPivot = new THREE.Group();
  root.add(bodyPivot);

  // --- LEGS ---
  const buildLeg = (offsetX: number) => {
    const legPivot = new THREE.Group();
    legPivot.position.set(offsetX, 0.72, 0);

    const shortLeg = new THREE.Mesh(assets.shortLegGeo, shortsMat);
    shortLeg.position.y = -0.12;
    shortLeg.castShadow = enableShadows;
    legPivot.add(shortLeg);

    const sock = new THREE.Mesh(assets.sockGeo, socksMat);
    sock.position.y = -0.4;
    sock.castShadow = enableShadows;
    legPivot.add(sock);

    const boot = new THREE.Mesh(assets.bootGeo, assets.bootMat);
    boot.position.set(0, -0.63, 0.06);
    boot.castShadow = enableShadows;
    legPivot.add(boot);

    return legPivot;
  };

  const leftLegPivot = buildLeg(-0.22);
  const rightLegPivot = buildLeg(0.22);
  bodyPivot.add(leftLegPivot, rightLegPivot);

  // --- SHORTS PELVIS ---
  const pelvis = new THREE.Mesh(assets.pelvisGeo, shortsMat);
  pelvis.position.y = 0.78;
  pelvis.castShadow = enableShadows;
  bodyPivot.add(pelvis);

  // --- TORSO JERSEY ---
  const torso = new THREE.Mesh(assets.torsoGeo, jerseyMat);
  torso.position.y = 1.24;
  torso.rotation.y = -Math.PI / 2;
  torso.castShadow = enableShadows;
  bodyPivot.add(torso);

  const collar = new THREE.Mesh(assets.collarGeo, collarMat);
  collar.rotation.x = Math.PI / 2;
  collar.position.y = 1.62;
  bodyPivot.add(collar);

  // --- ARMS ---
  const buildArm = (side: -1 | 1) => {
    const armPivot = new THREE.Group();
    armPivot.position.set(side * 0.46, 1.5, 0);

    const sleeve = new THREE.Mesh(assets.sleeveGeo, jerseySolidMat);
    sleeve.position.y = -0.08;
    sleeve.rotation.z = side * 0.18;
    sleeve.castShadow = enableShadows;
    armPivot.add(sleeve);

    const cuff = new THREE.Mesh(assets.cuffGeo, collarMat);
    cuff.position.y = -0.2;
    cuff.rotation.z = side * 0.18;
    armPivot.add(cuff);

    const forearm = new THREE.Mesh(assets.forearmGeo, skinMat);
    forearm.position.set(side * 0.04, -0.36, 0);
    forearm.castShadow = enableShadows;
    armPivot.add(forearm);

    const hand = new THREE.Mesh(isGK ? assets.gkHandGeo : assets.handGeo, isGK ? assets.whiteMat : skinMat);
    hand.position.set(side * 0.06, -0.54, 0);
    armPivot.add(hand);

    return armPivot;
  };

  const leftArmPivot = buildArm(-1);
  const rightArmPivot = buildArm(1);
  bodyPivot.add(leftArmPivot, rightArmPivot);

  // --- BIG CHIBI CARTOON HEAD ---
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 2.15, 0);
  bodyPivot.add(headGroup);

  const headMesh = new THREE.Mesh(assets.headGeo, skinMat);
  headMesh.scale.set(1.0, 1.04, 0.96);
  headMesh.castShadow = enableShadows;
  headGroup.add(headMesh);

  for (let sIdx = 0; sIdx < 2; sIdx++) {
    const side = sIdx === 0 ? -1 : 1;
    const ear = new THREE.Mesh(assets.earGeo, skinMat);
    ear.position.set(side * 0.52, -0.02, 0);
    headGroup.add(ear);

    const ew = new THREE.Mesh(assets.eyeWhiteGeo, assets.whiteMat);
    ew.scale.set(0.9, 1.15, 0.6);
    ew.position.set(side * 0.17, 0.04, 0.46);
    headGroup.add(ew);

    const pupil = new THREE.Mesh(assets.pupilGeo, assets.darkMat);
    pupil.position.set(side * 0.16, 0.03, 0.51);
    headGroup.add(pupil);

    const brow = new THREE.Mesh(assets.browGeo, hairMat);
    brow.position.set(side * 0.18, 0.2, 0.48);
    brow.rotation.z = side * -0.1;
    headGroup.add(brow);
  }

  const nose = new THREE.Mesh(assets.noseGeo, skinMat);
  nose.position.set(0, -0.06, 0.53);
  headGroup.add(nose);

  build3DHair(headGroup, player.appearance.hairStyle, hairMat, assets);

  // Stun stars (unlit, no shadows)
  const stunGroup = new THREE.Group();
  stunGroup.position.set(0, 2.95, 0);
  stunGroup.visible = false;
  for (let i = 0; i < 3; i++) {
    const a = (i * Math.PI * 2) / 3;
    const star = new THREE.Mesh(assets.starGeo, assets.starMat);
    star.position.set(Math.cos(a) * 0.45, 0, Math.sin(a) * 0.45);
    stunGroup.add(star);
  }
  root.add(stunGroup);

  // Floating Active Yellow Indicator Cone
  const activeCone = new THREE.Mesh(assets.coneGeo, assets.coneMat);
  activeCone.rotation.x = Math.PI;
  activeCone.position.set(0, 3.35, 0);
  activeCone.visible = false;
  root.add(activeCone);

  // Nameplate Sprite
  const nameTex = createNameplateTexture(player.name, false);
  const spriteMat = new THREE.SpriteMaterial({ map: nameTex, transparent: true, depthTest: false });
  const nameSprite = new THREE.Sprite(spriteMat);
  nameSprite.scale.set(2.2, 0.82, 1);
  nameSprite.position.set(0, 3.02, 0);
  nameSprite.renderOrder = 20;
  root.add(nameSprite);
  disposables.push(nameTex, spriteMat);

  // Shot Power Charge Bar
  const chargeBarGroup = new THREE.Group();
  chargeBarGroup.position.set(0, 3.72, 0);
  chargeBarGroup.visible = false;

  const barBg = new THREE.Mesh(assets.barBgGeo, assets.barBgMat);
  chargeBarGroup.add(barBg);

  const barFillMat = new THREE.MeshBasicMaterial({ color: '#22C55E', side: THREE.DoubleSide });
  const chargeFill = new THREE.Mesh(assets.barFillGeo, barFillMat);
  chargeFill.position.z = 0.01;
  chargeBarGroup.add(chargeFill);

  root.add(chargeBarGroup);
  disposables.push(barFillMat);

  return {
    root,
    bodyPivot,
    leftLegPivot,
    rightLegPivot,
    leftArmPivot,
    rightArmPivot,
    headGroup,
    activeRing,
    activeCone,
    nameSprite,
    chargeBarGroup,
    chargeFill,
    stunGroup,
    disposables,
  };
}

function build3DHair(
  headGroup: THREE.Group,
  style: HairStyle,
  hairMat: THREE.Material,
  assets: SharedPlayerAssets
) {
  if (style === 'curly') {
    const offsets: Array<[number, number, number]> = [
      [0, 0.52, -0.05],
      [-0.25, 0.45, 0.05],
      [0.25, 0.45, 0.05],
      [-0.38, 0.3, -0.15],
      [0.38, 0.3, -0.15],
      [0, 0.38, -0.35],
      [0, 0.46, 0.24],
    ];
    for (let i = 0; i < offsets.length; i++) {
      const [x, y, z] = offsets[i];
      const m = new THREE.Mesh(assets.curlyPuffGeo, hairMat);
      m.position.set(x, y, z);
      headGroup.add(m);
    }
  } else if (style === 'spiky') {
    const cap = new THREE.Mesh(assets.spikyBaseCapGeo, hairMat);
    cap.position.y = 0.05;
    headGroup.add(cap);

    const spikes: Array<[number, number, number, number, number]> = [
      [0, 0.65, 0.05, 0.2, 0],
      [-0.22, 0.58, 0.12, 0.35, 0.35],
      [0.22, 0.58, 0.12, 0.35, -0.35],
      [0, 0.58, -0.22, -0.35, 0],
    ];
    for (let i = 0; i < spikes.length; i++) {
      const [x, y, z, rx, rz] = spikes[i];
      const s = new THREE.Mesh(assets.spikeGeo, hairMat);
      s.position.set(x, y, z);
      s.rotation.set(rx, 0, rz);
      headGroup.add(s);
    }
  } else if (style === 'mohawk') {
    const ridge = new THREE.Mesh(assets.mohawkRidgeGeo, hairMat);
    ridge.position.set(0, 0.55, -0.05);
    headGroup.add(ridge);
  } else if (style === 'fade') {
    const top = new THREE.Mesh(assets.fadeTopGeo, hairMat);
    top.position.set(0, 0.46, -0.02);
    headGroup.add(top);
  } else {
    const cap = new THREE.Mesh(assets.shortCapGeo, hairMat);
    cap.position.set(0, 0.04, -0.03);
    cap.rotation.x = -0.18;
    headGroup.add(cap);
  }
}

export function buildBallRig(
  shadowTex: THREE.Texture,
  maxAnisotropy: number,
  enableShadows: boolean,
  lite = true
): BallRig {
  const disposables: Array<{ dispose: () => void }> = [];
  const root = new THREE.Group();

  const ballRadius = BALL_RADIUS * WORLD_SCALE;
  const ballTex = createSoccerBallTexture(maxAnisotropy, lite);
  const ballGeo = new THREE.SphereGeometry(ballRadius, lite ? 10 : 14, lite ? 8 : 12);
  const ballMat = makeLambert({ map: ballTex });
  const mesh = new THREE.Mesh(ballGeo, ballMat);
  mesh.castShadow = enableShadows;
  root.add(mesh);

  const shadowGeo = new THREE.PlaneGeometry(1.45, 1.45);
  const shadowMat = new THREE.MeshBasicMaterial({
    map: shadowTex,
    transparent: true,
    opacity: 0.68,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const shadow = new THREE.Mesh(shadowGeo, shadowMat);
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.025;
  root.add(shadow);

  const trailMeshes: THREE.Mesh[] = [];
  const trailGeo = new THREE.SphereGeometry(ballRadius * 0.65, 5, 4);
  const trailMat = new THREE.MeshBasicMaterial({
    color: '#FEF08A',
    transparent: true,
    opacity: 0.35,
  });
  for (let i = 0; i < 5; i++) {
    const tm = new THREE.Mesh(trailGeo, trailMat);
    tm.visible = false;
    trailMeshes.push(tm);
  }

  disposables.push(ballTex, ballGeo, ballMat, shadowGeo, shadowMat, trailGeo, trailMat);
  return { root, mesh, shadow, trailMeshes, disposables };
}

const _rollAxis = new THREE.Vector3();
const _rollQuat = new THREE.Quaternion();
const _chargeGreen = new THREE.Color('#22C55E');
const _chargeYellow = new THREE.Color('#FACC15');
const _chargeRed = new THREE.Color('#EF4444');

export interface CelebrationState {
  active: boolean;
  scorerId: string;
  winningTeam: 'home' | 'away';
  celebration: CelebrationType;
  elapsed: number;
}

export function syncPlayerRig(
  rig: PlayerRig,
  p: Player,
  isActive: boolean,
  shotCharge: number,
  time: number,
  cameraQuaternion: THREE.Quaternion,
  cel?: CelebrationState
) {
  const wx = (p.x - PITCH_W / 2) * WORLD_SCALE;
  const wz = (p.y - PITCH_H / 2) * WORLD_SCALE;
  rig.root.position.set(wx, 0, wz);

  rig.bodyPivot.rotation.order = 'YXZ';
  const targetYaw = Math.atan2(p.facingX, p.facingY);
  rig.bodyPivot.rotation.y = targetYaw;

  // Reset limb Z/head X rotations cleanly before posing
  rig.leftArmPivot.rotation.z = 0;
  rig.rightArmPivot.rotation.z = 0;
  rig.headGroup.rotation.x = 0;
  rig.headGroup.rotation.z = 0;

  const speed = Math.hypot(p.vx, p.vy);
  const runAmp = speed > 18 ? Math.min(1, speed / 220) : 0;
  const swing = Math.sin(p.runCycle) * runAmp;
  const bounce = Math.abs(Math.cos(p.runCycle)) * 0.14 * runAmp;

  if (cel && cel.active) {
    const t = cel.elapsed;
    if (p.id === cel.scorerId) {
      if (cel.celebration === 'airplane') {
        rig.bodyPivot.position.y = bounce + 0.08;
        rig.bodyPivot.rotation.x = 0.22;
        rig.bodyPivot.rotation.z = Math.sin(t * 5.5) * 0.28;
        rig.leftLegPivot.rotation.x = swing * 0.9;
        rig.rightLegPivot.rotation.x = -swing * 0.9;
        rig.leftArmPivot.rotation.x = 0;
        rig.rightArmPivot.rotation.x = 0;
        rig.leftArmPivot.rotation.z = -1.42;
        rig.rightArmPivot.rotation.z = 1.42;
      } else if (cel.celebration === 'backflip') {
        if (t > 0.35 && t < 1.15) {
          const prog = (t - 0.35) / 0.8;
          rig.bodyPivot.position.y = Math.sin(prog * Math.PI) * 2.55;
          rig.bodyPivot.rotation.x = -prog * Math.PI * 2;
          rig.bodyPivot.rotation.z = 0;
          rig.leftLegPivot.rotation.x = -0.6;
          rig.rightLegPivot.rotation.x = -0.6;
          rig.leftArmPivot.rotation.x = -2.4;
          rig.rightArmPivot.rotation.x = -2.4;
        } else if (t >= 1.15) {
          rig.bodyPivot.position.y = Math.abs(Math.sin(t * 7)) * 0.2;
          rig.bodyPivot.rotation.x = 0;
          rig.bodyPivot.rotation.z = 0;
          rig.leftLegPivot.rotation.x = 0;
          rig.rightLegPivot.rotation.x = 0;
          rig.leftArmPivot.rotation.x = -2.7;
          rig.rightArmPivot.rotation.x = -2.7;
          rig.leftArmPivot.rotation.z = -0.35;
          rig.rightArmPivot.rotation.z = 0.35;
        } else {
          rig.bodyPivot.position.y = bounce;
          rig.bodyPivot.rotation.x = 0.15;
          rig.leftLegPivot.rotation.x = swing * 0.85;
          rig.rightLegPivot.rotation.x = -swing * 0.85;
          rig.leftArmPivot.rotation.x = -swing * 0.7;
          rig.rightArmPivot.rotation.x = swing * 0.7;
        }
      } else if (cel.celebration === 'knee_slide') {
        rig.bodyPivot.position.y = -0.32;
        rig.bodyPivot.rotation.x = -0.52;
        rig.bodyPivot.rotation.z = 0;
        rig.leftLegPivot.rotation.x = 1.15;
        rig.rightLegPivot.rotation.x = 1.15;
        rig.leftArmPivot.rotation.x = -1.6;
        rig.rightArmPivot.rotation.x = -1.6;
        rig.leftArmPivot.rotation.z = -0.85;
        rig.rightArmPivot.rotation.z = 0.85;
      } else if (cel.celebration === 'dance') {
        const beat = t * 11;
        rig.bodyPivot.position.y = Math.abs(Math.sin(beat)) * 0.28;
        rig.bodyPivot.rotation.x = 0;
        rig.bodyPivot.rotation.z = Math.sin(beat) * 0.18;
        rig.leftLegPivot.rotation.x = Math.sin(beat) * 0.45;
        rig.rightLegPivot.rotation.x = -Math.sin(beat) * 0.45;
        rig.leftArmPivot.rotation.x = -2.2 + Math.sin(beat) * 0.75;
        rig.rightArmPivot.rotation.x = -2.2 - Math.sin(beat) * 0.75;
        rig.headGroup.rotation.z = -Math.sin(beat) * 0.16;
      } else {
        // siuuu
        if (t < 0.75) {
          const prog = t / 0.75;
          rig.bodyPivot.position.y = Math.sin(prog * Math.PI) * 2.1;
          rig.bodyPivot.rotation.y = targetYaw + prog * Math.PI * 2;
          rig.bodyPivot.rotation.x = 0;
          rig.bodyPivot.rotation.z = 0;
          rig.leftArmPivot.rotation.x = -2.6;
          rig.rightArmPivot.rotation.x = -2.6;
          rig.leftLegPivot.rotation.x = 0.2;
          rig.rightLegPivot.rotation.x = -0.2;
        } else {
          rig.bodyPivot.position.y = 0;
          rig.bodyPivot.rotation.x = 0.14;
          rig.bodyPivot.rotation.z = 0;
          rig.leftLegPivot.rotation.x = -0.22;
          rig.rightLegPivot.rotation.x = 0.22;
          rig.leftArmPivot.rotation.x = 0.48;
          rig.rightArmPivot.rotation.x = 0.48;
          rig.leftArmPivot.rotation.z = -0.75;
          rig.rightArmPivot.rotation.z = 0.75;
        }
      }
    } else if (p.team === cel.winningTeam) {
      const hop = Math.abs(Math.sin(time * 9 + p.number)) * 0.42;
      rig.bodyPivot.position.y = hop;
      rig.bodyPivot.rotation.x = 0;
      rig.bodyPivot.rotation.z = 0;
      rig.leftLegPivot.rotation.x = swing * 0.55;
      rig.rightLegPivot.rotation.x = -swing * 0.55;
      rig.leftArmPivot.rotation.x = -2.65;
      rig.rightArmPivot.rotation.x = -2.65;
      rig.leftArmPivot.rotation.z = -0.28;
      rig.rightArmPivot.rotation.z = 0.28;
    } else {
      rig.bodyPivot.position.y = 0;
      rig.bodyPivot.rotation.x = 0.16;
      rig.bodyPivot.rotation.z = 0;
      rig.leftLegPivot.rotation.x = 0;
      rig.rightLegPivot.rotation.x = 0;
      rig.leftArmPivot.rotation.x = 0.15;
      rig.rightArmPivot.rotation.x = 0.15;
      rig.headGroup.rotation.x = 0.35;
    }
  } else if (p.diveTimer > 0) {
    rig.bodyPivot.position.y = 0.72;
    rig.bodyPivot.rotation.z = p.diveDirY * (p.facingX >= 0 ? 1 : -1) * 1.15;
    rig.bodyPivot.rotation.x = 0;
    rig.leftArmPivot.rotation.x = -2.3;
    rig.rightArmPivot.rotation.x = -2.3;
    rig.leftLegPivot.rotation.x = 0.3;
    rig.rightLegPivot.rotation.x = -0.2;
  } else if (p.tackleTimer > 0) {
    rig.bodyPivot.position.y = 0.15;
    rig.bodyPivot.rotation.x = 0.75;
    rig.bodyPivot.rotation.z = 0;
    rig.leftLegPivot.rotation.x = -1.1;
    rig.rightLegPivot.rotation.x = 0.35;
    rig.leftArmPivot.rotation.x = 0.5;
    rig.rightArmPivot.rotation.x = -0.4;
  } else {
    rig.bodyPivot.position.y = bounce;
    rig.bodyPivot.rotation.x = runAmp * 0.12;
    rig.bodyPivot.rotation.z = 0;
    rig.leftLegPivot.rotation.x = swing * 0.85;
    rig.rightLegPivot.rotation.x = -swing * 0.85;
    rig.leftArmPivot.rotation.x = -swing * 0.7;
    rig.rightArmPivot.rotation.x = swing * 0.7;
    rig.headGroup.rotation.z = Math.sin(p.runCycle) * 0.05 * runAmp;
  }

  rig.activeRing.visible = isActive && !(cel && cel.active);
  rig.activeCone.visible = isActive && !(cel && cel.active);
  if (rig.activeCone.visible) {
    rig.activeCone.position.y = 3.4 + Math.sin(time * 7) * 0.1;
    rig.activeCone.rotation.y = time * 2.4;
  }

  rig.nameSprite.visible = isActive || p.stunTimer > 0 || Boolean(cel && cel.active && p.id === cel.scorerId);
  rig.stunGroup.visible = p.stunTimer > 0;
  if (rig.stunGroup.visible) {
    rig.stunGroup.rotation.y = time * 6;
  }

  if (isActive && shotCharge > 0) {
    rig.chargeBarGroup.visible = true;
    rig.chargeBarGroup.quaternion.copy(cameraQuaternion);
    rig.chargeFill.scale.x = Math.max(0.05, shotCharge);
    rig.chargeFill.position.x = -0.71 * (1 - rig.chargeFill.scale.x);
    const fillMat = rig.chargeFill.material as THREE.MeshBasicMaterial;
    fillMat.color.copy(shotCharge > 0.78 ? _chargeRed : shotCharge > 0.45 ? _chargeYellow : _chargeGreen);
  } else {
    rig.chargeBarGroup.visible = false;
  }
}

export function syncBallRig(rig: BallRig, ball: Ball, dt: number) {
  const wx = (ball.x - PITCH_W / 2) * WORLD_SCALE;
  const wz = (ball.y - PITCH_H / 2) * WORLD_SCALE;
  const wy = Math.max(0, ball.z * WORLD_SCALE);
  const ballRadius = BALL_RADIUS * WORLD_SCALE;

  rig.root.position.set(wx, 0, wz);
  rig.mesh.position.y = ballRadius + wy;

  const shadowScale = Math.max(0.45, 1 - wy * 0.14);
  rig.shadow.scale.set(shadowScale, shadowScale, 1);
  (rig.shadow.material as THREE.MeshBasicMaterial).opacity = Math.max(0.22, 0.7 - wy * 0.08);

  const vx = ball.vx * WORLD_SCALE;
  const vz = ball.vy * WORLD_SCALE;
  const speed = Math.hypot(vx, vz);
  if (speed > 0.05) {
    _rollAxis.set(vz, 0, -vx).normalize();
    const angle = (speed * dt) / ballRadius;
    _rollQuat.setFromAxisAngle(_rollAxis, angle);
    rig.mesh.quaternion.premultiply(_rollQuat);
  }

  for (let i = 0; i < rig.trailMeshes.length; i++) {
    const tr = ball.trail[ball.trail.length - 1 - i];
    const tm = rig.trailMeshes[i];
    if (tr) {
      tm.visible = true;
      tm.position.set(
        (tr.x - PITCH_W / 2) * WORLD_SCALE,
        ballRadius + Math.max(0, tr.z * WORLD_SCALE),
        (tr.y - PITCH_H / 2) * WORLD_SCALE
      );
      const s = Math.max(0.25, 1 - i * 0.14);
      tm.scale.setScalar(s);
    } else {
      tm.visible = false;
    }
  }
}
