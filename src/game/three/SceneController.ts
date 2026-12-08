import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { FootballEngine, GOAL_CELEBRATION_DURATION, PITCH_H, PITCH_W } from '../engine';
import { BallRig, CelebrationState, PlayerRig, buildBallRig, buildPlayerRig, syncBallRig, syncPlayerRig } from './playerMesh';
import { StadiumRig, WORLD_SCALE, animateStadium, buildStadium } from './stadium';
import { createContactShadowTexture } from './textures';

export type CameraPreset = 'broadcast' | 'close' | 'wide';
export type QualityPreset = 'lite' | 'high';

const _targetLook = new THREE.Vector3();
const _targetPos = new THREE.Vector3();
const _dummy = new THREE.Object3D();
const _color = new THREE.Color();

function detectSoftwareWebGL(): boolean {
  try {
    const probe = document.createElement('canvas');
    const gl = probe.getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return false;
  }
}

export class ThreeSceneController {
  public readonly isSoftwareGl: boolean;
  public readonly quality: QualityPreset;
  public readonly renderer: THREE.WebGLRenderer;
  public readonly scene: THREE.Scene;
  public readonly camera: THREE.PerspectiveCamera;
  public cameraPreset: CameraPreset = 'broadcast';

  private stadium: StadiumRig;
  private ballRig: BallRig;
  private playerRigs = new Map<string, PlayerRig>();
  private playersGroup = new THREE.Group();
  private shadowTex: THREE.Texture;
  private envRT: THREE.WebGLRenderTarget | null = null;

  private particleMesh: THREE.InstancedMesh;
  private particleGeo: THREE.BufferGeometry;
  private particleMat: THREE.Material;
  private readonly maxParticles: number;

  private lastTeamKey = '';
  private camLook = new THREE.Vector3(0, 0.8, 0);
  private frameCounter = 0;
  private disposed = false;

  constructor(
    container: HTMLElement,
    engine: FootballEngine,
    quality: QualityPreset = 'lite',
    onContextLost?: () => void
  ) {
    this.isSoftwareGl = detectSoftwareWebGL();
    this.quality = quality;
    const isLite = quality === 'lite';
    const enableShadows = !isLite && !this.isSoftwareGl;

    this.renderer = new THREE.WebGLRenderer({
      antialias: !isLite && !this.isSoftwareGl,
      alpha: false,
      stencil: false,
      precision: isLite ? 'mediump' : 'highp',
      powerPreference: isLite ? 'default' : 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.06;
    this.renderer.setPixelRatio(
      isLite || this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2)
    );
    this.renderer.shadowMap.enabled = enableShadows;
    if (enableShadows) {
      this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    }
    this.renderer.setSize(container.clientWidth || window.innerWidth, container.clientHeight || window.innerHeight);

    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    container.appendChild(this.renderer.domElement);

    if (onContextLost) {
      this.renderer.domElement.addEventListener('webglcontextlost', (e) => {
        e.preventDefault();
        onContextLost();
      });
    }

    this.scene = new THREE.Scene();
    const skyColor = new THREE.Color('#5CA8FF');
    this.scene.background = skyColor;
    this.scene.fog = new THREE.Fog('#5CA8FF', 65, 155);

    const aspect = (container.clientWidth || window.innerWidth) / Math.max(1, container.clientHeight || window.innerHeight);
    this.camera = new THREE.PerspectiveCamera(42, aspect, 0.5, 165);
    this.camera.position.set(0, 21, 27);
    this.camera.lookAt(0, 0.8, 0);

    // Only build studio PMREM environment in high quality mode (Lambert in lite mode doesn't need IBL!)
    if (!isLite) {
      const pmremGenerator = new THREE.PMREMGenerator(this.renderer);
      const roomEnv = new RoomEnvironment();
      this.envRT = pmremGenerator.fromScene(roomEnv, 0.04);
      this.scene.environment = this.envRT.texture;
      roomEnv.dispose();
      pmremGenerator.dispose();
    }

    // Lighting rig: 2 fast lights in lite mode, 3-point + shadows in high mode
    const hemi = new THREE.HemisphereLight('#A5D8FF', '#2E6F38', isLite ? 1.05 : 0.85);
    this.scene.add(hemi);

    const sunLight = new THREE.DirectionalLight('#FFF7E0', isLite ? 1.55 : 1.85);
    sunLight.position.set(24, 38, 22);
    sunLight.castShadow = enableShadows;
    if (enableShadows) {
      sunLight.shadow.mapSize.width = 2048;
      sunLight.shadow.mapSize.height = 2048;
      sunLight.shadow.camera.near = 5;
      sunLight.shadow.camera.far = 110;
      sunLight.shadow.camera.left = -42;
      sunLight.shadow.camera.right = 42;
      sunLight.shadow.camera.top = 28;
      sunLight.shadow.camera.bottom = -28;
      sunLight.shadow.bias = -0.0005;
      sunLight.shadow.normalBias = 0.02;
    }
    this.scene.add(sunLight);

    if (!isLite) {
      const rimLight = new THREE.DirectionalLight('#BAE6FD', 0.45);
      rimLight.position.set(-22, 18, -26);
      this.scene.add(rimLight);
    }

    const maxAniso = isLite ? 1 : this.renderer.capabilities.getMaxAnisotropy();
    this.stadium = buildStadium(engine.spectators, maxAniso, enableShadows, isLite);
    this.scene.add(this.stadium.group);

    this.scene.add(this.playersGroup);

    this.shadowTex = createContactShadowTexture();
    this.ballRig = buildBallRig(maxAniso, enableShadows, isLite);
    this.scene.add(this.ballRig.root);
    this.ballRig.trailMeshes.forEach((tm) => this.scene.add(tm));

    this.maxParticles = isLite ? 64 : 140;
    this.particleGeo = new THREE.BoxGeometry(0.24, 0.14, 0.24);
    this.particleMat = isLite
      ? new THREE.MeshLambertMaterial()
      : new THREE.MeshStandardMaterial({ roughness: 0.5, metalness: 0.05 });
    this.particleMesh = new THREE.InstancedMesh(this.particleGeo, this.particleMat, this.maxParticles);
    this.particleMesh.frustumCulled = false;
    this.particleMesh.count = 0;
    this.scene.add(this.particleMesh);

    this.rebuildPlayerRigs(engine);

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }
  }

