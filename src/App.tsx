import { useCallback, useEffect, useRef, useState } from 'react';
import { soundEngine } from './game/audio';
import { FootballEngine } from './game/engine';
import { InputManager } from './game/input';
import { CameraPreset, QualityPreset, ThreeSceneController } from './game/three/SceneController';
import { HudSnapshot, MatchConfig, TEAM_PRESETS } from './game/types';
import { FullTimeModal, GoalOverlay, PauseModal } from './components/Overlays';
import { ScoreboardHUD } from './components/ScoreboardHUD';
import { TitleScreen } from './components/TitleScreen';
import { TouchControls } from './components/TouchControls';

const CAMERA_ORDER: CameraPreset[] = ['broadcast', 'close', 'wide'];

export default function App() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const sceneCtrlRef = useRef<ThreeSceneController | null>(null);
  const engineRef = useRef<FootballEngine | null>(null);
  const inputRef = useRef<InputManager | null>(null);

  if (!engineRef.current) {
    engineRef.current = new FootballEngine();
  }
  if (!inputRef.current) {
    inputRef.current = new InputManager();
  }

  const [webglError, setWebglError] = useState(false);
  const [quality, setQuality] = useState<QualityPreset>('lite');
  const [cameraPreset, setCameraPreset] = useState<CameraPreset>('broadcast');
  const cameraPresetRef = useRef<CameraPreset>('broadcast');
  cameraPresetRef.current = cameraPreset;

  const [config, setConfig] = useState<MatchConfig>({
    homeTeamId: 'celeste',
    awayTeamId: 'laranja',
    durationSeconds: 180,
    difficulty: 'normal',
  });

  const [hud, setHud] = useState<HudSnapshot>(() => ({
    phase: 'TITLE',
    timeRemaining: 180,
    homeScore: 0,
    awayScore: 0,
    stats: {
      homeGoals: 0,
      awayGoals: 0,
      homeShots: 0,
      awayShots: 0,
      homePossessionTicks: 0,
      awayPossessionTicks: 0,
    },
    goalBanner: null,
    shotCharge: 0,
    activePlayerName: 'JUNIOR',
    activePlayerStamina: 100,
    controllerConnected: false,
    controllerName: 'Nenhum controle detectado',
    inputMode: 'keyboard',
    muted: false,
  }));

  const configRef = useRef(config);
  configRef.current = config;

  const handleChangeConfig = useCallback((next: MatchConfig) => {
    setConfig(next);
    soundEngine.playUiTick();
    if (engineRef.current && engineRef.current.phase === 'TITLE') {
      engineRef.current.setupMatch(next, false);
    }
  }, []);

  const handleChangeQuality = useCallback((next: QualityPreset) => {
    setQuality(next);
    soundEngine.playUiTick();
  }, []);

  const handleStartMatch = useCallback(() => {
    if (!engineRef.current) return;
    soundEngine.unlock();
    engineRef.current.setupMatch(configRef.current, true);
  }, []);

  const handleResume = useCallback(() => {
    if (!engineRef.current) return;
    engineRef.current.phase = 'PLAYING';
    soundEngine.playUiTick();
  }, []);

  const handleRestart = useCallback(() => {
    if (!engineRef.current) return;
    engineRef.current.setupMatch(configRef.current, true);
  }, []);

  const handleBackToMenu = useCallback(() => {
    if (!engineRef.current) return;
    engineRef.current.setupMatch(configRef.current, false);
    soundEngine.playUiTick();
  }, []);

  const handlePause = useCallback(() => {
    if (!engineRef.current) return;
    if (engineRef.current.phase === 'PLAYING') {
      engineRef.current.phase = 'PAUSED';
      soundEngine.playUiTick();
    }
  }, []);

  const handleToggleMute = useCallback(() => {
    soundEngine.muted = !soundEngine.muted;
    setHud((prev) => ({ ...prev, muted: soundEngine.muted }));
  }, []);

  const handleCycleCamera = useCallback(() => {
    setCameraPreset((prev) => {
      const next = CAMERA_ORDER[(CAMERA_ORDER.indexOf(prev) + 1) % CAMERA_ORDER.length];
      if (sceneCtrlRef.current) {
        sceneCtrlRef.current.cameraPreset = next;
      }
      soundEngine.playUiTick();
      return next;
    });
  }, []);

  useEffect(() => {
    const container = mountRef.current;
    const engine = engineRef.current!;
    const inputManager = inputRef.current!;
    if (!container) return;

    let ctrl: ThreeSceneController;
    try {
      ctrl = new ThreeSceneController(container, engine, quality, () => setWebglError(true));
      ctrl.cameraPreset = cameraPresetRef.current;
      sceneCtrlRef.current = ctrl;
    } catch {
      setWebglError(true);
      return;
    }

    const handleResize = () => {
      ctrl.resize(window.innerWidth, window.innerHeight);
    };
    window.addEventListener('resize', handleResize);

    let frameId = 0;
    let disposed = false;
    let lastTime = performance.now();
    let hudSyncAccum = 0;
    let lastPhase = engine.phase;
    let lastHomeScore = 0;
    let lastAwayScore = 0;
    let lastPadConnected = false;

    const tick = (): number => {
      if (disposed) return 0;
      const now = performance.now();
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      const input = inputManager.poll();

      if (engine.phase === 'TITLE') {
        if (input.menuLeft || input.menuRight) {
          const idx = TEAM_PRESETS.findIndex((t) => t.id === configRef.current.homeTeamId);
          const dir = input.menuRight ? 1 : -1;
          const nextIdx = (idx + dir + TEAM_PRESETS.length) % TEAM_PRESETS.length;
          const nextId = TEAM_PRESETS[nextIdx].id;
          const updated: MatchConfig =
            nextId === configRef.current.awayTeamId
              ? { ...configRef.current, homeTeamId: nextId, awayTeamId: configRef.current.homeTeamId }
              : { ...configRef.current, homeTeamId: nextId };
          setConfig(updated);
          configRef.current = updated;
          engine.setupMatch(updated, false);
          soundEngine.playUiTick();
        } else if (input.menuConfirm) {
          soundEngine.unlock();
          engine.setupMatch(configRef.current, true);
        }
      } else if (engine.phase === 'PAUSED') {
        if (input.pauseJustPressed || input.menuConfirm) {
          engine.phase = 'PLAYING';
          soundEngine.playUiTick();
        } else if (input.menuBack) {
          engine.setupMatch(configRef.current, false);
          soundEngine.playUiTick();
        }
      } else if (engine.phase === 'FULL_TIME') {
        if (input.menuConfirm) {
          engine.setupMatch(configRef.current, true);
        } else if (input.menuBack) {
          engine.setupMatch(configRef.current, false);
          soundEngine.playUiTick();
        }
      }

      engine.step(dt, input);
      ctrl.updateAndRender(engine, dt);

      hudSyncAccum += dt;
      const discreteChanged =
        engine.phase !== lastPhase ||
        engine.stats.homeGoals !== lastHomeScore ||
        engine.stats.awayGoals !== lastAwayScore ||
        input.controllerConnected !== lastPadConnected;

      if (discreteChanged || hudSyncAccum >= 0.08) {
        hudSyncAccum = 0;
        lastPhase = engine.phase;
        lastHomeScore = engine.stats.homeGoals;
        lastAwayScore = engine.stats.awayGoals;
        lastPadConnected = input.controllerConnected;
        setHud(engine.getHudSnapshot(input));
      }

      if (ctrl.isSoftwareGl) {
        frameId = ctrl.afterSoftwareDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
      return frameId;
    };

    frameId = requestAnimationFrame(tick);

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      window.removeEventListener('resize', handleResize);
      ctrl.dispose();
      sceneCtrlRef.current = null;
    };
  }, [quality]);

  useEffect(() => {
    const inputManager = inputRef.current;
    return () => {
      inputManager?.destroy();
    };
  }, []);

  const homeTeam = TEAM_PRESETS.find((t) => t.id === config.homeTeamId) ?? TEAM_PRESETS[0];
  const awayTeam = TEAM_PRESETS.find((t) => t.id === config.awayTeamId) ?? TEAM_PRESETS[1];

  return (
    <main className="relative w-screen h-screen overflow-hidden bg-[#1D5CA8]">
      {/* Isolated WebGL mount container */}
      <div ref={mountRef} className="w-full h-full" />

      {webglError && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#0D2137] p-6 text-center">
          <div className="max-w-md rounded-3xl bg-slate-900 border border-white/15 p-6">
            <h2 className="font-display font-extrabold text-xl text-white">WebGL indisponível</h2>
            <p className="text-sm text-slate-300 mt-2">
              Seu navegador bloqueou ou perdeu o contexto 3D. Recarregue a página para iniciar o estádio 3D novamente.
            </p>
          </div>
        </div>
      )}

      {hud.phase === 'TITLE' && (
        <TitleScreen
          config={config}
          onChangeConfig={handleChangeConfig}
          onStartMatch={handleStartMatch}
          controllerConnected={hud.controllerConnected}
          controllerName={hud.controllerName}
          muted={hud.muted}
          onToggleMute={handleToggleMute}
          quality={quality}
          onChangeQuality={handleChangeQuality}
        />
      )}

      {hud.phase !== 'TITLE' && (
        <ScoreboardHUD
          hud={hud}
          homeTeam={homeTeam}
          awayTeam={awayTeam}
          cameraPreset={cameraPreset}
          onCycleCamera={handleCycleCamera}
          onPause={handlePause}
          onToggleMute={handleToggleMute}
        />
      )}

      {hud.phase === 'PLAYING' && inputRef.current && <TouchControls inputManager={inputRef.current} />}

      {hud.phase === 'GOAL' && hud.goalBanner && <GoalOverlay banner={hud.goalBanner} />}

      {hud.phase === 'PAUSED' && (
        <PauseModal onResume={handleResume} onRestart={handleRestart} onBackToMenu={handleBackToMenu} />
      )}

      {hud.phase === 'FULL_TIME' && (
        <FullTimeModal
          homeTeam={homeTeam}
          awayTeam={awayTeam}
          stats={hud.stats}
          onPlayAgain={handleRestart}
          onBackToMenu={handleBackToMenu}
        />
      )}
    </main>
  );
}
