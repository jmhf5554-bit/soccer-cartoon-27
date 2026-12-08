import * as THREE from 'three';
import { GOAL_DEPTH, GOAL_HALF_H, GOAL_HEIGHT, PITCH_H, PITCH_W } from '../engine';
import { Spectator } from '../types';
import { createAdBoardTexture, createGoalNetTexture, createPitchTexture } from './textures';

export const WORLD_SCALE = 0.05; // 1280 -> 64m, 740 -> 37m
export const HALF_W = (PITCH_W * WORLD_SCALE) / 2; // 32
export const HALF_D = (PITCH_H * WORLD_SCALE) / 2; // 18.5

export interface StadiumRig {
  group: THREE.Group;
  leftGoalNetGroup: THREE.Group;
  rightGoalNetGroup: THREE.Group;
  cornerFlags: THREE.Mesh[];
  crowdBodies: THREE.InstancedMesh;
  crowdHeads: THREE.InstancedMesh;
  crowdBaseTransforms: Array<{ x: number; y: number; z: number; phase: number }>;
  disposables: Array<{ dispose: () => void }>;
}

const _dummy = new THREE.Object3D();
const _color = new THREE.Color();

function makeMat(opts: {
  color?: THREE.ColorRepresentation;
  map?: THREE.Texture;
  emissive?: THREE.ColorRepresentation;
  emissiveIntensity?: number;
  transparent?: boolean;
  opacity?: number;
  side?: THREE.Side;
  depthWrite?: boolean;
  unlit?: boolean;
}): THREE.Material {
  if (opts.unlit) {
    return new THREE.MeshBasicMaterial({
      color: opts.color ?? 0xffffff,
      map: opts.map,
      transparent: opts.transparent,
      opacity: opts.opacity,
      side: opts.side,
      depthWrite: opts.depthWrite,
    });
  }
  return new THREE.MeshLambertMaterial({
    color: opts.color ?? 0xffffff,
    map: opts.map,
    emissive: opts.emissive,
    emissiveIntensity: opts.emissiveIntensity,
    transparent: opts.transparent,
    opacity: opts.opacity,
    side: opts.side,
    depthWrite: opts.depthWrite,
  });
}