  public resize(width: number, height: number) {
    if (this.disposed) return;
    this.camera.aspect = width / Math.max(1, height);
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
  }

  public rebuildPlayerRigs(engine: FootballEngine) {
    const key = `${engine.homeTeam.id}:${engine.awayTeam.id}:${engine.players.length}`;
    if (key === this.lastTeamKey && this.playerRigs.size === engine.players.length) {
      return;
    }
    this.lastTeamKey = key;

    this.playerRigs.forEach((rig) => {
      this.playersGroup.remove(rig.root);
      rig.disposables.forEach((d) => d.dispose());
    });
    this.playerRigs.clear();

    const isLite = this.quality === 'lite';
    const enableShadows = !isLite && !this.isSoftwareGl;

    for (const p of engine.players) {
      const team = p.team === 'home' ? engine.homeTeam : engine.awayTeam;
      const rig = buildPlayerRig(p, team, this.shadowTex, enableShadows, isLite);
      this.playersGroup.add(rig.root);
      this.playerRigs.set(p.id, rig);
    }
  }

  public updateAndRender(engine: FootballEngine, dt: number) {
    if (this.disposed) return;

    this.frameCounter++;
    this.rebuildPlayerRigs(engine);

    const time = engine.getCrowdTime();
    if (this.quality !== 'lite' || this.frameCounter % 2 === 0 || engine.netShakeLeft > 0 || engine.netShakeRight > 0) {
      animateStadium(
        this.stadium,
        time,
        engine.phase === 'GOAL',
        engine.netShakeLeft,
        engine.netShakeRight
      );
    }

    this.updateCamera(engine, dt, time);

    const celState: CelebrationState | undefined =
      engine.phase === 'GOAL' && engine.goalBanner
        ? {
            active: true,
            scorerId: engine.goalBanner.scorerId,
            winningTeam: engine.goalBanner.team,
            celebration: engine.goalBanner.celebration,
            elapsed: Math.max(0, GOAL_CELEBRATION_DURATION - engine.goalTimer),
          }
        : undefined;

    for (const p of engine.players) {
      const rig = this.playerRigs.get(p.id);
      if (!rig) continue;
      const isActive = p.id === engine.activePlayerId && engine.phase !== 'TITLE';
      const charge = isActive && engine.isChargingShot ? engine.shotCharge : 0;
      syncPlayerRig(rig, p, isActive, charge, time, this.camera.quaternion, celState);
    }

    syncBallRig(this.ballRig, engine.ball, dt);

    let pCount = 0;
    for (let i = 0; i < engine.particles.length && pCount < this.maxParticles; i++) {
      const pt = engine.particles[i];
      if (pt.kind === 'ring') continue;

      const wx = (pt.x - PITCH_W / 2) * WORLD_SCALE;
      const wz = (pt.y - PITCH_H / 2) * WORLD_SCALE;
      const wy = Math.max(0.08, pt.z * WORLD_SCALE);

      _dummy.position.set(wx, wy, wz);
      if (pt.kind === 'confetti') {
        _dummy.rotation.set(pt.life * 9, pt.life * 6, pt.life * 5);
        _dummy.scale.setScalar(Math.max(0.4, pt.size * 0.22));
      } else {
        _dummy.rotation.set(0, pt.life * 4, 0);
        _dummy.scale.setScalar(Math.max(0.3, pt.size * 0.16 * pt.alpha));
      }
      _dummy.updateMatrix();
      this.particleMesh.setMatrixAt(pCount, _dummy.matrix);
      _color.set(pt.color);
      this.particleMesh.setColorAt(pCount, _color);
      pCount++;
    }
    this.particleMesh.count = pCount;
    this.particleMesh.instanceMatrix.needsUpdate = true;
    if (this.particleMesh.instanceColor) this.particleMesh.instanceColor.needsUpdate = true;

    this.renderer.render(this.scene, this.camera);
  }

