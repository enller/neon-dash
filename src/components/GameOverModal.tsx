import React, { useEffect } from 'react';
import { Home, RotateCcw, Share2, Zap } from 'lucide-react';

interface GameOverModalProps {
  score: number;
  highScore: number;
  runCoins: number;
  isNewRecord: boolean;
  canRevive: boolean;
  onRevive: () => void;
  onRestart: () => void;
  onMenu: () => void;
  onShare: () => void;
}

export const GameOverModal: React.FC<GameOverModalProps> = ({
  score,
  highScore,
  runCoins,
  isNewRecord,
  canRevive,
  onRevive,
  onRestart,
  onMenu,
  onShare,
}) => {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'Enter') {
        e.preventDefault();
        onRestart();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onRestart]);

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#070B14]/80 backdrop-blur-md p-4">
      <div className="w-full max-w-md rounded-2xl bg-[#0B1222] border border-slate-800 p-6 sm:p-8 shadow-2xl">
        <div className="text-center">
          {isNewRecord ? (
            <p className="text-xs font-bold tracking-wider text-amber-300 uppercase">
              ¡Nuevo Récord Personal!
            </p>
          ) : (
            <p className="text-xs font-semibold tracking-wider text-rose-400 uppercase">
              Fin de la partida
            </p>
          )}
          <h2 className="mt-1 font-display text-3xl sm:text-4xl font-extrabold text-white tracking-tight">
            GAME OVER
          </h2>
        </div>

        {/* Metrics */}
        <div className="mt-6 grid grid-cols-3 gap-3 py-4 border-y border-slate-800/90 text-center">
          <div>
            <div className="text-xs text-slate-400">Puntuación</div>
            <div className="mt-1 font-mono-num text-xl sm:text-2xl font-bold text-white">
              {score} m
            </div>
          </div>
          <div>
            <div className="text-xs text-slate-400">Mejor</div>
            <div className="mt-1 font-mono-num text-xl sm:text-2xl font-bold text-cyan-300">
              {highScore} m
            </div>
          </div>
          <div>
            <div className="text-xs text-slate-400">Monedas</div>
            <div className="mt-1 font-mono-num text-xl sm:text-2xl font-bold text-amber-300">
              +{runCoins}
            </div>
          </div>
        </div>

        {/* Actions */}
        <div className="mt-6 flex flex-col gap-3">
          {canRevive && (
            <button
              type="button"
              onClick={onRevive}
              className="w-full inline-flex items-center justify-center gap-2 py-3.5 px-5 rounded-xl bg-emerald-400 hover:bg-emerald-300 text-slate-950 font-display text-base font-extrabold shadow-lg shadow-emerald-500/20 transition-transform active:scale-[0.98] whitespace-nowrap cursor-pointer"
            >
              <Zap className="w-5 h-5 fill-slate-950" />
              REVIVIR AQUÍ (1x por partida)
            </button>
          )}

          <button
            type="button"
            onClick={onRestart}
            className="w-full inline-flex items-center justify-center gap-2 py-3.5 px-5 rounded-xl bg-cyan-400 hover:bg-cyan-300 text-slate-950 font-display text-base font-extrabold transition-transform active:scale-[0.98] whitespace-nowrap cursor-pointer"
          >
            <RotateCcw className="w-4 h-4 stroke-[2.5]" />
            REINICIAR
          </button>

          <div className="grid grid-cols-2 gap-3 pt-1">
            <button
              type="button"
              onClick={onShare}
              className="inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-slate-800/90 hover:bg-slate-700 border border-slate-700 text-sm font-semibold text-slate-100 transition-colors whitespace-nowrap cursor-pointer"
            >
              <Share2 className="w-4 h-4 text-emerald-400" />
              Compartir
            </button>

            <button
              type="button"
              onClick={onMenu}
              className="inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-slate-800/90 hover:bg-slate-700 border border-slate-700 text-sm font-semibold text-slate-100 transition-colors whitespace-nowrap cursor-pointer"
            >
              <Home className="w-4 h-4 text-slate-300" />
              Inicio
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
