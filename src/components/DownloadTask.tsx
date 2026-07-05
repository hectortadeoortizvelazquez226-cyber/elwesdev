/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { X, Download, ShieldCheck, FileText, Server, Laptop } from 'lucide-react';
import { gameAudio } from '../audio';

interface DownloadTaskProps {
  onComplete: () => void;
  onClose: () => void;
}

export default function DownloadTask({ onComplete, onClose }: DownloadTaskProps) {
  const [progress, setProgress] = useState(0);
  const [isDownloading, setIsDownloading] = useState(false);
  const [currentFile, setCurrentFile] = useState('');
  const [isDone, setIsDone] = useState(false);

  const files = [
    'map_telemetry_v2.dat',
    'oxygen_levels_log.txt',
    'reactor_core_diag.bin',
    'crew_manifest_secured.json',
    'shield_frequency_map.cfg',
    'engine_thrust_calibration.db'
  ];

  useEffect(() => {
    if (!isDownloading) return;

    let fileIndex = 0;
    setCurrentFile(files[0]);

    const interval = setInterval(() => {
      setProgress((prev) => {
        const next = prev + Math.floor(Math.random() * 4) + 2;
        if (next >= 100) {
          clearInterval(interval);
          setIsDone(true);
          gameAudio.playCableConnect();
          setTimeout(() => {
            onComplete();
          }, 1200);
          return 100;
        }

        // Change current file name periodically
        if (next > (fileIndex + 1) * 16 && fileIndex < files.length - 1) {
          fileIndex++;
          setCurrentFile(files[fileIndex]);
        }

        return next;
      });
    }, 100);

    return () => clearInterval(interval);
  }, [isDownloading]);

  const handleStart = () => {
    setIsDownloading(true);
    gameAudio.playClick();
  };

  return (
    <div
      id="download-task-overlay"
      className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 p-4 select-none"
    >
      <div className="relative bg-[#2D2D44] border-[8px] border-black rounded-[36px] w-full max-w-md overflow-hidden shadow-2xl flex flex-col">
        {/* Header bar */}
        <div className="bg-[#242438] px-6 py-4 flex items-center justify-between border-b-[6px] border-black">
          <div className="flex flex-col">
            <span className="text-[#FFC107] font-black tracking-tighter text-2xl uppercase italic text-stroke-sm drop-shadow-[0_2px_0_rgba(0,0,0,0.5)]">
              DESCARGAR DATOS
            </span>
            <span className="text-slate-300 text-xs font-black uppercase tracking-widest">
              TERMINAL DE ARCHIVO
            </span>
          </div>
          <button
            id="close-download-task-btn"
            onClick={onClose}
            className="bg-[#EF4444] hover:bg-[#F87171] border-4 border-black text-white p-1.5 rounded-xl shadow-[0_3px_0_black] active:translate-y-0.5 active:shadow-none transition cursor-pointer"
          >
            <X className="w-5 h-5 stroke-[4]" />
          </button>
        </div>

        {/* Content Box */}
        <div className="p-8 flex flex-col items-center justify-center space-y-6">
          {/* Animated visual flow */}
          <div className="flex items-center justify-between w-full px-4 py-3 bg-black/40 rounded-2xl border-4 border-black relative overflow-hidden">
            <div className="flex flex-col items-center space-y-1">
              <Server className="w-10 h-10 text-[#2196F3]" />
              <span className="text-[10px] font-black uppercase text-slate-400">HQ SERVER</span>
            </div>

            {/* Transfer dots */}
            <div className="flex-1 flex justify-around px-4">
              <div className={`w-3 h-3 rounded-full bg-[#FFC107] ${isDownloading && !isDone ? 'animate-bounce delay-75' : 'opacity-30'}`} />
              <div className={`w-3 h-3 rounded-full bg-[#FFC107] ${isDownloading && !isDone ? 'animate-bounce delay-150' : 'opacity-30'}`} />
              <div className={`w-3 h-3 rounded-full bg-[#FFC107] ${isDownloading && !isDone ? 'animate-bounce delay-300' : 'opacity-30'}`} />
            </div>

            <div className="flex flex-col items-center space-y-1">
              <Laptop className="w-10 h-10 text-[#4CAF50]" />
              <span className="text-[10px] font-black uppercase text-slate-400">TABLET</span>
            </div>
          </div>

          {/* Progress panel */}
          <div className="w-full bg-black/50 border-4 border-black p-5 rounded-2xl flex flex-col justify-center min-h-[140px] text-center">
            {isDone ? (
              <div className="flex flex-col items-center justify-center space-y-2 text-emerald-400 animate-pulse">
                <ShieldCheck className="w-12 h-12 stroke-[3]" />
                <span className="font-black uppercase tracking-wider text-lg">DESCARGA COMPLETA</span>
                <span className="text-xs text-slate-300">Sincronizando con la base de datos...</span>
              </div>
            ) : isDownloading ? (
              <div className="space-y-4">
                <div className="flex items-center justify-center gap-2 text-amber-400 font-bold text-xs uppercase tracking-widest animate-pulse">
                  <FileText className="w-4 h-4" /> {currentFile}
                </div>

                {/* Progress bar container */}
                <div className="w-full bg-slate-900 border-4 border-black rounded-xl h-8 overflow-hidden relative">
                  <div
                    className="h-full bg-gradient-to-r from-[#2196F3] to-[#4CAF50] transition-all duration-100"
                    style={{ width: `${progress}%` }}
                  />
                  <span className="absolute inset-0 flex items-center justify-center font-black text-sm text-white drop-shadow-[0_2px_0_black]">
                    {progress}%
                  </span>
                </div>

                <div className="text-[10px] text-slate-400 uppercase font-black tracking-widest animate-pulse">
                  DESCARGANDO... POR FAVOR ESPERE
                </div>
              </div>
            ) : (
              <div className="flex flex-col items-center space-y-3 py-2">
                <span className="text-slate-300 text-xs font-bold uppercase tracking-widest">
                  LISTO PARA DESCARGAR DATOS CRÍTICOS
                </span>
                <p className="text-slate-400 text-[10px] uppercase font-bold max-w-xs leading-relaxed">
                  Establece un enlace seguro con el servidor central para descargar telemetría.
                </p>
              </div>
            )}
          </div>

          {/* Action button */}
          {!isDownloading && (
            <button
              onClick={handleStart}
              className="w-full py-4 bg-[#FF6321] hover:bg-[#FF7D42] text-white border-[6px] border-black rounded-2xl shadow-[0_6px_0_#992E00] active:shadow-none active:translate-y-1.5 transition font-black uppercase text-md tracking-wider flex items-center justify-center gap-3 cursor-pointer"
            >
              <Download className="w-6 h-6 stroke-[3]" />
              Iniciar Descarga
            </button>
          )}

          {isDownloading && !isDone && (
            <div className="w-full text-center py-2 text-slate-500 font-black text-xs uppercase tracking-widest animate-pulse">
              NO CIERRES ESTA PANTALLA
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