  private updateCamera(engine: FootballEngine, dt: number, time: number) {
    if (engine.phase === 'TITLE') {
      const orbitX = Math.sin(time * 0.22) * 14;
      const orbitZ = 25 + Math.cos(time * 0.18) * 3;
      _targetPos.set(orbitX, 17.5, orbitZ);
      _targetLook.set(orbitX * 0.35, 1.0, -1.5);
    } else if (engine.phase === 'GOAL' && engine.goalBanner) {
      const scorer = engine.players.find((p) => p.id === engine.goalBanner?.scorerId);
      const sx = ((scorer ? scorer.x : engine.camX) - PITCH_W / 2) * WORLD_SCALE;
      const sz = ((scorer ? scorer.y : engine.camY) - PITCH_H / 2) * WORLD_SCALE;
      const shakeX = engine.cameraShake > 0 ? (Math.random() - 0.5) * 0.65 * engine.cameraShake : 0;
      const shakeY = engine.cameraShake > 0 ? (Math.random() - 0.5) * 0.45 * engine.cameraShake : 0;
      _targetPos.set(sx + shakeX, 8.8 + shakeY, sz + 11.8);
      _targetLook.set(sx, 1.4, sz);
    } else {
      const focusX = (engine.camX - PITCH_W / 2) * WORLD_SCALE;
      const focusZ = (engine.camY - PITCH_H / 2) * WORLD_SCALE;

      let camHeight = 20.5;
      let camDistZ = 25.5;
      let xFollow = 0.72;
      let zFollow = 0.55;

      if (this.cameraPreset === 'close') {
        camHeight = 14.5;
        camDistZ = 18.0;
        xFollow = 0.88;
        zFollow = 0.72;
      } else if (this.cameraPreset === 'wide') {
        camHeight = 28.5;
        camDistZ = 34.5;
        xFollow = 0.45;
        zFollow = 0.35;
      }

      const shakeX = engine.cameraShake > 0 ? (Math.random() - 0.5) * 0.7 * engine.cameraShake : 0;
      const shakeY = engine.cameraShake > 0 ? (Math.random() - 0.5) * 0.5 * engine.cameraShake : 0;

      _targetPos.set(
        focusX * xFollow + shakeX,
        camHeight + shakeY,
        focusZ * zFollow + camDistZ
      );
      _targetLook.set(focusX * 0.82, 0.8, focusZ * 0.68);
    }

    const lambda = engine.phase === 'TITLE' ? 3.5 : engine.phase === 'GOAL' ? 5.2 : 6.8;
    this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, _targetPos.x, lambda, dt);
    this.camera.position.y = THREE.MathUtils.damp(this.camera.position.y, _targetPos.y, lambda, dt);
    this.camera.position.z = THREE.MathUtils.damp(this.camera.position.z, _targetPos.z, lambda, dt);

    this.camLook.x = THREE.MathUtils.damp(this.camLook.x, _targetLook.x, lambda, dt);
    this.camLook.y = THREE.MathUtils.damp(this.camLook.y, _targetLook.y, lambda, dt);
    this.camLook.z = THREE.MathUtils.damp(this.camLook.z, _targetLook.z, lambda, dt);

    this.camera.lookAt(this.camLook);
  }

  public afterSoftwareDraw(cb: () => number): number {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (!gl || typeof gl.fenceSync !== 'function') {
      return window.setTimeout(cb, 80);
    }
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) return;
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        window.setTimeout(cb, 80);
      }
    };
    return window.setTimeout(poll, 5);
  }

  public dispose() {
    this.disposed = true;
    this.stadium.disposables.forEach((d) => d.dispose());
    this.ballRig.disposables.forEach((d) => d.dispose());
    this.playerRigs.forEach((rig) => rig.disposables.forEach((d) => d.dispose()));
    this.playerRigs.clear();
    this.shadowTex.dispose();
    this.particleGeo.dispose();
    this.particleMat.dispose();
    if (this.envRT) this.envRT.dispose();
    this.renderer.dispose();
    if (this.renderer.domElement.parentElement) {
      this.renderer.domElement.parentElement.removeChild(this.renderer.domElement);
    }
  }
}
