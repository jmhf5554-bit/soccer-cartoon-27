import * as THREE from 'three';
import { BALL_RADIUS, PITCH_H, PITCH_W } from '../engine';
import { Ball, HairStyle, Player, TeamPreset } from '../types';
import { HALF_D, HALF_W, WORLD_SCALE } from './stadium';
import { createContactShadowTexture, createNameplateTexture, createSoccerBallTexture } from './textures';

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

function createJerseyNumberTexture(num: number, bg: string, fg: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 128, 128);
  ctx.fillStyle = fg;
  ctx.font = '800 68px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(num), 64, 68);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function buildPlayerRig(
  player: Player,
  team: TeamPreset,
  shadowTex: THREE.Texture,
  enableShadows: boolean
): PlayerRig {
  const disposables: Array<{ dispose: () => void }> = [];
  const root = new THREE.Group();

  const isGK = player.role === 'GK';
  const jerseyHex = isGK ? team.gkPrimary : team.primary;
  const collarHex = isGK ? team.gkSecondary : team.secondary;

  // Materials (varied roughness for crisp cartoon PBR read)
  const jerseyTex = createJerseyNumberTexture(player.number, jerseyHex, collarHex);
  const jerseyMat = new THREE.MeshStandardMaterial({ map: jerseyTex, roughness: 0.65, metalness: 0.0 });
  const jerseySolidMat = new THREE.MeshStandardMaterial({ color: jerseyHex, roughness: 0.65, metalness: 0.0 });
  const collarMat = new THREE.MeshStandardMaterial({ color: collarHex, roughness: 0.5, metalness: 0.05 });
  const shortsMat = new THREE.MeshStandardMaterial({ color: team.shorts, roughness: 0.72, metalness: 0.0 });
  const socksMat = new THREE.MeshStandardMaterial({ color: team.socks, roughness: 0.68, metalness: 0.0 });
  const bootMat = new THREE.MeshStandardMaterial({ color: '#181826', roughness: 0.35, metalness: 0.15 });
  const skinMat = new THREE.MeshStandardMaterial({ color: player.appearance.skin, roughness: 0.55, metalness: 0.0 });
  const hairMat = new THREE.MeshStandardMaterial({ color: player.appearance.hairColor, roughness: 0.8, metalness: 0.0 });
  const whiteMat = new THREE.MeshStandardMaterial({ color: '#FFFFFF', roughness: 0.25, metalness: 0.0 });
  const darkMat = new THREE.MeshStandardMaterial({ color: '#181826', roughness: 0.2, metalness: 0.05 });

  disposables.push(
    jerseyTex,
    jerseyMat,
    jerseySolidMat,
    collarMat,
    shortsMat,
    socksMat,
    bootMat,
    skinMat,
    hairMat,
    whiteMat,
    darkMat
  );

  // Contact shadow disc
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
  const shadow = new THREE.Mesh(shadowGeo, shadowMat);
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.02;
  root.add(shadow);
  disposables.push(shadowGeo, shadowMat);

  // Active player turf ring
  const ringGeo = new THREE.RingGeometry(0.76, 0.98, 28);
  const ringMat = new THREE.MeshBasicMaterial({
    color: '#FACC15',
    side: THREE.DoubleSide,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });
  const activeRing = new THREE.Mesh(ringGeo, ringMat);
  activeRing.rotation.x = -Math.PI / 2;
  activeRing.position.y = 0.035;
  activeRing.visible = false;
  root.add(activeRing);
  disposables.push(ringGeo, ringMat);

  // Body Pivot (handles bobbing, diving, and tackle lean)
  const bodyPivot = new THREE.Group();
  root.add(bodyPivot);

  // --- LEGS ---
  const buildLeg = (offsetX: number) => {
    const legPivot = new THREE.Group();
    legPivot.position.set(offsetX, 0.72, 0);

    const shortLegGeo = new THREE.CylinderGeometry(0.16, 0.14, 0.26, 10);
    const shortLeg = new THREE.Mesh(shortLegGeo, shortsMat);
    shortLeg.position.y = -0.12;
    shortLeg.castShadow = enableShadows;
    legPivot.add(shortLeg);

    const sockGeo = new THREE.CylinderGeometry(0.11, 0.095, 0.36, 10);
    const sock = new THREE.Mesh(sockGeo, socksMat);
    sock.position.y = -0.4;
    sock.castShadow = enableShadows;
    legPivot.add(sock);

    const bootGeo = new THREE.BoxGeometry(0.24, 0.16, 0.38);
    const boot = new THREE.Mesh(bootGeo, bootMat);
    boot.position.set(0, -0.63, 0.06);
    boot.castShadow = enableShadows;
    legPivot.add(boot);

    disposables.push(shortLegGeo, sockGeo, bootGeo);
    return legPivot;
  };

  const leftLegPivot = buildLeg(-0.22);
  const rightLegPivot = buildLeg(0.22);
  bodyPivot.add(leftLegPivot, rightLegPivot);

  // --- SHORTS PELVIS ---
  const pelvisGeo = new THREE.BoxGeometry(0.76, 0.28, 0.44);
  const pelvis = new THREE.Mesh(pelvisGeo, shortsMat);
  pelvis.position.y = 0.78;
  pelvis.castShadow = enableShadows;
  bodyPivot.add(pelvis);
  disposables.push(pelvisGeo);

  // --- TORSO JERSEY ---
  const torsoGeo = new THREE.CylinderGeometry(0.36, 0.4, 0.76, 12);
  const torso = new THREE.Mesh(torsoGeo, jerseyMat);
  torso.position.y = 1.24;
  torso.rotation.y = -Math.PI / 2;
  torso.castShadow = enableShadows;
  bodyPivot.add(torso);

  // White Collar Ring
  const collarGeo = new THREE.TorusGeometry(0.21, 0.055, 8, 16);
  const collar = new THREE.Mesh(collarGeo, collarMat);
  collar.rotation.x = Math.PI / 2;
  collar.position.y = 1.62;
  bodyPivot.add(collar);
  disposables.push(torsoGeo, collarGeo);

  // --- ARMS ---
  const buildArm = (side: -1 | 1) => {
    const armPivot = new THREE.Group();
    armPivot.position.set(side * 0.46, 1.5, 0);

    const sleeveGeo = new THREE.CylinderGeometry(0.13, 0.12, 0.24, 10);
    const sleeve = new THREE.Mesh(sleeveGeo, jerseySolidMat);
    sleeve.position.y = -0.08;
    sleeve.rotation.z = side * 0.18;
    sleeve.castShadow = enableShadows;
    armPivot.add(sleeve);

    const cuffGeo = new THREE.CylinderGeometry(0.125, 0.125, 0.05, 10);
    const cuff = new THREE.Mesh(cuffGeo, collarMat);
    cuff.position.y = -0.2;
    cuff.rotation.z = side * 0.18;
    armPivot.add(cuff);

    const forearmGeo = new THREE.CylinderGeometry(0.095, 0.085, 0.34, 10);
    const forearm = new THREE.Mesh(forearmGeo, skinMat);
    forearm.position.set(side * 0.04, -0.36, 0);
    forearm.castShadow = enableShadows;
    armPivot.add(forearm);

    const handGeo = new THREE.SphereGeometry(isGK ? 0.16 : 0.11, 10, 10);
    const hand = new THREE.Mesh(handGeo, isGK ? whiteMat : skinMat);
    hand.position.set(side * 0.06, -0.54, 0);
    armPivot.add(hand);

    disposables.push(sleeveGeo, cuffGeo, forearmGeo, handGeo);
    return armPivot;
  };

  const leftArmPivot = buildArm(-1);
  const rightArmPivot = buildArm(1);
  bodyPivot.add(leftArmPivot, rightArmPivot);

  // --- BIG CHIBI CARTOON HEAD ---
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 2.15, 0);
  bodyPivot.add(headGroup);

  const headGeo = new THREE.SphereGeometry(0.54, 18, 16);
  const headMesh = new THREE.Mesh(headGeo, skinMat);
  headMesh.scale.set(1.0, 1.04, 0.96);
  headMesh.castShadow = enableShadows;
  headGroup.add(headMesh);
  disposables.push(headGeo);

  // Ears
  const earGeo = new THREE.SphereGeometry(0.11, 8, 8);
  [-1, 1].forEach((side) => {
    const ear = new THREE.Mesh(earGeo, skinMat);
    ear.position.set(side * 0.52, -0.02, 0);
    headGroup.add(ear);
  });
  disposables.push(earGeo);

  // Expressive Eyes (+Z is forward)
  const eyeWhiteGeo = new THREE.SphereGeometry(0.11, 10, 10);
  const pupilGeo = new THREE.SphereGeometry(0.068, 10, 10);
  const sparkleGeo = new THREE.SphereGeometry(0.025, 6, 6);
  const browGeo = new THREE.BoxGeometry(0.19, 0.055, 0.06);
  disposables.push(eyeWhiteGeo, pupilGeo, sparkleGeo, browGeo);

  [-1, 1].forEach((side) => {
    const ew = new THREE.Mesh(eyeWhiteGeo, whiteMat);
    ew.scale.set(0.9, 1.15, 0.6);
    ew.position.set(side * 0.17, 0.04, 0.46);
    headGroup.add(ew);

    const pupil = new THREE.Mesh(pupilGeo, darkMat);
    pupil.position.set(side * 0.16, 0.03, 0.51);
    headGroup.add(pupil);

    const sparkle = new THREE.Mesh(sparkleGeo, whiteMat);
    sparkle.position.set(side * 0.14 - 0.02, 0.065, 0.56);
    headGroup.add(sparkle);

    const brow = new THREE.Mesh(browGeo, hairMat);
    brow.position.set(side * 0.18, 0.2, 0.48);
    brow.rotation.z = side * -0.1;
    headGroup.add(brow);
  });

  // Cute Nose
  const noseGeo = new THREE.SphereGeometry(0.055, 8, 8);
  const nose = new THREE.Mesh(noseGeo, skinMat);
  nose.position.set(0, -0.06, 0.53);
  headGroup.add(nose);
  disposables.push(noseGeo);

  // 3D Cartoon Hair Style
  build3DHair(headGroup, player.appearance.hairStyle, hairMat, enableShadows, disposables);

  // Stun stars (visible when tackled)
  const stunGroup = new THREE.Group();
  stunGroup.position.set(0, 2.95, 0);
  stunGroup.visible = false;
  const starGeo = new THREE.OctahedronGeometry(0.12, 0);
  const starMat = new THREE.MeshStandardMaterial({ color: '#FACC15', emissive: '#F59E0B', emissiveIntensity: 0.7 });
  for (let i = 0; i < 3; i++) {
    const a = (i * Math.PI * 2) / 3;
    const star = new THREE.Mesh(starGeo, starMat);
    star.position.set(Math.cos(a) * 0.45, 0, Math.sin(a) * 0.45);
    stunGroup.add(star);
  }
  root.add(stunGroup);
  disposables.push(starGeo, starMat);

  // Floating Active Yellow Indicator Cone
  const coneGeo = new THREE.ConeGeometry(0.26, 0.42, 4);
  const coneMat = new THREE.MeshStandardMaterial({
    color: '#FACC15',
    emissive: '#EAB308',
    emissiveIntensity: 0.35,
    roughness: 0.3,
  });
  const activeCone = new THREE.Mesh(coneGeo, coneMat);
  activeCone.rotation.x = Math.PI; // Pointing down
  activeCone.position.set(0, 3.35, 0);
  activeCone.visible = false;
  root.add(activeCone);
  disposables.push(coneGeo, coneMat);

  // Nameplate Sprite
  const nameTex = createNameplateTexture(player.name, false);
  const spriteMat = new THREE.SpriteMaterial({ map: nameTex, transparent: true, depthTest: false });
  const nameSprite = new THREE.Sprite(spriteMat);
  nameSprite.scale.set(2.2, 0.82, 1);
  nameSprite.position.set(0, 3.02, 0);
  nameSprite.renderOrder = 20;
  root.add(nameSprite);
  disposables.push(nameTex, spriteMat);

  // Shot Power Charge Bar above active player
  const chargeBarGroup = new THREE.Group();
  chargeBarGroup.position.set(0, 3.72, 0);
  chargeBarGroup.visible = false;

  const barBgGeo = new THREE.PlaneGeometry(1.5, 0.22);
  const barBgMat = new THREE.MeshBasicMaterial({ color: '#0F172A', side: THREE.DoubleSide });
  const barBg = new THREE.Mesh(barBgGeo, barBgMat);
  chargeBarGroup.add(barBg);

  const barFillGeo = new THREE.PlaneGeometry(1.42, 0.14);
  const barFillMat = new THREE.MeshBasicMaterial({ color: '#22C55E', side: THREE.DoubleSide });
  const chargeFill = new THREE.Mesh(barFillGeo, barFillMat);
  chargeFill.position.z = 0.01;
  chargeBarGroup.add(chargeFill);

  root.add(chargeBarGroup);
  disposables.push(barBgGeo, barBgMat, barFillGeo, barFillMat);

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
  enableShadows: boolean,
  disposables: Array<{ dispose: () => void }>
) {
  if (style === 'curly') {
    const puffGeo = new THREE.SphereGeometry(0.24, 10, 10);
    const offsets: Array<[number, number, number]> = [
      [0, 0.52, -0.05],
      [-0.25, 0.45, 0.05],
      [0.25, 0.45, 0.05],
      [-0.38, 0.3, -0.15],
      [0.38, 0.3, -0.15],
      [0, 0.38, -0.35],
      [-0.22, 0.25, -0.4],
      [0.22, 0.25, -0.4],
      [-0.22, 0.42, 0.24],
      [0.22, 0.42, 0.24],
      [0, 0.46, 0.26],
    ];
    offsets.forEach(([x, y, z]) => {
      const m = new THREE.Mesh(puffGeo, hairMat);
      m.position.set(x, y, z);
      m.castShadow = enableShadows;
      headGroup.add(m);
    });
    disposables.push(puffGeo);
  } else if (style === 'spiky') {
    const spikeGeo = new THREE.ConeGeometry(0.17, 0.42, 6);
    const baseCapGeo = new THREE.SphereGeometry(0.53, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.55);
    const cap = new THREE.Mesh(baseCapGeo, hairMat);
    cap.position.y = 0.05;
    headGroup.add(cap);

    const spikes: Array<[number, number, number, number, number]> = [
      [0, 0.65, 0.05, 0.2, 0],
      [-0.22, 0.58, 0.12, 0.35, 0.35],
      [0.22, 0.58, 0.12, 0.35, -0.35],
      [0, 0.58, -0.22, -0.35, 0],
      [-0.25, 0.5, -0.18, -0.25, 0.45],
      [0.25, 0.5, -0.18, -0.25, -0.45],
    ];
    spikes.forEach(([x, y, z, rx, rz]) => {
      const s = new THREE.Mesh(spikeGeo, hairMat);
      s.position.set(x, y, z);
      s.rotation.set(rx, 0, rz);
      s.castShadow = enableShadows;
      headGroup.add(s);
    });
    disposables.push(spikeGeo, baseCapGeo);
  } else if (style === 'mohawk') {
    const ridgeGeo = new THREE.BoxGeometry(0.18, 0.38, 0.72);
    const ridge = new THREE.Mesh(ridgeGeo, hairMat);
    ridge.position.set(0, 0.55, -0.05);
    ridge.castShadow = enableShadows;
    headGroup.add(ridge);
    disposables.push(ridgeGeo);
  } else if (style === 'fade') {
    const topGeo = new THREE.CylinderGeometry(0.42, 0.48, 0.28, 14);
    const top = new THREE.Mesh(topGeo, hairMat);
    top.position.set(0, 0.46, -0.02);
    top.castShadow = enableShadows;
    headGroup.add(top);
    disposables.push(topGeo);
  } else {
    // short dome
    const capGeo = new THREE.SphereGeometry(0.56, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.56);
    const cap = new THREE.Mesh(capGeo, hairMat);
    cap.position.set(0, 0.04, -0.03);
    cap.rotation.x = -0.18;
    headGroup.add(cap);
    disposables.push(capGeo);
  }
}

