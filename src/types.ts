/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type PlayerColor =
  | 'red'
  | 'blue'
  | 'green'
  | 'yellow'
  | 'purple'
  | 'black'
  | 'white'
  | 'orange'
  | 'cyan'
  | 'pink';

export const COLOR_HEXMAP: Record<PlayerColor, string> = {
  red: '#EF4444',
  blue: '#3B82F6',
  green: '#10B981',
  yellow: '#FBBF24',
  purple: '#8B5CF6',
  black: '#1F2937',
  white: '#F9FAFB',
  orange: '#F97316',
  cyan: '#06B6D4',
  pink: '#EC4899',
};

export const COLOR_LABELS: Record<PlayerColor, string> = {
  red: 'Rojo',
  blue: 'Azul',
  green: 'Verde',
  yellow: 'Amarillo',
  purple: 'Morado',
  black: 'Negro',
  white: 'Blanco',
  orange: 'Naranja',
  cyan: 'Cian',
  pink: 'Rosa',
};

export type PlayerRole = 'crewmate' | 'impostor';

export interface Position {
  x: number;
  y: number;
}

export interface Player {
  id: string;
  name: string;
  color: PlayerColor;
  role: PlayerRole;
  x: number;
  y: number;
  vx: number;
  vy: number;
  isAlive: boolean;
  isLocal: boolean;
  isBot: boolean;
  taskCompleted: boolean;
  taskProgress: number; // 0 to 3 (for cables)
  venting: boolean;
  currentVentId: string | null;
  killCooldown: number;
  facingLeft: boolean;
  isMoving: boolean;
  targetPlayerId: string | null;
  activityTimer: number; // For NPCs
  patrolTarget: Position | null; // For NPCs
  botActionCooldown: number; // For NPCs
  hasRainbow?: boolean;
  hasWings?: boolean;
  hasPeru?: boolean;
  hasZelda?: boolean;
}

export type MapType = 'polus' | 'airship';

export interface Vent {
  id: string;
  x: number;
  y: number;
  connectedTo: string[]; // IDs of other vents it connects to
}

export interface TaskLocation {
  id: string;
  name: string;
  type: 'cables' | 'download' | 'memory';
  x: number;
  y: number;
}

export interface CollisionRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface GameMap {
  type: MapType;
  name: string;
  width: number;
  height: number;
  rooms: { name: string; x: number; y: number; w: number; h: number }[];
  walls: CollisionRect[];
  vents: Vent[];
  tasks: TaskLocation[];
  decorations: { type: string; x: number; y: number; size: number; color?: string }[];
  spawnPoints: Position[];
}

export interface LobbyState {
  roomId: string;
  hostId: string;
  players: {
    id: string;
    name: string;
    color: PlayerColor;
    isReady: boolean;
    isHost: boolean;
  }[];
  isStarted: boolean;
}

// Network messages
export type NetworkMessage =
  | { type: 'join'; roomId: string; name: string; color: PlayerColor }
  | { type: 'joined'; roomId: string; playerId: string; lobby: LobbyState }
  | { type: 'lobby_update'; lobby: LobbyState }
  | { type: 'start_game'; mapType: MapType; impostorId: string; roles: Record<string, PlayerRole> }
  | { type: 'sync_move'; x: number; y: number; vx: number; vy: number; facingLeft: boolean; isMoving: boolean; venting: boolean; currentVentId: string | null }
  | { type: 'sync_task'; progress: number; completed: boolean }
  | { type: 'sync_kill'; targetId: string }
  | { type: 'sync_sabotage'; sabotageType: 'lights' | 'reactor'; active: boolean }
  | { type: 'sync_fix_sabotage'; sabotageType: 'lights' | 'reactor' }
  | { type: 'report_body'; reporterName: string; deadName: string }
  | { type: 'vote'; targetId: string | 'skip' }
  | { type: 'sync_victory'; winner: PlayerRole; reason: string }
  | { type: 'error'; message: string };