export function buildStadium(
  spectators: Spectator[],
  maxAnisotropy: number,
  enableShadows: boolean,
  lite = true
): StadiumRig {
  const group = new THREE.Group();
  const disposables: Array<{ dispose: () => void }> = [];

  // 1. Extended outdoor park ground (only ground receives shadowMap)
  const outerGeo = new THREE.PlaneGeometry(240, 240);
  const outerMat = makeMat({ color: '#347A3A' });
  const outerGround = new THREE.Mesh(outerGeo, outerMat);
  outerGround.rotation.x = -Math.PI / 2;
  outerGround.position.y = -0.04;
  outerGround.receiveShadow = enableShadows;
  group.add(outerGround);
  disposables.push(outerGeo, outerMat);

  const apronGeo = new THREE.PlaneGeometry(82, 50);
  const apronMat = makeMat({ color: '#475569' });
  const apron = new THREE.Mesh(apronGeo, apronMat);
  apron.rotation.x = -Math.PI / 2;
  apron.position.y = -0.02;
  apron.receiveShadow = enableShadows;
  group.add(apron);
  disposables.push(apronGeo, apronMat);

  // 2. Playable 3D Pitch (receives shadows from main players & ball)
  const pitchTexW = HALF_W * 2 * (2048 / 1828);
  const pitchTexD = HALF_D * 2 * (1024 / 896);
  const pitchTex = createPitchTexture(maxAnisotropy, lite);
  const pitchGeo = new THREE.PlaneGeometry(pitchTexW, pitchTexD);
  const pitchMat = makeMat({ map: pitchTex });
  const pitchMesh = new THREE.Mesh(pitchGeo, pitchMat);
  pitchMesh.rotation.x = -Math.PI / 2;
  pitchMesh.position.y = 0;
  pitchMesh.receiveShadow = enableShadows;
  group.add(pitchMesh);
  disposables.push(pitchTex, pitchGeo, pitchMat);

  // 3. 3D Advertising Boards along North touchline (no shadows on secondary props)
  const boardConfigs = [
    { label: 'FUTEBOL 5v5', bg: '#0F172A', fg: '#FACC15' },
    { label: 'ARENA CARTOON', bg: '#DC2626', fg: '#FFFFFF' },
    { label: 'JOGO RÁPIDO', bg: '#0284C7', fg: '#FFFFFF' },
    { label: 'GOLAÇO!', bg: '#16A34A', fg: '#FEF08A' },
    { label: 'CHUTE FORTE', bg: '#EA580C', fg: '#FFFFFF' },
    { label: 'FAIR PLAY', bg: '#1E293B', fg: '#38BDF8' },
  ];

  const boardW = (HALF_W * 2) / boardConfigs.length;
  const boardGeo = new THREE.BoxGeometry(boardW - 0.15, 1.35, 0.28);
  disposables.push(boardGeo);

  for (let i = 0; i < boardConfigs.length; i++) {
    const b = boardConfigs[i];
    const tex = createAdBoardTexture(b.label, b.bg, b.fg, maxAnisotropy, lite);
    const mat = makeMat({ map: tex });
    const mesh = new THREE.Mesh(boardGeo, mat);
    mesh.position.set(-HALF_W + boardW * (i + 0.5), 0.675, -HALF_D - 1.5);
    group.add(mesh);
    disposables.push(tex, mat);
  }

  const railMat = makeMat({ color: '#1E293B' });
  const sideRailGeo = new THREE.BoxGeometry(HALF_W * 2 + 3.2, 0.45, 0.22);
  const southRail = new THREE.Mesh(sideRailGeo, railMat);
  southRail.position.set(0, 0.225, HALF_D + 1.35);
  group.add(southRail);
  disposables.push(railMat, sideRailGeo);

  // 4. Tiered Stadium Grandstands (reused geometries, no shadow map overhead)
  const concreteMat = makeMat({ color: '#CBD5E1' });
  const trimMat = makeMat({ color: '#1D4ED8' });
  const northStepGeo = new THREE.BoxGeometry(74, 1.35, 2.4);
  const northWallGeo = new THREE.BoxGeometry(74, 5.2, 0.8);
  const endStepGeo = new THREE.BoxGeometry(2.2, 1.35, 42);
  const backWallGeo = new THREE.BoxGeometry(0.8, 4.2, 42);
  disposables.push(concreteMat, trimMat, northStepGeo, northWallGeo, endStepGeo, backWallGeo);

  const northTiers = lite ? 3 : 4;
  for (let tier = 0; tier < northTiers; tier++) {
    const step = new THREE.Mesh(northStepGeo, concreteMat);
    step.position.set(0, 0.65 + tier * 1.1, -HALF_D - 3.6 - tier * 2.1);
    group.add(step);
  }
  const northWall = new THREE.Mesh(northWallGeo, trimMat);
  northWall.position.set(0, 2.6, -HALF_D - 3.6 - northTiers * 2.1);
  group.add(northWall);

  for (let sIdx = 0; sIdx < 2; sIdx++) {
    const side = sIdx === 0 ? -1 : 1;
    for (let tier = 0; tier < 2; tier++) {
      const endStep = new THREE.Mesh(endStepGeo, concreteMat);
      endStep.position.set(side * (HALF_W + 5.2 + tier * 2.1), 0.65 + tier * 1.1, 0);
      group.add(endStep);
    }
    const backWall = new THREE.Mesh(backWallGeo, trimMat);
    backWall.position.set(side * (HALF_W + 9.0), 2.1, 0);
    group.add(backWall);
  }

  // 5. 4 Stadium Floodlight Towers (reduced cylinder segments + unlit lamp faces)
  const poleMat = makeMat({ color: '#94A3B8' });
  const lampMat = makeMat({ color: '#FEF9C3', unlit: true });
  const poleGeo = new THREE.CylinderGeometry(0.32, 0.48, 17, lite ? 5 : 6);
  const headGeo = new THREE.BoxGeometry(3.4, 1.8, 0.6);
  disposables.push(poleMat, lampMat, poleGeo, headGeo);

  const towerPositions: Array<[number, number]> = [
    [-HALF_W - 6.5, -HALF_D - 7.5],
    [HALF_W + 6.5, -HALF_D - 7.5],
    [-HALF_W - 6.5, HALF_D + 5.5],
    [HALF_W + 6.5, HALF_D + 5.5],
  ];
  for (let i = 0; i < towerPositions.length; i++) {
    const [tx, tz] = towerPositions[i];
    const tower = new THREE.Group();
    tower.position.set(tx, 0, tz);

    const pole = new THREE.Mesh(poleGeo, poleMat);
    pole.position.y = 8.5;
    tower.add(pole);

    const head = new THREE.Mesh(headGeo, lampMat);
    head.position.y = 17.2;
    head.lookAt(0, 0, 0);
    tower.add(head);
    group.add(tower);
  }

  // 6. Left & Right 3D Goals with Mesh Nets (shared post & net geometries)
  const netTex = createGoalNetTexture(maxAnisotropy, lite);
  const postMat = makeMat({ color: '#F8FAFC' });
  const netMat = makeMat({
    map: netTex,
    transparent: true,
    opacity: 0.85,
    side: THREE.DoubleSide,
    depthWrite: false,
    unlit: true,
  });
  disposables.push(netTex, postMat, netMat);

  const sharedGoalGeos = createSharedGoalGeos(lite, disposables);
  const leftGoalNetGroup = buildGoal('left', postMat, netMat, sharedGoalGeos);
  const rightGoalNetGroup = buildGoal('right', postMat, netMat, sharedGoalGeos);
  group.add(leftGoalNetGroup.parent!);
  group.add(rightGoalNetGroup.parent!);

  // 7. 4 Corner Flags (low segments, unlit cloth)
  const flagPoleGeo = new THREE.CylinderGeometry(0.05, 0.05, 1.5, 5);
  const flagClothGeo = new THREE.ConeGeometry(0.32, 0.58, 3);
  const flagMat = makeMat({ color: '#EF4444', unlit: true });
  const cornerFlags: THREE.Mesh[] = [];
  disposables.push(flagPoleGeo, flagClothGeo, flagMat);

  const corners: Array<[number, number]> = [
    [-HALF_W, -HALF_D],
    [HALF_W, -HALF_D],
    [-HALF_W, HALF_D],
    [HALF_W, HALF_D],
  ];
  for (let i = 0; i < corners.length; i++) {
    const [cx, cz] = corners[i];
    const pole = new THREE.Mesh(flagPoleGeo, postMat);
    pole.position.set(cx, 0.75, cz);
    group.add(pole);

    const cloth = new THREE.Mesh(flagClothGeo, flagMat);
    cloth.rotation.z = -Math.PI / 2;
    cloth.position.set(cx + 0.28, 1.32, cz);
    group.add(cloth);
    cornerFlags.push(cloth);
  }

  // 8. Instanced 3D Crowd (reduced segments + Lambert + zero shadow casting)
  const crowdCoords: Array<{ x: number; y: number; z: number; phase: number; shirt: string; skin: string }> = [];
  const northCrowdRows = lite ? 2 : 3;
  const northStep = lite ? 2.4 : 1.75;
  const northCols = lite ? 28 : 38;

  for (let row = 0; row < northCrowdRows; row++) {
    for (let i = 0; i < northCols; i++) {
      const s = spectators[(i + row * 17) % spectators.length];
      crowdCoords.push({
        x: -33 + i * northStep + (row % 2) * 0.7,
        y: 1.45 + row * 1.1,
        z: -HALF_D - 3.6 - row * 2.1,
        phase: (i * 0.55 + row * 1.2) % (Math.PI * 2),
        shirt: s.shirtColor,
        skin: s.skinColor,
      });
    }
  }

  const sideCols = lite ? 12 : 18;
  const sideStep = lite ? 3.0 : 2.0;
  for (let sIdx = 0; sIdx < 2; sIdx++) {
    const side = sIdx === 0 ? -1 : 1;
    for (let row = 0; row < (lite ? 1 : 2); row++) {
      for (let i = 0; i < sideCols; i++) {
        const s = spectators[(i * 3 + row * 11) % spectators.length];
        crowdCoords.push({
          x: side * (HALF_W + 5.2 + row * 2.1),
          y: 1.45 + row * 1.1,
          z: -16.5 + i * sideStep,
          phase: (i * 0.7 + row) % (Math.PI * 2),
          shirt: s.shirtColor,
          skin: s.skinColor,
        });
      }
    }
  }

  const count = crowdCoords.length;
  const bodyGeo = new THREE.CylinderGeometry(0.28, 0.34, 0.72, lite ? 5 : 6);
  const headGeo2 = new THREE.SphereGeometry(0.27, lite ? 6 : 7, lite ? 4 : 6);
  const crowdBodyMat = makeMat({});
  const crowdHeadMat = makeMat({});

  const crowdBodies = new THREE.InstancedMesh(bodyGeo, crowdBodyMat, count);
  const crowdHeads = new THREE.InstancedMesh(headGeo2, crowdHeadMat, count);
  crowdBodies.frustumCulled = false;
  crowdHeads.frustumCulled = false;
  crowdBodies.castShadow = false;
  crowdBodies.receiveShadow = false;
  crowdHeads.castShadow = false;
  crowdHeads.receiveShadow = false;

  const crowdBaseTransforms: Array<{ x: number; y: number; z: number; phase: number }> = [];
  for (let idx = 0; idx < crowdCoords.length; idx++) {
    const c = crowdCoords[idx];
    _dummy.position.set(c.x, c.y + 0.36, c.z);
    _dummy.scale.set(1, 1, 1);
    _dummy.updateMatrix();
    crowdBodies.setMatrixAt(idx, _dummy.matrix);
    _color.set(c.shirt);
    crowdBodies.setColorAt(idx, _color);

    _dummy.position.set(c.x, c.y + 0.96, c.z);
    _dummy.updateMatrix();
    crowdHeads.setMatrixAt(idx, _dummy.matrix);
    _color.set(c.skin);
    crowdHeads.setColorAt(idx, _color);

    crowdBaseTransforms.push({ x: c.x, y: c.y, z: c.z, phase: c.phase });
  }

  crowdBodies.instanceMatrix.needsUpdate = true;
  crowdHeads.instanceMatrix.needsUpdate = true;
  if (crowdBodies.instanceColor) crowdBodies.instanceColor.needsUpdate = true;
  if (crowdHeads.instanceColor) crowdHeads.instanceColor.needsUpdate = true;

  group.add(crowdBodies);
  group.add(crowdHeads);
  disposables.push(bodyGeo, headGeo2, crowdBodyMat, crowdHeadMat);

  return {
    group,
    leftGoalNetGroup,
    rightGoalNetGroup,
    cornerFlags,
    crowdBodies,
    crowdHeads,
    crowdBaseTransforms,
    disposables,
  };
}

