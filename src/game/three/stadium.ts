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

export function buildStadium(spectators: Spectator[], maxAnisotropy: number, enableShadows: boolean): StadiumRig {
  const group = new THREE.Group();
  const disposables: Array<{ dispose: () => void }> = [];

  // 1. Extended outdoor park ground so stadium sits naturally in a vibrant world (no floating void!)
  const outerGeo = new THREE.PlaneGeometry(260, 260);
  const outerMat = new THREE.MeshStandardMaterial({
    color: '#347A3A',
    roughness: 0.95,
    metalness: 0.0,
  });
  const outerGround = new THREE.Mesh(outerGeo, outerMat);
  outerGround.rotation.x = -Math.PI / 2;
  outerGround.position.y = -0.04;
  outerGround.receiveShadow = enableShadows;
  group.add(outerGround);
  disposables.push(outerGeo, outerMat);

  // Subtle concentric outer park track / stadium apron
  const apronGeo = new THREE.PlaneGeometry(82, 50);
  const apronMat = new THREE.MeshStandardMaterial({
    color: '#475569',
    roughness: 0.85,
    metalness: 0.05,
  });
  const apron = new THREE.Mesh(apronGeo, apronMat);
  apron.rotation.x = -Math.PI / 2;
  apron.position.y = -0.02;
  apron.receiveShadow = enableShadows;
  group.add(apron);
  disposables.push(apronGeo, apronMat);

  // 2. Playable 3D Pitch with procedural CanvasTexture
  // Texture has 110px X pad and 64px Y pad on 2048x1024 -> playable ratio = 1828/2048 X, 896/1024 Y
  const pitchTexW = HALF_W * 2 * (2048 / 1828);
  const pitchTexD = HALF_D * 2 * (1024 / 896);
  const pitchTex = createPitchTexture(maxAnisotropy);
  const pitchGeo = new THREE.PlaneGeometry(pitchTexW, pitchTexD);
  const pitchMat = new THREE.MeshStandardMaterial({
    map: pitchTex,
    roughness: 0.88,
    metalness: 0.0,
  });
  const pitchMesh = new THREE.Mesh(pitchGeo, pitchMat);
  pitchMesh.rotation.x = -Math.PI / 2;
  pitchMesh.position.y = 0;
  pitchMesh.receiveShadow = enableShadows;
  group.add(pitchMesh);
  disposables.push(pitchTex, pitchGeo, pitchMat);

  // 3. 3D Advertising Boards along North touchline & side corners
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

  boardConfigs.forEach((b, i) => {
    const tex = createAdBoardTexture(b.label, b.bg, b.fg, maxAnisotropy);
    const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.45, metalness: 0.1 });
    const mesh = new THREE.Mesh(boardGeo, mat);
    mesh.position.set(-HALF_W + boardW * (i + 0.5), 0.675, -HALF_D - 1.5);
    mesh.castShadow = enableShadows;
    mesh.receiveShadow = enableShadows;
    group.add(mesh);
    disposables.push(tex, mat);
  });

  // Low cushioned boundary rails along bottom/sides so ball bounces feel physical
  const railMat = new THREE.MeshStandardMaterial({ color: '#1E293B', roughness: 0.5, metalness: 0.25 });
  const sideRailGeo = new THREE.BoxGeometry(HALF_W * 2 + 3.2, 0.45, 0.22);
  const southRail = new THREE.Mesh(sideRailGeo, railMat);
  southRail.position.set(0, 0.225, HALF_D + 1.35);
  group.add(southRail);
  disposables.push(railMat, sideRailGeo);

  // 4. Tiered Stadium Grandstands (North + East + West)
  const concreteMat = new THREE.MeshStandardMaterial({ color: '#CBD5E1', roughness: 0.82, metalness: 0.05 });
  const trimMat = new THREE.MeshStandardMaterial({ color: '#1D4ED8', roughness: 0.45, metalness: 0.2 });
  disposables.push(concreteMat, trimMat);

  // North Stand tiers
  for (let tier = 0; tier < 4; tier++) {
    const stepGeo = new THREE.BoxGeometry(74, 1.35, 2.4);
    const step = new THREE.Mesh(stepGeo, concreteMat);
    step.position.set(0, 0.65 + tier * 1.1, -HALF_D - 3.6 - tier * 2.1);
    step.receiveShadow = enableShadows;
    step.castShadow = enableShadows;
    group.add(step);
    disposables.push(stepGeo);
  }
  const northWallGeo = new THREE.BoxGeometry(74, 5.8, 0.8);
  const northWall = new THREE.Mesh(northWallGeo, trimMat);
  northWall.position.set(0, 2.9, -HALF_D - 11.4);
  group.add(northWall);
  disposables.push(northWallGeo);

  // East & West Stands behind goals
  [-1, 1].forEach((side) => {
    for (let tier = 0; tier < 3; tier++) {
      const endGeo = new THREE.BoxGeometry(2.2, 1.35, 42);
      const endStep = new THREE.Mesh(endGeo, concreteMat);
      endStep.position.set(side * (HALF_W + 5.2 + tier * 2.1), 0.65 + tier * 1.1, 0);
      endStep.receiveShadow = enableShadows;
      group.add(endStep);
      disposables.push(endGeo);
    }
    const backWallGeo = new THREE.BoxGeometry(0.8, 4.8, 42);
    const backWall = new THREE.Mesh(backWallGeo, trimMat);
    backWall.position.set(side * (HALF_W + 10.6), 2.4, 0);
    group.add(backWall);
    disposables.push(backWallGeo);
  });

  // 5. 4 Stadium Floodlight Towers
  const poleMat = new THREE.MeshStandardMaterial({ color: '#94A3B8', roughness: 0.35, metalness: 0.7 });
  const lampMat = new THREE.MeshStandardMaterial({
    color: '#FFFFFF',
    emissive: '#FEF9C3',
    emissiveIntensity: 1.4,
    roughness: 0.2,
  });
  const poleGeo = new THREE.CylinderGeometry(0.32, 0.48, 17, 10);
  const headGeo = new THREE.BoxGeometry(3.4, 1.8, 0.6);
  disposables.push(poleMat, lampMat, poleGeo, headGeo);

  const towerPositions: Array<[number, number]> = [
    [-HALF_W - 6.5, -HALF_D - 7.5],
    [HALF_W + 6.5, -HALF_D - 7.5],
    [-HALF_W - 6.5, HALF_D + 5.5],
    [HALF_W + 6.5, HALF_D + 5.5],
  ];
  towerPositions.forEach(([tx, tz]) => {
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
  });

  // 6. Left & Right 3D Goals with Mesh Nets
  const netTex = createGoalNetTexture(maxAnisotropy);
  const postMat = new THREE.MeshStandardMaterial({ color: '#F8FAFC', roughness: 0.3, metalness: 0.25 });
  const netMat = new THREE.MeshStandardMaterial({
    map: netTex,
    transparent: true,
    opacity: 0.85,
    side: THREE.DoubleSide,
    roughness: 0.8,
    depthWrite: false,
  });
  disposables.push(netTex, postMat, netMat);

  const leftGoalNetGroup = buildGoal('left', postMat, netMat, enableShadows, disposables);
  const rightGoalNetGroup = buildGoal('right', postMat, netMat, enableShadows, disposables);
  group.add(leftGoalNetGroup.parent!);
  group.add(rightGoalNetGroup.parent!);

  // 7. 4 Corner Flags
  const flagPoleGeo = new THREE.CylinderGeometry(0.05, 0.05, 1.5, 8);
  const flagClothGeo = new THREE.ConeGeometry(0.32, 0.58, 3);
  const flagMat = new THREE.MeshStandardMaterial({ color: '#EF4444', roughness: 0.55 });
  const cornerFlags: THREE.Mesh[] = [];
  disposables.push(flagPoleGeo, flagClothGeo, flagMat);

  [
    [-HALF_W, -HALF_D],
    [HALF_W, -HALF_D],
    [-HALF_W, HALF_D],
    [HALF_W, HALF_D],
  ].forEach(([cx, cz]) => {
    const pole = new THREE.Mesh(flagPoleGeo, postMat);
    pole.position.set(cx, 0.75, cz);
    group.add(pole);

    const cloth = new THREE.Mesh(flagClothGeo, flagMat);
    cloth.rotation.z = -Math.PI / 2;
    cloth.position.set(cx + 0.28, 1.32, cz);
    group.add(cloth);
    cornerFlags.push(cloth);
  });

  // 8. Instanced 3D Crowd in the stands (240+ spectators with minimal draw calls!)
  const crowdCoords: Array<{ x: number; y: number; z: number; phase: number; shirt: string; skin: string }> = [];
  // North stand spectators (3 rows)
  for (let row = 0; row < 3; row++) {
    for (let i = 0; i < 42; i++) {
      const s = spectators[(i + row * 17) % spectators.length];
      crowdCoords.push({
        x: -33 + i * 1.62 + (row % 2) * 0.65,
        y: 1.45 + row * 1.1,
        z: -HALF_D - 3.6 - row * 2.1,
        phase: (i * 0.55 + row * 1.2) % (Math.PI * 2),
        shirt: s.shirtColor,
        skin: s.skinColor,
      });
    }
  }
  // Side stand spectators
  [-1, 1].forEach((side) => {
    for (let row = 0; row < 2; row++) {
      for (let i = 0; i < 22; i++) {
        const s = spectators[(i * 3 + row * 11) % spectators.length];
        crowdCoords.push({
          x: side * (HALF_W + 5.2 + row * 2.1),
          y: 1.45 + row * 1.1,
          z: -17 + i * 1.62,
          phase: (i * 0.7 + row) % (Math.PI * 2),
          shirt: s.shirtColor,
          skin: s.skinColor,
        });
      }
    }
  });

  const count = crowdCoords.length;
  const bodyGeo = new THREE.CylinderGeometry(0.28, 0.34, 0.72, 8);
  const headGeo2 = new THREE.SphereGeometry(0.27, 10, 10);
  const crowdBodyMat = new THREE.MeshStandardMaterial({ roughness: 0.65, metalness: 0.0 });
  const crowdHeadMat = new THREE.MeshStandardMaterial({ roughness: 0.55, metalness: 0.0 });

  const crowdBodies = new THREE.InstancedMesh(bodyGeo, crowdBodyMat, count);
  const crowdHeads = new THREE.InstancedMesh(headGeo2, crowdHeadMat, count);
  crowdBodies.frustumCulled = false;
  crowdHeads.frustumCulled = false;

  const crowdBaseTransforms: Array<{ x: number; y: number; z: number; phase: number }> = [];
  crowdCoords.forEach((c, idx) => {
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
  });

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

