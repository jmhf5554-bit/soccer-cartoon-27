import { useCallback, useEffect, useRef, useState } from 'react';
import { soundEngine } from './game/audio';
import { FootballEngine } from './game/engine';
import { InputManager } from './game/input';
import { renderGame } from './game/renderer';
import { HudSnapshot, MatchConfig, TEAM_PRESETS } from './game/types';
import { FullTimeModal, GoalOverlay, PauseModal } from './components/Overlays';
import { ScoreboardHUD } from './components/ScoreboardHUD';
import { TitleScreen } from './components/TitleScreen';
import { TouchControls } from './components/TouchControls';

export default function App() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<FootballEngine | null>(null);
  const inputRef = useRef<InputManager | null>(null);

  if (!engineRef.current) {
    engineRef.current = new FootballEngine();
  }
  if (!inputRef.current) {
    inputRef.current = new InputManager();
  }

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

  useEffect(() => {
    const canvas = canvasRef.current;
    const engine = engineRef.current!;
    const inputManager = inputRef.current!;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let width = window.innerWidth;
    let height = window.innerHeight;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    window.addEventListener('resize', resize);

    let rafId = 0;
    let lastTime = performance.now();
    let hudSyncAccum = 0;
    let lastPhase = engine.phase;
    let lastHomeScore = 0;
    let lastAwayScore = 0;
    let lastPadConnected = false;

    const loop = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      const input = inputManager.poll();

      // Allow controller / keyboard navigation in menus!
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
      renderGame(ctx, engine, width, height);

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

      rafId = requestAnimationFrame(loop);
    };

    rafId = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      inputManager.destroy();
    };
  }, []);

  const homeTeam = TEAM_PRESETS.find((t) => t.id === config.homeTeamId) ?? TEAM_PRESETS[0];
  const awayTeam = TEAM_PRESETS.find((t) => t.id === config.awayTeamId) ?? TEAM_PRESETS[1];

  return (
    <main className="relative w-screen h-screen overflow-hidden bg-[#081C2E]">
      <canvas ref={canvasRef} className="block w-full h-full" />

      {hud.phase === 'TITLE' && (
        <TitleScreen
          config={config}
          onChangeConfig={handleChangeConfig}
          onStartMatch={handleStartMatch}
          controllerConnected={hud.controllerConnected}
          controllerName={hud.controllerName}
          muted={hud.muted}
          onToggleMute={handleToggleMute}
        />
      )}

      {hud.phase !== 'TITLE' && (
        <ScoreboardHUD
          hud={hud}
          homeTeam={homeTeam}
          awayTeam={awayTeam}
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