interface SharedGoalGeos {
  postGeo: THREE.CylinderGeometry;
  crossGeo: THREE.CylinderGeometry;
  backPostGeo: THREE.CylinderGeometry;
  depthBarGeo: THREE.CylinderGeometry;
  backNetGeo: THREE.PlaneGeometry;
  roofNetGeo: THREE.PlaneGeometry;
  sideNetGeo: THREE.PlaneGeometry;
}

function createSharedGoalGeos(lite: boolean, disposables: Array<{ dispose: () => void }>): SharedGoalGeos {
  const halfSpan = GOAL_HALF_H * WORLD_SCALE;
  const goalH = GOAL_HEIGHT * WORLD_SCALE;
  const goalD = GOAL_DEPTH * WORLD_SCALE;
  const r = 0.13;
  const segs = lite ? 6 : 8;

  const postGeo = new THREE.CylinderGeometry(r, r, goalH, segs);
  const crossGeo = new THREE.CylinderGeometry(r, r, halfSpan * 2 + r * 2, segs);
  const backPostGeo = new THREE.CylinderGeometry(r * 0.72, r * 0.72, goalH, 5);
  const depthBarGeo = new THREE.CylinderGeometry(r * 0.72, r * 0.72, goalD, 5);
  const backNetGeo = new THREE.PlaneGeometry(halfSpan * 2, goalH);
  const roofNetGeo = new THREE.PlaneGeometry(goalD, halfSpan * 2);
  const sideNetGeo = new THREE.PlaneGeometry(goalD, goalH);

  disposables.push(postGeo, crossGeo, backPostGeo, depthBarGeo, backNetGeo, roofNetGeo, sideNetGeo);
  return { postGeo, crossGeo, backPostGeo, depthBarGeo, backNetGeo, roofNetGeo, sideNetGeo };
}

