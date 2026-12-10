import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Coins, Palette, Play, Share2, Trophy, Volume2, VolumeX } from 'lucide-react';
import { synthAudio } from './audio/synthAudio';
import { GameCanvas } from './components/GameCanvas';
import { GameOverModal } from './components/GameOverModal';
import { PWAInstallButton } from './components/PWAInstallButton';
import { ShopModal } from './components/ShopModal';
import { SkinPreview } from './components/SkinPreview';
import { triggerMonetagDirectLink } from './config/monetag';
import { SKINS } from './data/skins';
import { GamePhase, SaveData, SkinDefinition } from './types/game';
import { loadSaveData, persistSaveData } from './utils/storage';

export default function App() {
  const [saveData, setSaveData] = useState<SaveData>(() => loadSaveData());
  const [phase, setPhase] = useState<GamePhase>('MENU');
  const [runKey, setRunKey] = useState(1);
  const [reviveSignal, setReviveSignal] = useState(0);

  const [score, setScore] = useState(0);
  const [speedMultiplier, setSpeedMultiplier] = useState(1.0);
  const [paletteName, setPaletteName] = useState('Nivel 1 · Ciudad Neón');
  const [runCoins, setRunCoins] = useState(0);
  const [hasRevivedThisRun, setHasRevivedThisRun] = useState(false);
  const [isNewRecord, setIsNewRecord] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const prevRunCoinsRef = useRef(0);
  const toastTimerRef = useRef<number | null>(null);

  // Sync mute state with Web Audio synth
  useEffect(() => {
    synthAudio.setMuted(saveData.isMuted);
  }, [saveData.isMuted]);

  // Persist saveData automatically
  useEffect(() => {
    persistSaveData(saveData);
  }, [saveData]);

  // Cleanup music on unmount
  useEffect(() => {
    return () => {
      synthAudio.stopMusic();
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  const selectedSkin = useMemo(() => {
    return SKINS.find((s) => s.id === saveData.selectedSkinId) || SKINS[0];
  }, [saveData.selectedSkinId]);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToastMessage(null);
    }, 2800);
  }, []);

  const startNewRun = useCallback(() => {
    prevRunCoinsRef.current = 0;
    setScore(0);
    setRunCoins(0);
    setSpeedMultiplier(1.0);
    setPaletteName('Nivel 1 · Ciudad Neón');
    setHasRevivedThisRun(false);
    setIsNewRecord(false);
    setRunKey((k) => k + 1);
    setPhase('PLAYING');
    synthAudio.startMusic();
  }, []);

  const handleToggleMute = useCallback(() => {
    setSaveData((prev) => {
      const nextMuted = !prev.isMuted;
      synthAudio.setMuted(nextMuted);
      return { ...prev, isMuted: nextMuted };
    });
  }, []);

  const handleScoreChange = useCallback(
    (meters: number, speed: number, zone: string) => {
      setScore(meters);
      setSpeedMultiplier(speed);
      setPaletteName(zone);
    },
    []
  );

  const handleCoinCollected = useCallback((totalRunCoins: number) => {
    const delta = Math.max(0, totalRunCoins - prevRunCoinsRef.current);
    prevRunCoinsRef.current = totalRunCoins;
    setRunCoins(totalRunCoins);
    if (delta > 0) {
      setSaveData((prev) => ({ ...prev, coins: prev.coins + delta }));
    }
  }, []);

  const handleGameOver = useCallback(
    (finalMeters: number, finalRunCoins: number) => {
      synthAudio.stopMusic();
      setScore(finalMeters);
      setRunCoins(finalRunCoins);
      setSaveData((prev) => {
        if (finalMeters > prev.highScore) {
          setIsNewRecord(true);
          window.setTimeout(() => synthAudio.playNewRecord(), 260);
          return { ...prev, highScore: finalMeters };
        }
        setIsNewRecord(false);
        return prev;
      });
      setPhase('GAME_OVER');
    },
    []
  );

  const handleRevive = useCallback(() => {
    if (hasRevivedThisRun) return;
    triggerMonetagDirectLink();
    setHasRevivedThisRun(true);
    setReviveSignal((s) => s + 1);
    setPhase('PLAYING');
    synthAudio.startMusic();
  }, [hasRevivedThisRun]);

  const handleBuySkin = useCallback(
    (skin: SkinDefinition) => {
      setSaveData((prev) => {
        if (prev.unlockedSkins.includes(skin.id) || prev.coins < skin.price) {
          return prev;
        }
        synthAudio.playUnlock();
        return {
          ...prev,
          coins: prev.coins - skin.price,
          unlockedSkins: [...prev.unlockedSkins, skin.id],
          selectedSkinId: skin.id,
        };
      });
      showToast(`Skin "${skin.name}" desbloqueada y equipada`);
    },
    [showToast]
  );

  const handleUnlockFreeSkin = useCallback(
    (skin: SkinDefinition) => {
      triggerMonetagDirectLink();
      synthAudio.playUnlock();
      setSaveData((prev) => {
        const nextUnlocked = prev.unlockedSkins.includes(skin.id)
          ? prev.unlockedSkins
          : [...prev.unlockedSkins, skin.id];
        return {
          ...prev,
          unlockedSkins: nextUnlocked,
          selectedSkinId: skin.id,
        };
      });
      showToast(`¡"${skin.name}" desbloqueada gratis!`);
    },
    [showToast]
  );

  const handleSelectSkin = useCallback((skinId: string) => {
    setSaveData((prev) => ({ ...prev, selectedSkinId: skinId }));
  }, []);

  const handleShareRecord = useCallback(
    async (scoreToShare?: number) => {
      const best = Math.max(saveData.highScore, scoreToShare ?? 0);
      const gameUrl = typeof window !== 'undefined' ? window.location.href : '';
      const message = `¡Llegué a ${best} metros en Neon Dash! ⚡🎮 ¿Crees que puedes superar mi récord? Juega gratis aquí: ${gameUrl}`;

      let copied = false;
      try {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          await navigator.clipboard.writeText(message);
          copied = true;
        }
      } catch {
        copied = false;
      }

      if (!copied) {
        try {
          const ta = document.createElement('textarea');
          ta.value = message;
          ta.style.position = 'fixed';
          ta.style.opacity = '0';
          document.body.appendChild(ta);
          ta.select();
          document.execCommand('copy');
          document.body.removeChild(ta);
          copied = true;
        } catch {
          copied = false;
        }
      }

      if (copied) {
        showToast('¡Mensaje copiado! Pégalo en WhatsApp para retar a tus amigos');
      } else {
        showToast('No se pudo copiar automáticamente');
      }
    },
    [saveData.highScore, showToast]
  );

  return (
    <main className="relative w-full h-full overflow-hidden bg-[#070B14] text-slate-50">
      {/* Fullscreen 60 FPS Canvas */}
      <GameCanvas
        phase={phase}
        skin={selectedSkin}
        runKey={runKey}
        reviveSignal={reviveSignal}
        onScoreChange={handleScoreChange}
        onCoinCollected={handleCoinCollected}
        onGameOver={handleGameOver}
      />

      {/* Top Floating HUD during Gameplay */}
      {phase === 'PLAYING' && (
        <header className="pointer-events-none fixed top-0 inset-x-0 z-20 flex items-center justify-between px-4 sm:px-6 py-3.5">
          <div className="flex items-baseline gap-3">
            <span className="font-mono-num text-2xl sm:text-3xl font-bold text-white drop-shadow">
              {score} m
            </span>
            <span className="text-xs font-medium text-slate-300 truncate max-w-[180px] sm:max-w-none">
              {paletteName} · x{speedMultiplier.toFixed(2)}
            </span>
          </div>

          <div className="pointer-events-auto flex items-center gap-3">
            <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0B1222]/80 border border-slate-800 font-mono-num text-sm font-bold text-amber-300">
              <Coins className="w-4 h-4 text-amber-400" />
              <span>{saveData.coins}</span>
            </div>

            <button
              type="button"
              onClick={handleToggleMute}
              aria-label={saveData.isMuted ? 'Activar sonido' : 'Silenciar sonido'}
              className="p-2.5 rounded-lg bg-[#0B1222]/80 hover:bg-slate-800 border border-slate-800 text-slate-200 transition-colors cursor-pointer"
            >
              {saveData.isMuted ? (
                <VolumeX className="w-4 h-4 text-rose-400" />
              ) : (
                <Volume2 className="w-4 h-4 text-cyan-300" />
              )}
            </button>
          </div>
        </header>
      )}

      {/* Clean Home Screen */}
      {phase === 'MENU' && (
        <div className="fixed inset-0 z-20 flex flex-col justify-between bg-gradient-to-b from-[#070B14]/75 via-[#070B14]/65 to-[#070B14]/88 p-4 sm:p-6">
          {/* Top Utility Bar */}
          <div className="w-full max-w-4xl mx-auto flex items-center justify-between gap-3">
            <PWAInstallButton />
            <div className="ml-auto flex items-center gap-3">
              <button
                type="button"
                onClick={handleToggleMute}
                aria-label={saveData.isMuted ? 'Activar sonido' : 'Silenciar sonido'}
                className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-slate-900/90 hover:bg-slate-800 border border-slate-700/80 text-xs font-semibold text-slate-200 transition-colors whitespace-nowrap cursor-pointer"
              >
                {saveData.isMuted ? (
                  <>
                    <VolumeX className="w-4 h-4 text-rose-400" />
                    <span>Silenciado</span>
                  </>
                ) : (
                  <>
                    <Volume2 className="w-4 h-4 text-cyan-300" />
                    <span>Sonido</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Main Focal Centerpiece */}
          <div className="w-full max-w-lg mx-auto flex flex-col items-center text-center my-auto">
            <div className="mb-3">
              <SkinPreview skin={selectedSkin} size={68} />
            </div>

            <h1 className="font-display text-5xl sm:text-6xl font-extrabold tracking-tight text-white drop-shadow-lg">
              NEON DASH
            </h1>

            <p className="mt-2.5 text-sm sm:text-base text-slate-300 max-w-md text-balance">
              Toca la pantalla o pulsa Espacio para saltar obstáculos al ritmo electrónico.
            </p>

            {/* Unboxed Stats Row */}
            <div className="mt-5 flex items-center justify-center gap-5 text-sm sm:text-base">
              <div className="inline-flex items-center gap-2 text-slate-200">
                <Trophy className="w-4 h-4 text-cyan-400" />
                <span className="text-slate-400">Récord:</span>
                <span className="font-mono-num font-bold text-white">{saveData.highScore} m</span>
              </div>
              <span className="text-slate-600" aria-hidden="true">
                ·
              </span>
              <div className="inline-flex items-center gap-2 text-slate-200">
                <Coins className="w-4 h-4 text-amber-400" />
                <span className="text-slate-400">Monedas:</span>
                <span className="font-mono-num font-bold text-amber-300">{saveData.coins}</span>
              </div>
            </div>

            {/* Primary & Secondary Action Buttons */}
            <div className="mt-8 w-full flex flex-col gap-3">
              <button
                type="button"
                onClick={startNewRun}
                className="w-full inline-flex items-center justify-center gap-2.5 py-4 px-6 rounded-xl bg-cyan-400 hover:bg-cyan-300 text-slate-950 font-display text-lg font-extrabold tracking-wide shadow-lg shadow-cyan-500/20 transition-transform active:scale-[0.98] whitespace-nowrap cursor-pointer"
              >
                <Play className="w-5 h-5 fill-slate-950" />
                JUGAR
              </button>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setPhase('SHOP')}
                  className="inline-flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-[#0D1629]/95 hover:bg-slate-800 border border-slate-700 text-sm font-bold text-white transition-colors whitespace-nowrap cursor-pointer"
                >
                  <Palette className="w-4 h-4 text-cyan-300" />
                  TIENDA DE SKINS
                </button>

                <button
                  type="button"
                  onClick={() => handleShareRecord()}
                  className="inline-flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-[#0D1629]/95 hover:bg-slate-800 border border-slate-700 text-sm font-bold text-white transition-colors whitespace-nowrap cursor-pointer"
                >
                  <Share2 className="w-4 h-4 text-emerald-400" />
                  COMPARTIR RÉCORD
                </button>
              </div>
            </div>
          </div>

          {/* Quiet Footer Hint */}
          <div className="text-center text-xs text-slate-400">
            Mantén pulsado para saltos consecutivos · Nuevo nivel y escenario cada 250 m
          </div>
        </div>
      )}

      {/* Skin Shop Screen */}
      {phase === 'SHOP' && (
        <ShopModal
          coins={saveData.coins}
          unlockedSkins={saveData.unlockedSkins}
          selectedSkinId={saveData.selectedSkinId}
          onSelectSkin={handleSelectSkin}
          onBuySkin={handleBuySkin}
          onUnlockFreeSkin={handleUnlockFreeSkin}
          onClose={() => setPhase('MENU')}
        />
      )}

      {/* Game Over Screen */}
      {phase === 'GAME_OVER' && (
        <GameOverModal
          score={score}
          highScore={saveData.highScore}
          runCoins={runCoins}
          isNewRecord={isNewRecord}
          canRevive={!hasRevivedThisRun}
          onRevive={handleRevive}
          onRestart={startNewRun}
          onMenu={() => setPhase('MENU')}
          onShare={() => handleShareRecord(score)}
        />
      )}

      {/* Non-blocking Feedback Toast */}
      {toastMessage && (
        <div
          role="status"
          className="fixed bottom-5 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-xl bg-slate-900/95 border border-cyan-400/50 text-xs sm:text-sm font-semibold text-cyan-200 shadow-xl whitespace-nowrap"
        >
          {toastMessage}
        </div>
      )}
    </main>
  );
}
