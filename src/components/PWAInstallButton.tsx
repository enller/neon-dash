import React, { useState } from 'react';
import { Download, Share, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

export const PWAInstallButton: React.FC = () => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  const handleClick = async () => {
    if (isInstallable) {
      await install();
      return;
    }
    setShowGuide(true);
  };

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900/90 hover:bg-slate-800 border border-slate-700/80 hover:border-cyan-400/50 text-xs font-semibold tracking-wide text-slate-200 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
      >
        <Download className="w-3.5 h-3.5 text-cyan-400" />
        <span>INSTALAR APP</span>
      </button>

      {showGuide && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="pwa-guide-title"
        >
          <div className="w-full max-w-sm rounded-xl bg-[#0D1425] border border-slate-700 p-5 shadow-2xl">
            <div className="flex items-center justify-between gap-3">
              <h3 id="pwa-guide-title" className="font-display text-base font-bold text-white">
                Instalar Neon Dash
              </h3>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                aria-label="Cerrar"
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="mt-3 text-sm text-slate-300 leading-relaxed space-y-2">
              {isIOS ? (
                <p>
                  En Safari, toca el botón{' '}
                  <strong className="inline-flex items-center gap-1 text-white">
                    <Share className="w-3.5 h-3.5 text-cyan-400" />
                    Compartir
                  </strong>{' '}
                  y luego selecciona{' '}
                  <strong className="text-cyan-300">Agregar a pantalla de inicio</strong>.
                </p>
              ) : (
                <p>
                  Abre el menú de tu navegador (o{' '}
                  <strong className="inline-flex items-center gap-1 text-white">
                    <Share className="w-3.5 h-3.5 text-cyan-400" />
                    Compartir
                  </strong>
                  ) y toca <strong className="text-cyan-300">Agregar a pantalla de inicio</strong>{' '}
                  para jugar a pantalla completa.
                </p>
              )}
            </div>

            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="mt-4 w-full rounded-lg bg-cyan-400 py-2.5 text-sm font-bold text-slate-950 hover:bg-cyan-300 transition-colors cursor-pointer"
            >
              Entendido
            </button>
          </div>
        </div>
      )}
    </>
  );
};
