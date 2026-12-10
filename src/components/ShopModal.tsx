import React from 'react';
import { ArrowLeft, Check, Coins, Unlock } from 'lucide-react';
import { SKINS } from '../data/skins';
import { SkinDefinition } from '../types/game';
import { SkinPreview } from './SkinPreview';

interface ShopModalProps {
  coins: number;
  unlockedSkins: string[];
  selectedSkinId: string;
  onSelectSkin: (skinId: string) => void;
  onBuySkin: (skin: SkinDefinition) => void;
  onUnlockFreeSkin: (skin: SkinDefinition) => void;
  onClose: () => void;
}

export const ShopModal: React.FC<ShopModalProps> = ({
  coins,
  unlockedSkins,
  selectedSkinId,
  onSelectSkin,
  onBuySkin,
  onUnlockFreeSkin,
  onClose,
}) => {
  return (
    <div className="fixed inset-0 z-30 flex flex-col bg-[#070B14]/92 backdrop-blur-md">
      {/* Header */}
      <header className="w-full max-w-5xl mx-auto px-4 sm:px-6 py-4 flex items-center justify-between gap-4 border-b border-slate-800/80">
        <button
          type="button"
          onClick={onClose}
          className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-slate-800/90 hover:bg-slate-700 border border-slate-700 text-sm font-semibold text-slate-100 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          Volver
        </button>

        <h2 className="font-display text-lg sm:text-2xl font-extrabold tracking-tight text-white text-center truncate">
          TIENDA DE SKINS
        </h2>

        <div className="inline-flex items-center gap-2 text-amber-300 font-mono-num text-sm sm:text-base font-bold whitespace-nowrap shrink-0">
          <Coins className="w-4 h-4 text-amber-400" />
          <span>{coins}</span>
        </div>
      </header>

      {/* Skin Grid */}
      <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-6">
        <div className="w-full max-w-5xl mx-auto grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {SKINS.map((skin) => {
            const isUnlocked = unlockedSkins.includes(skin.id);
            const isSelected = selectedSkinId === skin.id;
            const canAfford = coins >= skin.price;

            return (
              <div
                key={skin.id}
                className={`flex flex-col justify-between p-4 rounded-xl border transition-colors ${
                  isSelected
                    ? 'bg-[#0F1B33] border-cyan-400/70'
                    : 'bg-[#0B1222]/90 border-slate-800 hover:border-slate-700'
                }`}
              >
                <div className="flex items-center gap-4">
                  <div className="w-16 h-16 flex items-center justify-center rounded-lg bg-[#070B14] border border-slate-800/80 shrink-0">
                    <SkinPreview skin={skin} size={40} />
                  </div>

                  <div className="min-w-0 flex-1">
                    <h3 className="font-display text-base font-bold text-white truncate">
                      {skin.name}
                    </h3>
                    <p className="mt-0.5 text-xs text-slate-400">
                      {isSelected ? (
                        <span className="text-cyan-300 font-semibold">Equipada ahora</span>
                      ) : isUnlocked ? (
                        <span className="text-emerald-400 font-medium">Desbloqueada</span>
                      ) : (
                        <span className="font-mono-num text-amber-300 font-semibold">
                          Precio: {skin.price} monedas
                        </span>
                      )}
                    </p>
                  </div>
                </div>

                <div className="mt-4 flex flex-col gap-2">
                  {isUnlocked ? (
                    <button
                      type="button"
                      onClick={() => onSelectSkin(skin.id)}
                      disabled={isSelected}
                      className={`w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg text-sm font-bold transition-colors whitespace-nowrap cursor-pointer ${
                        isSelected
                          ? 'bg-cyan-400/15 text-cyan-300 border border-cyan-400/40 cursor-default'
                          : 'bg-slate-800 hover:bg-slate-700 text-white border border-slate-700'
                      }`}
                    >
                      {isSelected && <Check className="w-4 h-4" />}
                      {isSelected ? 'Equipada' : 'Equipar'}
                    </button>
                  ) : (
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => onBuySkin(skin)}
                        disabled={!canAfford}
                        className={`inline-flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-lg text-xs font-bold transition-colors whitespace-nowrap ${
                          canAfford
                            ? 'bg-amber-400 hover:bg-amber-300 text-slate-950 cursor-pointer'
                            : 'bg-slate-800/70 text-slate-500 border border-slate-800 cursor-not-allowed'
                        }`}
                      >
                        <Coins className="w-3.5 h-3.5 shrink-0" />
                        <span>{skin.price}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => onUnlockFreeSkin(skin)}
                        className="inline-flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-lg text-xs font-bold bg-emerald-400 hover:bg-emerald-300 text-slate-950 transition-colors whitespace-nowrap cursor-pointer"
                      >
                        <Unlock className="w-3.5 h-3.5 shrink-0" />
                        <span>Desbloquear Gratis</span>
                      </button>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
