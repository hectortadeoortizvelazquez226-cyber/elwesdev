/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { X, Flame, ShieldAlert, CheckCircle, Zap, Eye } from 'lucide-react';
import { gameAudio } from '../audio';

interface MemoryTaskProps {
  onComplete: () => void;
  onClose: () => void;
}

interface Card {
  id: number;
  symbolId: number; // 1, 2, 3
  isFlipped: boolean;
  isMatched: boolean;
}

export default function MemoryTask({ onComplete, onClose }: MemoryTaskProps) {
  const [cards, setCards] = useState<Card[]>([]);
  const [flippedIds, setFlippedIds] = useState<number[]>([]);
  const [lockBoard, setLockBoard] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);

  // Initialize and shuffle cards
  useEffect(() => {
    // 3 symbols, 2 copies of each
    const symbolPool = [1, 1, 2, 2, 3, 3];
    // Shuffle
    const shuffled = symbolPool
      .map((symbolId, index) => ({
        id: index,
        symbolId,
        isFlipped: false,
        isMatched: false,
      }))
      .sort(() => Math.random() - 0.5);

    setCards(shuffled);
  }, []);

  const handleCardClick = (cardId: number) => {
    if (lockBoard || isSuccess) return;

    // Don't click already flipped/matched card
    const clickedCard = cards.find((c) => c.id === cardId);
    if (!clickedCard || clickedCard.isFlipped || clickedCard.isMatched) return;

    gameAudio.playClick();

    // Flip this card
    const updatedCards = cards.map((c) =>
      c.id === cardId ? { ...c, isFlipped: true } : c
    );
    setCards(updatedCards);

    const nextFlippedIds = [...flippedIds, cardId];
    setFlippedIds(nextFlippedIds);

    if (nextFlippedIds.length === 2) {
      setLockBoard(true);
      const [firstId, secondId] = nextFlippedIds;
      const firstCard = cards.find((c) => c.id === firstId)!;
      const secondCard = cards.find((c) => c.id === secondId)!;

      if (firstCard.symbolId === secondCard.symbolId) {
        // MATCH!
        setTimeout(() => {
          setCards((prev) =>
            prev.map((c) =>
              c.id === firstId || c.id === secondId
                ? { ...c, isMatched: true }
                : c
            )
          );
          setFlippedIds([]);
          setLockBoard(false);

          // Check if all matched
          const allMatched = updatedCards.every(
            (c) => c.isMatched || c.id === firstId || c.id === secondId
          );
          if (allMatched) {
            setIsSuccess(true);
            gameAudio.playCableConnect();
            setTimeout(() => {
              onComplete();
            }, 1200);
          }
        }, 400);
      } else {
        // NO MATCH, flip back
        setTimeout(() => {
          setCards((prev) =>
            prev.map((c) =>
              c.id === firstId || c.id === secondId
                ? { ...c, isFlipped: false }
                : c
            )
          );
          setFlippedIds([]);
          setLockBoard(false);
          gameAudio.playError();
        }, 800);
      }
    }
  };

  const renderIcon = (symbolId: number) => {
    switch (symbolId) {
      case 1:
        return <Flame className="w-10 h-10 text-red-500 stroke-[3]" />;
      case 2:
        return <ShieldAlert className="w-10 h-10 text-[#FFC107] stroke-[3]" />;
      case 3:
        return <CheckCircle className="w-10 h-10 text-[#4CAF50] stroke-[3]" />;
      default:
        return <Zap className="w-10 h-10 text-[#2196F3] stroke-[3]" />;
    }
  };

  return (
    <div
      id="memory-task-overlay"
      className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 p-4 select-none"
    >
      <div className="relative bg-[#2D2D44] border-[8px] border-black rounded-[36px] w-full max-w-md overflow-hidden shadow-2xl flex flex-col">
        {/* Header bar */}
        <div className="bg-[#242438] px-6 py-4 flex items-center justify-between border-b-[6px] border-black">
          <div className="flex flex-col">
            <span className="text-[#FFC107] font-black tracking-tighter text-2xl uppercase italic text-stroke-sm drop-shadow-[0_2px_0_rgba(0,0,0,0.5)]">
              REPARAR CIRCUITOS
            </span>
            <span className="text-slate-300 text-xs font-black uppercase tracking-widest">
              NÚCLEO DE MEMORIA
            </span>
          </div>
          <button
            id="close-memory-task-btn"
            onClick={onClose}
            className="bg-[#EF4444] hover:bg-[#F87171] border-4 border-black text-white p-1.5 rounded-xl shadow-[0_3px_0_black] active:translate-y-0.5 active:shadow-none transition cursor-pointer"
          >
            <X className="w-5 h-5 stroke-[4]" />
          </button>
        </div>

        {/* Content Box */}
        <div className="p-8 flex flex-col items-center justify-center space-y-6">
          <div className="text-center">
            <span className="text-slate-300 text-xs font-bold uppercase tracking-widest block mb-1">
              EMPAREJA LOS NODOS DE ENERGÍA
            </span>
            <span className="text-slate-400 text-[10px] uppercase font-bold max-w-xs block leading-relaxed mx-auto">
              Voltea los circuitos haciendo clic y une las fuentes del mismo tipo para estabilizar la tensión.
            </span>
          </div>

          {/* Cards Grid */}
          <div className="grid grid-cols-3 gap-4 w-full bg-black/40 border-4 border-black p-5 rounded-3xl relative">
            {/* Background PCB paths decorations */}
            <div className="absolute inset-4 border border-dashed border-slate-700/30 rounded-2xl pointer-events-none" />

            {cards.map((card) => {
              const showFace = card.isFlipped || card.isMatched;

              return (
                <div
                  key={card.id}
                  onClick={() => handleCardClick(card.id)}
                  className={`relative aspect-square w-full rounded-2xl border-4 border-black transition-all duration-300 transform active:scale-95 flex items-center justify-center cursor-pointer select-none ${
                    card.isMatched
                      ? 'bg-emerald-500/20 border-emerald-500/80'
                      : showFace
                      ? 'bg-[#242438] border-[#FFC107]'
                      : 'bg-[#FF6321] hover:bg-[#FF7D42] shadow-[0_4px_0_#992E00]'
                  }`}
                >
                  {showFace ? (
                    <div className="animate-fade-in">{renderIcon(card.symbolId)}</div>
                  ) : (
                    <Zap className="w-8 h-8 text-black opacity-40 stroke-[3]" />
                  )}
                </div>
              );
            })}
          </div>

          {/* Status Display panel */}
          <div className="w-full bg-black/50 border-4 border-black p-4 rounded-xl flex items-center justify-center text-center min-h-[56px]">
            {isSuccess ? (
              <div className="text-[#4CAF50] font-black uppercase text-sm tracking-widest animate-pulse flex items-center gap-2">
                <CheckCircle className="w-5 h-5 stroke-[3]" /> SISTEMA SANEADO Y CONECTADO
              </div>
            ) : (
              <div className="text-[#FFC107] font-black uppercase text-xs tracking-widest animate-pulse flex items-center gap-1.5">
                <Eye className="w-4 h-4 stroke-[3]" /> ANALIZANDO IMPULSOS ELÉCTRICOS...
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
