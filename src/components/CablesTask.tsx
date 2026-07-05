/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import { X } from 'lucide-react';
import { gameAudio } from '../audio';

interface Node {
  id: string;
  color: 'red' | 'blue' | 'yellow';
  y: number; // local vertical percentage or pixel
  connected: boolean;
}

const COLOR_HEXMAP = {
  red: '#EF4444',
  blue: '#3B82F6',
  yellow: '#FBBF24',
};

const COLOR_GLOWMAP = {
  red: 'rgba(239, 68, 68, 0.4)',
  blue: 'rgba(59, 130, 246, 0.4)',
  yellow: 'rgba(251, 191, 36, 0.4)',
};

interface CablesTaskProps {
  onComplete: () => void;
  onClose: () => void;
}

export default function CablesTask({ onComplete, onClose }: CablesTaskProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  // Nodes with randomized vertical positions
  const [leftNodes, setLeftNodes] = useState<Node[]>([]);
  const [rightNodes, setRightNodes] = useState<Node[]>([]);

  // Dragging state
  const [draggingNode, setDraggingNode] = useState<{
    index: number;
    color: 'red' | 'blue' | 'yellow';
    startX: number;
    startY: number;
  } | null>(null);

  const [mousePos, setMousePos] = useState({ x: 0, y: 0 });
  const [connections, setConnections] = useState<Record<string, string>>({}); // Left color -> Right color (or vice versa)

  // Initialize randomized nodes
  useEffect(() => {
    const colors: ('red' | 'blue' | 'yellow')[] = ['red', 'blue', 'yellow'];
    
    // Shuffle helper
    const shuffle = <T,>(arr: T[]): T[] => {
      const copy = [...arr];
      for (let i = copy.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [copy[i], copy[j]] = [copy[j], copy[i]];
      }
      return copy;
    };

    const shuffledLeft = shuffle(colors).map((color, index) => ({
      id: `l_${color}`,
      color,
      y: 120 + index * 100, // vertical spacing
      connected: false,
    }));

    const shuffledRight = shuffle(colors).map((color, index) => ({
      id: `r_${color}`,
      color,
      y: 120 + index * 100,
      connected: false,
    }));

    setLeftNodes(shuffledLeft);
    setRightNodes(shuffledRight);
    gameAudio.playClick();
  }, []);

  // Sync canvas size and redraw
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Fixed internal size for perfect rendering
    canvas.width = 600;
    canvas.height = 450;

    const render = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      // Draw connections
      leftNodes.forEach((lnode) => {
        const isConnected = !!connections[lnode.color];
        ctx.save();
        ctx.lineWidth = 14;
        ctx.lineCap = 'round';

        if (isConnected) {
          // Connected cable: Draw beautiful catenary or straight line
          const rnode = rightNodes.find((rn) => rn.color === lnode.color);
          if (rnode) {
            ctx.strokeStyle = COLOR_HEXMAP[lnode.color];
            ctx.shadowColor = COLOR_GLOWMAP[lnode.color];
            ctx.shadowBlur = 10;
            ctx.beginPath();
            ctx.moveTo(80, lnode.y);
            // Draw slightly sagging cable for high fidelity feel
            ctx.bezierCurveTo(240, lnode.y + 40, 360, rnode.y + 40, 520, rnode.y);
            ctx.stroke();
          }
        } else if (draggingNode && draggingNode.color === lnode.color) {
          // Dragging cable
          ctx.strokeStyle = COLOR_HEXMAP[lnode.color];
          ctx.shadowColor = COLOR_GLOWMAP[lnode.color];
          ctx.shadowBlur = 10;
          ctx.beginPath();
          ctx.moveTo(80, lnode.y);
          // Curve towards current mouse position
          ctx.bezierCurveTo(
            (80 + mousePos.x) / 2,
            lnode.y + 20,
            (80 + mousePos.x) / 2,
            mousePos.y + 20,
            mousePos.x,
            mousePos.y
          );
          ctx.stroke();
        }
        ctx.restore();
      });
    };

    render();
  }, [leftNodes, rightNodes, connections, draggingNode, mousePos]);

  // Handle pointer down (Both touch and mouse)
  const handleStartDrag = (e: React.MouseEvent | React.TouchEvent, lnode: Node, index: number) => {
    if (connections[lnode.color]) return; // Already connected

    const rect = canvasRef.current?.getBoundingClientRect();
    if (!rect) return;

    const clientX = 'touches' in e ? e.touches[0].clientX : e.clientX;
    const clientY = 'touches' in e ? e.touches[0].clientY : e.clientY;

    const x = ((clientX - rect.left) / rect.width) * 600;
    const y = ((clientY - rect.top) / rect.height) * 450;

    setDraggingNode({
      index,
      color: lnode.color,
      startX: 80,
      startY: lnode.y,
    });
    setMousePos({ x, y });
  };

  // Handle pointer move
  const handleMove = (e: React.MouseEvent | React.TouchEvent) => {
    if (!draggingNode) return;

    const rect = canvasRef.current?.getBoundingClientRect();
    if (!rect) return;

    const clientX = 'touches' in e ? e.touches[0].clientX : e.touches[0] ? e.touches[0].clientX : (e as React.MouseEvent).clientX;
    const clientY = 'touches' in e ? e.touches[0].clientY : e.touches[0] ? e.touches[0].clientY : (e as React.MouseEvent).clientY;

    const x = ((clientX - rect.left) / rect.width) * 600;
    const y = ((clientY - rect.top) / rect.height) * 450;

    setMousePos({ x, y });
  };

  // Handle pointer up (connection check!)
  const handleEndDrag = (e: React.MouseEvent | React.TouchEvent) => {
    if (!draggingNode) return;

    const rect = canvasRef.current?.getBoundingClientRect();
    if (!rect) {
      setDraggingNode(null);
      return;
    }

    // Determine end release point
    let clientX = 0;
    let clientY = 0;

    if ('changedTouches' in e) {
      clientX = e.changedTouches[0].clientX;
      clientY = e.changedTouches[0].clientY;
    } else {
      clientX = e.clientX;
      clientY = e.clientY;
    }

    const x = ((clientX - rect.left) / rect.width) * 600;
    const y = ((clientY - rect.top) / rect.height) * 450;

    // Check if close to a right node
    let matchedNode: Node | null = null;
    rightNodes.forEach((rnode) => {
      // Right node is at X = 520, Y = rnode.y
      const dx = x - 520;
      const dy = y - rnode.y;
      const dist = Math.sqrt(dx * dx + dy * dy);
      if (dist < 45) {
        matchedNode = rnode;
      }
    });

    if (matchedNode) {
      const rnodeObj = matchedNode as Node;
      if (rnodeObj.color === draggingNode.color) {
        // MATCH!
        setConnections((prev) => {
          const next = { ...prev, [draggingNode.color]: rnodeObj.color };
          gameAudio.playCableConnect();

          // Check if all 3 connected
          if (Object.keys(next).length === 3) {
            setTimeout(() => {
              gameAudio.playTaskComplete();
              onComplete();
            }, 400);
          }
          return next;
        });
      } else {
        // Incorrect color connection
        gameAudio.playError();
      }
    } else {
      // Released in thin air
      gameAudio.playError();
    }

    setDraggingNode(null);
  };

  const completedCount = Object.keys(connections).length;

  return (
    <div
      id="cables-task-overlay"
      className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 p-4 select-none"
    >
      <div
        ref={containerRef}
        id="cables-task-panel"
        className="relative bg-[#2D2D44] border-[8px] border-black rounded-[36px] w-full max-w-xl overflow-hidden shadow-2xl flex flex-col"
        onMouseMove={handleMove}
        onTouchMove={handleMove}
        onMouseUp={handleEndDrag}
        onTouchEnd={handleEndDrag}
      >
        {/* Header bar */}
        <div className="bg-[#242438] px-6 py-4 flex items-center justify-between border-b-[6px] border-black">
          <div className="flex flex-col">
            <span className="text-[#FFC107] font-black tracking-tighter text-2xl uppercase italic text-stroke-sm drop-shadow-[0_2px_0_rgba(0,0,0,0.5)]">
              REPARAR CABLEADO
            </span>
            <span className="text-slate-300 text-xs font-black uppercase tracking-widest">
              CONEXIONES: {completedCount} / 3
            </span>
          </div>
          <button
            id="close-task-btn"
            onClick={onClose}
            className="bg-[#EF4444] hover:bg-[#F87171] border-4 border-black text-white p-1.5 rounded-xl shadow-[0_3px_0_black] active:translate-y-0.5 active:shadow-none transition cursor-pointer"
          >
            <X className="w-5 h-5 stroke-[4]" />
          </button>
        </div>

        {/* Board body */}
        <div className="relative bg-zinc-900 p-8 flex-1 flex justify-between h-[450px]">
          {/* Canvas for cable drawing */}
          <canvas
            ref={canvasRef}
            className="absolute inset-0 w-full h-full pointer-events-none"
          />

          {/* Left columns */}
          <div className="flex flex-col justify-around h-full z-10">
            {leftNodes.map((node, index) => {
              const isConnected = !!connections[node.color];
              return (
                <div
                  key={node.id}
                  className="flex items-center gap-4 cursor-pointer"
                  onMouseDown={(e) => handleStartDrag(e, node, index)}
                  onTouchStart={(e) => handleStartDrag(e, node, index)}
                >
                  <div
                    className="w-12 h-12 rounded-xl border-[5px] border-black flex items-center justify-center font-black text-white shadow-md transition transform active:scale-90"
                    style={{
                      backgroundColor: COLOR_HEXMAP[node.color],
                      borderColor: isConnected ? '#4CAF50' : '#000000',
                    }}
                  >
                    L
                  </div>
                  <div
                    className="w-5 h-7 border-[4px] border-black rounded-md shadow-sm"
                    style={{ backgroundColor: COLOR_HEXMAP[node.color] }}
                  />
                </div>
              );
            })}
          </div>

          {/* Center circuit details (visual only) */}
          <div className="flex-1 flex flex-col items-center justify-center opacity-10 pointer-events-none">
            <div className="border-[6px] border-slate-500 rounded-full w-24 h-24 flex items-center justify-center font-mono text-3xl font-black text-white">
              [+]
            </div>
            <div className="h-16 w-1 bg-slate-500 my-2" />
            <div className="w-16 h-4 bg-slate-500 rounded-sm" />
          </div>

          {/* Right columns */}
          <div className="flex flex-col justify-around h-full z-10">
            {rightNodes.map((node) => {
              const leftColorOfConnection = Object.keys(connections).find(
                (key) => connections[key] === node.color
              );
              const isConnected = !!leftColorOfConnection;
              return (
                <div key={node.id} className="flex items-center gap-4">
                  <div
                    className="w-5 h-7 border-[4px] border-black rounded-md shadow-sm"
                    style={{ backgroundColor: COLOR_HEXMAP[node.color] }}
                  />
                  <div
                    className="w-12 h-12 rounded-xl border-[5px] border-black flex items-center justify-center font-black text-white shadow-md transition"
                    style={{
                      backgroundColor: COLOR_HEXMAP[node.color],
                      borderColor: isConnected ? '#4CAF50' : '#000000',
                    }}
                  >
                    R
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Footer/Glow indicator */}
        <div className="bg-black border-t-[6px] border-black px-6 py-3 text-center text-xs font-black uppercase tracking-wider">
          {completedCount === 3 ? (
            <span className="text-[#4CAF50] animate-pulse">▲ CABLEADO COMPLETADO EXITOSAMENTE ▲</span>
          ) : (
            <span className="text-[#FFC107]">CONECTA LOS CABLES POR COINCIDENCIA DE COLOR</span>
          )}
        </div>
      </div>
    </div>
  );
}