export function buildBallRig(maxAnisotropy: number, enableShadows: boolean): BallRig {
  const disposables: Array<{ dispose: () => void }> = [];
  const root = new THREE.Group();

  const ballRadius = BALL_RADIUS * WORLD_SCALE; // ~0.55m (chunky & readable in 3D!)
  const ballTex = createSoccerBallTexture(maxAnisotropy);
  const ballGeo = new THREE.SphereGeometry(ballRadius, 24, 20);
  const ballMat = new THREE.MeshStandardMaterial({
    map: ballTex,
    roughness: 0.35,
    metalness: 0.05,
  });
  const mesh = new THREE.Mesh(ballGeo, ballMat);
  mesh.castShadow = enableShadows;
  root.add(mesh);

  const shadowTex = createContactShadowTexture();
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

  // Trail spheres for power shots
  const trailMeshes: THREE.Mesh[] = [];
  const trailGeo = new THREE.SphereGeometry(ballRadius * 0.65, 10, 10);
  const trailMat = new THREE.MeshBasicMaterial({
    color: '#FEF08A',
    transparent: true,
    opacity: 0.35,
  });
  for (let i = 0; i < 6; i++) {
    const tm = new THREE.Mesh(trailGeo, trailMat);
    tm.visible = false;
    trailMeshes.push(tm);
  }

  disposables.push(ballTex, ballGeo, ballMat, shadowTex, shadowGeo, shadowMat, trailGeo, trailMat);
  return { root, mesh, shadow, trailMeshes, disposables };
}

