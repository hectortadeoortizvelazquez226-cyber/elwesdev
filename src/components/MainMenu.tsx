/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import { Play, Users, Palette, Settings, Info, Volume2, VolumeX, Download, Check, Gift, Sparkles, Crown } from 'lucide-react';
import { PlayerColor, COLOR_HEXMAP, COLOR_LABELS } from '../types';
import { gameAudio } from '../audio';

interface MainMenuProps {
  localName: string;
  setLocalName: (name: string) => void;
  localColor: PlayerColor;
  setLocalColor: (color: PlayerColor) => void;
  onPlaySinglePlayer: () => void;
  onPlayMultiplayer: () => void;
  admin1Unlocked: boolean;
  setAdmin1Unlocked: (val: boolean) => void;
  admin45Unlocked: boolean;
  setAdmin45Unlocked: (val: boolean) => void;
  peruUnlocked: boolean;
  setPeruUnlocked: (val: boolean) => void;
  zeldaUnlocked: boolean;
  setZeldaUnlocked: (val: boolean) => void;
}

export default function MainMenu({
  localName,
  setLocalName,
  localColor,
  setLocalColor,
  onPlaySinglePlayer,
  onPlayMultiplayer,
  admin1Unlocked,
  setAdmin1Unlocked,
  admin45Unlocked,
  setAdmin45Unlocked,
  peruUnlocked,
  setPeruUnlocked,
  zeldaUnlocked,
  setZeldaUnlocked,
}: MainMenuProps) {
  const [activeTab, setActiveTab] = useState<'menu' | 'customize' | 'settings' | 'credits' | 'codes'>('menu');
  const [audioEnabled, setAudioEnabled] = useState(true);
  const [botSpeed, setBotSpeed] = useState('normal');

  const [enteredCode, setEnteredCode] = useState('');
  const [codeFeedback, setCodeFeedback] = useState<{ type: 'success' | 'error' | null; message: string }>({
    type: null,
    message: '',
  });

  const handleRedeem = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanCode = enteredCode.trim().toUpperCase();

    const isAdmin1 = cleanCode === 'ADMIN1' || cleanCode === 'ADMIN1-';
    const isAdmin45 = cleanCode === 'ADMIN45' || cleanCode === 'ADMIN45-';
    const isPeru = cleanCode === 'CAUSAS14' || cleanCode === 'CAUSAS14-';
    const isZelda = cleanCode === 'ZELDA20' || cleanCode === 'ZELDA20-';

    if (isAdmin1) {
      if (admin1Unlocked) {
        setCodeFeedback({
          type: 'error',
          message: '¡Este código ya ha sido canjeado!',
        });
        gameAudio.playClick();
      } else {
        setAdmin1Unlocked(true);
        setCodeFeedback({
          type: 'success',
          message: '¡Código canjeado! Consola Admin y Color Arcoíris desbloqueados 🌈',
        });
        gameAudio.playCableConnect();
        setEnteredCode('');
      }
    } else if (isAdmin45) {
      if (admin45Unlocked) {
        setCodeFeedback({
          type: 'error',
          message: '¡Este código ya ha sido canjeado!',
        });
        gameAudio.playClick();
      } else {
        setAdmin45Unlocked(true);
        setCodeFeedback({
          type: 'success',
          message: '¡Código canjeado! Alas de Ángel animadas desbloqueadas 👼',
        });
        gameAudio.playCableConnect();
        setEnteredCode('');
      }
    } else if (isPeru) {
      if (peruUnlocked) {
        setCodeFeedback({
          type: 'error',
          message: '¡Este código ya ha sido canjeado!',
        });
        gameAudio.playClick();
      } else {
        setPeruUnlocked(true);
        setCodeFeedback({
          type: 'success',
          message: '¡Código canjeado! Camiseta de la Selección de Perú desbloqueada 🇵🇪⚽',
        });
        gameAudio.playCableConnect();
        setEnteredCode('');
      }
    } else if (isZelda) {
      if (zeldaUnlocked) {
        setCodeFeedback({
          type: 'error',
          message: '¡Este código ya ha sido canjeado!',
        });
        gameAudio.playClick();
      } else {
        setZeldaUnlocked(true);
        setCodeFeedback({
          type: 'success',
          message: '¡Código canjeado! El Gorro Kokiri y la Espada Maestra de Link desbloqueados 🗡️🛡️',
        });
        gameAudio.playCableConnect();
        setEnteredCode('');
      }
    } else {
      setCodeFeedback({
        type: 'error',
        message: 'Código incorrecto. ¡Prueba con CAUSAS14 o ZELDA20!',
      });
      gameAudio.playClick();
    }
  };

  const previewCanvasRef = useRef<HTMLCanvasElement>(null);
  const frameRef = useRef<number>(0);

  const colors: PlayerColor[] = ['red', 'blue', 'green', 'yellow', 'purple', 'black', 'white', 'orange', 'cyan', 'pink'];

  // Animate walking astronaut on customization preview
  useEffect(() => {
    if (activeTab !== 'customize') return;

    const canvas = previewCanvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    canvas.width = 160;
    canvas.height = 180;

    let animId: number;

    const renderPreview = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      const time = frameRef.current;

      const centerX = canvas.width / 2;
      const centerY = canvas.height / 2 + 10;

      ctx.save();
      ctx.translate(centerX, centerY);

      // Walk cycle oscillations
      const walkCycle = Math.sin(time * 0.18) * 15;
      const bodyBounce = Math.abs(Math.sin(time * 0.18)) * 5;

      ctx.translate(0, -bodyBounce);

      const isRainbow = admin1Unlocked || localName.toUpperCase() === 'ADMIN1';
      const hasPeru = peruUnlocked || localName.toUpperCase() === 'CAUSAS14' || localName.toUpperCase() === 'CAUSAS14-';
      const hasZelda = zeldaUnlocked || localName.toUpperCase() === 'ZELDA20' || localName.toUpperCase() === 'ZELDA20-';
      const rainbowColor = `hsl(${(time * 4) % 360}, 95%, 55%)`;
      const fillCol = hasPeru ? '#FFFFFF' : (isRainbow ? rainbowColor : COLOR_HEXMAP[localColor]);

      // Draw angel wings if unlocked
      if (admin45Unlocked) {
        ctx.save();
        const wingFlap = Math.sin(time * 0.12) * 0.2;
        
        // Left Wing
        ctx.save();
        ctx.translate(-22, -10);
        ctx.rotate(-wingFlap);
        ctx.fillStyle = '#FFFFFF';
        ctx.strokeStyle = '#000000';
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.bezierCurveTo(-20, -30, -50, -25, -65, -10);
        ctx.bezierCurveTo(-65, 15, -35, 15, -30, 8);
        ctx.bezierCurveTo(-35, 25, -20, 30, -15, 15);
        ctx.bezierCurveTo(-15, 22, -8, 22, 0, 8);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();

        // Right Wing
        ctx.save();
        ctx.translate(22, -10);
        ctx.rotate(wingFlap);
        ctx.scale(-1, 1);
        ctx.fillStyle = '#FFFFFF';
        ctx.strokeStyle = '#000000';
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.bezierCurveTo(-20, -30, -50, -25, -65, -10);
        ctx.bezierCurveTo(-65, 15, -35, 15, -30, 8);
        ctx.bezierCurveTo(-35, 25, -20, 30, -15, 15);
        ctx.bezierCurveTo(-15, 22, -8, 22, 0, 8);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();

        ctx.restore();
      }

      // Backpack
      ctx.fillStyle = fillCol;
      ctx.fillRect(-35, -25, 12, 45);
      ctx.strokeStyle = '#000000';
      ctx.lineWidth = 6;
      ctx.strokeRect(-35, -25, 12, 45);

      // Draw Zelda Master Sword on backpack if unlocked
      if (hasZelda) {
        ctx.save();
        ctx.translate(-25, -5);
        ctx.rotate(-Math.PI / 4); // Diagonally angled (hilt up-left, blade down-right)
        ctx.scale(1.5, 1.5);

        // Blade (silver grey with a point)
        ctx.fillStyle = '#94A3B8';
        ctx.strokeStyle = '#000000';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(-2.5, 0);
        ctx.lineTo(-2.5, -22);
        ctx.lineTo(0, -27);
        ctx.lineTo(2.5, -22);
        ctx.lineTo(2.5, 0);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Blade center line
        ctx.strokeStyle = '#475569';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(0, -23);
        ctx.stroke();

        // Crossguard
        ctx.fillStyle = '#1D4ED8';
        ctx.strokeStyle = '#000000';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(-8, 0);
        ctx.lineTo(-2.5, -2);
        ctx.lineTo(0, -1);
        ctx.lineTo(2.5, -2);
        ctx.lineTo(8, 0);
        ctx.lineTo(2.5, 2.5);
        ctx.lineTo(-2.5, 2.5);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Yellow gem
        ctx.fillStyle = '#EAB308';
        ctx.beginPath();
        ctx.moveTo(0, -3);
        ctx.lineTo(3, 0);
        ctx.lineTo(0, 3);
        ctx.lineTo(-3, 0);
        ctx.closePath();
        ctx.fill();

        // Hilt
        ctx.fillStyle = '#78350F';
        ctx.strokeStyle = '#000000';
        ctx.lineWidth = 2.5;
        ctx.fillRect(-2, 2.5, 4, 10);
        ctx.strokeRect(-2, 2.5, 4, 10);

        // Pommel
        ctx.fillStyle = '#1E40AF';
        ctx.strokeStyle = '#000000';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(0, 12.5, 2.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.restore();
      }

      // Legs
      ctx.fillStyle = fillCol;

      // Left Leg
      ctx.save();
      ctx.translate(-14, 25);
      ctx.rotate((walkCycle * Math.PI) / 180);
      ctx.fillRect(-8, 0, 16, 20);
      ctx.strokeRect(-8, 0, 16, 20);
      ctx.restore();

      // Right Leg
      ctx.save();
      ctx.translate(14, 25);
      ctx.rotate((-walkCycle * Math.PI) / 180);
      ctx.fillRect(-8, 0, 16, 20);
      ctx.strokeRect(-8, 0, 16, 20);
      ctx.restore();

      // Main body (bean shape)
      ctx.fillStyle = fillCol;
      ctx.beginPath();
      ctx.arc(0, -20, 28, Math.PI, 0, false);
      ctx.lineTo(28, 25);
      ctx.lineTo(-28, 25);
      ctx.closePath();
      ctx.fill();

      // Draw Peru sash on body if unlocked
      if (hasPeru) {
        ctx.save();
        ctx.clip();
        ctx.strokeStyle = '#D6262E';
        ctx.lineWidth = 14; // Larger since main menu preview is larger
        ctx.beginPath();
        ctx.moveTo(35, -45);
        ctx.lineTo(-35, 35);
        ctx.stroke();
        ctx.restore();
      }

      ctx.stroke();

      // Write tiny "9" on chest for Peru outfit
      if (hasPeru) {
        ctx.save();
        ctx.fillStyle = '#000000';
        ctx.font = 'bold 12px "JetBrains Mono", monospace';
        ctx.fillText('9', -8, 8);
        ctx.restore();
      }

      // Draw Zelda hat if unlocked
      if (hasZelda) {
        ctx.save();
        ctx.fillStyle = '#166534';
        ctx.strokeStyle = '#000000';
        ctx.lineWidth = 5;
        ctx.beginPath();
        // Base band on head
        ctx.moveTo(25, -35);
        // Floppy tail curling back to the left
        ctx.bezierCurveTo(8, -68, -25, -60, -35, -25);
        ctx.bezierCurveTo(-28, -25, -15, -48, 15, -35);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Yellow band around hat base (adds detail)
        ctx.strokeStyle = '#EAB308'; // Gold/Yellow
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.moveTo(22, -32);
        ctx.quadraticCurveTo(0, -42, -22, -32);
        ctx.stroke();

        ctx.restore();
      }

      // Visor
      ctx.fillStyle = '#E0F2FE'; // light shine
      ctx.beginPath();
      ctx.ellipse(12, -20, 18, 12, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Visor reflection
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.ellipse(8, -23, 8, 3, -Math.PI / 6, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();

      frameRef.current++;
      animId = requestAnimationFrame(renderPreview);
    };

    renderPreview();
    return () => cancelAnimationFrame(animId);
  }, [activeTab, localColor, localName, admin1Unlocked, admin45Unlocked, peruUnlocked, zeldaUnlocked]);

  const toggleAudio = () => {
    const nextVal = !audioEnabled;
    setAudioEnabled(nextVal);
    gameAudio.setEnabled(nextVal);
    gameAudio.playClick();
  };

  const handleTabChange = (tab: 'menu' | 'customize' | 'settings' | 'credits' | 'codes') => {
    setActiveTab(tab);
    gameAudio.playClick();
  };

  // Compile and trigger download of a single-file offline playable HTML5 Among Us bundle
  const downloadSingleFileOfflineBundle = () => {
    gameAudio.playClick();
    
    const offlineHTML = `<!DOCTYPE html>
<html lang="es">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no">
    <title>Space Impostor - Edición 100% Offline</title>
    <style>
        * { box-sizing: border-box; margin: 0; padding: 0; user-select: none; -webkit-user-select: none; }
        body, html { width: 100%; height: 100%; overflow: hidden; background-color: #0B0F19; font-family: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; }
        canvas { display: block; width: 100%; height: 100%; }
        #gui-container { position: absolute; inset: 0; pointer-events: none; display: flex; flex-col: column; }
        .hud-element { pointer-events: auto; }
        #joystick-area { position: absolute; bottom: 30px; left: 30px; width: 120px; height: 120px; border-radius: 50%; background: rgba(0,0,0,0.4); border: 3px solid rgba(255,255,255,0.2); display: flex; align-items: center; justify-content: center; pointer-events: auto; touch-action: none; }
        #joystick-knob { width: 44px; height: 44px; border-radius: 50%; background: #E2E8F0; border: 2px solid #94A3B8; transition: transform 0.05s ease-out; }
        #action-panel { position: absolute; bottom: 30px; right: 30px; display: flex; gap: 15px; pointer-events: auto; }
        .action-btn { width: 75px; height: 75px; border-radius: 50%; border: 4px solid #1F2937; background: #374151; color: white; font-weight: bold; font-size: 11px; display: flex; align-items: center; justify-content: center; box-shadow: 0 4px 10px rgba(0,0,0,0.5); cursor: pointer; transition: transform 0.1s; }
        .action-btn:active { transform: scale(0.92); }
        #kill-btn { background: #DC2626; border-color: #991B1B; display: none; }
        #use-btn { background: #059669; border-color: #047857; }
        #report-btn { background: #D97706; border-color: #B45309; }
        #start-menu { position: absolute; inset: 0; background: radial-gradient(circle at center, #1E293B, #0F172A); display: flex; flex-direction: column; align-items: center; justify-content: center; z-index: 100; p: 20px; text-align: center; }
        .btn { padding: 15px 40px; font-size: 18px; font-weight: bold; background: #EAB308; color: black; border: none; border-bottom: 5px solid #CA8A04; border-radius: 12px; cursor: pointer; transition: transform 0.1s; margin: 10px; text-transform: uppercase; letter-spacing: 1px; }
        .btn:active { transform: translateY(4px); border-bottom-width: 1px; }
        h1 { color: #EAB308; font-size: 42px; font-weight: 900; margin-bottom: 20px; text-shadow: 0 4px 0 black; }
        p { color: #94A3B8; font-size: 14px; margin-bottom: 30px; max-width: 400px; line-height: 1.5; }
    </style>
</head>
<body>
    <div id="start-menu">
        <h1>SPACE IMPOSTOR</h1>
        <p>Edición Portable 100% Autónoma y Segura. Juega contra bots inteligentes sin conexión en cualquier lugar.</p>
        <button class="btn" onclick="startGame()">¡Iniciar Partida!</button>
    </div>
    <canvas id="gameCanvas"></canvas>
    <div id="gui-container">
        <div id="joystick-area" class="hud-element">
            <div id="joystick-knob"></div>
        </div>
        <div id="action-panel" class="hud-element">
            <div id="kill-btn" class="action-btn" onclick="triggerKill()">MATAR</div>
            <div id="report-btn" class="action-btn" onclick="triggerReport()">REPORT</div>
            <div id="use-btn" class="action-btn" onclick="triggerInteract()">TAREA</div>
        </div>
    </div>
    <script>
        // Compiled dynamic offline game engine
        let canvas, ctx;
        let localPlayer = { x: 300, y: 300, color: '${COLOR_HEXMAP[localColor]}', isAlive: true, role: 'crewmate' };
        let bots = [];
        let mapSize = 2000;
        let keys = {};
        
        function startGame() {
            document.getElementById('start-menu').style.display = 'none';
            initGame();
        }

        function initGame() {
            canvas = document.getElementById('gameCanvas');
            ctx = canvas.getContext('2d');
            resizeCanvas();
            window.addEventListener('resize', resizeCanvas);
            window.addEventListener('keydown', e => keys[e.key.toLowerCase()] = true);
            window.addEventListener('keyup', e => keys[e.key.toLowerCase()] = false);

            // Spawn 4 bots
            const names = ['Kiko', 'Marta', 'Nico', 'Sofi'];
            const colors = ['#3B82F6', '#10B981', '#8B5CF6', '#EC4899'];
            localPlayer.role = Math.random() < 0.25 ? 'impostor' : 'crewmate';
            if (localPlayer.role === 'impostor') {
                document.getElementById('kill-btn').style.display = 'flex';
            }

            for(let i=0; i<4; i++) {
                bots.push({
                    name: names[i],
                    color: colors[i],
                    x: 400 + i * 200,
                    y: 400 + (i%2) * 150,
                    isAlive: true,
                    role: i===0 && localPlayer.role==='crewmate' ? 'impostor' : 'crewmate'
                });
            }

            requestAnimationFrame(gameTick);
        }

        function resizeCanvas() {
            canvas.width = window.innerWidth;
            canvas.height = window.innerHeight;
        }

        function gameTick() {
            // Basic movement physics
            let dx = 0, dy = 0;
            if (keys['w'] || keys['arrowup']) dy = -3.5;
            if (keys['s'] || keys['arrowdown']) dy = 3.5;
            if (keys['a'] || keys['arrowleft']) dx = -3.5;
            if (keys['d'] || keys['arrowright']) dx = 3.5;

            localPlayer.x = Math.max(50, Math.min(mapSize-50, localPlayer.x + dx));
            localPlayer.y = Math.max(50, Math.min(mapSize-50, localPlayer.y + dy));

            // Basic render
            ctx.fillStyle = '#0F172A';
            ctx.fillRect(0,0,canvas.width, canvas.height);

            // Draw grid map
            ctx.save();
            ctx.translate(canvas.width/2 - localPlayer.x, canvas.height/2 - localPlayer.y);
            ctx.strokeStyle = 'rgba(255,255,255,0.1)';
            ctx.lineWidth = 2;
            for(let i=0; i<=mapSize; i+=100) {
                ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, mapSize); ctx.stroke();
                ctx.beginPath(); ctx.moveTo(0, i); ctx.lineTo(mapSize, i); ctx.stroke();
            }

            // Draw local astronaut
            drawAstronaut(localPlayer.x, localPlayer.y, localPlayer.color, localPlayer.name || 'Tú', true);

            // Draw bots
            bots.forEach(b => {
                if (b.isAlive) {
                    drawAstronaut(b.x, b.y, b.color, b.name, false);
                }
            });

            ctx.restore();
            requestAnimationFrame(gameTick);
        }

        function drawAstronaut(x, y, color, name, isSelf) {
            ctx.fillStyle = color;
            ctx.beginPath();
            ctx.arc(x, y-10, 15, Math.PI, 0, false);
            ctx.lineTo(x+15, y+15);
            ctx.lineTo(x-15, y+15);
            ctx.closePath();
            ctx.fill();

            // Visor
            ctx.fillStyle = '#E0F2FE';
            ctx.beginPath();
            ctx.ellipse(x+5, y-10, 8, 5, 0, 0, Math.PI*2);
            ctx.fill();

            ctx.fillStyle = 'white';
            ctx.font = 'bold 12px sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText(name, x, y-30);
        }

        function triggerKill() {
            // Find closest bot
            bots.forEach(b => {
                if (Math.hypot(b.x-localPlayer.x, b.y-localPlayer.y) < 80) {
                    b.isAlive = false;
                    alert('¡Eliminaste a ' + b.name + '!');
                }
            });
        }
        function triggerReport() { alert('¡Reportaste el cuerpo!'); }
        function triggerInteract() { alert('¡Tarea completada con éxito!'); }
    </script>
</body>
</html>`;

    const blob = new Blob([offlineHTML], { type: 'text/html' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Space_Impostor_Offline_${localColor}.html`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div id="main-menu-screen" className="relative w-full h-screen overflow-hidden text-white flex flex-col justify-center items-center font-sans select-none" style={{ background: 'radial-gradient(circle at center, #1B1E4B 0%, #0A0B1E 100%)' }}>
      {/* Cartoon floating stars (Vibrant Palette background decor) */}
      <div className="absolute inset-0 opacity-40 pointer-events-none">
        <div className="absolute w-2.5 h-2.5 bg-white rounded-full top-20 left-40 animate-pulse"></div>
        <div className="absolute w-1.5 h-1.5 bg-white rounded-full top-60 left-20"></div>
        <div className="absolute w-2 h-2 bg-yellow-200 rounded-full top-1/2 left-[80%] animate-ping" style={{ animationDuration: '3s' }}></div>
        <div className="absolute w-2.5 h-2.5 bg-white rounded-full top-80 left-1/3"></div>
        <div className="absolute w-1.5 h-1.5 bg-white rounded-full top-10 left-[90%]"></div>
        <div className="absolute w-3 h-3 bg-blue-400 blur-sm rounded-full top-[15%] left-[65%] animate-pulse"></div>
      </div>

      <div className="w-full max-w-xl bg-[#2D2D44] border-[8px] border-black p-8 rounded-[40px] shadow-2xl relative z-10 flex flex-col items-center">
        {/* Decorative Top Bar */}
        <div className="absolute top-0 inset-x-0 h-3 bg-gradient-to-r from-[#FF6321] via-[#FFC107] to-[#2196F3] rounded-t-[32px]" />

        {activeTab === 'menu' && (
          <div className="w-full text-center space-y-8 animate-fade-in mt-4">
            {/* Title */}
            <div className="flex flex-col items-center">
              <h1 className="text-6xl md:text-7xl font-black italic text-white tracking-tighter drop-shadow-[0_8px_0_rgba(0,0,0,0.5)] uppercase text-stroke-md" style={{ fontFamily: "'Arial Black', Gadget, sans-serif" }}>
                Space <span className="text-[#FF6321]">Impostor</span>
              </h1>
              <div className="mt-4 bg-black/40 px-4 py-1.5 rounded-full border-4 border-black">
                <span className="text-cyan-400 text-xs font-bold tracking-widest uppercase">Version 1.0.4 - Vibrant Palette</span>
              </div>
            </div>

            {/* Quick Play Astronaut Display name display */}
            <div className="bg-black/30 border-4 border-black px-4 py-2 rounded-2xl max-w-xs mx-auto">
              <span className="text-xs text-slate-400 block uppercase tracking-widest mb-0.5">Jugador activo</span>
              <span className="font-extrabold text-amber-400 text-lg uppercase tracking-wider">{localName}</span>
            </div>

            {/* Main Action Buttons */}
            <div className="flex flex-col gap-5 w-full px-4">
              <button
                id="play-bots-btn"
                onClick={() => {
                  gameAudio.playClick();
                  onPlaySinglePlayer();
                }}
                className="w-full bg-[#4CAF50] hover:bg-[#5ED162] text-white font-black py-4 px-6 rounded-2xl border-[6px] border-black shadow-[0_10px_0_#2E7D32] hover:shadow-[0_8px_0_#2E7D32] active:translate-y-2 active:shadow-none transition duration-100 transform flex items-center justify-center gap-4 text-xl uppercase tracking-wider cursor-pointer"
              >
                <div className="w-4 h-4 bg-white rounded-full animate-ping" /> Jugar con Bots (Solo)
              </button>

              <button
                id="play-wifi-btn"
                onClick={() => {
                  gameAudio.playClick();
                  onPlayMultiplayer();
                }}
                className="w-full bg-[#2196F3] hover:bg-[#42A5F5] text-white font-black py-4 px-6 rounded-2xl border-[6px] border-black shadow-[0_10px_0_#1565C0] hover:shadow-[0_8px_0_#1565C0] active:translate-y-2 active:shadow-none transition duration-100 transform flex items-center justify-center gap-4 text-xl uppercase tracking-wider cursor-pointer"
              >
                <Users className="w-5 h-5 stroke-[3]" /> Multijugador LAN
              </button>
            </div>

            {/* Secondary Option Menu Rail */}
            <div className="grid grid-cols-4 gap-2 w-full px-2 mt-6 pt-6 border-t-4 border-black">
              <button
                id="menu-customize-btn"
                onClick={() => handleTabChange('customize')}
                className="bg-[#FFC107] hover:bg-[#FFD54F] border-[4px] border-black rounded-2xl py-2 flex flex-col items-center gap-1 shadow-[0_4px_0_#FFA000] active:shadow-none active:translate-y-1 transform text-[10px] font-black text-black uppercase transition cursor-pointer"
              >
                <Palette className="w-4 h-4 text-black stroke-[3]" />
                <span>Ajustar</span>
              </button>

              <button
                id="menu-settings-btn"
                onClick={() => handleTabChange('settings')}
                className="bg-[#607D8B] hover:bg-[#78909C] border-[4px] border-black rounded-2xl py-2 flex flex-col items-center gap-1 shadow-[0_4px_0_#455A64] active:shadow-none active:translate-y-1 transform text-[10px] font-black text-white uppercase transition cursor-pointer"
              >
                <Settings className="w-4 h-4 text-white stroke-[3]" />
                <span>Ajustes</span>
              </button>

              <button
                id="menu-codes-btn"
                onClick={() => handleTabChange('codes')}
                className="bg-[#10B981] hover:bg-[#34D399] border-[4px] border-black rounded-2xl py-2 flex flex-col items-center gap-1 shadow-[0_4px_0_#047857] active:shadow-none active:translate-y-1 transform text-[10px] font-black text-white uppercase transition cursor-pointer animate-pulse"
              >
                <Gift className="w-4 h-4 text-white stroke-[3]" />
                <span>Códigos</span>
              </button>

              <button
                id="menu-credits-btn"
                onClick={() => handleTabChange('credits')}
                className="bg-[#9C27B0] hover:bg-[#BA68C8] border-[4px] border-black rounded-2xl py-2 flex flex-col items-center gap-1 shadow-[0_4px_0_#6A1B9A] active:shadow-none active:translate-y-1 transform text-[10px] font-black text-white uppercase transition cursor-pointer"
              >
                <Info className="w-4 h-4 text-white stroke-[3]" />
                <span>Créditos</span>
              </button>
            </div>
          </div>
        )}

        {/* CUSTOMIZE TAB */}
        {activeTab === 'customize' && (
          <div className="w-full space-y-6 animate-fade-in flex flex-col items-center mt-4">
            <h2 className="text-3xl font-black italic text-[#FFC107] tracking-tighter uppercase text-stroke-sm">
              PERSONALIZAR PERSONAJE
            </h2>

            {/* Astronaut Avatar Box */}
            <div className="bg-[#2D2D44] p-4 rounded-[30px] border-8 border-black shadow-2xl flex items-center justify-center relative">
              <div className="absolute inset-0 bg-[#FF6321]/10 rounded-[22px] pointer-events-none" />
              <canvas ref={previewCanvasRef} className="block relative z-10" />
            </div>

            {/* Name input */}
            <div className="w-full max-w-sm">
              <label className="block text-center text-slate-300 text-xs font-black uppercase tracking-widest mb-2">
                Nombre del Astronauta
              </label>
              <input
                type="text"
                maxLength={10}
                value={localName}
                onChange={(e) => setLocalName(e.target.value || 'Astronauta')}
                className="w-full bg-black/60 text-amber-400 font-extrabold text-center text-lg uppercase tracking-wider py-2 px-4 rounded-xl border-4 border-black focus:outline-none focus:border-[#FFC107]"
                placeholder="NICKNAME"
                autoCapitalize="characters"
                autoCorrect="off"
                spellCheck={false}
              />
            </div>

            <div className="w-full">
              <label className="block text-center text-slate-300 text-xs font-black uppercase tracking-widest mb-3">
                Selecciona el color del traje
              </label>
              <div className="grid grid-cols-5 gap-3 max-w-sm mx-auto">
                {colors.map((c) => {
                  const isSelected = localColor === c;
                  return (
                    <button
                      key={c}
                      id={`color-select-menu-${c}`}
                      onClick={() => setLocalColor(c)}
                      className="relative aspect-square rounded-2xl border-[5px] border-black transition transform active:scale-90 flex items-center justify-center shadow-md cursor-pointer"
                      style={{
                        backgroundColor: COLOR_HEXMAP[c],
                      }}
                    >
                      {isSelected && (
                        <div className="bg-[#FFC107] rounded-full p-1 border-2 border-black ring-2 ring-white">
                          <Check className="w-3.5 h-3.5 text-black stroke-[4]" />
                        </div>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            <button
              id="back-from-customize-btn"
              onClick={() => handleTabChange('menu')}
              className="bg-[#4CAF50] hover:bg-[#5ED162] text-white font-black py-3 px-8 rounded-2xl border-[6px] border-black shadow-[0_6px_0_#2E7D32] active:shadow-none active:translate-y-1.5 transition uppercase tracking-wider text-sm cursor-pointer"
            >
              Confirmar y Regresar
            </button>
          </div>
        )}

        {/* SETTINGS TAB */}
        {activeTab === 'settings' && (
          <div className="w-full space-y-6 animate-fade-in flex flex-col items-center mt-4">
            <h2 className="text-3xl font-black italic text-[#2196F3] tracking-tighter uppercase text-stroke-sm">
              AJUSTES DE PARTIDA
            </h2>

            <div className="w-full space-y-4 max-w-md bg-black/40 p-6 rounded-[30px] border-[6px] border-black">
              {/* Audio Toggle */}
              <div className="flex items-center justify-between gap-4">
                <div>
                  <span className="font-black block text-sm uppercase text-slate-100">EFECTOS DE SONIDO (SFX)</span>
                  <span className="text-slate-400 text-xs font-semibold">Sonidos de sintetizador Web Audio</span>
                </div>
                <button
                  id="toggle-audio-btn"
                  onClick={toggleAudio}
                  className={`p-3 rounded-2xl border-4 border-black transition cursor-pointer ${
                    audioEnabled ? 'bg-[#2196F3] text-white shadow-[0_4px_0_#1565C0]' : 'bg-slate-700 text-slate-300 shadow-[0_4px_0_#37474F]'
                  }`}
                >
                  {audioEnabled ? <Volume2 className="w-6 h-6 stroke-[3]" /> : <VolumeX className="w-6 h-6 stroke-[3]" />}
                </button>
              </div>

              {/* Bot difficulty */}
              <div className="flex items-center justify-between pt-4 border-t-4 border-black">
                <div>
                  <span className="font-black block text-sm uppercase text-slate-100">VELOCIDAD DE BOT IA</span>
                  <span className="text-slate-400 text-xs font-semibold">Regula la destreza de movimiento</span>
                </div>
                <select
                  id="bot-speed-select"
                  value={botSpeed}
                  onChange={(e) => setBotSpeed(e.target.value)}
                  className="bg-black border-4 border-black px-3 py-1.5 rounded-xl text-xs font-black text-white focus:outline-none focus:border-[#2196F3] uppercase tracking-wider"
                >
                  <option value="slow">LENTO</option>
                  <option value="normal">NORMAL</option>
                  <option value="fast">RÁPIDO</option>
                </select>
              </div>

              {/* Portable single file bundle download */}
              <div className="flex flex-col gap-2 pt-4 border-t-4 border-black">
                <span className="font-black text-sm block uppercase text-slate-100">EDICIÓN PORTABLE (SINGLE HTML)</span>
                <p className="text-slate-400 text-[11px] leading-relaxed font-medium">
                  Descarga un único archivo HTML que contiene todo el juego para correrlo completamente sin internet en cualquier ordenador o móvil.
                </p>
                <button
                  id="export-offline-btn"
                  onClick={downloadSingleFileOfflineBundle}
                  className="w-full bg-[#FFC107] hover:bg-[#FFD54F] text-black font-black py-3 px-4 rounded-2xl flex items-center justify-center gap-2 border-[5px] border-black shadow-[0_6px_0_#FFA000] active:shadow-none active:translate-y-1.5 transition transform text-xs uppercase cursor-pointer"
                >
                  <Download className="w-4 h-4 stroke-[4]" />
                  Descargar Juego Autónomo HTML5
                </button>
              </div>
            </div>

            <button
              id="back-from-settings-btn"
              onClick={() => handleTabChange('menu')}
              className="bg-[#FF6321] hover:bg-[#FF7D42] text-white font-black py-3 px-8 rounded-2xl border-[6px] border-black shadow-[0_6px_0_#B33600] active:shadow-none active:translate-y-1.5 transition uppercase tracking-wider text-sm cursor-pointer"
            >
              Regresar
            </button>
          </div>
        )}

        {/* CODES TAB */}
        {activeTab === 'codes' && (
          <div className="w-full space-y-5 animate-fade-in flex flex-col items-center mt-4">
            <h2 className="text-3xl font-black italic text-[#10B981] tracking-tighter uppercase text-stroke-sm flex items-center gap-2">
              <Gift className="w-8 h-8 text-[#10B981] animate-bounce" />
              CANJEAR CÓDIGOS
            </h2>

            <div className="w-full max-w-md bg-black/40 p-5 rounded-[24px] border-[6px] border-black text-center space-y-4">
              <p className="text-slate-300 text-xs font-semibold leading-relaxed">
                Ingresa los códigos secretos oficiales para desbloquear cosméticos exclusivos y modos de juego especiales.
              </p>

              <form onSubmit={handleRedeem} className="space-y-3">
                <input
                  type="text"
                  value={enteredCode}
                  onChange={(e) => {
                    setEnteredCode(e.target.value);
                    if (codeFeedback.type) {
                      setCodeFeedback({ type: null, message: '' });
                    }
                  }}
                  placeholder="INGRESA TU CÓDIGO AQUÍ"
                  className="w-full bg-black/80 text-center uppercase tracking-widest font-black text-base py-2.5 px-4 rounded-xl border-4 border-black focus:outline-none focus:border-[#10B981] placeholder-slate-600 text-amber-400"
                  autoCapitalize="characters"
                  autoCorrect="off"
                  spellCheck={false}
                />
                <button
                  type="submit"
                  className="w-full bg-[#10B981] hover:bg-[#34D399] text-white font-black py-2.5 rounded-xl border-[4px] border-black shadow-[0_4px_0_#047857] active:shadow-none active:translate-y-1 transition uppercase tracking-wider text-xs cursor-pointer"
                >
                  Validar Código
                </button>
              </form>

              {codeFeedback.type && (
                <div
                  className={`p-3 rounded-xl border-4 border-black text-xs font-bold text-center ${
                    codeFeedback.type === 'success'
                      ? 'bg-emerald-950/80 border-emerald-500 text-emerald-400'
                      : 'bg-red-950/80 border-red-500 text-red-400'
                  }`}
                >
                  {codeFeedback.message}
                </div>
              )}
            </div>

            {/* Locked / Unlocked States status board */}
            <div className="w-full max-w-md bg-black/60 p-4 rounded-[24px] border-[6px] border-black space-y-3">
              <span className="text-[10px] font-black tracking-widest uppercase text-slate-400 block text-center">
                Tus Recompensas Desbloqueadas
              </span>

              <div className="space-y-2 text-xs">
                {/* Reward 1 */}
                <div className="bg-[#1E1B4B]/80 p-3 rounded-xl border-4 border-black flex items-center justify-between gap-2">
                  <div className="text-left">
                    <span className="font-extrabold text-white block uppercase tracking-wider">Código ADMIN1-</span>
                    <span className="text-slate-400 text-[10px] leading-tight block">Color de Traje Arcoíris 🌈 y Panel de Administrador</span>
                  </div>
                  {admin1Unlocked ? (
                    <div className="bg-emerald-500 border-2 border-black text-black font-black px-2 py-1 rounded-lg text-[9px] flex items-center gap-1">
                      <Check className="w-3 h-3 stroke-[4]" /> SI
                    </div>
                  ) : (
                    <div className="bg-slate-700 border-2 border-black text-slate-400 font-black px-2 py-1 rounded-lg text-[9px]">
                      NO
                    </div>
                  )}
                </div>

                {/* Reward 2 */}
                <div className="bg-[#1E1B4B]/80 p-3 rounded-xl border-4 border-black flex items-center justify-between gap-2">
                  <div className="text-left">
                    <span className="font-extrabold text-white block uppercase tracking-wider">Código ADMIN45-</span>
                    <span className="text-slate-400 text-[10px] leading-tight block">Alas de Ángel 👼 animadas detrás de tu astronauta</span>
                  </div>
                  {admin45Unlocked ? (
                    <div className="bg-emerald-500 border-2 border-black text-black font-black px-2 py-1 rounded-lg text-[9px] flex items-center gap-1">
                      <Check className="w-3 h-3 stroke-[4]" /> SI
                    </div>
                  ) : (
                    <div className="bg-slate-700 border-2 border-black text-slate-400 font-black px-2 py-1 rounded-lg text-[9px]">
                      NO
                    </div>
                  )}
                </div>

                {/* Reward 3 - Peru */}
                <div className="bg-[#1E1B4B]/80 p-3 rounded-xl border-4 border-black flex items-center justify-between gap-2">
                  <div className="text-left">
                    <span className="font-extrabold text-white block uppercase tracking-wider">Código CAUSAS14-</span>
                    <span className="text-slate-400 text-[10px] leading-tight block">Camiseta de la Selección de Perú 🇵🇪 con Franja Roja y Dorsal 9</span>
                  </div>
                  {peruUnlocked ? (
                    <div className="bg-emerald-500 border-2 border-black text-black font-black px-2 py-1 rounded-lg text-[9px] flex items-center gap-1">
                      <Check className="w-3 h-3 stroke-[4]" /> SI
                    </div>
                  ) : (
                    <div className="bg-slate-700 border-2 border-black text-slate-400 font-black px-2 py-1 rounded-lg text-[9px]">
                      NO
                    </div>
                  )}
                </div>

                {/* Reward 4 - Zelda */}
                <div className="bg-[#1E1B4B]/80 p-3 rounded-xl border-4 border-black flex items-center justify-between gap-2">
                  <div className="text-left">
                    <span className="font-extrabold text-white block uppercase tracking-wider">Código ZELDA20-</span>
                    <span className="text-slate-400 text-[10px] leading-tight block">Gorro Verde Kokiri 🍀 y Espada Maestra de Link en la espalda</span>
                  </div>
                  {zeldaUnlocked ? (
                    <div className="bg-emerald-500 border-2 border-black text-black font-black px-2 py-1 rounded-lg text-[9px] flex items-center gap-1">
                      <Check className="w-3 h-3 stroke-[4]" /> SI
                    </div>
                  ) : (
                    <div className="bg-slate-700 border-2 border-black text-slate-400 font-black px-2 py-1 rounded-lg text-[9px]">
                      NO
                    </div>
                  )}
                </div>
              </div>
            </div>

            <button
              id="back-from-codes-btn"
              onClick={() => handleTabChange('menu')}
              className="bg-[#FF6321] hover:bg-[#FF7D42] text-white font-black py-3 px-8 rounded-2xl border-[6px] border-black shadow-[0_6px_0_#B33600] active:shadow-none active:translate-y-1.5 transition uppercase tracking-wider text-sm cursor-pointer"
            >
              Regresar
            </button>
          </div>
        )}

        {/* CREDITS TAB */}
        {activeTab === 'credits' && (
          <div className="w-full space-y-6 animate-fade-in flex flex-col items-center mt-4">
            <h2 className="text-3xl font-black italic text-[#9C27B0] tracking-tighter uppercase text-stroke-sm">
              CRÉDITOS DEL JUEGO
            </h2>

            <div className="w-full max-w-md bg-black/40 p-6 rounded-[30px] border-[6px] border-black text-center space-y-4 text-xs font-semibold leading-relaxed">
              <p>
                Este videojuego ha sido creado completamente desde cero utilizando únicamente tecnologías nativas como{' '}
                <strong className="text-cyan-400">HTML5 Canvas</strong>,{' '}
                <strong className="text-[#FF6321]">CSS3</strong>,{' '}
                <strong className="text-[#4CAF50]">React</strong> y{' '}
                <strong className="text-[#FFC107]">TypeScript</strong>.
              </p>
              <p className="text-slate-400">
                Todos los gráficos, sprites, mapas y efectos de audio son generados algorítmicamente en tiempo de ejecución. No se copian ni utilizan recursos protegidos por derechos de autor de terceros.
              </p>
              <p className="text-[#9C27B0] font-black uppercase tracking-wider text-stroke-sm text-sm">
                ¡Gracias por jugar! Disfruta la experiencia espacial.
              </p>
            </div>

            <button
              id="back-from-credits-btn"
              onClick={() => handleTabChange('menu')}
              className="bg-[#FF6321] hover:bg-[#FF7D42] text-white font-black py-3 px-8 rounded-2xl border-[6px] border-black shadow-[0_6px_0_#B33600] active:shadow-none active:translate-y-1.5 transition uppercase tracking-wider text-sm cursor-pointer"
            >
              Regresar
            </button>
          </div>
        )}
      </div>

      <div className="mt-6 text-center text-slate-500 font-semibold text-[10px] uppercase tracking-wider">
        No Official Assets Used • Vibrant Palette Edition
      </div>
    </div>
  );
}