function buildGoal(
  side: 'left' | 'right',
  postMat: THREE.Material,
  netMat: THREE.Material,
  enableShadows: boolean,
  disposables: Array<{ dispose: () => void }>
): THREE.Group {
  const goalRoot = new THREE.Group();
  const dir = side === 'left' ? -1 : 1;
  const xPos = side === 'left' ? -HALF_W : HALF_W;
  goalRoot.position.set(xPos, 0, 0);

  const halfSpan = GOAL_HALF_H * WORLD_SCALE; // 4.6m
  const goalH = GOAL_HEIGHT * WORLD_SCALE; // 4.1m
  const goalD = GOAL_DEPTH * WORLD_SCALE; // 2.6m
  const r = 0.13;

  // Front posts & crossbar
  const postGeo = new THREE.CylinderGeometry(r, r, goalH, 12);
  const topPost = new THREE.Mesh(postGeo, postMat);
  topPost.position.set(0, goalH / 2, -halfSpan);
  topPost.castShadow = enableShadows;
  goalRoot.add(topPost);

  const botPost = new THREE.Mesh(postGeo, postMat);
  botPost.position.set(0, goalH / 2, halfSpan);
  botPost.castShadow = enableShadows;
  goalRoot.add(botPost);

  const crossGeo = new THREE.CylinderGeometry(r, r, halfSpan * 2 + r * 2, 12);
  const crossbar = new THREE.Mesh(crossGeo, postMat);
  crossbar.rotation.x = Math.PI / 2;
  crossbar.position.set(0, goalH, 0);
  crossbar.castShadow = enableShadows;
  goalRoot.add(crossbar);

  // Net & back frame group (pivoted at front goal line so it wobbles cleanly on goal!)
  const netGroup = new THREE.Group();
  goalRoot.add(netGroup);

  const backPostGeo = new THREE.CylinderGeometry(r * 0.72, r * 0.72, goalH, 10);
  const bTop = new THREE.Mesh(backPostGeo, postMat);
  bTop.position.set(dir * goalD, goalH / 2, -halfSpan);
  netGroup.add(bTop);
  const bBot = new THREE.Mesh(backPostGeo, postMat);
  bBot.position.set(dir * goalD, goalH / 2, halfSpan);
  netGroup.add(bBot);

  const depthBarGeo = new THREE.CylinderGeometry(r * 0.72, r * 0.72, goalD, 10);
  [
    [goalH, -halfSpan],
    [goalH, halfSpan],
    [0.08, -halfSpan],
    [0.08, halfSpan],
  ].forEach(([y, z]) => {
    const bar = new THREE.Mesh(depthBarGeo, postMat);
    bar.rotation.z = Math.PI / 2;
    bar.position.set((dir * goalD) / 2, y, z);
    netGroup.add(bar);
  });

  // Net mesh planes (back, roof, left side, right side)
  const backNetGeo = new THREE.PlaneGeometry(halfSpan * 2, goalH);
  const backNet = new THREE.Mesh(backNetGeo, netMat);
  backNet.position.set(dir * goalD, goalH / 2, 0);
  backNet.rotation.y = Math.PI / 2;
  netGroup.add(backNet);

  const roofNetGeo = new THREE.PlaneGeometry(goalD, halfSpan * 2);
  const roofNet = new THREE.Mesh(roofNetGeo, netMat);
  roofNet.position.set((dir * goalD) / 2, goalH, 0);
  roofNet.rotation.x = Math.PI / 2;
  netGroup.add(roofNet);

  const sideNetGeo = new THREE.PlaneGeometry(goalD, goalH);
  const leftSideNet = new THREE.Mesh(sideNetGeo, netMat);
  leftSideNet.position.set((dir * goalD) / 2, goalH / 2, -halfSpan);
  netGroup.add(leftSideNet);

  const rightSideNet = new THREE.Mesh(sideNetGeo, netMat);
  rightSideNet.position.set((dir * goalD) / 2, goalH / 2, halfSpan);
  netGroup.add(rightSideNet);

  disposables.push(postGeo, crossGeo, backPostGeo, depthBarGeo, backNetGeo, roofNetGeo, sideNetGeo);
  return netGroup;
}

export function animateStadium(rig: StadiumRig, time: number, isGoal: boolean, leftShake: number, rightShake: number) {
  // Wobble goal nets when struck
  rig.leftGoalNetGroup.rotation.y = leftShake > 0 ? Math.sin(leftShake * 30) * 0.08 * leftShake : 0;
  rig.leftGoalNetGroup.scale.x = leftShake > 0 ? 1 + Math.sin(leftShake * 22) * 0.08 * leftShake : 1;

  rig.rightGoalNetGroup.rotation.y = rightShake > 0 ? Math.sin(rightShake * 30) * 0.08 * rightShake : 0;
  rig.rightGoalNetGroup.scale.x = rightShake > 0 ? 1 + Math.sin(rightShake * 22) * 0.08 * rightShake : 1;

  // Wave corner flags
  rig.cornerFlags.forEach((flag, idx) => {
    flag.rotation.y = Math.sin(time * 4.5 + idx) * 0.28;
  });

  // Bounce instanced 3D crowd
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