const _rollAxis = new THREE.Vector3();
const _rollQuat = new THREE.Quaternion();

export function syncPlayerRig(
  rig: PlayerRig,
  p: Player,
  isActive: boolean,
  shotCharge: number,
  time: number,
  cameraQuaternion: THREE.Quaternion
) {
  const wx = (p.x - PITCH_W / 2) * WORLD_SCALE;
  const wz = (p.y - PITCH_H / 2) * WORLD_SCALE;
  rig.root.position.set(wx, 0, wz);

  // Facing rotation (player local +Z is forward)
  rig.bodyPivot.rotation.order = 'YXZ';
  const targetYaw = Math.atan2(p.facingX, p.facingY);
  rig.bodyPivot.rotation.y = targetYaw;

  // Running / diving / tackle animation
  const speed = Math.hypot(p.vx, p.vy);
  const runAmp = speed > 18 ? Math.min(1, speed / 220) : 0;
  const swing = Math.sin(p.runCycle) * runAmp;
  const bounce = Math.abs(Math.cos(p.runCycle)) * 0.14 * runAmp;

  if (p.diveTimer > 0) {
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

  // Active indicators
  rig.activeRing.visible = isActive;
  rig.activeCone.visible = isActive;
  if (isActive) {
    rig.activeCone.position.y = 3.4 + Math.sin(time * 7) * 0.1;
    rig.activeCone.rotation.y = time * 2.4;
  }

  rig.nameSprite.visible = isActive || p.stunTimer > 0;
  rig.stunGroup.visible = p.stunTimer > 0;
  if (rig.stunGroup.visible) {
    rig.stunGroup.rotation.y = time * 6;
  }

  // Shot charge bar faces camera cleanly
  if (isActive && shotCharge > 0) {
    rig.chargeBarGroup.visible = true;
    rig.chargeBarGroup.quaternion.copy(cameraQuaternion);
    rig.chargeFill.scale.x = Math.max(0.05, shotCharge);
    rig.chargeFill.position.x = -0.71 * (1 - rig.chargeFill.scale.x);
    const fillMat = rig.chargeFill.material as THREE.MeshBasicMaterial;
    fillMat.color.set(shotCharge > 0.78 ? '#EF4444' : shotCharge > 0.45 ? '#FACC15' : '#22C55E');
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

  // Dynamic shadow scaling as ball rises in the air
  const shadowScale = Math.max(0.45, 1 - wy * 0.14);
  rig.shadow.scale.set(shadowScale, shadowScale, 1);
  (rig.shadow.material as THREE.MeshBasicMaterial).opacity = Math.max(0.22, 0.7 - wy * 0.08);

  // Realistic 3D roll quaternion from velocity
  const vx = ball.vx * WORLD_SCALE;
  const vz = ball.vy * WORLD_SCALE;
  const speed = Math.hypot(vx, vz);
  if (speed > 0.05) {
    _rollAxis.set(vz, 0, -vx).normalize();
    const angle = (speed * dt) / ballRadius;
    _rollQuat.setFromAxisAngle(_rollAxis, angle);
    rig.mesh.quaternion.premultiply(_rollQuat);
  }

  // Update shot trail spheres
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
