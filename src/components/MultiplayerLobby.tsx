/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect } from 'react';
import { Users, Shield, Play, Check, Copy, ArrowLeft } from 'lucide-react';
import { PlayerColor, COLOR_HEXMAP, COLOR_LABELS, LobbyState } from '../types';
import { gameAudio } from '../audio';

interface MultiplayerLobbyProps {
  localName: string;
  setLocalName: (name: string) => void;
  localColor: PlayerColor;
  setLocalColor: (color: PlayerColor) => void;
  socket: WebSocket | null;
  connectSocket: (roomCode?: string, joinName?: string, joinColor?: PlayerColor) => void;
  lobby: LobbyState | null;
  createLobby: (name: string, color: PlayerColor) => void;
  sendReadyState: (ready: boolean) => void;
  startGame: () => void;
  onBack: () => void;
}

export default function MultiplayerLobby({
  localName,
  setLocalName,
  localColor,
  setLocalColor,
  socket,
  connectSocket,
  lobby,
  createLobby,
  sendReadyState,
  startGame,
  onBack,
}: MultiplayerLobbyProps) {
  const [roomCodeInput, setRoomCodeInput] = useState('');
  const [isReady, setIsReady] = useState(false);
  const [copied, setCopied] = useState(false);
  const [joinError, setJoinError] = useState<string | null>(null);

  const colors: PlayerColor[] = ['red', 'blue', 'green', 'yellow', 'purple', 'black', 'white', 'orange', 'cyan', 'pink'];

  // Clear states when returning
  useEffect(() => {
    setIsReady(false);
    setJoinError(null);
  }, [lobby]);

  // Handle color selection
  const selectColor = (c: PlayerColor) => {
    // If we're in a lobby, make sure the color isn't already taken
    if (lobby) {
      const isTaken = lobby.players.some((p) => p.id !== socket?.url && p.color === c);
      if (isTaken) {
        gameAudio.playError();
        return;
      }
    }
    setLocalColor(c);
    gameAudio.playClick();
  };

  const handleCreate = () => {
    if (!localName.trim()) {
      gameAudio.playError();
      return;
    }
    createLobby(localName, localColor);
  };

  const handleJoin = () => {
    if (!localName.trim() || !roomCodeInput.trim()) {
      gameAudio.playError();
      return;
    }
    setJoinError(null);
    connectSocket(roomCodeInput.trim().toUpperCase(), localName, localColor);
  };

  const toggleReady = () => {
    const nextReady = !isReady;
    setIsReady(nextReady);
    sendReadyState(nextReady);
    gameAudio.playClick();
  };

  const copyRoomCode = () => {
    if (!lobby) return;
    navigator.clipboard.writeText(lobby.roomId);
    setCopied(true);
    gameAudio.playClick();
    setTimeout(() => setCopied(false), 2000);
  };

  const isHost = lobby ? lobby.players.find((p) => p.name === localName)?.isHost : false;
  const canStart = lobby && lobby.players.length >= 2 && lobby.players.every((p) => p.isReady || p.isHost);

  // Determine taken colors in active lobby
  const takenColors = lobby ? lobby.players.map((p) => p.color) : [];

  return (
    <div id="multiplayer-screen" className="min-h-screen text-white flex flex-col justify-center items-center p-6 font-sans relative" style={{ background: 'radial-gradient(circle at center, #1B1E4B 0%, #0A0B1E 100%)' }}>
      {/* Cartoon floating stars (Vibrant Palette background decor) */}
      <div className="absolute inset-0 opacity-40 pointer-events-none">
        <div className="absolute w-2.5 h-2.5 bg-white rounded-full top-10 left-20 animate-pulse"></div>
        <div className="absolute w-1.5 h-1.5 bg-white rounded-full top-40 left-12"></div>
        <div className="absolute w-2 h-2 bg-yellow-200 rounded-full top-2/3 left-[85%] animate-ping" style={{ animationDuration: '4.2s' }}></div>
        <div className="absolute w-2.5 h-2.5 bg-white rounded-full top-[80%] left-10"></div>
        <div className="absolute w-1.5 h-1.5 bg-white rounded-full top-24 left-[95%]"></div>
        <div className="absolute w-3 h-3 bg-blue-400 blur-sm rounded-full top-[25%] left-[75%] animate-pulse"></div>
      </div>

      <div className="absolute top-6 left-6 z-20">
        <button
          id="back-lobby-btn"
          onClick={onBack}
          className="flex items-center gap-2 bg-[#FF6321] hover:bg-[#FF7D42] border-[5px] border-black text-white px-5 py-2.5 rounded-2xl shadow-[0_5px_0_#B33600] active:shadow-none active:translate-y-1.5 transition font-black uppercase text-xs cursor-pointer tracking-wider"
        >
          <ArrowLeft className="w-4 h-4 stroke-[3]" /> Volver al Menú
        </button>
      </div>

      <div className="w-full max-w-2xl bg-[#2D2D44] border-[8px] border-black rounded-[40px] p-8 shadow-2xl relative overflow-hidden z-10 mt-12 md:mt-0">
        {/* Decorative Top Bar */}
        <div className="absolute top-0 left-0 right-0 h-3 bg-gradient-to-r from-[#FF6321] via-[#FFC107] to-[#2196F3]" />

        <div className="text-center mb-8 mt-2">
          <Users className="w-16 h-16 text-amber-400 mx-auto mb-2 drop-shadow-[0_4px_0_rgba(0,0,0,1)] animate-pulse" />
          <h2 className="text-4xl md:text-5xl font-black italic text-white tracking-tighter drop-shadow-[0_4px_0_rgba(0,0,0,0.5)] uppercase text-stroke-sm">
            Lobby <span className="text-[#FF6321]">Multijugador</span>
          </h2>
          <p className="text-slate-300 text-xs uppercase tracking-widest mt-1 font-bold">
            Hospeda o únete en la misma red local
          </p>
        </div>

        {!lobby ? (
          /* Step 1: Create or Join Lobby */
          <div className="space-y-6">
            <div className="bg-black/40 p-6 rounded-[24px] border-[6px] border-black shadow-lg">
              <label className="block text-slate-300 text-xs font-black mb-2 uppercase tracking-widest">
                Tu Apodo de Astronauta
              </label>
              <input
                id="player-name-input"
                type="text"
                maxLength={10}
                value={localName}
                onChange={(e) => setLocalName(e.target.value)}
                placeholder="Escribe tu apodo..."
                className="w-full bg-slate-900 border-4 border-black rounded-xl px-4 py-3 text-lg font-black text-amber-400 uppercase tracking-wide focus:outline-none focus:border-[#2196F3]"
              />
            </div>

            {/* Color selection panel */}
            <div className="bg-black/40 p-6 rounded-[24px] border-[6px] border-black shadow-lg">
              <label className="block text-slate-300 text-xs font-black mb-3 uppercase tracking-widest">
                Selecciona tu Traje
              </label>
              <div className="grid grid-cols-5 gap-3">
                {colors.map((c) => {
                  const isSelected = localColor === c;
                  return (
                    <button
                      key={c}
                      id={`color-select-${c}`}
                      onClick={() => selectColor(c)}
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
              <div className="text-center mt-3 text-xs text-slate-400 uppercase tracking-widest font-black">
                COLOR SELECCIONADO: <span className="text-amber-400 font-black" style={{ color: COLOR_HEXMAP[localColor] }}>{COLOR_LABELS[localColor]}</span>
              </div>
            </div>

            {/* Split actions */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Host Box */}
              <div className="bg-black/30 p-6 border-[6px] border-black rounded-[24px] flex flex-col justify-between shadow-md">
                <div>
                  <h3 className="text-xl font-black text-emerald-400 mb-2 uppercase tracking-wide">Hospedar</h3>
                  <p className="text-slate-300 text-xs mb-5 font-semibold leading-relaxed">
                    Inicia un nuevo lobby. Tus amigos en la misma red se unirán mediante tu código de sala.
                  </p>
                </div>
                <button
                  id="host-lobby-btn"
                  onClick={handleCreate}
                  className="w-full bg-[#4CAF50] hover:bg-[#5ED162] text-white font-black py-3 px-6 rounded-2xl border-[5px] border-black shadow-[0_6px_0_#2E7D32] hover:shadow-[0_4px_0_#2E7D32] active:shadow-none active:translate-y-1.5 transition uppercase tracking-wider text-sm cursor-pointer"
                >
                  Crear Sala
                </button>
              </div>

              {/* Join Box */}
              <div className="bg-black/30 p-6 border-[6px] border-black rounded-[24px] flex flex-col justify-between shadow-md">
                <div>
                  <h3 className="text-xl font-black text-sky-400 mb-2 uppercase tracking-wide">Unirse</h3>
                  <p className="text-slate-300 text-xs mb-3 font-semibold leading-relaxed">
                    Escribe el código de sala de 4 caracteres generado por el anfitrión para conectarte.
                  </p>
                  <input
                    id="room-code-input"
                    type="text"
                    maxLength={4}
                    value={roomCodeInput}
                    onChange={(e) => setRoomCodeInput(e.target.value.toUpperCase())}
                    placeholder="CÓDIGO"
                    className="w-full text-center bg-slate-900 border-4 border-black rounded-xl px-4 py-2 font-mono text-xl font-black tracking-widest focus:outline-none focus:border-sky-400 text-white uppercase mb-4"
                  />
                </div>
                <button
                  id="join-lobby-btn"
                  onClick={handleJoin}
                  className="w-full bg-[#2196F3] hover:bg-[#42A5F5] text-white font-black py-3 px-6 rounded-2xl border-[5px] border-black shadow-[0_6px_0_#1565C0] hover:shadow-[0_4px_0_#1565C0] active:shadow-none active:translate-y-1.5 transition uppercase tracking-wider text-sm cursor-pointer"
                >
                  Unirse a Sala
                </button>
              </div>
            </div>

            {joinError && (
              <div className="bg-red-500/20 border-[5px] border-red-500 text-red-200 p-4 rounded-2xl text-center text-xs font-bold uppercase tracking-wider">
                {joinError}
              </div>
            )}
          </div>
        ) : (
          /* Step 2: Waiting Room Lobby */
          <div className="space-y-6 animate-fade-in">
            {/* Room code display */}
            <div className="bg-black/40 p-6 rounded-[24px] border-[6px] border-black flex flex-col md:flex-row items-center justify-between gap-4 shadow-lg">
              <div>
                <span className="text-slate-400 text-xs font-black uppercase tracking-widest block mb-1">
                  CÓDIGO DE LA SALA
                </span>
                <span className="text-5xl font-mono font-black tracking-widest text-[#FFC107] text-stroke-sm drop-shadow-[0_3px_0_black]">
                  {lobby.roomId}
                </span>
              </div>
              <button
                id="copy-code-btn"
                onClick={copyRoomCode}
                className="flex items-center gap-2 bg-[#FFC107] hover:bg-[#FFD54F] text-black font-black px-5 py-3 rounded-2xl border-4 border-black shadow-[0_5px_0_#FFA000] active:shadow-none active:translate-y-1.5 transition uppercase text-xs cursor-pointer"
              >
                <Copy className="w-4 h-4 stroke-[3]" />
                {copied ? '¡Copiado!' : 'Copiar Código'}
              </button>
            </div>

            {/* Lobby Players List */}
            <div className="bg-black/40 p-6 rounded-[24px] border-[6px] border-black shadow-lg">
              <h3 className="text-md font-black text-slate-300 mb-4 flex items-center gap-2 uppercase tracking-wider">
                <Users className="w-5 h-5 text-amber-400" />
                Astronautas en la Sala ({lobby.players.length} / 5)
              </h3>

              <div className="space-y-3">
                {lobby.players.map((p) => (
                  <div
                    key={p.id}
                    className="flex items-center justify-between bg-black/30 p-4 rounded-2xl border-4 border-black shadow-md"
                  >
                    <div className="flex items-center gap-4">
                      {/* Miniature astronaut icon */}
                      <div
                        className="w-8 h-8 rounded-full border-4 border-black shadow-md"
                        style={{ backgroundColor: COLOR_HEXMAP[p.color] }}
                      />
                      <span className="font-black text-lg text-white uppercase tracking-wide">
                        {p.name} {p.name === localName ? '(Tú)' : ''}
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      {p.isHost && (
                        <span className="flex items-center gap-1 bg-[#FFC107] text-black border-2 border-black px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wider shadow-sm">
                          <Shield className="w-3.5 h-3.5 stroke-[3]" /> Anfitrión
                        </span>
                      )}
                      {!p.isHost && (
                        <span
                          className={`px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wider border-2 border-black shadow-sm ${
                            p.isReady
                              ? 'bg-[#4CAF50] text-white'
                              : 'bg-slate-700 text-slate-300'
                          }`}
                        >
                          {p.isReady ? 'Listo' : 'Espera'}
                        </span>
                      )}
                    </div>
                  </div>
                ))}

                {/* Remaining slots filled with bots */}
                {lobby.players.length < 5 && (
                  <div className="text-slate-400 text-[10px] font-black text-center py-2.5 uppercase tracking-widest border-4 border-dashed border-black/40 rounded-2xl bg-black/10">
                    Se rellenará automáticamente con {5 - lobby.players.length} Bot(s) al iniciar la partida.
                  </div>
                )}
              </div>
            </div>

            {/* Action panel */}
            <div className="flex gap-4">
              {!isHost ? (
                <button
                  id="ready-btn"
                  onClick={toggleReady}
                  className={`flex-1 font-black py-4 rounded-2xl border-[6px] border-black shadow-lg transition transform active:translate-y-1.5 active:shadow-none uppercase tracking-wider text-lg cursor-pointer ${
                    isReady
                      ? 'bg-[#4CAF50] hover:bg-[#5ED162] shadow-[0_8px_0_#2E7D32] text-white'
                      : 'bg-[#FFC107] hover:bg-[#FFD54F] shadow-[0_8px_0_#FFA000] text-black'
                  }`}
                >
                  {isReady ? '¡Listo!' : 'Marcar como Listo'}
                </button>
              ) : (
                <button
                  id="start-match-btn"
                  onClick={startGame}
                  disabled={!canStart}
                  className={`flex-1 font-black py-4 rounded-2xl border-[6px] border-black flex items-center justify-center gap-3 shadow-lg uppercase tracking-wider transition transform ${
                    canStart
                      ? 'bg-[#4CAF50] hover:bg-[#5ED162] shadow-[0_8px_0_#2E7D32] hover:shadow-[0_6px_0_#2E7D32] active:shadow-none active:translate-y-1.5 text-white cursor-pointer'
                      : 'bg-slate-700 text-slate-400 border-black/50 cursor-not-allowed opacity-60'
                  }`}
                >
                  <Play className="w-5 h-5 fill-current stroke-[3]" />
                  Iniciar Partida
                </button>
              )}
            </div>

            {isHost && !canStart && (
              <p className="text-center text-[10px] text-[#FFC107] font-black uppercase tracking-widest bg-black/20 py-2 border-2 border-black rounded-xl">
                * Se necesitan al menos 2 jugadores y que todos los invitados estén listos.
              </p>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
