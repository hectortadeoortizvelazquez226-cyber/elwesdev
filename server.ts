/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import express from 'express';
import http from 'http';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import { WebSocketServer, WebSocket } from 'ws';
import { LobbyState, PlayerColor, PlayerRole } from './src/types';

async function startServer() {
  const app = express();
  const server = http.createServer(app);
  const wss = new WebSocketServer({ noServer: true });

  const PORT = 3000;

  // Real-time server-side database
  const rooms: Record<string, LobbyState> = {};
  const clients: Map<
    WebSocket,
    { id: string; roomId: string; name: string; color: PlayerColor; isHost: boolean }
  > = new Map();

  // Custom API routes can go here
  app.get('/api/health', (req, res) => {
    res.json({ status: 'ok', activeRooms: Object.keys(rooms).length });
  });

  // Handle Upgrade to Websockets
  server.on('upgrade', (request, socket, head) => {
    wss.handleUpgrade(request, socket, head, (ws) => {
      wss.emit('connection', ws, request);
    });
  });

  // WebSocket Server logic
  wss.on('connection', (ws: WebSocket) => {
    console.log('Client connected to real-time multiplayer');

    ws.on('message', (message: string) => {
      try {
        const msg = JSON.parse(message);

        if (msg.type === 'join') {
          let { roomId, name, color } = msg;

          // Normalize room ID to uppercase
          roomId = roomId ? roomId.trim().toUpperCase() : '';

          // Generate new Room ID if Hosting a new match
          if (!roomId) {
            const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
            do {
              roomId = '';
              for (let i = 0; i < 4; i++) {
                roomId += chars[Math.floor(Math.random() * chars.length)];
              }
            } while (rooms[roomId]);
          }

          // If Room doesn't exist, create it as Host
          const isHost = !rooms[roomId];
          const playerId = `p_${Math.floor(Math.random() * 100000)}_${Date.now()}`;

          if (isHost) {
            rooms[roomId] = {
              roomId,
              hostId: playerId,
              players: [],
              isStarted: false,
            };
          }

          const room = rooms[roomId];

          // Check room constraints
          if (room.isStarted) {
            ws.send(JSON.stringify({ type: 'error', message: 'La partida ya ha comenzado.' }));
            return;
          }
          if (room.players.length >= 5) {
            ws.send(JSON.stringify({ type: 'error', message: 'La sala está completa (máx. 5).' }));
            return;
          }

          // Force unique color within lobby
          const colorTaken = room.players.some((p) => p.color === color);
          if (colorTaken) {
            // Find another free color
            const allColors: PlayerColor[] = ['red', 'blue', 'green', 'yellow', 'purple', 'black', 'white', 'orange', 'cyan', 'pink'];
            const freeColor = allColors.find((c) => !room.players.some((p) => p.color === c));
            if (freeColor) {
              color = freeColor;
            }
          }

          // Register client details
          clients.set(ws, { id: playerId, roomId, name, color, isHost });

          room.players.push({
            id: playerId,
            name,
            color,
            isReady: isHost, // Host is ready by default
            isHost,
          });

          ws.send(JSON.stringify({ type: 'joined', roomId, playerId, lobby: room }));

          // Broadcast lobby roster update to everyone in this room
          broadcastToRoom(roomId, { type: 'lobby_update', lobby: room });
        } else {
          // General real-time game relays
          const meta = clients.get(ws);
          if (!meta) return;

          const { roomId, id: playerId } = meta;

          if (msg.type === 'start_game') {
            const room = rooms[roomId];
            if (room && room.hostId === playerId && !room.isStarted) {
              room.isStarted = true;

              // Choose random Map and Impostor
              const mapType = Math.random() < 0.5 ? 'polus' : 'airship';
              const randomPlayer = room.players[Math.floor(Math.random() * room.players.length)];
              const roles: Record<string, 'crewmate' | 'impostor'> = {};

              room.players.forEach((p) => {
                roles[p.id] = p.id === randomPlayer.id ? 'impostor' : 'crewmate';
              });

              broadcastToRoom(roomId, {
                type: 'start_game',
                mapType,
                impostorId: randomPlayer.id,
                roles,
              });
            }
          } else if (msg.type === 'ready') {
            const room = rooms[roomId];
            if (room) {
              const p = room.players.find((pl) => pl.id === playerId);
              if (p) {
                p.isReady = msg.ready;
                broadcastToRoom(roomId, { type: 'lobby_update', lobby: room });
              }
            }
          } else {
            // Forward/Relay messages (move, task, kill, report, vote, victory) to all other room sockets
            broadcastToRoom(roomId, { ...msg, senderId: playerId }, ws);
          }
        }
      } catch (err) {
        console.error('Error handling WebSocket message:', err);
      }
    });

    ws.on('close', () => {
      const meta = clients.get(ws);
      if (!meta) return;

      const { id: playerId, roomId, name } = meta;
      clients.delete(ws);

      const room = rooms[roomId];
      if (room) {
        // Remove player from lobby
        room.players = room.players.filter((p) => p.id !== playerId);

        console.log(`Player ${name} (${playerId}) disconnected from room ${roomId}`);

        if (room.players.length === 0) {
          // Cleanup empty rooms
          delete rooms[roomId];
          console.log(`Room ${roomId} cleaned up.`);
        } else {
          // Re-assign host if old host disconnected
          if (room.hostId === playerId) {
            const newHost = room.players[0];
            room.hostId = newHost.id;
            newHost.isHost = true;
            newHost.isReady = true;
          }

          // Inform remaining lobby users
          broadcastToRoom(roomId, { type: 'lobby_update', lobby: room });
        }
      }
    });
  });

  // Helper to send messages to all sockets connected to a room
  function broadcastToRoom(roomId: string, data: any, excludeWs?: WebSocket) {
    const rawData = JSON.stringify(data);
    clients.forEach((meta, socket) => {
      if (meta.roomId === roomId && socket !== excludeWs && socket.readyState === WebSocket.OPEN) {
        socket.send(rawData);
      }
    });
  }

  // Vite static middleware config (Serve index.html and SPA client files)
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`Express custom server running on http://localhost:${PORT}`);
  });
}

startServer();