function buildGoal(
  side: 'left' | 'right',
  postMat: THREE.Material,
  netMat: THREE.Material,
  geos: SharedGoalGeos
): THREE.Group {
  const goalRoot = new THREE.Group();
  const dir = side === 'left' ? -1 : 1;
  const xPos = side === 'left' ? -HALF_W : HALF_W;
  goalRoot.position.set(xPos, 0, 0);

  const halfSpan = GOAL_HALF_H * WORLD_SCALE;
  const goalH = GOAL_HEIGHT * WORLD_SCALE;
  const goalD = GOAL_DEPTH * WORLD_SCALE;

  const topPost = new THREE.Mesh(geos.postGeo, postMat);
  topPost.position.set(0, goalH / 2, -halfSpan);
  goalRoot.add(topPost);

  const botPost = new THREE.Mesh(geos.postGeo, postMat);
  botPost.position.set(0, goalH / 2, halfSpan);
  goalRoot.add(botPost);

  const crossbar = new THREE.Mesh(geos.crossGeo, postMat);
  crossbar.rotation.x = Math.PI / 2;
  crossbar.position.set(0, goalH, 0);
  goalRoot.add(crossbar);

  const netGroup = new THREE.Group();
  goalRoot.add(netGroup);

  const bTop = new THREE.Mesh(geos.backPostGeo, postMat);
  bTop.position.set(dir * goalD, goalH / 2, -halfSpan);
  netGroup.add(bTop);
  const bBot = new THREE.Mesh(geos.backPostGeo, postMat);
  bBot.position.set(dir * goalD, goalH / 2, halfSpan);
  netGroup.add(bBot);

  const barCoords: Array<[number, number]> = [
    [goalH, -halfSpan],
    [goalH, halfSpan],
    [0.08, -halfSpan],
    [0.08, halfSpan],
  ];
  for (let i = 0; i < barCoords.length; i++) {
    const [y, z] = barCoords[i];
    const bar = new THREE.Mesh(geos.depthBarGeo, postMat);
    bar.rotation.z = Math.PI / 2;
    bar.position.set((dir * goalD) / 2, y, z);
    netGroup.add(bar);
  }

  const backNet = new THREE.Mesh(geos.backNetGeo, netMat);
  backNet.position.set(dir * goalD, goalH / 2, 0);
  backNet.rotation.y = Math.PI / 2;
  netGroup.add(backNet);

  const roofNet = new THREE.Mesh(geos.roofNetGeo, netMat);
  roofNet.position.set((dir * goalD) / 2, goalH, 0);
  roofNet.rotation.x = Math.PI / 2;
  netGroup.add(roofNet);

  const leftSideNet = new THREE.Mesh(geos.sideNetGeo, netMat);
  leftSideNet.position.set((dir * goalD) / 2, goalH / 2, -halfSpan);
  netGroup.add(leftSideNet);

  const rightSideNet = new THREE.Mesh(geos.sideNetGeo, netMat);
  rightSideNet.position.set((dir * goalD) / 2, goalH / 2, halfSpan);
  netGroup.add(rightSideNet);

  return netGroup;
}

