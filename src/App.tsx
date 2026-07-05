/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect } from 'react';
import { PlayerColor, GameMap, LobbyState, PlayerRole } from './types';
import { getRandomMap, getMapByType } from './game/maps';
import { gameAudio } from './audio';
import MainMenu from './components/MainMenu';
import MultiplayerLobby from './components/MultiplayerLobby';
import GameCanvas from './components/GameCanvas';

export default function App() {
  const [view, setView] = useState<'menu' | 'lobby' | 'game'>('menu');

  // Player settings
  const [localName, setLocalName] = useState('Astronauta');
  const [localColor, setLocalColor] = useState<PlayerColor>('red');

  // Code Redeem Unlocks
  const [admin1Unlocked, setAdmin1Unlocked] = useState(() => {
    return localStorage.getItem('space_impostor_admin1') === 'true';
  });
  const [admin45Unlocked, setAdmin45Unlocked] = useState(() => {
    return localStorage.getItem('space_impostor_admin45') === 'true';
  });
  const [peruUnlocked, setPeruUnlocked] = useState(() => {
    return localStorage.getItem('space_impostor_peru') === 'true';
  });
  const [zeldaUnlocked, setZeldaUnlocked] = useState(() => {
    return localStorage.getItem('space_impostor_zelda') === 'true';
  });

  useEffect(() => {
    localStorage.setItem('space_impostor_admin1', String(admin1Unlocked));
  }, [admin1Unlocked]);

  useEffect(() => {
    localStorage.setItem('space_impostor_admin45', String(admin45Unlocked));
  }, [admin45Unlocked]);

  useEffect(() => {
    localStorage.setItem('space_impostor_peru', String(peruUnlocked));
  }, [peruUnlocked]);

  useEffect(() => {
    localStorage.setItem('space_impostor_zelda', String(zeldaUnlocked));
  }, [zeldaUnlocked]);

  // Multiplayer sockets states
  const [socket, setSocket] = useState<WebSocket | null>(null);
  const [lobby, setLobby] = useState<LobbyState | null>(null);

  // Active game maps / roles details
  const [activeMap, setActiveMap] = useState<GameMap | null>(null);
  const [impostorId, setImpostorId] = useState('');
  const [rolesMap, setRolesMap] = useState<Record<string, PlayerRole>>({});
  const [isMultiplayer, setIsMultiplayer] = useState(false);

  // Initialize Web Audio context on first user interaction
  useEffect(() => {
    const unlockAudio = () => {
      gameAudio.playClick();
      window.removeEventListener('click', unlockAudio);
      window.removeEventListener('touchstart', unlockAudio);
    };
    window.addEventListener('click', unlockAudio);
    window.addEventListener('touchstart', unlockAudio);
    return () => {
      window.removeEventListener('click', unlockAudio);
      window.removeEventListener('touchstart', unlockAudio);
    };
  }, []);

  // Clean up socket on unmount
  useEffect(() => {
    return () => {
      if (socket) {
        socket.close();
      }
    };
  }, [socket]);

  // Connect to the LAN Express WebSocket
  const connectSocket = (roomCode?: string, joinName?: string, joinColor?: PlayerColor) => {
    if (socket) {
      socket.close();
    }

    const nameToJoin = joinName || localName;
    const colorToJoin = joinColor || localColor;

    // Resolve WS Protocol dynamically based on TLS
    const wsProtocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const wsUrl = `${wsProtocol}//${window.location.host}`;

    const ws = new WebSocket(wsUrl);

    ws.onopen = () => {
      console.log('LAN WebSocket connected.');
      ws.send(
        JSON.stringify({
          type: 'join',
          roomId: roomCode || '',
          name: nameToJoin,
          color: colorToJoin,
        })
      );
    };

    ws.onmessage = (e) => {
      try {
        const msg = JSON.parse(e.data);

        if (msg.type === 'joined') {
          setLobby(msg.lobby);
          setView('lobby');
          setIsMultiplayer(true);
        } else if (msg.type === 'lobby_update') {
          setLobby(msg.lobby);
        } else if (msg.type === 'start_game') {
          // Transition to active gaming board
          const map = getMapByType(msg.mapType);
          setActiveMap(map);
          setImpostorId(msg.impostorId);
          setRolesMap(msg.roles);
          setView('game');
        } else if (msg.type === 'error') {
          alert(msg.message);
          ws.close();
        }
      } catch (err) {
        console.error('Error parsing lobby message:', err);
      }
    };

    ws.onclose = () => {
      console.log('LAN WebSocket closed.');
      setSocket(null);
      setLobby(null);
    };

    ws.onerror = (err) => {
      console.error('WebSocket Error:', err);
    };

    setSocket(ws);
  };

  const createLobby = (name: string, color: PlayerColor) => {
    connectSocket(undefined, name, color);
  };

  const sendReadyState = (ready: boolean) => {
    if (socket && socket.readyState === WebSocket.OPEN) {
      socket.send(JSON.stringify({ type: 'ready', ready }));
    }
  };

  const startGame = () => {
    if (socket && socket.readyState === WebSocket.OPEN) {
      socket.send(JSON.stringify({ type: 'start_game' }));
    }
  };

  const handlePlaySinglePlayer = () => {
    setIsMultiplayer(false);
    const map = getRandomMap();
    setActiveMap(map);
    setView('game');
  };

  const handlePlayMultiplayer = () => {
    setView('lobby');
  };

  const handleExitToMenu = () => {
    if (socket) {
      socket.close();
    }
    setSocket(null);
    setLobby(null);
    setActiveMap(null);
    setView('menu');
  };

  return (
    <div id="app-container" className="w-full h-screen overflow-hidden bg-slate-950">
      {view === 'menu' && (
        <MainMenu
          localName={localName}
          setLocalName={setLocalName}
          localColor={localColor}
          setLocalColor={setLocalColor}
          onPlaySinglePlayer={handlePlaySinglePlayer}
          onPlayMultiplayer={handlePlayMultiplayer}
          admin1Unlocked={admin1Unlocked}
          setAdmin1Unlocked={setAdmin1Unlocked}
          admin45Unlocked={admin45Unlocked}
          setAdmin45Unlocked={setAdmin45Unlocked}
          peruUnlocked={peruUnlocked}
          setPeruUnlocked={setPeruUnlocked}
          zeldaUnlocked={zeldaUnlocked}
          setZeldaUnlocked={setZeldaUnlocked}
        />
      )}

      {view === 'lobby' && (
        <MultiplayerLobby
          localName={localName}
          setLocalName={setLocalName}
          localColor={localColor}
          setLocalColor={setLocalColor}
          socket={socket}
          connectSocket={connectSocket}
          lobby={lobby}
          createLobby={createLobby}
          sendReadyState={sendReadyState}
          startGame={startGame}
          onBack={handleExitToMenu}
        />
      )}

      {view === 'game' && activeMap && (
        <GameCanvas
          localName={localName}
          localColor={localColor}
          isMultiplayer={isMultiplayer}
          socket={socket}
          lobbyPlayers={lobby ? lobby.players : []}
          isHost={lobby ? lobby.hostId === socket?.url : true}
          mapObj={activeMap}
          impostorId={impostorId}
          rolesMap={rolesMap}
          onExit={handleExitToMenu}
          admin1Unlocked={admin1Unlocked}
          admin45Unlocked={admin45Unlocked}
          peruUnlocked={peruUnlocked}
          zeldaUnlocked={zeldaUnlocked}
        />
      )}
    </div>
  );
}