export function animateStadiumProps(rig: StadiumRig, time: number, leftShake: number, rightShake: number) {
  rig.leftGoalNetGroup.rotation.y = leftShake > 0 ? Math.sin(leftShake * 30) * 0.08 * leftShake : 0;
  rig.leftGoalNetGroup.scale.x = leftShake > 0 ? 1 + Math.sin(leftShake * 22) * 0.08 * leftShake : 1;

  rig.rightGoalNetGroup.rotation.y = rightShake > 0 ? Math.sin(rightShake * 30) * 0.08 * rightShake : 0;
  rig.rightGoalNetGroup.scale.x = rightShake > 0 ? 1 + Math.sin(rightShake * 22) * 0.08 * rightShake : 1;

  for (let i = 0; i < rig.cornerFlags.length; i++) {
    rig.cornerFlags[i].rotation.y = Math.sin(time * 4.5 + i) * 0.28;
  }
}

export function animateCrowd(rig: StadiumRig, time: number, isGoal: boolean) {
  const speed = isGoal ? 13.5 : 3.8;
  const amp = isGoal ? 0.48 : 0.11;
  const base = rig.crowdBaseTransforms;

  for (let i = 0; i < base.length; i++) {
    const b = base[i];
    const bounce = Math.abs(Math.sin(time * speed + b.phase)) * amp;

    _dummy.position.set(b.x, b.y + 0.36 + bounce, b.z);
    _dummy.scale.set(1, 1, 1);
    _dummy.updateMatrix();
    rig.crowdBodies.setMatrixAt(i, _dummy.matrix);

    _dummy.position.set(b.x, b.y + 0.96 + bounce, b.z);
    _dummy.updateMatrix();
    rig.crowdHeads.setMatrixAt(i, _dummy.matrix);
  }
  rig.crowdBodies.instanceMatrix.needsUpdate = true;
  rig.crowdHeads.instanceMatrix.needsUpdate = true;
}
